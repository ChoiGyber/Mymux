// Drive the real xterm selection and key handlers. The harness records PTY writes.
import assert from "node:assert/strict";
import { boot, sleep } from "./harness.mjs";

const h = await boot(process.argv[2] || "crates/mycli-desktop/frontend", { query: "?echo=off" });
const { ev, send } = h;
const writes = () => ev("window.__ptyWrites.map(({id, data}) => ({id, data}))");
const resetWrites = () => ev("window.__ptyWrites.length = 0");
const key = async (name, code, modifiers = 0) => {
  for (const type of ["rawKeyDown", "keyUp"]) {
    await send("Input.dispatchKeyEvent", { type, key: name, code: name, windowsVirtualKeyCode: code, modifiers });
  }
};
const mouse = (type, point, down = false) => send("Input.dispatchMouseEvent", {
  type, ...point, button: type === "mouseMoved" ? "none" : "left",
  buttons: down ? 1 : 0, clickCount: type === "mouseMoved" ? 0 : 1,
});
const center = (id, selector) => ev(`(() => {
  const r = terminals.get(${id}).paneEl.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
  if (!r.width || !r.height) throw new Error("element is hidden");
  return {x: r.left + r.width / 2, y: r.top + r.height / 2};
})()`);

try {
  await ev(`(async () => {
    document.querySelector("#whatsnew-modal")?.classList.add("hidden");
    window.__TAURI_PLUGIN_CLIPBOARD_MANAGER__ = { writeText: async text => { window.__copied = text; } };
    await splitPane("horizontal");
  })()`);
  const [source, destination] = await ev("[...terminals.keys()]");
  const sourceTab = await ev("activeTabIdx");
  const third = await ev("spawnTerminal()");
  await resetWrites();
  for (const [name, next] of [
    ["PageDown", source], ["PageDown", destination], ["PageDown", third],
    ["PageUp", destination], ["PageUp", source], ["PageUp", third],
  ]) {
    await key(name, name === "PageDown" ? 34 : 33, 10);
    assert.equal(await ev("focusedPaneId"), next, name);
    assert.equal(await ev(`terminals.get(${next}).term.textarea === document.activeElement`), true);
  }
  assert.deepEqual(await writes(), [], "navigation keys leaked to the PTY");
  await ev(`switchToTab(${sourceTab}); setFocusedPane(${source}); toggleBroadcast()`);
  await sleep(200);
  await ev(`Promise.all([
    new Promise(r => terminals.get(${source}).term.write("\\x1b[2J\\x1b[Halpha\\r\\nbeta", r)),
    new Promise(r => terminals.get(${destination}).term.write("\\x1b[?2004h", r))
  ])`);
  const [start, end] = await ev(`(() => {
    const { term } = terminals.get(${source});
    const r = term.element.querySelector(".xterm-screen").getBoundingClientRect();
    const w = r.width / term.cols, h = r.height / term.rows;
    return [{x: r.left + 0.1 * w, y: r.top + 0.5 * h}, {x: r.left + 4.1 * w, y: r.top + 1.5 * h}];
  })()`);
  await mouse("mousePressed", start, true);
  await mouse("mouseMoved", end, true);
  await mouse("mouseReleased", end);
  await sleep(220);
  const selection = await ev(`terminals.get(${source}).term.getSelection()`);
  assert.equal(selection.replace(/\r\n/g, "\n"), "alpha\nbeta", "mouse selection");
  assert.equal(await ev("window.__copied"), selection, "selection auto-copy");
  const handle = await center(source, ".pane-selection-handle");
  const target = await center(destination, ".xterm-screen");
  await resetWrites();
  const beginDrag = async () => {
    await mouse("mouseMoved", handle);
    await mouse("mousePressed", handle, true);
    await mouse("mouseMoved", target, true);
    assert.equal(await ev(`terminals.get(${destination}).paneEl.classList.contains("selection-drop-target")`), true);
  };
  await beginDrag();
  await key("Escape", 27);
  await mouse("mouseReleased", target);
  await sleep(100);
  assert.deepEqual(await writes(), [], "Escape should cancel the drop");
  await beginDrag();
  await mouse("mouseReleased", target);
  await sleep(100);
  assert.deepEqual(await writes(), [{ id: destination, data: "\x1b[200~alpha\rbeta\x1b[201~" }],
    "drop must send exactly the bracketed selection to the destination, even with broadcast enabled");
  await resetWrites();
  for (const id of [destination, third]) {
    await ev(`setFocusedPane(${source}); togglePaneZoom()`);
    await sleep(150);
    const zoomedHandle = await center(source, ".pane-selection-handle");
    const row = await ev(`(() => {
      const r = document.querySelector('.session-item[data-pty-id="${id}"]').getBoundingClientRect();
      return {x: r.left + r.width / 2, y: r.top + r.height / 2};
    })()`);
    if (id === third) {
      // Losing pointer capture during a refit must still permit an in-window drop.
      await ev(`document.addEventListener("gotpointercapture", e => {
        e.target.releasePointerCapture(e.pointerId);
      }, {once: true, capture: true})`);
    }
    await mouse("mousePressed", zoomedHandle, true);
    await mouse("mouseMoved", row, true);
    await mouse("mouseReleased", row);
    await sleep(100);
    const data = id === third ? "alpha\rbeta" : "\x1b[200~alpha\rbeta\x1b[201~";
    assert.deepEqual(await writes(), [{id, data}], "sidebar drop targets only the chosen session");
    assert.equal(await ev("focusedPaneId"), id);
    assert.equal(await ev("zoomedPaneId"), null, "new session should be visible");
    await resetWrites();
  }
  assert.deepEqual(h.errors, []);
  console.log("Passed session navigation, text selection auto-copy, drag cancellation and targeted paste.");
} finally {
  h.close();
}
