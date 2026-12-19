// Session-panel rail, team guide and the saved-command team form, run against
// the real frontend with the stubbed Tauri bridge.
//   node scripts/terminal-harness/team-panel-ui.mjs [frontendDir] [shotDir]
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { boot, sleep } from "./harness.mjs";

const h = await boot(process.argv[2] || "crates/mycli-desktop/frontend", { size: "1400,900" });
const shotDir = process.argv[3] && process.argv[3] !== "check" ? process.argv[3] : null;
const { ev, send } = h;
const shot = async (name) => {
  if (!shotDir) return;
  const s = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path.join(shotDir, name), Buffer.from(s.result.data, "base64"));
};
const rect = (sel) => ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)})?.getBoundingClientRect();
  return b ? {x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height)} : null; })()`);
const hit = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); const b = e.getBoundingClientRect();
  const at = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return at === e || e.contains(at); })()`);
let failed = 0;
const step = async (name, fn) => {
  try { await fn(); console.log(`ok   ${name}`); }
  catch (e) { failed++; console.log(`FAIL ${name}\n     ${e.message.split("\n")[0]}`); }
};

try {
  await ev(`document.querySelectorAll("#whatsnew-modal, #restore-session-modal").forEach(m => m.classList.add("hidden"))`);

  await step("collapsed session panel keeps a rail with a clickable expand button", async () => {
    if (!(await ev('sessionPanel.classList.contains("collapsed")'))) await ev("toggleSessionPanel()");
    await sleep(350);
    const panel = await rect("#session-panel");
    assert.ok(panel.w >= 30 && panel.w <= 40, `rail width ${panel.w}`);
    const btn = await rect("#btn-toggle-sessions");
    assert.ok(btn.w > 0 && btn.h > 0, "expand button has no box");
    assert.ok(await hit("#btn-toggle-sessions"), "expand button is covered");
    assert.equal((await rect("#session-list")).w, 0, "session list still visible in rail");
    await shot("1-rail.png");
    await ev('document.getElementById("btn-toggle-sessions").click()');
    await sleep(350);
    assert.equal(await ev('sessionPanel.classList.contains("collapsed")'), false);
    assert.ok((await rect("#session-panel")).w > 100, "panel did not expand");
    assert.ok(await hit("#btn-toggle-sessions"), "collapse button hidden after expanding");
  });

  await ev(`document.querySelector('.sidebar-tab[data-tab="commands"]').click()`);
  await sleep(100);

  await step("Commands header buttons stay inside the header", async () => {
    const header = await rect("#sidebar-header");
    for (const sel of ["#btn-add"]) {
      const b = await rect(sel);
      assert.ok(b.y >= header.y && b.y + b.h <= header.y + header.h, `${sel} overflows header`);
    }
    assert.equal(await ev('!!document.querySelector("#sidebar-header #btn-create-team")'), false);
  });

  await step("team section explains how to use it", async () => {
    await ev('document.getElementById("auto-team-help").open = true');
    const text = await ev('document.getElementById("auto-team-help").textContent');
    assert.match(text, /로컬 터미널/);
    assert.match(text, /리더 터미널에/);
    assert.ok(await hit("#btn-auto-team"));
    assert.ok(await hit("#btn-create-team"));
    await shot("2-team-help.png");
  });

  await step("team form replaces window.prompt and saves lead + workers", async () => {
    await ev(`window.__prompts = 0; window.prompt = () => { window.__prompts++; return null; };
      localStorage.removeItem(HARNESS_TEAMS_KEY);
      savedCmds = [
        {id: "c1", name: "cl", command: "claude --dangerously-skip-permissions"},
        {id: "c2", name: "haiku", command: "claude --model haiku"},
        {id: "c3", name: "opus", command: "claude --model=opus"},
        {id: "x1", name: "cy", command: "codex --yolo"},
        {id: "x2", name: "co5", command: "codex --model gpt-5.5"},
        {id: "g1", name: "c&p", command: "git add -A"},
      ];`);
    await ev('document.getElementById("btn-create-team").click()');
    await sleep(100);
    assert.equal(await ev("__prompts"), 0);
    assert.equal(await ev('document.getElementById("team-modal").classList.contains("hidden")'), false);
    assert.equal(await ev('document.activeElement.id'), "team-name");
    assert.equal(await ev('document.querySelectorAll("#team-lead option").length'), 3);
    // Claude Code commands (any model) and Codex commands are all offered as workers.
    assert.equal(await ev('document.querySelectorAll("#team-workers input").length'), 5);
    assert.match(await ev('document.getElementById("team-workers").textContent'), /haiku · Claude Code haiku/);
    await shot("3-team-form.png");
    await ev('document.getElementById("team-confirm").click()');
    assert.match(await ev('document.getElementById("team-error").textContent'), /팀 이름/);
    await ev('document.getElementById("team-name").value = "Mymux 팀"; document.getElementById("team-confirm").click()');
    assert.match(await ev('document.getElementById("team-error").textContent'), /작업자/);
    await ev(`for (const v of ["c2", "c3", "x2"]) document.querySelector('#team-workers input[value="' + v + '"]').checked = true;
      document.getElementById("team-confirm").click()`);
    assert.equal(await ev('document.getElementById("team-modal").classList.contains("hidden")'), true);
    const teams = await ev("readHarnessTeams()");
    assert.equal(teams.length, 1);
    assert.deepEqual(teams[0].commandIds, ["c1", "c2", "c3", "x2"]);
    assert.equal(await ev('document.querySelector("#harness-teams .harness-team-run").textContent'), "Mymux 팀");
    await shot("4-team-saved.png");
  });

  await step("launching a saved team sends Claude workers with their models", async () => {
    await ev(`window.__mcp = null; const prev = invoke;
      invoke = async (cmd, args) => { if (cmd === "prepare_harness_mcp") { __mcp = args; return "C:/t/mcp.json"; } return prev(cmd, args); };
      launchHarnessTeam(readHarnessTeams()[0])`);
    await sleep(300);
    assert.deepEqual(await ev("__mcp.workers"), [
      { name: "haiku", provider: "claude", model: "haiku" },
      { name: "opus", provider: "claude", model: "opus" },
      { name: "co5", provider: "codex", model: "gpt-5.5" },
    ]);
  });

  await step("in-app browser is hidden and links go to the OS browser", async () => {
    assert.equal(await ev('getComputedStyle(document.getElementById("btn-toggle-browser")).display'), "none");
    const tab = await ev('(() => { const t = document.getElementById("browser-tab"); return t ? getComputedStyle(t).display : "absent"; })()');
    assert.ok(tab === "none" || tab === "absent", `browser tab display ${tab}`);
    await ev("toggleBrowserEnabled()");
    await sleep(100);
    assert.equal(await ev("browserTabActive"), false);
    assert.equal(await ev('document.getElementById("browser-panel").classList.contains("hidden")'), true);
    await ev(`window.__opened = []; const prev2 = invoke;
      invoke = async (cmd, args) => { if (cmd === "open_external") { __opened.push(args.path); return null; } return prev2(cmd, args); };
      openLinkFromTerminal("https://example.com/a")`);
    await sleep(100);
    assert.deepEqual(await ev("__opened"), ["https://example.com/a"]);
    assert.equal(await ev("browserTabActive"), false);
  });

  await step("Escape closes the form; no saved commands shows guidance", async () => {
    await ev('savedCmds = []; document.getElementById("btn-create-team").click()');
    assert.match(await ev('document.getElementById("team-error").textContent'), /먼저 저장/);
    await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    await sleep(50);
    assert.equal(await ev('document.getElementById("team-modal").classList.contains("hidden")'), true);
  });

  await step("typing in the team name goes to the input, not the terminal", async () => {
    await ev(`savedCmds = [{id: "c1", name: "cl", command: "claude"}, {id: "x1", name: "cy", command: "codex"}];
      window.__ptyWrites = []; const prev3 = invoke;
      invoke = async (cmd, args) => { if (cmd === "pty_write") __ptyWrites.push(args); return prev3(cmd, args); };
      document.getElementById("btn-create-team").click()`);
    await sleep(300);
    await send("Input.insertText", { text: "abc" });
    await sleep(200);
    assert.equal(await ev('document.getElementById("team-name").value'), "abc");
    assert.equal(await ev("__ptyWrites.length"), 0);
    await ev("closeHarnessTeamModal()");
  });

  const errors = h.errors.filter((e) => !/favicon/i.test(e));
  await step("no page errors", async () => assert.deepEqual(errors, []));
} finally {
  h.close();
}
console.log(failed ? `${failed} failed` : "all passed");
process.exit(failed ? 1 : 0);
