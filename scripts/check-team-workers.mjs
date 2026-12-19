import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import test from "node:test";

test("MCP worker dispatch, model routing, failure and disconnect", { timeout: 18000 }, async () => {
  const root = await mkdtemp(path.join(tmpdir(), "mymux team test "));
  const bin = path.join(root, "bin");
  const state = path.join(root, "state");
  const server = fileURLToPath(new URL("../crates/mycli-desktop/resources/mymux-team-mcp.mjs", import.meta.url));
  const providers = { codex: "@openai/codex", claude: "@anthropic-ai/claude-code", opencode: "opencode-ai" };
  const workers = Object.keys(providers).map(provider => ({
    name: provider + " worker", provider, model: provider === "opencode" ? "mock/model-free" : "test-model", role: "review",
  }));
  delete workers[0].provider; // Existing Codex-only teams.
  const task = 'Inspect a & b | $param "quote"\n한글';
  let proc;
  try {
    await mkdir(bin);
    for (const [provider, packageName] of Object.entries(providers)) {
      const fixture = `#!${process.execPath}
const fs = require("node:fs");
const argv = process.argv.slice(2);
const input = fs.readFileSync(0, "utf8");
if (!input.includes("Your role: review")) process.exit(2);
if (input.includes("WAIT_FOR_CANCEL")) {
  fs.writeFileSync("worker-ready", String(process.pid)); setInterval(() => {}, 30000);
} else if (input.includes("FAIL_WORKER")) {
  console.log(JSON.stringify({ type: "error", error: { data: { message: "model unavailable" } } }));
} else {
  const text = JSON.stringify({ argv, task: input.split("ASSIGNED TASK:\\n")[1], cwd: process.cwd() });
  if ("${provider}" === "codex") console.log(text);
  if ("${provider}" === "claude") console.log(JSON.stringify({ result: text }));
  if ("${provider}" === "opencode") console.log(JSON.stringify({ type: "text", part: { text } }));
}`;
      if (process.platform === "win32") {
        const pkg = path.join(bin, "node_modules", packageName);
        await mkdir(pkg, { recursive: true });
        await writeFile(path.join(pkg, "package.json"), JSON.stringify({ bin: { [provider]: "./cli.cjs" } }));
        await writeFile(path.join(pkg, "cli.cjs"), fixture);
      } else {
        const cli = path.join(bin, provider);
        await writeFile(cli, fixture);
        await chmod(cli, 0o755);
      }
    }
    proc = spawn(process.execPath, [server, "--cwd", root, "--state-dir", state, "--workers-json", JSON.stringify(workers)],
      { env: { ...process.env, PATH: bin }, stdio: ["pipe", "pipe", "inherit"], windowsHide: true });
    const lines = createInterface({ input: proc.stdout })[Symbol.asyncIterator]();
    let sequence = 0;
    const call = async (method, params) => {
      proc.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: ++sequence, method, params }) + "\n");
      const { value } = await lines.next();
      const reply = JSON.parse(value);
      assert.equal(reply.id, sequence);
      return reply.result;
    };
    const tool = async (name, args = {}) => {
      const result = await call("tools/call", { name, arguments: args });
      assert.ok(!result.isError, result.content[0].text);
      return JSON.parse(result.content[0].text);
    };
    assert.equal((await call("initialize", {})).serverInfo.name, "mymux-team");
    assert.deepEqual((await tool("list_workers")).map(w => w.provider), Object.keys(providers));
    const argsFor = {
      codex: ["exec", "--sandbox", "workspace-write", "--skip-git-repo-check", "--model", "test-model", "-"],
      claude: ["-p", "--output-format", "json", "--permission-mode", "acceptEdits", "--model", "test-model"],
      opencode: ["run", "--format", "json", "--model", "mock/model-free"],
    };
    const collect = async taskId => (await tool("collect_results", { taskIds: [taskId], waitMs: 3000 }))[0];
    for (const worker of workers) {
      const { taskId } = await tool("delegate_task", { worker: worker.name, task });
      const result = await collect(taskId);
      assert.equal(result.status, "completed", result.diagnostics);
      assert.deepEqual(JSON.parse(result.output), { argv: argsFor[result.provider], task, cwd: root });
      const saved = JSON.parse(await readFile(path.join(state, "tasks", taskId + ".json"), "utf8"));
      assert.equal(saved.model, worker.model);
      assert.equal(saved.role, worker.role);
      assert.equal(saved.status, "completed");
    }
    const failed = await tool("delegate_task", { worker: "opencode worker", task: "FAIL_WORKER" });
    const err = await collect(failed.taskId);
    assert.equal(err.status, "failed");
    assert.match(err.diagnostics, /model unavailable/);
    const waiting = await tool("delegate_task", { worker: "claude worker", task: "WAIT_FOR_CANCEL" });
    let pid;
    for (let i = 0; i < 100 && !pid; i++) {
      await delay(20);
      pid = await readFile(path.join(root, "worker-ready"), "utf8").then(Number, () => 0);
    }
    assert.ok(pid);
    const exited = once(proc, "exit");
    proc.stdin.end();
    await exited;
    const cancelled = JSON.parse(await readFile(path.join(state, "tasks", waiting.taskId + ".json"), "utf8"));
    assert.equal(cancelled.status, "cancelled");
    assert.throws(() => process.kill(pid, 0));
  } finally {
    proc?.stdin.end();
    await rm(root, { recursive: true, force: true });
  }
});
