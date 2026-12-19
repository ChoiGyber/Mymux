#!/usr/bin/env node
// Minimal stdio MCP server for named Mymux teams. All agent-facing text is English.
import { createInterface } from "node:readline";
import { mkdir, writeFile, readFile, rename, stat } from "node:fs/promises";
import { spawn, execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import path from "node:path";

const args = process.argv.slice(2);
const arg = (name) => args.includes(name) ? args[args.indexOf(name) + 1] : undefined;
const cwd = path.resolve(arg("--cwd") || process.cwd());
const stateDir = path.resolve(arg("--state-dir") || path.join(cwd, ".mymux-team"));
const workers = JSON.parse(arg("--workers-json") || "[]").map(worker => ({
  provider: "codex", model: null, role: "", ...worker,
}));
const activeChildren = new Set();
let closing = false;
const tasks = new Map();

function send(message) { process.stdout.write(JSON.stringify(message) + "\n"); }
function result(id, value, isError = false) {
  send({ jsonrpc: "2.0", id, result: { content: [{ type: "text", text: value }], ...(isError ? { isError: true } : {}) } });
}
async function persist(task) {
  await mkdir(path.join(stateDir, "tasks"), { recursive: true });
  const target = path.join(stateDir, "tasks", `${task.id}.json`);
  const temp = `${target}.${process.pid}.tmp`;
  await writeFile(temp, JSON.stringify(task, null, 2), "utf8");
  await rename(temp, target);
}
const adapters = {
  codex: { packageName: "@openai/codex", args: ["exec", "--sandbox", "workspace-write", "--skip-git-repo-check"] },
  // acceptEdits lets a Claude worker edit files in the shared workspace, like
  // Codex's workspace-write sandbox; shell commands still need approval and
  // are refused in print mode.
  claude: { packageName: "@anthropic-ai/claude-code", args: ["-p", "--output-format", "json", "--permission-mode", "acceptEdits"] },
  opencode: { packageName: "opencode-ai", args: ["run", "--format", "json"] },
};

// On Windows an npm .cmd wrapper needs cmd.exe, which interprets shell syntax.
// Launch the package's actual manifest entry or native .exe with separate argv.
async function workerCommand(provider) {
  if (process.platform !== "win32") return [provider];
  for (const part of (process.env.PATH || "").split(path.delimiter)) {
    const dir = part.replace(/^"|"$/g, "");
    if (!path.isAbsolute(dir)) continue;
    const exe = path.join(dir, provider + ".exe");
    if (await stat(exe).then(s => s.isFile(), () => false)) return [exe];
    const pkg = path.join(dir, "node_modules", adapters[provider].packageName);
    let manifest;
    try { manifest = JSON.parse(await readFile(path.join(pkg, "package.json"), "utf8")); }
    catch { continue; }
    const bin = typeof manifest.bin === "string" ? manifest.bin : manifest.bin?.[provider];
    if (!bin) continue;
    const entry = path.resolve(pkg, bin);
    if (!entry.startsWith(pkg + path.sep) || !await stat(entry).then(s => s.isFile(), () => false)) continue;
    if (/\.exe$/i.test(entry)) return [entry];
    return [process.execPath, entry];
  }
  throw new Error(provider + " CLI executable is unavailable on PATH");
}

function workerAnswer(provider, stdout) {
  if (provider === "codex") return stdout.trim();
  if (provider === "opencode") {
    const parts = [];
    for (const line of stdout.split(/\r?\n/)) {
      if (!line.trim()) continue;
      let event;
      try { event = JSON.parse(line); } catch { continue; }
      if (event.type === "error") throw new Error(event.error?.data?.message || event.error?.message || "OpenCode returned an error");
      if (event.type === "text" && typeof event.part?.text === "string") parts.push(event.part.text);
    }
    return parts.join("\n").trim();
  }
  const reply = JSON.parse(stdout);
  if (reply.is_error || reply.error) throw new Error(reply.error?.message || reply.result || "Worker reported an error");
  return String(reply.result || "").trim();
}

async function runWorker(task, worker) {
  const { provider, model, role } = worker;
  if (!Object.hasOwn(adapters, provider)) throw new Error("Unknown CLI provider: " + provider);
  if (provider === "opencode" && !model?.includes("/")) throw new Error("OpenCode needs an explicit provider/model ID");
  const [executable, ...prefix] = await workerCommand(provider);
  if (closing) throw new Error("Team session closed");
  const cliArgs = [...prefix, ...adapters[provider].args];
  if (model) cliArgs.push("--model", model);
  if (provider === "codex") cliArgs.push("-");
  const prompt = [
    "You are a coding worker in a Mymux engineering team. Communicate with the lead agent in English.",
    role ? "Your role: " + role : "",
    "Work only on the assigned task in the shared repository. Preserve other agents' changes.",
    "Do not launch teams or delegate recursively. Do not commit, push, deploy, or perform unrelated cleanup.",
    "Report changed files, key decisions, checks actually run, and remaining risks.",
    "\nASSIGNED TASK:\n" + task.prompt,
  ].filter(Boolean).join("\n");
  return new Promise((resolve, reject) => {
    const env = { ...process.env };
    if (provider === "claude") delete env.CLAUDECODE;
    const child = spawn(executable, cliArgs, {
      cwd, env, windowsHide: true, detached: process.platform !== "win32", stdio: "pipe",
    });
    let stopped = "";
    let stdout = "", stderr = "", size = 0;
    function stop(reason) {
      if (stopped) return;
      stopped = reason;
      if (!child.pid) return;
      if (process.platform === "win32") {
        const taskkill = path.join(process.env.SystemRoot || "C:\\Windows", "System32", "taskkill.exe");
        execFile(taskkill, ["/PID", String(child.pid), "/T", "/F"], { windowsHide: true, timeout: 5000 },
          error => { if (error) child.kill(); });
      } else {
        try { process.kill(-child.pid, "SIGKILL"); } catch { child.kill(); }
      }
    }
    const timer = setTimeout(() => stop("Worker timed out"), 20 * 60 * 1000);
    activeChildren.add(stop);
    child.stdout.setEncoding("utf8").on("data", data => {
      size += Buffer.byteLength(data);
      if (size <= 16 * 1024 * 1024) stdout += data;
      else stop("Worker exceeded the output limit");
    });
    child.stderr.setEncoding("utf8").on("data", data => { stderr = (stderr + data).slice(-8000); });
    child.on("error", reject);
    child.on("close", (code, signal) => {
      activeChildren.delete(stop);
      clearTimeout(timer);
      let output = "", problem = stopped;
      try {
        if (stdout.trim()) output = workerAnswer(provider, stdout);
      } catch (error) {
        problem ||= error.message;
      }
      if (!problem && code !== 0) problem = provider + " exited with " + (signal || code);
      if (!problem && !output) problem = "Worker produced no final answer";
      const status = stopped && closing ? "cancelled" : problem ? "failed" : "completed";
      const diagnostics = problem ? [stderr.trim(), problem].filter(Boolean).join("\n").slice(-8000) : "";
      resolve({ status, output: output.slice(-50000), diagnostics });
    });
    child.stdin.on("error", (error) => {
      if (error.code !== "EPIPE" && error.code !== "EOF") stop(error.message);
    });
    child.stdin.end(prompt);
  });
}

async function handleTool(name, input) {
  if (name === "list_workers") return JSON.stringify(workers, null, 2);
  if (name === "delegate_task") {
    if ([...tasks.values()].filter((task) => task.status === "running").length >= 3) {
      throw new Error("The team already has three active tasks. Collect results before delegating more work.");
    }
    const worker = workers.find((item) => item.name === input.worker);
    const prompt = String(input.task || "").trim();
    if (!worker) throw new Error("Unknown worker. Call list_workers and use an exact worker name.");
    if (!prompt) throw new Error("Task text is required.");
    const task = { id: randomUUID(), worker: worker.name, provider: worker.provider, model: worker.model, role: worker.role, status: "running", prompt, startedAt: new Date().toISOString(), output: "", diagnostics: "" };
    tasks.set(task.id, task);
    try { await persist(task); }
    catch (error) { tasks.delete(task.id); throw error; }
    runWorker(task, worker)
      .catch(error => ({ status: closing ? "cancelled" : "failed", output: "", diagnostics: String(error.message || error).slice(-8000) }))
      .then(async done => {
        const finished = { ...task, ...done, finishedAt: new Date().toISOString() };
        try { await persist(finished); }
        catch (error) { finished.diagnostics += "\nCould not save worker result: " + error.message; }
        tasks.set(task.id, finished);
      });
    return JSON.stringify({ taskId: task.id, worker: worker.name, status: "running" });
  }
  if (name === "collect_results") {
    const ids = Array.isArray(input.taskIds) ? input.taskIds.map(String) : [...tasks.keys()];
    const waitMs = Math.max(0, Math.min(25000, Number(input.waitMs) || 0));
    const deadline = Date.now() + waitMs;
    while (Date.now() < deadline && ids.some((id) => tasks.get(id)?.status === "running")) await new Promise((resolve) => setTimeout(resolve, 350));
    const collected = ids.map((id) => {
      const task = tasks.get(id);
      return task ? { taskId: task.id, worker: task.worker, provider: task.provider, model: task.model, role: task.role, status: task.status, output: task.output, diagnostics: task.diagnostics } : { taskId: id, status: "unknown" };
    });
    return JSON.stringify(collected, null, 2);
  }
  throw new Error(`Unknown tool: ${name}`);
}

const tools = [
  { name: "list_workers", description: "List the coding workers available in this named Mymux team. Use English for all agent communication.", inputSchema: { type: "object", properties: {}, additionalProperties: false } },
  { name: "delegate_task", description: "Start a bounded coding task on a team worker. The task is asynchronous; call collect_results later. At most three tasks can run simultaneously. Write the task in English, assign non-overlapping files where possible, and never ask workers to commit, push, or deploy.", inputSchema: { type: "object", properties: { worker: { type: "string", description: "Exact worker name from list_workers." }, task: { type: "string", description: "Task instructions in English, including scope and completion evidence." } }, required: ["worker", "task"], additionalProperties: false } },
  { name: "collect_results", description: "Wait briefly for and collect worker results. Call with taskIds returned by delegate_task; use waitMs up to 25000 and repeat while tasks are running. Results are in English.", inputSchema: { type: "object", properties: { taskIds: { type: "array", items: { type: "string" } }, waitMs: { type: "integer", minimum: 0, maximum: 25000 } }, additionalProperties: false } },
];

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
function closeTeam() {
  closing = true;
  rl.close();
  process.stdin.pause();
  for (const stop of activeChildren) stop("Team session closed");
}
rl.on("close", closeTeam);
process.once("SIGTERM", closeTeam);
process.once("SIGINT", closeTeam);
rl.on("line", async (line) => {
  let message;
  try { message = JSON.parse(line); } catch { return; }
  if (!message || !message.method || message.id === undefined) return;
  if (message.method === "initialize") {
    send({ jsonrpc: "2.0", id: message.id, result: { protocolVersion: message.params?.protocolVersion || "2024-11-05", capabilities: { tools: {} }, serverInfo: { name: "mymux-team", version: "1.0.0" } } });
    return;
  }
  if (message.method === "ping") { send({ jsonrpc: "2.0", id: message.id, result: {} }); return; }
  if (message.method === "tools/list") { send({ jsonrpc: "2.0", id: message.id, result: { tools } }); return; }
  if (message.method === "tools/call") {
    try { result(message.id, await handleTool(message.params?.name, message.params?.arguments || {})); }
    catch (error) { result(message.id, String(error?.message || error), true); }
    return;
  }
  send({ jsonrpc: "2.0", id: message.id, error: { code: -32601, message: "Method not found" } });
});
