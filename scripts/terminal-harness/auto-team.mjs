// Exercise the opt-in action against the real frontend and stubbed Tauri bridge.
import assert from "node:assert/strict";
import { boot, sleep } from "./harness.mjs";

const h = await boot(process.argv[2] || "crates/mycli-desktop/frontend");
const { ev } = h;
const clickTeam = () => ev('document.getElementById("btn-auto-team").click()');
const ready = async () => {
  for (let i = 0; i < 40; i++) {
    if (await ev('!document.getElementById("btn-auto-team").disabled')) return;
    await sleep(100);
  }
  assert.fail("team discovery or launch timed out");
};
try {
  assert.equal(await ev("window.__invokeCounts.discover_team_workers || 0"), 0);
  assert.equal(await ev("window.__invokeCounts.list_team_tasks || 0"), 0);
  const source = await ev("focusedPaneId");
  await ev(`window.__teamCalls = []; const originalInvoke = invoke;
    invoke = async (cmd, args) => {
      if (["discover_team_workers", "prepare_team_lead", "pty_spawn", "list_team_tasks"].includes(cmd))
        window.__teamCalls.push({cmd, args});
      const value = await originalInvoke(cmd, args);
      if (cmd !== "pty_spawn" || !args.includeIdentity) return value;
      const attached = Boolean(args.teamInstance && window.__keepAlive);
      return {id:value, sessionKey:args.sessionKey, attached,
        instance: attached ? args.teamInstance : crypto.randomUUID()};
    };
    terminals.get(focusedPaneId).cwd = "C:/work/a & b";
    window.__stubReplies = {discover_team_workers: {lead: "codex", workers: [{name:"Codex"}], warnings: ["Claude CLI unavailable"]}};
  `);
  await clickTeam();
  await ready();
  assert.match(await ev('document.getElementById("auto-team-status").textContent'), /CLI unavailable/);
  assert.equal(await ev("terminals.size"), 1);
  await ev(`__stubReplies.discover_team_workers = {
      lead: "claude", workers: [{name:"Qwen", model:"example/qwen:free", provider:"opencode", role:"review"}], warnings:["DeepSeek unavailable"]
    };
    __stubReplies.prepare_team_lead = "C:/path with spaces/lead.cjs";
    __stubReplies.list_team_tasks = [{id:"one", worker:"Qwen", status:"completed", prompt:"Review", output:"<img src=x>", diagnostics:""}];
  `);
  await clickTeam();
  await ready();
  const firstTeam = await ev("focusedPaneId");
  const recorded = await ev("__teamCalls");
  const prepared = recorded.find(c => c.cmd === "prepare_team_lead").args;
  assert.equal(prepared.cwd, "C:/work/a & b");
  assert.equal(prepared.workers[0].model, "example/qwen:free");
  const spawn = recorded.find(c => c.cmd === "pty_spawn").args;
  assert.equal(spawn.shell, "node");
  assert.equal(spawn.cwd, prepared.cwd);
  assert.deepEqual(spawn.args, ["C:/path with spaces/lead.cjs"]);
  assert.match(await ev('document.getElementById("auto-team-roster").textContent'), /DeepSeek unavailable/);
  assert.match(await ev('document.querySelector("#auto-team-tasks pre").textContent'), /<img src=x>/);
  assert.equal(await ev('document.querySelector("#auto-team-tasks img") === null'), true);
  await ev(`focusSession(${source}); terminals.get(${source}).adoptedSsh = {host: "test"}`);
  await clickTeam();
  assert.equal(await ev('document.getElementById("auto-team-activity").hidden'), true);
  assert.equal(await ev("__invokeCounts.discover_team_workers"), 2);
  await ev(`terminals.get(${source}).adoptedSsh = null; focusSession(${firstTeam})`);
  await clickTeam();
  await ready();
  const ids = await ev('__teamCalls.filter(c => c.cmd === "prepare_team_lead").map(c => c.args.teamId)');
  assert.equal(new Set(ids).size, 2);
  await ev(`(async () => {
    terminals.get(focusedPaneId).session.lastCmd = "team prompt should never be replayed";
    window.__flat = collectSession().tabs.at(-1);
    await splitPane("horizontal");
    window.__tree = collectSession().tabs.at(-1);
    for (const t of terminals.values()) delete t.session?.lastCmd;
  })()`);
  assert.equal(await ev("__flat.lastCmd"), null);
  assert.equal(await ev('JSON.stringify(__tree.tree).includes("team prompt should never be replayed")'), false);
  assert.ok(await ev('JSON.stringify(__tree.tree).includes(__flat.autoTeam.ptyInstance)'));
  assert.ok(await ev("__flat.autoTeam.ptyInstance"));
  for (const alive of [true, false]) {
    await ev(`(async () => {
      window.__keepAlive = ${alive};
      __stubReplies.session_load = { tabs: [__flat, __tree] };
      await restoreSession();
    })()`);
    const restored = await ev(`[...tabs.values()].slice(-2).map(tab => {
      const pane = terminals.get(tab.panes[0]);
      return {team: pane.autoTeam?.teamId || null, label: tab.label, cmd: pane.session.lastCmd || null};
    })`);
    for (const row of restored) {
      assert.equal(row.team, alive ? ids[1] : null);
      assert.equal(row.label.startsWith("협업"), alive);
      assert.equal(row.cmd, null);
    }
  }
  assert.equal(await ev('__teamCalls.filter(c => c.cmd === "prepare_team_lead").length'), 2);
  assert.equal(await ev('__teamCalls.filter(c => c.cmd === "pty_spawn" && c.args.shell === "node").length'), 2);
  assert.deepEqual(h.errors, []);
  console.log("Auto Team opt-in, PTY launch, worker status, SSH and live/dead team restore checks passed.");
} finally {
  h.close();
}
