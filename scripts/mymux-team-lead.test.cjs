const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { launch } = require("../crates/mycli-desktop/resources/mymux-team-lead.cjs");

function session(t, lead) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mymux team "));
  t.after(() => fs.rmSync(dir, { recursive: true }));
  const executable = path.join(dir, lead);
  const cwd = path.join(dir, "work");
  fs.writeFileSync(path.join(dir, "lead.json"), JSON.stringify({ lead, executable, cwd }));
  return { dir, executable, cwd };
}

test("Claude opens the requested workspace and waits for interactive input", t => {
  const { dir, executable, cwd } = session(t, "claude");
  const exit = launch(dir, (file, args, options) => {
    assert.equal(file, executable);
    assert.deepEqual(options, { cwd, stdio: "inherit" });
    assert.deepEqual(args.slice(0, 2), ["--mcp-config", path.join(dir, "mcp.json")]);
    assert.equal(args[2], "--allowedTools");
    assert.match(args[3], /mcp__mymux_team__delegate_task/);
    assert.equal(args[4], "--append-system-prompt");
    assert.match(args[5], /Wait for the user's request/);
    assert.match(args[5], /local or free models/);
    assert.equal(args.length, 6);
    return { status: 17 };
  });
  assert.equal(exit, 17);
});

test("other lead providers cannot launch", t => {
  for (const lead of ["codex", "opencode"]) {
    const { dir } = session(t, lead);
    assert.throws(() => launch(dir, () => assert.fail("unexpected lead launch")), /Claude Code is required/);
  }
});
