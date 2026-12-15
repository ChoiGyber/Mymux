// Copied next to the per-session lead.json and mcp.json by Mymux.
const { readFileSync } = require("node:fs");
const { spawnSync } = require("node:child_process");
const path = require("node:path");

const instructions = [
  "You coordinate this Mymux team. Wait for the user's request before starting work.",
  "For each request, decide which work benefits from collaboration. Use mymux_team.list_workers to discover available CLI providers, models and strengths.",
  "Choose the best fit for each task yourself. Give independent workers bounded, non-overlapping scopes; use a different worker for independent verification when useful.",
  "Prefer available local or free models for bounded exploration and first-pass review. Use a capable coding CLI for complex implementation and synthesis. Respect any provider or model constraints the user gives you.",
  "Use mymux_team.delegate_task for assignments and mymux_team.collect_results until each assignment finishes. Workers must not launch teams or delegate recursively.",
  "Inspect results, verify changes and checks, and explain any failed or unfinished tasks. Respond to the user in their language.",
].join(" ");

function launch(sessionDir = __dirname, spawn = spawnSync) {
  const { lead, cwd, executable } = JSON.parse(readFileSync(path.join(sessionDir, "lead.json"), "utf8"));
  if (lead !== "claude") throw new Error("Claude Code is required as team lead.");
  if (!path.isAbsolute(executable) || !path.isAbsolute(cwd)) throw new Error("Expected absolute team executable and workspace paths.");
  const configPath = path.join(sessionDir, "mcp.json");
  const allowed = ["list_workers", "delegate_task", "collect_results"].map(name => "mcp__mymux_team__" + name);
  const args = ["--mcp-config", configPath, "--allowedTools", allowed.join(","), "--append-system-prompt", instructions];
  // Inherit the Mymux PTY so the user can enter the first request, answer CLI
  // permission prompts and keep talking to the same lead after a worker exits.
  const result = spawn(executable, args, { cwd, stdio: "inherit" });
  if (result.error) throw result.error;
  return result.status ?? 1;
}

if (require.main === module) {
  try { process.exitCode = launch(); }
  catch (error) {
    console.error("Mymux team lead: " + error.message);
    process.exitCode = 1;
  }
}
module.exports = { launch };
