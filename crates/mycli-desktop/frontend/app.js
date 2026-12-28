// Globals - set after init
let invoke;

// Platform: on macOS we lock to the system shell (zsh) and use Mac-native
// monospace fonts; the Windows shell choices (Git Bash/PowerShell/CMD) are hidden.
const IS_MAC =
  /Mac/i.test(navigator.platform || "") ||
  /Mac OS X|Macintosh/i.test(navigator.userAgent || "");
// Windows (WebView2 over ConPTY) — for workarounds only that path needs.
const IS_WINDOWS =
  /Win/i.test(navigator.platform || "") ||
  /Windows/i.test(navigator.userAgent || "");

// Monochrome inline-SVG icons (use currentColor → theme-aware: white in dark, black in light)
const ICON = {
  globe: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.6 2.7 3.9 5.9 3.9 9s-1.3 6.3-3.9 9c-2.6-2.7-3.9-5.9-3.9-9S9.4 5.7 12 3z"/></svg>`,
  moon: `<svg class="icon" viewBox="0 0 24 24" fill="currentColor"><path d="M20 14.5A8 8 0 0 1 9.5 4 7 7 0 1 0 20 14.5z"/></svg>`,
  sun: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>`,
  drag: `<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="8" cy="6" r="1.5"/><circle cx="16" cy="6" r="1.5"/><circle cx="8" cy="12" r="1.5"/><circle cx="16" cy="12" r="1.5"/><circle cx="8" cy="18" r="1.5"/><circle cx="16" cy="18" r="1.5"/></svg>`,
  edit: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z"/></svg>`,
  memo: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h11l3 3v15H5z"/><path d="M16 3v4h4M8 11h8M8 15h8"/></svg>`,
  copy: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="11" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2"/></svg>`,
  eye: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/></svg>`,
  star: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z"/></svg>`,
  close: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>`,
  mic: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/></svg>`,
  search: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="m20 20-4.4-4.4"/></svg>`,
  plus: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`,
  save: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v11"/><path d="m8 11 4 4 4-4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>`,
  check: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>`,
  keyboard: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h.01M11 10h.01M15 10h.01M8 14h8"/></svg>`,
  play: `<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.8v14.4a1 1 0 0 0 1.5.9l11-7.2a1 1 0 0 0 0-1.8l-11-7.2A1 1 0 0 0 7 4.8z"/></svg>`,
  trash: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 3h6l1 4H8zM6 7l1 14h10l1-14M10 11v6M14 11v6"/></svg>`,
};

// Clipboard: lazy load
async function clipboardWrite(text) {
  try {
    const clip = window.__TAURI_PLUGIN_CLIPBOARD_MANAGER__;
    if (!clip || !clip.writeText) return false;
    await clip.writeText(text);
    return true;
  } catch {
    return false;
  }
}

// Paste into a terminal pane (Ctrl+V / Shift+Insert / right-click). An image on
// the clipboard (e.g. a screenshot) is saved to a temp PNG and its path is typed
// in, so Ctrl+V drops an attachable file path for the running tool (Claude Code
// / Codex). Falls back to clipboard text when there's no image.
// Text must go through term.paste(), not straight to the PTY: xterm wraps it in
// bracketed-paste markers when the app enabled that mode (bash/vim/Claude Code —
// without them each pasted line executes immediately) and normalizes \r\n to \r.
async function pasteIntoPane(id) {
  const entry = terminals.get(id);
  const feed = (text) => {
    armNotifyCycle(id); // paste is real user input — re-arm the task-done notify
    if (entry && entry.term) entry.term.paste(text);
    else invoke("pty_write", { id, data: text });
  };
  try {
    const imgPath = await invoke("paste_clipboard_image");
    if (imgPath) { feed(imgPath); return; }
  } catch {}
  try {
    const clip = window.__TAURI_PLUGIN_CLIPBOARD_MANAGER__;
    if (clip && clip.readText) {
      const text = await clip.readText();
      if (text) feed(text);
    }
  } catch {}
}

// ── DOM refs ──
let sidebar, btnToggleSidebar, btnNewTerminal;
let explorerPath, btnExplorerUp, explorerMode, fileListEl;
let cmdListEl, emptyEl, btnAdd;
let commandsPanel, btnToggleCommands, btnDockCommands, commandsDragHandle;
let modalOverlay, modalTitle, form, inputName, inputCommand, inputDesc, btnCancel;
let terminalTabs, terminalContainer, terminalWelcome;
let sshInput, sshPort, sshPassword, sshKeyfile, btnSshConnect;
let toastEl, acPopup, acList;
let sessionPanel, sessionListEl, btnToggleSessions, btnDetachSessions, btnSplitH, btnSplitV, btnEqualWidth, btnEqualHeight;
let sessionsWindowOpen = false;
let sessionsWindowOpening = false;
let sessionsWindowSnapshotTimer = null;
let btnTheme, explorerDrives;
let pendingTabCloseId = null;
let explorerDropUnlisten = null;
let explorerUploadUnlisten = null;
let activeSftpUpload = null;
let uploadAiPromptTail = Promise.resolve();
let explorerFocusGeneration = 0;
let explorerLoadGeneration = 0;

// ── State ──
let editingId = null;
const terminals = new Map(); // ptyId -> { term, fitAddon, paneEl, type }
let kickPtyPump = () => {}; // wakes the PTY output pump; set once it exists (setupListeners)
const tabs = new Map(); // tabIdx -> { root: PaneNode, el: DOM }
let activeTabIdx = null;
let activeTermId = null;
let focusedPaneId = null;
let draggingPaneId = null;
let tabCounter = 0;
let browserTabActive = false;
let browserTogglePending = false;
// The in-app browser is switched off as a product decision: no Browser tab,
// no 🌐 toolbar button, no palette entry, and web links open in the OS
// default browser. The code stays so the feature can be turned back on here.
const BROWSER_FEATURE = false;
let cdpWs = null;
let cdpMsgId = 0;
let lastFrameMeta = null;
let screenInputBound = false;
let browserMode = "native"; // 'native' (embedded WebView) | 'ai' (CDP screencast)
let nativeCurrentUrl = "";
let browserPages = [];
let activeBrowserPageId = null;
let browserInfoOpen = false;
let paneSyncPending = false;
let terminalFontSize = (function () {
  try {
    const v = parseInt(localStorage.getItem("mymux.termFontSize"), 10);
    if (Number.isInteger(v) && v >= 8 && v <= 40) return v;
  } catch {}
  return 14;
})();
const TERMINAL_FONT_FAMILIES = {
  d2coding: '"D2Coding", "Noto Sans Mono CJK KR", "Cascadia Code", "Consolas", monospace',
  cascadia: '"Cascadia Code", "Cascadia Mono", "Consolas", monospace',
  consolas: '"Consolas", "Courier New", monospace',
  system: IS_MAC
    ? 'ui-monospace, "SF Mono", "SFMono-Regular", "Menlo", "Monaco", monospace'
    : 'ui-monospace, "Cascadia Mono", "Segoe UI Mono", "Consolas", monospace',
};
const TERMINAL_FONT_KEY = "mymux.termFontFamily.v1";
let terminalFontKey = (() => {
  try {
    const value = localStorage.getItem(TERMINAL_FONT_KEY);
    if (value && Object.prototype.hasOwnProperty.call(TERMINAL_FONT_FAMILIES, value)) return value;
  } catch {}
  return IS_MAC ? "system" : "d2coding";
})();
function terminalFontFamily() {
  return TERMINAL_FONT_FAMILIES[terminalFontKey] || TERMINAL_FONT_FAMILIES.system;
}
// Letter spacing (자간) as a ratio of the font size — adjustable from the toolbar
// (자−/자+) and persisted. 0 = none; default ≈0.1 (~20% of a cell) because Korean/
// CJK glyphs look cramped at 0.
let letterSpacingRatio = (function () {
  try {
    const v = parseFloat(localStorage.getItem("mymux.termLetterSpacing"));
    if (Number.isFinite(v) && v >= 0 && v <= 0.4) return v;
  } catch {}
  return 0.1;
})();
// Effective per-cell letter spacing in px. On macOS this is forced to 0: WKWebView
// (WebKit) applies CSS `letter-spacing` as trailing space that xterm's DOM renderer
// does NOT fold into its cell-width measurement, so any non-zero value drifts every
// glyph a fraction of a cell to the right. Past ~a line that desyncs xterm's cursor
// column from zsh's ZLE model — characters land in the wrong column and zsh's
// erase-by-`\b \b` paints its space at the visible cursor, so Backspace looks like it
// types a space. SF Mono/Menlo are already comfortably spaced (unlike D2Coding's
// narrow CJK cells that the ratio was tuned for), so 0 is also the right look on Mac.
function effectiveLetterSpacing() {
  return IS_MAC ? 0 : terminalFontSize * letterSpacingRatio;
}
let savedCmds = [];
let currentInput = "";
const COMMAND_HISTORY_KEY = "mymux.commandHistory.v1";
const COMMAND_HISTORY_ENABLED_KEY = "mymux.commandHistory.enabled";
const COMMAND_HISTORY_LIMIT = 200;
let commandHistory = loadCommandHistory();
// When off, typed commands are no longer recorded and history entries stop
// appearing in the autocomplete popup. Stored history is kept so flipping it
// back on restores past suggestions. Default on. Toggle lives in the Commands panel.
let commandHistoryEnabled = localStorage.getItem(COMMAND_HISTORY_ENABLED_KEY) !== "0";
function setCommandHistoryEnabled(on) {
  commandHistoryEnabled = !!on;
  try { localStorage.setItem(COMMAND_HISTORY_ENABLED_KEY, on ? "1" : "0"); } catch {}
  if (!on) hideAutocomplete();
}
const SAVED_SUGGEST_ENABLED_KEY = "mymux.savedCommandSuggestions.enabled";
// The popup's other source: the saved commands (built-in seeds included). When
// off they are left out of the autocomplete popup only — the Commands panel
// still lists them, and alias+Enter still runs the full combo, because those are
// deliberate actions rather than suggestions. With both toggles off the popup
// has nothing to show, so showAutocomplete's empty-match branch hides it.
// Default on. Toggle lives next to the history one in the Commands panel.
let savedCommandSuggestionsEnabled = localStorage.getItem(SAVED_SUGGEST_ENABLED_KEY) !== "0";
function setSavedCommandSuggestionsEnabled(on) {
  savedCommandSuggestionsEnabled = !!on;
  try { localStorage.setItem(SAVED_SUGGEST_ENABLED_KEY, on ? "1" : "0"); } catch {}
  if (!on) hideAutocomplete();
}
let acSelectedIdx = -1;
let currentExplorerPath = "";
let currentSftpId = null;
let explorerBlockedPaneId = null;
// Explorer directory history (Chrome-style back/forward). Each entry is
// { path, sftpId }; explorerHistIdx points at the currently-shown entry.
let explorerHistory = [];
let explorerHistIdx = -1;
// Explorer file clipboard for copy/cut → paste into another folder (local only).
let fileClipboard = null; // { path, name, mode: 'copy' | 'cut' }
let explorerCtxEntry = null;
let explorerEntries = []; // current dir listing (for in-folder name search)
// Show dotfiles (names starting with ".", e.g. .env / .bashrc) in the explorer.
// Persisted; defaults to showing them so config files are reachable + editable.
let showHiddenFiles = (() => {
  try { return localStorage.getItem("mymux.showHidden") !== "false"; } catch { return true; }
})();
const COMMANDS_VISIBLE_KEY = "mymux.commandsVisible.v1";
const COMMANDS_FLOAT_KEY = "mymux.commandsFloating.v1";
let commandsVisible = (() => {
  try { return localStorage.getItem(COMMANDS_VISIBLE_KEY) === "true"; } catch { return false; }
})();

// ── Init: wait for both DOM and Tauri ──
window.addEventListener("DOMContentLoaded", async () => {
  // Wait for Tauri IPC to be ready
  while (!window.__TAURI__ || !window.__TAURI__.core) {
    await new Promise((r) => setTimeout(r, 50));
  }

  invoke = window.__TAURI__.core.invoke;
  if (IS_MAC && window.__TAURI__.event) {
    window.__TAURI__.event.listen("mymux-mac-input-source-changed", refreshMacTerminalInputSource)
      .catch((e) => console.warn("Keyboard input source listener unavailable", e));
  }

  // DOM refs
  sidebar = document.getElementById("sidebar");
  btnToggleSidebar = document.getElementById("btn-toggle-sidebar");
  btnNewTerminal = document.getElementById("btn-new-terminal");
  explorerPath = document.getElementById("explorer-path");
  // Clicking the path label copies the current directory to the clipboard.
  explorerPath.addEventListener("click", () => {
    if (!currentExplorerPath) return;
    clipboardWrite(currentExplorerPath);
    toast("Copied: " + currentExplorerPath);
  });
  btnExplorerUp = document.getElementById("btn-explorer-up");
  explorerMode = document.getElementById("explorer-mode");
  fileListEl = document.getElementById("file-list");
  cmdListEl = document.getElementById("command-list");
  commandsPanel = document.getElementById("panel-commands");
  btnToggleCommands = document.getElementById("btn-toggle-commands");
  btnDockCommands = document.getElementById("btn-dock-commands");
  commandsDragHandle = document.getElementById("commands-drag-handle");
  emptyEl = document.getElementById("empty-state");
  btnAdd = document.getElementById("btn-add");
  modalOverlay = document.getElementById("modal-overlay");
  modalTitle = document.getElementById("modal-title");
  form = document.getElementById("command-form");
  inputName = document.getElementById("input-name");
  inputCommand = document.getElementById("input-command");
  inputDesc = document.getElementById("input-description");
  btnCancel = document.getElementById("btn-cancel");
  terminalTabs = document.getElementById("terminal-tabs");
  terminalContainer = document.getElementById("terminal-container");
  terminalWelcome = document.getElementById("terminal-welcome");
  sshInput = document.getElementById("ssh-input");
  sshPort = document.getElementById("ssh-port");
  sshPassword = document.getElementById("ssh-password");
  sshKeyfile = document.getElementById("ssh-keyfile");
  btnSshConnect = document.getElementById("btn-ssh-connect");
  toastEl = document.getElementById("toast");
  acPopup = document.getElementById("autocomplete-popup");
  acList = document.getElementById("autocomplete-list");
  sessionPanel = document.getElementById("session-panel");
  sessionListEl = document.getElementById("session-list");
  btnToggleSessions = document.getElementById("btn-toggle-sessions");
  btnDetachSessions = document.getElementById("btn-detach-sessions");
  btnSplitH = document.getElementById("btn-split-h");
  btnSplitV = document.getElementById("btn-split-v");
  btnEqualWidth = document.getElementById("btn-equal-width");
  btnEqualHeight = document.getElementById("btn-equal-height");
  btnTheme = document.getElementById("btn-theme");
  explorerDrives = document.getElementById("explorer-drives");
  restoreCommandsPanelState();

  // Apply saved theme/accent before anything renders
  initTheme();
  setupWindowControls().catch((error) => console.warn("Window controls setup failed", error));

  try {
    await loadCommands();
    const home = await invoke("explorer_home_dir");
    await explorerGo(home, null);
    await loadDrives();
    renderExplorerFavorites();
  } catch (e) {
    console.error("Init error:", e);
  }
  await setupListeners();
  await setupSessionsWindowBridge();
  restorePanelState();
  initBrowserPanel();
  applyBrowserEnabled();

  // Preload the embedded D2Coding font so terminals measure the correct cell
  // size (fixed-width Korean). Once fonts finish, re-measure every open pane's
  // cell grid. NOTE: this microtask runs BEFORE restoreSession() below creates
  // the first session, so that session misses this pass — it's re-measured
  // again explicitly after restore (see the settle pass further down).
  try { await document.fonts.load('1em "D2Coding"'); } catch {}
  document.fonts.ready.then(() => remeasureFontCells());

  // Before the (possibly modal-gated) session restore below so the effort
  // poller starts even while the re-run dialog waits for the user.
  initCtxUsage();

  // Restore the previous session if one was saved; otherwise open a default terminal.
  try {
    const restored = await promptRestorePreviousSession();
    if (!restored) await maybeShowStartupGuide();
  } catch (e) {
    console.error("Session restore error:", e);
    try { await spawnTerminal(); } catch {}
  }

  // After the restore prompt settled (so modals never stack): first launch of
  // a new version shows the "업데이트 완료 — 수정사항" changelog modal.
  maybeShowWhatsNew();

  // Panes opened during restore/startup are sized before the container layout
  // AND the embedded font have settled. That leaves the first session fitted to
  // a stale cell metric — the prompt cursor lands left of the "$" — and possibly
  // 0 rows. fonts.ready already fired before restore created the pane, so the
  // pane missed it; re-measure cells (not just refit) once layout settles.
  requestAnimationFrame(() => requestAnimationFrame(() => remeasureFontCells()));
  setTimeout(() => remeasureFontCells(), 150);

  startFocusKeeper();
  startMacImeTrace();
  setupSessionResizer();
  setupCloseHandler();
});

// ── Voice input 🎙 ────────────────────────────────────────────────────────────
// Hold the button (or Ctrl+Space) to dictate into the focused pane. The
// engine is faster-whisper on this machine. (A Deepgram cloud engine was
// removed in v0.3.13.)
//
// The local path used to be unusable. It demanded an absolute path to an
// executable literally named faster-whisper.exe — something Mymux never
// shipped, never built and never described — while the field's placeholder
// suggested a python command that could not pass that check. The popover now
// states what to install, links it, and can verify the result.
const VOICE_KEYS = {
  opened: "mymux.voice.opened", // "1" once the user has opened the 🎙 settings
  localMode: "mymux.voice.localMode",
  runner: (mode) => `mymux.voice.runner.${mode}`,
  model: "mymux.voice.model",
  language: "mymux.voice.language",
  pushToTalk: "mymux.voice.pushToTalk",
};

// MediaRecorder in WebView2 only emits webm/opus, which whisper cannot read
// without ffmpeg beside it — the most common way a correct install still
// transcribes nothing. Decode here and hand the backend a plain 16 kHz mono
// WAV, which every engine reads natively. It is also a smaller payload.
async function blobToWav16k(blob) {
  const decodeContext = new AudioContext();
  let decoded;
  try {
    decoded = await decodeContext.decodeAudioData(await blob.arrayBuffer());
  } finally {
    decodeContext.close();
  }
  const rate = 16000;
  const frames = Math.max(1, Math.ceil(decoded.duration * rate));
  const offline = new OfflineAudioContext(1, frames, rate);
  const source = offline.createBufferSource();
  source.buffer = decoded;
  source.connect(offline.destination);
  source.start();
  const mono = (await offline.startRendering()).getChannelData(0);

  const bytes = new ArrayBuffer(44 + mono.length * 2);
  const view = new DataView(bytes);
  const ascii = (offset, text) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };
  ascii(0, "RIFF");
  view.setUint32(4, 36 + mono.length * 2, true);
  ascii(8, "WAVEfmt ");
  view.setUint32(16, 16, true); // PCM header size
  view.setUint16(20, 1, true); // format: PCM
  view.setUint16(22, 1, true); // channels
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  ascii(36, "data");
  view.setUint32(40, mono.length * 2, true);
  for (let i = 0; i < mono.length; i++) {
    const sample = Math.max(-1, Math.min(1, mono[i]));
    view.setInt16(44 + i * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
  }

  let binary = "";
  const raw = new Uint8Array(bytes);
  for (let i = 0; i < raw.length; i += 0x8000) {
    binary += String.fromCharCode.apply(null, raw.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

// What a click on a pane's mic button does. There is one microphone, so one
// recording at a time: a click while recording always stops that recording
// (never starts a second), and nothing can start while the last one is still
// being transcribed.
function voiceButtonAction(state, paneId) {
  if (state.phase === "transcribing") return "ignore";
  if (state.phase === "recording") return "stop";
  return "start";
}

// When a recording stops by itself. One started with a pane's mic button
// (click to start, click again to stop) also stops once the speaker has been
// heard and then stays quiet for silenceMs. Every recording, push-to-talk
// included, stops at maxMs: a forgotten 4½-minute recording once ran past
// the transcription timeout. An object so the harness can shorten it.
const VOICE_LIMITS = { silenceMs: 3000, maxMs: 120000, minSpeechMs: 400 };

// One step of the silence detector, called once per animation frame with the
// input level (RMS of the analyser's latest window, 0..1) and the time in ms.
// `s` is the detector's state and starts as {}. Returns true when the
// recording should stop: at least minSpeechMs of speech has been heard (a
// click or a cough is not enough), and nothing since for silenceMs.
function voiceSilenceStep(s, rms, now, limits) {
  if (s.last === undefined) {
    Object.assign(s, { last: now, lastVoice: now, floor: rms, speechMs: 0 });
    return false;
  }
  const dt = now - s.last;
  s.last = now;
  // No frames run while the window is hidden; that time is not silence.
  if (dt > 500) {
    s.lastVoice += dt;
    return false;
  }
  // The noise floor drops with every quieter frame and rises only slowly, so
  // a noisy room raises the bar for what counts as speech while the pauses
  // between words keep pulling the floor back down.
  s.floor = rms < s.floor ? rms : s.floor + (rms - s.floor) * 0.002;
  if (rms > Math.max(0.012, s.floor * 4)) {
    s.speechMs += dt;
    s.lastVoice = now;
  }
  return s.speechMs >= limits.minSpeechMs && now - s.lastVoice >= limits.silenceMs;
}

// The one recording, shared by the pane mic buttons, the 🎙 popover's record
// button and Ctrl+Space. The target pane is fixed when recording starts.
// `discard` drops the recording without transcribing (its pane was closed).
// `fromPane`/`autoStop` mark a pane-button recording, which also stops on
// silence (see VOICE_LIMITS).
// voiceStart/voiceStop are filled in by setupVoiceInput().
let voiceState = { phase: "idle", target: null };
let voiceStart = async (_paneId, _options) => {};
let voiceStop = () => {};

// Every way a pane goes away (closePane, closeTab) calls this, so a recording
// never outlives its pane: it stops, and nothing it heard is transcribed.
function voiceDropIfTarget(ptyId) {
  if (voiceState.target === ptyId && voiceState.phase === "recording") {
    voiceState.discard = true;
    voiceStop();
  }
}

function onPaneMicClick(paneId) {
  const action = voiceButtonAction(voiceState, paneId);
  if (action === "start") voiceStart(paneId, { fromPane: true });
  else if (action === "stop") voiceStop();
}

function renderPaneMicButtons() {
  for (const [id, t] of terminals) {
    const button = t.paneEl?.querySelector(".pane-mic");
    if (!button) continue;
    const mine = voiceState.target === id;
    button.classList.toggle("recording", mine && voiceState.phase === "recording");
    button.classList.toggle("transcribing", mine && voiceState.phase === "transcribing");
  }
}

function setupVoiceInput() {
  const $ = (id) => document.getElementById(id);
  const pop = $("voice-popover");
  const toggle = $("btn-voice-input");
  const runner = $("voice-runner");
  const browse = $("voice-browse");
  const model = $("voice-model");
  const language = $("voice-language");
  const checkBtn = $("voice-check");
  const ptt = $("voice-ptt");
  const rec = $("voice-record");
  const status = $("voice-status");
  const indicator = $("voice-recording");
  if (!toggle || !rec || !pop) return;

  const read = (k, fallback) => localStorage.getItem(k) ?? fallback;
  const localMode = () =>
    pop.querySelector('input[name="voice-local-mode"]:checked')?.value || "standalone";

  // Before v0.3.13 the user picked between Deepgram and the local engine.
  // Someone who had picked the local engine has started setting it up.
  if (localStorage.getItem("mymux.voice.provider") === "faster-whisper") {
    localStorage.setItem(VOICE_KEYS.opened, "1");
  }
  localStorage.removeItem("mymux.voice.provider");
  const savedMode = read(VOICE_KEYS.localMode, "standalone");
  const savedModeInput = pop.querySelector(`input[name="voice-local-mode"][value="${savedMode}"]`);
  if (savedModeInput) savedModeInput.checked = true;
  model.value = read(VOICE_KEYS.model, "small");
  language.value = read(VOICE_KEYS.language, "ko");
  ptt.checked = read(VOICE_KEYS.pushToTalk, "1") !== "0";

  // The 🎙 button carries a dot while no runner is picked, so a half-finished
  // setup is visible without opening the popover. Only once the user has
  // opened the settings: someone who never uses voice input gets no dot.
  const syncReadiness = () => {
    toggle.classList.toggle("not-ready", !runner.value && read(VOICE_KEYS.opened, "") === "1");
  };
  const sync = () => {
    const mode = localMode();
    $("voice-guide-standalone").classList.toggle("hidden", mode !== "standalone");
    $("voice-guide-python").classList.toggle("hidden", mode !== "python");
    runner.value = read(VOICE_KEYS.runner(mode), "");
    runner.title = runner.value;
    runner.placeholder =
      mode === "python" ? "python.exe 를 선택하세요" : "faster-whisper-xxl.exe 를 선택하세요";
    syncReadiness();
  };
  sync();

  // One-click setup: a private Python + faster-whisper + the chosen model, all
  // installed by the backend, after which this popover wires itself to it. What
  // the manual guides describe is the same thing done by hand.
  const autoBtn = $("voice-auto-setup");
  const autoBar = $("voice-auto-bar");
  const autoMsg = $("voice-auto-msg");
  const autoHint = autoMsg.textContent;
  let managed = null; // { python, models } once the setup has run
  let setupBusy = false;

  const renderAuto = () => {
    if (setupBusy) return;
    autoMsg.classList.remove("voice-auto-ok");
    if (!managed) {
      autoBtn.textContent = "⚡ 자동 설치하고 바로 연결";
      autoMsg.textContent = autoHint;
    } else if (managed.models.includes(model.value)) {
      autoBtn.textContent = "🔄 다시 설치 / 업데이트";
      autoMsg.textContent = `✅ 설치됨 · 받은 모델: ${managed.models.join(", ")}`;
      autoMsg.classList.add("voice-auto-ok");
    } else {
      autoBtn.textContent = `⬇ ${model.value} 모델 받기`;
      autoMsg.textContent = "faster-whisper 는 설치돼 있지만 이 모델은 아직 받지 않았습니다.";
    }
  };
  const refreshManaged = async () => {
    try {
      managed = await invoke("voice_managed_status");
    } catch {
      managed = null;
    }
    // Local storage may have been cleared while the install is still on disk.
    if (managed && !read(VOICE_KEYS.runner("python"), "")) {
      localStorage.setItem(VOICE_KEYS.runner("python"), managed.python);
    }
    sync();
    renderAuto();
  };
  refreshManaged();

  autoBtn.addEventListener("click", async () => {
    if (setupBusy) return;
    setupBusy = true;
    autoBtn.disabled = true;
    autoBar.value = 0;
    autoBar.classList.remove("hidden");
    autoMsg.classList.remove("voice-auto-ok");
    autoMsg.textContent = "준비 중…";
    status.textContent = "";
    const events = window.__TAURI__ && window.__TAURI__.event;
    let unlisten = null;
    try {
      if (events) {
        unlisten = await events.listen("voice-setup-progress", (e) => {
          const p = e.payload || {};
          autoBar.max = p.total || 4;
          autoBar.value = Math.max(0, (p.step || 1) - 1);
          autoMsg.textContent =
            `[${p.step}/${p.total}] ${p.message}` + (p.detail ? ` · ${p.detail}` : "");
        });
      }
      const done = await invoke("voice_setup_local", { model: model.value });
      localStorage.setItem(VOICE_KEYS.runner("python"), done.python);
      localStorage.setItem(VOICE_KEYS.localMode, "python");
      const radio = pop.querySelector('input[name="voice-local-mode"][value="python"]');
      if (radio) radio.checked = true;
      autoBar.value = autoBar.max;
      let version = "";
      try {
        version = " · " + (await invoke("voice_check_local", { mode: "python", runnerPath: done.python }));
      } catch {}
      status.textContent = `✅ 설치를 마쳤습니다${version}. 이제 눌러서 말하면 바로 인식합니다.`;
    } catch (e) {
      status.textContent = "❌ " + String(e);
    } finally {
      if (unlisten) unlisten();
      setupBusy = false;
      autoBtn.disabled = false;
      autoBar.classList.add("hidden");
      await refreshManaged();
    }
  });

  toggle.onclick = () => {
    pop.classList.toggle("hidden");
    localStorage.setItem(VOICE_KEYS.opened, "1");
    syncReadiness();
  };
  for (const radio of pop.querySelectorAll('input[name="voice-local-mode"]')) {
    radio.addEventListener("change", () => {
      localStorage.setItem(VOICE_KEYS.localMode, localMode());
      status.textContent = "";
      sync();
    });
  }
  model.onchange = () => {
    localStorage.setItem(VOICE_KEYS.model, model.value);
    renderAuto();
  };
  language.onchange = () => localStorage.setItem(VOICE_KEYS.language, language.value);
  ptt.onchange = () => localStorage.setItem(VOICE_KEYS.pushToTalk, ptt.checked ? "1" : "0");

  for (const link of pop.querySelectorAll(".voice-link")) {
    link.addEventListener("click", () =>
      invoke("open_external", { path: link.dataset.url }).catch((e) => toast(String(e), true))
    );
  }
  for (const copy of pop.querySelectorAll(".voice-copy")) {
    copy.addEventListener("click", async () => {
      if (await clipboardWrite(copy.dataset.copy)) toast("복사했습니다.");
    });
  }
  $("voice-pip-run").addEventListener("click", () => {
    if (!focusedPaneId || !terminals.has(focusedPaneId)) {
      status.textContent = "터미널 패인을 먼저 선택하세요.";
      return;
    }
    sendMemoToPane(focusedPaneId, "pip install faster-whisper", false);
    pop.classList.add("hidden");
  });

  browse.addEventListener("click", async () => {
    try {
      const picked = await invoke("voice_pick_runner");
      if (!picked) return;
      localStorage.setItem(VOICE_KEYS.runner(localMode()), picked);
      runner.value = picked;
      runner.title = picked;
      status.textContent = "";
      syncReadiness();
    } catch (e) {
      status.textContent = String(e);
    }
  });

  checkBtn.addEventListener("click", async () => {
    if (!runner.value) {
      status.textContent = "먼저 실행 파일을 선택하세요.";
      return;
    }
    status.textContent = "확인 중…";
    try {
      status.textContent = "✅ " + (await invoke("voice_check_local", {
        mode: localMode(),
        runnerPath: runner.value,
      }));
    } catch (e) {
      status.textContent = "❌ " + String(e);
    }
  });

  let stream = null;
  let recorder = null;
  let chunks = [];
  let audioContext = null;
  let waveFrame = 0;
  let stopRequested = false; // stop pressed while the microphone was still opening
  const showRecording = (on) => indicator.classList.toggle("hidden", !on);
  // Each recording has a session number. A transcription that finishes after a
  // newer recording has started must not reset that recording's state.
  let voiceSession = 0;
  const setPhase = (phase, session) => {
    if (voiceState.session !== session) return;
    voiceState = phase === "idle" ? { phase, target: null } : { ...voiceState, phase };
    renderPaneMicButtons();
  };
  const releaseMicrophone = () => {
    cancelAnimationFrame(waveFrame);
    waveFrame = 0;
    if (audioContext) {
      audioContext.close().catch(() => {});
      audioContext = null;
    }
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
  };
  // Watches the input once per animation frame while recording:
  // - draws the level over the last few seconds into the recording pane's
  //   button as a bar graph that scrolls left: newest bar on the right, one bar
  //   every BAR_MS, bar height = loudness. (A raw oscilloscope trace jitters
  //   every frame and reads as noise, not as "I am being heard".) The bars fill
  //   whatever width the canvas has; a narrow pane gives it less.
  // - stops a pane-button recording once the speaker has gone quiet.
  // - shows the floating indicator for a pane-button recording while that
  //   pane is out of sight (another tab, the browser view), since its button,
  //   the only other sign that the microphone is open, can't be seen then.
  const watchInput = (analyser, target, session) => {
    const samples = new Uint8Array(analyser.fftSize);
    const color = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#4ea1ff";
    const height = 16;
    const BAR_W = 2, GAP = 1, BAR_MS = 70;
    const levels = new Array(Math.floor(56 / (BAR_W + GAP))).fill(0);
    const silence = {};
    let peak = 0;
    let lastBar = performance.now();
    const tick = () => {
      if (voiceState.session !== session || voiceState.phase !== "recording") return;
      analyser.getByteTimeDomainData(samples);
      let sum = 0;
      for (let i = 0; i < samples.length; i++) {
        const v = (samples[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / samples.length);
      const now = performance.now();
      if (voiceState.autoStop && voiceSilenceStep(silence, rms, now, VOICE_LIMITS)) {
        voiceStop();
        return;
      }
      // Speech sits at a small RMS; scale it up and soften it so ordinary talk
      // reaches most of the height while room noise stays near the floor.
      peak = Math.max(peak, Math.min(1, Math.sqrt(rms * 6)));
      if (now - lastBar >= BAR_MS) {
        lastBar = now;
        levels.shift();
        levels.push(peak);
        peak = 0;
      }
      const pane = terminals.get(target)?.paneEl;
      if (voiceState.fromPane) showRecording(!pane?.getClientRects().length);
      const canvas = pane?.querySelector(".pane-mic-wave");
      const width = canvas?.clientWidth || 0;
      if (width) {
        const dpr = window.devicePixelRatio || 1;
        if (canvas.width !== Math.round(width * dpr)) {
          canvas.width = Math.round(width * dpr);
          canvas.height = Math.round(height * dpr);
        }
        const g = canvas.getContext("2d");
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, width, height);
        g.fillStyle = color;
        const shown = Math.min(levels.length, Math.floor(width / (BAR_W + GAP)));
        const offset = width - shown * (BAR_W + GAP);
        for (let i = 0; i < shown; i++) {
          const h = Math.max(2, levels[levels.length - shown + i] * (height - 2));
          g.fillRect(offset + i * (BAR_W + GAP), (height - h) / 2, BAR_W, h);
        }
      }
      waveFrame = requestAnimationFrame(tick);
    };
    tick();
  };

  // What keeps the engine from transcribing, or "" when nothing does.
  // Checked before recording too, so the user hears about it before speaking
  // rather than after.
  const engineProblem = () => {
    const runnerPath = read(VOICE_KEYS.runner(localMode()), "");
    if (!runnerPath) return "아직 설치되지 않았습니다. 🎙 에서 [자동 설치하고 바로 연결] 을 눌러 주세요.";
    // A model that was never downloaded would be fetched mid-dictation and hit
    // the backend's timeout, so say what to do instead.
    if (managed && runnerPath === managed.python && !managed.models.includes(model.value)) {
      return `${model.value} 모델을 아직 받지 않았습니다. 🎙 에서 [${model.value} 모델 받기] 를 눌러 주세요.`;
    }
    return "";
  };
  const durationText = (ms) => (ms >= 60000 && ms % 60000 === 0 ? `${ms / 60000}분` : `${Math.round(ms / 1000)}초`);

  async function transcribe(blob) {
    // Checked again: the settings may have changed while recording.
    const problem = engineProblem();
    if (problem) throw Error(problem);
    const mode = localMode();
    const runnerPath = read(VOICE_KEYS.runner(mode), "");
    return await invoke("voice_transcribe_local", {
      audioBase64: await blobToWav16k(blob),
      mode,
      runnerPath,
      model: model.value,
      language: language.value,
    });
  }

  voiceStop = () => {
    if (recorder && recorder.state === "recording") recorder.stop();
    else if (voiceState.phase === "recording") stopRequested = true;
  };
  voiceStart = async (paneId, { fromPane = false } = {}) => {
    if (voiceState.phase === "recording") return;
    // A pane button waits for the previous result (its moving dots say why).
    // Push-to-talk and the popover may start the next utterance while the last
    // one is still being recognised, as they always could.
    if (voiceState.phase === "transcribing" && fromPane) return;
    const target = paneId;
    if (!target || !terminals.has(target)) {
      status.textContent = "터미널 패인을 먼저 선택하세요.";
      if (fromPane) toast(status.textContent, true);
      return;
    }
    const problem = engineProblem();
    if (problem) {
      status.textContent = problem;
      toast("음성 입력을 시작할 수 없습니다. " + problem, true);
      return;
    }
    stopRequested = false;
    const session = ++voiceSession;
    // A pane button is click-to-start, click-to-stop, so silence also stops
    // it. Push-to-talk and the popover button stop when released.
    voiceState = { phase: "recording", target, discard: false, session, fromPane, autoStop: fromPane };
    renderPaneMicButtons();
    let maxTimer = 0;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Stopped, or the pane closed, before the microphone even opened.
      if (stopRequested || voiceState.discard) {
        releaseMicrophone();
        setPhase("idle", session);
        return;
      }
      chunks = [];
      recorder = new MediaRecorder(stream);
      const mr = recorder;
      const recorded = chunks; // the next recording gets a fresh array
      mr.ondataavailable = (x) => { if (x.data.size) recorded.push(x.data); };
      mr.onstop = async () => {
        clearTimeout(maxTimer);
        recorder = null;
        releaseMicrophone();
        showRecording(false);
        if (voiceState.discard) {
          status.textContent = "";
          setPhase("idle", session);
          return;
        }
        setPhase("transcribing", session);
        status.textContent = "인식 중…";
        try {
          const blob = new Blob(recorded, { type: mr.mimeType || "audio/webm" });
          let text = String(await transcribe(blob))
            .replace(/[\r\n\x00-\x1f]+/g, " ")
            .trim();
          if (text && terminals.has(target)) terminals.get(target).term.paste(text);
          status.textContent = text ? "입력했습니다." : "인식된 말이 없습니다.";
        } catch (e) {
          status.textContent = String(e);
          toast("음성 인식 실패: " + String(e), true);
        } finally {
          setPhase("idle", session);
        }
      };
      mr.start();
      maxTimer = setTimeout(() => {
        if (voiceState.session !== session || voiceState.phase !== "recording") return;
        const note = `녹음이 최대 길이(${durationText(VOICE_LIMITS.maxMs)})에 도달해 멈췄습니다. 지금까지 녹음한 내용을 인식합니다.`;
        toast(note);
        voiceStop();
      }, VOICE_LIMITS.maxMs);
      try {
        audioContext = new AudioContext();
        const analyser = audioContext.createAnalyser();
        // ~43 ms at 48 kHz: one window per frame covers the input without
        // gaps, so the silence detector does not miss short syllables.
        analyser.fftSize = 2048;
        audioContext.createMediaStreamSource(stream).connect(analyser);
        watchInput(analyser, target, session);
      } catch {} // only the waveform and the silence stop; recording goes on without them
      // A pane button shows the waveform instead of the floating indicator,
      // which watchInput brings up only while that pane is out of sight.
      indicator.textContent = fromPane ? "🎤 녹음 중… 말을 멈추면 자동으로 인식합니다" : "🎤 녹음 중…";
      if (!fromPane) showRecording(true);
      status.textContent = fromPane
        ? "녹음 중 — 말을 멈추면 자동으로 인식합니다. 패인의 마이크 버튼을 다시 눌러도 됩니다."
        : "녹음 중 — 떼면 인식합니다.";
    } catch (e) {
      clearTimeout(maxTimer);
      recorder = null;
      releaseMicrophone();
      showRecording(false);
      status.textContent = String(e);
      toast("마이크를 열 수 없습니다: " + String(e), true);
      setPhase("idle", session);
    }
  };

  // Hold to talk. Only a press that began on this button (or Ctrl+Space) is
  // released here: a mouse merely passing over it must not stop a recording
  // that a pane's mic button started.
  let recHeld = false;
  const releaseRec = () => {
    if (!recHeld) return;
    recHeld = false;
    voiceStop();
  };
  rec.onpointerdown = (event) => {
    event.preventDefault();
    recHeld = true;
    voiceStart(focusedPaneId);
  };
  rec.onpointerup = releaseRec;
  rec.onpointercancel = releaseRec;
  rec.onpointerleave = (e) => { if (e.buttons === 0) releaseRec(); };

  // Push-to-talk is global, so it can be switched off: it otherwise swallows
  // Ctrl+Space from whatever is running in the focused pane.
  let shortcutActive = false;
  // The shortcut is swallowed here, before the terminal sees it: preventDefault
  // alone let xterm turn every press, and every auto-repeat while held, into a
  // NUL for the program (PowerShell opens its completion menu on Ctrl+Space).
  document.addEventListener("keydown", (e) => {
    if (!ptt.checked || !e.ctrlKey || e.altKey || e.shiftKey || e.code !== "Space") return;
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat) return;
    shortcutActive = true;
    rec.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 0, buttons: 1 }));
  }, true);
  document.addEventListener("keyup", (e) => {
    if (!shortcutActive || (e.code !== "Space" && e.key !== "Control")) return;
    e.preventDefault();
    e.stopPropagation();
    shortcutActive = false;
    rec.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 0, buttons: 0 }));
  }, true);
}

async function setupListeners() {
  setupVoiceInput();
  // Sidebar tabs
  document.querySelectorAll(".sidebar-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      if (tab.dataset.tab === "commands" && !commandsVisible) setCommandsVisible(true);
      document.querySelectorAll(".sidebar-tab").forEach((t) => t.classList.remove("active"));
      document.querySelectorAll(".sidebar-panel").forEach((p) => p.classList.remove("active"));
      tab.classList.add("active");
      document.getElementById(`panel-${tab.dataset.tab}`).classList.add("active");
    });
  });
  if (btnToggleCommands) {
    btnToggleCommands.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      setCommandsVisible(!commandsVisible);
    });
  }
  if (btnDockCommands) btnDockCommands.addEventListener("click", dockCommandsPanel);
  bindCommandsPanelDrag();

  btnToggleSidebar.addEventListener("click", () => { sidebar.classList.toggle("collapsed"); persistPanelState(); updatePanelToggleIcons(); });
  btnToggleSessions.addEventListener("click", toggleSessionPanel);
  btnDetachSessions?.addEventListener("click", () => openSessionsWindow());

  // 🔔 Task-done flash settings modal (where the completion pulse shows).
  const btnNotifySettings = document.getElementById("btn-notify-settings");
  const notifyModal = document.getElementById("notify-modal");
  const notifyChkPane = document.getElementById("notify-chk-pane");
  const notifyChkList = document.getElementById("notify-chk-list");
  const notifyCharRadios = document.querySelectorAll('input[name="notify-char"]');
  const notifyChkBubble = document.getElementById("notify-chk-bubble");
  const notifyDialect = document.getElementById("notify-dialect");
  const notifyChkCtxBadge = document.getElementById("notify-chk-ctxbadge");
  const notifyChkCtxVoice = document.getElementById("notify-chk-ctxvoice");
  initFoxDrag();
  const btnMobile = document.getElementById("btn-mobile");
  const mobileModal = document.getElementById("mobile-modal");
  const mobileQr = document.getElementById("mobile-qr");
  const mobileStatus = document.getElementById("mobile-status");
  const mobilePending = document.getElementById("mobile-pending");
  const mobileApproved = document.getElementById("mobile-approved");
  const mobileCloseButtons = [document.getElementById("mobile-modal-close"), document.getElementById("mobile-modal-done")];
  let mobileStatusTimer = null;
  const renderMobileDevices = (container, devices, pending) => {
    container.replaceChildren();
    if (!devices?.length) {
      const empty = document.createElement("div");
      empty.className = "mobile-device-empty";
      empty.textContent = pending ? "승인을 기다리는 기기가 없습니다." : "승인된 기기가 없습니다.";
      container.appendChild(empty);
      return;
    }
    for (const device of devices) {
      const row = document.createElement("div");
      row.className = "mobile-device-row";
      const label = document.createElement("span");
      label.textContent = device.name || `${device.publicKey.slice(0, 12)}…`;
      row.appendChild(label);
      const action = document.createElement("button");
      action.type = "button";
      action.textContent = pending ? "승인" : "해제";
      action.addEventListener("click", async () => {
        try {
          if (pending) {
            const name = `Phone ${device.publicKey.slice(0, 6)}`;
            await invoke("mobile_gateway_approve", { publicKey: device.publicKey, name });
          } else {
            if (!window.confirm(`${device.name} 연결을 해제할까요?`)) return;
            await invoke("mobile_gateway_revoke", { publicKey: device.publicKey });
          }
          await refreshMobileStatus();
        } catch (error) {
          mobileStatus.textContent = `기기 설정 실패: ${String(error)}`;
        }
      });
      row.appendChild(action);
      container.appendChild(row);
    }
  };
  const refreshMobileStatus = async () => {
    try {
      const state = await invoke("mobile_gateway_status");
      const pairing = state.pairing || state;
      if (!state.running) {
        mobileStatus.textContent = "모바일 연결이 꺼져 있습니다.";
        mobileQr.removeAttribute("src");
      } else {
        mobileStatus.textContent = pairing.host
          ? `${pairing.host}:${pairing.port} · 일회용 코드 만료 시각 ${new Date(pairing.pairingCode?.expiresAt || 0).toLocaleTimeString()}`
          : `${state.host}:${state.port} · QR 코드가 만료되었습니다. 갱신하세요.`;
        if (pairing.qrSvg) mobileQr.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(pairing.qrSvg)}`;
        else mobileQr.removeAttribute("src");
      }
      renderMobileDevices(mobilePending, state.pending, true);
      renderMobileDevices(mobileApproved, state.devices, false);
    } catch (error) {
      mobileStatus.textContent = `모바일 게이트웨이 상태를 읽지 못했습니다: ${String(error)}`;
    }
  };
  if (btnMobile && mobileModal) {
    const closeMobileModal = () => {
      mobileModal.classList.add("hidden");
      if (mobileStatusTimer) clearInterval(mobileStatusTimer);
      mobileStatusTimer = null;
    };
    btnMobile.addEventListener("click", async () => {
      mobileModal.classList.remove("hidden");
      mobileStatus.textContent = "LAN 게이트웨이를 시작합니다…";
      try {
        const started = await invoke("mobile_gateway_start", { port: null });
        mobileQr.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(started.qrSvg)}`;
        mobileStatus.textContent = `${started.host}:${started.port} · QR 코드는 3분 뒤 만료됩니다.`;
      } catch (error) {
        mobileStatus.textContent = `시작 실패: ${String(error)}`;
      }
      await refreshMobileStatus();
      if (!mobileStatusTimer) mobileStatusTimer = setInterval(() => { void refreshMobileStatus(); }, 1500);
    });
    mobileCloseButtons.forEach((button) => button?.addEventListener("click", closeMobileModal));
    document.getElementById("mobile-refresh-qr")?.addEventListener("click", async () => {
      try {
        const started = await invoke("mobile_gateway_start", { port: null });
        mobileQr.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(started.qrSvg)}`;
        mobileStatus.textContent = `${started.host}:${started.port} · QR 코드는 3분 뒤 만료됩니다.`;
      } catch (error) {
        mobileStatus.textContent = `QR 갱신 실패: ${String(error)}`;
      }
    });
    document.getElementById("mobile-stop")?.addEventListener("click", async () => {
      try {
        await invoke("mobile_gateway_stop");
        await refreshMobileStatus();
      } catch (error) {
        mobileStatus.textContent = `중지 실패: ${String(error)}`;
      }
    });
  }
  if (btnNotifySettings && notifyModal) {
    const closeNotifyModal = () => {
      notifyModal.classList.add("hidden");
      // Browser pages use an external OS window; there is no overlay to restore.
    };
    btnNotifySettings.addEventListener("click", () => {
      notifyChkPane.checked = notifyFlashPrefs.pane;
      notifyChkList.checked = notifyFlashPrefs.list;
      notifyCharRadios.forEach((r) => { r.checked = r.value === notifyFlashPrefs.character; });
      if (notifyChkBubble) notifyChkBubble.checked = notifyFlashPrefs.bubble;
      if (notifyDialect) notifyDialect.value = notifyFlashPrefs.dialect;
      if (notifyChkCtxBadge) notifyChkCtxBadge.checked = notifyFlashPrefs.ctxBadge;
      if (notifyChkCtxVoice) notifyChkCtxVoice.checked = notifyFlashPrefs.ctxVoice;
      refreshStatuslineRow();
      // External browser pages cannot cover Mymux dialogs.
      notifyModal.classList.remove("hidden");
    });
    const btnStatusline = document.getElementById("btn-statusline");
    if (btnStatusline) btnStatusline.addEventListener("click", () => toggleStatusline());
    document.getElementById("notify-modal-close").addEventListener("click", closeNotifyModal);
    notifyModal.addEventListener("click", (e) => { if (e.target === notifyModal) closeNotifyModal(); });
    notifyModal.addEventListener("keydown", (e) => { if (e.key === "Escape") closeNotifyModal(); });
    notifyChkPane.addEventListener("change", () => { notifyFlashPrefs.pane = notifyChkPane.checked; saveNotifyFlashPrefs(); });
    notifyChkList.addEventListener("change", () => { notifyFlashPrefs.list = notifyChkList.checked; saveNotifyFlashPrefs(); });
    notifyCharRadios.forEach((r) => r.addEventListener("change", () => {
      if (!r.checked) return;
      notifyFlashPrefs.character = r.value;
      notifyFlashPrefs.fox = r.value !== "none"; // keep legacy flag roughly in sync
      saveNotifyFlashPrefs();
      const fox = document.getElementById("fox-buddy");
      if (r.value === "none") hideFox();
      else if (fox) fox.dataset.char = r.value; // live-switch the visible character
    }));
    if (notifyChkBubble) notifyChkBubble.addEventListener("change", () => {
      notifyFlashPrefs.bubble = notifyChkBubble.checked;
      saveNotifyFlashPrefs();
      const fox = document.getElementById("fox-buddy");
      if (!notifyChkBubble.checked && fox) fox.classList.remove("bubble-on", "bubble-below");
    });
    if (notifyDialect) notifyDialect.addEventListener("change", () => {
      notifyFlashPrefs.dialect = notifyDialect.value;
      saveNotifyFlashPrefs();
    });
    if (notifyChkCtxBadge) notifyChkCtxBadge.addEventListener("change", () => {
      notifyFlashPrefs.ctxBadge = notifyChkCtxBadge.checked;
      saveNotifyFlashPrefs();
      // Apply immediately: hide (or re-show) every existing badge.
      for (const [pid, tt] of terminals) if (tt.ctxPct != null || tt.codexDetected) updateCtxUi(pid, tt);
      updateGlobalUsageUi();
    });
    if (notifyChkCtxVoice) notifyChkCtxVoice.addEventListener("change", () => {
      notifyFlashPrefs.ctxVoice = notifyChkCtxVoice.checked;
      saveNotifyFlashPrefs();
    });
  }

  // GitHub shortcut (session panel footer) → open the repo in the OS default browser.
  const repositoryUrl = "https://github.com/ChoiGyber/Mymux";
  const openGitHub = async (url) => {
    try { await invoke("open_external", { path: String(url) }); }
    catch { toast("Could not open GitHub in the browser.", true); }
  };
  document.getElementById("btn-github")?.addEventListener("click", () => openGitHub(repositoryUrl));
  document.getElementById("btn-report-issue")?.addEventListener("click", async () => {
    const url = new URL(`${repositoryUrl}/issues/new`);
    const os = IS_WINDOWS ? "Windows" : IS_MAC ? "macOS" : "Linux";
    let version = "Unknown";
    try { version = await window.__TAURI__.app.getVersion(); } catch {}
    url.searchParams.set("body", `Mymux version: ${version}\nOperating system: ${os}\n\n`);
    await openGitHub(url);
  });
  document.getElementById("btn-report-security")?.addEventListener("click", () =>
    openGitHub(`${repositoryUrl}/security/advisories/new`));
  // Current app version tag inside the GitHub button.
  const versionEl = document.getElementById("app-version");
  if (versionEl && window.__TAURI__.app && window.__TAURI__.app.getVersion) {
    window.__TAURI__.app.getVersion().then((v) => { versionEl.textContent = "v" + v; }).catch(() => {});
  }
  btnSplitH.addEventListener("click", () => splitPane("horizontal"));
  btnSplitV.addEventListener("click", () => splitPane("vertical"));
  btnEqualWidth.addEventListener("click", () => equalizeActiveTabSplits("horizontal"));
  btnEqualHeight.addEventListener("click", () => equalizeActiveTabSplits("vertical"));

  // Theme controls
  btnTheme.addEventListener("click", () => setTheme(currentThemeMode() === "dark" ? "light" : "dark"));
  document.querySelectorAll(".accent-swatch").forEach((sw) => {
    sw.addEventListener("click", () => setAccent(sw.dataset.accent));
  });
  btnNewTerminal.addEventListener("click", spawnNewTerminalTab);
  const btnTabNew = document.getElementById("btn-tab-new");
  if (btnTabNew) btnTabNew.addEventListener("click", spawnNewTerminalTab);
  setupExplorerFileDrop();
  setupAgentActivity();

  const tabCloseModal = document.getElementById("tab-close-modal");
  const tabCloseCancel = document.getElementById("tab-close-cancel");
  const tabCloseConfirm = document.getElementById("tab-close-confirm");
  const closeTabPrompt = () => {
    pendingTabCloseId = null;
    if (tabCloseModal) tabCloseModal.classList.add("hidden");
  };
  if (tabCloseCancel) tabCloseCancel.addEventListener("click", closeTabPrompt);
  if (tabCloseConfirm) tabCloseConfirm.addEventListener("click", () => {
    const id = pendingTabCloseId;
    closeTabPrompt();
    if (id != null) closeTab(id);
  });
  if (tabCloseModal) {
    tabCloseModal.addEventListener("click", (e) => { if (e.target === tabCloseModal) closeTabPrompt(); });
    tabCloseModal.addEventListener("keydown", (e) => { if (e.key === "Escape") closeTabPrompt(); });
  }

  // "+ SSH" — open a new SSH connection anytime (works with sessions open).
  const btnSsh = document.getElementById("btn-ssh");
  // Wrapped, not passed directly: `openSshModal` takes a prefill argument and
  // the click event must not leak into it.
  if (btnSsh) btnSsh.addEventListener("click", () => openSshModal());
  const sshModalEl = document.getElementById("ssh-modal");
  const sshModalConnect = document.getElementById("ssh-modal-connect");
  const sshModalCancel = document.getElementById("ssh-modal-cancel");
  if (sshModalCancel) sshModalCancel.addEventListener("click", closeSshModal);
  const sshSaveFav = document.getElementById("ssh-save-fav");
  if (sshSaveFav) sshSaveFav.addEventListener("click", saveSshFavFromModal);
  renderSshFavs(); // SSH favorites in the session panel (one-click reconnect)
  if (sshModalConnect) sshModalConnect.addEventListener("click", submitSshModal);
  const sshSaveCmd = document.getElementById("ssh-save-cmd");
  if (sshSaveCmd) sshSaveCmd.addEventListener("click", saveSshAsCommand);
  const sshAddrToggle = document.getElementById("ssh-addr-toggle");
  if (sshAddrToggle) sshAddrToggle.addEventListener("click", (e) => { e.stopPropagation(); toggleSshDropdown(); });
  const sshKeyPick = document.getElementById("ssh-key-pick");
  if (sshKeyPick) sshKeyPick.addEventListener("click", pickSshKeyFile);
  const sshTmuxChk = document.getElementById("ssh-tmux");
  const sshTmuxNameInput = document.getElementById("ssh-tmux-name");
  if (sshTmuxChk && sshTmuxNameInput) {
    sshTmuxChk.addEventListener("change", () => { sshTmuxNameInput.style.display = sshTmuxChk.checked ? "" : "none"; });
  }
  const sshAddrInput = document.getElementById("ssh-modal-input");
  if (sshAddrInput) sshAddrInput.addEventListener("input", () => toggleSshDropdown(false));
  if (sshModalEl) {
    sshModalEl.addEventListener("click", (e) => {
      if (e.target === sshModalEl) { closeSshModal(); return; }
      // Click elsewhere in the modal closes the address dropdown.
      if (!e.target.closest("#ssh-addr-list")) toggleSshDropdown(false);
    });
    sshModalEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") submitSshModal();
      else if (e.key === "Escape") closeSshModal();
    });
  }

  const shellSel = document.getElementById("default-shell");
  if (shellSel) {
    if (IS_MAC) {
      // macOS uses the fixed system shell — hide the Windows shell picker.
      shellSel.style.display = "none";
    } else {
      try { shellSel.value = localStorage.getItem("mymux.defaultShell") || "powershell"; } catch {}
      shellSel.addEventListener("change", () => {
        try { localStorage.setItem("mymux.defaultShell", shellSel.value); } catch {}
        toast("Default shell: " + shellSel.options[shellSel.selectedIndex].text + " (applies to new terminals)");
      });
    }
  }

  // macOS: hide the Windows-only shell quick-buttons (PowerShell/CMD/Git Bash).
  // Keep only "Default Shell", which routes to the system shell.
  if (IS_MAC) {
    document.querySelectorAll(".shell-btn").forEach((btn) => {
      const ds = (btn.dataset.shell || "").toLowerCase();
      if (ds === "powershell.exe" || ds === "cmd.exe" || ds === "bash") {
        btn.style.display = "none";
      } else if (ds === "") {
        btn.textContent = "Terminal (zsh)";
      }
    });
  }
  btnAdd.addEventListener("click", () => openModal());
  document.getElementById("btn-create-team")?.addEventListener("click", createHarnessTeam);
  document.getElementById("btn-auto-team")?.addEventListener("click", openAutoTeam);
  initHarnessTeamModal();
  renderHarnessTeams();
  const cmdSearch = document.getElementById("cmd-search");
  if (cmdSearch) cmdSearch.addEventListener("input", () => renderCmdList(savedCmds));
  wireSearchClear(cmdSearch);
  const cmdHistToggle = document.getElementById("cmd-history-toggle");
  if (cmdHistToggle) {
    cmdHistToggle.checked = commandHistoryEnabled;
    cmdHistToggle.addEventListener("change", () => setCommandHistoryEnabled(cmdHistToggle.checked));
  }
  const cmdSavedToggle = document.getElementById("cmd-saved-toggle");
  if (cmdSavedToggle) {
    cmdSavedToggle.checked = savedCommandSuggestionsEnabled;
    cmdSavedToggle.addEventListener("change", () => setSavedCommandSuggestionsEnabled(cmdSavedToggle.checked));
  }
  btnCancel.addEventListener("click", closeModal);
  modalOverlay.addEventListener("click", (e) => { if (e.target === modalOverlay) closeModal(); });
  form.addEventListener("submit", handleSave);

  // Explorer
  btnExplorerUp.addEventListener("click", goUp);
  explorerMode.addEventListener("change", onExplorerModeChange);
  const expSearch = document.getElementById("explorer-search");
  if (expSearch) expSearch.addEventListener("input", () => renderFileList(explorerEntries));
  wireSearchClear(expSearch);
  const btnExpBack = document.getElementById("btn-explorer-back");
  const btnExpFwd = document.getElementById("btn-explorer-forward");
  if (btnExpBack) btnExpBack.addEventListener("click", explorerBack);
  if (btnExpFwd) btnExpFwd.addEventListener("click", explorerForward);
  const btnExpNewFolder = document.getElementById("btn-explorer-newfolder");
  if (btnExpNewFolder) btnExpNewFolder.addEventListener("click", openNewFolderModal);
  const btnExpHidden = document.getElementById("btn-explorer-hidden");
  if (btnExpHidden) {
    syncHiddenToggleBtn();
    btnExpHidden.addEventListener("click", () => {
      showHiddenFiles = !showHiddenFiles;
      try { localStorage.setItem("mymux.showHidden", showHiddenFiles ? "true" : "false"); } catch {}
      syncHiddenToggleBtn();
      renderFileList(explorerEntries);
    });
  }
  const newFolderOpenSession = document.getElementById("newfolder-open-session");
  if (newFolderOpenSession) {
    newFolderOpenSession.addEventListener("change", () => {
      const opts = document.getElementById("newfolder-session-opts");
      if (opts) opts.classList.toggle("hidden", !newFolderOpenSession.checked);
    });
  }
  const newFolderName = document.getElementById("newfolder-name");
  if (newFolderName) {
    newFolderName.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); confirmNewFolder(); }
    });
  }
  const newFolderCancel = document.getElementById("newfolder-cancel");
  if (newFolderCancel) newFolderCancel.addEventListener("click", closeNewFolderModal);
  const newFolderConfirm = document.getElementById("newfolder-confirm");
  if (newFolderConfirm) newFolderConfirm.addEventListener("click", confirmNewFolder);

  // Mouse "back"(3) / "forward"(4) special buttons — navigate directory
  // history just like Chrome's back/forward. In CDP preview, forward history
  // commands to the managed page; external browsing uses its own window.
  window.addEventListener("mousedown", (e) => {
    if (e.button === 3 || e.button === 4) e.preventDefault();
  });
  window.addEventListener("mouseup", (e) => {
    if (e.button !== 3 && e.button !== 4) return;
    e.preventDefault();
    if (browserTabActive && browserMode === "ai") {
      cdpSend("Runtime.evaluate", { expression: e.button === 3 ? "history.back()" : "history.forward()" });
    } else if (browserTabActive) {
      return;
    } else if (e.button === 3) {
      explorerBack();
    } else {
      explorerForward();
    }
  });

  // Shell buttons
  document.querySelectorAll(".shell-btn").forEach((btn) => {
    btn.addEventListener("click", () => spawnTerminal(btn.dataset.shell || undefined));
  });

  // SSH
  btnSshConnect.addEventListener("click", connectSsh);
  sshInput.addEventListener("keydown", (e) => { if (e.key === "Enter") connectSsh(); });

  // Keyboard
  document.addEventListener("keydown", (e) => {
    cancelFocusReturnRetries(); // a keystroke proves focus is alive → stop post-return re-focus thrash
    if (e.key === "Escape" && !modalOverlay.classList.contains("hidden")) closeModal();
    // Ctrl+` — focus terminal
    if (e.ctrlKey && e.key === "`") {
      e.preventDefault();
      if (terminals.size === 0) spawnTerminal();
      else if (activeTermId) terminals.get(activeTermId)?.term.focus();
    }
    // Ctrl+Shift+D — split horizontal
    if (e.ctrlKey && e.shiftKey && e.key === "D") {
      e.preventDefault();
      splitPane("horizontal");
    }
    // Ctrl+Shift+E — split vertical
    if (e.ctrlKey && e.shiftKey && e.key === "E") {
      e.preventDefault();
      splitPane("vertical");
    }
    // Ctrl+Shift+O — flip split orientation (side-by-side ↔ stacked)
    if (e.ctrlKey && e.shiftKey && e.key === "O") {
      e.preventDefault();
      flipSplitDirection();
    }
    // Ctrl+Shift+W — close pane
    if (e.ctrlKey && e.shiftKey && e.key === "W") {
      e.preventDefault();
      if (focusedPaneId) closePane(focusedPaneId);
    }
    // Ctrl+Shift+N — new tab
    if (e.ctrlKey && e.shiftKey && e.key === "N") {
      e.preventDefault();
      spawnNewTerminalTab();
    }
    // Ctrl+Shift+F — search the focused pane's scrollback. Also match e.code:
    // with the Korean IME active e.key never arrives as the Latin letter.
    if (e.ctrlKey && e.shiftKey && (e.key === "F" || e.code === "KeyF")) {
      e.preventDefault();
      openTermSearch();
    }
    // Ctrl+Shift+Z — maximize / restore the focused pane (tmux zoom)
    if (e.ctrlKey && e.shiftKey && (e.key === "Z" || e.code === "KeyZ")) {
      e.preventDefault();
      togglePaneZoom();
    }
    // Ctrl+Shift+B — broadcast typing to every pane in this tab
    if (e.ctrlKey && e.shiftKey && (e.key === "B" || e.code === "KeyB")) {
      e.preventDefault();
      toggleBroadcast();
    }
    // Ctrl+PageUp / Ctrl+PageDown — switch between sessions/tabs
    if (e.ctrlKey && !e.shiftKey && !e.altKey && (e.key === "PageUp" || e.key === "PageDown")) {
      e.preventDefault();
      switchToAdjacentTab(e.key === "PageDown" ? 1 : -1);
    }
    // Alt+Arrow — navigate between panes
    if (e.altKey && !e.ctrlKey && !e.shiftKey) {
      const paneIds = getCurrentTabPanes();
      if (paneIds.length > 1 && focusedPaneId) {
        const idx = paneIds.indexOf(focusedPaneId);
        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          setFocusedPane(paneIds[(idx + 1) % paneIds.length]);
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          setFocusedPane(paneIds[(idx - 1 + paneIds.length) % paneIds.length]);
        }
      }
    }
  });

  function getCurrentTabPanes() {
    if (activeTabIdx == null) return [];
    const tab = tabs.get(activeTabIdx);
    return tab ? tab.panes : [];
  }

  // ── PTY output pump ───────────────────────────────────────────────────────
  // Output is polled, and every poll is a webview IPC call that crosses the
  // WebView2 network stack, the browser process and the Rust side: about 4 ms
  // and three processes' worth of CPU each. Measured on v0.3.8 with four panes
  // this loop alone made 181 calls a second and kept ~60% of a core busy while
  // nothing was happening. So:
  //   - one batched call per pass covers every pane that is due;
  //   - a pane with recent input or output is polled fast, a quiet one slowly;
  //   - a keystroke or a focus change wakes the loop at once (kickPtyPump), so
  //     slow polling of a quiet pane never delays the echo of what you type;
  //   - the loop sleeps until the next pane is due instead of ticking at 60 Hz.
  // Self-scheduling, never setInterval: a pass that runs long must not overlap
  // the next one.
  const PTY_ACTIVE_WINDOW_MS = 500; // how long after input/output a pane counts as busy
  const ptyPollInterval = (t, id, now) => {
    if (findTabForPane(id)?.tabIdx !== activeTabIdx) return 250; // hidden tab
    if (now - (t.lastPtyActivityAt || 0) > PTY_ACTIVE_WINDOW_MS) return 100; // visible, quiet
    return id === focusedPaneId ? 16 : 50;
  };
  // Bound each xterm write so a burst from one process cannot monopolize the
  // WebView input thread. Remaining output is drained on later passes.
  const ptyReadBudget = (id) =>
    id === focusedPaneId ? 48 * 1024 : findTabForPane(id)?.tabIdx === activeTabIdx ? 32 * 1024 : 16 * 1024;
  const applyPtyOutput = (id, t, { chunks, next, exited, truncated }) => {
    if (typeof next === "number" && next >= 0) t.readOffset = next;
    if (truncated) {
      t.term.write("\r\n\x1b[2m[Mymux: older output was trimmed]\x1b[0m\r\n");
    }
    if (!chunks || !chunks.length) {
      if (exited) closeTerminal(id);
      return;
    }
    const data = chunks.join("");
    const now = performance.now();
    t.lastPtyActivityAt = now;
    t.nextReadAt = now + ptyPollInterval(t, id, now); // more is probably coming
    // ConPTY opens every Windows pane with focus reporting switched on
    // (CSI ?1004h), before the shell or anything the user runs has said a
    // word. Undo it once that first output is parsed. The prompt hook
    // cannot be relied on for this: CMD, ssh and WSL never print an OSC
    // 133 mark, and codex in the alternate screen gives the buffer hook
    // no chance either, so it kept receiving `[I` on every focus change.
    const firstOutput = !t.firstOutputSeen;
    t.firstOutputSeen = true;
    // Do not read this pane again until xterm has parsed what it was given;
    // otherwise a fast producer queues writes faster than they can be drawn.
    t.outputWritePending = true;
    t.term.write(data, () => {
      t.outputWritePending = false;
      if (terminals.get(id) !== t) return;
      if (firstOutput && IS_WINDOWS) clearStaleFocusReporting(t.term);
      scanCtxUsage(id, t, data); // Claude/Codex statusline -> ctx/model badge
    }); // one write, not per-chunk
    markPaneActivity(id, t); // unseen badge when this pane is hidden
    trackOutputSilence(id, t); // flash when sustained output goes quiet
    if (t.pendingReplay) armReplaySettle(id, t); // SSH: replay once the prompt settles
  };
  let pumpTimer = 0;
  let pumpRunning = false;
  const pumpTerminals = async () => {
    if (pumpRunning) return;
    pumpRunning = true;
    clearTimeout(pumpTimer);
    try {
      const now = performance.now();
      const due = new Map();
      for (const [id, t] of terminals) {
        if (t.outputWritePending || now < (t.nextReadAt || 0)) continue;
        t.nextReadAt = now + ptyPollInterval(t, id, now);
        due.set(id, t);
      }
      if (due.size) {
        // Non-destructive read: one byte-offset cursor per pane. A fresh pane
        // (including a reconnect with the same session key) starts at 0 and
        // replays the retained history.
        const reads = [...due].map(([id, t]) => ({ id, offset: t.readOffset || 0, maxBytes: ptyReadBudget(id) }));
        const replies = await invoke("pty_read_many", { reads });
        for (const reply of replies || []) {
          const t = due.get(reply.id);
          // The pane may have been closed or replaced while the call was out.
          if (!t || terminals.get(reply.id) !== t || reply.error) continue;
          try { applyPtyOutput(reply.id, t, reply); } catch { t.outputWritePending = false; }
        }
      }
    } catch {} finally {
      pumpRunning = false;
      const now = performance.now();
      let wait = 250;
      for (const [, t] of terminals) {
        // A pane still being parsed is checked again one frame later.
        wait = Math.min(wait, t.outputWritePending ? 16 : (t.nextReadAt || 0) - now);
      }
      pumpTimer = setTimeout(pumpTerminals, Math.max(4, wait));
    }
  };
  // Read right away instead of waiting for a quiet pane's slow turn. A pass
  // that is already out picks up the reset nextReadAt when it reschedules.
  kickPtyPump = () => {
    if (pumpRunning) return;
    clearTimeout(pumpTimer);
    pumpTimer = setTimeout(pumpTerminals, 0);
  };
  pumpTerminals();

  // Resize — refit all visible panes. Debounced (coalesced to one animation
  // frame) so a ResizeObserver burst doesn't reflow every pane repeatedly.
  let refitPending = false;
  new ResizeObserver(() => {
    if (refitPending) return;
    refitPending = true;
    requestAnimationFrame(() => { refitPending = false; refitAllPanes(); });
  }).observe(terminalContainer);

  // Explorer: type a path + Enter to jump there.
  const gotoEl = document.getElementById("explorer-goto");
  if (gotoEl) {
    gotoEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const p = gotoEl.value.trim();
        if (p) navigateTo(p);
      }
    });
  }

  // Browser feature on/off toggle (top bar 🌐).
  const btnBrowser = document.getElementById("btn-toggle-browser");
  if (btnBrowser) btnBrowser.addEventListener("click", toggleBrowserEnabled);

  // Scrollback search bar (Ctrl+Shift+F) + per-tab input broadcast (Ctrl+Shift+B).
  initTermSearch();
  const btnBroadcast = document.getElementById("btn-broadcast");
  if (btnBroadcast) btnBroadcast.addEventListener("click", toggleBroadcast);
  // Command palette (Ctrl+Shift+P).
  initCommandPalette();
  // Keyboard shortcuts help modal (toolbar ⌨ button).
  initShortcutsHelp();

  // Terminal text zoom (top bar A−/A+) — same effect as Ctrl -/+.
  const btnFontDec = document.getElementById("btn-font-dec");
  if (btnFontDec) btnFontDec.addEventListener("click", () => adjustTerminalFontSize(-1));
  const btnFontInc = document.getElementById("btn-font-inc");
  if (btnFontInc) btnFontInc.addEventListener("click", () => adjustTerminalFontSize(1));
  const terminalFontSelect = document.getElementById("terminal-font");
  if (terminalFontSelect) {
    terminalFontSelect.value = terminalFontKey;
    terminalFontSelect.addEventListener("change", () => setTerminalFontFamily(terminalFontSelect.value));
  }

  // Letter spacing (top bar 자−/자+) — adjust the persisted 자간 ratio live.
  // Hidden on macOS: letter-spacing is force-disabled there (effectiveLetterSpacing),
  // so the buttons would be dead controls.
  const btnTrackDec = document.getElementById("btn-track-dec");
  const btnTrackInc = document.getElementById("btn-track-inc");
  if (IS_MAC) {
    if (btnTrackDec) btnTrackDec.style.display = "none";
    if (btnTrackInc) btnTrackInc.style.display = "none";
  } else {
    if (btnTrackDec) btnTrackDec.addEventListener("click", () => adjustLetterSpacing(-0.025));
    if (btnTrackInc) btnTrackInc.addEventListener("click", () => adjustLetterSpacing(0.025));
  }

  // File viewer close button.
  const vClose = document.getElementById("viewer-close");
  if (vClose) vClose.addEventListener("click", closeViewer);

  // Viewer/editor header tools.
  const vEdit = document.getElementById("viewer-edit-toggle");
  if (vEdit) vEdit.addEventListener("click", toggleEditMode);
  const vSave = document.getElementById("viewer-save-btn");
  if (vSave) vSave.addEventListener("click", () => saveViewerFile(activeViewerFileObj()));
  const vFind = document.getElementById("viewer-find-btn");
  if (vFind) vFind.addEventListener("click", () => {
    const ed = document.querySelector("#viewer-body .editor");
    if (ed) toggleFindBar(ed);
  });
  const vAuto = document.getElementById("viewer-autosave");
  if (vAuto) vAuto.addEventListener("change", () => {
    try { localStorage.setItem("mymux.autosave", vAuto.checked ? "true" : "false"); } catch {}
    if (vAuto.checked) { const f = activeViewerFileObj(); if (f && f.dirty) saveViewerFile(f); }
  });

  // Route in-app links (markdown/HTML viewer): web → embedded browser,
  // local file/folder → Explorer / viewer. Delegated so it survives re-renders.
  const vBody = document.getElementById("viewer-body");
  if (vBody) {
    vBody.addEventListener("click", onViewerLinkClick);
    vBody.addEventListener("contextmenu", onViewerContextMenu);
  }
  const vctx = document.getElementById("viewer-ctx");
  if (vctx) {
    vctx.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-act]");
      if (btn) handleViewerCtxAction(btn.dataset.act);
      hideViewerCtx();
    });
  }
  document.addEventListener("click", hideViewerCtx);
  document.addEventListener("scroll", hideViewerCtx, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") hideViewerCtx(); });

  // Explorer right-click file operations (copy/cut/paste/copy-path).
  if (fileListEl) fileListEl.addEventListener("contextmenu", onExplorerContextMenu);
  document.addEventListener("click", hideExplorerCtx);
  document.addEventListener("scroll", hideExplorerCtx, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") hideExplorerCtx(); });
}

// ═══════════════════════════════════════════════
function explorerDropPoint(position) {
  const panel = document.getElementById("panel-explorer");
  if (!panel || !position) return false;
  const r = panel.getBoundingClientRect();
  return dragPointCandidates(position)
    .some(({ x, y }) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom);
}

function dragPointCandidates(position) {
  if (!position) return [];
  const x = Number(position.x);
  const y = Number(position.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return [];
  // Tauri reports DragDropEvent.position as physical pixels; DOM hit-testing
  // uses CSS pixels. Raw physical coordinates can still fall inside the CSS
  // viewport at 125–200% scaling and select the wrong pane, so never try them
  // before/alongside the converted point.
  const scale = window.devicePixelRatio || 1;
  return [{ x: x / scale, y: y / scale }];
}

function paneAtDragPoint(position) {
  for (const point of dragPointCandidates(position)) {
    if (point.x < 0 || point.y < 0 || point.x > window.innerWidth || point.y > window.innerHeight) continue;
    const leaf = document.elementFromPoint(point.x, point.y)?.closest?.(".pane-leaf");
    const ptyId = leaf?.dataset?.ptyId ? Number(leaf.dataset.ptyId) : null;
    if (ptyId != null && Number.isFinite(ptyId)) return { leaf, ptyId };
  }
  return null;
}

function fileDropTarget(position) {
  if (explorerDropPoint(position)) {
    if (explorerBlockedPaneId != null) {
      return {
        kind: "blocked",
        ptyId: explorerBlockedPaneId,
        message: "이 SSH 세션의 SFTP 연결을 사용할 수 없습니다.",
      };
    }
    if (!currentExplorerPath) return null;
    return {
      kind: "explorer",
      sftpId: currentSftpId,
      remoteDir: currentExplorerPath,
      ptyId: currentSftpId == null ? null : sftpOwnerPaneId(currentSftpId),
    };
  }

  const hit = paneAtDragPoint(position);
  if (!hit) return null;
  const owner = terminals.get(hit.ptyId);
  if (!owner || !isRemotePane(owner)) return null;
  if (owner.sftpId == null) {
    const detail = owner.sftpStatus === "connecting"
      ? "SFTP 연결 중입니다. 잠시 후 다시 시도하세요."
      : owner.sftpStatus === "unsupported"
        ? "이 서버는 SFTP를 지원하지 않습니다."
        : "이 SSH 세션의 SFTP 연결을 사용할 수 없습니다.";
    return { kind: "blocked", ptyId: hit.ptyId, message: detail };
  }
  return {
    kind: "ssh-pane",
    ptyId: hit.ptyId,
    sftpId: owner.sftpId,
    remoteDir: owner.remotePath || owner.session?.remotePath || owner.cwd || owner.session?.cwd || null,
  };
}

function setExplorerDropState(active, message = "Drop files here to copy or upload") {
  const panel = document.getElementById("panel-explorer");
  const hint = document.getElementById("explorer-drop-hint");
  if (panel) panel.classList.toggle("file-drop-active", active);
  if (hint) {
    hint.textContent = message;
    hint.classList.toggle("hidden", !active);
  }
}

function clearPaneDropState() {
  document.querySelectorAll(".pane-leaf.file-drop-active").forEach((pane) => {
    pane.classList.remove("file-drop-active", "file-drop-blocked");
    delete pane.dataset.fileDropMessage;
  });
}

function showFileDropTarget(target) {
  setExplorerDropState(false);
  clearPaneDropState();
  if (!target) return;
  if (target.kind === "explorer") {
    setExplorerDropState(
      true,
      target.sftpId == null ? "Drop files here to copy" : "Drop files here to upload",
    );
    return;
  }
  const pane = target.ptyId == null ? null : terminals.get(target.ptyId)?.paneEl;
  if (!pane) return;
  pane.dataset.fileDropMessage = target.kind === "blocked"
    ? target.message
    : `이 SSH 세션으로 업로드${target.remoteDir ? ` · ${target.remoteDir}` : ""}`;
  pane.classList.add("file-drop-active");
  pane.classList.toggle("file-drop-blocked", target.kind === "blocked");
}

function resetUploadProgressPlacement() {
  const card = document.getElementById("explorer-upload-progress");
  const panel = document.getElementById("panel-explorer");
  const fileList = document.getElementById("file-list");
  if (!card || !panel) return;
  card.classList.remove("pane-upload-progress");
  if (fileList && fileList.parentElement === panel) panel.insertBefore(card, fileList);
  else panel.appendChild(card);
}

function placeUploadProgress(ptyId) {
  const card = document.getElementById("explorer-upload-progress");
  const pane = ptyId == null ? null : terminals.get(ptyId)?.paneEl;
  if (!card || !pane) {
    resetUploadProgressPlacement();
    return;
  }
  pane.appendChild(card);
  card.classList.add("pane-upload-progress");
}

function sftpOwnerPaneId(sftpId) {
  for (const [id, t] of terminals) {
    if (t.sftpId === sftpId) return id;
  }
  return null;
}

function renderUploadProgress(percent, title, detail) {
  const card = document.getElementById("explorer-upload-progress");
  if (!card) return;
  const pct = Math.max(0, Math.min(100, Number(percent) || 0));
  card.classList.remove("hidden");
  card.style.setProperty("--upload-pct", `${pct}%`);
  card.setAttribute("aria-valuenow", String(Math.round(pct)));
  const titleEl = card.querySelector(".upload-progress-title");
  const detailEl = card.querySelector(".upload-progress-detail");
  if (titleEl && title) titleEl.textContent = title;
  if (detailEl) detailEl.textContent = detail || `${Math.round(pct)}%`;
}

function finishUploadProgress(delay = 1200) {
  const card = document.getElementById("explorer-upload-progress");
  setTimeout(() => {
    if (!activeSftpUpload && card) {
      card.classList.add("hidden");
      resetUploadProgressPlacement();
    }
  }, delay);
}

function localDroppedName(path) {
  return String(path || "").replace(/[\\/]+$/, "").split(/[\\/]/).pop() || String(path || "");
}

function aiSafeUploadedName(name) {
  return String(name).replace(/[\u0000-\u001f\u007f-\u009f]/g, (character) => {
    if (character === "\n") return "\\n";
    if (character === "\r") return "\\r";
    if (character === "\t") return "\\t";
    return `\\u${character.charCodeAt(0).toString(16).padStart(4, "0")}`;
  });
}

function promptUploadedNamesToAi(ptyId, names, remoteDir) {
  return new Promise((resolve) => {
    const modal = document.getElementById("sftp-ai-prompt-modal");
    const list = document.getElementById("sftp-ai-prompt-files");
    const message = document.getElementById("sftp-ai-prompt-message");
    const insert = document.getElementById("sftp-ai-prompt-insert");
    const skip = document.getElementById("sftp-ai-prompt-skip");
    const close = document.getElementById("sftp-ai-prompt-close");
    if (!modal || !list || !insert || !skip || !close) {
      resolve(false);
      return;
    }

    const owner = terminals.get(ptyId);
    const label = owner ? sessionLabelFor(owner) : "SSH";
    message.textContent =
      `${label} AI 입력창에 업로드한 파일명을 넣을까요?` +
      (remoteDir ? ` 대상 폴더: ${remoteDir}` : "");
    list.innerHTML = "";
    names.forEach((name) => {
      const item = document.createElement("li");
      item.textContent = name;
      list.appendChild(item);
    });

    const finish = (accepted) => {
      modal.classList.add("hidden");
      insert.removeEventListener("click", onInsert);
      skip.removeEventListener("click", onSkip);
      close.removeEventListener("click", onSkip);
      modal.removeEventListener("click", onBackdrop);
      document.removeEventListener("keydown", onKey);
      resolve(accepted);
    };
    const onInsert = () => finish(true);
    const onSkip = () => finish(false);
    const onBackdrop = (event) => { if (event.target === modal) finish(false); };
    const onKey = (event) => { if (event.key === "Escape") finish(false); };

    insert.addEventListener("click", onInsert);
    skip.addEventListener("click", onSkip);
    close.addEventListener("click", onSkip);
    modal.addEventListener("click", onBackdrop);
    document.addEventListener("keydown", onKey);
    modal.classList.remove("hidden");
    insert.focus();
  });
}

async function queueUploadedNamesToAi(ptyId, sftpId, names, remoteDir) {
  let release;
  const previous = uploadAiPromptTail;
  uploadAiPromptTail = new Promise((resolve) => { release = resolve; });
  await previous;
  try {
    const owner = terminals.get(ptyId);
    if (!owner || owner.sftpId !== sftpId || !owner.aiMode) return false;
    return await promptUploadedNamesToAi(ptyId, names, remoteDir);
  } finally {
    release();
  }
}

async function requestSftpUploadCancel() {
  const upload = activeSftpUpload;
  if (!upload || !upload.id || upload.cancelRequested) return;
  upload.cancelRequested = true;
  const button = document.getElementById("explorer-upload-cancel");
  if (button) {
    button.disabled = true;
    button.textContent = "Cancelling…";
  }
  renderUploadProgress(
    upload.total > 0
      ? Math.min(100, (upload.completedBytes + upload.currentItemBytes) * 100 / upload.total)
      : 0,
    "Cancelling upload…",
    "Removing incomplete remote items…",
  );
  try {
    await invoke("sftp_cancel_upload", { uploadId: upload.id });
  } catch (error) {
    if (activeSftpUpload === upload) {
      upload.cancelRequested = false;
      if (button) {
        button.disabled = false;
        button.textContent = "Cancel";
      }
      toast(`Could not cancel upload: ${String(error)}`, true);
    }
  }
}

function onSftpUploadProgress(event) {
  const payload = event && event.payload;
  const active = activeSftpUpload;
  if (!payload || !active || payload.uploadId !== active.id) return;
  const itemBytes = Math.max(0, Number(payload.bytesTransferred) || 0);
  active.currentItemBytes = itemBytes;
  const transferred = Math.min(active.total, active.completedBytes + itemBytes);
  const pct = active.total > 0 ? transferred * 100 / active.total : 100;
  renderUploadProgress(
    pct,
    `Uploading ${active.currentIndex + 1} of ${active.fileCount}`,
    `${formatSize(transferred)} / ${formatSize(active.total)} · ${Math.round(pct)}%`,
  );
}

async function handleExplorerFileDrop(paths, target = null) {
  const files = Array.isArray(paths) ? paths.filter(Boolean) : [];
  if (!files.length) return;
  if (activeSftpUpload) {
    toast("An SFTP upload is already in progress.", true);
    return;
  }

  // Freeze the source and destination for the whole batch. A session/folder
  // click while uploading cannot redirect later files to a different server.
  const uploadSftpId = target ? target.sftpId : currentSftpId;
  let uploadRemoteDir = target ? target.remoteDir : currentExplorerPath;
  const ownerPtyId = target?.ptyId ??
    (uploadSftpId == null ? null : sftpOwnerPaneId(uploadSftpId));
  if (uploadSftpId != null && !uploadRemoteDir) {
    try {
      uploadRemoteDir = await invoke("sftp_home_dir", { sessionId: uploadSftpId });
    } catch (error) {
      toast(`SFTP upload destination is unavailable: ${String(error)}`, true);
      return;
    }
  }
  if (!uploadRemoteDir) return;
  if (uploadSftpId != null) {
    const owner = ownerPtyId == null ? null : terminals.get(ownerPtyId);
    const ownerLabel = owner ? sessionLabelFor(owner) : `SFTP ${uploadSftpId}`;
    const preview = files.slice(0, 5).map((path) => `• ${path}`).join("\n");
    const more = files.length > 5 ? `\n… and ${files.length - 5} more` : "";
    if (!window.confirm(
      `Upload to the server?\n\nSession: ${ownerLabel}\nDestination: ${uploadRemoteDir}\n` +
      `${preview}${more}\n\n` +
      "Existing remote items are never overwritten."
    )) return;
  }

  placeUploadProgress(target?.kind === "ssh-pane" ? ownerPtyId : null);
  if (target?.kind !== "ssh-pane") {
    setExplorerDropState(true, uploadSftpId == null ? "Copying files…" : "Preparing upload…");
  }
  let ok = 0;
  const errors = [];
  const uploadedNames = [];
  let upload = null;
  if (uploadSftpId != null) {
    activeSftpUpload = { id: null, preflight: true };
    const cancelButton = document.getElementById("explorer-upload-cancel");
    if (cancelButton) {
      cancelButton.disabled = true;
      cancelButton.textContent = "Cancel";
    }
    renderUploadProgress(0, "Preparing upload…", `Scanning ${files.length} item(s)`);
  }
  try {
    if (uploadSftpId == null) {
      for (const localPath of files) {
        try {
          await invoke("fs_copy_path", { src: localPath, destDir: uploadRemoteDir });
          ok++;
        } catch (e) {
          errors.push(`${localPath}: ${String(e)}`);
        }
      }
    } else {
      const accepted = [];
      for (const localPath of files) {
        try {
          const size = Number(await invoke("sftp_upload_size", { localPath })) || 0;
          accepted.push({ localPath, size });
        } catch (e) {
          errors.push(`${localPath}: ${String(e)}`);
        }
      }
      if (!accepted.length) {
        toast(`No files can be uploaded. ${errors[0] || "All items were rejected."}`, true);
        return;
      }

      upload = {
        id: null,
        total: accepted.reduce((sum, item) => sum + item.size, 0),
        completedBytes: 0,
        currentIndex: 0,
        fileCount: accepted.length,
        currentItemBytes: 0,
        cancelRequested: false,
        cancelled: false,
        begun: false,
      };
      activeSftpUpload = upload;
      try {
        upload.id = String(await invoke("sftp_begin_upload", {
          sessionId: uploadSftpId,
          remoteDir: uploadRemoteDir,
        }));
        upload.begun = true;
      } catch (error) {
        errors.push(`Could not start upload: ${String(error)}`);
      }
      if (upload.begun) {
        const cancelButton = document.getElementById("explorer-upload-cancel");
        if (cancelButton) {
          cancelButton.disabled = false;
          cancelButton.textContent = "Cancel";
        }
        renderUploadProgress(0, `Uploading 1 of ${accepted.length}`, `0 B / ${formatSize(upload.total)}`);

        for (let index = 0; index < accepted.length; index++) {
          if (upload.cancelRequested) {
            upload.cancelled = true;
            break;
          }
          const { localPath, size } = accepted[index];
          upload.currentIndex = index;
          upload.currentItemBytes = 0;
          try {
            await invoke("sftp_upload_path", {
              sessionId: uploadSftpId,
              localPath,
              remoteDir: uploadRemoteDir,
              uploadId: upload.id,
            });
            upload.completedBytes += size;
            uploadedNames.push(localDroppedName(localPath));
            ok++;
          } catch (e) {
            const message = String(e);
            if (message.includes("UPLOAD_CANCELLED")) {
              upload.cancelled = true;
              if (message.includes("Cleanup incomplete:")) {
                errors.push(`${localPath}: ${message}`);
              }
              break;
            }
            errors.push(`${localPath}: ${message}`);
          }
        }
      }
    }
  } finally {
    setExplorerDropState(false);
    if (upload) {
      if (upload.begun) {
        try {
          await invoke("sftp_finish_upload", { uploadId: upload.id });
        } catch (error) {
          errors.push(`Could not finish upload state: ${String(error)}`);
        }
      }
      const cancelButton = document.getElementById("explorer-upload-cancel");
      if (cancelButton) cancelButton.disabled = true;
      if (upload.cancelled) {
        const transferred = Math.min(upload.total, upload.completedBytes);
        const pct = upload.total > 0 ? transferred * 100 / upload.total : 0;
        renderUploadProgress(pct, "Upload cancelled", `${ok} item(s) completed`);
      } else if (!errors.length) {
        renderUploadProgress(100, "Upload complete", `${formatSize(upload.total)} · 100%`);
      } else {
        const transferred = Math.min(upload.total, upload.completedBytes);
        const pct = upload.total > 0 ? transferred * 100 / upload.total : 0;
        renderUploadProgress(pct, "Upload failed", `${ok} item(s) completed · ${errors.length} failed`);
      }
      finishUploadProgress(upload.cancelled || errors.length ? 3000 : 1400);
    }
    if (uploadSftpId != null) activeSftpUpload = null;
    if (uploadSftpId != null && !upload) {
      const card = document.getElementById("explorer-upload-progress");
      if (card) card.classList.add("hidden");
      resetUploadProgressPlacement();
    }
  }

  if (currentSftpId === uploadSftpId && currentExplorerPath === uploadRemoteDir) {
    await loadExplorer();
  }
  if (upload && upload.cancelled) {
    const cleanupWarning = errors.length ? ` ${errors[0]}` : "";
    toast(`Upload cancelled; ${ok} item(s) completed.${cleanupWarning}`, errors.length > 0);
  } else if (errors.length) {
    toast(`${ok} item(s) copied/uploaded; ${errors.length} failed. ${errors[0]}`, true);
  } else {
    toast(`${ok} item(s) ${uploadSftpId == null ? "copied" : "uploaded"}`);
    if (ownerPtyId != null) {
      const owner = terminals.get(ownerPtyId);
      if (owner && notifyFlashPrefs.character !== "none") {
        showFoxAt(owner.paneEl, ownerPtyId, false, "업로드가 완료되었어요!");
      }
    }
  }

  const aiOwner = ownerPtyId == null ? null : terminals.get(ownerPtyId);
  if (uploadSftpId != null && uploadedNames.length &&
      aiOwner && aiOwner.sftpId === uploadSftpId && aiOwner.aiMode) {
    const insertNames = await queueUploadedNamesToAi(
      ownerPtyId,
      uploadSftpId,
      uploadedNames,
      uploadRemoteDir,
    );
    const liveOwner = terminals.get(ownerPtyId);
    if (insertNames && liveOwner && liveOwner.sftpId === uploadSftpId && liveOwner.aiMode) {
      // Keep the paste strictly single-line. If bracketed paste is unavailable,
      // embedded newlines can become Enter and submit the first filename.
      await sendMemoToPane(
        ownerPtyId,
        uploadedNames.map(aiSafeUploadedName).join(", "),
        false,
      );
      toast("업로드한 파일명을 AI 입력창에 넣었습니다.");
    } else if (insertNames) {
      toast("AI 입력 대상 세션이 변경되어 파일명을 넣지 않았습니다.", true);
    }
  }
}

async function setupExplorerFileDrop() {
  try {
    const winApi = window.__TAURI__ && window.__TAURI__.window;
    const win = winApi && winApi.getCurrentWindow ? winApi.getCurrentWindow() : null;
    if (!win || !win.onDragDropEvent) return;
    const eventApi = window.__TAURI__ && window.__TAURI__.event;
    if (eventApi && eventApi.listen && !explorerUploadUnlisten) {
      explorerUploadUnlisten = await eventApi.listen("sftp-upload-progress", onSftpUploadProgress);
    }
    const cancelButton = document.getElementById("explorer-upload-cancel");
    if (cancelButton && cancelButton.dataset.bound !== "true") {
      cancelButton.dataset.bound = "true";
      cancelButton.addEventListener("click", requestSftpUploadCancel);
    }
    explorerDropUnlisten = await win.onDragDropEvent(({ payload }) => {
      if (!payload) return;
      if (payload.type === "over") {
        showFileDropTarget(fileDropTarget(payload.position));
      } else if (payload.type === "drop") {
        const target = fileDropTarget(payload.position);
        showFileDropTarget(null);
        if (target?.kind === "blocked") {
          toast(target.message, true);
        } else if (target) {
          handleExplorerFileDrop(payload.paths, target);
        }
      } else {
        showFileDropTarget(null);
      }
    });
  } catch (e) {
    console.warn("Explorer file drop setup failed", e);
  }
}

// EXPLORER
// ═══════════════════════════════════════════════

async function loadExplorer() {
  const loadGeneration = ++explorerLoadGeneration;
  const loadSftpId = currentSftpId;
  const loadPath = currentExplorerPath;
  fileListEl.innerHTML = "";
  explorerPath.textContent = currentExplorerPath || "/";
  explorerPath.title = (currentExplorerPath || "") + " — click to copy";
  renderDriveRow();

  try {
    let entries;
    if (loadSftpId) {
      entries = await invoke("sftp_list_dir", {
        sessionId: loadSftpId,
        path: loadPath,
      });
    } else {
      entries = await invoke("explorer_list_local", { path: loadPath });
    }
    if (loadGeneration !== explorerLoadGeneration ||
        currentSftpId !== loadSftpId || currentExplorerPath !== loadPath) return;
    explorerEntries = entries;
    renderFileList(entries);
    if (loadSftpId != null) {
      const ownerId = sftpOwnerPaneId(loadSftpId);
      const owner = ownerId == null ? null : terminals.get(ownerId);
      if (owner) {
        owner.remotePath = loadPath;
        if (owner.session) owner.session.remotePath = loadPath;
        saveSessionNow();
      }
    }
  } catch (err) {
    if (loadGeneration !== explorerLoadGeneration) return;
    fileListEl.innerHTML = `<li style="padding:10px;color:var(--red);font-size:12px;">${esc(String(err))}</li>`;
  }
}

function renderFileList(entries) {
  fileListEl.innerHTML = "";
  const q = (document.getElementById("explorer-search")?.value || "").trim().toLowerCase();
  for (const entry of entries) {
    // Hidden files (names starting with ".") are shown unless the toggle is off.
    if (!showHiddenFiles && entry.name.startsWith(".")) continue;
    if (q && !entry.name.toLowerCase().includes(q)) continue;

    const li = document.createElement("li");
    li.className = "file-item";

    const iconClass = entry.is_dir ? "dir" : entry.is_symlink ? "link" : "file";
    const icon = entry.is_dir ? "\u{1F4C1}" : entry.is_symlink ? "\u{1F517}" : "\u{1F4C4}";
    const nameClass = entry.is_dir ? "dir" : "file";
    const size = entry.is_dir ? "" : formatSize(entry.size);

    const favOn = entry.is_dir && isExplorerFav(entry.path);
    li.innerHTML = `
      <span class="file-icon ${iconClass}">${icon}</span>
      <span class="file-name ${nameClass}">${esc(entry.name)}</span>
      <span class="file-size">${size}</span>
      <span class="file-item-actions">
        ${entry.is_dir ? `<button class="fav-btn${favOn ? " on" : ""}" title="Favorite">${favOn ? "★" : "☆"}</button>` : ""}
        <button class="cd-btn" title="Open a new terminal here">cd</button>
      </span>
    `;

    li._entry = entry; // for the right-click file-ops menu
    if (entry.is_dir) {
      // Single click enters the folder.
      li.addEventListener("click", () => navigateTo(entry.path));
    } else {
      // Double click opens the file in the viewer tab (single click just selects).
      li.addEventListener("dblclick", () => openFileViewer(entry));
    }

    const favBtnEl = li.querySelector(".fav-btn");
    if (favBtnEl) {
      favBtnEl.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleExplorerFav(entry.path, entry.name);
      });
    }

    const cdBtn = li.querySelector(".cd-btn");
    cdBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      cdToTerminal(entry.is_dir ? entry.path : currentExplorerPath);
    });
    // Right-click the cd button: open a session there AND run a saved command.
    cdBtn.addEventListener("contextmenu", (e) => showCdCommandMenu(e, entry.is_dir ? entry.path : currentExplorerPath));
    cdBtn.title = "Open a new terminal here (right-click: run a saved command here)";

    fileListEl.appendChild(li);
  }
}

// Reflect the show-hidden state on the eye toggle button (active = showing).
function syncHiddenToggleBtn() {
  const btn = document.getElementById("btn-explorer-hidden");
  if (!btn) return;
  btn.classList.toggle("on", showHiddenFiles);
  btn.title = showHiddenFiles
    ? "숨김 파일(.으로 시작) 숨기기"
    : "숨김 파일(.으로 시작) 표시";
}

function navigateTo(path) {
  explorerGo(path);
}

// ── Explorer right-click file operations (local only) ──
function onExplorerContextMenu(e) {
  const li = e.target.closest(".file-item");
  const entry = li ? li._entry : null;
  const menu = document.getElementById("explorer-ctx");
  if (!menu) return;
  e.preventDefault();
  explorerCtxEntry = entry;
  const local = currentSftpId == null;
  const items = [];
  if (entry) {
    if (local) {
      items.push({ act: "copy", label: "Copy" });
      items.push({ act: "cut", label: "Cut" });
    }
    items.push({ act: "copypath", label: "Copy path" });
  }
  if (local) items.push({ act: "paste", label: "Paste", disabled: !(fileClipboard && fileClipboard.path) });
  if (!items.length) return;
  menu.innerHTML = "";
  for (const it of items) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = it.label + (it.act === "paste" && fileClipboard ? `  (${fileClipboard.name})` : "");
    if (it.disabled) b.disabled = true;
    else b.addEventListener("click", () => { hideExplorerCtx(); handleExplorerCtxAction(it.act); });
    menu.appendChild(b);
  }
  menu.classList.remove("hidden");
  const w = menu.offsetWidth, h = menu.offsetHeight;
  menu.style.left = Math.min(e.clientX, window.innerWidth - w - 8) + "px";
  menu.style.top = Math.min(e.clientY, window.innerHeight - h - 8) + "px";
}

function hideExplorerCtx() {
  const m = document.getElementById("explorer-ctx");
  if (m) m.classList.add("hidden");
}

async function handleExplorerCtxAction(act) {
  const entry = explorerCtxEntry;
  if (act === "copy" && entry) {
    fileClipboard = { path: entry.path, name: entry.name, mode: "copy" };
    toast("Copied: " + entry.name);
  } else if (act === "cut" && entry) {
    fileClipboard = { path: entry.path, name: entry.name, mode: "cut" };
    toast("Cut: " + entry.name);
  } else if (act === "copypath" && entry) {
    clipboardWrite(entry.path);
    toast("Path copied");
  } else if (act === "paste") {
    await filePaste();
  }
}

async function filePaste() {
  if (!fileClipboard || currentSftpId != null) return;
  try {
    if (fileClipboard.mode === "copy") {
      await invoke("fs_copy_path", { src: fileClipboard.path, destDir: currentExplorerPath });
    } else {
      await invoke("fs_move_path", { src: fileClipboard.path, destDir: currentExplorerPath });
      fileClipboard = null; // moved — clear so it isn't pasted again
    }
    toast("Pasted");
    loadExplorer();
  } catch (e) {
    toast(String(e), true);
  }
}

// Central explorer navigation. Records into history unless `record` is false
// (back/forward replays). `sftpId` defaults to the current source so plain
// folder clicks keep whichever mode (local PC / SFTP) is active.
function explorerGo(path, sftpId = currentSftpId, record = true) {
  explorerBlockedPaneId = null;
  if (explorerMode) {
    explorerMode.querySelectorAll("option[data-sftp-blocked]").forEach((option) => option.remove());
  }
  currentSftpId = sftpId == null ? null : sftpId;
  currentExplorerPath = path;
  if (record) {
    const cur = explorerHistory[explorerHistIdx];
    if (!cur || cur.path !== path || cur.sftpId !== currentSftpId) {
      explorerHistory = explorerHistory.slice(0, explorerHistIdx + 1);
      explorerHistory.push({ path, sftpId: currentSftpId });
      explorerHistIdx = explorerHistory.length - 1;
    }
  }
  syncExplorerNav();
  return loadExplorer();
}

function explorerBack() {
  if (explorerHistIdx <= 0) return;
  const e = explorerHistory[--explorerHistIdx];
  explorerGo(e.path, e.sftpId, false);
}

function explorerForward() {
  if (explorerHistIdx >= explorerHistory.length - 1) return;
  const e = explorerHistory[++explorerHistIdx];
  explorerGo(e.path, e.sftpId, false);
}

// Enable/disable the back/forward buttons and keep the source dropdown in sync.
function syncExplorerNav() {
  const back = document.getElementById("btn-explorer-back");
  const fwd = document.getElementById("btn-explorer-forward");
  if (back) back.disabled = explorerBlockedPaneId != null || explorerHistIdx <= 0;
  if (fwd) fwd.disabled =
    explorerBlockedPaneId != null || explorerHistIdx >= explorerHistory.length - 1;
  const btnNewFolder = document.getElementById("btn-explorer-newfolder");
  if (btnNewFolder) {
    btnNewFolder.classList.toggle(
      "hidden",
      explorerBlockedPaneId != null || currentSftpId != null,
    );
  }
  if (btnExplorerUp) btnExplorerUp.disabled = explorerBlockedPaneId != null;
  if (explorerMode) {
    if (explorerBlockedPaneId != null) return;
    const want = currentSftpId == null ? "local" : String(currentSftpId);
    if (explorerMode.value !== want && [...explorerMode.options].some((o) => o.value === want)) {
      explorerMode.value = want;
    }
  }
}

// ── File viewer (markdown / text) — open a clicked file in a tab ──
let viewerActive = false;
let viewerDir = ""; // directory of the file currently shown — base for relative links
let viewerFiles = []; // open files as tabs: [{ id, path, name, ext, content }]
let activeViewerId = null;
let viewerFileSeq = 0;

const VIEWER_TEXT_EXTS = new Set([
  "md","markdown","txt","log","json","js","ts","jsx","tsx","rs","py","go","java","c","cpp","h","hpp",
  "cs","rb","php","sh","bash","zsh","ps1","bat","cmd","yml","yaml","toml","ini","cfg","conf","xml",
  "html","htm","css","scss","sql","csv","env","lock","mjs","cjs",
]);

// Minimal, safe Markdown → HTML (escapes text first, then applies transforms).
function renderMarkdown(src) {
  const escHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const inline = (t) => {
    t = escHtml(t);
    t = t.replace(/`([^`]+)`/g, (_m, c) => `<code>${c}</code>`);
    t = t.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    t = t.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
    t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, txt, url) => {
      // txt/url are already &<>-escaped by escHtml above. Also escape quotes
      // for the attribute context. Allow http(s)/mailto, anchors, and local
      // file paths (relative or Windows-absolute); block other schemes like
      // javascript:/data: by collapsing them to "#".
      const winAbs = /^[a-z]:[\\/]/i.test(url);
      const scheme = !winAbs && /^[a-z][a-z0-9+.-]*:/i.test(url);
      const ok = !scheme || /^(https?:|mailto:)/i.test(url);
      const href = ok ? url.replace(/"/g, "&quot;").replace(/'/g, "&#39;") : "#";
      return `<a href="${href}" target="_blank" rel="noreferrer">${txt}</a>`;
    });
    return t;
  };
  const lines = src.replace(/\r\n?/g, "\n").split("\n");
  let html = "", i = 0, inList = false;
  const closeList = () => { if (inList) { html += "</ul>"; inList = false; } };
  while (i < lines.length) {
    const line = lines[i];
    const fence = line.match(/^```/);
    if (fence) {
      closeList(); i++; let code = "";
      while (i < lines.length && !/^```\s*$/.test(lines[i])) { code += lines[i] + "\n"; i++; }
      i++;
      html += `<pre><code>${escHtml(code)}</code></pre>`;
      continue;
    }
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) { closeList(); const lvl = h[1].length; html += `<h${lvl}>${inline(h[2])}</h${lvl}>`; i++; continue; }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) { closeList(); html += "<hr/>"; i++; continue; }
    const bq = line.match(/^>\s?(.*)$/);
    if (bq) { closeList(); html += `<blockquote>${inline(bq[1])}</blockquote>`; i++; continue; }
    const li = line.match(/^\s*[-*+]\s+(.*)$/) || line.match(/^\s*\d+\.\s+(.*)$/);
    if (li) { if (!inList) { html += "<ul>"; inList = true; } html += `<li>${inline(li[1])}</li>`; i++; continue; }
    if (line.trim() === "") { closeList(); i++; continue; }
    closeList(); html += `<p>${inline(line)}</p>`; i++;
  }
  closeList();
  return html;
}

function ensureViewerTab() {
  let tab = document.getElementById("viewer-tab");
  if (!tab) {
    tab = document.createElement("div");
    tab.className = "browser-tab"; // reuse the pinned-tab styling
    tab.id = "viewer-tab";
    tab.innerHTML = `<span>📄</span><span>Viewer</span><span class="tab-close" title="Close">&times;</span>`;
    tab.title = "File viewer";
    tab.addEventListener("click", (e) => {
      if (e.target.classList.contains("tab-close")) { closeViewer(); return; }
      setViewerView(true);
    });
    terminalTabs.prepend(tab);
  }
  return tab;
}

function setViewerView(on) {
  viewerActive = on;
  const panel = document.getElementById("viewer-panel");
  const tab = document.getElementById("viewer-tab");
  if (on) {
    if (browserTabActive) setBrowserView(false);
    panel.classList.remove("hidden");
    terminalContainer.style.display = "none";
    terminalWelcome.style.display = "none";
    terminalTabs.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
    if (tab) tab.classList.add("active");
  } else {
    panel.classList.add("hidden");
    terminalContainer.style.display = "";
    if (tab) tab.classList.remove("active");
  }
}

function closeViewer() {
  setViewerView(false);
  const tab = document.getElementById("viewer-tab");
  if (tab) tab.remove();
  viewerFiles = [];
  activeViewerId = null;
}

// ── File-viewer right-click menu: copy the selection, or send it to the
//    active terminal session. Appears only when text is selected. ──
let viewerCtxSelection = "";

function onViewerContextMenu(e) {
  const sel = (window.getSelection && window.getSelection().toString()) || "";
  if (!sel.trim()) return; // no selection → leave the default behavior alone
  e.preventDefault();
  viewerCtxSelection = sel;
  const m = document.getElementById("viewer-ctx");
  if (!m) return;
  m.classList.remove("hidden");
  const w = m.offsetWidth, h = m.offsetHeight;
  m.style.left = Math.max(4, Math.min(e.clientX, window.innerWidth - w - 8)) + "px";
  m.style.top = Math.max(4, Math.min(e.clientY, window.innerHeight - h - 8)) + "px";
}

function hideViewerCtx() {
  const m = document.getElementById("viewer-ctx");
  if (m) m.classList.add("hidden");
}

function handleViewerCtxAction(act) {
  const text = viewerCtxSelection;
  if (!text) return;
  if (act === "copy") {
    clipboardWrite(text);
    toast("Copied");
  } else if (act === "send") {
    if (!activeTermId) { toast("No open sessions.", true); return; }
    invoke("pty_write", { id: activeTermId, data: text }); // no trailing Enter — user reviews then runs
    terminals.get(activeTermId)?.term.focus();
    toast("Sent to session");
  }
}

// ── In-app link routing (markdown/HTML viewer) ──
// Web links open in the embedded Native browser; local file/folder links open
// in the sidebar Explorer (folders) or the file viewer (files).
function onViewerLinkClick(e) {
  const a = e.target.closest("a[href]");
  if (!a) return;
  const href = a.getAttribute("href");
  if (!href) return;
  if (href.startsWith("#")) return; // in-page anchor — let it scroll
  e.preventDefault();
  if (/^https?:\/\//i.test(href)) { openInExternalBrowser(href); return; }
  if (/^\/\//.test(href)) { openInExternalBrowser("https:" + href); return; }
  if (/^mailto:/i.test(href)) { invoke("open_external", { path: href }).catch(() => {}); return; }
  // Windows-absolute path (C:\..) — a local path, NOT a URI scheme. Route to the
  // local opener (which never executes non-viewable files) instead of letting it
  // fall through to a "C:" scheme that would reach open_external.
  if (/^[a-z]:[\\/]/i.test(href)) {
    let t = href.split("#")[0].split("?")[0].replace(/\//g, "\\");
    try { t = decodeURIComponent(t); } catch {}
    openLocalLink(t);
    return;
  }
  // Any other explicit URI scheme (file:, javascript:, custom protocols, …) is
  // not allowed from a document link — drop it. (open_external would launch
  // protocol handlers / local programs.)
  if (/^[a-z][a-z0-9+.-]*:/i.test(href)) return;
  // Otherwise: a relative local file/folder path.
  let target = href.split("#")[0].split("?")[0];
  try { target = decodeURIComponent(target); } catch {}
  if (!target) return;
  openLocalLink(resolveLocalPath(viewerDir, target));
}

// Open a web URL in the system browser, outside Mymux's UI process.
function openInExternalBrowser(url) {
  if (!BROWSER_FEATURE) {
    invoke("open_external", { path: url }).catch((e) => toast(String(e), true));
    return;
  }
  if (!browserEnabled()) {
    try { localStorage.setItem("mymux.browserEnabled", "true"); } catch {}
    applyBrowserEnabled();
  }
  if (browserMode !== "native") setBrowserMode("native");
  nativeCurrentUrl = url; // so a first-time pane open lands directly on this URL
  const navUrl = document.getElementById("nav-url");
  if (navUrl) navUrl.value = url;
  setBrowserView(true);
  nativeNavigate(url);
}

// Open a local path: folders reveal in the Explorer, files open in the viewer.
async function openLocalLink(target) {
  activateSidebarTab("explorer");
  try {
    await invoke("explorer_list_local", { path: target });
    explorerGo(target, null); // it's a directory
    return;
  } catch {}
  // It's a file. Point the Explorer at its folder. Only open VIEWABLE files in
  // the viewer — never pass an arbitrary local path to open_external, which would
  // LAUNCH executables (.exe/.bat/.msi/…) straight from a clicked document link.
  const dir = dirOf(target);
  if (dir && dir !== currentExplorerPath) {
    try { await invoke("explorer_list_local", { path: dir }); explorerGo(dir, null); } catch {}
  }
  const name = baseName(target);
  const ext = fileExt(name);
  const lower = name.toLowerCase();
  const viewable = VIEWER_TEXT_EXTS.has(ext) || lower === "dockerfile" || lower.endsWith(".gitignore") || ext === "";
  if (viewable) {
    openFileViewer({ path: target, name, is_dir: false, is_symlink: false, size: 0 });
  } else {
    toast("Opened in Explorer: " + name);
  }
}

function updateCommandsVisibilityButton() {
  if (!btnToggleCommands) return;
  btnToggleCommands.setAttribute("aria-pressed", commandsVisible ? "true" : "false");
  btnToggleCommands.title = commandsVisible ? "Hide Commands" : "Show Commands";
  btnToggleCommands.setAttribute("aria-label", btnToggleCommands.title);
}

function setCommandsVisible(visible) {
  commandsVisible = Boolean(visible);
  try { localStorage.setItem(COMMANDS_VISIBLE_KEY, commandsVisible ? "true" : "false"); } catch {}
  if (commandsPanel) commandsPanel.classList.toggle("commands-hidden", !commandsVisible);
  updateCommandsVisibilityButton();
  if (commandsVisible && commandsPanel && !commandsPanel.classList.contains("is-floating")) {
    document.querySelectorAll(".sidebar-tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === "commands"));
    document.querySelectorAll(".sidebar-panel").forEach((p) => p.classList.toggle("active", p.id === "panel-commands"));
  }
  if (!commandsVisible) {
    document.querySelectorAll(".sidebar-tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === "explorer"));
    document.querySelectorAll(".sidebar-panel").forEach((p) => p.classList.toggle("active", p.id === "panel-explorer"));
  }
}

function saveCommandsFloatingState() {
  if (!commandsPanel || !commandsPanel.classList.contains("is-floating")) return;
  const rect = commandsPanel.getBoundingClientRect();
  try {
    localStorage.setItem(COMMANDS_FLOAT_KEY, JSON.stringify({ x: Math.round(rect.left), y: Math.round(rect.top) }));
  } catch {}
}

function applyCommandsFloatingPosition(position) {
  if (!commandsPanel || !position) return;
  const width = commandsPanel.offsetWidth || 320;
  const height = commandsPanel.offsetHeight || 360;
  const x = Math.max(8, Math.min(Number(position.x) || 0, window.innerWidth - width - 8));
  const y = Math.max(8, Math.min(Number(position.y) || 0, window.innerHeight - height - 8));
  commandsPanel.style.left = `${Math.round(x)}px`;
  commandsPanel.style.top = `${Math.round(y)}px`;
}

function floatCommandsPanel(position = null) {
  if (!commandsPanel) return;
  const rect = commandsPanel.getBoundingClientRect();
  commandsPanel.classList.add("is-floating");
  commandsPanel.style.width = `${Math.max(240, Math.round(rect.width || 280))}px`;
  commandsPanel.style.left = `${Math.round(rect.left)}px`;
  commandsPanel.style.top = `${Math.round(rect.top)}px`;
  if (position) applyCommandsFloatingPosition(position);
  if (btnDockCommands) btnDockCommands.classList.remove("hidden");
}

function dockCommandsPanel() {
  if (!commandsPanel) return;
  commandsPanel.classList.remove("is-floating");
  commandsPanel.style.removeProperty("left");
  commandsPanel.style.removeProperty("top");
  commandsPanel.style.removeProperty("width");
  if (btnDockCommands) btnDockCommands.classList.add("hidden");
  try { localStorage.removeItem(COMMANDS_FLOAT_KEY); } catch {}
}

function restoreCommandsPanelState() {
  updateCommandsVisibilityButton();
  if (!commandsPanel) return;
  commandsPanel.classList.toggle("commands-hidden", !commandsVisible);
  if (!commandsVisible) return;
  try {
    const position = JSON.parse(localStorage.getItem(COMMANDS_FLOAT_KEY) || "null");
    if (position && Number.isFinite(Number(position.x)) && Number.isFinite(Number(position.y))) {
      // Mark the panel active BEFORE floating it. A sidebar panel is display:none
      // unless it is the selected one, and the floating branch used to skip that —
      // so a panel left floating at shutdown came back invisible until the user
      // happened to click the Commands tab. setCommandsVisible only reassigns the
      // tab selection while the panel is docked, so this order is required.
      setCommandsVisible(true);
      floatCommandsPanel(position);
    } else {
      setCommandsVisible(true);
    }
  } catch {}
}

function bindCommandsPanelDrag() {
  if (!commandsDragHandle || !commandsPanel) return;
  commandsDragHandle.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    const wasFloating = commandsPanel.classList.contains("is-floating");
    if (!wasFloating) floatCommandsPanel();
    const rect = commandsPanel.getBoundingClientRect();
    const offsetX = event.clientX - rect.left;
    const offsetY = event.clientY - rect.top;
    const move = (moveEvent) => {
      const width = commandsPanel.offsetWidth;
      const height = commandsPanel.offsetHeight;
      const x = Math.max(8, Math.min(moveEvent.clientX - offsetX, window.innerWidth - width - 8));
      const y = Math.max(8, Math.min(moveEvent.clientY - offsetY, window.innerHeight - height - 8));
      commandsPanel.style.left = `${Math.round(x)}px`;
      commandsPanel.style.top = `${Math.round(y)}px`;
    };
    const finish = () => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", finish);
      document.removeEventListener("pointercancel", finish);
      saveCommandsFloatingState();
    };
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerup", finish);
    document.addEventListener("pointercancel", finish);
  });
}

function activateSidebarTab(name) {
  const tab = document.querySelector(`.sidebar-tab[data-tab="${name}"]`);
  if (tab) tab.click();
  if (sidebar && sidebar.classList.contains("collapsed")) {
    sidebar.classList.remove("collapsed");
    persistPanelState();
    updatePanelToggleIcons();
  }
}

// Panel collapse state — persisted like the session, restored on launch.
function persistPanelState() {
  try {
    localStorage.setItem("mymux.sidebarCollapsed", sidebar.classList.contains("collapsed") ? "true" : "false");
    localStorage.setItem("mymux.sessionCollapsed", sessionPanel.classList.contains("collapsed") ? "true" : "false");
  } catch {}
}

function restorePanelState() {
  try {
    if (localStorage.getItem("mymux.sidebarCollapsed") === "true") sidebar.classList.add("collapsed");
    if (localStorage.getItem("mymux.sessionCollapsed") === "true") sessionPanel.classList.add("collapsed");
  } catch {}
  updatePanelToggleIcons();
}

async function toggleSessionPanel() {
  if (sessionsWindowOpen) {
    await closeSessionsWindow();
    return;
  }
  sessionPanel.classList.toggle("collapsed");
  persistPanelState();
  updatePanelToggleIcons();
}

// Keep the (split-square) SVG icon; just refresh the tooltip for the state.
function updatePanelToggleIcons() {
  const sb = document.getElementById("btn-toggle-sidebar");
  const sp = document.getElementById("btn-toggle-sessions");
  if (sb) sb.title = sidebar.classList.contains("collapsed") ? "Expand sidebar" : "Collapse sidebar";
  if (sp) {
    const expanded = !sessionPanel.classList.contains("collapsed");
    sp.title = expanded ? "Collapse session panel" : "Expand session panel";
    sp.setAttribute("aria-expanded", String(expanded));
  }
}

// ── Local path helpers (Windows-first; tolerate / and \) ──
function dirOf(p) {
  if (!p) return "";
  const s = String(p).replace(/[\\/]+$/, "");
  const idx = Math.max(s.lastIndexOf("\\"), s.lastIndexOf("/"));
  if (idx < 0) return "";
  let d = s.slice(0, idx);
  if (/^[A-Za-z]:$/.test(d)) d += "\\"; // drive root → "E:\"
  else if (d === "") d = "/";           // POSIX root
  return d;
}

// Resolve `rel` against `base`, collapsing . and .. segments.
function resolveLocalPath(base, rel) {
  rel = String(rel || "");
  if (/^[A-Za-z]:[\\/]/.test(rel) || rel.startsWith("/") || rel.startsWith("\\")) {
    return rel.replace(/\//g, "\\"); // already absolute
  }
  const combined = (String(base || "").replace(/[\\/]+$/, "") + "\\" + rel).replace(/\//g, "\\");
  const drive = /^[A-Za-z]:/.test(combined) ? combined.slice(0, 2) : "";
  let rest = drive ? combined.slice(2) : combined;
  const leading = rest.startsWith("\\") ? "\\" : "";
  const out = [];
  for (const part of rest.split("\\")) {
    if (!part || part === ".") continue;
    if (part === "..") { out.pop(); continue; }
    out.push(part);
  }
  return drive + leading + out.join("\\");
}

function fileExt(name) {
  const m = /\.([^.\\/]+)$/.exec(name);
  return m ? m[1].toLowerCase() : "";
}

// ── Multi-file viewer: each opened file becomes a tab; the active one renders. ──
async function openFileViewer(entry) {
  const ext = fileExt(entry.name);
  const lower = entry.name.toLowerCase();
  // Dotfiles (.env, .bashrc, .npmrc, .gitconfig …) are text config; treat any
  // leading-dot name as text so it opens in the editor. True binaries (e.g.
  // .DS_Store) still fall back to the OS app via the backend's BINARY guard.
  const isText = VIEWER_TEXT_EXTS.has(ext) || lower === "dockerfile" || lower.endsWith(".gitignore") || lower.startsWith(".") || ext === "";
  const sftpId = currentSftpId; // when set, the entry is remote — read over SFTP
  if (!isText) {
    if (sftpId != null) { toast("Preview isn't supported for remote binary files.", true); return; }
    invoke("open_external", { path: entry.path }).catch((e) => toast(String(e), true));
    return;
  }
  // Already open → just focus its tab (don't re-read).
  const existing = viewerFiles.find((f) => f.path === entry.path);
  if (existing) {
    activeViewerId = existing.id;
    renderViewerTabs();
    renderViewerBody(existing);
    ensureViewerTab();
    setViewerView(true);
    return;
  }
  let content;
  try {
    content = sftpId != null
      ? await invoke("sftp_read_text_file", { sessionId: sftpId, path: entry.path })
      : await invoke("read_text_file", { path: entry.path });
  } catch (e) {
    if (String(e).includes("BINARY")) {
      if (sftpId != null) { toast("Preview isn't supported for binary files.", true); return; }
      invoke("open_external", { path: entry.path }).catch(() => {});
      return;
    }
    toast(String(e), true);
    return;
  }
  const file = {
    id: ++viewerFileSeq, path: entry.path, name: entry.name, ext, content,
    sftpId: sftpId, // null for local, else the remote SFTP session (for saving back)
    dirty: false,
    // Code/text open straight into the editor; md/html open as a preview first.
    editing: !(ext === "md" || ext === "markdown" || ext === "html" || ext === "htm"),
  };
  viewerFiles.push(file);
  activeViewerId = file.id;
  renderViewerTabs();
  renderViewerBody(file);
  ensureViewerTab();
  setViewerView(true);
}

// Render the active file's content into the viewer body (editor or preview).
function renderViewerBody(file) {
  viewerDir = dirOf(file.path);
  const body = document.getElementById("viewer-body");
  const isHtml = file.ext === "html" || file.ext === "htm";
  const isMd = file.ext === "md" || file.ext === "markdown";
  if (file.editing) {
    body.className = "viewer-body editor-wrap";
    body.innerHTML = "";
    body.appendChild(buildEditor(file));
  } else if (isHtml) {
    // Render HTML in an isolated, sandboxed iframe — an in-app browser preview.
    body.className = "viewer-body html";
    body.innerHTML = "";
    const frame = document.createElement("iframe");
    frame.className = "viewer-frame";
    frame.setAttribute("sandbox", "allow-scripts allow-popups allow-forms allow-modals");
    frame.srcdoc = file.content;
    body.appendChild(frame);
  } else if (isMd) {
    body.className = "viewer-body markdown";
    body.innerHTML = renderMarkdown(file.content);
  } else {
    body.className = "viewer-body";
    const pre = document.createElement("pre");
    pre.textContent = file.content;
    body.innerHTML = "";
    body.appendChild(pre);
  }
  renderViewerTools();
}

// ── In-app editor: textarea + line-number gutter + find/replace + go-to-line ──
let autosaveTimer = null;

function autosaveEnabled() {
  try { return localStorage.getItem("mymux.autosave") === "true"; } catch { return false; }
}

// Wire a search input's × clear button: show the × only when there is text,
// and clear + refocus + re-run the input handler when it is clicked.
function wireSearchClear(input) {
  if (!input) return;
  const wrap = input.closest(".search-wrap");
  if (!wrap) return;
  const btn = wrap.querySelector(".search-clear");
  const sync = () => wrap.classList.toggle("has-text", input.value.length > 0);
  input.addEventListener("input", sync);
  if (btn) {
    btn.addEventListener("click", () => {
      input.value = "";
      sync();
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.focus();
    });
  }
  sync();
}

function buildEditor(file) {
  const wrap = document.createElement("div");
  wrap.className = "editor";
  wrap.innerHTML = `
    <div class="editor-find hidden">
      <input class="ef-find" placeholder="Find" spellcheck="false" />
      <button class="ef-prev" title="Previous">↑</button>
      <button class="ef-next" title="Next">↓</button>
      <input class="ef-replace" placeholder="Replace" spellcheck="false" />
      <button class="ef-rep">Replace</button>
      <button class="ef-repall">All</button>
      <span class="ef-sep">Line</span>
      <input class="ef-goto" type="number" min="1" title="Line number" />
      <button class="ef-go">Go</button>
      <button class="ef-close" title="Close">&times;</button>
    </div>
    <div class="editor-main">
      <div class="editor-gutter"></div>
      <textarea class="editor-area" spellcheck="false" wrap="off"></textarea>
    </div>`;
  const ta = wrap.querySelector(".editor-area");
  const gutter = wrap.querySelector(".editor-gutter");
  ta.value = file.content;
  const refreshGutter = () => {
    const lines = ta.value.split("\n").length;
    let s = "";
    for (let i = 1; i <= lines; i++) s += i + "\n";
    gutter.textContent = s;
    gutter.scrollTop = ta.scrollTop;
  };
  refreshGutter();
  ta.addEventListener("input", () => {
    file.content = ta.value;
    if (!file.dirty) { file.dirty = true; renderViewerTabs(); renderViewerTools(); }
    refreshGutter();
    if (autosaveEnabled()) {
      clearTimeout(autosaveTimer);
      autosaveTimer = setTimeout(() => saveViewerFile(file), 1000);
    }
  });
  ta.addEventListener("scroll", () => { gutter.scrollTop = ta.scrollTop; });
  ta.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && (e.key === "s" || e.key === "S")) { e.preventDefault(); saveViewerFile(file); }
    else if ((e.ctrlKey || e.metaKey) && (e.key === "f" || e.key === "F")) { e.preventDefault(); toggleFindBar(wrap, true); }
    else if ((e.ctrlKey || e.metaKey) && (e.key === "h" || e.key === "H")) { e.preventDefault(); toggleFindBar(wrap, true); }
  });
  wireFindBar(wrap, ta);
  setTimeout(() => ta.focus(), 0);
  return wrap;
}

function toggleFindBar(wrap, show) {
  const bar = wrap.querySelector(".editor-find");
  if (!bar) return;
  if (show === undefined) show = bar.classList.contains("hidden");
  bar.classList.toggle("hidden", !show);
  if (show) { const f = bar.querySelector(".ef-find"); if (f) f.focus(); }
}

function wireFindBar(wrap, ta) {
  const q = wrap.querySelector(".ef-find");
  const rep = wrap.querySelector(".ef-replace");
  const findFrom = (backward) => {
    const term = q.value;
    if (!term) return;
    const val = ta.value;
    let idx;
    if (backward) {
      const before = val.lastIndexOf(term, Math.max(0, ta.selectionStart - 1));
      idx = before;
    } else {
      idx = val.indexOf(term, ta.selectionEnd);
      if (idx < 0) idx = val.indexOf(term, 0); // wrap around
    }
    if (idx < 0) { toast("Not found"); return; }
    ta.focus();
    ta.setSelectionRange(idx, idx + term.length);
    // Scroll the match into view (approximate by line).
    const line = val.slice(0, idx).split("\n").length;
    const lh = parseFloat(getComputedStyle(ta).lineHeight) || 18;
    ta.scrollTop = Math.max(0, (line - 3) * lh);
  };
  wrap.querySelector(".ef-next").addEventListener("click", () => findFrom(false));
  wrap.querySelector(".ef-prev").addEventListener("click", () => findFrom(true));
  q.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); findFrom(e.shiftKey); }
    else if (e.key === "Escape") { e.preventDefault(); toggleFindBar(wrap, false); ta.focus(); }
  });
  wrap.querySelector(".ef-rep").addEventListener("click", () => {
    const term = q.value;
    if (!term) return;
    const sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);
    if (sel === term) {
      const start = ta.selectionStart;
      ta.setRangeText(rep.value, start, ta.selectionEnd, "end");
      ta.dispatchEvent(new Event("input"));
    }
    findFrom(false);
  });
  wrap.querySelector(".ef-repall").addEventListener("click", () => {
    const term = q.value;
    if (!term) return;
    ta.value = ta.value.split(term).join(rep.value);
    ta.dispatchEvent(new Event("input"));
  });
  const goto = wrap.querySelector(".ef-goto");
  const doGoto = () => {
    const n = parseInt(goto.value, 10);
    if (!n || n < 1) return;
    const lines = ta.value.split("\n");
    let pos = 0;
    for (let i = 0; i < Math.min(n - 1, lines.length); i++) pos += lines[i].length + 1;
    ta.focus();
    ta.setSelectionRange(pos, pos);
    const lh = parseFloat(getComputedStyle(ta).lineHeight) || 18;
    ta.scrollTop = Math.max(0, (n - 3) * lh);
  };
  wrap.querySelector(".ef-go").addEventListener("click", doGoto);
  goto.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); doGoto(); } });
  wrap.querySelector(".ef-close").addEventListener("click", () => { toggleFindBar(wrap, false); ta.focus(); });
}

async function saveViewerFile(file) {
  if (!file) return;
  try {
    if (file.sftpId != null) {
      await invoke("sftp_write_text_file", { sessionId: file.sftpId, path: file.path, content: file.content });
    } else {
      await invoke("write_text_file", { path: file.path, content: file.content });
    }
    file.dirty = false;
    renderViewerTabs();
    renderViewerTools();
    toast("Saved: " + file.name);
  } catch (e) {
    toast("Save failed: " + String(e), true);
  }
}

function activeViewerFileObj() {
  return viewerFiles.find((f) => f.id === activeViewerId) || null;
}

function toggleEditMode() {
  const f = activeViewerFileObj();
  if (!f) return;
  f.editing = !f.editing;
  renderViewerBody(f);
}

// Update the header tools (edit toggle / save / autosave / find) for the active file.
function renderViewerTools() {
  const f = activeViewerFileObj();
  const tools = document.getElementById("viewer-tools");
  if (!tools) return;
  const editBtn = document.getElementById("viewer-edit-toggle");
  const saveBtn = document.getElementById("viewer-save-btn");
  const findBtn = document.getElementById("viewer-find-btn");
  const auto = document.getElementById("viewer-autosave");
  if (!f) { tools.style.visibility = "hidden"; return; }
  tools.style.visibility = "visible";
  if (editBtn) {
    const eye = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/></svg>`;
    const pencil = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>`;
    editBtn.innerHTML = f.editing ? eye : pencil;
    editBtn.title = f.editing ? "Preview" : "Edit";
  }
  if (saveBtn) {
    saveBtn.classList.toggle("dirty", !!f.dirty);
    saveBtn.style.display = f.editing ? "" : "none";
  }
  if (findBtn) findBtn.style.display = f.editing ? "" : "none";
  if (auto) {
    auto.parentElement.style.display = f.editing ? "" : "none";
    auto.checked = autosaveEnabled();
  }
}

// Rebuild the per-file tab strip inside the viewer head.
function renderViewerTabs() {
  const strip = document.getElementById("viewer-tabs");
  if (!strip) return;
  strip.innerHTML = "";
  for (const f of viewerFiles) {
    const t = document.createElement("div");
    t.className = "viewer-file-tab" + (f.id === activeViewerId ? " active" : "");
    t.title = f.path;
    t.innerHTML = `<span class="vft-name">${f.dirty ? "● " : ""}${esc(f.name)}</span><span class="vft-close" title="Close">&times;</span>`;
    t.addEventListener("click", (e) => {
      if (e.target.classList.contains("vft-close")) { closeViewerFile(f.id); return; }
      activateViewerFile(f.id);
    });
    strip.appendChild(t);
  }
}

function activateViewerFile(id) {
  const f = viewerFiles.find((x) => x.id === id);
  if (!f) return;
  activeViewerId = id;
  renderViewerTabs();
  renderViewerBody(f);
}

// Close one file tab; closing the last one closes the whole viewer.
function closeViewerFile(id) {
  const idx = viewerFiles.findIndex((x) => x.id === id);
  if (idx < 0) return;
  viewerFiles.splice(idx, 1);
  if (viewerFiles.length === 0) { closeViewer(); return; }
  if (activeViewerId === id) {
    const next = viewerFiles[Math.min(idx, viewerFiles.length - 1)];
    activeViewerId = next.id;
    renderViewerBody(next);
  }
  renderViewerTabs();
}

// Operate the CLI in a folder: open a new local terminal already in that
// directory, or `cd` the active SSH terminal for remote paths (escaped).
// ── Explorer: new folder modal ──
async function cdToTerminal(path) {
  if (currentSftpId != null) {
    const sftpId = currentSftpId;
    const targetId = sftpOwnerPaneId(sftpId);
    if (targetId == null || !terminals.has(targetId)) {
      toast("The SSH session for this server is no longer available.", true);
      return;
    }
    let resolved;
    try {
      resolved = await invoke("sftp_resolve_dir", { sessionId: sftpId, path: String(path) });
    } catch (error) {
      toast("Remote directory is unavailable: " + error, true);
      return;
    }
    const owner = terminals.get(targetId);
    if (!owner || owner.sftpId !== sftpId) {
      toast("The SSH/SFTP session changed before cd could run.", true);
      return;
    }
    const safe = resolved.replace(/'/g, "'\\''");
    armNotifyCycle(targetId);
    await invoke("pty_write", { id: targetId, data: `cd '${safe}'\r` });
    owner.remotePath = resolved;
    owner.cwd = resolved;
    if (owner.session) {
      owner.session.remotePath = resolved;
      owner.session.cwd = resolved;
    }
    explorerGo(resolved, sftpId);
    saveSessionNow();
    const tab = findTabForPane(targetId);
    if (tab && tab.tabIdx !== activeTabIdx) switchToTab(tab.tabIdx);
    setFocusedPane(targetId);
    return;
  }
  if (!browserTabActive && activeTabIdx != null && focusedPaneId != null && terminals.has(focusedPaneId)) {
    splitPane("horizontal", path);
  } else {
    spawnTerminal(undefined, path);
  }
}

function openNewFolderModal() {
  const modal = document.getElementById("newfolder-modal");
  const nameInput = document.getElementById("newfolder-name");
  const errEl = document.getElementById("newfolder-error");
  const openSession = document.getElementById("newfolder-open-session");
  const tabCurrent = document.getElementById("newfolder-tab-current");
  const opts = document.getElementById("newfolder-session-opts");
  if (!modal || !nameInput) return;
  nameInput.value = "";
  if (errEl) { errEl.textContent = ""; errEl.classList.add("hidden"); }
  if (openSession) openSession.checked = true;
  if (tabCurrent) tabCurrent.checked = true;
  if (opts) opts.classList.remove("hidden");
  modal.classList.remove("hidden");
  nameInput.focus();
}

function closeNewFolderModal() {
  const modal = document.getElementById("newfolder-modal");
  if (modal) modal.classList.add("hidden");
}

function showNewFolderError(msg) {
  const errEl = document.getElementById("newfolder-error");
  if (!errEl) return;
  errEl.textContent = msg;
  errEl.classList.remove("hidden");
}

async function confirmNewFolder() {
  const nameInput = document.getElementById("newfolder-name");
  if (!nameInput) return;
  const name = nameInput.value.trim();
  if (!name || name.includes("/") || name.includes("\\")) {
    showNewFolderError("폴더 이름이 비어있거나 올바르지 않습니다.");
    return;
  }
  let newPath;
  try {
    newPath = await invoke("fs_create_dir", { dir: currentExplorerPath, name });
  } catch (e) {
    showNewFolderError(String(e));
    return;
  }
  closeNewFolderModal();
  await loadExplorer();
  const openSession = document.getElementById("newfolder-open-session");
  if (openSession && openSession.checked) {
    const tabNew = document.getElementById("newfolder-tab-new");
    if (tabNew && tabNew.checked) {
      spawnTerminal(undefined, newPath);
    } else {
      cdToTerminal(newPath);
    }
  }
}

// ── Explorer favorites (folders, persisted in localStorage) ──
function getExplorerFavorites() {
  try { return JSON.parse(localStorage.getItem("mymux.explorerFavorites") || "[]"); } catch { return []; }
}
function setExplorerFavorites(arr) {
  try { localStorage.setItem("mymux.explorerFavorites", JSON.stringify(arr)); } catch {}
}
function isExplorerFav(path) {
  return getExplorerFavorites().some((f) => f.path === path);
}
function toggleExplorerFav(path, name) {
  const favs = getExplorerFavorites();
  const idx = favs.findIndex((f) => f.path === path);
  if (idx >= 0) favs.splice(idx, 1);
  else favs.push({ path, name: name || baseName(path) || path, commandId: null });
  setExplorerFavorites(favs);
  renderExplorerFavorites();
  loadExplorer(); // refresh star state in the list
}
function removeExplorerFav(path) {
  setExplorerFavorites(getExplorerFavorites().filter((f) => f.path !== path));
  renderExplorerFavorites();
  loadExplorer();
}
const FAVORITE_PERMISSION_ALIASES = new Set(["cl", "cy"]);
function isFavoritePermissionCommand(cmd) {
  if (!cmd) return false;
  const alias = String(cmd.alias || "").trim().toLowerCase();
  const name = String(cmd.name || "").trim().toLowerCase();
  return FAVORITE_PERMISSION_ALIASES.has(alias) || FAVORITE_PERMISSION_ALIASES.has(name);
}
function favoritePermissionCommands() {
  return savedCmds.filter((cmd) => cmd && cmd.command && isFavoritePermissionCommand(cmd));
}
function favoriteCommand(favorite) {
  if (!favorite || !favorite.commandId) return null;
  const cmd = savedCmds.find((item) => item && item.id === favorite.commandId);
  // A deleted command must not leave a favorite permanently unopenable.
  if (!cmd || !cmd.command || !isFavoritePermissionCommand(cmd)) return null;
  return cmd;
}
function associateFavoriteCommand(favorite, cmd) {
  const favs = getExplorerFavorites();
  const current = favs.find((item) => item.path === favorite.path);
  if (!current) return;
  current.commandId = cmd ? cmd.id : null;
  setExplorerFavorites(favs);
  renderExplorerFavorites();
}
function showFavoriteCommandMenu(event, favorite) {
  const menu = document.getElementById("cdcmd-menu");
  if (!menu) return;
  event.preventDefault();
  event.stopPropagation();
  menu.innerHTML = "";

  const title = document.createElement("div");
  title.className = "ctx-menu-title";
  title.textContent = `${favorite.name || baseName(favorite.path)} 열기`;
  menu.appendChild(title);
  let hide = null;
  let onKeyDown = null;
  const closeMenu = () => {
    menu.classList.add("hidden");
    if (hide) document.removeEventListener("mousedown", hide, true);
    if (onKeyDown) document.removeEventListener("keydown", onKeyDown, true);
  };

  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.textContent = "취소 — 쉘 디렉토리만 열기";
  cancel.addEventListener("click", () => {
    closeMenu();
    cdToTerminal(favorite.path);
  });
  menu.appendChild(cancel);

  const commands = favoritePermissionCommands();
  for (const cmd of commands) {
    const row = document.createElement("div");
    row.className = "fav-command-row";
    const run = document.createElement("button");
    run.type = "button";
    run.textContent = cmd.description || cmd.command;
    run.title = cmd.command;
    run.addEventListener("click", () => {
      closeMenu();
      openSessionWithCommand(favorite.path, cmd);
    });
    const link = document.createElement("button");
    link.type = "button";
    link.className = "fav-link-btn";
    link.textContent = favorite.commandId === cmd.id ? "연결됨" : "연결";
    link.title = "이 폴더를 클릭하면 이 명령어로 바로 열기";
    link.addEventListener("click", (e) => {
      e.stopPropagation();
      associateFavoriteCommand(favorite, cmd);
      closeMenu();
      openSessionWithCommand(favorite.path, cmd);
    });
    row.append(run, link);
    menu.appendChild(row);
  }

  menu.style.left = `${event.clientX}px`;
  menu.style.top = `${event.clientY}px`;
  menu.classList.remove("hidden");
  hide = (ev) => {
    if (!menu.contains(ev.target)) {
      closeMenu();
      // Escape or clicking away has the same safe fallback as Cancel: keep
      // the user's folder navigation request, but do not run a command.
      if (ev.type === "keydown" || ev.type === "mousedown") cdToTerminal(favorite.path);
    }
  };
  document.addEventListener("mousedown", hide, true);
  onKeyDown = (ev) => {
    if (ev.key === "Escape") hide(ev);
  };
  document.addEventListener("keydown", onKeyDown, true);
}
function renderExplorerFavorites() {
  const el = document.getElementById("explorer-favorites");
  if (!el) return;
  const favs = getExplorerFavorites();
  el.innerHTML = "";
  if (favs.length === 0) {
    el.style.display = "none";
    return;
  }
  el.style.display = "";
  for (const f of favs) {
    const chip = document.createElement("div");
    chip.className = "fav-chip";
    chip.title = f.path;
    chip.innerHTML = `<span class="fav-chip-star">★</span><span class="fav-chip-name">${esc(f.name)}</span><button class="fav-chip-x" title="Remove">&times;</button>`;
    const openFavorite = (e) => {
      e.stopPropagation();
      const cmd = favoriteCommand(f);
      if (cmd) openSessionWithCommand(f.path, cmd);
      else showFavoriteCommandMenu(e, f);
    };
    chip.querySelector(".fav-chip-star").addEventListener("click", openFavorite);
    chip.querySelector(".fav-chip-name").addEventListener("click", openFavorite);
    chip.querySelector(".fav-chip-x").addEventListener("click", (e) => {
      e.stopPropagation();
      removeExplorerFav(f.path);
    });
    el.appendChild(chip);
  }
}

async function goUp() {
  let parent;
  if (currentSftpId) {
    // Remote: go up by removing last path component
    const parts = currentExplorerPath.replace(/\/+$/, "").split("/");
    parts.pop();
    parent = parts.join("/") || "/";
  } else {
    parent = await invoke("explorer_parent_dir", { path: currentExplorerPath });
  }
  if (parent) explorerGo(parent);
}

function onExplorerModeChange() {
  const val = explorerMode.value;
  if (val.startsWith("blocked:")) return;
  const generation = ++explorerFocusGeneration;
  if (val === "local") {
    invoke("explorer_home_dir").then((home) => {
      if (generation === explorerFocusGeneration) explorerGo(home, null);
    });
  } else {
    // val is sftp session id
    const id = parseInt(val);
    const ownerId = sftpOwnerPaneId(id);
    const owner = ownerId == null ? null : terminals.get(ownerId);
    const remembered = owner &&
      (owner.remotePath || owner.session?.remotePath || owner.cwd);
    if (remembered) {
      explorerGo(remembered, id);
      return;
    }
    invoke("sftp_home_dir", { sessionId: id })
      .then((home) => {
        if (generation === explorerFocusGeneration) explorerGo(home, id);
      })
      .catch(() => {
        if (generation === explorerFocusGeneration) explorerGo("/", id);
      });
  }
}

function addSftpOption(sftpId, label, autoSwitch = true) {
  const opt = document.createElement("option");
  opt.value = sftpId;
  opt.textContent = label;
  explorerMode.appendChild(opt);
  if (autoSwitch) {
    explorerMode.value = sftpId;
    onExplorerModeChange();
  }
}

function removeSftpOption(sftpId) {
  const opt = explorerMode.querySelector(`option[value="${sftpId}"]`);
  if (opt) opt.remove();
  if (explorerMode.value === String(sftpId) || !explorerMode.value) {
    explorerMode.value = "local";
    onExplorerModeChange();
  }
}

// ═══════════════════════════════════════════════
// TERMINAL + PANE MANAGEMENT
// ═══════════════════════════════════════════════

// Create a new PTY-backed pane and return its ptyId
// Best-effort local tracking of the command line the user is typing, for panes
// without OSC 133 shell-integration (SSH to a plain server). Accumulates
// printable keystrokes; applies backspace; and gives up on the current line the
// moment an escape sequence (arrow keys / history / tab-complete) or a control
// key (Ctrl-C/U/W) arrives — those edit the line in ways we can't mirror, so a
// partial guess would be wrong. Only tracks while xterm is on the NORMAL buffer,
// so typing inside a full-screen TUI never leaks in.
function trackTypedInput(ti, data) {
  if (!ti || !ti.term) return;
  if (ti.term.buffer.active.type !== "normal") { ti.typedBuf = ""; return; }
  let buf = ti.typedBuf || "";
  for (let i = 0; i < data.length; i++) {
    const ch = data[i];
    if (ch === "\r" || ch === "\n") continue;         // submit — handled by caller
    if (ch === "\x1b") { buf = ""; break; }           // escape seq (arrows/history) → bail
    if (ch === "\x7f" || ch === "\b") { buf = buf.slice(0, -1); continue; } // backspace
    if (ch.charCodeAt(0) < 0x20) { buf = ""; continue; }  // Ctrl-C/U/W… → reset line
    buf += ch;
  }
  ti.typedBuf = buf;
}

// The command line the user actually submitted, most accurate source first.
//
// `getInputRegion` reads the real prompt region off the screen (OSC 133), so it
// sees a line recalled with ↑ or completed by the shell itself. `typedBuf` only
// sees literal keystrokes and deliberately bails on escape sequences, which is
// exactly what ↑ sends. Anything that reacts to what was RUN — Explorer
// `cd`/`ssh` following, command re-run — has to prefer the screen: relying on
// keystrokes alone silently ignores every recalled command.
function submittedCommandLine(ti) {
  if (!ti || !ti.term) return "";
  try {
    const region = getInputRegion(ti);
    if (region && region.text) return region.text.trim();
    // No 133 integration (a plain remote shell): fall back to what we saw typed.
    if (ti.term.buffer.active.type === "normal") return (ti.typedBuf || "").trim();
  } catch {}
  return "";
}

// At most one swallowed mouse press is outstanding at a time, across every
// pane — a press orphaned in one pane must not survive a press in another, or
// its stale coordinates get replayed into the pane it came from. Pane-scoped
// state cannot express that, so this lives here.
let pendingDragReclaim = null;

// pty_spawn defaults a local shell to home. Keep the same directory in the
// pane model, or transcript polling skips a new default session entirely.
async function initialPaneCwd(shell, cwd) {
  if (cwd || shell === "ssh") return cwd || null;
  return invoke("explorer_home_dir");
}

async function createPane(parentEl, shell, args, cwd, sessionKey = null, autoTeam = null) {
  const effectiveCwd = await initialPaneCwd(shell, cwd);
  let stableSessionKey = sessionKey || crypto.randomUUID();
  const paneEl = document.createElement("div");
  paneEl.className = "pane-leaf";
  const termWrap = document.createElement("div");
  termWrap.style.cssText = "flex:1 1 0;min-width:0;min-height:0;overflow:hidden;";
  const statusBar = document.createElement("div");
  statusBar.className = "pane-statusbar";
  // NOTE: the leaf's flex-column layout now lives in the .pane-leaf rule, not
  // inline — see the comment there.
  paneEl.appendChild(termWrap);
  paneEl.appendChild(statusBar);
  // Top-right usage badge (model | effort | ctx%) — filled by scanCtxUsage when
  // a Claude Code statusline shows up in this pane; hidden while empty (CSS).
  const ctxBadgeEl = document.createElement("div");
  ctxBadgeEl.className = "pane-ctx";
  paneEl.appendChild(ctxBadgeEl);
  // Favorite commands become a draggable edge dock while an AI CLI owns this
  // pane, leaving the terminal's command input unobstructed.
  const commandShortcutsEl = document.createElement("div");
  commandShortcutsEl.className = "pane-command-shortcuts";
  paneEl.appendChild(commandShortcutsEl);
  parentEl.appendChild(paneEl);

  const term = createXterm();
  const fitAddon = new FitAddon.FitAddon();
  term.loadAddon(fitAddon);
  // Scrollback search — driven by the shared search bar (Ctrl+Shift+F).
  const searchAddon = new SearchAddon.SearchAddon();
  term.loadAddon(searchAddon);
  // Ctrl+Click opens URLs in the in-app browser. Login URLs are the one
  // intentional exception: a normal click opens them in Mymux too, because
  // Claude Code/Codex print an OAuth URL as the action the user must take.
  //
  // A terminal has TWO independent link paths and both must land here:
  //   • WebLinksAddon — finds bare URL text with a regex.
  //   • OSC 8 — the program marks a range as a hyperlink itself (the modern way,
  //     and what Claude Code / codex actually emit). This one is routed by the
  //     `linkHandler` terminal option, NOT by the addon. With no linkHandler
  //     xterm falls back to its own default, which is a `confirm()` followed by
  //     `window.open()` — in a Tauri webview that dialog and that popup are both
  //     unavailable, so the click did nothing at all (#42).
  term.loadAddon(new WebLinksAddon.WebLinksAddon(handleTerminalLink));
  term.open(termWrap);

  // Renderer: xterm's DEFAULT DOM renderer lays out each row's glyphs via the
  // browser's own text layout, so on macOS/WebKit any gap between the font's
  // rendered advance width and xterm's integer cell grid drifts every glyph a
  // fraction of a cell to the right. Past ~a line the cursor column desyncs from
  // the shell's ZLE model — typed characters land in the wrong column and zsh's
  // erase-by-`\b \b` paints its space at the visible cursor (Backspace looks
  // like it types a space). Forcing letterSpacing 0 only shrank the drift, it
  // didn't remove it. The Canvas renderer draws EVERY cell at an exact integer
  // pixel position, so column drift is impossible regardless of font metrics —
  // this is the real fix for the three linked symptoms (column drift + Backspace
  // -as-space + off-looking layout). Must load after open() (needs the screen
  // element); fall back to the DOM renderer if the 2D context can't be created.
  // NOTE: needs xterm 5.x — xterm 6.0.0 removed the Canvas renderer (PR #5105),
  // so do NOT bump xterm past 5.5.0 (docs/macos-webkit-gotchas.md §4).
  try {
    term.loadAddon(new CanvasAddon.CanvasAddon());
  } catch (e) {
    console.warn("Canvas renderer unavailable; falling back to DOM renderer", e);
  }

  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  fitAddon.fit();

  // Spawn the PTY at the pane's ACTUAL fitted grid — not a forced 80×24 floor.
  // A narrow split pane is often < 80 cols; forcing the PTY to 80 while xterm
  // displays fewer makes the program (e.g. Claude Code) lay out to 80 cols, so
  // its long lines and header rules overflow the visible grid and get truncated
  // at the right edge instead of wrapping. Fall back to 80×24 only when fit()
  // hasn't measured yet (cols/rows would be 0).
  const cols = term.cols || 80;
  const rows = term.rows || 24;

  const spawned = await invoke("pty_spawn", {
    shell: shell || null,
    args: args || null,
    cwd: effectiveCwd,
    cols,
    rows,
    sessionKey: stableSessionKey,
    label: shell === "ssh" ? "SSH" : (cwd ? baseName(cwd) : (shell || "Terminal")),
    ...(autoTeam && { includeIdentity: true, teamInstance: autoTeam.ptyInstance || null }),
  });
  const id = spawned.id ?? spawned;
  stableSessionKey = spawned.sessionKey || stableSessionKey;
  const liveTeam = autoTeam && (!autoTeam.ptyInstance ||
    (spawned.attached && autoTeam.ptyInstance === spawned.instance));

  // Opened in a specific folder → name the session after that folder (shown on
  // the pane label AND in the right-side session list via sessionLabelFor →
  // t.label). Falls back to the shell name when no folder was given.
  const sessionLabel = shell === "ssh"
    ? "SSH"
    : (cwd ? baseName(cwd) : (shell || "Terminal"));
  // lastInputAt baseline = pane birth, so the long-task check (10+ min since
  // last input) has a sane anchor even in a pane the user never typed in
  // (e.g. a restored session auto-replaying its command).
  terminals.set(id, { id, term, fitAddon, search: searchAddon, paneEl, commandShortcutsEl, type: shell === "ssh" ? "ssh" : "local", shell: shell || null, label: sessionLabel, cwd: effectiveCwd, sessionKey: stableSessionKey, unseen: false, marks: [], inputMark: null, lastInputAt: performance.now() });
  if (liveTeam) {
    const t = terminals.get(id);
    t.autoTeam = { ...autoTeam, ptyInstance: spawned.instance };
    t.customName = `협업 · ${sessionLabel}`;
  }
  renderPaneCommandShortcuts(id);

  // A brand-new pane's final size isn't settled at spawn (flex sizing, font
  // load, a split ratio applied just after). The container-level observer only
  // fires on window/panel resize — never when a fresh pane lays out — so without
  // this the spawn-time fit can be too wide and the program (e.g. Claude Code)
  // renders past the visible edge, lines truncated, until the user toggles
  // sessions (which forces a refit). Observe this pane's host so the PTY grid
  // reconciles the moment its size settles or changes. Debounced to one frame;
  // refitAllPanes() skips panes whose pixel size is unchanged, so it's cheap.
  // GC'd with termWrap when the pane closes (no manual disconnect needed).
  let roPending = false;
  new ResizeObserver(() => {
    if (roPending) return;
    roPending = true;
    requestAnimationFrame(() => {
      roPending = false;
      refitAllPanes();
      positionPaneCommandDock(terminals.get(id));
    });
  }).observe(termWrap);

  // Status bar: label + split/close controls. The cwd chip tracks the pane's
  // current directory (setPaneCwd updates it on cd). Blank it when it equals the
  // label so a folder-named session doesn't show the same name twice (e.g.
  // "Mymux   Mymux") — `.pane-cwd:empty` hides it. It reappears once you cd into
  // a folder whose name differs from the label.
  const cwdLabel = cwd ? baseName(cwd) : "~";
  const cwdText = cwdLabel === sessionLabel ? "" : cwdLabel;
  statusBar.innerHTML = `
    <span class="pane-grip" title="Drag to move pane · drop on another tab header to move it there">&#10287;</span>
    <span class="pane-label">${esc(sessionLabel)}</span>
    ${shell !== "ssh" ? `<span class="pane-cwd">${esc(cwdText)}</span>` : ""}
    <span class="pane-actions">
      <button class="pane-btn pane-mic" title="음성 입력 (누르면 녹음, 말을 멈추거나 다시 누르면 인식)" aria-label="음성 입력"><span class="pane-mic-icon">${ICON.mic}</span><canvas class="pane-mic-wave" width="56" height="16"></canvas></button>
      <button class="pane-btn split-h" title="Split horizontally (Ctrl+Shift+D)">&#8596;</button>
      <button class="pane-btn split-v" title="Split vertically (Ctrl+Shift+E)">&#8597;</button>
      <button class="pane-btn flip" title="분할 방향 전환 상하 ↔ 좌우 (Ctrl+Shift+O)">&#8635;</button>
      <button class="pane-btn close" title="Close pane (Ctrl+Shift+W)">&times;</button>
    </span>
  `;
  const paneCwd = statusBar.querySelector(".pane-cwd");
  if (paneCwd) paneCwd.title = cwd || "";
  statusBar.querySelector(".split-h").addEventListener("click", (e) => { e.stopPropagation(); setFocusedPane(id); splitPane("horizontal"); });
  statusBar.querySelector(".split-v").addEventListener("click", (e) => { e.stopPropagation(); setFocusedPane(id); splitPane("vertical"); });
  statusBar.querySelector(".flip").addEventListener("click", (e) => { e.stopPropagation(); setFocusedPane(id); flipSplitDirection(); });
  statusBar.querySelector(".close").addEventListener("click", (e) => { e.stopPropagation(); closePane(id); });
  statusBar.querySelector(".pane-mic").addEventListener("click", (e) => { e.stopPropagation(); onPaneMicClick(id); });

  // Mouse-drag the status bar onto another pane's edge (top/bottom/left/right)
  // to re-tile. Mouse-based (not HTML5 DnD) so it reliably works over the xterm
  // canvas.
  paneEl.dataset.ptyId = id;
  statusBar.addEventListener("mousedown", (e) => {
    if (e.button !== 0 || e.target.closest(".pane-btn")) return;
    startPaneDrag(id, e);
  });

  // Mouse-wheel must always scroll the scrollback while on the NORMAL buffer.
  // Some CLIs (Claude Code among them) enable mouse tracking without switching
  // to the alt screen; xterm then forwards every wheel event to the program as
  // escape sequences instead of scrolling the viewport — and through ConPTY
  // those reports don't round-trip usefully, so the wheel goes dead (only the
  // scrollbar drag still works) and the program's wheel-triggered redraws can
  // leave half-painted / blank regions. Reclaim the wheel here: on the normal
  // buffer we scroll the viewport ourselves and swallow the event. Alt-screen
  // TUIs (vim/htop/less) keep receiving wheel reports as before, and
  // Ctrl+wheel is left alone for future zoom gestures.
  //
  // One alt-screen exception, Windows only (#40): Claude Code's fullscreen
  // renderer (`tui: fullscreen`, the default for newer installs) never reacts
  // to wheel reports on native Windows — in any terminal, Windows Terminal
  // included (anthropics/claude-code#85712) — while the very same SGR bytes
  // scroll it fine on macOS. Codex/OpenCode do get the wheel through ConPTY,
  // so only a Claude-owned pane is touched: there the wheel becomes PgUp/PgDn,
  // which Claude's fullscreen view scrolls by half a screen. One key per
  // notch's worth of delta, so a touchpad's many tiny deltas don't flood it.
  //
  // Who owns the alt screen is asked of the process tree under the pane's
  // shell (pty_ai_process) each time the screen is entered. The screen-based
  // t.ctxSource is only reset by an OSC 133 prompt mark, which CMD and ssh never
  // send — after Claude quits there, Codex started in the same pane would still
  // look like Claude and lose its wheel. "ssh" means the program runs on another
  // machine, where Claude's wheel works and must be left alone. Until the answer
  // arrives, or when the tree names nothing we know, the screen guess decides.
  let claudePageAcc = 0;
  const WHEEL_NOTCH_PX = 100; // one wheel notch in Chromium/WebView2 pixel mode
  let altOwner = null;
  let altOwnerQuery = 0;
  if (IS_WINDOWS) {
    try {
      term.buffer.onBufferChange(() => {
        altOwner = null;
        const query = ++altOwnerQuery;
        if (term.buffer.active.type === "normal") return;
        invoke("pty_ai_process", { id })
          .then((who) => { if (query === altOwnerQuery) altOwner = who || null; })
          .catch(() => {});
      });
    } catch {}
  }
  const claudeFullscreenOnWindows = () => {
    if (!IS_WINDOWS || term.buffer.active.type === "normal") return false;
    if ((term.modes.mouseTrackingMode || "none") === "none") return false;
    if (altOwner) return altOwner === "claude";
    const t = terminals.get(id);
    return !!t && t.ctxSource === "claude" && !t.codexDetected;
  };
  if (term.attachCustomWheelEventHandler) {
    term.attachCustomWheelEventHandler((e) => {
      try {
        if (e.ctrlKey) return true;
        if (claudeFullscreenOnWindows()) {
          const rowPx = (term.options.fontSize || 14) * 1.2;
          const px = e.deltaMode === 1 ? e.deltaY * rowPx
            : e.deltaMode === 2 ? e.deltaY * term.rows * rowPx
            : e.deltaY;
          if (!px) return false;
          if (Math.sign(px) !== Math.sign(claudePageAcc)) claudePageAcc = 0;
          claudePageAcc += px;
          const pages = Math.trunc(claudePageAcc / WHEEL_NOTCH_PX);
          if (pages) {
            claudePageAcc -= pages * WHEEL_NOTCH_PX;
            const key = pages < 0 ? "\x1b[5~" : "\x1b[6~"; // PgUp : PgDn
            invoke("pty_write", { id, data: key.repeat(Math.min(3, Math.abs(pages))) });
          }
          return false;
        }
        if (term.buffer.active.type !== "normal") return true;
        if ((term.modes.mouseTrackingMode || "none") === "none") return true; // no conflict — default handling already scrolls
        // deltaMode 1 = lines, 0 = pixels (~one row per ≈ fontSize*1.2 px).
        const rowPx = (term.options.fontSize || 14) * 1.2;
        const lines = e.deltaMode === 1
          ? Math.trunc(e.deltaY)
          : Math.sign(e.deltaY) * Math.max(1, Math.round(Math.abs(e.deltaY) / rowPx / 3));
        if (lines) term.scrollLines(lines);
        return false;
      } catch { return true; }
    });
  }

  // Ctrl +/- to change terminal font size, Ctrl+0 to reset (intercept before
  // xterm/PTY so the keys don't reach the shell or zoom the WebView).
  term.attachCustomKeyEventHandler((e) => {
    if (e.ctrlKey && e.shiftKey && !e.altKey && !e.metaKey &&
        !e.isComposing && (e.key === "PageUp" || e.key === "PageDown")) {
      e.preventDefault();
      if (e.type === "keydown") focusAdjacentSession(id, e.key === "PageDown" ? 1 : -1);
      return false;
    }
    // Real keystrokes re-arm the once-per-cycle task-done notification and
    // reset the silence window so keystroke echo never counts as "work
    // output" (see the term.onData note — onData can't tell typing from
    // xterm-generated replies). Bare modifiers are skipped: Alt fires when
    // alt-tabbing away, Ctrl on Ctrl+wheel zoom — neither is interaction.
    if (e.type === "keydown" && !NOTIFY_REARM_SKIP_KEYS.has(e.key)) armNotifyCycle(id);
    if (e.type === "keydown" && (e.ctrlKey || e.metaKey) && !e.altKey) {
      // Paste with Ctrl/Cmd+V (also Ctrl+Shift+V). Match e.code too — with the
      // Korean IME active e.key arrives as "ㅍ"/"ㅊ" or "Process", never the
      // Latin letter, and the shortcut would fall through to the shell.
      if (e.code === "KeyV" || e.key === "v" || e.key === "V") { e.preventDefault(); pasteIntoPane(id); return false; }
      // Copy the selection with Ctrl/Cmd+C (Shift optional). When nothing is
      // selected, fall through so Ctrl+C still sends SIGINT to the shell.
      if (e.code === "KeyC" || e.key === "c" || e.key === "C") {
        const sel = term.getSelection();
        // Clear the selection after copying — if it stuck around, the next
        // Ctrl+C would copy again instead of interrupting the process.
        if (sel) { e.preventDefault(); clipboardWrite(sel); term.clearSelection(); return false; }
      }
      if (e.key === "=" || e.key === "+") { e.preventDefault(); adjustTerminalFontSize(1); return false; }
      if (e.key === "-" || e.key === "_") { e.preventDefault(); adjustTerminalFontSize(-1); return false; }
      if (e.key === "0") { e.preventDefault(); setTerminalFontSize(14); return false; }
      if (e.key === "Tab") { e.preventDefault(); focusNextPane(e.shiftKey ? -1 : 1); return false; }
      // Ctrl+Shift+P — command palette.
      if (e.shiftKey && (e.key === "P" || e.code === "KeyP")) { e.preventDefault(); openCommandPalette(); return false; }
      // Ctrl+Shift+Backspace clears the whole draft in Claude Code and Codex.
      // Claude supports Ctrl+U as a prompt-clear action. Codex currently treats
      // Ctrl+U as kill-to-line-start, so move to the end and repeat it enough to
      // consume a large multi-line paste without submitting or resetting chat.
      if (e.shiftKey && (e.key === "Backspace" || e.code === "Backspace")) {
        if (clearAiComposer(id)) { e.preventDefault(); return false; }
      }
      // Ctrl+Shift+↑/↓ — jump between shell prompts (OSC 133 marks).
      if (e.shiftKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) { e.preventDefault(); jumpPrompt(e.key === "ArrowUp" ? -1 : 1); return false; }
      // Ctrl+A — select the whole current command-input line (Windows-style).
      // At an integrated prompt we always intercept (so it never falls through
      // to readline's beginning-of-line); use Home to jump to the line start.
      // In a full-screen TUI (alt screen) it passes through to the app.
      if (!e.shiftKey && (e.key === "a" || e.key === "A" || e.code === "KeyA")) {
        if (atIntegratedPrompt(terminals.get(id))) {
          e.preventDefault();
          const did = selectCurrentInput(id);
          if (did) hintCtrlAOnce();
          return false;
        }
      }
      // Ctrl+X — cut the selection, or the current input line, and clear it.
      if (!e.shiftKey && (e.key === "x" || e.key === "X" || e.code === "KeyX")) {
        const ti = terminals.get(id);
        if ((ti && ti.term.getSelection()) || atIntegratedPrompt(ti)) {
          if (cutCurrentInput(id)) { e.preventDefault(); return false; }
        }
      }
    }
    // Shift+Insert → paste
    if (e.type === "keydown" && e.shiftKey && e.key === "Insert") { e.preventDefault(); pasteIntoPane(id); return false; }
    return true;
  });

  // A full-screen program leaving the alternate screen has ended, so the modes it
  // turned on end with it. This is the backstop for shells with no OSC 133 marks
  // (a plain remote server over ssh), where markPaneReturnedToShell never runs.
  // Only alt → normal is acted on; entering the alternate screen changes nothing.
  try {
    term.buffer.onBufferChange(() => {
      if (term.buffer.active.type === "normal") clearStaleFocusReporting(term);
    });
  } catch {}

  term.onData((data) => {
    // NOTE: do NOT re-arm the task-done notification here. onData is not only
    // user typing — xterm also routes terminal-GENERATED data through it:
    // focus reports CSI I/O (when the running app enables mode 1004, as Claude
    // Code does), color/DA/DSR query replies, mouse reports, and alt-screen
    // wheel→arrow conversion. Window-focus churn and idle redraws kept
    // re-opening the once-per-cycle gate, so a completely idle pane re-flashed
    // forever. Real interaction re-arms via armNotifyCycle instead: keydown
    // (custom key handler), paste, UI-launched commands — plus mouse CLICKS
    // inside a mouse-tracking TUI (picking a Claude Code menu option is input
    // too). SGR press reports only; hover/move/wheel reports must not re-arm.
    const ti = terminals.get(id);
    if (IS_MAC) macImeWatch(ti, data);
    if (shouldDropTerminalFocusReport(ti, data)) return;
    if (!IS_MAC && imeDuplicateCommit(ti, data)) return;
    if (ti) {
      // The echo is on its way: poll this pane fast again, starting now.
      ti.lastPtyActivityAt = performance.now();
      ti.nextReadAt = 0;
      kickPtyPump();
    }
    if (/\x1b\[<[0-2];\d+;\d+M/.test(data)) armNotifyCycle(id);
    // Remember the command being submitted so a restored session can offer to
    // re-run it (e.g. relaunch `claude`/`codex`). Two capture paths:
    //   • Local shells with Mymux OSC 133 integration → getInputRegion (exact).
    //   • SSH / shells without 133 (a plain remote server) → a locally-tracked
    //     keystroke line buffer, so re-run works even without tmux on the remote.
    // Both are gated to the NORMAL buffer, so keystrokes typed INTO a full-screen
    // app (vim/htop/claude, alt-screen) never masquerade as a shell command.
    //
    // The keystroke buffer is kept even when command replay is switched off:
    // the Explorer's `ssh`/`cd` following reads the same line and has nothing
    // to do with the re-run feature.
    let submittedLine = "";
    if (ti) {
      try {
        trackTypedInput(ti, data);
        if (data.includes("\r") || data.includes("\n")) {
          submittedLine = submittedCommandLine(ti);
          if (submittedLine && commandReplayEnabled()) {
            ti.lastCmd = submittedLine;
            if (ti.session) ti.session.lastCmd = submittedLine;
          }
          ti.typedBuf = "";
        }
      } catch {}
    }
    const result = handleTerminalInput(data, id, submittedLine);
    if (result === "consumed") return;
    // Per-tab broadcast (Ctrl+Shift+B): typing in any pane of a broadcasting
    // tab goes to every pane of that tab — tmux synchronize-panes.
    const tab = findTabForPane(id);
    if (tab && tab.broadcast && tab.panes.length > 1 && !ti?.pastingDroppedSelection) {
      for (const pid of tab.panes) invoke("pty_write", { id: pid, data });
    } else {
      invoke("pty_write", { id, data });
    }
  });

  // Notify at most ONCE per input cycle. A stopped/idle program that keeps
  // ringing the bell or re-emitting an OSC desktop-notification (some TUIs,
  // pollers, and shells do this while sitting idle) would otherwise re-flash the
  // pane/fox forever. Shared with the silence watcher + OSC 133;D via the same
  // notifiedQuiet flag, which term.onData clears the moment the user types — so
  // the next real interaction re-arms a single fresh notification.
  const notifyOnce = () => {
    const t = terminals.get(id);
    if (!t || t.notifiedQuiet) return;
    t.notifiedQuiet = true;
    flashPaneNotify(id);
  };

  // Terminal bell → flash this pane/session (task done / needs input).
  if (term.onBell) term.onBell(notifyOnce);
  // Many CLIs (incl. claude/codex notification modes) signal completion with an
  // OSC desktop-notification instead of a plain bell — xterm consumes the
  // trailing BEL of an OSC so onBell alone misses those. Catch the common ones.
  if (term.parser && term.parser.registerOscHandler) {
    // OSC 9 ; <message>  (iTerm-style). Skip ConEmu progress form "9;<digit>;…".
    term.parser.registerOscHandler(9, (data) => { if (!/^[0-9];/.test(data)) notifyOnce(); return false; });
    // OSC 777 ; notify ; <title> ; <body>  (notify-send style).
    term.parser.registerOscHandler(777, (data) => { if (/^notify/.test(data)) notifyOnce(); return false; });
    // OSC 52 ; <target> ; <base64>  — clipboard write from the running app
    // (tmux/vim/Claude Code "copied" actions). xterm drops it by default, so the
    // TUI reports "copied" while the Windows clipboard never changes.
    term.parser.registerOscHandler(52, (data) => {
      const semi = data.indexOf(";");
      if (semi < 0) return true;
      const b64 = data.slice(semi + 1);
      if (b64 === "?") return true; // clipboard read query — never answer
      try {
        const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        const text = new TextDecoder().decode(bytes); // base64 wraps UTF-8 bytes
        if (text) clipboardWrite(text);
      } catch {}
      return true;
    });
    // OSC 133 shell-integration marks (emitted by our bash rcfile / PS prompt):
    //   A = prompt start, B = command-input start, D;<code> = command finished.
    // A registerMarker() tracks each prompt row as the buffer scrolls/trims, so
    // we can jump between prompts and copy command output blocks; B records where
    // the typed command begins so we can copy/cut the current input line.
    term.parser.registerOscHandler(133, (data) => {
      const t = terminals.get(id);
      if (!t) return true;
      const k = data[0];
      if (k === "A") {
        try {
          const m = term.registerMarker(0);
          if (m) { t.marks.push({ marker: m, exit: null }); if (t.marks.length > 400) t.marks.shift(); }
        } catch {}
        // First prompt after restore is ready → replay the remembered command.
        if (t.pendingReplay) firePendingReplay(id);
      } else if (k === "B") {
        try {
          const m = term.registerMarker(0);
          if (m) t.inputMark = { marker: m, col: term.buffer.active.cursorX };
        } catch {}
      } else if (k === "D") {
        const ec = parseInt((data.split(";")[1] || ""), 10);
        const last = t.marks[t.marks.length - 1];
        if (last && Number.isFinite(ec)) last.exit = ec;
        // Command finished: if it ran ≥5s since the last keystroke, treat it as
        // a task completing and flash the pane. Short interactive commands
        // (ls, cd…) finish well inside the window and stay quiet.
        // Guard with notifiedQuiet (shared with the silence watcher) so an idle
        // session whose prompt periodically re-emits 133;D — its lastInputAt is
        // long stale, so the ≥5s test always passes — flashes only ONCE and then
        // stays put until the user actually types again (term.onData clears it).
        if (!t.notifiedQuiet && performance.now() - (t.lastInputAt || 0) >= NOTIFY_MIN_WORK_MS) {
          t.notifiedQuiet = true;
          flashPaneNotify(id);
        }
        t.outStart = null; // the shell prompt is back — don't double-fire the silence watcher
        markPaneReturnedToShell(id, t);
      }
      return true;
    });
  }

  // Focus tracking. xterm self-focuses its textarea on mousedown inside the
  // canvas and can swallow the event when the running TUI enables mouse
  // reporting (claude/vim/htop) — but the app only updated focusedPaneId on
  // 'click', so state kept pointing at the old pane and its focus keeper stole
  // focus back within a second ("click twice to enter a pane"). Track the
  // switch on mousedown in the capture phase (runs before xterm can swallow
  // it), plus a DOM focus listener on the helper textarea (the element that
  // actually receives focus; xterm has no term.onFocus event) so state
  // syncs whenever xterm focuses itself.
  if (term.textarea) {
    term.textarea.addEventListener("focus", () => { if (focusedPaneId !== id) setFocusedPane(id); });
    // Tell imeDuplicateCommit which of xterm's two paths is sending: the `input`
    // handler sends synchronously, the keydown-229 fallback from a timer. Mark the
    // handler call itself. A flag raised by an event listener does not survive
    // until xterm's own listener runs: for a natively dispatched event the browser
    // runs microtasks between listeners, so a microtask-cleared flag was already
    // gone and every send looked like the timer path. Only script-dispatched test
    // events kept it alive, which is why the checks passed and real typing did not.
    const xtermCore = term._core;
    if (xtermCore && typeof xtermCore._inputEvent === "function") {
      const xtermInputEvent = xtermCore._inputEvent;
      xtermCore._inputEvent = function (e) {
        const ti = terminals.get(id);
        if (ti) ti.imeInputDispatch = true;
        try { return xtermInputEvent.call(this, e); }
        finally { if (ti) ti.imeInputDispatch = false; }
      };
    }
    // IME (Hangul) composition guard. When returning to the window, the focus
    // keeper blurs+refocuses this textarea; doing that mid-composition makes the
    // IME commit the syllable twice ("글자가 2개씩") and detaches its candidate
    // window. Track composition so restore() leaves an actively-composing textarea
    // alone, and cancel the pending post-return refocus retries the moment the
    // user starts composing (composition proves input focus is alive).
    const noteImeActivity = () => {
      const ti = terminals.get(id);
      if (ti) ti.imeRestoreBlockedUntil = performance.now() + 350;
      cancelFocusReturnRetries();
    };
    const isImeInputSignal = (e) => e.isComposing ||
      e.inputType === "insertCompositionText" || e.inputType === "insertFromComposition" ||
      (typeof e.data === "string" && /[^\x00-\x7F]/.test(e.data));
    term.textarea.addEventListener("compositionstart", () => {
      const ti = terminals.get(id); if (ti) ti.imeComposing = true;
      noteImeActivity();
    }, true);
    term.textarea.addEventListener("compositionupdate", noteImeActivity, true);
    term.textarea.addEventListener("beforeinput", (e) => {
      if (isImeInputSignal(e)) noteImeActivity();
    }, true);
    term.textarea.addEventListener("input", (e) => {
      if (isImeInputSignal(e)) noteImeActivity();
    }, true);
    term.textarea.addEventListener("compositionend", () => {
      const ti = terminals.get(id); if (ti) ti.imeComposing = false;
      noteImeActivity();
    }, true);

    // Event trace + keystroke counter for the duplicate-commit guard
    // (imeDuplicateCommit). Every real key press fires a keydown, so the counter
    // is what tells a repeated character from one emitted twice.
    if (!IS_MAC) {
      const ta = term.textarea;
      for (const type of ["keydown", "keyup", "compositionstart", "compositionupdate", "compositionend", "beforeinput", "input", "focus", "blur"]) {
        ta.addEventListener(type, (e) => {
          const ti = terminals.get(id);
          if (!ti) return;
          if (type === "keydown") {
            ti.imeKeySeq = (ti.imeKeySeq || 0) + 1;
            const now = performance.now();
            ti.imePendingDiffs = (ti.imePendingDiffs || []).filter(p => now - p.t < IME_DUP_WINDOW_MS);
            if (e.keyCode === 229 && !ti.imeComposing) {
              ti.imePendingDiffs.push({ text: "", t: now });
            } else {
              ti.imePendingDiffs = [];
            }
          }
          if (type === "compositionstart" || type === "blur") ti.imePendingDiffs = [];
          imeTrace(ti, type, e.inputType ? [e.inputType, e.data] : (e.data ?? (e.keyCode !== undefined ? e.keyCode : undefined)));
        }, true);
      }
    }


    // ── macOS WKWebView Korean/CJK IME fix ────────────────────────────────────
    // macOS-only. On WebKit (WKWebView) the very FIRST character of a typing run
    // arrives as a committed `input` event of type `insertText` (isComposing
    // false) BEFORE WKWebView starts a composition; every later character then
    // comes through normal composition events that xterm handles correctly. Left
    // alone, xterm forwards that first jamo raw, so the opening syllable splits
    // into consonant+vowel ("ㅈ ㅏ 도행전"). WKWebView-only — Chrome/WebView2 are
    // unaffected (xtermjs/xterm.js#5887, #5894). See docs/macos-webkit-gotchas.md.
    //
    // Fix: intercept that first `insertText` at `beforeinput`, DON'T send the jamo
    // standalone — seed the textarea with it so the composition that follows
    // builds the whole syllable and xterm's native handler emits it composed. Any
    // stray `insertReplacementText` (before composition engages) is rerouted
    // through xterm's OWN data pipeline (coreService.triggerDataEvent → onData) —
    // never straight to the PTY — so command-history tracking and the shortcut
    // autocomplete stay in sync (writing to the PTY directly desynced both: it
    // broke Backspace and auto-inserted shortcuts).
    if (IS_MAC) {
      const ta = term.textarea;
      const ti = terminals.get(id);
      // A plain Hangul key event can bypass WebKit's input method. Catch both
      // paths before xterm consumes the event, since it may use either one.
      const detectRawHangulKey = (e) => {
        if (e.target !== ta || e.isComposing || e.keyCode === 229 ||
            e.metaKey || e.ctrlKey || e.altKey) return;
        const key = e.key?.length === 1 ? e.key : String.fromCharCode(e.charCode);
        if (MAC_JAMO_RE.test(key)) scheduleMacImeRecovery(ti);
      };
      paneEl.addEventListener("keydown", detectRawHangulKey, true);
      paneEl.addEventListener("keypress", detectRawHangulKey, true);
      let liveLen = 0; // chars of the in-progress syllable already sent to the PTY
      const feed = (data) => {
        if (!data) return;
        try { if (typeof term.input === "function") { term.input(data, true); return; } } catch {}
        try { term._core.coreService.triggerDataEvent(data, true); return; } catch {}
        invoke("pty_write", { id, data });
      };
      const commit = () => { liveLen = 0; ti.macImeSeedPending = false; };
      ta.addEventListener("compositionstart", () => { ti.macImeSeedPending = false; });
      // xterm registers its keydown listener first. For keyCode 229 outside a
      // composition it queues a timer that reads the change in textarea.value.
      ta.addEventListener("keydown", (e) => {
        if (e.keyCode === 229 && !ti.imeComposing) {
          clearTimeout(ti.macImeDiffTimer);
          ti.macImeDiffTimer = setTimeout(() => { ti.macImeDiffTimer = null; }, 0);
        } else if (!e.isComposing && /^[ -~]$/.test(e.key) &&
                   !e.ctrlKey && !e.altKey && !e.metaKey) {
          ti.macImeSeedPending = false;
        }
      }, true);
      ta.addEventListener("beforeinput", (e) => {
        const it = e.inputType;
        const d = e.data || "";
        const isReplace = it === "insertReplacementText";
        const isImeInsert = it === "insertText" && !!d && /[^\x00-\x7F]/.test(d) && !e.isComposing;
        if (!isReplace && !isImeInsert) { commit(); return; } // ASCII/special → xterm handles it
        e.preventDefault();
        e.stopImmediatePropagation();
        if (isImeInsert) {
          // Seed the first jamo into the textarea; the following composition
          // absorbs it and xterm emits the finished syllable.
          imeTrace(terminals.get(id), "fix:seed", imeRedact(d));
          try { ta.value = d; if (ta.setSelectionRange) ta.setSelectionRange(d.length, d.length); } catch {}
          ti.macImeSeedPending = true;
          liveLen = 0;
          return;
        }
        // insertReplacementText (rare once composition engages): erase our partial
        // and send the refined syllable through xterm's pipeline.
        imeTrace(terminals.get(id), "fix:replace", [liveLen, imeRedact(d)]);
        ti.macImeSeedPending = false;
        feed("\x7f".repeat(liveLen) + d);
        liveLen = [...d].length;
        try { ta.value = ""; } catch {}
      }, true);
      ta.addEventListener("compositionend", commit);
      ta.addEventListener("blur", commit);
    }
  }
  installCompositionAnchor(term);
  paneEl.addEventListener("mousedown", () => { if (focusedPaneId !== id) setFocusedPane(id); }, true);
  paneEl.addEventListener("click", () => { setFocusedPane(id); showExplorerForSession(id); });
  termWrap.addEventListener("click", () => { setFocusedPane(id); term.focus(); });
  // A plain mouse drag should select text. Whenever the webview delivers HTML5
  // drag events (it does not while tauri.conf's `dragDropEnabled` is on, but
  // that flag exists for the explorer's OS file drop and has been flipped both
  // ways), a native drag starting over terminal text would hijack it and stop
  // xterm's selection — suppress it inside the pane regardless.
  termWrap.addEventListener("dragstart", (e) => e.preventDefault());
  // ...and a drag must still select once the program turns mouse tracking ON.
  // xterm hands every button event to the program in that state and only lets
  // Shift force a selection through, so dragging over a Claude Code answer
  // selects nothing (and with no selection the auto-copy below never runs) while
  // the program receives a stray click: press at the drag's start column,
  // release at its end. Reclaim the drag — but only in the CLICK-tracking modes
  // (?9 x10 / ?1000 vt200), where the program asked for press+release and never
  // for motion, so a drag carries nothing it could act on anyway. ?1002/?1003
  // programs (vim's mouse visual-select, htop) DID ask for motion; leave them
  // alone, the same way the wheel handler above leaves alt-screen TUIs alone.
  // Which mode is in play decides this, not which buffer is on screen: Claude
  // Code turns on ?1000h in both.
  // One trade-off is deliberate: the program hears the press when the button
  // comes UP, as a press/release pair, instead of when it goes down. Click-only
  // tracking has no motion to miss in between, so what changes is timing, not
  // content — a program that paints a held-down state, or measures how long the
  // button was held (hold-to-repeat, long-press), sees a 0ms click instead. In
  // ?9 (x10) the delay is the whole hold, since that mode never reports a
  // release at all and the press is all the program will ever get.
  const CLICK_ONLY_TRACKING = new Set(["x10", "vt200"]);
  const DRAG_SELECT_SLOP_PX = 4; // Windows SM_CXDRAG — below this it's a click
  // The modifier that makes xterm force a selection is platform-specific:
  // Shift everywhere, Option on macOS (paired with macOptionClickForcesSelection,
  // which createXterm turns on). Replaying the wrong one on a Mac would hand the
  // press straight back to the program and fix nothing.
  const FORCE_SELECT_MODIFIER = IS_MAC ? { altKey: true } : { shiftKey: true };
  // Right-click belongs to the terminal, not to the program (#47). Claude Code
  // reads the OS clipboard itself the moment it receives a right-button report
  // and types it into its prompt, so with the contextmenu handler below also
  // pasting, one right-click pasted twice. Keeping the report from leaving is
  // what makes Mymux the single paste path — and it restores copy-on-right-click
  // too, because xterm clears the selection when it hands a press to a program,
  // which left the contextmenu handler with nothing to copy and pasting instead.
  //
  // Same rule as the drag reclaim below: only in the CLICK-tracking modes. A
  // ?1002/?1003 program (vim, htop) asked for every button and may have its own
  // right-click gesture, so it keeps receiving them. A modifier-held right-click
  // is left alone as well — measured: Ctrl+right-click still reaches the program
  // as ESC[<18;… before and after. Shift is the exception, and not one this code
  // creates: xterm spends Shift on shouldForceSelection() and never reports that
  // press to the program, with or without this branch.
  termWrap.addEventListener("mousedown", (e) => {
    if (e.__mymuxReplay) return; // our own replay, on its way to xterm
    if (e.button === 2 && !(e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) &&
        CLICK_ONLY_TRACKING.has(term.modes.mouseTrackingMode || "none")) {
      // Swallow the press only. `contextmenu` still fires (it is a separate
      // event, not this one's default action) and does the copy/paste.
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (e.button !== 0 || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;
    if (!CLICK_ONLY_TRACKING.has(term.modes.mouseTrackingMode || "none")) return;
    if (pendingDragReclaim) pendingDragReclaim(); // a press some pane never saw end
    // Swallow the press: a click and a drag are indistinguishable until the
    // mouse moves (or doesn't), and replaying it later is what keeps both
    // meanings intact.
    e.preventDefault();
    e.stopPropagation();
    const target = e.target, startX = e.clientX, startY = e.clientY, detail = e.detail;
    const replay = (type, x, y, extra) => {
      const ev = new MouseEvent(type, Object.assign({
        bubbles: true, cancelable: true, view: window, detail,
        clientX: x, clientY: y, button: 0, buttons: type === "mouseup" ? 0 : 1,
      }, extra || {}));
      ev.__mymuxReplay = true;
      target.dispatchEvent(ev);
    };
    const stop = () => {
      if (pendingDragReclaim === stop) pendingDragReclaim = null;
      document.removeEventListener("mousemove", onMove, true);
      document.removeEventListener("mouseup", onUp, true);
      document.removeEventListener("pointercancel", stop, true);
      window.removeEventListener("blur", onBlur);
    };
    // Hand the program the press/release pair it would have gotten (picking a
    // Claude Code menu option has to keep working).
    const clickThrough = (x, y) => {
      stop();
      if (!termWrap.isConnected) return;
      replay("mousedown", startX, startY);
      replay("mouseup", x, y);
    };
    const onMove = (me) => {
      // A press can end without a mouseup ever arriving — released outside the
      // window, or the pane closed under it. Leaving the pair attached would
      // let a LATER drag replay this dead press's coordinates into a disposed
      // terminal, silently overwriting the clipboard through the auto-copy
      // below, so every exit checks that the press and the pane are both alive.
      if (!(me.buttons & 1) || !termWrap.isConnected) { stop(); return; }
      if (Math.abs(me.clientX - startX) < DRAG_SELECT_SLOP_PX &&
          Math.abs(me.clientY - startY) < DRAG_SELECT_SLOP_PX) return;
      stop();
      // The forcing modifier routes the press into xterm's own selection, which
      // then owns the rest of the drag through the document listeners it
      // installs itself.
      replay("mousedown", startX, startY, FORCE_SELECT_MODIFIER);
      replay("mousemove", me.clientX, me.clientY);
    };
    const onUp = (ue) => clickThrough(ue.clientX, ue.clientY); // never moved: a click
    // Losing focus mid-press must still deliver the click. Dropping it would
    // make clicks vanish at random on machines where something steals focus on
    // a timer — WIZVERA Veraport does exactly that here, every few seconds
    // (see the focus-keeper notes) — and before this handler existed the
    // program got that press regardless of focus.
    const onBlur = () => clickThrough(startX, startY);
    pendingDragReclaim = stop;
    document.addEventListener("mousemove", onMove, true);
    document.addEventListener("mouseup", onUp, true);
    document.addEventListener("pointercancel", stop, true); // the gesture is void: no click
    window.addEventListener("blur", onBlur);
  }, true);
  // Finishing a drag-select copies automatically (PuTTY-style) — no Ctrl+C
  // needed. onSelectionChange fires on every drag step, so let it settle before
  // touching the clipboard; an empty selection (a clear) is skipped.
  let selCopyTimer = null;
  const selectionHandle = createSelectionDragHandle(id, paneEl, term);
  term.onSelectionChange(() => {
    selectionHandle.hidden = !term.hasSelection();
    clearTimeout(selCopyTimer);
    selCopyTimer = setTimeout(() => {
      const sel = term.getSelection();
      if (sel) { clipboardWrite(sel); appendPaneMemo(id, sel); }
    }, 120);
  });
  // Right-click: copy the selection if any, otherwise paste the clipboard (PuTTY-style).
  termWrap.addEventListener("contextmenu", async (e) => {
    e.preventDefault();
    const sel = term.getSelection();
    if (sel) { await clipboardWrite(sel); term.clearSelection(); }
    else { await pasteIntoPane(id); }
  });

  // NOTE: we used to inject a fake cursor-position report (ESC[1;1R) here. That
  // was unsolicited — no shell asked for it — so on a timing race the bytes
  // landed in readline's input buffer and misaligned the prompt/cursor (cursor
  // appeared inside the "$"). xterm.js answers real DSR (ESC[6n) queries on its
  // own, so the injection is both unnecessary and harmful; removed.

  // Keep this pane focused. The WebView can silently drop the helper-textarea
  // focus when the app sits idle (cursor goes hollow, typing stops until you
  // click again). If focus leaves the textarea and lands on *nothing*
  // (body/null) — i.e. it was dropped, not moved to another pane/input — restore
  // it to the active pane. Clicking another pane/input/overlay sets a real
  // activeElement, which is respected (no steal).
  const helperTa = term.element && term.element.querySelector(".xterm-helper-textarea");
  if (helperTa) {
    helperTa.addEventListener("blur", () => {
      const composingAtBlur = !!terminals.get(id)?.imeComposing;
      setTimeout(() => {
        if (composingAtBlur || !document.hasFocus()) return;
        if (focusedPaneId !== id) return;              // only the active pane
        if (browserTabActive || viewerActive) return;  // not in terminal mode
        const ti = terminals.get(id);
        if (ti && (ti.imeComposing || performance.now() < (ti.imeRestoreBlockedUntil || 0))) return;
        const el = term.element;
        if (!el || el.classList.contains("focus")) return; // xterm already focused
        // Leave it only if focus genuinely moved to another input/pane (rename
        // box, find bar, other terminal); otherwise it was dropped → restore.
        const ae = document.activeElement;
        if (ae && ae !== document.body && !el.contains(ae) &&
            (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA" || ae.isContentEditable)) return;
        try { term.focus(); } catch {}
      }, 0);
    });
  }

  setFocusedPane(id);
  return id;
}

function createSelectionDragHandle(id, paneEl, term) {
  const handle = makeIconButton("pane-selection-handle", ICON.drag, "다른 세션으로 드래그하여 선택한 텍스트 붙여넣기");
  handle.tabIndex = -1;
  handle.hidden = true;
  paneEl.appendChild(handle);
  // WebView native drag/drop belongs to files. Capture only this handle's
  // pointer, leaving xterm selection and the pane rearrangement grip alone.
  handle.addEventListener("click", (event) => event.stopPropagation());
  handle.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    const text = term.getSelection();
    if (!text) return;
    event.preventDefault();
    const pointerId = event.pointerId;
    handle.setPointerCapture(pointerId);
    const controller = new AbortController();
    const options = { capture: true, signal: controller.signal };
    let highlighted = null;
    const targetAt = (e) => {
      const el = document.elementFromPoint(e.clientX, e.clientY)
        ?.closest(".pane-leaf[data-pty-id], .session-item[data-pty-id]");
      if (!el || !paneEl.isConnected) return null;
      const targetId = Number(el.dataset.ptyId);
      return targetId !== id && terminals.has(targetId) ? el : null;
    };
    const finish = () => {
      controller.abort();
      highlighted?.classList.remove("selection-drop-target");
      if (handle.hasPointerCapture(pointerId)) handle.releasePointerCapture(pointerId);
    };
    document.addEventListener("pointermove", (e) => {
      if (e.pointerId !== pointerId) return;
      if (!(e.buttons & 1)) { finish(); return; }
      const target = targetAt(e);
      if (target === highlighted) return;
      highlighted?.classList.remove("selection-drop-target");
      highlighted = target;
      highlighted?.classList.add("selection-drop-target");
    }, options);
    document.addEventListener("pointerup", (e) => {
      if (e.pointerId !== pointerId) return;
      const el = targetAt(e);
      finish();
      if (!el) return;
      const target = terminals.get(Number(el.dataset.ptyId));
      focusSession(target.id);
      armNotifyCycle(target.id);
      // xterm emits onData synchronously and applies the target's paste mode.
      // A drop is explicitly addressed even when keyboard broadcast is on.
      target.pastingDroppedSelection = true;
      try { target.term.paste(text); }
      finally { target.pastingDroppedSelection = false; }
    }, options);
    const cancelPointer = (e) => { if (e.pointerId === pointerId) finish(); };
    document.addEventListener("pointercancel", cancelPointer, options);
    // Chromium can lose capture while the button is still down as a zoomed
    // pane refits. Document listeners still receive the move and release.
    // A new press ends a drag whose release happened outside the window.
    document.addEventListener("pointerdown", cancelPointer, options);
    window.addEventListener("blur", finish, { signal: controller.signal });
    window.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopImmediatePropagation();
      finish();
    }, options);
  });
  return handle;
}

// Where the IME preview (and the native candidate window, which tracks the
// helper textarea) is drawn while a syllable is being composed.
//
// A Korean IME commits one syllable and opens the next composition from the same
// keydown, so `compositionstart` always fires before the program has echoed the
// syllable just committed. Pinning the preview to the cursor at that moment drew
// every syllable after the first on top of the previous one. The preview has to
// keep following the cursor for as long as the composition lasts.
//
// It must not follow blindly, though: a TUI repaint moves the cursor around, and
// a repaint split across two PTY reads can leave it parked somewhere else for a
// frame. So a move to the right on the same row (the echo) is taken at once, and
// any other move (wrap inside an input box, deletion, scroll) only once the
// cursor has rested there longer than a split repaint lasts.
const IME_ANCHOR_SETTLE_MS = 60;

function compositionPreviewPosition(anchor, cell, bounds, preview) {
  return {
    left: Math.max(0, Math.min(anchor.col * cell.width, bounds.width - Math.min(preview.width, bounds.width))),
    top: Math.max(0, Math.min(anchor.row * cell.height, bounds.height - Math.min(preview.height, bounds.height))),
  };
}

// The anchor a live composition should have now. `resting` remembers a cursor
// position that is not trusted yet and since when it has been there.
function compositionAnchorStep(anchor, resting, cursor, now) {
  if (cursor.col === anchor.col && cursor.row === anchor.row) return { anchor, resting: null };
  if (cursor.row === anchor.row && cursor.col > anchor.col) return { anchor: cursor, resting: null };
  const since = resting && resting.col === cursor.col && resting.row === cursor.row ? resting.since : now;
  if (now - since >= IME_ANCHOR_SETTLE_MS) return { anchor: cursor, resting: null };
  return { anchor, resting: { col: cursor.col, row: cursor.row, since } };
}

function installCompositionAnchor(term) {
  const textarea = term.textarea;
  const screen = term.element?.querySelector(".xterm-screen");
  const view = term.element?.querySelector(".composition-view");
  if (!textarea || !screen || !view) return;
  let anchor = null;
  let resting = null;
  let settleTimer = 0;
  const cursor = () => ({ col: Math.min(term.buffer.active.cursorX, term.cols - 1), row: term.buffer.active.cursorY });
  const position = () => {
    if (!anchor || !view.classList.contains("active")) return;
    const now = performance.now();
    ({ anchor, resting } = compositionAnchorStep(anchor, resting, cursor(), now));
    clearTimeout(settleTimer);
    // Nothing may render again while the cursor rests, so come back by ourselves.
    if (resting) settleTimer = setTimeout(position, IME_ANCHOR_SETTLE_MS - (now - resting.since) + 1);
    const cell = { width: screen.clientWidth / term.cols, height: screen.clientHeight / term.rows };
    if (!(cell.width > 0 && cell.height > 0)) return;
    const bounds = { width: Math.min(screen.clientWidth, term.element.clientWidth), height: Math.min(screen.clientHeight, term.element.clientHeight) };
    const point = compositionPreviewPosition(anchor, cell, bounds, { width: view.offsetWidth, height: Math.max(view.offsetHeight, cell.height) });
    for (const el of [view, textarea]) {
      el.style.left = `${point.left}px`;
      el.style.top = `${point.top}px`;
    }
    view.style.maxWidth = `${bounds.width}px`;
    // The fixed xterm line box can be shorter than the fallback CJK font.
    // Clip only an over-wide composition, leaving normal glyphs unobstructed.
    view.style.overflow = view.scrollWidth > bounds.width ? "hidden" : "";
  };
  textarea.addEventListener("compositionstart", () => {
    anchor = cursor();
    resting = null;
  });
  const positionAfterXterm = () => {
    if (!anchor) return;
    position();
    // Both compositionupdate and onRender queue xterm's own geometry update.
    setTimeout(position, 0);
  };
  textarea.addEventListener("compositionupdate", positionAfterXterm);
  const clear = () => {
    anchor = null;
    resting = null;
    clearTimeout(settleTimer);
  };
  textarea.addEventListener("compositionend", clear);
  textarea.addEventListener("blur", clear);
  term.onRender(positionAfterXterm);
}

// ── Duplicate Hangul commits (Windows) ───────────────────────────────────────
// xterm.js can send one IME-committed character twice ("한" → "한한"). It listens
// for a commit in two independent places: the textarea `input` event (insertText)
// and a setTimeout(0) armed on every keydown 229 that diffs the textarea's text.
// When the key is already released and the commit lands before that timer fires
// (Windows' IME reorders events like that when the UI thread is busy), both see
// the same new character and each emits it. Reproduced against the real WebView2
// with keydown → keyup → input(insertText) delivered back to back.
//
// The guard sits where the two paths meet, in term.onData. It distinguishes the
// actual input event from xterm's deferred keydown fallback using
// imeInputDispatch; window.event can remain stale inside WebView timeouts. If the
// fallback repeats the input event's commit, imeInputBuf drops the second send.
// Same-source input events remain allowed because an IME can batch legitimate
// repeated commits, and a later keydown sequence still protects deliberate repeats.
//
// When it drops something it writes the surrounding event trace to a log, so a
// duplicate that comes from some other path is diagnosable instead of a guess.
const IME_DUP_WINDOW_MS = 80;
const IME_TRACE_LEN = 60;
const imeIncidents = [];
let imeLastToast = 0;

function imeTrace(ti, tag, detail) {
  if (!ti) return;
  const buf = ti.imeTraceBuf || (ti.imeTraceBuf = []);
  buf.push(`${Math.round(performance.now())} ${tag}${detail === undefined ? "" : " " + JSON.stringify(detail)}`);
  if (buf.length > (IS_MAC ? MAC_IME_TRACE_LEN : IME_TRACE_LEN)) buf.shift();
}

// ── macOS IME trace (diagnostic) ─────────────────────────────────────────────
// After a Cmd+Tab return, Hangul typed on a Mac can reach the program as
// separate jamo ("ㅎㅏㄴ") until the next Cmd+Tab. Apple's Korean input method
// is known to split the first input after a window gains focus, but which path
// the jamo take here (keypress without the input method, insertText, or the IME
// fix in createPane) has not been seen yet. Each pane's textarea events go into
// its trace; window focus changes, including the key window and first responder
// the Rust side reports, go into imeWindowTrace. The first
// separate jamo sent to a program writes both, merged by time, to
// ~/.mycli/ime-incidents.log. Nothing here changes what is typed.
const MAC_IME_TRACE_LEN = 150; // about 25 keystrokes
const MAC_JAMO_RE = /[ㄱ-ㆎ]/; // Hangul compatibility jamo
const MAC_IME_RECOVERY_COOLDOWN_MS = 2000;
const MAC_IME_INCIDENT_GAP_MS = 30000;
const MAC_IME_INCIDENT_DELAY_MS = 1500; // let the record catch the keystrokes that follow
const imeWindowTrace = [];

// The record goes to a file the user is asked to send. Only the Hangul matters
// to the diagnosis, so every printable ASCII character is masked: whatever else
// was typed in the last few seconds, a password included, stays out of it.
function imeRedact(s) {
  return typeof s === "string" ? s.replace(/[\x20-\x7E]/g, "*") : s;
}

function imeWindowNote(tag, detail) {
  imeWindowTrace.push(`${Math.round(performance.now())} window:${tag}${detail === undefined ? "" : " " + JSON.stringify(detail)}`);
  if (imeWindowTrace.length > 40) imeWindowTrace.shift();
}

// Changing the input source leaves DOM focus on the same helper textarea.
// Reattach that editor to WebKit's text input context once per native switch.
function refreshMacTerminalInputSource() {
  const ti = terminals.get(focusedPaneId);
  const ta = ti?.term.textarea;
  if (!ta || document.activeElement !== ta || !document.hasFocus()) return false;
  // xterm clears the textarea on blur. Its deferred compositionend handler
  // may still need the final syllable even after the DOM composition ended.
  if (ti.macImeSeedPending || ti.macImeDiffTimer || ti.imeComposing ||
      ti.term._core?._compositionHelper?._isSendingComposition) return false;
  ti.restoringTerminalFocus = true;
  try {
    ta.blur();
    ta.focus({ preventScroll: true });
  } finally {
    ti.restoringTerminalFocus = false;
  }
  return true;
}

function scheduleMacImeRecovery(ti) {
  if (ti.imeComposing || ti.macImeRecoveryTimer ||
      performance.now() - (ti.macImeRecoveredAt ?? -Infinity) < MAC_IME_RECOVERY_COOLDOWN_MS) return;
  // Let the original keystroke finish before rebinding its editor. If it
  // started a composition or the user changed panes in the meantime, leave
  // focus alone. The typed jamo still goes through the usual terminal path.
  ti.macImeRecoveryTimer = setTimeout(() => {
    ti.macImeRecoveryTimer = null;
    if (ti === terminals.get(focusedPaneId) && refreshMacTerminalInputSource()) {
      ti.macImeRecoveredAt = performance.now();
      imeTrace(ti, "fix:rebind");
    }
  }, 0);
}

function startMacImeTrace() {
  if (!IS_MAC) return;
  // Capture on window runs before every listener on the textarea itself, xterm's
  // and the IME fix's included, so the trace shows each event as it arrived and
  // in the order it arrived.
  const paneOf = (target) => {
    for (const ti of terminals.values()) if (ti.term && ti.term.textarea === target) return ti;
    return null;
  };
  const value = (ta) => {
    const v = ta.value || "";
    return imeRedact(v.length > 12 ? `…${v.slice(-12)}(${v.length})` : v);
  };
  for (const type of ["keydown", "keypress", "keyup", "compositionstart", "compositionupdate", "compositionend", "beforeinput", "input", "focus", "blur"]) {
    window.addEventListener(type, (e) => {
      if (e.target === window) {
        if (type === "focus" || type === "blur") imeWindowNote(type);
        return;
      }
      const ti = paneOf(e.target);
      if (!ti) return;
      let d;
      if (type.startsWith("key")) {
        // An ASCII key keeps neither its character nor its key code, which
        // would spell it out (a password typed into sudo, say).
        const ascii = (e.key && e.key.length === 1 && e.key.charCodeAt(0) < 0x80) ||
          (e.charCode >= 0x20 && e.charCode < 0x7F);
        d = ascii ? ["ascii"] : [e.key, e.keyCode];
        if (type === "keypress" && !ascii) d.push("char " + e.charCode);
        if (e.isComposing) d.push("composing");
        if (e.metaKey) d.push("meta");
      } else if (type.startsWith("composition")) {
        d = [imeRedact(e.data)];
      } else if (type === "focus" || type === "blur") {
        d = [document.hasFocus() ? "docFocus" : "docNoFocus"];
      } else {
        d = [e.inputType, imeRedact(e.data), e.isComposing ? "composing" : "notComposing"];
      }
      d.push("ta=" + value(e.target));
      imeTrace(ti, type, d);
    }, true);
  }
  document.addEventListener("visibilitychange", () => imeWindowNote("visibility", document.visibilityState));
  try {
    const ev = window.__TAURI__ && window.__TAURI__.event;
    if (ev && ev.listen) ev.listen("mymux-mac-focus", (e) => imeWindowNote("native", e && e.payload));
  } catch {}
}

function macImeWatch(ti, data) {
  if (!ti) return;
  imeTrace(ti, "emit", data.length > 12 ? data.length + " chars" : imeRedact(data));
  if (!MAC_JAMO_RE.test(data) || ti.macImeIncidentTimer) return;
  if (performance.now() - (ti.macImeIncidentAt ?? -Infinity) < MAC_IME_INCIDENT_GAP_MS) return;
  ti.macImeIncidentTimer = setTimeout(() => {
    ti.macImeIncidentTimer = null;
    ti.macImeIncidentAt = performance.now();
    recordMacImeIncident(ti, data);
  }, MAC_IME_INCIDENT_DELAY_MS);
}

async function recordMacImeIncident(ti, data) {
  const el = ti.term && ti.term.element;
  const ae = document.activeElement;
  let version = "?";
  try { version = await window.__TAURI__.app.getVersion(); } catch {}
  const lines = [...(ti.imeTraceBuf || []), ...imeWindowTrace]
    .sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
  imeIncidents.push(
    `[${new Date().toISOString()}] separate jamo "${imeRedact(data)}" sent to the program` +
    ` (Mymux ${version}, now ${Math.round(performance.now())}ms)\n` +
    `  docFocus=${document.hasFocus()} xtermFocus=${!!el && el.classList.contains("focus")}` +
    ` active=${ae ? ae.tagName + "." + (ae.className || "") : "none"} program=${ti.ctxSource || "?"}\n` +
    lines.map((l) => "  " + l).join("\n")
  );
  if (imeIncidents.length > 20) imeIncidents.shift();
  if (performance.now() - imeLastToast > 60000) {
    imeLastToast = performance.now();
    toast("한글 입력 진단 기록을 남겼습니다: ~/.mycli/ime-incidents.log");
  }
  invoke("explorer_home_dir")
    .then((home) => invoke("write_text_file", {
      path: `${home}/.mycli/ime-incidents.log`,
      content: imeIncidents.join("\n\n") + "\n",
    }))
    .catch(() => {});
}

// True when `data` is the duplicate half of one committed character.
function imeDuplicateCommit(ti, data) {
  if (!ti) return false;
  const via = ti.imeInputDispatch ? "input" : "async";
  imeTrace(ti, "emit:" + via, data.length > 8 ? data.length + " chars" : data);
  if (!/[^\x00-\x7F]/.test(data)) return false;
  const now = performance.now();
  const seq = ti.imeKeySeq || 0;
  const fresh = (e) => !!e && e.seq === seq && now - e.t < IME_DUP_WINDOW_MS;
  let dup = false;
  if (via === "input") {
    for (const pending of ti.imePendingDiffs || []) {
      if (now - pending.t < IME_DUP_WINDOW_MS) pending.text += data;
    }
    // What the `input` path has sent since the last keydown. The timer path
    // diffs the whole textarea, so when several commits pile up before it fires
    // it re-sends all of them as one string — compare against the running total,
    // not just the last character.
    const buf = fresh(ti.imeInputBuf) ? ti.imeInputBuf : (ti.imeInputBuf = { text: "", seq, t: now });
    buf.text += data;
    buf.t = now;
  } else {
    // A 229 timer observes every input since *its* keydown, even if another
    // keydown ran before the timer. Consume its matching span only once.
    const match = ti.imePendingDiffs?.findIndex(p => now - p.t < IME_DUP_WINDOW_MS && p.text === data) ?? -1;
    if (match >= 0) ti.imePendingDiffs.splice(match, 1);
    dup = match >= 0 || (fresh(ti.imeInputBuf) && ti.imeInputBuf.text === data);
  }
  const prev = ti.imeLastEmit;
  if (!dup && fresh(prev) && prev.data === data && [...data].length === 1 &&
      !(via === "input" && prev.via === "input")) dup = true;
  if (!dup) ti.imeLastEmit = { data, via, seq, t: now };
  else recordImeIncident(ti, data, `${(prev && prev.via) || "input"}+${via}`);
  return dup;
}

function recordImeIncident(ti, data, paths) {
  imeTrace(ti, "DROPPED duplicate", data);
  imeIncidents.push(
    `[${new Date().toISOString()}] dropped duplicate "${data}" (${paths})\n` +
    (ti.imeTraceBuf || []).map((l) => "  " + l).join("\n")
  );
  if (imeIncidents.length > 20) imeIncidents.shift();
  // The popup is a heads-up that the correction ran, not something to act on, so
  // it is rate-limited rather than shown for every character.
  if (performance.now() - imeLastToast > 60000) {
    imeLastToast = performance.now();
    toast("한글 중복 입력을 걸러냈습니다.");
  }
  invoke("explorer_home_dir")
    .then((home) => invoke("write_text_file", {
      path: `${home}/.mycli/logs/ime-incidents.log`,
      content: imeIncidents.join("\n\n") + "\n",
    }))
    .catch(() => {});
}

// Codex can inherit DECSET 1004 from an earlier CLI, and some versions consume
// its focus reports as editor input. Check the current owner on every report,
// including genuine Alt-Tab blur/focus; suppressing only synthetic focus-in
// leaves both of those paths open. Never strip printable brackets or mixed data.
function shouldDropTerminalFocusReport(t, data) {
  if (data !== "\x1b[I" && data !== "\x1b[O") return false;
  return !!t && (t.restoringTerminalFocus === true || t.codexDetected === true || t.ctxSource === "codex");
}

function restoreTerminalFocusState(t, textarea) {
  if (t.restoringTerminalFocus) return;
  t.restoringTerminalFocus = true;
  try { textarea.dispatchEvent(new FocusEvent("focus")); }
  finally { t.restoringTerminalFocus = false; }
}

function setFocusedPane(ptyId) {
  focusedPaneId = ptyId;
  activeTermId = ptyId;
  document.querySelectorAll(".pane-leaf").forEach((el) => el.classList.remove("focused"));
  const t = terminals.get(ptyId);
  showAutoTeam(t?.autoTeam);
  if (t) {
    t.lastPtyActivityAt = performance.now();
    t.nextReadAt = 0;
    kickPtyPump();
    t.paneEl.classList.add("focused");
    t.term.focus();
    if (t.unseen) {
      t.unseen = false;
      document.querySelector(`.session-item[data-pty-id="${ptyId}"]`)?.classList.remove("unseen");
    }
  }
  updateSessionActive();
  showExplorerForSession(ptyId);
  if (t && !isRemotePane(t) && (t.codexDetected || t.ctxSource === "codex")) {
    loadCodexLimits(ptyId);
  }
}

// Safety net for terminal focus. The WebView can drop the active terminal's
// focus while the app sits idle — sometimes without firing a blur event, so the
// per-pane blur handler in createPane can miss it. Once a second, if we're in
// terminal mode and focus has fallen to nothing (body/null) rather than a real
// element (another pane, an input, an overlay), pull it back to the active pane.
// This is why a focused session stays selectable until you click elsewhere.

// On window return, WebView2/Chromium leaves xterm's rAF-based renderer paused
// for a beat, so shell echo written by the poll loop buffers and only paints in
// a burst (cursor sits still, then a clump of chars appears — the "coming back
// from another session lags" report). Force an immediate re-render of every
// visible pane so what's already buffered paints right away.
function forceRepaintVisiblePanes() {
  const tab = tabs.get(activeTabIdx);
  if (!tab || !tab.panes) return;
  for (const pid of tab.panes) {
    const t = terminals.get(pid);
    if (!t || !t.term) continue;
    try {
      const rows = t.term.rows || 0;
      if (rows > 0) t.term.refresh(0, rows - 1);
    } catch {}
  }
}

let focusKeeperStarted = false;
// Assigned by startFocusKeeper; called from the global keydown handler so that
// real typing after an Alt-Tab return cancels the remaining focus-restore
// retries (a keystroke proves input focus is alive, so re-blurring the textarea
// would only thrash input and repeat characters).
let cancelFocusReturnRetries = () => {};
function startFocusKeeper() {
  if (focusKeeperStarted) return;
  focusKeeperStarted = true;
  // macOS WKWebView fires proper focus events and drives IME composition in the
  // xterm helper textarea normally. The focus-restore loop below is a Windows/
  // WebView2 workaround that blurs+refocuses that textarea every 250ms — on a
  // Mac that cancels Hangul/CJK composition mid-syllable (jamo commit one by
  // one). Skip the whole keeper on macOS.
  if (IS_MAC) return;
  // Restore terminal focus to the visible tab's active pane. The WebView drops
  // the terminal's focus while backgrounded (idle, or when a background app like
  // WIZVERA Veraport briefly steals OS focus), and on Alt-Tab return it fires no
  // usable focus event at all (a known WebView2 limitation), so the cursor goes
  // hollow. Target the visible tab's pane (focusedPaneId can be stale for a
  // hidden tab), skip if it's off-screen, then bounce the helper textarea so
  // xterm re-registers focus. `force` re-focuses even when xterm still looks
  // focused — needed on return, where activeElement/class are stale.
  const restoreNow = (force) => {
    if (browserTabActive || viewerActive) return;
    let pid = focusedPaneId;
    const tab = tabs.get(activeTabIdx);
    if (tab && tab.panes.length && !tab.panes.includes(pid)) pid = tab.panes[0];
    if (pid == null || !terminals.has(pid)) return;
    const t = terminals.get(pid);
    if (t.imeComposing || performance.now() < (t.imeRestoreBlockedUntil || 0)) return;
    const el = t.term.element;
    if (!el || !el.offsetParent) return; // not visible → leave it
    const ta = el.querySelector(".xterm-helper-textarea");
    if (!force && ta && document.activeElement === ta && el.classList.contains("focus")) return;
    // Respect focus that genuinely moved to a non-terminal input/overlay.
    const ae = document.activeElement;
    if (ae && ae !== document.body && !el.contains(ae) &&
        (ae.tagName === "INPUT" || ae.isContentEditable ||
         (ae.tagName === "TEXTAREA" && !ae.classList.contains("xterm-helper-textarea")))) return;
    // Preserve the scrollback position across the focus dance. Calling .focus()
    // on the helper textarea (which sits at the cursor row, i.e. the bottom)
    // makes the browser scroll the viewport to reveal it — so if the user has
    // scrolled UP to read scrollback and focus is then restored (Alt-Tab return,
    // or a background app like Veraport stealing focus every few seconds), the
    // view snaps to the bottom. They scroll up again, it snaps again → the
    // intermittent "위아래로 튕김" bounce. Save scrollTop and put it back.
    const vp = el.querySelector(".xterm-viewport");
    const savedTop = vp ? vp.scrollTop : null;
    if (ta && document.activeElement === ta) {
      // Common post-Alt-Tab case with this WebView2 build: DOM focus never
      // actually left the textarea (activeElement is already correct) — only
      // xterm's internal "focus" class is stale, because that class is only
      // (re)applied by xterm's own listener on a genuine textarea "focus" DOM
      // event, and .focus() on an already-focused element fires no such event.
      // We used to force one via blur()+focus(), but that's a REAL OS-level
      // blur/refocus on a field with live Hangul IME association, and it desyncs
      // Windows' IME (IMM32/TSF): typing the very first syllable right after the
      // window returns then splits into jamo (ㅈ+ㅏ instead of 자) or double-
      // types, because a retry here can land in the tiny gap between the first
      // keydown and compositionstart — before the imeComposing guard can catch
      // it. Dispatch a synthetic focus event instead: xterm's _handleTextAreaFocus
      // never reads the event object, so it re-applies the class / cursor / DECSET-
      // 1004 report exactly the same, with zero OS-level focus churn to disturb
      // the IME. (Fixes the "AI CLI 한글 첫 글자 깨짐 after window return" report.)
      //
      // The report is synchronous with dispatchEvent. Scope suppression to that
      // dispatch so it cannot accidentally consume a later real focus event.
      try { restoreTerminalFocusState(t, ta); } catch {}
    } else {
      try { t.term.focus(); } catch {}
      try { if (ta && document.activeElement !== ta) ta.focus({ preventScroll: true }); } catch {}
    }
    if (vp && savedTop != null && vp.scrollTop !== savedTop) vp.scrollTop = savedTop;
    if (focusedPaneId !== pid) { try { setFocusedPane(pid); } catch {} }
  };
  // Every focus call in restoreNow fires a focus event, and the window-level
  // focus listener below answers each focus event with another restore. With
  // more than one pane the panes fought over focus from inside each other's
  // event dispatch until the call stack overflowed, and every nested round sent
  // a focus report to the program in the pane. A restore that is already running
  // is the one handling whatever its own focus calls cause.
  let restoring = false;
  const restore = (force) => {
    if (restoring) return;
    restoring = true;
    try { restoreNow(force); } finally { restoring = false; }
  };
  // On return, retry across a few frames — WebView2 can move focus to <body> a
  // tick after the window comes back, overriding an immediate restore. Up to ~5
  // independent signals (Rust refocus, onFocusChanged, hasFocus flip,
  // visibilitychange, window focus) can each fire onReturn on a single return,
  // so COALESCE: run the restore burst at most once per 600ms. Retry handles are
  // kept so the first real keystroke can cancel the pending re-focuses — once
  // the user is typing, focus is proven alive and re-blurring only thrashes it.
  let lastReturn = -1e9;
  let returnRetries = [];
  cancelFocusReturnRetries = () => { for (const h of returnRetries) clearTimeout(h); returnRetries = []; };
  const onReturn = () => {
    const now = performance.now();
    if (now - lastReturn < 600) return;
    lastReturn = now;
    if (buddyOverlayShown) { invoke("buddy_overlay_hide").catch(() => {}); buddyOverlayShown = false; } // app is back — drop the desktop buddy
    cancelFocusReturnRetries();
    restore(true);
    forceRepaintVisiblePanes(); // wake xterm's rAF renderer so buffered echo paints now, not in a burst
    returnRetries = [
      setTimeout(() => restore(false), 80),
      setTimeout(() => restore(false), 220),
      setTimeout(() => restore(false), 500),
    ];
  };
  window.addEventListener("focus", (e) => {
    if (!e.target || e.target === window || e.target === document || e.target === document.body) onReturn();
    // A terminal that just took focus needs no restoring. "Restoring" from inside
    // its focus event is what set two panes against each other while one was
    // being opened: the new pane is focused before its tab lists it, so restore
    // sent focus back to the old pane, whose focus then handed it to the new one
    // again, nested, until the call stack overflowed.
    else if (!e.target.classList?.contains("xterm-helper-textarea")) restore();
  }, true);
  // Idle backstop; also poll document.hasFocus() — a false→true flip means the
  // window returned even when no focus event fired.
  let hadFocus = document.hasFocus();
  setInterval(() => {
    const hf = document.hasFocus();
    if (hf && !hadFocus) onReturn();
    hadFocus = hf;
    restore();
  }, 250);
  try { document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") onReturn(); }); } catch {}
  // Primary Alt-Tab return signal: the Rust side polls the OS foreground window,
  // focuses the webview (reviving DOM input focus — top-level focus alone does
  // not), and emits "mymux-refocus". WebView2 fires no usable focus event on
  // return, so this is the reliable trigger.
  try {
    const ev = window.__TAURI__ && window.__TAURI__.event;
    if (ev && ev.listen) {
      ev.listen("mymux-refocus", () => onReturn());
      // Buddy overlay clicked → jump to that session in the main window.
      ev.listen("buddy:goto", (e) => { buddyOverlayShown = false; const sid = e && e.payload; if (sid != null) focusSession(Number(sid)); });
    }
  } catch {}
  // Backstop: Tauri's native window focus event (unreliable on Alt-Tab in this
  // WebView2 build, hence the Rust poll above — kept for cases where it fires).
  try {
    const winApi = window.__TAURI__ && window.__TAURI__.window;
    if (winApi && winApi.getCurrentWindow) {
      winApi.getCurrentWindow().onFocusChanged(({ payload: focused }) => {
        if (focused) { onReturn(); refitAllPanes(); }
      }).catch(() => {});
    }
  } catch {}
}

// Let the user drag the session panel's left edge to resize its width.
function setupSessionResizer() {
  const panel = document.getElementById("session-panel");
  const resizer = document.getElementById("session-resizer");
  if (!panel || !resizer) return;
  const saved = parseInt(localStorage.getItem("mymux.sessionWidth"), 10);
  if (saved >= 140 && saved <= 1000) panel.style.setProperty("--session-panel-width", saved + "px");
  let startX = 0, startW = 0, dragging = false;
  resizer.addEventListener("mousedown", (e) => {
    if (panel.classList.contains("collapsed")) return;
    e.preventDefault();
    dragging = true;
    startX = e.clientX;
    startW = panel.getBoundingClientRect().width;
    panel.style.transition = "none";          // smooth drag (no 0.2s tween)
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  });
  window.addEventListener("mousemove", (e) => {
    if (!dragging) return;
    // Panel is pinned to the right; dragging the handle left widens it.
    let w = startW + (startX - e.clientX);
    w = Math.max(140, Math.min(window.innerWidth - 360, w));
    panel.style.setProperty("--session-panel-width", w + "px");
  });
  window.addEventListener("mouseup", () => {
    if (!dragging) return;
    dragging = false;
    panel.style.transition = "";
    document.body.style.cursor = "";
    document.body.style.userSelect = "";
    const w = parseInt(panel.style.getPropertyValue("--session-panel-width"), 10);
    if (w) localStorage.setItem("mymux.sessionWidth", String(w));
    try { refitAllPanes(true); } catch {} // terminal grid changed with the panel
  });
}

// ── Task-done detection (tmux monitor-silence 계열) ─────────────────────────
// A pane whose output spans ≥ NOTIFY_MIN_WORK_MS since the last keystroke and
// then goes quiet for NOTIFY_SILENCE_MS is treated as "task finished" and
// flashed. Covers programs without OSC 133 shell integration (TUIs, streaming
// CLIs). The work window ACCUMULATES across quiet gaps — sporadic-output tasks
// (downloads, plugin updates: burst → silence → burst) must still notify — and
// only a keystroke resets it (see term.onData), so echo never masquerades as
// work. To keep periodic-output programs (watch, pollers) from re-flashing
// every few seconds, each keystroke-to-keystroke cycle notifies at most once.
const NOTIFY_MIN_WORK_MS = 5000;
const NOTIFY_SILENCE_MS = 1500;
// Re-arm the once-per-input-cycle task-done notification for a pane. Called on
// REAL user interaction only — keydown, paste, TUI mouse clicks, UI-launched
// commands — never from term.onData wholesale (it also carries xterm-generated
// focus reports / query replies; see the onData note). Also stamps lastInputAt
// (gates the OSC 133;D ≥5s check) and resets the output-silence work window.
const NOTIFY_REARM_SKIP_KEYS = new Set(["Shift", "Control", "Alt", "Meta", "CapsLock", "NumLock", "ScrollLock"]);
function armNotifyCycle(id) {
  const t = terminals.get(id);
  if (!t) return;
  t.lastInputAt = performance.now();
  t.outStart = null;
  t.notifiedQuiet = false;
}
function trackOutputSilence(id, t) {
  const now = performance.now();
  if (t.outStart == null) t.outStart = now;
  t.lastOutAt = now;
  if (t.silenceTimer) clearTimeout(t.silenceTimer);
  t.silenceTimer = setTimeout(() => {
    t.silenceTimer = null;
    if (!terminals.has(id)) return;
    if (t.outStart == null) return; // window reset by a keystroke or OSC 133;D
    const workedMs = (t.lastOutAt || 0) - t.outStart;
    if (workedMs >= NOTIFY_MIN_WORK_MS && !t.notifiedQuiet) {
      t.notifiedQuiet = true; // once per input cycle
      t.outStart = null;
      flashPaneNotify(id);
    }
    // Below the threshold: keep the window open so later bursts accumulate.
  }, NOTIFY_SILENCE_MS);
}

// Where the task-done pulse shows (🔔 toolbar modal): pane border and/or the
// session-list row. Both off = no visual flash (unseen badge / taskbar
// attention still apply).
const notifyFlashPrefs = (() => {
  const base = { pane: true, list: true, fox: true, character: null, bubble: true, dialect: "chungcheong", ctxBadge: true, ctxVoice: true };
  let p;
  try { p = { ...base, ...JSON.parse(localStorage.getItem("notifyFlashPrefs") || "{}") }; }
  catch { p = { ...base }; }
  // Migrate the old boolean `fox` flag → `character` ("classic" | "none").
  // New installs (no saved prefs at all) default straight to "mascot".
  if (p.character == null) {
    const hadSavedPrefs = localStorage.getItem("notifyFlashPrefs") != null;
    p.character = !hadSavedPrefs ? "mascot" : (p.fox ? "classic" : "none");
  }
  return p;
})();
function saveNotifyFlashPrefs() {
  try { localStorage.setItem("notifyFlashPrefs", JSON.stringify(notifyFlashPrefs)); } catch {}
}

// Briefly pulse a pane + its session-list row to notify task completion
// (driven by the terminal bell — see the pty read loop).
function flashPaneNotify(id) {
  // Base 다홍(scarlet); shift the hue a little per session so simultaneous
  // completions in different panes are tellable apart at a glance.
  const hue = (8 + (Number(id) || 0) * 24) % 360;
  const color = `hsl(${hue}, 88%, 58%)`;
  const pulse = (el) => {
    if (!el) return;
    el.classList.remove("notify-flash");
    void el.offsetWidth; // restart the animation
    el.style.setProperty("--notify-color", color);
    el.classList.add("notify-flash");
    if (el._notifyTimeout) clearTimeout(el._notifyTimeout);
    el._notifyTimeout = setTimeout(() => el.classList.remove("notify-flash"), 10200);
  };
  const t = terminals.get(id);
  // 10+ minutes since the user's last input → the buddy trades its plain cheer
  // for a dialect-flavored "작업 다 끝났어, 다음 작업 하자!" line. lastInputAt is
  // stamped by armNotifyCycle (real input) and at pane creation as a baseline.
  const longTask = t && performance.now() - (t.lastInputAt || 0) >= BUDDY_LONG_TASK_MS;
  if (notifyFlashPrefs.pane && t) pulse(t.paneEl);
  if (notifyFlashPrefs.list) pulse(document.querySelector(`.session-item[data-pty-id="${id}"]`));
  if (notifyFlashPrefs.character && notifyFlashPrefs.character !== "none" && t) showFoxAt(t.paneEl, id, longTask);
  // The pulse is invisible when the pane is off-screen or the whole window is
  // in the background — leave a persistent "unseen" badge for the former and
  // flash the taskbar icon (no focus steal) for the latter.
  if (t) {
    const tab = findTabForPane(id);
    if (tab && (tab.tabIdx !== activeTabIdx || browserTabActive || viewerActive)) markUnseen(id, t, tab);
  }
  if (!document.hasFocus()) {
    invoke("window_attention").catch(() => {});
    maybeShowBuddyOverlay(id, t, longTask);
  }
}
// When a task finishes while the app is hidden/covered, pop a desktop buddy
// overlay (a separate always-on-top window) at the screen's bottom-right so the
// finished session is noticeable without the app in view. Respects the 🔔
// character choice ("none" opts out). macOS positions it per the OS.
let buddyOverlayShown = false;
function maybeShowBuddyOverlay(id, t, longTask) {
  const char = notifyFlashPrefs.character;
  if (!char || char === "none") return;
  try {
    invoke("buddy_overlay_show", {
      sessionId: id,
      title: t ? sessionLabelFor(t) : "세션",
      character: char === "mascot" ? "mascot" : "classic",
      dialect: notifyFlashPrefs.dialect || "standard",
      longTask: !!longTask,
    }).then(() => { buddyOverlayShown = true; }).catch(() => {});
  } catch {}
}

// Hovering a flashing pane (or its session-list row) acknowledges the
// notification: stop the pulse on BOTH elements for that session at once.
// Delegated on document so it covers rows recreated by refreshSessionList.
function clearPaneFlash(id) {
  const els = [
    terminals.get(id)?.paneEl,
    document.querySelector(`.session-item[data-pty-id="${id}"]`),
  ];
  for (const el of els) {
    if (!el) continue;
    el.classList.remove("notify-flash");
    if (el._notifyTimeout) { clearTimeout(el._notifyTimeout); el._notifyTimeout = null; }
  }
  // NOTE: deliberately does NOT hide the fox — the mouse usually sits on (or
  // crosses) the finished pane, so tying the fox to hover-ack made it vanish
  // the instant it appeared. The fox leaves on click or its own timer.
}

// ── Fox buddy 🦊 — a little mascot that glides to the pane whose task just
// finished and sways/blinks there for the pulse duration. Drag to move it
// anywhere; click to dismiss. Toggled in the 🔔 notify settings modal.
let foxHideTimer = null;
let foxFadeTimer = null;
let foxMascotRevert = null;
// Shown once ever, the very first time the buddy appears for a brand-new
// user, explaining what it is and how to turn it off. Never repeats after.
const FOX_INTRO_KEY = "mymuxFoxIntroSeen";
let foxIntroPending = (() => { try { return localStorage.getItem(FOX_INTRO_KEY) == null; } catch { return false; } })();
const FOX_INTRO_MESSAGE = "작업이 끝나면 제가 알려드려요! 🔔 아이콘으로 끌 수도 있어요.";
// Encouragement lines the buddy speaks, per Korean dialect (표준어 + 4 사투리).
const BUDDY_PHRASES = {
  standard:    ["잘했어요! 👏", "수고했어요!", "오늘도 멋져요!", "이대로 쭉 가요!", "완벽해요! ✨", "최고예요!", "고생 많았어요!"],
  gyeongsang:  ["억수로 잘했다 아이가!", "욕봤다 마!", "단디 했네 그마!", "잘한다 잘한다!", "억수로 대단하데이!", "고생했데이!", "머스마 잘하네!"],
  jeolla:      ["겁나 잘했어야!", "욕봤네 잉~", "허벌나게 잘했구마잉!", "아따 잘하네 잉!", "수고혔어라~", "겁나게 멋지구마잉!", "잘혔어야~"],
  gangwon:     ["잘했드래요!", "욕봤드래요~", "참 잘했잖소!", "대단하드래!", "고생 많았드래요!", "멋지드래요!", "잘하잖소~"],
  chungcheong: ["잘혔슈~", "욕봤슈~", "잘했구먼유~", "대단허유~", "수고혔슈~", "멋지구먼유~", "그려유, 잘혔슈~"],
};
// A task that ran 10+ minutes since the user's last input deserves more than a
// plain cheer: the buddy says "all done — on to the next task!" instead, in the
// same dialect the user picked for encouragement lines.
const BUDDY_LONG_TASK_MS = 10 * 60 * 1000;
const BUDDY_LONG_PHRASES = {
  standard:    ["작업 다 끝났어요! 다음 작업 하러 가요! 🚀", "긴 작업 끝~ 이제 다음 거 해볼까요?", "다 끝났어요! 다음 작업 시작해요!"],
  gyeongsang:  ["작업 다 끝났다 아이가! 다음 꺼 하러 가자!", "인자 다 됐데이~ 다음 작업 해뿌자!", "끝났다 마! 다음 거 하러 가재이!"],
  jeolla:      ["작업 다 끝났어야! 다음 것 하러 가잔께!", "인자 다 됐구마잉~ 다음 작업 해불자잉!", "다 끝났응께 다음 거 하러 가야제~"],
  gangwon:     ["작업 다 끝났드래요! 다음 거 하러 가요~", "다 됐잖소! 다음 작업 해봅시다!", "인제 끝났드래~ 다음 거 하드래요!"],
  chungcheong: ["작업 다 끝났슈~ 다음 거 하러 가유~", "인저 다 됐구먼유~ 다음 작업 해유~", "다 끝났으니께 다음 거 해봐유~"],
};
// Show the encouragement bubble above (or below) the buddy, clamped to the
// viewport so it's never clipped off an edge. `left/top/FW/FH` are the buddy's
// target fixed-position rect.
function showFoxBubble(fox, left, top, FW, FH, longTask, overrideText) {
  const bubble = fox.querySelector(".fox-bubble");
  if (!bubble) return;
  // overrideText (ctx usage announcements) IS the message — it shows even when
  // the encouragement bubble is toggled off; it has its own 🔔 toggle instead.
  if (!notifyFlashPrefs.bubble && !overrideText) { fox.classList.remove("bubble-on", "bubble-below"); return; }
  if (overrideText) {
    bubble.textContent = overrideText;
  } else if (foxIntroPending) {
    bubble.textContent = FOX_INTRO_MESSAGE;
    foxIntroPending = false;
    try { localStorage.setItem(FOX_INTRO_KEY, "1"); } catch {}
  } else {
    const dialect = BUDDY_PHRASES[notifyFlashPrefs.dialect] ? notifyFlashPrefs.dialect : "standard";
    const list = longTask ? BUDDY_LONG_PHRASES[dialect] : BUDDY_PHRASES[dialect];
    // Vary by pane id + timer handle so repeats differ without Math.random.
    const idx = (Math.abs(Number(fox._paneId) || 0) + (bubble._spin = (bubble._spin || 0) + 1)) % list.length;
    bubble.textContent = list[idx];
  }
  fox.classList.remove("bubble-below");
  bubble.style.transform = "translateX(-50%)";
  bubble.style.removeProperty("--tail-x");
  fox.classList.add("bubble-on");
  // Measure now (size is position-independent even while the buddy glides).
  const bw = bubble.offsetWidth, bh = bubble.offsetHeight;
  const winW = window.innerWidth, winH = window.innerHeight, M = 6;
  const centerX = left + FW / 2;
  const bLeft = centerX - bw / 2;
  let dx = 0;
  if (bLeft < M) dx = M - bLeft;
  else if (bLeft + bw > winW - M) dx = (winW - M) - (bLeft + bw);
  bubble.style.transform = `translateX(calc(-50% + ${Math.round(dx)}px))`;
  const tailX = Math.max(12, Math.min(bw - 12, bw / 2 - dx));
  bubble.style.setProperty("--tail-x", `${Math.round(tailX)}px`);
  if (top - 9 - bh < M) fox.classList.add("bubble-below"); // no room above → drop below
}

function showFoxAt(paneEl, paneId, longTask, overrideText) {
  const fox = document.getElementById("fox-buddy");
  if (!fox || !paneEl) return;
  // Cancel any in-flight fade-out so a re-appearance shows a solid fox.
  if (foxFadeTimer) { clearTimeout(foxFadeTimer); foxFadeTimer = null; }
  fox.classList.remove("fox-leaving");
  // Pick the character chosen in the 🔔 modal ("classic" | "mascot").
  const char = notifyFlashPrefs.character === "mascot" ? "mascot" : "classic";
  fox.dataset.char = char;
  if (char === "mascot") {
    // Celebrate: restart the cheer animation, then settle back to idle.
    const mascot = fox.querySelector(".fox-mascot");
    if (mascot) {
      mascot.dataset.state = "idle"; void mascot.offsetWidth; mascot.dataset.state = "cheer";
      if (foxMascotRevert) clearTimeout(foxMascotRevert);
      foxMascotRevert = setTimeout(() => { mascot.dataset.state = "idle"; }, 1600);
    }
  }
  const r = paneEl.getBoundingClientRect();
  if (r.width === 0 || r.height === 0) return; // pane on a hidden tab — unseen badge covers it
  const FW = 64, FH = 55;
  // Bottom-right INSIDE the pane, lifted off the edge so it never covers
  // scrollbars or the bar below. Narrow panes: center horizontally and clamp
  // into the pane so the fox is never squeezed off the edge.
  let left = r.right - FW - 14;
  if (left < r.left + 2) left = Math.max(2, r.left + (r.width - FW) / 2);
  let top = r.bottom - FH - 18;
  if (top < r.top + 2) top = Math.max(2, r.top + (r.height - FH) / 2);
  fox._paneId = paneId;
  if (fox.classList.contains("hidden")) {
    // First appearance: place instantly (no glide from a stale position) and
    // play a little pop so it's unmistakable.
    fox.style.transition = "none";
    fox.style.left = left + "px";
    fox.style.top = top + "px";
    fox.classList.remove("hidden");
    void fox.offsetWidth;
    fox.style.transition = "";
    fox.classList.remove("fox-pop"); void fox.offsetWidth; fox.classList.add("fox-pop");
  } else {
    // Already out: glide over to the newly finished pane.
    fox.style.left = left + "px";
    fox.style.top = top + "px";
    fox.classList.remove("fox-pop"); void fox.offsetWidth; fox.classList.add("fox-pop");
  }
  showFoxBubble(fox, left, top, FW, FH, longTask, overrideText); // encouragement bubble (clamped to viewport)
  if (foxHideTimer) clearTimeout(foxHideTimer);
  foxHideTimer = setTimeout(hideFox, 10200); // matches the border-pulse lifetime
}
function hideFox() {
  if (foxHideTimer) { clearTimeout(foxHideTimer); foxHideTimer = null; }
  const fox = document.getElementById("fox-buddy");
  if (!fox || fox.classList.contains("hidden")) return;
  fox.classList.remove("bubble-on", "bubble-below");
  // Fade + shrink out (CSS transition), then fully hide once it's invisible.
  fox.classList.add("fox-leaving");
  if (foxFadeTimer) clearTimeout(foxFadeTimer);
  foxFadeTimer = setTimeout(() => {
    foxFadeTimer = null;
    fox.classList.add("hidden");
    fox.classList.remove("fox-leaving");
    fox._paneId = null;
  }, 450); // matches the opacity/transform transition
}
// Drag to move (transition off while dragging); a plain click dismisses.
function initFoxDrag() {
  const fox = document.getElementById("fox-buddy");
  if (!fox) return;
  fox.addEventListener("mousedown", (e) => {
    e.preventDefault();
    const startX = e.clientX, startY = e.clientY;
    const r = fox.getBoundingClientRect();
    let moved = false;
    fox.classList.add("dragging");
    const onMove = (ev) => {
      if (Math.abs(ev.clientX - startX) + Math.abs(ev.clientY - startY) > 3) moved = true;
      fox.style.left = (r.left + ev.clientX - startX) + "px";
      fox.style.top = (r.top + ev.clientY - startY) + "px";
    };
    const onUp = () => {
      fox.classList.remove("dragging");
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
      if (!moved) { hideFox(); return; } // click = acknowledge
      // Dragged somewhere on purpose — keep it around a bit longer.
      if (foxHideTimer) { clearTimeout(foxHideTimer); foxHideTimer = setTimeout(hideFox, 20000); }
    };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
  });
}

// ── Session usage (ctx) badge ────────────────────────────────────────────────
// Claude Code(+OMC HUD statusline)가 패인에 그리는 `ctx:[██░░]NN%` / `Model: X`
// 텍스트를 PTY 출력에서 파싱해, 세션 목록과 패인 우상단에 "model | effort | NN%"
// 배지로 고정 표시한다. effort는 statusline에 없어 ~/.claude/settings.json의
// effortLevel을 주기적으로 읽는다(전역값 — /model로 바꾸면 그 파일에 저장됨).
// Codex CLI도 지원: 하단 상태줄의 `NN% context left`(잔량!)를 사용량으로 변환해
// 같은 배지를 쓰고, 세션 배너의 소문자 `model: gpt-…` 라인에서 모델명을 얻는다.
// 한 패인에서 두 도구가 번갈아 나오면 나중에 보인 쪽이 현재값이 된다.
// Statusline bars may be ANSI-colored and appear before the percentage. Keep
// parsing compatible with older `ctx:NN%` and bracketed `ctx:[██░░]NN%` rows.
const CTX_RE = /ctx:(?:\x1b\[[0-9;]*m)*(?:\[[^\]]*\]|[█▉▊▋▌▍▎▏░ ]*)?(?:\x1b\[[0-9;]*m)*(\d{1,3})%/;
// `Model: Fable 5` is wrapped in cyan — capture stops at the trailing ESC.
const CTX_MODEL_RE = /Model:\s*([^|\r\n]{1,48}?)(?=\s*(?:\||ctx:|5h:|7d:|wk:|mo:|$))/i;
// Codex has used both `97% context left` and `Context left: 97%` in its TUI.
// Match either order (and the newer "remaining" wording) after terminal escape
// sequences have been removed. Keeping this independent from a line ending is
// important: Codex repaints its footer with cursor-motion controls, not newlines.
const CODEX_CTX_RE = /(?:\bcontext(?:\s+window)?\s+(?:left|remaining)\s*:?\s*(\d{1,3})\s*%|\b(\d{1,3})\s*%\s*(?:context(?:\s+window)?\s*)?(?:left|remaining))(?!\w)/i;
// Codex banner/status line. Limit accepted ids to Codex/OpenAI model families
// so Claude's own `Model: …` statusline can never populate this field.
const CODEX_MODEL_RE = /\bmodel\s*:\s*((?:gpt|o|codex)[A-Za-z0-9._-]{0,58})/i;
const CODEX_MODEL_ID_RE = /\b((?:gpt|o|codex)[A-Za-z0-9._-]{1,58})\b/i;
const CODEX_EFFORT_RE = /\b(?:reasoning\s+)?effort\s*[:=]\s*(minimal|low|medium|high|xhigh)\b/i;
const CODEX_MODEL_STATUS_RE = /\b((?:gpt|o[1-9][A-Za-z0-9._-]*|codex)[A-Za-z0-9._-]{1,58})\b/i;
// Codex prints its product banner before it has rendered a context footer.
// Detect that banner so the per-pane indicators can appear immediately with
// a placeholder instead of waiting for the first completed turn.
// Require the real versioned startup banner. A bare "Codex" word can appear
// in Claude's answer, plugin output, or a pasted log and must not change owner.
const CODEX_START_RE = /\bOpenAI\s+Codex\b[\s\S]{0,24}\(v\d+(?:\.\d+){1,3}\)/i;
// CSI covers styles, cursor movement and erase controls. OSC is included because
// some terminals emit title updates in the same PTY chunk as the status footer.
const TERMINAL_ESCAPE_RE = /\x1b(?:\][^\x07\x1b]*(?:\x07|\x1b\\)|\[[0-?]*[ -\/]*[@-~])/g;

function terminalPlainText(text) {
  return text.replace(TERMINAL_ESCAPE_RE, "");
}
function terminalVisibleTail(term, maxLines = 6) {
  try {
    const buf = term && term.buffer && term.buffer.active;
    if (!buf || !buf.getLine) return "";
    const lines = [];
    const start = Math.max(0, buf.baseY + buf.cursorY - maxLines + 1);
    const end = Math.min(buf.length - 1, buf.baseY + buf.cursorY);
    for (let i = start; i <= end; i++) {
      const line = buf.getLine(i);
      if (line) lines.push(line.translateToString(true));
    }
    return lines.join("\n");
  } catch {
    return "";
  }
}
function tailAfterLastLineBreak(text) {
  const i = Math.max(text.lastIndexOf("\n"), text.lastIndexOf("\r"));
  return i >= 0 ? text.slice(i + 1) : text;
}
function parseCodexFooter(text) {
  const tail = text.slice(-360).trimEnd();
  let found = null;
  for (const m of tail.matchAll(new RegExp(CODEX_CTX_RE.source, "gi"))) {
    const left = parseInt(m[1] || m[2], 10);
    if (Number.isNaN(left)) continue;
    found = {
      pct: 100 - Math.min(100, left),
      index: text.length - tail.length + m.index,
      end: text.length - tail.length + m.index + m[0].length,
    };
  }
  if (!found) return null;
  const relEnd = found.end - (text.length - tail.length);
  const sameStatusLineSuffix = tailAfterLastLineBreak(tail.slice(relEnd));
  if (sameStatusLineSuffix.length > 96) return null;
  const relIndex = found.index - (text.length - tail.length);
  const lineStart = Math.max(tail.lastIndexOf("\n", relIndex), tail.lastIndexOf("\r", relIndex));
  found.line = tail.slice(lineStart + 1, relEnd + sameStatusLineSuffix.length);
  return found;
}

// Undo focus reporting (DECSET 1004) left behind by a program that has ended.
//
// A full-screen TUI turns the mode on and does not always turn it back off on
// the way out — Claude Code is one. xterm keeps DEC private modes for the life
// of the pane, so whatever runs NEXT inherits a report stream it never asked
// for. codex is the case that surfaced this (#38): its binary carries only the
// DISABLE sequence for 1004 and never the enable, yet it was getting CSI I on
// every window return. It parses ESC as "cancel" and drops the rest into the
// input box as text, so the leftover `[I` shows up where the user types.
//
// ConPTY switches the mode on at the birth of every Windows pane, so this also
// runs once on a pane's first output (see pumpTerminals).
//
// Turn the mode off through xterm's own parser, so the mode dies with the
// program that asked for it and every other DEC mode stays untouched.
function clearStaleFocusReporting(term) {
  try {
    if (!term) return;
    const core = term._core && term._core.coreService;
    const modes = core && core.decPrivateModes;
    if (modes && !modes.sendFocus) return; // nothing left on — don't queue a write
    term.write("\x1b[?1004l");
  } catch {}
}

// OSC 133;D means the shell prompt has taken ownership of the pane again.
// xterm invokes the OSC handler during term.write(), before that write's
// scanCtxUsage callback. Drop the just-finished TUI's detector state and skip
// that one callback so its final footer cannot immediately switch the dock
// back to AI mode.
function markPaneReturnedToShell(id, t) {
  // The shell is back, so the program that owned the pane is gone with whatever
  // it turned on. This runs before the AI-mode early return below: a plain TUI
  // (never in AI mode) leaks the mode just as well.
  clearStaleFocusReporting(t.term);
  t._ctxTail = "";
  t.skipCtxScanOnce = true;
  const ownedByAi = t.aiMode
    || !!t.ctxSource
    || t.ctxPct != null
    || t.codexDetected;
  if (!ownedByAi) return;

  t.ctxSource = null;
  t.ctxPct = null;
  t.ctxModel = null;
  t.ctxEffort = null;
  t.codexModel = null;
  t.codexReasoningEffort = null;
  t.codexDetected = false;
  t.ctxAt = 0;
  t.ctxLvl = 0;
  setPaneAiMode(t, false);
  clearPaneCtxUi(id, t);
  clearPaneAgents(id, t);
}

function clearPaneCtxUi(id, t) {
  const paneBadge = t.paneEl && t.paneEl.querySelector(".pane-ctx");
  if (paneBadge) {
    paneBadge.textContent = "";
    paneBadge.classList.remove("stale");
  }
  document.querySelector(`.session-item[data-pty-id="${id}"] .session-ctx`)?.remove();
}

// Account-wide Claude rate limits ride the same HUD statusline:
// `5h:45%(3h42m) 7d:12%(2d5h) mo:8%(15d3h)` — value colored, reset time dimmed,
// stale readings get a `*` after the % and a `~` before the reset time.
const CL_LIMIT_KEYS = [
  ["5h:", /5h:(?:\x1b\[[0-9;]*m)*(\d{1,3})%(?:\x1b\[[0-9;]*m|\*)*(?:\((~?[0-9dhm]+)\))?/, "fiveH", "fiveHReset"],
  ["7d:", /(?:7d|wk):(?:\x1b\[[0-9;]*m)*(\d{1,3})%(?:\x1b\[[0-9;]*m|\*)*(?:\((~?[0-9dhm]+)\))?/, "wk", "wkReset"],
  ["mo:", /mo:(?:\x1b\[[0-9;]*m)*(\d{1,3})%(?:\x1b\[[0-9;]*m|\*)*(?:\((~?[0-9dhm]+)\))?/, "mo", "moReset"],
];
// Account-wide usage shown in the top toolbar. Claude comes from any pane's
// statusline; Codex from the newest rollout's rate_limits snapshot (poll).
let claudeLimits = null;    // { fiveH, fiveHReset, wk, wkReset, mo, moReset, at } — from a pane's HUD statusline
let claudeLimitsApi = null; // same shape (5h+wk only) — from the OAuth usage API; works without OMC/statusline
let codexLimits = null;     // { pct, label, secondary, resetsAt, plan, at }
let codexResetCredits = null; // { availableCount, credits }
// Two independent sources feed the CL readout: the live pane statusline
// (claudeLimits) and the direct OAuth usage API (claudeLimitsApi). Whichever was
// refreshed most recently wins — a rendering Claude pane redraws its statusline
// constantly so it dominates in-app, while the 60s API poll takes over the
// moment that statusline goes quiet (Claude closed, or running outside Mymux).
function activeClaudeLimits() {
  const aAt = (claudeLimits && claudeLimits.at) || -1;
  const bAt = (claudeLimitsApi && claudeLimitsApi.at) || -1;
  if (aAt < 0 && bAt < 0) return null;
  return bAt > aAt ? claudeLimitsApi : claudeLimits;
}
function parseCodexConfig(text) {
  const get = (key) => {
    const m = text.match(new RegExp(`^\\s*${key}\\s*=\\s*["']([^"']+)["']\\s*$`, "im"));
    return m ? m[1].trim() : null;
  };
  return {
    model: get("model"),
    reasoningEffort: get("model_reasoning_effort"),
  };
}
const CTX_STALE_MS = 5 * 60 * 1000; // no statusline redraw for 5 min → dim badge
const CTX_LEVELS = [50, 70, 85];    // buddy announces when first crossing these
const CTX_REARM_DROP = 10;          // re-arm once usage falls 10%p under a level
// Per-dialect announcement lines, indexed by level (50% / 70% / 85%).
const CTX_PHRASES = {
  standard:    ["컨텍스트를 반쯤 썼어요! (50%)", "컨텍스트 70%를 넘었어요~ 슬슬 정리를 생각해봐요!", "컨텍스트가 거의 다 찼어요(85%)! /compact 어때요?"],
  gyeongsang:  ["컨텍스트 반이나 썼다 아이가! (50%)", "70% 넘었데이~ 슬슬 정리해라 마!", "거의 다 찼다 아이가(85%)! /compact 해뿌라!"],
  jeolla:      ["컨텍스트 반이나 썼어야~ (50%)", "70% 넘었구마잉~ 슬슬 정리허소!", "거의 다 찼당께(85%)! /compact 해불드라고잉!"],
  gangwon:     ["컨텍스트 반이나 썼드래요~ (50%)", "70% 넘었잖소~ 슬슬 정리하드래요!", "거의 다 찼드래요(85%)! /compact 해봅시다!"],
  chungcheong: ["컨텍스트 반이나 썼슈~ (50%)", "70% 넘었구먼유~ 슬슬 정리해유~", "거의 다 찼슈(85%)! /compact 해야 혀유~"],
};
let claudeEffort = null; // e.g. "xhigh" — from ~/.claude/settings.json
let codexConfiguredModel = null; // from ~/.codex/config.toml
let codexSessionModel = null; // active session model from Codex settings events
let codexConfiguredReasoningEffort = null; // from ~/.codex/config.toml
let codexSessionReasoningEffort = null; // active session reasoning setting from rollout events
let codexSessionCtxPct = null; // active session context usage from rollout token_count events
let codexSessionCtxAt = 0;
let codexSnapshotPaneId = null; // local pane that owns the currently-polled rollout
let codexSnapshotRequestGeneration = 0;

// Scan one pump-tick's worth of PTY output for the statusline patterns. Keeps a
// short tail so a pattern split across ticks still matches on the next one.
function scanCtxUsage(id, t, data) {
  if (t.skipCtxScanOnce) {
    t.skipCtxScanOnce = false;
    t._ctxTail = "";
    return;
  }
  const rawText = (t._ctxTail || "") + data;
  t._ctxTail = rawText.slice(-360);
  // Once a pane is back at a shell prompt, the visible terminal rows still
  // contain the completed TUI's footer. Only fresh PTY output/tail may prove a
  // new AI launch. Active AI panes can still inspect their repainted footer.
  const visibleText = t.aiMode ? terminalVisibleTail(t.term) : "";
  const text = terminalPlainText(rawText + (visibleText ? "\n" + visibleText : ""));
  let changed = false;
  if (!t.codexDetected && (!t.aiMode || t.ctxSource === "codex") && CODEX_START_RE.test(text)) {
    t.codexDetected = true;
    setPaneAiMode(t, true);
    if (t.ctxSource !== "codex") {
      t.ctxSource = "codex";
      changed = true;
    }
    applyCodexSessionSnapshot();
    loadCodexLimits();
  }
  // Only the LAST occurrence matters — the statuslines redraw constantly and
  // older matches in the same burst are already outdated.
  // Claude (OMC HUD): `ctx:NN%` where NN is percent USED.
  let claudePct = null, claudeAt = -1, claudeModel = null;
  const ci = text.lastIndexOf("ctx:");
  if (ci >= 0 && !(t.codexDetected && t.ctxSource === "codex")) {
    const m = CTX_RE.exec(text.slice(ci, ci + 90));
    if (m) {
      claudePct = Math.min(100, parseInt(m[1], 10));
      claudeAt = ci;
      // Model text is trusted only when it belongs to the same short HUD
      // window as ctx:. Do not mine arbitrary Claude answers for "Model:".
      const prevBreak = Math.max(text.lastIndexOf("\n", ci), text.lastIndexOf("\r", ci));
      const nextNl = text.indexOf("\n", ci);
      const nextCr = text.indexOf("\r", ci);
      const nextBreak = [nextNl, nextCr].filter((n) => n >= 0).sort((a, b) => a - b)[0];
      const statusStart = Math.max(prevBreak + 1, ci - 160, 0);
      const statusEnd = nextBreak == null ? Math.min(text.length, ci + 160) : nextBreak;
      const statusText = text.slice(statusStart, statusEnd);
      const mm = CTX_MODEL_RE.exec(statusText);
      if (mm) claudeModel = mm[1].trim();
      const em = CODEX_EFFORT_RE.exec(statusText);
      if (em) t.ctxEffort = em[1].toLowerCase();
    }
  }
  // Codex: `NN% context left` where NN is percent REMAINING → invert.
  // A status footer is the final visible text in a repaint. Restrict parsing to
  // that tail so a model reply containing the same words cannot overwrite a
  // session badge. `trimEnd` retains all meaningful status text.
  const codexFooter = t.aiMode && t.ctxSource === "claude" ? null : parseCodexFooter(text);
  let codexPct = null, codexAt = -1;
  if (codexFooter) {
    codexPct = codexFooter.pct;
    codexAt = codexFooter.index;
    if (!t.codexDetected) {
      t.codexDetected = true;
      changed = true;
      applyCodexSessionSnapshot();
      loadCodexLimits();
    }
    setPaneAiMode(t, true);
  }
  // Both tools can show up in one pane over time — the later sighting wins.
  const pct = codexAt > claudeAt ? codexPct : claudePct;
  if (pct != null) {
    const source = codexAt > claudeAt ? "codex" : "claude";
    setPaneAiMode(t, true);
    if (source === "claude") {
      // A live Claude HUD is stronger evidence than stale Codex text retained
      // in the terminal tail. Prevent global Codex rollout data from crossing.
      t.codexDetected = false;
      t.codexModel = null;
      t.codexReasoningEffort = null;
      if (claudeModel && claudeModel !== t.ctxModel) { t.ctxModel = claudeModel; changed = true; }
    } else {
      t.codexDetected = true;
    }
    t.ctxAt = performance.now(); // fresh sighting even when the value is equal
    if (pct !== t.ctxPct || source !== t.ctxSource) { t.ctxPct = pct; t.ctxSource = source; changed = true; }
    maybeAnnounceCtx(id, t);
  }
  let codexModel = null;
  let codexEffort = null;
  if (t.codexDetected || t.ctxSource === "codex" || codexFooter) {
    for (const m of text.matchAll(new RegExp(CODEX_MODEL_RE.source, "gi"))) codexModel = m[1];
    const em = CODEX_EFFORT_RE.exec(text);
    if (em) codexEffort = em[1].toLowerCase();
    if (!codexModel && codexFooter && codexFooter.line) {
      const m = CODEX_MODEL_ID_RE.exec(codexFooter.line);
      if (m) codexModel = m[1];
    }
    if (!codexModel) {
      const m = CODEX_MODEL_STATUS_RE.exec(text);
      if (m && !/^codex$/i.test(m[1])) codexModel = m[1];
    }
  }
  if (codexModel && codexModel !== t.codexModel) {
    t.codexModel = codexModel;
    changed = true;
    if (t.ctxSource === "codex" || t.codexDetected) loadCodexLimits();
  }
  if (codexEffort && codexEffort !== t.codexReasoningEffort) {
    t.codexReasoningEffort = codexEffort;
    changed = true;
  }
  // Account-wide Claude rate limits (5h:34% wk:12% …) — global, not per-pane.
  let limitsChanged = false;
  for (const [key, re, field, rfield] of CL_LIMIT_KEYS) {
    const ki = text.lastIndexOf(key);
    if (ki < 0) continue;
    const m = re.exec(text.slice(ki, ki + 44));
    if (!m) continue;
    const v = Math.min(100, parseInt(m[1], 10));
    claudeLimits = claudeLimits || {};
    if (claudeLimits[field] !== v || (m[2] && claudeLimits[rfield] !== m[2])) limitsChanged = true;
    claudeLimits[field] = v;
    if (m[2]) claudeLimits[rfield] = m[2];
    claudeLimits.at = performance.now();
  }
  if (limitsChanged) updateGlobalUsageUi();
  if (changed) updateCtxUi(id, t);
}

// 초록(0%) → 다홍(~85%) → 빨강(100%) continuous hue ramp.
function ctxColor(pct) {
  const hue = Math.max(0, 130 - (pct / 100) * 145);
  return `hsl(${Math.round(hue)}, 85%, 55%)`;
}
function ctxBadgeText(t) {
  const parts = [];
  if (t.ctxSource === "codex") {
    // Codex's status footer has no reasoning setting, so prefer the active
    // rollout value and fall back to config.toml. ctxPct is converted from "left".
    const localFallback = !isRemotePane(t);
    parts.push(t.codexModel || t.codexSnapshotModel ||
      (localFallback ? codexConfiguredModel : null) || "Codex");
    const effort = t.codexReasoningEffort || t.codexSnapshotEffort ||
      (localFallback ? codexConfiguredReasoningEffort : null);
    if (effort) parts.push(effort);
  } else {
    if (t.ctxModel) parts.push(t.ctxModel);
    if (t.ctxEffort || claudeEffort) parts.push(t.ctxEffort || claudeEffort);
  }
  parts.push(t.ctxPct == null ? "?" : t.ctxPct + "%");
  return parts.join(" | ");
}

// Refresh both badges (pane overlay + session-list pill) for one session.
function updateCtxUi(id, t) {
  if (t.ctxPct == null && !t.codexDetected && !t.aiMode) return;
  const show = notifyFlashPrefs.ctxBadge;
  const color = t.ctxPct == null ? "var(--text-muted, #8b93a7)" : ctxColor(t.ctxPct);
  const stale = t.ctxPct != null && performance.now() - (t.ctxAt || 0) > CTX_STALE_MS;
  const pe = t.paneEl && t.paneEl.querySelector(".pane-ctx");
  if (pe) {
    pe.textContent = show ? ctxBadgeText(t) : "";
    pe.style.color = color;
    pe.style.borderColor = color;
    pe.classList.toggle("stale", stale);
  }
  const li = document.querySelector(`.session-item[data-pty-id="${id}"]`);
  if (li) {
    let se = li.querySelector(".session-ctx");
    if (!show) { if (se) se.remove(); return; }
    if (!se) {
      se = document.createElement("span");
      se.className = "session-ctx";
      const nameEl = li.querySelector(".session-name");
      if (nameEl) nameEl.after(se); else li.appendChild(se);
    }
    // Session-list pill shows JUST the percentage (em dash while unknown) to
    // keep the sidebar compact; the full "model | effort | ctx" stays on hover.
    // The pane's top-right badge keeps the complete text.
    se.textContent = t.ctxPct == null ? "—" : t.ctxPct + "%";
    se.title = ctxBadgeText(t);
    se.style.color = color;
    se.style.borderColor = color;
    se.classList.toggle("stale", stale);
  }
}

// ── Claude statusline hookup (the source of the per-session %) ──────────────
// The pane badge and the session-list % are scraped from `ctx:NN%` in a pane's
// output, and Claude Code hands those numbers to its statusline command only —
// they are not in the transcript, and the toolbar's CL readout is account-wide.
// So on a PC with no statusline set up the toolbar shows usage while every
// session stays blank. Mymux can install itself as that statusline.
let statuslineState = null;

async function refreshStatuslineRow() {
  const label = document.getElementById("statusline-state");
  const btn = document.getElementById("btn-statusline");
  if (!label || !btn) return;
  btn.disabled = true;
  btn.textContent = "확인 중…";
  label.className = "statusline-state";
  refreshCodexUsageRow();
  try {
    statuslineState = await invoke("claude_statusline_status");
  } catch (e) {
    statuslineState = null;
    label.textContent = "Claude Code: 설정을 읽지 못했습니다 — " + e;
    label.classList.add("warn");
    btn.textContent = "켜기";
    return;
  }
  switch (statuslineState.state) {
    case "mymux":
      label.textContent = "Claude Code: 켜짐 — Mymux가 사용량을 제공합니다. / On";
      label.classList.add("on");
      btn.textContent = "끄기";
      btn.disabled = false;
      break;
    case "other":
      // Someone else's statusline (OMC HUD and the like) is never replaced. If
      // it prints ctx% the badges already work, so nothing is broken here.
      label.textContent = "Claude Code: 다른 statusline 사용 중이라 건드리지 않습니다 (OMC HUD 등).";
      btn.textContent = "사용 중";
      break;
    case "none":
      label.textContent = "Claude Code: 꺼짐 — 패인 배지와 세션 목록 % 가 안 나옵니다. / Off";
      label.classList.add("warn");
      btn.textContent = "켜기";
      btn.disabled = false;
      break;
    default:
      label.textContent = "Claude Code: " + statuslineState.path + " 를 JSON으로 읽을 수 없습니다.";
      label.classList.add("warn");
      btn.textContent = "켜기";
  }
}

// Codex has no statusline to install — its per-session usage is read back from
// the session rollout (`~/.codex/sessions/**/rollout-*.jsonl`, token_count
// events). Nothing to configure, so just report whether that data is there:
// on a PC where Codex has never run there is no rollout and hence no %.
async function refreshCodexUsageRow() {
  const el = document.getElementById("codexusage-state");
  if (!el) return;
  el.className = "statusline-state";
  try {
    const tail = await invoke("codex_rollout_tail", { maxBytes: 200_000 });
    if (tail && tail.indexOf('"type":"token_count"') >= 0) {
      el.textContent = "Codex: 사용 가능 — 세션 기록에서 사용량을 읽습니다. / Ready";
      el.classList.add("on");
    } else {
      el.textContent = "Codex: 세션 기록에 사용량이 아직 없습니다 — Codex로 한 번 대화하면 잡힙니다.";
      el.classList.add("warn");
    }
  } catch {
    el.textContent = "Codex: 세션 기록이 없습니다 — Codex를 한 번 실행하면 사용량이 표시됩니다.";
    el.classList.add("warn");
  }
}

async function toggleStatusline() {
  const remove = !!statuslineState && statuslineState.state === "mymux";
  try {
    statuslineState = await invoke(remove ? "claude_statusline_remove" : "claude_statusline_install");
    // Claude Code reads settings.json at launch, so panes already running keep
    // the old statusline until they are restarted.
    toast(remove
      ? "Mymux statusline을 제거했습니다 — 실행 중인 Claude 세션은 다시 시작해야 반영됩니다."
      : "Mymux statusline을 설정했습니다 — Claude 세션을 다시 시작하면 사용량이 표시됩니다.");
  } catch (e) {
    toast(String(e), true);
  }
  refreshStatuslineRow();
}

// Claude only sends per-session context data to its configured statusline
// command. Use Mymux's own command when no statusline exists, while leaving
// OMC or any other user-selected statusline untouched.
async function ensureMymuxStatusline() {
  try {
    const current = await invoke("claude_statusline_status");
    if (current?.state !== "none") return;
    await invoke("claude_statusline_install");
    statuslineState = await invoke("claude_statusline_status");
  } catch (e) {
    // Statusline setup is an optional integration. Existing panes and the
    // global usage readout must keep working if Claude is not installed or its
    // settings file is not writable.
    console.warn("Mymux statusline setup skipped", e);
  }
}

// Buddy speaks when usage first crosses 50/70/85% — once per crossing. A real
// drop (compact/clear) re-arms the level so the next climb announces again.
function maybeAnnounceCtx(id, t) {
  const pct = t.ctxPct;
  const lvl = CTX_LEVELS.reduce((n, th) => n + (pct >= th ? 1 : 0), 0);
  const cur = t.ctxLvl || 0;
  if (lvl > cur) {
    t.ctxLvl = lvl;
    if (notifyFlashPrefs.ctxVoice && notifyFlashPrefs.character && notifyFlashPrefs.character !== "none") {
      const dialect = CTX_PHRASES[notifyFlashPrefs.dialect] ? notifyFlashPrefs.dialect : "standard";
      // Swap the phrase's hardcoded level % (50/70/85) for the real current %
      // so the buddy speaks the same number the badge shows.
      showFoxAt(t.paneEl, id, false, CTX_PHRASES[dialect][lvl - 1].replace(/\d+%/, pct + "%"));
    }
  } else if (lvl < cur && pct <= CTX_LEVELS[cur - 1] - CTX_REARM_DROP) {
    t.ctxLvl = lvl;
  }
}

// ── Account-wide usage (top toolbar) ────────────────────────────────────────
// `CL 5h:34% wk:12% │ CX 30d:5%` — Claude comes from any pane's statusline,
// Codex from the newest ~/.codex rollout's rate_limits snapshot (60s poll).
function usageSeg(label, pct, stale) {
  const s = document.createElement("span");
  s.className = "usage-seg" + (stale ? " stale" : "");
  s.append(label + ":");
  const b = document.createElement("b");
  b.textContent = pct + "%";
  b.style.color = ctxColor(pct);
  s.appendChild(b);
  return s;
}
// A usage "reset" is a large drop in a rate-limit percentage — a fresh window
// opened and the budget is free again. When detected, flash an "N" beside CL/CX
// for RESET_N_MS so it's noticeable at a glance. Tracked per source (CL 5h, CX).
const RESET_N_MS = 60000;
const RESET_DROP = 40; // ≥40%p fall from ≥50% counts as a reset
const CODEX_RESET_STATE_KEY = "mymux.codexUsageResetState.v1";
let codexResetCount = 0;
let codexResetLastAt = null;
let codexResetLastPct = null;
try {
  const saved = JSON.parse(localStorage.getItem(CODEX_RESET_STATE_KEY) || "{}");
  codexResetCount = Math.max(0, Number(saved.count) || 0);
  codexResetLastAt = Number.isFinite(Number(saved.lastAt)) ? Number(saved.lastAt) : null;
  codexResetLastPct = Number.isFinite(Number(saved.lastPct)) ? Number(saved.lastPct) : null;
} catch (_) {}
let prevCL5h = null, prevCXpct = codexResetLastPct;
let clResetAt = 0, cxResetAt = 0;
function saveCodexResetState() {
  try {
    localStorage.setItem(CODEX_RESET_STATE_KEY, JSON.stringify({
      count: codexResetCount,
      lastAt: codexResetLastAt,
      lastPct: codexResetLastPct,
    }));
  } catch (_) {}
}
function detectUsageReset(now) {
  const cl = activeClaudeLimits();
  const cur5h = cl && cl.fiveH != null ? cl.fiveH : null;
  if (prevCL5h != null && cur5h != null && prevCL5h >= 50 && cur5h <= prevCL5h - RESET_DROP) {
    clResetAt = now; setTimeout(updateGlobalUsageUi, RESET_N_MS + 200); // clear the N later
  }
  if (cur5h != null) prevCL5h = cur5h;
  const curCX = codexLimits && codexLimits.pct != null ? codexLimits.pct : null;
  if (prevCXpct != null && curCX != null && prevCXpct >= 50 && curCX <= prevCXpct - RESET_DROP) {
    cxResetAt = now; setTimeout(updateGlobalUsageUi, RESET_N_MS + 200);
    codexResetCount += 1;
    codexResetLastAt = Date.now();
    saveCodexResetState();
  }
  if (curCX != null) {
    prevCXpct = curCX;
    codexResetLastPct = curCX;
    saveCodexResetState();
  }
}
function resetNBadge() {
  const n = document.createElement("span");
  n.className = "usage-reset-n";
  n.textContent = "N";
  n.title = "방금 사용량이 리셋됨 (New)";
  return n;
}
function codexResetBadge() {
  const count = Number(codexResetCredits?.availableCount || 0);
  if (count <= 0) return null;
  const b = document.createElement("button");
  b.type = "button";
  b.className = "usage-reset-count";
  b.textContent = `R-${count}`;
  b.title = "사용 가능한 Codex 리셋권입니다. 클릭하면 리셋권을 사용합니다.";
  b.addEventListener("click", async (event) => {
    event.stopPropagation();
    if (!window.confirm(`Codex 리셋권 1개를 사용하시겠습니까?\n남은 리셋권: ${count}개`)) return;
    b.disabled = true;
    try {
      const outcome = await invoke("codex_consume_reset_credit", {
        creditId: codexResetCredits?.credits?.[0]?.id || null,
      });
      if (outcome === "reset" || outcome === "alreadyRedeemed") {
        toast("Codex 리셋권을 사용했습니다.");
        await loadCodexLimits();
      } else if (outcome === "noCredit") {
        toast("사용 가능한 Codex 리셋권이 없습니다.", true);
      } else if (outcome === "nothingToReset") {
        toast("현재 리셋할 사용량 제한이 없습니다.", true);
      } else {
        toast(`Codex 리셋 결과: ${outcome}`, true);
      }
    } catch (e) { toast(`Codex 리셋 실패: ${e}`, true); }
    await loadCodexResetCredits();
  });
  return b;
}
async function loadCodexResetCredits() {
  try { codexResetCredits = await invoke("codex_reset_credits"); }
  catch { codexResetCredits = null; }
  updateGlobalUsageUi();
}
async function refreshCodexUsageFromBadge(event) {
  event.stopPropagation();
  await loadCodexLimits();
  await loadCodexResetCredits();
  toast("CX 사용량을 새로고침했습니다.");
}
function updateGlobalUsageUi() {
  const el = document.getElementById("usage-global");
  if (!el) return;
  el.textContent = "";
  el.title = "";
  if (!notifyFlashPrefs.ctxBadge) return;
  const now = performance.now();
  detectUsageReset(now);
  const tips = [];
  const cl = activeClaudeLimits();
  if (cl && (cl.fiveH != null || cl.wk != null || cl.mo != null)) {
    const stale = now - (cl.at || 0) > 10 * 60 * 1000;
    const tool = document.createElement("span");
    tool.className = "usage-tool";
    tool.textContent = "CL";
    el.appendChild(tool);
    if (clResetAt && now - clResetAt < RESET_N_MS) el.appendChild(resetNBadge());
    if (cl.fiveH != null) {
      const fiveHour = usageSeg("5h", cl.fiveH, stale);
      if (cl.fiveHResetAt) {
        const remaining = fmtIsoRemain(cl.fiveHResetAt);
        if (remaining) {
          const timer = document.createElement("span");
          timer.className = "usage-age";
          timer.textContent = `(${remaining})`;
          fiveHour.appendChild(timer);
        }
      }
      el.appendChild(fiveHour);
    }
    if (cl.wk != null) el.appendChild(usageSeg("wk", cl.wk, stale));
    if (cl.mo != null) el.appendChild(usageSeg("mo", cl.mo, stale));
    tips.push("Claude 전체 사용량"
      + (cl.fiveHReset ? ` · 5h 리셋까지 ${cl.fiveHReset}` : "")
      + (cl.wkReset ? ` · 주간 리셋까지 ${cl.wkReset}` : ""));
  }
  if (codexLimits && codexLimits.pct != null) {
    if (el.childElementCount) {
      const div = document.createElement("span");
      div.className = "usage-div";
      div.textContent = "│";
      el.appendChild(div);
    }
    const tool = document.createElement("button");
    tool.type = "button";
    tool.className = "usage-tool usage-clickable";
    tool.textContent = "CX";
    tool.title = "클릭하면 CX 사용량을 새로고침합니다.";
    tool.addEventListener("click", refreshCodexUsageFromBadge);
    el.appendChild(tool);
    if (cxResetAt && now - cxResetAt < RESET_N_MS) el.appendChild(resetNBadge());
    const resetBadge = codexResetBadge();
    if (resetBadge) el.appendChild(resetBadge);
    // Age of the underlying snapshot (real wall-clock), not the poll time.
    const cxAgeMs = codexLimits.snapshotAt != null ? Date.now() - codexLimits.snapshotAt : null;
    const cxStale = cxAgeMs != null && cxAgeMs > CODEX_STALE_MS;
    el.appendChild(usageSeg(codexLimits.label || "usage", codexLimits.pct, cxStale));
    if (codexLimits.secondary) el.appendChild(usageSeg(codexLimits.secondary.label || "wk", codexLimits.secondary.pct, cxStale));
    if (cxStale) {
      const age = document.createElement("span");
      age.className = "usage-age";
      age.textContent = fmtAgo(cxAgeMs);
      el.appendChild(age);
    }
    tips.push(`Codex 전체 사용량 (plan: ${codexLimits.plan || "?"})`
      + (cxAgeMs != null ? ` · ${fmtAgo(cxAgeMs)} 기록${cxStale ? " (오래됨 — 현재값 아닐 수 있음)" : ""}` : "")
      + (codexLimits.resetsAt ? ` · 리셋까지 ${fmtEpochRemain(codexLimits.resetsAt)}` : ""));
  }
  el.title = tips.join("\n");
}
function fmtEpochRemain(epochSec) {
  const ms = epochSec * 1000 - Date.now();
  if (ms <= 0) return "곧";
  const m = Math.floor(ms / 60000), h = Math.floor(m / 60), d = Math.floor(h / 24);
  if (d > 0) return `${d}d${h % 24}h`;
  if (h > 0) return `${h}h${m % 60}m`;
  return `${m}m`;
}
// Codex rate-limit snapshots older than this read as stale (dimmed + age shown),
// because they only refresh when Codex actually replies.
const CODEX_STALE_MS = 10 * 60 * 1000;
function fmtAgo(ms) {
  if (ms == null || !Number.isFinite(ms) || ms < 0) return "";
  const m = Math.floor(ms / 60000), h = Math.floor(m / 60), d = Math.floor(h / 24);
  if (d > 0) return `${d}일 전`;
  if (h > 0) return `${h}시간 전`;
  if (m > 0) return `${m}분 전`;
  return "방금";
}
// Codex writes a rate_limits snapshot into its session rollout on every reply;
// mine the newest rollout's tail for the last one. Works no matter where the
// codex session runs (a Mymux pane, VS Code, a plain terminal).
function findKeyDeep(obj, key) {
  if (!obj || typeof obj !== "object") return null;
  if (Object.prototype.hasOwnProperty.call(obj, key)) return obj[key];
  for (const v of Object.values(obj)) {
    const r = findKeyDeep(v, key);
    if (r != null) return r;
  }
  return null;
}
function firstValueDeep(obj, keys) {
  if (!obj || typeof obj !== "object") return null;
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(obj, key) && obj[key] != null && obj[key] !== "") return obj[key];
  }
  for (const v of Object.values(obj)) {
    const r = firstValueDeep(v, keys);
    if (r != null && r !== "") return r;
  }
  return null;
}
function numberValueDeep(obj, keys) {
  const value = firstValueDeep(obj, keys);
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
function codexWindowLabel(min) {
  if (min == null) return "";
  if (min % 1440 === 0 && min >= 1440) return (min / 1440) + "d";
  if (min % 60 === 0 && min >= 60) return (min / 60) + "h";
  return min + "m";
}
function parseCodexTokenCountEvent(ev) {
  const payload = ev && ev.payload ? ev.payload : {};
  if (ev.type !== "token_count" && payload.type !== "token_count") return null;

  const info = payload.info || ev.info || {};
  // `total_token_usage` is cumulative for the rollout and can reach the
  // context-window size even when the current turn is still small. Never use
  // it as a fallback for the current-context badge: until a per-turn
  // `last_token_usage` arrives the value is genuinely unknown.
  const usage = info.last_token_usage || payload.last_token_usage || ev.last_token_usage;
  if (!usage || typeof usage !== "object") return null;
  const inputTokens = numberValueDeep({ usage, info, payload, ev }, ["input_tokens", "inputTokens"]);
  const totalTokens = numberValueDeep({ usage, info, payload, ev }, ["total_tokens", "totalTokens"]);
  const windowTokens = numberValueDeep({ info, payload, ev }, ["model_context_window", "modelContextWindow", "context_window", "contextWindow"]);
  if (!windowTokens || windowTokens <= 0) return null;

  // Cached input is billed differently but still occupies the prompt context.
  const used = totalTokens != null ? totalTokens : inputTokens;
  if (used == null) return null;
  return Math.max(0, Math.min(100, Math.round((used / windowTokens) * 100)));
}
function applyCodexSessionSnapshot() {
  for (const [pid, tt] of terminals) {
    if (isRemotePane(tt) || pid !== codexSnapshotPaneId) continue;
    if (!tt.codexDetected || tt.ctxSource !== "codex") continue;
    let changed = false;
    const stalePanePct = tt.ctxPct == null || performance.now() - (tt.ctxAt || 0) > 10_000;
    if (codexSessionCtxPct != null && stalePanePct) {
      tt.ctxPct = codexSessionCtxPct;
      tt.ctxAt = codexSessionCtxAt || performance.now();
      tt.ctxSource = "codex";
      maybeAnnounceCtx(pid, tt);
      changed = true;
    }
    if (codexSessionModel && codexSessionModel !== tt.codexSnapshotModel) {
      tt.codexSnapshotModel = codexSessionModel;
      changed = true;
    }
    if (codexSessionReasoningEffort &&
        codexSessionReasoningEffort !== tt.codexSnapshotEffort) {
      tt.codexSnapshotEffort = codexSessionReasoningEffort;
      changed = true;
    }
    if (changed || tt.ctxSource === "codex") updateCtxUi(pid, tt);
  }
}

// A new `codex` command starts a new context accounting stream. Do not let
// the previous rollout snapshot flash in the new session while its first
// token_count event is still pending.
function resetCodexSessionSnapshot() {
  codexSessionCtxPct = null;
  codexSessionCtxAt = 0;
  codexSessionModel = null;
  codexSessionReasoningEffort = null;
  codexSnapshotPaneId = null;
  codexSnapshotRequestGeneration++;
}

async function loadCodexLimits(paneId = null) {
  try {
    const requestGeneration = ++codexSnapshotRequestGeneration;
    // Callers that just started/selected a Codex pane pass its ID explicitly.
    // This keeps a global usage refresh from losing the session-badge owner
    // when focus changes while the rollout file is being read.
    const ownerId = paneId == null ? focusedPaneId : paneId;
    const owner = ownerId == null ? null : terminals.get(ownerId);
    const localCodexOwner = owner && !isRemotePane(owner) &&
      (owner.codexDetected || owner.ctxSource === "codex" || paneId != null);
    const snapshotPaneId = localCodexOwner ? ownerId : null;
    const cwd = localCodexOwner ? (owner.cwd || owner.session?.cwd || null) : null;
    // A real rollout can grow past 400 KB; 64 KB commonly contains only the
    // newest token/rate events and misses turn_context model/effort settings.
    const tail = await invoke("codex_rollout_tail", { maxBytes: 1_000_000, cwd });
    if (requestGeneration !== codexSnapshotRequestGeneration) return;
    codexSnapshotPaneId = snapshotPaneId;
    const lines = tail.split("\n");
    let foundSessionSettings = false;
    let foundSessionCtx = false;
    let foundRateLimits = false;
    for (let i = lines.length - 1; i >= 0; i--) {
      if (!foundSessionSettings && (lines[i].indexOf('"turn_context"') >= 0 || lines[i].indexOf('"thread_settings_applied"') >= 0 || lines[i].indexOf('"session_meta"') >= 0)) {
        try {
          const ev = JSON.parse(lines[i]);
          const tc = ev.payload || {};
          const ts = tc.thread_settings || ev.thread_settings || {};
          const nextModel = firstValueDeep({ tc, ts }, ["model", "model_id"]);
          const nextReasoningEffort = firstValueDeep({ tc, ts }, ["effort", "model_reasoning_effort", "reasoning_effort", "reasoningEffort"]);
          if ((nextModel && nextModel !== codexSessionModel)
            || (nextReasoningEffort && nextReasoningEffort !== codexSessionReasoningEffort)) {
            if (nextModel) codexSessionModel = nextModel;
            if (nextReasoningEffort) codexSessionReasoningEffort = nextReasoningEffort;
            applyCodexSessionSnapshot();
          }
          foundSessionSettings = Boolean(nextModel || nextReasoningEffort);
        } catch {}
      }
      if (!foundSessionCtx && lines[i].indexOf('"type":"token_count"') >= 0) {
        try {
          const ev = JSON.parse(lines[i]);
          const nextPct = parseCodexTokenCountEvent(ev);
          if (nextPct != null) {
            codexSessionCtxPct = nextPct;
            // Even the same rounded percentage is a fresh live token_count.
            codexSessionCtxAt = performance.now();
            applyCodexSessionSnapshot();
            foundSessionCtx = true;
          }
        } catch {}
      }
      if (foundRateLimits || lines[i].indexOf('"rate_limits"') < 0) {
        if (foundSessionSettings && foundSessionCtx && foundRateLimits) break;
        continue;
      }
      try {
        const ev = JSON.parse(lines[i]);
        const rl = findKeyDeep(ev, "rate_limits");
        const p = rl && rl.primary;
        if (!p || p.used_percent == null) continue;
        // A window whose resets_at has already passed has rolled over: its old
        // used_percent no longer applies, so read it as 0% until a fresh
        // snapshot arrives (Codex only writes one when it next replies).
        const win = (w) => {
          if (!w || w.used_percent == null) return null;
          const rolled = w.resets_at != null && w.resets_at * 1000 < Date.now();
          return { pct: rolled ? 0 : Math.min(100, Math.round(w.used_percent)), label: codexWindowLabel(w.window_minutes) };
        };
        const prim = win(p);
        const sec = win(rl.secondary);
        // Freshness must come from the snapshot's OWN wall-clock timestamp, not
        // from when we read the file: a rollout is written only on a Codex
        // reply, so a days-old file has to read as stale — not "just now".
        const snapMs = ev && ev.timestamp ? Date.parse(ev.timestamp) : NaN;
        codexLimits = {
          pct: prim.pct,
          label: prim.label,
          secondary: sec,
          resetsAt: p.resets_at || null,
          plan: rl.plan_type || null,
          at: performance.now(),
          snapshotAt: Number.isFinite(snapMs) ? snapMs : null,
        };
        updateGlobalUsageUi();
        foundRateLimits = true;
      } catch { /* line cut at the tail boundary — try the previous one */ }
      if (foundSessionSettings && foundSessionCtx && foundRateLimits) break;
    }
  } catch { /* codex not installed / no rollouts — segment stays hidden */ }
}

// Fetch account-wide Claude usage straight from Anthropic's OAuth endpoint so
// the CL readout works without OMC's HUD and without a Claude pane in Mymux.
// Read-only/safe: the Rust side never refreshes or rewrites the login file, so
// an expired/absent token just errors and this source silently stays empty.
async function loadClaudeUsageApi() {
  try {
    const u = await invoke("claude_account_usage");
    if (!u || (u.fiveH == null && u.wk == null)) return;
    claudeLimitsApi = {
      fiveH: u.fiveH,
      fiveHResetAt: u.fiveHResetsAt,
      fiveHReset: fmtIsoRemain(u.fiveHResetsAt),
      wk: u.wk,
      wkReset: fmtIsoRemain(u.wkResetsAt),
      at: performance.now(),
    };
    updateGlobalUsageUi();
  } catch { /* no creds / expired / offline — the CL API source stays absent */ }
}
// ISO-8601 instant → compact "3h42m" / "2d5h" remaining, matching the HUD's
// reset-time format so both CL sources render identically in the tooltip.
function fmtIsoRemain(iso) {
  if (!iso) return null;
  const ms = new Date(iso).getTime() - Date.now();
  if (!isFinite(ms) || ms <= 0) return null;
  const m = Math.floor(ms / 60000), h = Math.floor(m / 60), d = Math.floor(h / 24);
  if (d > 0) return `${d}d${h % 24}h`;
  if (h > 0) return `${h}h${m % 60}m`;
  return `${m}m`;
}

// effort(예: xhigh)는 statusline에 안 나오므로 설정 파일에서 읽는다. /model로
// 바꾸면 settings.json이 갱신되니 1분 폴링이면 충분히 따라간다.
async function loadClaudeEffort() {
  try {
    const home = await invoke("explorer_home_dir");
    const txt = await invoke("read_text_file", { path: home + "/.claude/settings.json" });
    const next = JSON.parse(txt).effortLevel || null;
    if (next !== claudeEffort) {
      claudeEffort = next;
      for (const [pid, tt] of terminals) if (tt.ctxPct != null || tt.codexDetected) updateCtxUi(pid, tt);
    }
  } catch { /* no Claude settings — badge simply omits effort */ }
}

async function loadCodexModelSetting() {
  try {
    const home = await invoke("explorer_home_dir");
    const txt = await invoke("read_text_file", { path: home + "/.codex/config.toml" });
    const next = parseCodexConfig(txt);
    if (next.model !== codexConfiguredModel || next.reasoningEffort !== codexConfiguredReasoningEffort) {
      codexConfiguredModel = next.model;
      codexConfiguredReasoningEffort = next.reasoningEffort;
      for (const [pid, tt] of terminals) if ((tt.ctxPct != null || tt.codexDetected) && tt.ctxSource === "codex") updateCtxUi(pid, tt);
    }
  } catch { /* no Codex config — badge simply omits the fallback model */ }
}

async function pollUsageAfterCompletion(refresh, interval) {
  try {
    await refresh();
  } finally {
    setTimeout(() => pollUsageAfterCompletion(refresh, interval), interval);
  }
}

function initCtxUsage() {
  ensureMymuxStatusline();
  loadClaudeEffort();
  setInterval(loadClaudeEffort, 60_000);
  loadCodexModelSetting();
  setInterval(loadCodexModelSetting, 60_000);
  pollUsageAfterCompletion(loadCodexLimits, 5_000);
  pollUsageAfterCompletion(loadCodexResetCredits, 60_000);
  loadClaudeUsageApi();
  setInterval(loadClaudeUsageApi, 60_000);
  setInterval(() => { if (claudeLimitsApi?.fiveHResetAt) updateGlobalUsageUi(); }, 1000);
  // Staleness sweep: dim badges whose statusline stopped redrawing (Claude
  // Code exited or the pane went back to a plain shell).
  setInterval(() => {
    for (const [pid, tt] of terminals) if (tt.ctxPct != null || tt.codexDetected) updateCtxUi(pid, tt);
    updateGlobalUsageUi();
  }, 30_000);
}
document.addEventListener("mouseover", (e) => {
  const el = e.target.closest?.(".notify-flash");
  if (!el) return;
  const pid = Number(el.dataset.ptyId);
  if (Number.isFinite(pid)) clearPaneFlash(pid);
  else el.classList.remove("notify-flash");
});

// ── Activity badges (tmux monitor-activity) ──────────────────────────────
// Output landing in a pane the user can't see marks its session row and its
// tab with a dot; viewing the tab clears it.
function markPaneActivity(id, t) {
  if (t.unseen) return; // already marked — skip the per-frame DOM work
  const tab = findTabForPane(id);
  if (!tab) return;
  if (tab.tabIdx === activeTabIdx && !browserTabActive && !viewerActive) return; // visible
  markUnseen(id, t, tab);
}
function markUnseen(id, t, tab) {
  t.unseen = true;
  document.querySelector(`.session-item[data-pty-id="${id}"]`)?.classList.add("unseen");
  terminalTabs.querySelector(`.tab[data-id="${tab.tabIdx}"]`)?.classList.add("unseen");
}
function clearUnseenForTab(tabIdx) {
  const tab = tabs.get(tabIdx);
  if (!tab) return;
  for (const pid of tab.panes || []) {
    const t = terminals.get(pid);
    if (t && t.unseen) {
      t.unseen = false;
      document.querySelector(`.session-item[data-pty-id="${pid}"]`)?.classList.remove("unseen");
    }
  }
  terminalTabs.querySelector(`.tab[data-id="${tabIdx}"]`)?.classList.remove("unseen");
}

// ── Pane zoom (tmux prefix+z) ────────────────────────────────────────────
// Temporarily maximize the focused pane over its tab as an absolute overlay —
// no reparenting, so background panes stay live and scroll state is untouched.
// Every layout operation (split/close/move) clears the zoom first so the
// overlay never fights the flex-tree math.
let zoomedPaneId = null;
function togglePaneZoom() {
  const t = terminals.get(focusedPaneId);
  const wasZoomed = zoomedPaneId === focusedPaneId;
  clearPaneZoom();
  if (!wasZoomed && t) {
    const tab = findTabForPane(focusedPaneId);
    t.paneEl.classList.add("zoomed");
    if (tab && tab.rootEl) tab.rootEl.classList.add("has-zoom");
    zoomedPaneId = focusedPaneId;
  }
  requestAnimationFrame(() => refitAllPanes());
}
function clearPaneZoom() {
  if (zoomedPaneId == null) return;
  const t = terminals.get(zoomedPaneId);
  if (t) t.paneEl.classList.remove("zoomed");
  const tab = findTabForPane(zoomedPaneId);
  if (tab && tab.rootEl) tab.rootEl.classList.remove("has-zoom");
  zoomedPaneId = null;
}

// ── Per-tab input broadcast (tmux synchronize-panes) ─────────────────────
function toggleBroadcast() {
  const tab = tabs.get(activeTabIdx);
  if (!tab) return;
  tab.broadcast = !tab.broadcast;
  updateBroadcastUi();
  toast(tab.broadcast
    ? "Broadcast ON — typing goes to every pane in this tab (Ctrl+Shift+B to stop)"
    : "Broadcast off");
}
function updateBroadcastUi() {
  const tab = tabs.get(activeTabIdx);
  const on = !!(tab && tab.broadcast);
  document.getElementById("btn-broadcast")?.classList.toggle("active", on);
  tabs.forEach((t) => { if (t.rootEl) t.rootEl.classList.toggle("broadcasting", !!t.broadcast); });
}

// ── Scrollback search (Ctrl+Shift+F) ─────────────────────────────────────
// One shared bar over the terminal area; it always drives the FOCUSED pane's
// search addon, so switching panes retargets the same bar.
function initTermSearch() {
  const input = document.getElementById("term-search-input");
  if (!input) return;
  const addon = () => terminals.get(focusedPaneId)?.search;
  const find = (back) => {
    const a = addon();
    if (!a || !input.value) return;
    try { back ? a.findPrevious(input.value) : a.findNext(input.value); } catch {}
  };
  input.addEventListener("input", () => {
    const a = addon();
    if (!a) return;
    try { input.value ? a.findNext(input.value, { incremental: true }) : a.clearDecorations?.(); } catch {}
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); find(e.shiftKey); }
    else if (e.key === "Escape") { e.preventDefault(); closeTermSearch(); }
  });
  document.getElementById("term-search-prev")?.addEventListener("click", () => find(true));
  document.getElementById("term-search-next")?.addEventListener("click", () => find(false));
  document.getElementById("term-search-close")?.addEventListener("click", closeTermSearch);
}
function openTermSearch() {
  if (browserTabActive || viewerActive || !focusedPaneId) return;
  const bar = document.getElementById("term-search");
  const input = document.getElementById("term-search-input");
  if (!bar || !input) return;
  bar.classList.remove("hidden");
  input.focus();
  input.select();
}
function closeTermSearch() {
  const bar = document.getElementById("term-search");
  if (!bar || bar.classList.contains("hidden")) return;
  bar.classList.add("hidden");
  const t = terminals.get(focusedPaneId);
  if (t) {
    try { t.search?.clearDecorations?.(); t.term.clearSelection(); } catch {}
    t.term.focus();
  }
}

// ── Terminal URL opening (web-links addon) ───────────────────────────────
// Claude Code and Codex use browser-based OAuth/device login. Keep this
// deliberately narrow: ordinary documentation URLs should retain the normal
// Ctrl+Click behavior, while an auth link should always stay inside Mymux so
// the login callback returns to the CLI session without switching apps.
function isAiLoginUrl(uri) {
  if (!/^https?:\/\//i.test(uri)) return false;
  try {
    const u = new URL(uri);
    const host = u.hostname.toLowerCase();
    const path = u.pathname.toLowerCase();
    const authPath = /(^|\/)(oauth|authorize|device-login|device\/login|login|signin|sign-in)(\/|$)/.test(path);
    const authQuery = /(?:login|oauth|authorize|redirect|return_to|callback|code)=/i.test(u.search);
    return (
      host === "auth.openai.com" ||
      host === "accounts.openai.com" ||
      host === "claude.com" ||
      host === "claude.ai" && (authPath || authQuery) ||
      /(^|\.)anthropic\.com$/.test(host) && (authPath || authQuery) ||
      authPath && authQuery
    );
  } catch {
    return false;
  }
}

// The single gate every terminal link click goes through, whichever path found
// the link — the WebLinks addon's regex or an OSC 8 hyperlink the program drew
// itself. Keeping one gate means the two cannot drift apart.
//
// A plain click opens the link, straight into the in-app browser. The one case
// where a click is NOT ours is a full-screen program that turned mouse tracking
// on (vim, htop, a TUI menu): there the click is the program's input, so only
// Ctrl/Cmd+Click opens the link and a bare click is left alone. An auth URL
// opens regardless of any of this, because opening it IS the action the CLI just
// asked the user to take.
function handleTerminalLink(event, uri) {
  if (isAiLoginUrl(uri)) return openLinkFromTerminal(uri, true);
  const t = terminals.get(focusedPaneId);
  const tracking = (t && t.term.modes.mouseTrackingMode) || "none";
  const programOwnsClick = tracking !== "none";
  if (event.ctrlKey || event.metaKey || !programOwnsClick) openLinkFromTerminal(uri);
  else hintLinkOnce();
}

// Every terminal link opens in Mymux's own browser — one path for all of them.
// `openInExternalBrowser` turns the browser on if the user had hidden it, switches
// to the native view, and navigates, so a link never leaves the app for an OS
// browser. `isLogin` only changes the toast wording; the routing is the same,
// and the login URL still never reaches the imported-profile launcher that could
// start Chrome.
function openLinkFromTerminal(uri, isLogin = false) {
  if (!/^https?:\/\//i.test(uri)) return;
  openInExternalBrowser(uri);
  const where = BROWSER_FEATURE ? "Mymux 브라우저" : "기본 브라우저";
  toast(isLogin ? `로그인 링크를 ${where}에서 엽니다.` : `${where}에서 링크를 엽니다.`);
}

function browserProfileImported() {
  try { return localStorage.getItem("mymux.browserProfileImported.v1") === String(browserPort()); } catch { return false; }
}
function browserLaunchPreference() {
  try { return localStorage.getItem("mymux.browserImportedBrowser.v1") || null; } catch { return null; }
}

async function openLoginInImportedBrowser(uri) {
  if (browserMode !== "ai") setBrowserMode("ai");
  const url = document.getElementById("browser-url");
  if (url) url.value = uri;
  setBrowserView(true);
  try {
    const st = await invoke("browser_launch", { port: browserPort(), url: uri, headless: true, browser: browserLaunchPreference() });
    applyBrowserStatus(st);
    toast("가져온 브라우저 로그인 세션으로 엽니다.");
  } catch (e) {
    toast(String(e), true);
  }
}
let linkHintShown = false;
function hintLinkOnce() {
  if (linkHintShown) return;
  linkHintShown = true;
  toast("Ctrl+Click opens links (Ctrl+클릭으로 링크 열기)");
}
let ctrlAHintShown = false;
function hintCtrlAOnce() {
  if (ctrlAHintShown) return;
  ctrlAHintShown = true;
  toast("입력줄 전체 선택됨 — Ctrl+C 복사 / Ctrl+X 잘라내기 (줄 시작은 Home)");
}

// ── OSC 133 shell integration: prompt jump, block copy, input line copy/cut ──
// Marks come from our bash rcfile / PowerShell prompt (see terminal.rs).

// The current command-input line as { startLine, startCol, cellLen, text }, or
// null when nothing is typed or the shell hasn't emitted a 133;B mark yet.
// True when the pane is sitting at a Mymux-integrated shell prompt (normal
// buffer, a live 133;B input mark) — as opposed to a full-screen TUI on the
// alternate screen (vim / claude / htop / less), where Ctrl+A must reach the app.
function atIntegratedPrompt(t) {
  return !!(t && t.inputMark && t.inputMark.marker && !t.inputMark.marker.isDisposed
    && t.term.buffer.active.type === "normal");
}

function getInputRegion(t) {
  const im = t && t.inputMark;
  if (!im || !im.marker || im.marker.isDisposed) return null;
  const buf = t.term.buffer.active;
  if (buf.type !== "normal") return null; // alt-screen TUI — not a shell prompt
  const cols = t.term.cols;
  const startLine = im.marker.line;
  const startCol = im.col;
  // Extend across wrapped continuation rows of the input.
  let endRow = startLine;
  while (true) { const n = buf.getLine(endRow + 1); if (n && n.isWrapped) endRow++; else break; }
  let text = "", lastRow = startLine, lastCellExcl = startCol;
  for (let row = startLine; row <= endRow; row++) {
    const line = buf.getLine(row);
    if (!line) break;
    const from = row === startLine ? startCol : 0;
    for (let c = from; c < cols; c++) {
      const cell = line.getCell(c);
      if (!cell) continue;
      const w = cell.getWidth();
      if (w === 0) continue; // trailing cell of a wide char
      const ch = cell.getChars() || " ";
      text += ch;
      if (ch !== " ") { lastRow = row; lastCellExcl = c + w; }
    }
  }
  const trimmed = text.replace(/[\s ]+$/, "");
  if (!trimmed) return null;
  const cellLen = (lastRow - startLine) * cols + (lastCellExcl - startCol);
  return { startLine, startCol, cellLen, text: trimmed };
}

// Visually select the current input line. Returns false when there's nothing to
// select (so Ctrl+A can fall through to readline's beginning-of-line).
function selectCurrentInput(id) {
  const t = terminals.get(id);
  const r = getInputRegion(t);
  if (!r) return false;
  try { t.term.select(r.startCol, r.startLine, r.cellLen); } catch { return false; }
  return true;
}

function copyCurrentInput(id) {
  const t = terminals.get(id || focusedPaneId);
  const r = getInputRegion(t);
  if (!r) { toast("입력 중인 명령이 없어요 (셸 통합 준비 전이거나 빈 줄)"); return false; }
  clipboardWrite(r.text);
  toast("현재 명령줄 복사됨");
  return true;
}

// Cut the selection (or, if none, the current input line) and clear it in the
// shell. Returns false when there's nothing to cut (Ctrl+X falls through).
function cutCurrentInput(id) {
  const t = terminals.get(id);
  if (!t) return false;
  const sel = t.term.getSelection();
  const r = getInputRegion(t);
  const text = sel || (r && r.text);
  if (!text) return false;
  clipboardWrite(text);
  t.term.clearSelection();
  // Clear the shell's input line: Escape reverts the line in PSReadLine and
  // cmd.exe; readline (bash/zsh/ssh) uses Ctrl+E then Ctrl+U (to-end, kill-to-start).
  const sh = (t.shell || "").toLowerCase();
  const winShell = /power|pwsh|cmd/.test(sh);
  invoke("pty_write", { id, data: winShell ? "\x1b" : "\x05\x15" });
  toast("현재 명령줄 잘라냄");
  return true;
}

// Clear only the unsent AI composer draft. This is deliberately gated to a
// detected AI pane so the shortcut cannot erase a normal shell command line.
function clearAiComposer(id) {
  const t = terminals.get(id);
  if (!t || !t.aiMode) return false;
  try { t.term.clearSelection(); } catch {}
  hideAutocomplete();
  const isCodex = t.codexDetected || t.ctxSource === "codex";
  const data = isCodex ? "\x05" + "\x15".repeat(512) : "\x15";
  invoke("pty_write", { id, data });
  toast("AI 입력 전체를 지웠습니다.");
  return true;
}

function promptLines(t) {
  return t.marks
    .filter((m) => m.marker && !m.marker.isDisposed)
    .map((m) => m.marker.line)
    .sort((a, b) => a - b);
}

// Scroll to the previous / next prompt mark (Ctrl+Shift+↑/↓).
function jumpPrompt(dir) {
  const t = terminals.get(focusedPaneId);
  if (!t) return;
  const lines = promptLines(t);
  if (!lines.length) { toast("프롬프트 마크 없음 (bash·PowerShell에서 동작)"); return; }
  const view = t.term.buffer.active.viewportY;
  let target = null;
  if (dir < 0) { for (let i = lines.length - 1; i >= 0; i--) if (lines[i] < view) { target = lines[i]; break; } }
  else { for (const l of lines) if (l > view) { target = l; break; } }
  if (target != null) t.term.scrollToLine(target);
  else toast(dir < 0 ? "첫 프롬프트입니다" : "마지막 프롬프트입니다");
}

// Copy the command + output block visible at the top of the viewport.
function copyCommandBlock(id) {
  const t = terminals.get(id || focusedPaneId);
  if (!t) return false;
  const lines = promptLines(t);
  if (!lines.length) { toast("명령 블록 마크 없음 (bash·PowerShell에서 동작)"); return false; }
  const buf = t.term.buffer.active;
  const view = buf.viewportY;
  let start = lines[0];
  for (const l of lines) { if (l <= view) start = l; else break; }
  let end = buf.length - 1;
  for (const l of lines) if (l > start) { end = l - 1; break; }
  let text = "";
  for (let row = start; row <= end; row++) {
    const line = buf.getLine(row);
    if (line) text += line.translateToString(true) + "\n";
  }
  text = text.replace(/\n+$/, "");
  if (!text.trim()) { toast("빈 블록"); return false; }
  clipboardWrite(text);
  toast("명령 블록 복사됨 (" + (end - start + 1) + "줄)");
  return true;
}

// ── Command palette (Ctrl+Shift+P) ───────────────────────────────────────
function commandPaletteActions() {
  return [
    { name: "New terminal / 새 터미널", hint: "Ctrl+Shift+N", run: () => spawnNewTerminalTab() },
    { name: "Split pane horizontally / 가로 분할", hint: "Ctrl+Shift+D", run: () => splitPane("horizontal") },
    { name: "Split pane vertically / 세로 분할", hint: "Ctrl+Shift+E", run: () => splitPane("vertical") },
    { name: "Close pane / 패인 닫기", hint: "Ctrl+Shift+W", run: () => focusedPaneId && closePane(focusedPaneId) },
    { name: "Zoom / restore pane / 패인 최대화", hint: "Ctrl+Shift+Z", run: () => togglePaneZoom() },
    { name: "Search scrollback / 스크롤백 검색", hint: "Ctrl+Shift+F", run: () => openTermSearch() },
    { name: "Broadcast input to tab / 입력 브로드캐스트", hint: "Ctrl+Shift+B", run: () => toggleBroadcast() },
    { name: "Jump to previous prompt / 이전 프롬프트", hint: "Ctrl+Shift+↑", run: () => jumpPrompt(-1) },
    { name: "Jump to next prompt / 다음 프롬프트", hint: "Ctrl+Shift+↓", run: () => jumpPrompt(1) },
    { name: "Copy command output block / 명령 블록 복사", hint: "", run: () => copyCommandBlock() },
    { name: "Copy current command line / 현재 명령줄 복사", hint: "", run: () => copyCurrentInput() },
    { name: "Cut current command line / 현재 명령줄 잘라내기", hint: "Ctrl+X", run: () => cutCurrentInput(focusedPaneId) },
    { name: "Select current command line / 현재 명령줄 전체 선택", hint: "Ctrl+A", run: () => selectCurrentInput(focusedPaneId) },
    { name: "Clear AI draft / AI 입력 전체 지우기", hint: "Ctrl+Shift+Backspace", run: () => clearAiComposer(focusedPaneId) },
    { name: "New SSH connection / SSH 연결", hint: "", run: () => openSshModal() },
    ...(BROWSER_FEATURE ? [{ name: "Toggle browser panel / 브라우저 패널", hint: "", run: () => toggleBrowserEnabled() }] : []),
    { name: "Toggle light / dark theme / 테마 전환", hint: "", run: () => setTheme(currentThemeMode() === "dark" ? "light" : "dark") },
    { name: "Increase font size / 글자 크게", hint: "Ctrl +", run: () => adjustTerminalFontSize(1) },
    { name: "Decrease font size / 글자 작게", hint: "Ctrl -", run: () => adjustTerminalFontSize(-1) },
    { name: "Flip split orientation / 분할 방향 전환 (상하 ↔ 좌우)", hint: "Ctrl+Shift+O", run: () => flipSplitDirection() },
  ];
}

let paletteFiltered = [], paletteIndex = 0;
function initCommandPalette() {
  const input = document.getElementById("palette-input");
  const ov = document.getElementById("palette-overlay");
  if (!input || !ov) return;
  input.addEventListener("input", () => renderPalette(input.value));
  input.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.preventDefault(); closeCommandPalette(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); movePalette(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); movePalette(-1); }
    else if (e.key === "Enter") { e.preventDefault(); runPaletteSelection(); }
  });
  ov.addEventListener("mousedown", (e) => { if (e.target === ov) closeCommandPalette(); });
}
function openCommandPalette() {
  const ov = document.getElementById("palette-overlay");
  const input = document.getElementById("palette-input");
  if (!ov || !input) return;
  ov.classList.remove("hidden");
  input.value = "";
  renderPalette("");
  input.focus();
}
function closeCommandPalette() {
  document.getElementById("palette-overlay")?.classList.add("hidden");
  const t = terminals.get(focusedPaneId);
  if (t) try { t.term.focus(); } catch {}
}
function fuzzyScore(q, s) {
  if (!q) return 0;
  q = q.toLowerCase(); s = s.toLowerCase();
  let qi = 0, score = 0, streak = 0;
  for (let i = 0; i < s.length && qi < q.length; i++) {
    if (s[i] === q[qi]) { qi++; streak++; score += streak; } else streak = 0;
  }
  return qi === q.length ? score : -1;
}
function renderPalette(q) {
  const list = document.getElementById("palette-list");
  if (!list) return;
  const actions = commandPaletteActions();
  paletteFiltered = (q
    ? actions.map((a) => ({ a, s: fuzzyScore(q, a.name) })).filter((x) => x.s >= 0).sort((x, y) => y.s - x.s).map((x) => x.a)
    : actions);
  paletteIndex = 0;
  list.innerHTML = "";
  paletteFiltered.forEach((a, i) => {
    const li = document.createElement("li");
    li.className = "palette-item" + (i === 0 ? " sel" : "");
    li.innerHTML = `<span class="palette-name"></span>${a.hint ? `<span class="palette-hint">${esc(a.hint)}</span>` : ""}`;
    li.querySelector(".palette-name").textContent = a.name;
    li.addEventListener("mousemove", () => setPaletteIndex(i));
    li.addEventListener("click", () => { setPaletteIndex(i); runPaletteSelection(); });
    list.appendChild(li);
  });
  if (!paletteFiltered.length) list.innerHTML = `<li class="palette-empty">No matching command</li>`;
}
function setPaletteIndex(i) {
  paletteIndex = i;
  document.querySelectorAll("#palette-list .palette-item").forEach((el, idx) => el.classList.toggle("sel", idx === i));
}
function movePalette(d) {
  if (!paletteFiltered.length) return;
  setPaletteIndex((paletteIndex + d + paletteFiltered.length) % paletteFiltered.length);
  document.querySelectorAll("#palette-list .palette-item")[paletteIndex]?.scrollIntoView({ block: "nearest" });
}
function runPaletteSelection() {
  const a = paletteFiltered[paletteIndex];
  closeCommandPalette();
  if (a) { try { a.run(); } catch (e) { toast(String(e), true); } }
}

// ── Keyboard shortcuts help (toolbar ⌨ button) ───────────────────────────
const SHORTCUTS = [
  ["Panes & tabs / 패인·탭", [
    ["Ctrl+Shift+D", "Split horizontally / 가로 분할"],
    ["Ctrl+Shift+E", "Split vertically / 세로 분할"],
    ["Ctrl+Shift+W", "Close pane / 패인 닫기"],
    ["Ctrl+Shift+N", "New terminal / 새 터미널·탭"],
    ["Ctrl+Tab", "Next pane / 다음 패인"],
    ["Ctrl+Shift+Tab", "Previous pane / 이전 패인"],
    ["Alt + ← ↑ ↓ →", "Move focus between panes / 패인 간 이동"],
    ["Ctrl+PageUp / PageDown", "Previous / next tab / 이전·다음 탭 이동"],
    ["Ctrl+Shift+PageUp / PageDown", "Previous / next session across all tabs / 전체 탭에서 이전·다음 세션 이동"],
    ["Ctrl+Shift+Z", "Zoom / restore pane / 패인 최대화"],
    ["Ctrl + `", "Focus terminal / 터미널 포커스"],
  ]],
  ["Terminal tools / 터미널 도구", [
    ["Ctrl+Shift+P", "Command palette / 커맨드 팔레트"],
    ["Ctrl+Shift+F", "Search scrollback / 스크롤백 검색"],
    ["Ctrl+Shift+B", "Broadcast input to tab / 입력 브로드캐스트"],
    ["Ctrl+Shift+↑ / ↓", "Jump between prompts / 프롬프트 점프"],
    ["Ctrl + / Ctrl − / Ctrl 0", "Font size / 글자 크기"],
    ["Ctrl+Click", "Open link in browser / 링크 열기"],
  ]],
  ["Command line / 명령줄", [
    ["Ctrl+A", "Select the current input line / 입력줄 전체 선택"],
    ["Ctrl+C", "Copy selection (else interrupt) / 선택 복사 (없으면 중단)"],
    ["Ctrl+X", "Cut the current input line / 입력줄 잘라내기"],
    ["Ctrl+Shift+Backspace", "Clear Claude/Codex draft / AI 입력 전체 지우기"],
    ["Ctrl+V  ·  Shift+Insert", "Paste / 붙여넣기"],
    ["Home", "Beginning of line / 줄 맨 앞으로"],
  ]],
];
function initShortcutsHelp() {
  const btn = document.getElementById("btn-shortcuts");
  const ov = document.getElementById("shortcuts-overlay");
  const body = document.getElementById("shortcuts-body");
  if (!btn || !ov || !body) return;
  body.innerHTML = SHORTCUTS.map(([group, rows]) => `
    <div class="sc-group">
      <div class="sc-group-title">${esc(group)}</div>
      ${rows.map(([k, d]) => `<div class="sc-row"><kbd>${esc(k)}</kbd><span>${esc(d)}</span></div>`).join("")}
    </div>`).join("");
  btn.addEventListener("click", openShortcutsHelp);
  document.getElementById("shortcuts-close")?.addEventListener("click", closeShortcutsHelp);
  ov.addEventListener("mousedown", (e) => { if (e.target === ov) closeShortcutsHelp(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !ov.classList.contains("hidden")) closeShortcutsHelp(); });
}
function openShortcutsHelp() { document.getElementById("shortcuts-overlay")?.classList.remove("hidden"); }
function closeShortcutsHelp() {
  document.getElementById("shortcuts-overlay")?.classList.add("hidden");
  const t = terminals.get(focusedPaneId);
  if (t) try { t.term.focus(); } catch {}
}

// Resolve the user's default-shell preference into an identifier for the
// backend. Unset preference defaults to PowerShell ("powershell" → pwsh, or
// built-in powershell.exe when pwsh is absent); "bash" → undefined → Git Bash.
function getDefaultShellId() {
  // POSIX: use the user's system login shell; Windows shell preferences do not
  // apply on macOS or Linux. undefined → Rust new_default_prog.
  if (!IS_WINDOWS) return undefined;
  let pref = "powershell";
  try { pref = localStorage.getItem("mymux.defaultShell") || "powershell"; } catch {}
  if (pref === "powershell") return "powershell";
  if (pref === "cmd") return "cmd.exe";
  return undefined;
}

async function spawnTerminal(shell, cwd, sessionKey = null, program = null) {
  terminalWelcome.style.display = "none";

  const tabIdx = tabCounter++;
  const tabEl = document.createElement("div");
  tabEl.className = "terminal-instance active";

  const rootContainer = document.createElement("div");
  rootContainer.className = "pane-container horizontal";
  rootContainer.style.cssText = "flex:1 1 0;min-width:0;min-height:0;";
  tabEl.appendChild(rootContainer);
  terminalContainer.appendChild(tabEl);

  try {
    const launch = shell !== undefined ? shell : getDefaultShellId();
    const ptyId = await createPane(rootContainer, program?.command || launch, program?.args || null, cwd, sessionKey, program?.autoTeam);
    const label = terminals.get(ptyId)?.customName || (cwd ? baseName(cwd) : (shell || "Terminal"));
    tabs.set(tabIdx, {
      el: tabEl,
      rootEl: rootContainer,
      panes: [ptyId],
      label,
      session: { kind: "local", shell: shell || null, cwd: terminals.get(ptyId)?.cwd || cwd || null },
    });
    const ti0 = terminals.get(ptyId);
    if (ti0) {
      ti0.session = { kind: "local", shell: shell || null, cwd: ti0.cwd || cwd || null };
    }
    addTab(tabIdx, label);
    switchToTab(tabIdx);
    refreshSessionList();
    return ptyId;
  } catch (err) {
    toast("Failed: " + err, true);
    tabEl.remove();
    terminalWelcome.style.display = "";
  }
}

async function spawnNewTerminalTab() {
  if (browserTabActive) setBrowserView(false);
  if (viewerActive) setViewerView(false);
  await spawnTerminal();
}

// Reparenting a live pane (split/close/drag-retile/move-to-tab) detaches its
// .xterm-viewport, and the browser resets that element's scrollTop to 0. xterm
// hears the stray scroll event and believes the user scrolled up, so every
// later bottom-pin check — refitAllPanes' wasAtBottom, xterm's own
// follow-output — sees "not at bottom". Net effect: shrink a long session by
// splitting it and the viewport freezes on the old content region, the last
// lines (prompt included) hidden below the fold. Capture who sat at the bottom
// BEFORE the DOM move; the returned repin re-scrolls them now and on the next
// two frames (the reset event lands within the first frame, and the post-move
// refit runs a frame later — cover both sides).
function captureBottomPins() {
  const pinned = [];
  for (const [id, t] of terminals) {
    try {
      const buf = t.term.buffer.active;
      if (buf.viewportY >= buf.baseY) pinned.push(id);
    } catch {}
  }
  const apply = () => {
    for (const id of pinned) {
      const t = terminals.get(id);
      if (t) try { t.term.scrollToBottom(); } catch {}
    }
  };
  return () => {
    apply();
    requestAnimationFrame(() => { apply(); requestAnimationFrame(apply); });
  };
}

// A pane can arrive here with an old flex value from a divider drag or a
// re-tile. Normalize every new split branch before xterm measures it so the
// branch cannot retain an intrinsic min-content width/height or cover its
// sibling during the first layout pass. Also clears the width/height pins
// equalizeActiveTabSplits writes: an explicit width:0 survives into a
// column (stacked) container and beats align-items:stretch, collapsing that
// pane into a zero-width strip stuck at the left edge — invisible top pane
// right after a split-down. Same for a stale height:0 in a row container.
function normalizeSplitChildren(container) {
  if (!container || !container.children) return;
  container.style.flex = "1 1 0";
  container.style.minWidth = "0";
  container.style.minHeight = "0";
  for (const child of [...container.children]) {
    if (child.classList.contains("pane-divider")) continue;
    child.style.flex = "1 1 0";
    child.style.minWidth = "0";
    child.style.minHeight = "0";
    child.style.width = "";     // equalize pins — must not leak across axes
    child.style.height = "";
    child.style.maxWidth = "";
    child.style.maxHeight = "";
  }
}

function splitChildrenHaveSpace(container) {
  if (!container || !container.isConnected) return false;
  const containerRect = container.getBoundingClientRect();
  if (containerRect.width <= 1 || containerRect.height <= 1) return false;
  const axis = container.classList.contains("vertical") ? "height" : "width";
  const children = [...container.children].filter((child) =>
    !child.classList.contains("pane-divider"));
  return children.length >= 2 && children.every((child) =>
    child.getBoundingClientRect()[axis] > 1);
}

// WebView2 can expose the new flex tree over several layout frames while
// fonts and the window/DPI scale are settling. Refit only after both branches
// have a real rectangle, so xterm never measures a transient 0x0 pane.
function settleSplitLayout(container) {
  return new Promise((resolve) => {
    let attempts = 0;
    const settle = () => {
      normalizeSplitChildren(container);
      if (splitChildrenHaveSpace(container) || attempts++ >= 8) {
        refitAllPanes(true);
        resolve();
        return;
      }
      requestAnimationFrame(settle);
    };
    requestAnimationFrame(settle);
  });
}

// Give a pane (or subtree) back the full space of the split it just left.
// Assigning `style.cssText` here would also wipe inline styles the element set
// for ITSELF, so clear exactly the sizing that splitting/equalizing wrote and
// nothing else.
function resetSplitChildSizing(el) {
  if (!el || !el.style) return;
  el.style.flex = "1 1 0";
  el.style.minWidth = "0";
  el.style.minHeight = "0";
  el.style.width = "";           // equalizeActiveTabSplits pins width/height
  el.style.height = "";          // to 0 so flex-basis wins — undo that here
  el.style.maxWidth = "";
  el.style.maxHeight = "";
}

// Tidy the split container a pane was just removed from. Only DIRECT children
// are touched: a `querySelector(".pane-divider")` lookup can match a nested
// split's divider and strip the wrong one. With two or more panes left the
// container stays and its dividers are re-laid; with exactly one left the
// container is unwrapped — except when it is the tab root, which owns the
// tab's layout and must not be replaced.
function collapseSplitContainer(container, tab) {
  if (!container) return;
  const isDivider = (el) => el.classList && el.classList.contains("pane-divider");
  for (const el of [...container.children]) if (isDivider(el)) el.remove();
  const survivors = [...container.children];
  if (!survivors.length) return;

  if (survivors.length > 1) {
    // Still a real split. A container can hold three or more panes (a
    // drag-to-tab move appends into the root, and restored trees keep whatever
    // was saved), and unwrapping one of those would drop every sibling but the
    // first — their terminals would vanish from screen while still open.
    const dir = container.classList.contains("vertical") ? "vertical" : "horizontal";
    for (let i = survivors.length - 1; i > 0; i--) {
      const divider = document.createElement("div");
      divider.className = "pane-divider";
      container.insertBefore(divider, survivors[i]);
      setupDividerDrag(divider, container, dir);
    }
    return;
  }

  const remaining = survivors[0];
  if (container.parentElement && container !== (tab && tab.rootEl)) {
    container.parentElement.replaceChild(remaining, container);
  }
  resetSplitChildSizing(remaining);
}

// Split the focused pane
let splitInProgress = false;

async function splitPane(direction, cwd) {
  if (!focusedPaneId || splitInProgress) return;
  splitInProgress = true;
  clearPaneZoom(); // layout is about to change — drop any zoom overlay first
  const tInfo = terminals.get(focusedPaneId);
  if (!tInfo) { splitInProgress = false; return; }

  const currentTab = findTabForPane(focusedPaneId);
  if (!currentTab) { splitInProgress = false; return; }

  const paneEl = tInfo.paneEl;
  const parent = paneEl.parentElement;

  // Create a new split container
  const splitContainer = document.createElement("div");
  splitContainer.className = `pane-container ${direction}`;
  splitContainer.style.cssText = "flex:1 1 0;min-width:0;min-height:0;";

  // Move existing pane into split (scroll pin captured first — see
  // captureBottomPins for why reparenting breaks bottom-follow).
  const repin = captureBottomPins();
  parent.replaceChild(splitContainer, paneEl);
  splitContainer.appendChild(paneEl);
  repin();

  // Add divider
  const divider = document.createElement("div");
  divider.className = "pane-divider";
  splitContainer.appendChild(divider);
  setupDividerDrag(divider, splitContainer, direction);
  // Normalize before async pane creation starts; otherwise a stale divider
  // ratio can collapse the existing pane while the new pane is measured.
  normalizeSplitChildren(splitContainer);

  // Create new pane
  try {
    const splitShell = getDefaultShellId();
    const newPtyId = await createPane(splitContainer, splitShell, null, cwd);
    // Keep both branches shrinkable while the new xterm is being measured.
    // Without an explicit zero basis, its intrinsic viewport can temporarily
    // cover the existing branch during the first layout pass.
    await settleSplitLayout(splitContainer);
    currentTab.panes.push(newPtyId);
    // A split nests the new pane, so appending is not necessarily where it
    // ended up on screen. Re-derive so the list matches the layout.
    syncTabPaneOrder(currentTab);
    const nti = terminals.get(newPtyId);
    if (nti) nti.session = { kind: "local", shell: splitShell || null, cwd: nti.cwd || cwd || null };
    refreshSessionList();

    // Refit all panes in this tab, then re-assert the bottom pin — the spawn
    // spans several frames, past the repin scheduled at the DOM move.
    repin();
    return newPtyId;
  } catch (err) {
    toast("Split failed: " + err, true);
  } finally {
    splitInProgress = false;
  }
}

function setupDividerDrag(divider, container, direction) {
  let dragging = false;

  divider.addEventListener("mousedown", (e) => {
    dragging = true;
    divider.classList.add("dragging");
    e.preventDefault();

    const rect = container.getBoundingClientRect();
    const children = Array.from(container.children).filter((c) => !c.classList.contains("pane-divider"));
    // Read orientation live from the container so flip-direction keeps drag correct.
    const horizontal = container.classList.contains("horizontal");

    const onMove = (e) => {
      if (!dragging) return;
      let ratio;
      if (horizontal) {
        ratio = (e.clientX - rect.left) / rect.width;
      } else {
        ratio = (e.clientY - rect.top) / rect.height;
      }
      ratio = Math.max(0.15, Math.min(0.85, ratio));
      if (children[0]) children[0].style.flex = `${ratio}`;
      if (children[1]) children[1].style.flex = `${1 - ratio}`;
      refitAllPanes();
    };

    const onUp = () => {
      dragging = false;
      divider.classList.remove("dragging");
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
      refitAllPanes();
    };

    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
  });
}

// Flip the focused pane's split between side-by-side (horizontal) and stacked
// (vertical) — a quick "상하 ↔ 좌우" toggle without drag-retiling. The divider
// reads its orientation live from the container, so no re-wiring is needed.
function flipSplitDirection() {
  const t = terminals.get(focusedPaneId);
  if (!t || !t.paneEl) return;
  const c = t.paneEl.parentElement;
  if (!c || !c.classList || !c.classList.contains("pane-container")) return;
  const kids = [...c.children].filter((x) => !x.classList.contains("pane-divider"));
  if (kids.length < 2) { toast("이 패인은 분할되어 있지 않아요 — 먼저 분할하세요"); return; }
  const toVertical = c.classList.contains("horizontal");
  c.classList.toggle("horizontal", !toVertical);
  c.classList.toggle("vertical", toVertical);
  // The axis changed: an equalize pin for the old axis (width:0 in a row,
  // height:0 in a column) would collapse every pane against the new axis.
  // Clear the pins but keep each pane's flex ratio.
  for (const kid of kids) {
    kid.style.width = "";
    kid.style.height = "";
    kid.style.maxWidth = "";
    kid.style.maxHeight = "";
  }
  refitAllPanes();
  saveSessionNow();
}

// Make every matching split container in the active tab evenly sized. Splits
// are a nested binary tree ([A, [B, C]] for three columns), so a plain
// flex:1 per child would give A half and B/C a quarter each. Instead each
// child is weighted by how many leaf pane "tracks" it spans along the
// equalized axis, which makes every track come out the same size while
// perpendicular splits (each column's own stack) stay independent.
function equalizeActiveTabSplits(direction) {
  const tab = activeTabIdx == null ? null : tabs.get(activeTabIdx);
  const root = tab && tab.rootEl;
  if (!root || !root.classList) {
    toast("No active session tab / 활성 세션 탭이 없습니다.", true);
    return 0;
  }

  const wantedDirection = direction === "vertical" ? "column" : "row";

  // Leaf tracks an element spans along the equalized axis: same-direction
  // containers add their children up, perpendicular containers are as wide
  // (tall) as their widest child, and a leaf pane is a single track.
  const countTracks = (el) => {
    if (!el.classList || !el.classList.contains("pane-container")) return 1;
    const kids = [...el.children].filter((c) => !c.classList.contains("pane-divider"));
    if (!kids.length) return 1;
    const counts = kids.map(countTracks);
    return getComputedStyle(el).flexDirection === wantedDirection
      ? counts.reduce((a, b) => a + b, 0)
      : Math.max(...counts);
  };

  const containers = [];
  const allContainers = [root, ...root.querySelectorAll(".pane-container")];
  for (const container of allContainers) {
    if (getComputedStyle(container).flexDirection === wantedDirection) containers.push(container);
  }

  let changed = 0;
  const row = wantedDirection === "row";
  for (const container of containers) {
    const children = [...container.children].filter((child) => !child.classList.contains("pane-divider"));
    if (children.length < 2) continue;
    children.forEach((child) => {
      // Zero-basis flex so intrinsic terminal/content size cannot push the
      // split off its target ratio; grow by spanned track count (see above).
      child.style.flex = `${countTracks(child)} 1 0px`;
      if (row) {
        child.style.minWidth = "0";
        child.style.width = "0";
        child.style.maxWidth = "none";
      } else {
        child.style.minHeight = "0";
        child.style.height = "0";
        child.style.maxHeight = "none";
      }
    });
    changed++;
  }

  if (!changed) {
    const label = direction === "vertical" ? "vertical split / 세로 분할" : "horizontal split / 가로 분할";
    toast(`No matching ${label} found / 일치하는 분할이 없습니다.`, true);
    return 0;
  }

  clearPaneZoom();
  refitAllPanes();
  requestAnimationFrame(() => refitAllPanes());
  saveSessionNow();
  toast(direction === "vertical"
    ? "Vertical split heights equalized / 세로 분할 높이를 동일하게 맞췄습니다."
    : "Horizontal split widths equalized / 가로 분할 너비를 동일하게 맞췄습니다.");
  return changed;
}

function closePane(ptyId) {
  const tInfo = terminals.get(ptyId);
  if (!tInfo) return;
  voiceDropIfTarget(ptyId);
  if (memoPopover && Number(memoPopover.dataset.ptyId) === ptyId) closeMemoPopover();
  clearPaneZoom(); // layout is about to change — drop any zoom overlay first

  const tab = findTabForPane(ptyId);
  if (!tab) return;

  // If only one pane in tab, close the whole tab
  if (tab.panes.length <= 1) {
    closeTab(tab.tabIdx);
    return;
  }

  // Remove pane from DOM
  const paneEl = tInfo.paneEl;
  const splitContainer = paneEl.parentElement;

  detachPaneSftp(ptyId);
  invoke("pty_close", { id: ptyId });
  tInfo.term.dispose();
  paneEl.remove();
  terminals.delete(ptyId);
  tab.panes = tab.panes.filter((p) => p !== ptyId);

  // Collapse the split this pane left behind — that reparents the surviving
  // pane/subtree, so preserve its bottom pin.
  const repin = captureBottomPins();
  collapseSplitContainer(splitContainer, tab);

  // Focus another pane
  if (tab.panes.length > 0) {
    setFocusedPane(tab.panes[0]);
  }
  refreshSessionList();
  refitAllPanes();
  repin();
}

// A PTY that hit EOF — the shell process exited (`exit`, an SSH drop, a crash).
// The read loop calls this so the dead session doesn't linger frozen on screen;
// tearing it down is exactly a manual pane close (unwrap the split, close the
// tab if it was the last pane). Historically this was CALLED from the read loop
// but never DEFINED, so the ReferenceError was swallowed by that loop's catch
// and exited panes were left on screen until manually closed.
function closeTerminal(ptyId) {
  closePane(ptyId);
}

function findTabForPane(ptyId) {
  for (const [idx, tab] of tabs) {
    if (tab.panes.includes(ptyId)) {
      tab.tabIdx = idx;
      return tab;
    }
  }
  return null;
}

// Move a pane (session) from its current tab into another tab (drag in the list).
// Move a pane into another tab. `dropTargetId` is the session it was dropped
// onto, which decides where in that tab's layout it lands; dropping on the tab
// header instead leaves it null and the pane goes to the end as before.
function movePaneToTab(ptyId, targetTabIdx, dropTargetId = null, after = true) {
  const srcTab = findTabForPane(ptyId);
  const dstTab = tabs.get(targetTabIdx);
  if (!srcTab || !dstTab || srcTab.tabIdx === targetTabIdx) return;
  clearPaneZoom(); // layout is about to change — drop any zoom overlay first
  const t = terminals.get(ptyId);
  if (!t || !dstTab.rootEl) return;
  const leaf = t.paneEl;

  try {
    // Detach from the source tree (collapses now-empty split containers).
    // Both the moved leaf and collapsed siblings get reparented — keep pins.
    const repin = captureBottomPins();
    detachAndCollapse(leaf, srcTab);
    srcTab.panes = srcTab.panes.filter((p) => p !== ptyId);

    const dstRoot = dstTab.rootEl;
    const dropTarget =
      dropTargetId != null && dstTab.panes.includes(dropTargetId)
        ? terminals.get(dropTargetId)
        : null;
    const placed =
      !!dropTarget && insertLeafBeside(leaf, dropTarget.paneEl, after);
    if (!placed) {
      // Append into the destination root as a new split column/row.
      // The arriving leaf may carry an equalize width/height pin from its
      // old tab — clear it or it collapses to a strip in the new layout.
      resetSplitChildSizing(leaf);
      if (dstRoot.children.length > 0) {
        const vertical = dstRoot.classList.contains("vertical");
        const divider = document.createElement("div");
        divider.className = "pane-divider";
        dstRoot.appendChild(divider);
        setupDividerDrag(divider, dstRoot, vertical ? "vertical" : "horizontal");
      }
      leaf.style.flex = "1";
      dstRoot.appendChild(leaf);
    }
    dstTab.panes.push(ptyId);
    syncTabPaneOrder(dstTab);

    // Close the source tab if it has no panes left (and tell the user).
    const srcEmptied = srcTab.panes.length === 0;
    const srcLabel = srcTab.label || `Tab ${srcTab.tabIdx + 1}`;
    if (srcEmptied) closeTab(srcTab.tabIdx);

    switchToTab(targetTabIdx);
    setFocusedPane(ptyId);
    refreshSessionList();
    // Re-assert the pin synchronously now that the leaf is reparented AND
    // visible (switchToTab) — without this, the pane paints one frame of old
    // scrollback before the rAF apply snaps it to the bottom. Then re-confirm
    // after the refit, which spans the next frame.
    repin();
    requestAnimationFrame(() => { refitAllPanes(); repin(); });
    if (srcEmptied) toast(`Closed the '${srcLabel}' tab — it was the last session`);
  } catch (e) {
    toast("탭이동 오류: " + (e && e.message), true);
    console.error("movePaneToTab failed", e);
  }
}

// NOTE: resize used to leave a stale wrapped prompt + a cursor parked left of
// the "$" in bash panes. Post-resize PTY "nudges" (cols-1→cols, rows+1→rows)
// were tried here and made it WORSE: every extra SIGWINCH re-triggers
// readline's buggy wrapped-prompt redisplay (stale cursor-up math + \b
// overcorrection by the invisible color escapes — captured with
// examples/conpty_probe.rs). The real fix is in mymux_bashrc(): the directory
// lives outside PS1, so the prompt readline redraws can never wrap.

// Refit panes to their container. By default a pane whose pixel size hasn't
// actually changed is skipped: refitting an unchanged pane reflows xterm (which
// pulls scrollback up — the content visibly "jumps") and fires a needless
// SIGWINCH that makes idle shells redraw. The active/streaming pane stays
// bottom-pinned so it looks fine, which is why only idle panes appeared to jump.
// `force` (e.g. font-size change) bypasses the size cache.
function refitAllPanes(force = false) {
  for (const [id, t] of terminals) {
    try {
      const host = (t.term.element && t.term.element.parentElement) || t.paneEl;
      const w = host ? host.clientWidth : 0;
      const h = host ? host.clientHeight : 0;
      if (w === 0 || h === 0) continue;                       // hidden/transient: never fit to 0
      if (!force && w === t._fitW && h === t._fitH) {
        // Pixel size unchanged, so no reflow is needed. But the PTY's grid can
        // still have drifted out of sync with xterm — a transient bad fit, a
        // dropped pty_resize, or focus being stolen while backgrounded. A
        // desynced winsize is exactly what makes a TUI's wrapped lines lose
        // their indent and collapse to column 0 ("줄바꿈이 앞으로 붙는" 증상):
        // the program wraps for the PTY's width but xterm renders a narrower
        // grid, so the overflow rewraps at column 0. Reconcile cheaply — no
        // fit() means no reflow and no content jump — by just re-notifying the
        // backend when the live grid differs from what it last received.
        if (t.term.cols !== t._fitCols || t.term.rows !== t._fitRows) {
          t._fitCols = t.term.cols;
          t._fitRows = t.term.rows;
          invoke("pty_resize", { id, cols: t.term.cols, rows: t.term.rows });
        }
        continue;
      }
      t._fitW = w;
      t._fitH = h;

      // Keep bottom-pinned panes pinned across the reflow; leave others put.
      const buf = t.term.buffer.active;
      const wasAtBottom = buf.viewportY >= buf.baseY;

      t.fitAddon.fit();

      if (wasAtBottom) { try { t.term.scrollToBottom(); } catch {} }

      // Only notify the backend when the grid actually changed (a no-op resize
      // still delivers SIGWINCH and makes the shell redraw).
      if (t.term.cols !== t._fitCols || t.term.rows !== t._fitRows) {
        t._fitCols = t.term.cols;
        t._fitRows = t.term.rows;
        invoke("pty_resize", { id, cols: t.term.cols, rows: t.term.rows });
      }
    } catch {}
  }
}

// Terminal font size (Ctrl +/-/0), applied to all panes and persisted.
// Force every open terminal to re-measure its character cell. xterm caches the
// cell size at open() time; if the embedded font wasn't fully applied yet — the
// case for the FIRST session created at startup — that cached metric is stale
// and the prompt cursor lands a few columns left of the "$". Toggling fontSize
// re-runs the measurement (the same path Ctrl +/- uses), then we repaint+re-grid.
function remeasureFontCells() {
  for (const [, t] of terminals) {
    try {
      const fs = t.term.options.fontSize;
      t.term.options.fontSize = fs + 1; // change → triggers a cell re-measure
      t.term.options.fontSize = fs;     // restore → re-measures with the real font
      if (t.term.clearTextureAtlas) t.term.clearTextureAtlas();
    } catch {}
  }
  refitAllPanes(true);
}
function setTerminalFontSize(size) {
  terminalFontSize = Math.max(8, Math.min(40, size));
  try { localStorage.setItem("mymux.termFontSize", String(terminalFontSize)); } catch {}
  for (const [, t] of terminals) {
    try {
      t.term.options.fontSize = terminalFontSize;
      t.term.options.letterSpacing = effectiveLetterSpacing(); // keep tracking across zoom
    } catch {}
  }
  refitAllPanes(true); // font change keeps pixel size but must re-grid every pane
}
function adjustTerminalFontSize(delta) {
  setTerminalFontSize(terminalFontSize + delta);
}
function setTerminalFontFamily(key) {
  if (!Object.prototype.hasOwnProperty.call(TERMINAL_FONT_FAMILIES, key)) return;
  terminalFontKey = key;
  try { localStorage.setItem(TERMINAL_FONT_KEY, terminalFontKey); } catch {}
  for (const [, t] of terminals) {
    try { t.term.options.fontFamily = terminalFontFamily(); } catch {}
  }
  // A family change alters cell width even though every pane keeps the same
  // pixel bounds. Force xterm to measure again, clear its glyph atlas, and refit
  // both existing panes and their backend PTY grids immediately.
  remeasureFontCells();
  const select = document.getElementById("terminal-font");
  const label = select?.selectedOptions?.[0]?.textContent || key;
  toast("터미널 글꼴: " + label);
}
// Letter spacing (자간) — persisted ratio of font size, applied to every pane.
// Mirrors setTerminalFontSize; a wider cell means fewer cols, so re-grid + refit.
function setLetterSpacingRatio(ratio) {
  letterSpacingRatio = Math.max(0, Math.min(0.4, Math.round(ratio * 1000) / 1000));
  try { localStorage.setItem("mymux.termLetterSpacing", String(letterSpacingRatio)); } catch {}
  for (const [, t] of terminals) {
    try { t.term.options.letterSpacing = effectiveLetterSpacing(); } catch {}
  }
  refitAllPanes(true);
}
function adjustLetterSpacing(delta) {
  setLetterSpacingRatio(letterSpacingRatio + delta);
}

// Cycle focus through the active tab's panes in reading order
// (top-to-bottom rows, left-to-right within a row). dir: +1 next, -1 prev.
function focusNextPane(dir) {
  if (activeTabIdx == null || browserTabActive) return;
  const tab = tabs.get(activeTabIdx);
  if (!tab || !tab.panes || tab.panes.length < 2) return;
  const ordered = tab.panes
    .map((id) => ({ id, t: terminals.get(id) }))
    .filter((p) => p.t && p.t.paneEl)
    .map((p) => ({ id: p.id, r: p.t.paneEl.getBoundingClientRect() }))
    .sort((a, b) => (Math.abs(a.r.top - b.r.top) > 5 ? a.r.top - b.r.top : a.r.left - b.r.left));
  const ids = ordered.map((p) => p.id);
  let idx = ids.indexOf(focusedPaneId);
  if (idx < 0) idx = 0;
  const next = (idx + dir + ids.length) % ids.length;
  setFocusedPane(ids[next]);
}

// ── Pane drag-to-rearrange ──
function computeDropPosition(leaf, e) {
  const r = leaf.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width;
  const y = (e.clientY - r.top) / r.height;
  const d = { top: y, bottom: 1 - y, left: x, right: 1 - x };
  let pos = "top", min = d.top;
  for (const k of ["bottom", "left", "right"]) {
    if (d[k] < min) { min = d[k]; pos = k; }
  }
  return pos;
}

function getDropIndicator() {
  let ind = document.getElementById("drop-indicator");
  if (!ind) {
    ind = document.createElement("div");
    ind.id = "drop-indicator";
    document.body.appendChild(ind);
  }
  return ind;
}
function showDropIndicator(leaf, position) {
  const ind = getDropIndicator();
  const r = leaf.getBoundingClientRect();
  let left = r.left, top = r.top, width = r.width, height = r.height;
  if (position === "top") height = r.height / 2;
  else if (position === "bottom") { top = r.top + r.height / 2; height = r.height / 2; }
  else if (position === "left") width = r.width / 2;
  else if (position === "right") { left = r.left + r.width / 2; width = r.width / 2; }
  ind.style.display = "block";
  ind.style.left = left + "px";
  ind.style.top = top + "px";
  ind.style.width = width + "px";
  ind.style.height = height + "px";
}
function hideDropIndicator() {
  const ind = document.getElementById("drop-indicator");
  if (ind) ind.style.display = "none";
}

// A drag that actually moved is followed by a `click` on whatever it started
// from. The session list uses that click to focus a session, so it has to be
// able to tell a click apart from the tail of a drag. Cleared on the next
// mousedown as well, so a drag that ends off any row cannot swallow a later
// click.
let paneDragEndedWithMove = false;
function consumePaneDragClick() {
  const wasDrag = paneDragEndedWithMove;
  paneDragEndedWithMove = false;
  return wasDrag;
}

function startPaneDrag(srcId, startEvent) {
  startEvent.preventDefault();
  paneDragEndedWithMove = false;
  let dragging = false;
  let curTarget = null;
  let curPos = null;
  let curTabIdx = null;
  let curDropTargetId = null;
  let curReorderId = null;
  let curDropAfter = true;
  const clearTabHighlight = () => {
    document.querySelectorAll("#terminal-tabs .tab.drop-target").forEach((el) => el.classList.remove("drop-target"));
  };
  const onMove = (e) => {
    if (!dragging) {
      if (Math.abs(e.clientX - startEvent.clientX) + Math.abs(e.clientY - startEvent.clientY) < 5) return;
      dragging = true;
      document.body.style.cursor = "grabbing";
      document.body.style.userSelect = "none";
    }
    // 1) Hovering a top tab header → move the session to that tab on drop.
    const tabEl = (() => {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      return el && el.closest ? el.closest("#terminal-tabs .tab[data-id]") : null;
    })();
    if (tabEl) {
      const targetIdx = Number(tabEl.dataset.id);
      const srcTab = findTabForPane(srcId);
      if (srcTab && targetIdx !== srcTab.tabIdx && tabs.has(targetIdx)) {
        curTarget = null;
        curDropTargetId = null;
        curReorderId = null;
        curTabIdx = targetIdx;
        hideDropIndicator();
        clearTabHighlight();
        tabEl.classList.add("drop-target");
        return;
      }
    }
    clearTabHighlight();
    curTabIdx = null;
    curDropTargetId = null;
    curReorderId = null;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    // 2) Hovering a session-list row → move into that tab, or, when the row
    //    belongs to the dragged pane's own tab, reorder within it.
    //    An agent row counts as its own session: those rows sit between the
    //    session rows, and a drop aimed at a session should not fall through
    //    just because it landed on one of that session's agents.
    const agentRow = el && el.closest ? el.closest(".session-agent[data-owner-pty]") : null;
    const sessRow = agentRow
      ? sessionListEl.querySelector(`.session-item[data-pty-id="${agentRow.dataset.ownerPty}"]`)
      : (el && el.closest ? el.closest(".session-item[data-pty-id]") : null);
    const sessGroup = el && el.closest ? el.closest(".session-group") : null;
    if (sessRow) {
      const targetPty = Number(sessRow.dataset.ptyId);
      const dstTab = Number.isFinite(targetPty) ? findTabForPane(targetPty) : null;
      const srcTab = findTabForPane(srcId);
      if (dstTab && srcTab && targetPty !== srcId) {
        curTarget = null;
        curPos = null;
        const rect = sessRow.getBoundingClientRect();
        curDropAfter = (e.clientY - rect.top) > rect.height / 2;
        if (dstTab.tabIdx === srcTab.tabIdx) {
          curReorderId = targetPty;
        } else {
          curTabIdx = dstTab.tabIdx;
          curDropTargetId = targetPty;
        }
        sessRow.classList.toggle("drop-below", curDropAfter);
        sessRow.classList.toggle("drop-above", !curDropAfter);
        hideDropIndicator();
        return;
      }
      sessRow.classList.remove("drop-above", "drop-below");
    }
    document.querySelectorAll(".session-item.drop-above,.session-item.drop-below").forEach((row) => {
      if (row !== sessRow) row.classList.remove("drop-above", "drop-below");
    });
    if (!sessRow && sessGroup) {
      const groupTabIdx = Number(sessGroup.dataset.tabIdx);
      const srcTab = findTabForPane(srcId);
      if (Number.isFinite(groupTabIdx) && tabs.has(groupTabIdx) && srcTab && groupTabIdx !== srcTab.tabIdx) {
        curTarget = null;
        curPos = null;
        curDropTargetId = null;
        curTabIdx = groupTabIdx;
        sessGroup.classList.add("drop-target");
        hideDropIndicator();
        return;
      }
    }
    document.querySelectorAll(".session-group.drop-target").forEach((g) => {
      if (g !== sessGroup) g.classList.remove("drop-target");
    });
    const leaf = el && el.closest ? el.closest(".pane-leaf") : null;
    const tid = leaf && leaf.dataset && leaf.dataset.ptyId ? Number(leaf.dataset.ptyId) : null;
    if (leaf && tid && tid !== srcId && terminals.has(tid)) {
      curTarget = tid;
      curPos = computeDropPosition(leaf, e);
      showDropIndicator(leaf, curPos);
    } else {
      curTarget = null;
      hideDropIndicator();
    }
  };
  const onUp = () => {
    document.removeEventListener("mousemove", onMove);
    document.removeEventListener("mouseup", onUp);
    document.body.style.cursor = "";
    document.body.style.userSelect = "";
    hideDropIndicator();
    clearTabHighlight();
    document.querySelectorAll(".session-item.drop-above,.session-item.drop-below,.session-group.drop-target").forEach((row) => row.classList.remove("drop-above", "drop-below", "drop-target"));
    if (!dragging) return;
    // Tell the session list's click handler that this was a drag, not a click.
    paneDragEndedWithMove = true;
    // Dropped on another tab's header / session-list row / group → move there.
    if (curTabIdx != null) {
      const srcTab = findTabForPane(srcId);
      if (srcTab && srcTab.tabIdx !== curTabIdx) movePaneToTab(srcId, curTabIdx, curDropTargetId, curDropAfter);
      return;
    }
    // Dropped on a session row of its own tab → reorder inside that tab. Which
    // half of the row took the drop decides whether it lands before or after.
    if (curReorderId != null) {
      const srcTab = findTabForPane(srcId);
      if (srcTab) reorderSessionWithin(srcTab, srcId, curReorderId, curDropAfter);
      return;
    }
    if (curTarget != null) movePane(srcId, curTarget, curPos);
  };
  document.addEventListener("mousemove", onMove);
  document.addEventListener("mouseup", onUp);
}

// Detach a pane-leaf from its split container and collapse the leftover
// single-child container (mirrors closePane's cleanup).
function detachAndCollapse(leaf, tab) {
  const container = leaf.parentElement;
  leaf.remove();
  collapseSplitContainer(container, tab);
}

// Pane ids in the order they appear on screen. `tab.panes` drives the session
// list, so deriving it from the layout is what keeps the list from claiming an
// order the panes do not have.
function panesInLayoutOrder(tab) {
  if (!tab || !tab.rootEl) return tab && tab.panes ? [...tab.panes] : [];
  const onScreen = [...tab.rootEl.querySelectorAll(".pane-leaf")]
    .map((el) => Number(el.dataset.ptyId))
    .filter((id) => terminals.has(id));
  // A pane that is somehow not under this root still belongs to the tab —
  // keep it rather than dropping it out of the list entirely.
  const missing = (tab.panes || []).filter((id) => terminals.has(id) && !onScreen.includes(id));
  return [...onScreen, ...missing];
}
function syncTabPaneOrder(tab) {
  if (tab) tab.panes = panesInLayoutOrder(tab);
}

// Place `leaf` next to `targetLeaf`, matching how that part of the layout is
// already arranged.
//
// A vertical stack takes the arrival as a flat sibling at the drop point, so
// every pane keeps an equal share — nesting there would halve just the pane
// that was dropped on. A horizontal row has no "between" that reads as the
// drop position, so the dropped-on pane splits and the arrival goes
// underneath it. Either way the session's place in the list is its place on
// screen. Returns false when there is nothing to attach to.
function insertLeafBeside(leaf, targetLeaf, after) {
  const parent = targetLeaf && targetLeaf.parentElement;
  if (!parent || leaf === targetLeaf) return false;
  leaf.style.flex = "1 1 0";
  // The arrival always lands in a column (stacked) container — either the
  // parent already is one or a new one is built below. A stale equalize
  // width pin would collapse it to a left-edge strip, so drop the cross-axis
  // pin (main-axis height pins are left alone).
  leaf.style.width = "";
  leaf.style.maxWidth = "";
  const divider = document.createElement("div");
  divider.className = "pane-divider";

  if (parent.classList.contains("vertical")) {
    if (after) {
      parent.insertBefore(leaf, targetLeaf.nextSibling);
      parent.insertBefore(divider, leaf);
    } else {
      parent.insertBefore(leaf, targetLeaf);
      parent.insertBefore(divider, targetLeaf);
    }
    setupDividerDrag(divider, parent, "vertical");
    normalizeSplitChildren(parent);
    return true;
  }

  const split = document.createElement("div");
  split.className = "pane-container vertical";
  split.style.cssText = "flex:1 1 0;min-width:0;min-height:0;";
  parent.replaceChild(split, targetLeaf);
  targetLeaf.style.flex = "1 1 0";
  if (after) split.append(targetLeaf, divider, leaf);
  else split.append(leaf, divider, targetLeaf);
  setupDividerDrag(divider, split, "vertical");
  normalizeSplitChildren(split);
  return true;
}

// Move `srcId` next to `targetId` on the given side (top/bottom/left/right),
// within the same tab.
function movePane(srcId, targetId, position) {
  if (srcId === targetId) return;
  const src = terminals.get(srcId);
  const target = terminals.get(targetId);
  if (!src || !target) return;
  clearPaneZoom(); // layout is about to change — drop any zoom overlay first
  const tab = findTabForPane(targetId);
  if (!tab || !tab.panes.includes(srcId)) return; // same-tab moves only

  const srcLeaf = src.paneEl;
  const targetLeaf = target.paneEl;

  // Re-tiling reparents both leaves (and any collapsed sibling) — keep pins.
  const repin = captureBottomPins();
  detachAndCollapse(srcLeaf, tab);

  const parent = targetLeaf.parentElement;
  if (!parent) return;

  const vertical = position === "top" || position === "bottom";
  const before = position === "top" || position === "left";

  const split = document.createElement("div");
  split.className = `pane-container ${vertical ? "vertical" : "horizontal"}`;
  split.style.cssText = "flex:1 1 0;min-width:0;min-height:0;";
  parent.replaceChild(split, targetLeaf);

  const divider = document.createElement("div");
  divider.className = "pane-divider";
  srcLeaf.style.flex = "1 1 0";
  targetLeaf.style.flex = "1 1 0";

  if (before) {
    split.append(srcLeaf, divider, targetLeaf);
  } else {
    split.append(targetLeaf, divider, srcLeaf);
  }
  normalizeSplitChildren(split);
  setupDividerDrag(divider, split, vertical ? "vertical" : "horizontal");
  repin();

  setFocusedPane(srcId);
  requestAnimationFrame(() => { refitAllPanes(); repin(); });
}

async function connectSsh() {
  await connectSshFields(sshInput.value, sshPort.value, sshPassword.value, sshKeyfile.value);
}

// Shared SSH connect from raw field values — used by the welcome form AND the
// "+ SSH" modal (so a new connection can be opened with sessions already open).
async function connectSshFields(targetVal, portVal, password, keyfile, tmux, tmuxName) {
  const target = (targetVal || "").trim();
  if (!target) return false;
  const parts = target.split("@");
  if (parts.length !== 2) { toast("Format: user@hostname", true); return false; }
  await doSshConnect({
    target,
    username: parts[0],
    host: parts[1],
    port: parseInt(portVal) || 22,
    password: (password || "") || null,
    keyPath: (keyfile || "").trim() || null,
    tmux: !!tmux,
    tmuxName: tmuxName || null,
  });
  return true;
}

// When set, the SSH modal is not opening a new session — it is collecting the
// password for a pane whose ssh command we already adopted.
let sshModalSftpOnlyPaneId = null;

// ── "+ SSH" modal — open a new SSH connection at any time ──
function openSshModal(prefill = null) {
  const m = document.getElementById("ssh-modal");
  if (!m) return;
  // External browser pages cannot cover Mymux dialogs.
  sshModalSftpOnlyPaneId = prefill?.forPaneId ?? null;
  if (prefill) {
    const addr = document.getElementById("ssh-modal-input");
    const port = document.getElementById("ssh-modal-port");
    if (addr) addr.value = `${prefill.username}@${prefill.host}`;
    if (port) port.value = String(prefill.port);
  }
  m.classList.remove("hidden");
  // The address is already known for an adopted pane — go straight to the
  // one thing we are missing.
  const inp = prefill
    ? document.getElementById("ssh-modal-password")
    : document.getElementById("ssh-modal-input");
  if (inp) inp.focus();
}

function closeSshModal() {
  const m = document.getElementById("ssh-modal");
  if (m) m.classList.add("hidden");
  toggleSshDropdown(false);
  const pw = document.getElementById("ssh-modal-password");
  if (pw) pw.value = "";
  // Restore the native browser overlay only if we're still on the browser view.
    if (browserTabActive && browserMode === "native") showBrowserStart("external");
  sshModalSftpOnlyPaneId = null;
}

async function submitSshModal() {
  const password = document.getElementById("ssh-modal-password").value;
  // Adopted pane: the shell is already connected, so attach SFTP to it
  // instead of opening another session in a new tab.
  if (sshModalSftpOnlyPaneId != null) {
    const paneId = sshModalSftpOnlyPaneId;
    const target = terminals.get(paneId)?.adoptedSsh;
    if (!target) {
      closeSshModal();
      return;
    }
    const sftpId = await attachSftpToPane(
      paneId,
      {
        host: target.host,
        port: target.port,
        username: target.user,
        password,
        keyPath: target.keyPath,
      },
      true, // the user asked for this one, so a failure may speak up
    );
    if (sftpId != null) {
      if (focusedPaneId === paneId) showExplorerForSession(paneId);
      closeSshModal();
    }
    return;
  }
  const target = document.getElementById("ssh-modal-input").value;
  const port = document.getElementById("ssh-modal-port").value;
  const keyfile = document.getElementById("ssh-modal-keyfile").value;
  const save = document.getElementById("ssh-save-info");
  const tmux = document.getElementById("ssh-tmux");
  const tmuxName = document.getElementById("ssh-tmux-name");
  const ok = await connectSshFields(target, port, password, keyfile, tmux && tmux.checked, tmuxName && tmuxName.value);
  if (ok) {
    if (save && save.checked) saveSshConn(target.trim(), parseInt(port) || 22, (keyfile || "").trim());
    closeSshModal();
  }
}

// ── Saved SSH connections (address dropdown; password is NEVER stored) ──
function getSshSaved() {
  try { return JSON.parse(localStorage.getItem("mymux.sshSaved") || "[]"); } catch { return []; }
}
function setSshSaved(arr) {
  try { localStorage.setItem("mymux.sshSaved", JSON.stringify(arr)); } catch {}
}
function saveSshConn(target, port, keyPath) {
  if (!target) return;
  const arr = getSshSaved().filter((c) => c.target !== target);
  arr.unshift({ target, port: port || 22, keyPath: keyPath || "" });
  setSshSaved(arr.slice(0, 30));
}
function deleteSshConn(target) {
  setSshSaved(getSshSaved().filter((c) => c.target !== target));
  renderSshDropdown();
  if (!getSshSaved().length) toggleSshDropdown(false);
}
function applySshConn(c) {
  const inp = document.getElementById("ssh-modal-input");
  const port = document.getElementById("ssh-modal-port");
  const key = document.getElementById("ssh-modal-keyfile");
  if (inp) inp.value = c.target || "";
  if (port) port.value = c.port || 22;
  if (key) key.value = c.keyPath || "";
}
function renderSshDropdown() {
  const list = document.getElementById("ssh-addr-list");
  if (!list) return;
  list.innerHTML = "";
  for (const c of getSshSaved()) {
    const item = document.createElement("div");
    item.className = "ssh-dd-item";
    item.innerHTML = `<span class="ssh-dd-name"></span>` +
      (c.keyPath ? `<button class="ssh-dd-tmux" type="button" title="Connect into tmux">⚡</button>` : "") +
      `<button class="ssh-dd-x" type="button" title="Delete">&times;</button>`;
    const label = c.target + (c.port && c.port != 22 ? `:${c.port}` : "") + (c.keyPath ? "  🔑" : "");
    item.querySelector(".ssh-dd-name").textContent = label;
    item.querySelector(".ssh-dd-name").addEventListener("click", () => { applySshConn(c); toggleSshDropdown(false); });
    const tmuxBtn = item.querySelector(".ssh-dd-tmux");
    if (tmuxBtn) tmuxBtn.addEventListener("click", (e) => { e.stopPropagation(); quickConnectTmux(c); });
    item.querySelector(".ssh-dd-x").addEventListener("click", (e) => { e.stopPropagation(); deleteSshConn(c.target); });
    list.appendChild(item);
  }
}
function toggleSshDropdown(show) {
  const list = document.getElementById("ssh-addr-list");
  if (!list) return;
  if (show === undefined) show = list.classList.contains("hidden");
  if (show) {
    if (!getSshSaved().length) { list.classList.add("hidden"); toast("No saved addresses."); return; }
    renderSshDropdown();
    list.classList.remove("hidden");
  } else {
    list.classList.add("hidden");
  }
}
async function pickSshKeyFile() {
  try {
    const path = await invoke("pick_key_file");
    if (path) {
      const key = document.getElementById("ssh-modal-keyfile");
      if (key) key.value = path;
    }
  } catch (e) { /* cancelled */ }
}

// Build a runnable `ssh … "tmux …"` command string for a connection.
function buildSshCommandString(target, port, keyPath, tmux, tmuxName) {
  let cmd = "ssh";
  if (port && Number(port) !== 22) cmd += ` -p ${Number(port)}`;
  if (keyPath) cmd += ` -i "${keyPath}"`;
  if (tmux) cmd += " -t";
  cmd += ` ${target}`;
  if (tmux) {
    const nm = (tmuxName || "").trim().replace(/[^A-Za-z0-9_.-]/g, "");
    cmd += nm ? ` "tmux new-session -A -s ${nm}"` : ` "tmux attach || tmux new-session"`;
  }
  return cmd;
}

// Save the modal's connection as a Commands-tab shortcut (Send/dblclick to run).
async function saveSshAsCommand() {
  const target = (document.getElementById("ssh-modal-input").value || "").trim();
  if (!target) { toast("Enter an address (user@host)", true); return; }
  const port = document.getElementById("ssh-modal-port").value;
  const keyfile = (document.getElementById("ssh-modal-keyfile").value || "").trim();
  const tmuxChk = document.getElementById("ssh-tmux");
  const tmux = tmuxChk && tmuxChk.checked;
  const tmuxName = (document.getElementById("ssh-tmux-name").value || "").trim();
  const command = buildSshCommandString(target, port, keyfile, tmux, tmuxName);
  const name = target + (tmux ? (tmuxName ? ` (tmux:${tmuxName})` : " (tmux)") : "");
  try {
    await invoke("add_command", { name, command, description: "SSH connection shortcut" });
    await loadCommands();
    toast("Saved to Commands — connect with Send");
  } catch (e) {
    toast("Save failed: " + String(e), true);
  }
}

// ── SSH favorites: one-click reconnect from the session panel ─────────────
// Stored WITHOUT passwords: {target, port, keyPath, tmux, tmuxName}.
// Key auth → connects immediately; no key → asks for the password only.
function getSshFavs() {
  try { return JSON.parse(localStorage.getItem("mymux.sshFavorites") || "[]"); } catch { return []; }
}
function setSshFavs(arr) {
  try { localStorage.setItem("mymux.sshFavorites", JSON.stringify(arr)); } catch {}
  renderSshFavs();
}
function addSshFav(f) {
  if (!f || !f.target) return;
  const key = (x) => `${x.target}|${x.tmux ? x.tmuxName || "(tmux)" : ""}`;
  const arr = getSshFavs().filter((x) => key(x) !== key(f));
  arr.unshift({ target: f.target, port: f.port || 22, keyPath: f.keyPath || "", tmux: !!f.tmux, tmuxName: f.tmuxName || "" });
  setSshFavs(arr.slice(0, 20));
  toast("★ SSH favorite saved");
}
function renderSshFavs() {
  const list = document.getElementById("ssh-fav-list");
  if (!list) return;
  list.innerHTML = "";
  for (const [favoriteIndex, f] of getSshFavs().entries()) {
    const li = document.createElement("li");
    li.className = "ssh-fav-item";
    li.dataset.favoriteIndex = String(favoriteIndex);
    const label = f.target + (f.tmux ? ` (tmux${f.tmuxName ? ":" + f.tmuxName : ""})` : "") + (f.keyPath ? " 🔑" : "");
    li.innerHTML = `<span class="ssh-fav-star">★</span><span class="ssh-fav-name"></span><button class="ssh-fav-x" title="Remove favorite">×</button>`;
    li.querySelector(".ssh-fav-name").textContent = label;
    li.title = "Click to connect" + (f.keyPath ? "" : " (asks for the password)");
    li.addEventListener("click", () => connectSshFav(f));
    li.querySelector(".ssh-fav-x").addEventListener("click", (e) => {
      e.stopPropagation();
      setSshFavs(getSshFavs().filter((x) => !(x.target === f.target && x.tmuxName === f.tmuxName && x.tmux === f.tmux)));
    });
    list.appendChild(li);
  }
  scheduleSessionsWindowSnapshot();
}
function connectSshFav(f) {
  const parts = (f.target || "").split("@");
  if (parts.length !== 2) { toast("Format: user@hostname", true); return; }
  const opts = {
    target: f.target, username: parts[0], host: parts[1],
    port: f.port || 22, keyPath: f.keyPath || null,
    tmux: !!f.tmux, tmuxName: f.tmuxName || null,
  };
  if (f.keyPath) {
    // Key auth → straight in, no questions.
    doSshConnect({ ...opts, password: null, auth: "key" });
  } else {
    // Password auth → ask for the password only (same prompt as restore).
    promptSshPassword(opts);
  }
}
// Save the connection of a live SSH pane as a favorite (star on its row).
function addSshFavFromSession(s) {
  if (!s || s.kind !== "ssh") return;
  addSshFav({ target: s.target, port: s.port, keyPath: s.keyPath || "", tmux: !!s.tmux, tmuxName: s.tmuxName || "" });
}
// Save the ssh-modal form as a favorite without connecting.
function saveSshFavFromModal() {
  const target = (document.getElementById("ssh-modal-input").value || "").trim();
  if (!target || target.split("@").length !== 2) { toast("Enter an address (user@host)", true); return; }
  const tmuxChk = document.getElementById("ssh-tmux");
  addSshFav({
    target,
    port: parseInt(document.getElementById("ssh-modal-port").value) || 22,
    keyPath: (document.getElementById("ssh-modal-keyfile").value || "").trim(),
    tmux: !!(tmuxChk && tmuxChk.checked),
    tmuxName: (document.getElementById("ssh-tmux-name").value || "").trim(),
  });
}

// One-click: SSH in with the saved key and start/attach a tmux session.
function quickConnectTmux(c) {
  const parts = (c.target || "").split("@");
  if (parts.length !== 2) { toast("Format: user@hostname", true); return; }
  closeSshModal();
  doSshConnect({
    target: c.target,
    username: parts[0],
    host: parts[1],
    port: c.port || 22,
    password: null,
    keyPath: c.keyPath || null,
    auth: "key",
    tmux: true,
  });
}

// Parameterized SSH connect (used by the form and by session restore).
// auth: 'key' (keyfile/agent → auto-reconnect) | 'password' (prompted on restore).
function showSftpUnsupportedModal() {
  const modal = document.getElementById("sftp-unsupported-modal");
  if (!modal) return;
  const close = () => modal.classList.add("hidden");
  const ok = document.getElementById("sftp-unsupported-ok");
  if (ok && !ok._sftpBound) {
    ok._sftpBound = true;
    ok.addEventListener("click", close);
    modal.addEventListener("click", (e) => { if (e.target === modal) close(); });
    modal.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  }
  modal.classList.remove("hidden");
  ok?.focus();
}

function isSftpUnsupportedError(error) {
  return String(error || "").includes("SFTP_UNSUPPORTED:");
}

function detachPaneSftp(ptyId) {
  const t = terminals.get(ptyId);
  if (!t) return;
  const uploadCard = document.getElementById("explorer-upload-progress");
  if (uploadCard && t.paneEl?.contains(uploadCard)) resetUploadProgressPlacement();
  t.sftpConnectToken = (t.sftpConnectToken || 0) + 1;
  const oldId = t.sftpId;
  t.sftpId = null;
  if (oldId != null) {
    removeSftpOption(oldId);
    invoke("sftp_disconnect", { sessionId: oldId }).catch(() => {});
  }
}

// A pane is "remote" when its shell lives on another machine — either because
// Mymux opened the SSH session itself (type "ssh") or because the user typed
// `ssh …` at the prompt and we adopted it (adoptedSsh). The Explorer, the cd
// sync, the shell-syntax choice and the local-only Codex lookups all key off
// this, so they must not test `type` directly.
function isRemotePane(t) {
  return t?.type === "ssh" || t?.adoptedSsh != null;
}

// The user typed `ssh …` at a local prompt. Mymux did not open that session,
// so nothing has attached SFTP to it and the Explorer is still showing the
// local disk. Work out what the command connects to and open an SFTP session
// beside it, exactly as `+ SSH` would have.
//
// This is not something the user asked for, so it stays quiet: a command we
// cannot resolve, or a connection we cannot make, leaves the pane local.
async function adoptTypedSsh(typed, ptyId) {
  const t = terminals.get(ptyId);
  if (!t || isRemotePane(t)) return; // already remote — nothing to adopt
  let target = null;
  try {
    target = await invoke("ssh_resolve_command", { command: typed });
  } catch {
    return;
  }
  if (!target) return;
  const live = terminals.get(ptyId);
  if (!live || isRemotePane(live)) return; // the pane changed while we asked
  live.adoptedSsh = target;
  live.sshTarget = `${target.user}@${target.host}`;
  // Remember where the local shell was. The remote cd sync overwrites `cwd`,
  // so without this the Explorer would show a server path after `exit`.
  live.localCwdBeforeSsh = live.cwd || null;
  // The row's globe icon and its `SSH: …` label both read the state we just
  // changed, so the list has to be redrawn to show them.
  refreshSessionList();
  if (!target.keyPath) {
    // Password auth: SFTP is a separate connection and cannot reuse whatever
    // the terminal just authenticated with. Offer the connection instead.
    live.sftpStatus = "needs-password";
    if (focusedPaneId === ptyId) showExplorerBlockedForSession(ptyId, live);
    return;
  }
  const sftpId = await attachSftpToPane(
    ptyId,
    { host: target.host, port: target.port, username: target.user, keyPath: target.keyPath },
    false, // announce=false — the user did not ask for this
  );
  if (sftpId == null) {
    // The key did not work, the host refused, the pane closed. Give the pane
    // back to the local Explorer rather than leaving it on a blocked screen
    // it never asked to see.
    //
    // Say why, once per pane and target. We resolved the host, so this is a
    // connection we genuinely tried and failed — staying completely silent is
    // what made "the Explorer just doesn't follow my ssh" impossible to
    // diagnose. An unresolvable command still says nothing at all.
    const failed = terminals.get(ptyId);
    const reason = failed?.sftpError || "";
    const attempted = `${target.user}@${target.host}:${target.port}`;
    releaseTypedSsh(ptyId);
    if (failed && reason && failed.sftpAdoptWarnedFor !== attempted) {
      failed.sftpAdoptWarnedFor = attempted;
      toast(`${attempted} 탐색기 연동 실패 — ${reason}`, true);
    }
    return;
  }
  if (focusedPaneId === ptyId) showExplorerForSession(ptyId);
}

// The adopted session ended. Drop the SFTP connection with it so the Explorer
// goes back to the local disk instead of showing a server the shell already
// left. A disconnect we miss (the server hanging up, say) is not fatal — the
// Explorer's source dropdown still switches back by hand.
function releaseTypedSsh(ptyId) {
  const t = terminals.get(ptyId);
  if (!t?.adoptedSsh) return;
  t.adoptedSsh = null;
  t.sshTarget = null;
  t.sftpStatus = null;
  t.remotePath = null;
  if (t.localCwdBeforeSsh) {
    t.cwd = t.localCwdBeforeSsh;
    t.localCwdBeforeSsh = null;
  }
  if (t.session) t.session.remotePath = null;
  detachPaneSftp(ptyId);
  refreshSessionList(); // drop the globe icon and the `SSH: …` label again
  if (focusedPaneId === ptyId) showExplorerForSession(ptyId);
}

async function attachSftpToPane(ptyId, credentials, announce = true) {
  const t = terminals.get(ptyId);
  if (!t || !isRemotePane(t)) return null;
  detachPaneSftp(ptyId);
  const token = t.sftpConnectToken;
  t.sftpStatus = "connecting";
  if (focusedPaneId === ptyId) showExplorerBlockedForSession(ptyId, t);
  if (announce) toast("Connecting SFTP...");
  let sftpId = null;
  try {
    sftpId = await invoke("sftp_connect", credentials);
    const live = terminals.get(ptyId);
    if (!live || live.sftpConnectToken !== token) {
      await invoke("sftp_disconnect", { sessionId: sftpId }).catch(() => {});
      return null;
    }
    live.sftpId = sftpId;
    live.sftpStatus = "connected";
    live.sftpError = null;
    // Never reuse the local SSH PTY cwd as a remote SFTP path. It can be a
    // Windows path or a stale local restore value and makes the first listing
    // fail even though SSH/SFTP itself connected successfully.
    let initialPath = live.remotePath || live.session?.remotePath || null;
    if (initialPath) {
      try {
        initialPath = await invoke("sftp_resolve_dir", { sessionId: sftpId, path: initialPath });
      } catch {
        initialPath = null;
      }
    }
    if (!initialPath) {
      initialPath = await invoke("sftp_home_dir", { sessionId: sftpId }).catch(() => "/");
    }
    const current = terminals.get(ptyId);
    if (!current || current.sftpConnectToken !== token || current.sftpId !== sftpId) {
      await invoke("sftp_disconnect", { sessionId: sftpId }).catch(() => {});
      return null;
    }
    current.remotePath = initialPath;
    if (!current.cwd) current.cwd = current.session?.cwd || initialPath;
    if (current.session) {
      current.session.remotePath = initialPath;
      if (!current.session.cwd) current.session.cwd = current.cwd;
    }
    addSftpOption(sftpId, `SSH: ${current.sshTarget || credentials.host}`, focusedPaneId === ptyId);
    if (announce) toast("SFTP connected");
    saveSessionNow();
    return sftpId;
  } catch (error) {
    if (sftpId != null) await invoke("sftp_disconnect", { sessionId: sftpId }).catch(() => {});
    const live = terminals.get(ptyId);
    if (!live || live.sftpConnectToken !== token) return null;
    live.sftpStatus = isSftpUnsupportedError(error) ? "unsupported" : "error";
    live.sftpError = String(error);
    if (focusedPaneId === ptyId) showExplorerBlockedForSession(ptyId, live);
    // `announce` also means "the user asked for this connection". An adopted
    // session did not ask, so it must not raise a modal or a toast about a
    // failure the user never initiated.
    if (announce) {
      if (live.sftpStatus === "unsupported") showSftpUnsupportedModal();
      else toast("SSH opened. SFTP: " + error, true);
    }
    return null;
  }
}

async function doSshConnect(opts) {
  const { target, username, host, port, password, keyPath } = opts;
  const auth = opts.auth || (password && !keyPath ? "password" : "key");

  terminalWelcome.style.display = "none";

  const tabIdx = tabCounter++;
  const tabEl = document.createElement("div");
  tabEl.className = "terminal-instance active";
  const rootContainer = document.createElement("div");
  rootContainer.className = "pane-container horizontal";
  rootContainer.style.cssText = "flex:1 1 0;min-width:0;min-height:0;";
  tabEl.appendChild(rootContainer);
  terminalContainer.appendChild(tabEl);

  const sshArgs = ["-p", String(port)];
  if (keyPath) sshArgs.push("-i", keyPath); // use the specified key for the terminal too
  // tmux on connect: a name → create/attach that session; empty → attach to an
  // existing session (or start one if none).
  let tmuxCommand = null;
  if (opts.tmux) {
    const nm = (opts.tmuxName || "").trim().replace(/[^A-Za-z0-9_.-]/g, "");
    sshArgs.push("-t");
    tmuxCommand = nm ? `tmux new-session -A -s ${nm}` : "tmux attach || tmux new-session";
  }
  sshArgs.push(target);
  if (tmuxCommand) sshArgs.push(tmuxCommand);

  try {
    // No password is ever persisted — only the auth *kind*. tmux settings ride
    // along so favorites / session restore reattach the same tmux session.
    const sessionMeta = {
      kind: "ssh", target, username, host, port,
      keyPath: keyPath || null, auth,
      tmux: !!opts.tmux, tmuxName: (opts.tmuxName || "").trim() || null,
      lastCmd: opts.lastCmd || null, // carried through restore so re-run works over SSH
      memos: normalizeMemos(opts),   // scratch memos ride restore too
      activeMemoId: opts.activeMemoId || null,
      sessionKey: opts.sessionKey || null,
    };
    const ptyId = await createPane(rootContainer, "ssh", sshArgs, undefined, opts.sessionKey || null);
    terminals.get(ptyId).sshTarget = target;
    terminals.get(ptyId).session = sessionMeta;
    markMemoIndicator(ptyId);

    tabs.set(tabIdx, {
      el: tabEl,
      rootEl: rootContainer,
      panes: [ptyId],
      label: `SSH: ${target}`,
      session: sessionMeta,
    });
    addTab(tabIdx, `SSH: ${target}`);
    switchToTab(tabIdx);
    refreshSessionList();

    await attachSftpToPane(
      ptyId,
      { host, port, username, password, keyPath },
      true,
    );
  } catch (err) {
    toast("SSH failed: " + err, true);
    tabEl.remove();
    terminalWelcome.style.display = "";
  }
}

// ── Browser (Playwright/CDP) tab ──
function browserEnabled() {
  if (!BROWSER_FEATURE) return false;
  try { return localStorage.getItem("mymux.browserEnabled") !== "false"; } catch { return true; }
}
function applyBrowserEnabled() {
  const on = browserEnabled();
  const tab = document.getElementById("browser-tab");
  if (tab) tab.style.display = on ? "" : "none";
  const btn = document.getElementById("btn-toggle-browser");
  if (btn) {
    btn.style.display = BROWSER_FEATURE ? "" : "none";
    btn.classList.toggle("active", on);
    btn.title = on && browserTabActive ? "Turn off browser" : "Open browser";
  }
  if (!on) {
    // Leave the browser panel if open. External pages live in a separate OS window.
    if (browserTabActive) setBrowserView(false);
  }
}
function toggleBrowserEnabled() {
  if (!BROWSER_FEATURE) return;
  if (browserTogglePending) return;
  browserTogglePending = true;
  if (!browserEnabled() || !browserTabActive) {
    try { localStorage.setItem("mymux.browserEnabled", "true"); } catch {}
    // Flip the HTML view now; initialize/show WebView after this click returns.
    applyBrowserEnabled();
    setTimeout(() => { requestBrowserView(); browserTogglePending = false; }, 0);
    return;
  }
  try { localStorage.setItem("mymux.browserEnabled", "false"); } catch {}
  applyBrowserEnabled();
  browserTogglePending = false;
}

const BROWSER_LABELS = {
  en: { tab: "Browser", address: "Search or enter a web address", go: "Go", home: "Home", title: "Browse inside Mymux", hint: "Enter a website or search above. Your terminal sessions stay open.", loading: "Opening browser…", error: "Could not open the browser. Try again.", retry: "Try again", invalid: "Use an HTTP or HTTPS address", navSending: "Sending navigation request…", navSent: "Navigation request sent. Page-load completion is not tracked.", navFailed: "Could not send the navigation request." },
  ko: { tab: "브라우저", address: "검색어 또는 웹 주소 입력", go: "이동", home: "홈", title: "Mymux 안에서 웹 탐색", hint: "웹 주소나 검색어를 입력하세요. 터미널 세션은 그대로 유지됩니다.", loading: "브라우저를 여는 중…", error: "브라우저를 열지 못했습니다. 다시 시도해 주세요.", retry: "다시 시도", invalid: "HTTP 또는 HTTPS 주소를 입력하세요", navSending: "주소 요청을 보내는 중…", navSent: "브라우저에 주소 요청을 보냈습니다. 페이지 로드 완료 여부는 추적하지 않습니다.", navFailed: "브라우저에 주소 요청을 보내지 못했습니다." },
  ja: { tab: "ブラウザー", address: "検索またはウェブアドレスを入力", go: "移動", home: "ホーム", title: "Mymux 内でウェブを閲覧", hint: "ウェブアドレスまたは検索語を入力してください。ターミナルセッションは開いたままです。", loading: "ブラウザーを開いています…", error: "ブラウザーを開けませんでした。もう一度お試しください。", retry: "再試行", invalid: "HTTP または HTTPS のアドレスを入力してください", navSending: "移動リクエストを送信しています…", navSent: "移動リクエストを送信しました。ページの読み込み完了は追跡していません。", navFailed: "移動リクエストを送信できませんでした。" },
  zh: { tab: "浏览器", address: "搜索或输入网址", go: "前往", home: "主页", title: "在 Mymux 中浏览网页", hint: "请输入网址或搜索词。终端会话将保持打开。", loading: "正在打开浏览器…", error: "无法打开浏览器，请重试。", retry: "重试", invalid: "请输入 HTTP 或 HTTPS 地址", navSending: "正在发送导航请求…", navSent: "已发送导航请求。不会跟踪页面是否加载完成。", navFailed: "无法发送导航请求。" },
};
const BROWSER_IMPORT_PROMPT_LABELS = {
  en: {
    title: "Import from another browser?",
    copy: "Bring your Chrome or Edge profile into Mymux. Importing bookmarks and history is optional, and login data is copied only after your explicit consent. You can start this later from the Browser panel’s Import section.",
    platform: "Browser profile and data import is currently available on Windows. On macOS or Linux, you can continue without importing.",
    now: "Import now",
    later: "Later",
  },
  ko: {
    title: "다른 브라우저에서 가져올까요?",
    copy: "Chrome 또는 Edge 프로필을 Mymux에서 사용할 수 있습니다. 북마크와 방문 기록은 선택 항목이며, 로그인 정보는 별도 동의 후에만 복사됩니다. 지금 건너뛰어도 브라우저 화면의 Import 항목에서 나중에 시작할 수 있습니다.",
    platform: "브라우저 프로필 및 데이터 가져오기는 현재 Windows에서 지원합니다. macOS와 Linux에서는 가져오지 않고 계속할 수 있습니다.",
    now: "지금 가져오기",
    later: "나중에",
  },
  ja: {
    title: "別のブラウザーからインポートしますか？",
    copy: "Chrome または Edge のプロファイルを Mymux で使用できます。ブックマークと履歴は任意で、ログイン情報は明示的な同意後にのみコピーされます。後でブラウザーパネルの Import から開始できます。",
    platform: "ブラウザープロファイルとデータのインポートは現在 Windows で利用できます。macOS または Linux ではインポートせずに続行できます。",
    now: "今すぐインポート",
    later: "後で",
  },
  zh: {
    title: "要从其他浏览器导入吗？",
    copy: "可以在 Mymux 中使用 Chrome 或 Edge 配置文件。书签和历史记录为可选项，只有在你明确同意后才会复制登录数据。稍后可在浏览器面板的 Import 中开始。",
    platform: "浏览器配置文件和数据导入目前仅支持 Windows。macOS 或 Linux 用户可以暂不导入并继续。",
    now: "立即导入",
    later: "稍后",
  },
};
const BROWSER_IMPORT_PROMPT_SEEN_KEY = "mymux.browserImportPromptSeen.v1";
function browserText(key) {
  const language = (navigator.language || "en").split("-")[0];
  return (BROWSER_LABELS[language] || BROWSER_LABELS.en)[key];
}
function browserImportPromptText(key) {
  const language = (navigator.language || "en").split("-")[0];
  return (BROWSER_IMPORT_PROMPT_LABELS[language] || BROWSER_IMPORT_PROMPT_LABELS.en)[key];
}
function finishBrowserImportPrompt(importNow) {
  const modal = document.getElementById("browser-import-prompt");
  modal?.classList.add("hidden");
  try { localStorage.setItem(BROWSER_IMPORT_PROMPT_SEEN_KEY, "1"); } catch {}
  if (!importNow) { openManagedBrowser(); return; }
  setBrowserMode("ai");
  setBrowserView(true);
  const details = document.getElementById("browser-import-details");
  if (details) details.open = true;
  if (IS_WINDOWS) scanBrowserProfiles();
  else toast(browserImportPromptText("platform"), true);
}
function requestBrowserView() {
  // Selecting the browser should switch views immediately. Profile import is
  // optional and remains available from the Browser panel's Import section.
  try { localStorage.setItem(BROWSER_IMPORT_PROMPT_SEEN_KEY, "1"); } catch {}
  openManagedBrowser();
}
async function openManagedBrowser() {
  if (browserMode !== "ai") setBrowserMode("ai");
  setBrowserView(true);
  showBrowserStart("loading");
  try {
    const status = await invoke("browser_status");
    if (!status?.running) await launchBrowser();
  } catch {
    await launchBrowser();
  }
}

function resolveBrowserInput(input) {
  const text = String(input || "").trim();
  if (!text) return null;
  let candidate;
  if (/^https?:\/\//i.test(text)) candidate = text;
  else if (/^(localhost|\[[0-9a-f:]+\]|(?:\d{1,3}\.){3}\d{1,3})(?=[:/\?#]|$)/i.test(text)) candidate = "http://" + text;
  else if (/^[^\s/:]+\.[^\s/:]+(?=[:/\?#]|$)/.test(text)) candidate = "https://" + text;
  else if (/^[a-z][a-z0-9+.-]*:/i.test(text)) throw Error(browserText("invalid"));
  else return "https://www.google.com/search?q=" + encodeURIComponent(text);
  const parsed = new URL(candidate);
  if (!parsed.hostname || !["http:", "https:"].includes(parsed.protocol)) throw Error(browserText("invalid"));
  return parsed.href;
}

function initBrowserPanel() {
  document.querySelectorAll("[data-browser-text]").forEach(node => { node.textContent = browserText(node.dataset.browserText); });
  for (const id of ["nav-url", "browser-start-input"]) {
    const input = document.getElementById(id);
    input.placeholder = browserText("address");
    input.setAttribute("aria-label", browserText("address"));
  }
  document.getElementById("nav-home").title = browserText("home");
  document.getElementById("nav-home").setAttribute("aria-label", browserText("home"));
  // Persistent Browser tab pinned at the left of the tab strip.
  const tab = document.createElement("div");
  tab.className = "browser-tab";
  tab.id = "browser-tab";
  tab.innerHTML = `${ICON.globe}<span>${browserText("tab")}</span><span class="tab-close" title="Close">&times;</span>`;
  tab.title = browserText("tab");
  tab.tabIndex = 0;
  tab.setAttribute("role", "button");
  tab.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); requestBrowserView(); } });
  tab.addEventListener("click", (e) => {
    if (e.target.classList.contains("tab-close")) { setBrowserView(false); return; }
    requestBrowserView();
  });
  terminalTabs.prepend(tab);

  // AI (CDP) mode controls
  document.getElementById("btn-browser-launch").addEventListener("click", launchBrowser);
  document.getElementById("btn-browser-stop").addEventListener("click", stopBrowser);
  document.getElementById("btn-browser-refresh").addEventListener("click", refreshBrowserStatus);
  document.getElementById("btn-browser-new-page").addEventListener("click", newBrowserPage);
  document.getElementById("btn-browser-info").addEventListener("click", toggleBrowserInfo);
  document.getElementById("browser-port").addEventListener("input", () => updateBrowserInfo());
  document.getElementById("btn-browser-profile-scan").addEventListener("click", scanBrowserProfiles);
  document.getElementById("btn-browser-profile-import").addEventListener("click", importBrowserProfile);
  document.getElementById("btn-browser-data-import").addEventListener("click", importBrowserData);
  document.getElementById("browser-import-prompt-now").addEventListener("click", () => finishBrowserImportPrompt(true));
  document.getElementById("browser-import-prompt-later").addEventListener("click", () => finishBrowserImportPrompt(false));
  const importPrompt = document.getElementById("browser-import-prompt");
  importPrompt.addEventListener("click", (event) => { if (event.target === importPrompt) finishBrowserImportPrompt(false); });
  importPrompt.addEventListener("keydown", (event) => { if (event.key === "Escape") finishBrowserImportPrompt(false); });
  setupBrowserDataModal();
  document.querySelectorAll("#browser-panel .copy-btn").forEach((btn) => {
    btn.addEventListener("click", () => copyBrowserField(btn.dataset.copy));
  });

  // Mode toggle
  document.getElementById("mode-native").addEventListener("click", () => setBrowserMode("native"));
  document.getElementById("mode-ai").addEventListener("click", () => setBrowserMode("ai"));

  // Native address bar
  const navUrl = document.getElementById("nav-url");
  document.getElementById("nav-go").addEventListener("click", () => nativeNavigate(navUrl.value));
  navUrl.addEventListener("focus", () => navUrl.select());
  navUrl.addEventListener("input", () => { nativeAddressDirty = navUrl.value !== nativeCurrentUrl; });
  document.getElementById("nav-home").addEventListener("click", showBrowserHome);
  document.getElementById("browser-start-form").addEventListener("submit", e => {
    e.preventDefault(); nativeNavigate(document.getElementById("browser-start-input").value);
  });
  document.getElementById("browser-retry").addEventListener("click", () => nativeNavigate(nativeCurrentUrl));
  navUrl.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) nativeNavigate(navUrl.value);
  });
  document.getElementById("nav-back").addEventListener("click", () => {
    if (browserMode === "ai") cdpSend("Runtime.evaluate", { expression: "history.back()" });
  });
  document.getElementById("nav-forward").addEventListener("click", () => {
    if (browserMode === "ai") cdpSend("Runtime.evaluate", { expression: "history.forward()" });
  });
  document.getElementById("nav-reload").addEventListener("click", () => {
    if (browserMode === "ai") cdpSend("Page.reload");
  });

  setBrowserMode("native");
  updateBrowserInfo();
  invoke("browser_control_info").then(info => {
    const node = document.getElementById("browser-local-control");
    if (node && info.helper) {
      node.hidden = false;
      updateBrowserControlCommand();
      node.querySelector(".browser-local-endpoint").textContent = `CLI helper: ${info.helper} · default endpoint: ${info.endpoint || "http://127.0.0.1:9222"}`;
    }
  }).catch(() => {});
  setInterval(() => {
    if (browserTabActive && browserMode === "ai") refreshBrowserPages();
  }, 2500);
}

function setBrowserView(on) {
  browserTabActive = on;
  const panel = document.getElementById("browser-panel");
  const tab = document.getElementById("browser-tab");
  if (on) {
    if (viewerActive) setViewerView(false);
    panel.classList.remove("hidden");
    terminalContainer.style.display = "none";
    terminalWelcome.style.display = "none";
    if (tab) tab.classList.add("active");
    terminalTabs.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
    if (browserMode === "native") {
      showBrowserStart("external");
    } else {
      refreshBrowserStatus(); // attaches the screencast if a browser is running
    }
  } else {
    nativeNavigationSequence += 1;
    panel.classList.add("hidden");
    terminalContainer.style.display = "";
    if (tab) tab.classList.remove("active");
    // Stop the AI stream when hidden. External browser pages run independently.
    detachScreencast();
    // Return focus to the terminal.
    if (activeTermId && terminals.has(activeTermId)) terminals.get(activeTermId).term.focus();
  }
  applyBrowserEnabled();
}

function browserPort() {
  const v = parseInt(document.getElementById("browser-port").value, 10);
  return Number.isInteger(v) && v >= 1024 && v <= 65535 ? v : 9222;
}

function updateBrowserControlCommand() {
  const code = document.querySelector("#browser-local-control code");
  if (!code) return;
  const helper = IS_WINDOWS ? '"$env:MYMUX_BROWSER_CONTROL"' : '"$MYMUX_BROWSER_CONTROL"';
  code.textContent = `node ${helper} targets --endpoint http://127.0.0.1:${browserPort()}`;
}

function updateBrowserInfo(endpointOverride) {
  const ep = endpointOverride || `http://localhost:${browserPort()}`;
  updateBrowserControlCommand();
  document.getElementById("browser-endpoint").textContent = ep;
  document.getElementById("browser-mcp-cli").textContent =
    `npx -y @playwright/mcp@latest --cdp-endpoint ${ep}`;
  document.getElementById("browser-mcp-add").textContent =
    `claude mcp add playwright -- npx -y @playwright/mcp@latest --cdp-endpoint ${ep}`;
}

function toggleBrowserInfo() {
  browserInfoOpen = !browserInfoOpen;
  document.getElementById("browser-panel").classList.toggle("browser-settings-open", browserInfoOpen);
  document.getElementById("btn-browser-info").setAttribute("aria-expanded", String(browserInfoOpen));
  const conn = document.getElementById("browser-conn");
  if (conn) conn.classList.toggle("browser-info-open", browserInfoOpen);
}

function renderBrowserPages() {
  const wrap = document.getElementById("browser-page-tabs");
  if (!wrap) return;
  wrap.querySelectorAll(".browser-page-tab").forEach((el) => el.remove());
  const add = document.getElementById("btn-browser-new-page");
  for (const page of browserPages) {
    const tab = document.createElement("button");
    tab.type = "button";
    tab.className = "browser-page-tab" + (page.targetId === activeBrowserPageId ? " active" : "");
    tab.dataset.targetId = page.targetId;
    const label = page.title?.trim() || (page.url && page.url !== "about:blank" ? page.url.replace(/^https?:\/\//, "").split(/[/?#]/)[0] : "New page");
    tab.title = `${label} · ${page.targetId} · ${page.url || "about:blank"}`;
    tab.setAttribute("aria-label", `Select ${label}`);
    tab.innerHTML = `<span class="browser-page-label"></span><span class="browser-page-close" title="Close">×</span>`;
    tab.querySelector(".browser-page-label").textContent = label || "New page";
    tab.addEventListener("click", (e) => {
      if (e.target.closest(".browser-page-close")) { closeBrowserPage(page.targetId); return; }
      selectBrowserPage(page);
    });
    wrap.insertBefore(tab, add);
  }
  wrap.style.display = browserMode === "ai" && browserPages.length ? "flex" : "none";
}

let browserPageTargetsPromise = null;
function getBrowserPageTargets(port = browserPort()) {
  if (!browserPageTargetsPromise) {
    browserPageTargetsPromise = invoke("browser_page_targets", { port })
      .finally(() => { browserPageTargetsPromise = null; });
  }
  return browserPageTargetsPromise;
}

let browserPageRefreshInFlight = false;
async function refreshBrowserPages() {
  if (browserPageRefreshInFlight) return;
  browserPageRefreshInFlight = true;
  try {
    const pages = await getBrowserPageTargets();
    browserPages = Array.isArray(pages) ? pages : [];
    if (!browserPages.some((p) => p.targetId === activeBrowserPageId)) {
      activeBrowserPageId = browserPages[0]?.targetId || null;
    }
    renderBrowserPages();
    if (browserTabActive && browserMode === "ai" && activeBrowserPageId && !cdpWs) attachScreencast();
  } catch {
    browserPages = [];
    activeBrowserPageId = null;
    renderBrowserPages();
  } finally {
    browserPageRefreshInFlight = false;
  }
}

function selectBrowserPage(page) {
  if (!page || page.targetId === activeBrowserPageId) return;
  activeBrowserPageId = page.targetId;
  detachScreencast();
  renderBrowserPages();
  if (browserTabActive && browserMode === "ai") openCdp(page.wsUrl);
}

async function newBrowserPage() {
  try {
    const page = await invoke("browser_new_tab", { port: browserPort(), url: "about:blank" });
    await refreshBrowserPages();
    const found = browserPages.find((p) => p.targetId === page.targetId) || page;
    activeBrowserPageId = found.targetId;
    detachScreencast();
    renderBrowserPages();
    if (browserTabActive && browserMode === "ai") openCdp(found.wsUrl);
  } catch (e) { toast(String(e), true); }
}

async function closeBrowserPage(targetId) {
  if (browserPages.length <= 1) { toast("Keep at least one browser page open.", true); return; }
  try {
    await invoke("browser_close_tab", { port: browserPort(), targetId });
    if (targetId === activeBrowserPageId) {
      detachScreencast();
      activeBrowserPageId = null;
    }
    await refreshBrowserPages();
    if (browserTabActive && browserMode === "ai" && activeBrowserPageId) attachScreencast();
  } catch (e) { toast(String(e), true); }
}

function applyBrowserStatus(st) {
  const statusEl = document.getElementById("browser-status");
  const portInput = document.getElementById("browser-port");
  if (st && st.running) {
    statusEl.textContent = `● Running · ${st.browser} · ${st.endpoint}`;
    statusEl.classList.remove("stopped");
    statusEl.classList.add("running");
    if (st.port) portInput.value = st.port;
    portInput.disabled = true;
    updateBrowserInfo(st.endpoint);
    refreshBrowserPages();
    if (browserTabActive && browserMode === "ai") attachScreencast();
  } else {
    portInput.disabled = false;
    statusEl.textContent = "○ Stopped";
    statusEl.classList.remove("running");
    statusEl.classList.add("stopped");
    updateBrowserInfo();
    detachScreencast();
    browserPages = [];
    activeBrowserPageId = null;
    renderBrowserPages();
  }
}

async function refreshBrowserStatus() {
  try {
    const st = await invoke("browser_status");
    applyBrowserStatus(st);
  } catch (e) {
    console.error("browser_status error", e);
  }
}

async function launchBrowser() {
  const port = browserPort();
  const url = document.getElementById("browser-url").value.trim() || null;
  try {
    const st = await invoke("browser_launch", { port, url, headless: true, browser: browserLaunchPreference() });
    applyBrowserStatus(st);
    toast(`Browser launched (${st.browser}, ${st.endpoint})`);
  } catch (e) {
    toast(String(e), true);
  }
}

async function stopBrowser() {
  try {
    await invoke("browser_close");
    applyBrowserStatus({ running: false });
    toast("Browser stopped");
  } catch (e) {
    toast(String(e), true);
  }
}

let browserImportProfiles = [];

async function scanBrowserProfiles() {
  const select = document.getElementById("browser-import-profile");
  const importBtn = document.getElementById("btn-browser-profile-import");
  try {
    browserImportProfiles = await invoke("browser_profiles");
    select.replaceChildren();
    if (!browserImportProfiles.length) {
      select.add(new Option("No Chrome/Edge profiles found", ""));
      select.disabled = true;
      importBtn.disabled = true;
      toast("Chrome/Edge 프로필을 찾지 못했습니다.", true);
      return;
    }
    for (const p of browserImportProfiles) {
      select.add(new Option(`${p.browser} · ${p.name} (${p.profile})`, p.id));
    }
    select.disabled = false;
    importBtn.disabled = false;
    const dataBtn = document.getElementById("btn-browser-data-import");
    if (dataBtn) dataBtn.disabled = false;
    toast(`${browserImportProfiles.length}개 브라우저 프로필을 찾았습니다.`);
  } catch (e) {
    toast(String(e), true);
  }
}

async function importBrowserProfile() {
  const select = document.getElementById("browser-import-profile");
  const selected = browserImportProfiles.find((p) => p.id === select.value);
  if (!selected) return;
  const consent = window.confirm(
    `${selected.browser}의 “${selected.name}” 프로필을 Mymux AI 브라우저로 복사할까요?\n\n` +
    "쿠키와 로그인 세션이 포함될 수 있습니다. 원본 프로필은 수정하지 않습니다."
  );
  if (!consent) return;
  try {
    const status = await invoke("browser_status");
    if (status?.running) await stopBrowser();
    const result = await invoke("browser_import_profile", {
      browser: selected.browser,
      profile: selected.profile,
      port: browserPort(),
      consent: true,
    });
    toast(String(result));
    try { localStorage.setItem("mymux.browserProfileImported.v1", String(browserPort())); } catch {}
    try { localStorage.setItem("mymux.browserImportedBrowser.v1", selected.browser); } catch {}
    if (browserMode !== "ai") setBrowserMode("ai");
    if (browserTabActive) await launchBrowser();
  } catch (e) {
    toast(String(e), true);
  }
}

// ── Import Chrome/Edge bookmarks, history and saved passwords ────────────────
// Read-only against the user's own profile, and only after an explicit consent
// dialog. Passwords are the sensitive part: the warning names them outright,
// and the result view keeps them masked until the user reveals one.
let browserData = null;         // the last import result
let browserDataKind = "bookmarks"; // which tab of the result modal is shown
let browserDataImporting = false;

function showBrowserDataImportProgress(selected, kinds, error = "") {
  const modal = document.getElementById("browser-data-modal");
  const progress = document.getElementById("browser-import-progress");
  const results = document.getElementById("browser-data-results");
  const title = document.getElementById("browser-import-progress-title");
  const source = document.getElementById("browser-import-progress-source");
  const selectedKinds = document.getElementById("browser-import-progress-kinds");
  const message = document.getElementById("browser-import-progress-message");
  const indicator = document.getElementById("browser-import-progress-indicator");
  const actions = document.getElementById("browser-import-progress-actions");
  if (!modal || !progress || !results) return;

  const kindNames = { bookmarks: "북마크", history: "방문 기록", passwords: "저장된 비밀번호" };
  if (title) title.textContent = error ? "브라우저 정보를 가져오지 못했습니다" : "브라우저 정보를 가져오는 중";
  if (source) source.textContent = `${selected.browser} · ${selected.name} (${selected.profile})`;
  if (selectedKinds) selectedKinds.textContent = `가져올 항목: ${kinds.map((kind) => kindNames[kind] || kind).join(", ")}`;
  if (message) message.textContent = error || "선택한 브라우저 프로필을 읽고 있습니다. 데이터 양에 따라 시간이 걸릴 수 있습니다.";
  if (indicator) indicator.classList.toggle("hidden", Boolean(error));
  if (actions) actions.classList.toggle("hidden", !error);
  progress.classList.remove("hidden");
  results.classList.add("hidden");
  modal.setAttribute("aria-labelledby", "browser-import-progress-title");
  modal.setAttribute("aria-busy", String(!error));
  modal.classList.remove("hidden");
  if (error) document.getElementById("browser-import-progress-close")?.focus();
  else progress.focus();
}

async function importBrowserData() {
  if (browserDataImporting) return;
  const select = document.getElementById("browser-import-profile");
  const selected = browserImportProfiles.find((p) => p.id === select.value);
  if (!selected) { toast("먼저 Scan 으로 프로필을 고르세요.", true); return; }

  const kinds = [];
  if (document.getElementById("bd-bookmarks").checked) kinds.push("bookmarks");
  if (document.getElementById("bd-history").checked) kinds.push("history");
  const wantPw = document.getElementById("bd-passwords").checked;
  if (wantPw) kinds.push("passwords");
  if (kinds.length === 0) { toast("가져올 항목을 하나 이상 선택하세요.", true); return; }

  // Passwords earn their own, blunter consent line.
  const lines = [
    `${selected.browser}의 “${selected.name}” 프로필에서 다음을 읽어옵니다:`,
    `· ${kinds.map((k) => ({ bookmarks: "북마크", history: "방문 기록", passwords: "저장된 비밀번호" }[k])).join(", ")}`,
    "",
    "원본 프로필은 수정하지 않고 읽기만 합니다.",
  ];
  if (wantPw) {
    lines.push("", "⚠ 저장된 비밀번호를 복호화해 화면에 표시합니다. 신뢰할 수 있는 환경에서만 진행하세요.");
  }
  if (!window.confirm(lines.join("\n"))) return;

  const btn = document.getElementById("btn-browser-data-import");
  browserDataImporting = true;
  if (btn) { btn.disabled = true; btn.textContent = "불러오는 중…"; }
  showBrowserDataImportProgress(selected, kinds);
  try {
    // Let WebView paint the modal before the database read starts.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    browserData = await invoke("browser_import_data", {
      browser: selected.browser,
      profile: selected.profile,
      kinds,
      consent: true,
    });
    showBrowserDataModal(kinds[0]);
  } catch (e) {
    showBrowserDataImportProgress(selected, kinds, String(e));
  } finally {
    browserDataImporting = false;
    if (btn) { btn.disabled = false; btn.textContent = "동의하고 불러오기"; }
  }
}

function setupBrowserDataModal() {
  const modal = document.getElementById("browser-data-modal");
  if (!modal) return;
  document.getElementById("browser-data-close")?.addEventListener("click", hideBrowserDataModal);
  document.getElementById("browser-data-ok")?.addEventListener("click", hideBrowserDataModal);
  document.getElementById("browser-import-progress-close")?.addEventListener("click", hideBrowserDataModal);
  modal.addEventListener("click", (e) => { if (!browserDataImporting && e.target && e.target.id === "browser-data-modal") hideBrowserDataModal(); });
  modal.querySelectorAll(".bd-tab").forEach((tab) => {
    tab.addEventListener("click", () => showBrowserDataModal(tab.dataset.kind));
  });
  document.getElementById("browser-data-search")?.addEventListener("input", renderBrowserDataList);
}

function showBrowserDataModal(kind) {
  if (!browserData) return;
  browserDataKind = kind || browserDataKind;
  const modal = document.getElementById("browser-data-modal");
  if (!modal) return;

  document.getElementById("browser-import-progress")?.classList.add("hidden");
  document.getElementById("browser-data-results")?.classList.remove("hidden");
  modal.setAttribute("aria-labelledby", "browser-data-title");
  modal.setAttribute("aria-busy", "false");

  for (const k of ["bookmarks", "history", "passwords"]) {
    const count = (browserData[k] || []).length;
    const el = document.getElementById(`bd-count-${k}`);
    if (el) el.textContent = count;
  }
  modal.querySelectorAll(".bd-tab").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.kind === browserDataKind);
  });
  const notes = document.getElementById("browser-data-notes");
  if (notes) {
    notes.textContent = (browserData.notes || []).join(" ");
    notes.style.display = (browserData.notes || []).length ? "" : "none";
  }
  const search = document.getElementById("browser-data-search");
  if (search) search.value = "";
  renderBrowserDataList();
  modal.classList.remove("hidden");
  document.getElementById("browser-data-close")?.focus();
}

function hideBrowserDataModal() {
  if (browserDataImporting) return;
  document.getElementById("browser-data-modal")?.classList.add("hidden");
}

function renderBrowserDataList() {
  const list = document.getElementById("browser-data-list");
  if (!list || !browserData) return;
  list.replaceChildren();
  const q = (document.getElementById("browser-data-search")?.value || "").trim().toLowerCase();
  const items = browserData[browserDataKind] || [];

  const match = (hay) => !q || hay.toLowerCase().includes(q);
  let shown = 0;
  for (const item of items) {
    let row;
    if (browserDataKind === "passwords") {
      if (!match(`${item.url} ${item.username}`)) continue;
      row = passwordRow(item);
    } else {
      const title = item.title || item.url;
      if (!match(`${title} ${item.url}`)) continue;
      row = linkRow(title, item.url, browserDataKind === "history" ? item : null);
    }
    list.appendChild(row);
    if (++shown >= 1000) break; // a modal list past a thousand rows helps no one
  }
  if (shown === 0) {
    const empty = document.createElement("div");
    empty.className = "browser-data-empty";
    empty.textContent = q ? "검색 결과가 없습니다." : "항목이 없습니다.";
    list.appendChild(empty);
  }
}

// A bookmark / history row: title over URL, opening in the in-app browser.
function linkRow(title, url, history) {
  const row = document.createElement("div");
  row.className = "browser-data-row link";
  const main = document.createElement("div");
  main.className = "bd-main";
  const t = document.createElement("div");
  t.className = "bd-title";
  t.textContent = title;
  const u = document.createElement("div");
  u.className = "bd-url";
  u.textContent = url;
  main.append(t, u);
  row.appendChild(main);
  if (history && history.visitCount != null) {
    const meta = document.createElement("div");
    meta.className = "bd-meta";
    const when = history.lastVisitMs ? new Date(history.lastVisitMs).toLocaleDateString() : "";
    meta.textContent = [when, `${history.visitCount}회`].filter(Boolean).join(" · ");
    row.appendChild(meta);
  }
  row.title = url + "\n클릭하면 Mymux 브라우저에서 엽니다";
  row.addEventListener("click", () => { openInExternalBrowser(url); hideBrowserDataModal(); });
  return row;
}

// A password row: origin + username, secret masked behind a reveal toggle.
function passwordRow(item) {
  const row = document.createElement("div");
  row.className = "browser-data-row password";
  const main = document.createElement("div");
  main.className = "bd-main";
  const t = document.createElement("div");
  t.className = "bd-title";
  t.textContent = item.username || "(사용자명 없음)";
  const u = document.createElement("div");
  u.className = "bd-url";
  u.textContent = item.url;
  main.append(t, u);
  row.appendChild(main);

  const secret = document.createElement("div");
  secret.className = "bd-secret";
  if (item.blocked) {
    secret.classList.add("blocked");
    secret.textContent = "🔒 App-Bound";
    secret.title = "App-Bound Encryption 이라 브라우저 밖에서는 읽을 수 없습니다.";
  } else if (item.password == null) {
    secret.textContent = "—";
  } else {
    const dots = document.createElement("span");
    dots.className = "bd-pw";
    dots.textContent = "••••••••";
    const reveal = makeIconButton("bd-reveal", ICON.eye || "👁", "표시");
    let shown = false;
    reveal.addEventListener("click", (e) => {
      e.stopPropagation();
      shown = !shown;
      dots.textContent = shown ? item.password : "••••••••";
    });
    const copy = makeIconButton("bd-copy", ICON.copy, "복사");
    copy.addEventListener("click", async (e) => {
      e.stopPropagation();
      const ok = await clipboardWrite(item.password);
      toast(ok ? "비밀번호를 복사했습니다." : "복사하지 못했습니다.", !ok);
    });
    secret.append(dots, reveal, copy);
  }
  row.appendChild(secret);
  return row;
}

async function copyBrowserField(which) {
  const map = {
    endpoint: "browser-endpoint",
    "mcp-cli": "browser-mcp-cli",
    "mcp-add": "browser-mcp-add",
  };
  const el = document.getElementById(map[which]);
  if (!el) return;
  await clipboardWrite(el.textContent);
  toast("Copied");
}

// ── Screencast viewer (CDP over WebSocket, Phase A) ──
function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

let screencastAttachGeneration = 0;
let screencastAttachPending = false;
let cdpFrameState = null;

async function attachScreencast() {
  if (!browserTabActive || browserMode !== "ai" || screencastAttachPending) return;
  if (cdpWs) return; // already attached
  screencastAttachPending = true;
  const generation = screencastAttachGeneration;
  try {
  const port = browserPort();
  // The debugging port + page target take a moment after launch; retry briefly.
  let target = browserPages.find((p) => p.targetId === activeBrowserPageId) || null;
  for (let i = 0; i < 24 && !target && browserTabActive && browserMode === "ai" && generation === screencastAttachGeneration; i++) {
    try {
      const pages = await getBrowserPageTargets(port);
      browserPages = Array.isArray(pages) ? pages : [];
      target = browserPages.find((p) => p.targetId === activeBrowserPageId) || browserPages[0] || null;
      if (target) {
        activeBrowserPageId = target.targetId;
        renderBrowserPages();
      }
    } catch {
      await sleep(250);
    }
  }
  if (!target || !browserTabActive || browserMode !== "ai" || generation !== screencastAttachGeneration) return;
  openCdp(target.wsUrl);
  } finally { if (generation === screencastAttachGeneration) screencastAttachPending = false; }
}

function openCdp(wsUrl) {
  if (cdpWs || !browserTabActive || browserMode !== "ai") return;
  let ws;
  try {
    ws = new WebSocket(wsUrl);
  } catch (e) {
    console.error("CDP WebSocket open failed", e);
    return;
  }
  cdpWs = ws;
  cdpFrameState = { ws, busy: false, pending: null };
  ws.onopen = () => {
    if (cdpWs !== ws || !browserTabActive || browserMode !== "ai") { ws.close(); return; }
    cdpSend("Page.enable");
    cdpSend("Page.startScreencast", {
      format: "jpeg",
      quality: 70,
      // Browser rendering is isolated in Chrome; keep the in-app preview light
      // enough that image transfer/decode cannot starve terminal interaction.
      maxWidth: Math.max(320, Math.min(1280, Math.round(document.getElementById("browser-viewport").clientWidth))),
      maxHeight: Math.max(200, Math.min(720, Math.round(document.getElementById("browser-viewport").clientHeight))),
      // Every frame, never every 4th: Chrome drops the skipped frames for good,
      // so a click that repaints the page once or twice left the old picture on
      // screen until something else moved ("click, then it freezes"). The frame
      // rate is bounded by pacing the acks instead (acknowledgeFrame).
      everyNthFrame: 1,
    });
    bindScreenInput();
  };
  ws.onmessage = (ev) => { if (cdpWs === ws) handleCdpMessage(ev.data); };
  ws.onclose = () => {
    if (cdpWs === ws) { cdpWs = null; cdpFrameState = null; setScreenActive(false); }
  };
  ws.onerror = () => {
    /* onclose follows */
  };
}

function cdpSend(method, params) {
  if (!cdpWs || cdpWs.readyState !== WebSocket.OPEN) return;
  cdpMsgId += 1;
  cdpWs.send(JSON.stringify({ id: cdpMsgId, method, params: params || {} }));
}

function handleCdpMessage(data) {
  let msg;
  try {
    msg = JSON.parse(data);
  } catch {
    return;
  }
  if (msg.method === "Page.screencastFrame" && cdpFrameState) {
    const state = cdpFrameState;
    // Keep just the newest queued JPEG while a prior image is decoding.
    if (state.pending) acknowledgeFrame(state, state.pending.sessionId);
    state.pending = msg.params;
    paintCdpFrame(state);
  }
}

// Chrome sends the next screencast frame only once the previous one is
// acknowledged, so the ack rate is the frame rate. Spacing acks keeps a page
// that never stops animating at ~20 fps (measured: 20 fps / 225 KB/s, against
// 58 fps / 645 KB/s unpaced) without ever losing the final frame.
const SCREENCAST_MIN_FRAME_MS = 50;
function acknowledgeFrame(state, sessionId) {
  const now = performance.now();
  const at = Math.max(now, state.nextAckAt || 0);
  state.nextAckAt = at + SCREENCAST_MIN_FRAME_MS;
  const send = () => {
    if (state.ws.readyState === WebSocket.OPEN) {
      state.ws.send(JSON.stringify({ id: ++cdpMsgId, method: "Page.screencastFrameAck", params: { sessionId } }));
    }
  };
  if (at > now) setTimeout(send, at - now);
  else send();
}

async function paintCdpFrame(state) {
  if (state.busy || !state.pending) return;
  const frame = state.pending;
  state.pending = null;
  state.busy = true;
  try {
    const decoded = new Image();
    decoded.src = "data:image/jpeg;base64," + frame.data;
    await decoded.decode();
    if (cdpFrameState !== state || !browserTabActive || browserMode !== "ai") return;
    document.getElementById("browser-screen").src = decoded.src;
    lastFrameMeta = frame.metadata;
    setScreenActive(true);
  } catch { /* A bad frame must not stall the stream. */ }
  finally {
    acknowledgeFrame(state, frame.sessionId);
    state.busy = false;
    if (cdpFrameState === state) paintCdpFrame(state);
  }
}

function detachScreencast() {
  screencastAttachGeneration += 1;
  screencastAttachPending = false;
  cdpFrameState = null;
  if (cdpWs) {
    try { cdpSend("Page.stopScreencast"); } catch {}
    try { cdpWs.close(); } catch {}
    cdpWs = null;
  }
  setScreenActive(false);
}

function setScreenActive(on) {
  const vp = document.getElementById("browser-viewport");
  if (vp) vp.classList.toggle("active", on);
}

function screenCoords(e) {
  const img = document.getElementById("browser-screen");
  const m = lastFrameMeta;
  const rect = img.getBoundingClientRect();
  if (!m || !rect.width || !rect.height) return null;
  return {
    x: Math.round(((e.clientX - rect.left) / rect.width) * m.deviceWidth),
    y: Math.round(((e.clientY - rect.top) / rect.height) * m.deviceHeight),
  };
}

function cdpButton(b) {
  return b === 2 ? "right" : b === 1 ? "middle" : "left";
}

function bindScreenInput() {
  if (screenInputBound) return;
  screenInputBound = true;
  const img = document.getElementById("browser-screen");
  img.setAttribute("tabindex", "0");

  let pendingMove = null;
  let moveFramePending = false;
  img.addEventListener("mousemove", (e) => {
    const c = screenCoords(e);
    if (!c) return;
    pendingMove = c;
    if (moveFramePending) return;
    moveFramePending = true;
    requestAnimationFrame(() => {
      moveFramePending = false;
      const point = pendingMove;
      pendingMove = null;
      if (point) cdpSend("Input.dispatchMouseEvent", { type: "mouseMoved", x: point.x, y: point.y });
    });
  });
  img.addEventListener("mousedown", (e) => {
    const c = screenCoords(e);
    if (!c) return;
    img.focus();
    cdpSend("Input.dispatchMouseEvent", { type: "mousePressed", x: c.x, y: c.y, button: cdpButton(e.button), clickCount: 1 });
  });
  img.addEventListener("mouseup", (e) => {
    const c = screenCoords(e);
    if (c) cdpSend("Input.dispatchMouseEvent", { type: "mouseReleased", x: c.x, y: c.y, button: cdpButton(e.button), clickCount: 1 });
  });
  img.addEventListener("contextmenu", (e) => e.preventDefault());
  img.addEventListener(
    "wheel",
    (e) => {
      const c = screenCoords(e);
      if (!c) return;
      e.preventDefault();
      cdpSend("Input.dispatchMouseEvent", { type: "mouseWheel", x: c.x, y: c.y, deltaX: e.deltaX, deltaY: e.deltaY });
    },
    { passive: false }
  );

  img.addEventListener("keydown", (e) => {
    sendKey(e, "keyDown");
    if (e.key.length === 1) {
      cdpSend("Input.dispatchKeyEvent", { type: "char", text: e.key, key: e.key });
    }
    if (["Tab", "Enter", " ", "Backspace", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
    }
  });
  img.addEventListener("keyup", (e) => sendKey(e, "keyUp"));
}

function sendKey(e, type) {
  cdpSend("Input.dispatchKeyEvent", {
    type,
    key: e.key,
    code: e.code,
    windowsVirtualKeyCode: e.keyCode,
    nativeVirtualKeyCode: e.keyCode,
  });
}

// ── External browser plus optional CDP preview ──
// Human browsing opens the system browser in its own process. The Mymux window
// never hosts the third-party page, so a busy site cannot own its UI thread.
function setBrowserMode(mode) {
  browserMode = mode;
  document.getElementById("mode-native").classList.toggle("active", mode === "native");
  document.getElementById("mode-ai").classList.toggle("active", mode === "ai");
  document.getElementById("browser-nav").style.display = "";
  document.getElementById("browser-ai-controls").style.display = mode === "ai" ? "" : "none";
  document.getElementById("browser-conn").style.display = mode === "ai" ? "" : "none";
  const pageTabs = document.getElementById("browser-page-tabs");
  if (pageTabs) pageTabs.style.display = mode === "ai" && browserPages.length ? "flex" : "none";
  const conn = document.getElementById("browser-conn");
  if (conn) conn.classList.toggle("browser-info-open", browserInfoOpen && mode === "ai");
  for (const id of ["nav-back", "nav-forward", "nav-reload"]) {
    const button = document.getElementById(id);
    if (button) {
      if (button.dataset.aiTitle == null) button.dataset.aiTitle = button.title;
      button.disabled = mode !== "ai";
      button.title = mode === "ai" ? button.dataset.aiTitle || button.title : "Use the system browser window";
    }
  }

  if (mode === "native") {
    // AI preview → external browsing: stop frames; the external browser is
    // independent and remains available in its own window.
    detachScreencast();
    setScreenActive(false);
    showBrowserStart("external");
  } else {
    nativeNavigationSequence += 1;
    // External browsing → AI preview. Attach only after the user opts in.
    if (browserTabActive) refreshBrowserStatus();
  }
}

let nativeNavigationSequence = 0;
let nativeAddressDirty = false;
let nativeNavigationStatusTimer = null;
function setBrowserNavigationStatus(state, text) {
  const status = document.getElementById("browser-nav-status");
  if (!status) return;
  if (nativeNavigationStatusTimer) clearTimeout(nativeNavigationStatusTimer);
  nativeNavigationStatusTimer = null;
  status.textContent = text;
  status.classList.toggle("is-error", state === "error");
  status.classList.toggle("hidden", !text);
  if (text && state === "sent") {
    nativeNavigationStatusTimer = setTimeout(() => {
      status.classList.add("hidden");
      status.textContent = "";
      nativeNavigationStatusTimer = null;
    }, 8000);
  }
}

function showBrowserStart(state = "home", detail = "") {
  const placeholder = document.getElementById("browser-placeholder");
  placeholder.dataset.state = state;
  const message = state === "external"
    ? (/^ko/i.test(navigator.language)
      ? "웹 페이지는 별도 브라우저 창에서 열립니다. 무거운 페이지도 Mymux 터미널을 멈추지 않습니다."
      : "Pages open in a separate system browser so heavy websites cannot block Mymux.")
    : state === "loading" ? browserText("loading") : state === "error" ? browserText("error") : "";
  document.getElementById("browser-start-message").textContent = message;
  const title = document.querySelector("#browser-placeholder h2");
  if (title) title.textContent = state === "external"
    ? (/^ko/i.test(navigator.language) ? "분리된 브라우저로 안전하게 열기" : "Browse in an isolated window")
    : "";
  document.getElementById("browser-start-error").textContent = detail;
  document.getElementById("browser-retry").hidden = state !== "error";
}

function showBrowserHome() {
  nativeNavigationSequence += 1;
  nativeAddressDirty = false;
  nativeCurrentUrl = "";
  document.getElementById("nav-url").value = "";
  if (browserMode !== "native") setBrowserMode("native");
  showBrowserStart("external");
  document.getElementById("browser-start-input").focus();
}

async function nativeNavigate(input) {
  let url;
  try { url = resolveBrowserInput(input); }
  catch (e) { toast(String(e.message || e), true); return; }
  if (!url) return;
  document.getElementById("nav-url").value = url;
  nativeAddressDirty = false;
  if (browserMode === "ai") {
    if (cdpWs?.readyState === WebSocket.OPEN) {
      setBrowserNavigationStatus("pending", browserText("navSending"));
      cdpSend("Page.navigate", { url });
      setBrowserNavigationStatus("sent", browserText("navSent"));
    }
    else { document.getElementById("browser-url").value = url; launchBrowser(); }
    return;
  }
  const sequence = ++nativeNavigationSequence;
  nativeCurrentUrl = url;
  setBrowserNavigationStatus("pending", browserText("navSending"));
  try {
    await invoke("open_external", { path: url });
    if (sequence !== nativeNavigationSequence) return;
    setBrowserNavigationStatus("sent", /^ko/i.test(navigator.language)
      ? "기본 브라우저에서 열었습니다. 페이지 탐색은 해당 창에서 계속하세요."
      : "Opened in your system browser. Continue browsing in that window.");
    showBrowserStart("external", url);
  } catch (e) {
    if (sequence !== nativeNavigationSequence) return;
    showBrowserStart("error", String(e));
    setBrowserNavigationStatus("error", String(e));
  }
}

// ── Session persistence + close prompt ──
// Serialize a tab's pane layout (DOM tree) into a saveable structure.
// A leaf → { leaf: <pane session> }; a split container → { dir, children: [...] }.
function saveTeamSession(entry, pane) {
  if (pane?.autoTeam) {
    entry.lastCmd = null;
    if (pane.autoTeam.ptyInstance) entry.autoTeam = pane.autoTeam;
  }
  return entry;
}

function savedTeamForReattach(session) {
  const team = session.autoTeam;
  return team?.lead === "claude" && typeof team.ptyInstance === "string" && team.ptyInstance &&
    typeof team.teamId === "string" && Array.isArray(team.workers) && Array.isArray(team.warnings)
    ? team : null;
}

function serializePane(el) {
  if (el.classList && el.classList.contains("pane-leaf")) {
    const id = Number(el.dataset.ptyId);
    const t = terminals.get(id);
    return { leaf: saveTeamSession({ ...(t && t.session ? t.session : { kind: "local", shell: null, cwd: null }), sessionKey: t?.sessionKey || null }, t) };
  }
  const dir = el.classList && el.classList.contains("vertical") ? "vertical" : "horizontal";
  const children = [...el.children]
    .filter((c) => c.classList && (c.classList.contains("pane-leaf") || c.classList.contains("pane-container")))
    .map(serializePane);
  return { dir, children };
}

function collectSession() {
  const arr = [];
  for (const [, tab] of tabs) {
    if (tab.panes && tab.panes.length > 1 && tab.rootEl) {
      // Multi-pane tab → persist the full split layout (tree).
      const teamNamed = tab.label?.startsWith("협업 · ") && tab.panes.some(id => terminals.get(id)?.autoTeam);
      arr.push({ label: tab.label, tree: serializePane(tab.rootEl), ...(teamNamed && { teamNamed: true }) });
    } else if (tab.session) {
      // Single-pane tab → flat entry (backward-compatible with v1). Pull the
      // live pane's remembered command (tab.session is a separate object that
      // isn't updated as the user types).
      const t0 = tab.panes && terminals.get(tab.panes[0]);
      const lastCmd = (t0 && t0.session && t0.session.lastCmd) || tab.session.lastCmd || null;
      // `||` cannot pick between these: an empty array is truthy, so a pane
      // whose memos were all deleted would resurrect the saved copy.
      const live = t0 && t0.session ? normalizeMemos(t0.session) : [];
      const memos = live.length ? live : normalizeMemos(tab.session);
      const activeMemoId =
        (t0 && t0.session && t0.session.activeMemoId) || tab.session.activeMemoId || null;
      const entry = { ...tab.session, lastCmd, memos, activeMemoId, label: tab.label, sessionKey: t0?.sessionKey || tab.session.sessionKey || null };
      delete entry.memo; // migrated into `memos`; do not keep writing the old shape
      arr.push(saveTeamSession(entry, t0));
    }
  }
  return { version: 2, tabs: arr };
}

// Rebuild a saved pane tree into `parentEl`, spawning each leaf's terminal.
async function buildPaneNode(parentEl, node) {
  if (node && node.leaf) {
    const s = node.leaf;
    if (s.kind === "ssh") {
      const sshArgs = ["-p", String(s.port || 22)];
      if (s.keyPath) sshArgs.push("-i", s.keyPath);
      let tmuxCommand = null;
      if (s.tmux) {
        const name = (s.tmuxName || "").trim().replace(/[^A-Za-z0-9_.-]/g, "");
        sshArgs.push("-t");
        tmuxCommand = name ? `tmux new-session -A -s ${name}` : "tmux attach || tmux new-session";
      }
      sshArgs.push(s.target);
      if (tmuxCommand) sshArgs.push(tmuxCommand);
      const id = await createPane(parentEl, "ssh", sshArgs, undefined, s.sessionKey);
      const t = terminals.get(id);
      if (t) {
        t.sshTarget = s.target;
        t.session = { ...s };
        t.remotePath = s.remotePath || s.cwd || null;
        t.cwd = s.cwd || null;
        markMemoIndicator(id);
      }
      // A restored key/agent-auth pane has enough non-secret information to
      // reopen its SFTP channel. Password-auth panes intentionally do not.
      if (s.auth === "key" && s.host && s.username) {
        await attachSftpToPane(
          id,
          {
            host: s.host,
            port: s.port || 22,
            username: s.username,
            password: null,
            keyPath: s.keyPath || null,
          },
          false,
        );
      }
    } else {
      const team = savedTeamForReattach(s);
      const id = await createPane(parentEl, s.shell || getDefaultShellId(), null, s.cwd || undefined,
        s.autoTeam && !team ? null : s.sessionKey, team);
      const t = terminals.get(id);
      if (t) {
        t.session = {
          kind: "local",
          shell: s.shell || null,
          cwd: t.cwd || s.cwd || null,
          lastCmd: s.autoTeam ? null : s.lastCmd || null,
          memos: normalizeMemos(s),
          activeMemoId: s.activeMemoId || null,
        };
        markMemoIndicator(id);
      }
    }
    return;
  }
  const dir = node && node.dir === "vertical" ? "vertical" : "horizontal";
  const container = document.createElement("div");
  container.className = "pane-container " + dir;
  container.style.cssText = "flex:1 1 0;min-width:0;min-height:0;";
  parentEl.appendChild(container);
  const kids = (node && node.children) || [];
  for (let i = 0; i < kids.length; i++) {
    if (i > 0) {
      const divider = document.createElement("div");
      divider.className = "pane-divider";
      container.appendChild(divider);
      setupDividerDrag(divider, container, dir);
    }
    await buildPaneNode(container, kids[i]);
  }
}

// Restore a multi-pane tab from its saved split tree.
async function restoreTabFromTree(tabData) {
  terminalWelcome.style.display = "none";
  const tabIdx = tabCounter++;
  const tabEl = document.createElement("div");
  tabEl.className = "terminal-instance active";
  terminalContainer.appendChild(tabEl);

  await buildPaneNode(tabEl, tabData.tree);

  const rootEl = [...tabEl.children].find((c) => c.classList && c.classList.contains("pane-container"));
  const paneIds = [...tabEl.querySelectorAll(".pane-leaf")]
    .map((el) => Number(el.dataset.ptyId))
    .filter((n) => !Number.isNaN(n) && terminals.has(n));
  if (paneIds.length === 0 || !rootEl) {
    tabEl.remove();
    return;
  }
  const teamEnded = tabData.teamNamed && !paneIds.some(id => terminals.get(id)?.autoTeam);
  const label = teamEnded ? sessionLabelFor(terminals.get(paneIds[0])) : tabData.label || "Terminal";
  tabs.set(tabIdx, {
    el: tabEl,
    rootEl,
    panes: paneIds,
    label,
    session: terminals.get(paneIds[0]) ? terminals.get(paneIds[0]).session : null,
  });
  addTab(tabIdx, label);
  switchToTab(tabIdx);
  refreshSessionList();
}

async function saveSessionNow() {
  try {
    await invoke("session_save", { data: collectSession() });
    return true;
  } catch (e) {
    console.error("session_save failed", e);
    toast(`Could not save sessions: ${e}`, true);
    return false;
  }
}

async function restoreSession() {
  let data = null;
  try {
    data = await invoke("session_load");
  } catch (e) {
    console.error("session_load failed", e);
  }
  if (!data || !Array.isArray(data.tabs) || data.tabs.length === 0) return false;

  const pwSessions = [];
  for (const s of data.tabs) {
    try {
      if (s.tree) {
        await restoreTabFromTree(s);
      } else if (s.kind === "ssh") {
        if (s.auth === "key") {
          // Key/agent auth → reconnect automatically (no secret needed).
          await doSshConnect({
            target: s.target,
            username: s.username,
            host: s.host,
            port: s.port,
            password: null,
            keyPath: s.keyPath || null,
            auth: "key",
            tmux: !!s.tmux,
            tmuxName: s.tmuxName || null,
            lastCmd: s.lastCmd || null,
            memos: normalizeMemos(s),
            activeMemoId: s.activeMemoId || null,
            sessionKey: s.sessionKey || null,
          });
        } else {
          pwSessions.push(s); // password auth → prompt below
        }
      } else {
        const team = savedTeamForReattach(s);
        const pid = await spawnTerminal(s.shell || undefined, s.cwd || undefined,
          s.autoTeam && !team ? null : s.sessionKey || null, team ? { autoTeam: team } : null);
        const t = pid != null ? terminals.get(pid) : null;
        if (t && t.session && s.lastCmd && !s.autoTeam) t.session.lastCmd = s.lastCmd;
        const restoredMemos = normalizeMemos(s);
        if (t && t.session && restoredMemos.length) {
          t.session.memos = restoredMemos;
          t.session.activeMemoId = s.activeMemoId || null;
          markMemoIndicator(pid);
        }
      }
    } catch (e) {
      console.error("restore tab failed", e);
    }
  }

  // Password-auth SSH sessions: prompt one at a time.
  for (const s of pwSessions) {
    await promptSshPasswordRestore(s);
  }

  // Offer to re-run the commands that were running before quit (claude/codex…).
  try { await maybeReplayCommands(); } catch (e) { console.error("replay prompt failed", e); }

  return tabs.size > 0;
}

// ── Command replay: after restore, offer to re-run each pane's last command ──
function commandReplayEnabled() {
  try { return localStorage.getItem("mymux.replayCommands") !== "false"; } catch { return true; }
}
async function maybeReplayCommands() {
  if (!commandReplayEnabled()) return;
  const cands = [];
  for (const [pid, t] of terminals) {
    const cmd = t.session && t.session.lastCmd;
    if (cmd) cands.push({ id: pid, cmd, label: t.label || "Terminal" });
  }
  if (!cands.length) return;
  const chosen = await promptReplayCommands(cands);
  for (const c of chosen) scheduleReplay(c.id, c.cmd);
}
// Fire the remembered command once the pane's shell prompt is ready. 133;A
// (prompt start) is the reliable local trigger; a timed fallback covers SSH /
// shells without Mymux shell-integration.
function scheduleReplay(id, cmd) {
  const t = terminals.get(id);
  if (!t) return;
  t.pendingReplay = cmd;
  if (atIntegratedPrompt(t)) { firePendingReplay(id); return; }
  // No shell-integration (SSH to a plain server): the remote prompt appears
  // after a network round-trip, so a fixed delay is unreliable. armReplaySettle
  // (called from the read loop) fires ~700ms after the prompt output settles;
  // this hard cap guarantees it still runs if no output ever arrives.
  if (t._replayFallback) clearTimeout(t._replayFallback);
  t._replayFallback = setTimeout(() => firePendingReplay(id), 6000);
}
// Re-armed on each output burst for a pane awaiting replay: once output has been
// quiet for a beat, the remote prompt is up → send the command.
function armReplaySettle(id, t) {
  if (!t.pendingReplay) return;
  if (t._replaySettle) clearTimeout(t._replaySettle);
  t._replaySettle = setTimeout(() => firePendingReplay(id), 700);
}
function firePendingReplay(id) {
  const t = terminals.get(id);
  if (!t || !t.pendingReplay) return;
  const cmd = t.pendingReplay;
  t.pendingReplay = null;
  if (t._replayFallback) { clearTimeout(t._replayFallback); t._replayFallback = null; }
  if (t._replaySettle) { clearTimeout(t._replaySettle); t._replaySettle = null; }
  invoke("pty_write", { id, data: cmd + "\r" });
}
// Batch confirm modal: one list, checkboxes (default on), run selected.
function promptReplayCommands(cands) {
  return new Promise((resolve) => {
    const modal = document.getElementById("replay-modal");
    const list = document.getElementById("replay-list");
    const btnRun = document.getElementById("replay-run");
    const btnSkip = document.getElementById("replay-skip");
    const chkOff = document.getElementById("replay-disable");
    if (!modal || !list) { resolve([]); return; }
    list.innerHTML = "";
    cands.forEach((c, i) => {
      const row = document.createElement("label");
      row.className = "chk-row";
      row.innerHTML = `<input type="checkbox" data-i="${i}" checked /> <b>${esc(c.label)}</b> — <code>${esc(c.cmd)}</code>`;
      list.appendChild(row);
    });
    if (chkOff) chkOff.checked = false;
    modal.classList.remove("hidden");

    function cleanup() {
      modal.classList.add("hidden");
      btnRun.removeEventListener("click", onRun);
      btnSkip.removeEventListener("click", onSkip);
    }
    function finish(chosen) {
      if (chkOff && chkOff.checked) { try { localStorage.setItem("mymux.replayCommands", "false"); } catch {} }
      cleanup();
      resolve(chosen);
    }
    function onRun() {
      const picked = [];
      list.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
        if (cb.checked) { const c = cands[Number(cb.dataset.i)]; if (c) picked.push(c); }
      });
      finish(picked);
    }
    function onSkip() { finish([]); }
    btnRun.addEventListener("click", onRun);
    btnSkip.addEventListener("click", onSkip);
  });
}

// Password-only prompt used by session restore AND favorite clicks.
// `s` carries target/username/host/port(/keyPath/tmux/tmuxName).
function promptSshPassword(s) {
  return promptSshPasswordRestore(s);
}
function promptSshPasswordRestore(s) {
  return new Promise((resolve) => {
    const modal = document.getElementById("sshpw-modal");
    const input = document.getElementById("sshpw-input");
    const btnConnect = document.getElementById("sshpw-connect");
    const btnSkip = document.getElementById("sshpw-skip");
    document.getElementById("sshpw-target").textContent =
      `${s.username}@${s.host}:${s.port} — enter your password to reconnect`;
    input.value = "";
    modal.classList.remove("hidden");
    setTimeout(() => input.focus(), 50);

    function cleanup() {
      modal.classList.add("hidden");
      btnConnect.removeEventListener("click", onConnect);
      btnSkip.removeEventListener("click", onSkip);
      input.removeEventListener("keydown", onKey);
    }
    async function onConnect() {
      const password = input.value || null;
      cleanup();
      await doSshConnect({
        target: s.target,
        username: s.username,
        host: s.host,
        port: s.port,
        password,
        keyPath: s.keyPath || null,
        auth: "password",
        tmux: !!s.tmux,
        tmuxName: s.tmuxName || null,
        lastCmd: s.lastCmd || null,
        memos: normalizeMemos(s),
        activeMemoId: s.activeMemoId || null,
        sessionKey: s.sessionKey || null,
      });
      resolve();
    }
    function onSkip() {
      cleanup();
      resolve();
    }
    function onKey(e) {
      if (e.key === "Enter") onConnect();
      else if (e.key === "Escape") onSkip();
    }
    btnConnect.addEventListener("click", onConnect);
    btnSkip.addEventListener("click", onSkip);
    input.addEventListener("keydown", onKey);
  });
}

function closePref() {
  try { return localStorage.getItem("mymux.sessionPref") || "ask"; } catch { return "ask"; }
}
function setClosePref(v) {
  try { localStorage.setItem("mymux.sessionPref", v); } catch {}
}

let closeAppWindow = null;

async function setupWindowControls(win = window.__TAURI__?.window?.getCurrentWindow?.()) {
  if (!IS_WINDOWS || !win?.isDecorated || (await win.isDecorated()) !== false) return;

  const controls = document.getElementById("window-controls");
  const maximize = document.getElementById("window-maximize");
  const refreshMaximize = async () => {
    const maximized = await win.isMaximized();
    maximize.classList.toggle("maximized", maximized);
    maximize.title = maximized ? "Restore" : "Maximize";
    maximize.setAttribute("aria-label", maximize.title);
  };
  const reportError = (error) => console.warn("Window control failed", error);
  document.getElementById("window-minimize").addEventListener("click", () => win.minimize().catch(reportError));
  maximize.addEventListener("click", () => win.toggleMaximize().then(refreshMaximize).catch(reportError));
  document.getElementById("window-close").addEventListener("click", () => win.close().catch(reportError));

  const toolbar = document.getElementById("toolbar");
  toolbar.setAttribute("data-tauri-drag-region", "");
  toolbar.querySelector("h1").setAttribute("data-tauri-drag-region", "deep");
  document.getElementById("toolbar-actions").setAttribute("data-tauri-drag-region", "");
  controls.classList.remove("hidden");

  let resizeTimer;
  await win.onResized(() => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => refreshMaximize().catch(reportError), 100);
  });
  await refreshMaximize();
}

async function setupCloseHandler() {
  try {
    const winApi = window.__TAURI__ && window.__TAURI__.window;
    if (!winApi || !winApi.getCurrentWindow) return; // graceful: X closes normally
    closeAppWindow = winApi.getCurrentWindow();
    await closeAppWindow.onCloseRequested(async (event) => {
      event.preventDefault();
      await handleCloseRequest();
    });

    document.getElementById("close-cancel").addEventListener("click", () => {
      document.getElementById("close-modal").classList.add("hidden");
      // The external browser cannot cover this dialog.
    });
    document.getElementById("close-save").addEventListener("click", async () => {
      if (document.getElementById("close-remember-pref").checked) setClosePref("always");
      if (!await saveSessionNow()) return;
      try { await invoke("terminal_shutdown", {}); }
      catch (e) { toast(`Could not stop terminal sessions: ${e}`, true); return; }
      await destroyWindow();
    });
    document.getElementById("close-forget").addEventListener("click", async () => {
      if (document.getElementById("close-remember-pref").checked) setClosePref("never");
      try {
        await invoke("session_clear");
        await invoke("terminal_shutdown", {});
      } catch (e) { toast(`Could not close terminal sessions: ${e}`, true); return; }
      await destroyWindow();
    });
    document.getElementById("close-background").addEventListener("click", async () => {
      if (!await saveSessionNow()) return;
      const sessionKeys = [...terminals.values()].map(t => t.sessionKey).filter(Boolean);
      try {
        const kept = await invoke("terminal_background_handoff", { sessionKeys });
        if (sessionKeys.length && (!Array.isArray(kept) || kept.length !== sessionKeys.length)) {
          throw Error("The background server did not confirm every terminal session.");
        }
      } catch (e) { toast(`Could not keep sessions running: ${e}`, true); return; }
      await destroyWindow();
    });
  } catch (e) {
    console.error("close handler setup failed", e);
  }
}

async function destroyWindow() {
  await closeSessionsWindow();
  try {
    await closeAppWindow.destroy();
  } catch (e) {
    console.error("window destroy failed", e);
  }
}

async function handleCloseRequest() {
  // The native browser webview floats above ALL HTML, including this close
  // dialog — if it's showing, the modal would be trapped behind it and the app
  // would appear frozen (only the browser responds). Hide it first; the
  // close-cancel handler restores it if the user backs out.
  const pref = closePref();
  if (pref === "always") {
    if (!await saveSessionNow()) return;
    try { await invoke("terminal_shutdown", {}); }
    catch (e) { toast(`Could not stop terminal sessions: ${e}`, true); return; }
    await destroyWindow();
    return;
  }
  if (pref === "never") {
    try {
      await invoke("session_clear");
      await invoke("terminal_shutdown", {});
    } catch (e) { toast(`Could not close terminal sessions: ${e}`, true); return; }
    await destroyWindow();
    return;
  }
  document.getElementById("close-remember-pref").checked = false;
  document.getElementById("close-modal").classList.remove("hidden");
}

function createXterm() {
  return new Terminal({
    cursorBlink: true,
    fontSize: terminalFontSize,
    // Letter spacing (자간) — a persisted ratio of the font size so it scales with
    // Ctrl +/- zoom. Default ≈0.1 (~20% of a monospace cell) because Korean/CJK
    // glyphs look cramped at 0; adjustable from the toolbar (자−/자+).
    letterSpacing: effectiveLetterSpacing(),
    // The toolbar selector persists this safe font-stack key. Missing fonts
    // automatically fall through to another installed monospace family.
    fontFamily: terminalFontFamily(),
    fontWeight: 300,
    fontWeightBold: 500,
    theme: terminalTheme(),
    // OSC 8 hyperlinks (what modern CLIs emit) are routed here, not through the
    // WebLinks addon. Without this xterm uses its own default — confirm() then
    // window.open() — which a Tauri webview silently swallows (#42).
    linkHandler: { activate: handleTerminalLink },
    // What lets a selection override a program that has mouse tracking on.
    // xterm asks shouldForceSelection(), which is Shift everywhere EXCEPT macOS,
    // where it is Option AND this option — off by default, so on a Mac there was
    // no way at all to select inside a tracking program. Turning it on gives the
    // Mac the same escape hatch every other platform already had (and is what
    // Terminal.app/iTerm2 train the fingers to expect), and it is what the drag
    // reclaim in createPane replays to start a selection (#45).
    macOptionClickForcesSelection: true,
  });
}

function addTab(tabIdx, label) {
  const tab = document.createElement("div");
  tab.className = "tab";
  tab.dataset.id = tabIdx;
  tab.innerHTML = `
    <span>${esc(label)}</span>
    <span class="tab-rename" title="Rename">&#9998;</span>
    <span class="tab-close" title="Close">&times;</span>
  `;
  tab.addEventListener("click", (e) => {
    if (e.target.classList.contains("tab-close")) {
      requestCloseTab(tabIdx);
    } else if (e.target.classList.contains("tab-rename")) {
      e.stopPropagation();
      startRenameTabInBar(tabIdx, tab);
    } else {
      switchToTab(tabIdx);
    }
  });
  tab.addEventListener("dblclick", (e) => {
    if (e.target.classList.contains("tab-close")) return;
    e.stopPropagation();
    startRenameTabInBar(tabIdx, tab);
  });
  tab.title = "Double-click to rename · drop a session here to move it to this tab";
  // Dropping a session onto this header is handled by startPaneDrag, which
  // hit-tests the header itself on every mouse move. No HTML5 drop target here:
  // `dragDropEnabled` is on for the explorer's OS file drop, and with that on
  // the webview never delivers HTML5 drag events at all (see refreshSessionList).
  const newTabButton = document.getElementById("btn-tab-new");
  if (newTabButton) terminalTabs.insertBefore(tab, newTabButton);
  else terminalTabs.appendChild(tab);
}

// Ask before reconnecting saved sessions so an update/restart never silently
// reopens terminals the user no longer wants. The saved data remains intact
// when the user chooses a fresh start and can be offered again next launch.
async function promptRestorePreviousSession() {
  let saved = null;
  try { saved = await invoke("session_load"); } catch (e) { console.error("session_load failed", e); }
  if (!saved || !Array.isArray(saved.tabs) || saved.tabs.length === 0) return false;

  const modal = document.getElementById("restore-session-modal");
  const yes = document.getElementById("restore-session-yes");
  const no = document.getElementById("restore-session-no");
  const close = document.getElementById("restore-session-close");
  if (!modal || !yes || !no) return true;
  return new Promise((resolve) => {
    const finish = (restore) => {
      modal.classList.add("hidden");
      yes.removeEventListener("click", onYes);
      no.removeEventListener("click", onNo);
      close?.removeEventListener("click", onNo);
      modal.removeEventListener("click", onBackdrop);
      modal.removeEventListener("keydown", onKey);
      resolve(restore);
    };
    const onYes = () => finish(true);
    const onNo = async () => {
      try { await invoke("terminal_shutdown", {}); }
      catch (e) { toast(`Could not stop previous terminal sessions: ${e}`, true); }
      finish(false);
    };
    const onBackdrop = (e) => { if (e.target === modal) onNo(); };
    const onKey = (e) => { if (e.key === "Escape") onNo(); };
    yes.addEventListener("click", onYes);
    no.addEventListener("click", onNo);
    close?.addEventListener("click", onNo);
    modal.addEventListener("click", onBackdrop);
    modal.addEventListener("keydown", onKey);
    modal.classList.remove("hidden");
    yes.focus();
  }).then((restore) => restore ? restoreSession() : false);
}

// Post-update changelog: on the first launch of a new version, show what
// changed. The notes are stashed in localStorage by the update button right
// before installing (the updater manifest is no longer queryable once we ARE
// the latest version). A fresh install — no last-run version and an empty
// localStorage — stays silent.
async function maybeShowWhatsNew() {
  let current = null;
  try { current = await window.__TAURI__.app.getVersion(); } catch {}
  if (!current) return;

  const LAST_KEY = "mymuxLastRunVersion";
  const NOTES_KEY = "mymuxPendingUpdateNotes";
  let last = null, pending = null, storeCount = 0;
  try {
    last = localStorage.getItem(LAST_KEY);
    storeCount = localStorage.length;
    pending = JSON.parse(localStorage.getItem(NOTES_KEY) || "null");
    localStorage.setItem(LAST_KEY, current);
    localStorage.removeItem(NOTES_KEY);
  } catch {}

  if (last === current) return; // same version as last run
  // No recorded version yet: an existing profile (any stored state) means we
  // just updated from a build that predates this tracking — still announce.
  if (!last && storeCount === 0) return;

  const modal = document.getElementById("whatsnew-modal");
  if (!modal) return;
  const versionEl = document.getElementById("whatsnew-version");
  const notesEl = document.getElementById("whatsnew-notes");
  if (versionEl) versionEl.textContent = `v${current} 업데이트가 완료되었습니다.`;
  if (notesEl) {
    notesEl.textContent = pending && pending.version === current && pending.body
      ? String(pending.body)
      : "세션 레이아웃과 안정성 개선, 사용성 업데이트가 포함되어 있습니다.";
  }

  const ok = document.getElementById("whatsnew-ok");
  const close = document.getElementById("whatsnew-close");
  const hide = () => modal.classList.add("hidden");
  ok?.addEventListener("click", hide);
  close?.addEventListener("click", hide);
  modal.addEventListener("click", (e) => { if (e.target === modal) hide(); });
  modal.addEventListener("keydown", (e) => { if (e.key === "Escape") hide(); });
  modal.classList.remove("hidden");
  ok?.focus();
}

function requestCloseTab(tabIdx) {
  const tabInfo = tabs.get(tabIdx);
  if (!tabInfo) return;
  pendingTabCloseId = tabIdx;
  const modal = document.getElementById("tab-close-modal");
  const message = document.getElementById("tab-close-message");
  if (message) {
    const label = terminalTabs.querySelector(`.tab[data-id="${tabIdx}"] span:not(.tab-close):not(.tab-rename)`)?.textContent || "this terminal";
    message.textContent = `Close “${label}” and all panes in this terminal tab?`;
  }
  if (modal) {
    modal.classList.remove("hidden");
    document.getElementById("tab-close-cancel")?.focus();
  }
}

function switchToAdjacentTab(dir) {
  const tabEls = Array.from(terminalTabs.querySelectorAll(".tab"));
  if (tabEls.length < 2) return;
  const idx = tabEls.findIndex((el) => Number(el.dataset.id) === activeTabIdx);
  const nextEl = tabEls[(idx + dir + tabEls.length) % tabEls.length];
  if (nextEl) switchToTab(Number(nextEl.dataset.id));
}

function switchToTab(tabIdx) {
  if (browserTabActive) setBrowserView(false);
  if (viewerActive) setViewerView(false);
  activeTabIdx = tabIdx;
  terminalTabs.querySelectorAll(".tab").forEach((tab) => {
    tab.classList.toggle("active", Number(tab.dataset.id) === tabIdx);
  });
  tabs.forEach((t, idx) => {
    t.el.classList.toggle("active", idx === tabIdx);
  });
  const tabInfo = tabs.get(tabIdx);
  if (tabInfo && tabInfo.panes.length > 0) {
    const focusPane = tabInfo.panes.includes(focusedPaneId) ? focusedPaneId : tabInfo.panes[0];
    setFocusedPane(focusPane);
  }
  clearUnseenForTab(tabIdx); // its panes are visible now — clear activity dots
  updateBroadcastUi();       // reflect this tab's broadcast state on the toolbar
  requestAnimationFrame(() => refitAllPanes());
}

function closeTab(tabIdx) {
  const tabInfo = tabs.get(tabIdx);
  if (!tabInfo) return;

  // Close all panes in this tab
  for (const ptyId of [...tabInfo.panes]) {
    const tInfo = terminals.get(ptyId);
    if (tInfo) {
      voiceDropIfTarget(ptyId);
      detachPaneSftp(ptyId);
      invoke("pty_close", { id: ptyId });
      tInfo.term.dispose();
      terminals.delete(ptyId);
    }
  }

  tabInfo.el.remove();
  tabs.delete(tabIdx);

  const tabDom = terminalTabs.querySelector(`.tab[data-id="${tabIdx}"]`);
  if (tabDom) tabDom.remove();

  if (tabs.size > 0) {
    switchToTab(tabs.keys().next().value);
  } else {
    activeTabIdx = null;
    activeTermId = null;
    focusedPaneId = null;
    showAutoTeam(null);
    terminalWelcome.style.display = "";
  }
  refreshSessionList();
}

function sendToTerminal(command) {
  if (!activeTermId) {
    toast("No active terminal.", true);
    return;
  }
  armNotifyCycle(activeTermId); // user-launched command — its completion should notify
  invoke("pty_write", { id: activeTermId, data: command + "\r" });
  terminals.get(activeTermId)?.term.focus();
}

// ── Directory-bound commands (cwd + alias combos) ─────────────────────────
// Detect a pane's shell family so the "cd here, then run" line uses syntax
// that shell actually supports (PowerShell 5.1 has no `&&`).
function paneShellKind(t) {
  if (!t) return IS_WINDOWS ? "powershell" : "posix";
  if (isRemotePane(t)) return "posix";
  if (!IS_WINDOWS && !t.shell) return "posix";
  const s = (t.shell || (localStorage.getItem("mymux.defaultShell") || "powershell")).toLowerCase();
  if (s.includes("pwsh") || s.includes("powershell")) return "powershell";
  if (s.includes("cmd")) return "cmd";
  return "posix";
}

// One line that cds into the command's directory (when set) and runs it.
// The command only runs if the cd succeeded.
function commandComboLine(cmd, kind) {
  const dir = (cmd.cwd || "").trim();
  if (!dir) return cmd.command;
  if (kind === "powershell") return `cd '${dir.replace(/'/g, "''")}'; if ($?) { ${cmd.command} }`;
  if (kind === "cmd") return `cd /d "${dir}" && ${cmd.command}`;
  return `cd '${dir.replace(/'/g, "'\\''")}' && ${cmd.command}`;
}

const AI_CLI_COMMAND_RE = /(?:^|[;&|]\s*)(claude|codex)(?:\.exe)?(?:\s|$)/i;

// A command entered at a shell prompt is the strongest pane-owner signal. It
// prevents words printed by one AI from being mistaken for the other AI.
function presetCtxSourceFromCmd(ptyId, t, command) {
  if (!t || t.aiMode) return false;
  const m = AI_CLI_COMMAND_RE.exec(command || "");
  if (!m) return false;
  const source = m[1].toLowerCase();
  t.ctxSource = source;
  t.ctxPct = null;
  t.ctxAt = performance.now();
  t.codexDetected = source === "codex";
  if (source === "claude") t.codexModel = null;
  if (source === "claude") t.codexReasoningEffort = null;
  if (source === "codex") t.ctxEffort = null;
  setPaneAiMode(t, true);
  updateCtxUi(ptyId, t);
  if (source === "codex") {
    resetCodexSessionSnapshot();
    applyCodexSessionSnapshot();
    loadCodexLimits(ptyId);
  }
  return true;
}

function runCommandCombo(cmd, ptyId = activeTermId) {
  if (ptyId == null || !terminals.has(ptyId)) {
    toast("No active terminal.", true);
    return;
  }
  const t = terminals.get(ptyId);
  // In an AI coding session a shortcut is prompt text, so never prepend a
  // shell-only cwd change. Shell panes keep the directory-bound combo.
  const line = t.aiMode ? cmd.command : commandComboLine(cmd, paneShellKind(t));
  if (!t.aiMode) presetCtxSourceFromCmd(ptyId, t, cmd.command);
  armNotifyCycle(ptyId); // user-launched command — its completion should notify
  invoke("pty_write", { id: ptyId, data: line + "\r" });
  t.term.focus();
}

// Write a command line once the new pane's shell is ready: wait for the first
// OSC 133;A prompt mark (bash rcfile / PS prompt emit it), with a timeout
// fallback for shells without integration (ConPTY queues the input anyway).
function prepareSavedCommandLaunch(ptyId, cmd) {
  const t = terminals.get(ptyId);
  if (!t || !cmd) return;
  // AI-targeted favorites enter the same pane state immediately, before the
  // CLI has printed its first status line. The output scanner will fill in the
  // concrete model/context details moments later.
  const target = favoriteTarget(cmd);
  if (target === "ai" || target === "both") {
    const source = AI_CLI_COMMAND_RE.exec(cmd.command || "")?.[1]?.toLowerCase();
    if (source) {
      presetCtxSourceFromCmd(ptyId, t, cmd.command);
    } else {
      setPaneAiMode(t, true);
      updateCtxUi(ptyId, t);
    }
  } else {
    presetCtxSourceFromCmd(ptyId, t, cmd.command);
  }
}

function sendCommandWhenReady(ptyId, line, cmd = null) {
  const t0 = performance.now();
  const tick = () => {
    const t = terminals.get(ptyId);
    if (!t) return; // pane closed before the shell came up
    if ((t.marks && t.marks.length > 0) || performance.now() - t0 > 2500) {
      if (cmd) prepareSavedCommandLaunch(ptyId, cmd);
      armNotifyCycle(ptyId); // user-launched command — its completion should notify
      invoke("pty_write", { id: ptyId, data: line + "\r" });
      return;
    }
    setTimeout(tick, 120);
  };
  setTimeout(tick, 150);
}

// cd-button context menu: open a session AT the folder and run a saved command.
async function openSessionWithCommand(path, cmd) {
  if (currentSftpId != null) {
    const sftpId = currentSftpId;
    const targetId = sftpOwnerPaneId(sftpId);
    if (targetId == null || !terminals.has(targetId)) {
      toast("The SSH session for this server is no longer available.", true);
      return;
    }
    let resolved;
    try {
      resolved = await invoke("sftp_resolve_dir", { sessionId: sftpId, path: String(path) });
    } catch (error) {
      toast("Remote directory is unavailable: " + error, true);
      return;
    }
    const owner = terminals.get(targetId);
    if (!owner || owner.sftpId !== sftpId) return;
    const safe = resolved.replace(/'/g, "'\\''");
    armNotifyCycle(targetId);
    await invoke("pty_write", { id: targetId, data: `cd '${safe}' && ${cmd.command}\r` });
    owner.remotePath = resolved;
    owner.cwd = resolved;
    if (owner.session) {
      owner.session.remotePath = resolved;
      owner.session.cwd = resolved;
    }
    explorerGo(resolved, sftpId);
    saveSessionNow();
    const tab = findTabForPane(targetId);
    if (tab && tab.tabIdx !== activeTabIdx) switchToTab(tab.tabIdx);
    setFocusedPane(targetId);
    return;
  }
  let ptyId = null;
  if (!browserTabActive && activeTabIdx != null && focusedPaneId != null && terminals.has(focusedPaneId)) {
    ptyId = await splitPane("horizontal", path);
  } else {
    ptyId = await spawnTerminal(undefined, path);
  }
  if (ptyId != null) sendCommandWhenReady(ptyId, cmd.command, cmd);
}

function showCdCommandMenu(e, dirPath) {
  const menu = document.getElementById("cdcmd-menu");
  if (!menu) return;
  e.preventDefault();
  e.stopPropagation();
  if (!savedCmds.length) { toast("No saved commands."); return; }
  menu.innerHTML = "";
  const items = [...savedCmds].sort((a, b) => (b.favorite === true) - (a.favorite === true)).slice(0, 15);
  for (const cmd of items) {
    const item = document.createElement("button");
    item.type = "button";
    item.textContent = (cmd.favorite ? "★ " : "") + cmd.name;
    item.title = cmd.command;
    item.addEventListener("click", () => {
      menu.classList.add("hidden");
      openSessionWithCommand(dirPath, cmd);
    });
    menu.appendChild(item);
  }
  menu.style.left = `${e.clientX}px`;
  menu.style.top = `${e.clientY}px`;
  menu.classList.remove("hidden");
  const hide = (ev) => {
    if (!menu.contains(ev.target)) { menu.classList.add("hidden"); document.removeEventListener("mousedown", hide, true); }
  };
  document.addEventListener("mousedown", hide, true);
}

// ═══════════════════════════════════════════════
// SESSION LIST (right panel)
// ═══════════════════════════════════════════════

// Resolve the display name for a terminal/session (custom name wins).
function sessionLabelFor(t) {
  if (!t) return "Terminal";
  return t.customName || (t.sshTarget ? `SSH: ${t.sshTarget}` : (t.label || "Terminal"));
}

// Update a pane's working-directory label (shown next to the pane label).
function setPaneCwd(ptyId, path) {
  const t = terminals.get(ptyId);
  if (!t) return;
  t.cwd = path || null;
  if (t.session) t.session.cwd = path || null;
  const el = t.paneEl && t.paneEl.querySelector(".pane-cwd");
  if (el) {
    const lbl = t.paneEl.querySelector(".pane-label");
    const labelText = lbl ? lbl.textContent : "";
    const cwdLabel = path ? baseName(path) : "~";
    // Blank (→ hidden via .pane-cwd:empty) when it would just repeat the label.
    el.textContent = cwdLabel === labelText ? "" : cwdLabel;
    el.title = path || "";
  }
  saveSessionNow();
}

// Reorder a session within its own tab's panes — changes the session-list order
// and the #N numbering. (The split layout on screen is left as-is; moving a
// session to a *different* tab uses movePaneToTab, which relocates the pane.)
// Reorder inside one tab. This used to shuffle `tab.panes` and nothing else,
// so the list claimed an order the panes on screen did not have; the pane is
// relocated for real now and the list is re-derived from where it landed.
function reorderSessionWithin(tab, dragId, targetId, after) {
  if (!tab || dragId === targetId) return;
  const src = terminals.get(dragId);
  const target = terminals.get(targetId);
  if (!src || !target || !src.paneEl || !target.paneEl) return;
  if (!tab.panes.includes(dragId) || !tab.panes.includes(targetId)) return;

  clearPaneZoom(); // layout is about to change — drop any zoom overlay first
  try {
    // Re-tiling reparents both leaves (and any collapsed sibling) — keep pins.
    const repin = captureBottomPins();
    detachAndCollapse(src.paneEl, tab);
    // Read the target's parent only now: collapsing the source's container can
    // promote the target into its grandparent.
    if (!insertLeafBeside(src.paneEl, target.paneEl, after)) {
      // The target lost its place while we were detaching — put the pane back
      // at the end of the tab rather than leaving it orphaned off-screen.
      tab.rootEl.appendChild(src.paneEl);
    }
    syncTabPaneOrder(tab);
    repin();
    refreshSessionList();
    requestAnimationFrame(() => { refitAllPanes(); repin(); });
  } catch (e) {
    toast("세션 이동 오류: " + (e && e.message), true);
    console.error("reorderSessionWithin failed", e);
  }
}

// ── Session scratch memos 🗒 ──────────────────────────────────────────────────
// A per-session notepad holding several separate memos: a title list on the
// left, the selected memo's body on the right. Drag-selecting in the terminal
// auto-appends to the current memo (on top of the usual clipboard copy); the
// text is freely editable, can be copied in one click, saved as a .txt, and
// sent to the pane's command line — typed for review, or run outright.
//
// Memos live on t.session.memos so they ride the existing session_save/
// session_load pipeline: they survive a restart and are dropped with the pane.
// A pane holds a LIST of memos. `title` is what the user renamed it to; when
// it is empty the first non-blank body line stands in, so a memo never needs
// naming before it is useful.
const MAX_MEMO_BODY = 64 * 1024; // one memo; drag-collect can append log chunks
const MAX_MEMOS_PER_PANE = 100;  // every pane's memos share one session.json

function newMemoId() {
  return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 5);
}
function newMemo(body = "", title = "") {
  return { id: newMemoId(), title, body };
}
function memoTitle(m) {
  if (!m) return "(빈 메모)";
  if (m.title) return m.title;
  const first = (m.body || "").split("\n").find((line) => line.trim()) || "";
  return first.trim().slice(0, 200) || "(빈 메모)";
}
// Accept whatever session.json holds. An older build wrote a single `memo`
// string; read it once as memo #1 rather than dropping the user's notes.
function normalizeMemos(s) {
  if (!s) return [];
  if (Array.isArray(s.memos)) {
    return s.memos
      .filter((m) => m && typeof m === "object")
      .slice(0, MAX_MEMOS_PER_PANE)
      .map((m) => ({
        id: typeof m.id === "string" && m.id ? m.id : newMemoId(),
        title: typeof m.title === "string" ? m.title.slice(0, 200) : "",
        body: typeof m.body === "string" ? m.body.slice(-MAX_MEMO_BODY) : "",
      }));
  }
  if (typeof s.memo === "string" && s.memo.trim()) return [newMemo(s.memo)];
  return [];
}
function paneMemos(id) {
  const t = terminals.get(id);
  if (!t) return [];
  if (!t.session) return [];
  if (!Array.isArray(t.session.memos)) t.session.memos = normalizeMemos(t.session);
  return t.session.memos;
}
function activeMemo(id) {
  const list = paneMemos(id);
  if (!list.length) return null;
  const t = terminals.get(id);
  return list.find((m) => m.id === t?.session?.activeMemoId) || list[0];
}
function setActiveMemo(id, memoId) {
  const t = terminals.get(id);
  if (t && t.session) t.session.activeMemoId = memoId;
  scheduleMemoSave();
}
// Create a memo and make it current. Returns null when the pane is at its cap.
function addPaneMemo(id, body = "") {
  const t = terminals.get(id);
  if (!t) return null;
  if (!t.session) t.session = { kind: "local", shell: null, cwd: null };
  const list = paneMemos(id);
  if (list.length >= MAX_MEMOS_PER_PANE) {
    toast(`메모는 세션당 ${MAX_MEMOS_PER_PANE}개까지입니다.`, true);
    return null;
  }
  const memo = newMemo(body);
  list.unshift(memo); // newest on top, right under the ＋ button
  t.session.activeMemoId = memo.id;
  markMemoIndicator(id);
  scheduleMemoSave();
  return memo;
}
function deletePaneMemo(id, memoId) {
  const t = terminals.get(id);
  const list = paneMemos(id);
  const at = list.findIndex((m) => m.id === memoId);
  if (at < 0) return;
  list.splice(at, 1);
  // Never leave the editor with nothing to edit.
  if (!list.length) list.push(newMemo());
  if (t && t.session && t.session.activeMemoId === memoId) {
    t.session.activeMemoId = list[Math.min(at, list.length - 1)].id;
  }
  markMemoIndicator(id);
  scheduleMemoSave();
}
function setMemoBody(id, memoId, text) {
  const memo = paneMemos(id).find((m) => m.id === memoId);
  if (!memo) return;
  // Keep the most recent tail: drag-collect appends and session.json is
  // rewritten on every change.
  memo.body = text.length > MAX_MEMO_BODY ? text.slice(text.length - MAX_MEMO_BODY) : text;
  markMemoIndicator(id);
  scheduleMemoSave();
}
function setMemoTitle(id, memoId, title) {
  const memo = paneMemos(id).find((m) => m.id === memoId);
  if (!memo) return;
  // An empty title hands the name back to the first body line.
  memo.title = (title || "").trim().slice(0, 200);
  scheduleMemoSave();
}
// Drag-select auto-collect: append the selection as its own line of the
// current memo, skipping an exact repeat (onSelectionChange settles more than
// once per drag).
function appendPaneMemo(id, sel) {
  const add = (sel || "").replace(/\s+$/, "");
  if (!add) return;
  const memo = activeMemo(id) || addPaneMemo(id);
  if (!memo) return;
  const cur = memo.body || "";
  if (cur === add || cur.endsWith("\n" + add)) return;
  setMemoBody(id, memo.id, cur ? cur.replace(/\n+$/, "") + "\n" + add : add);
  if (memoPopover && Number(memoPopover.dataset.ptyId) === id) {
    renderMemoList(id);
    const ta = memoPopover.querySelector(".memo-text");
    if (ta && document.activeElement !== ta && memoPopover.dataset.memoId === memo.id) {
      ta.value = memo.body;
      ta.scrollTop = ta.scrollHeight;
    }
  }
}
let memoSaveTimer = null;
function scheduleMemoSave() {
  clearTimeout(memoSaveTimer);
  memoSaveTimer = setTimeout(saveSessionNow, 800);
}
function markMemoIndicator(id) {
  const t = terminals.get(id);
  const btn = t && t.commandShortcutsEl
    ? t.commandShortcutsEl.querySelector(".pane-command-memo")
    : null;
  if (btn) btn.classList.toggle("has-memo", paneMemos(id).some((m) => m.body.trim()));
}
function makeIconButton(className, icon, label, visibleText = "") {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.title = label;
  button.setAttribute("aria-label", label);
  button.innerHTML = icon;
  if (visibleText) {
    const text = document.createElement("span");
    text.textContent = visibleText;
    button.appendChild(text);
  }
  return button;
}
async function copyPaneMemo(id, feedbackButton = null) {
  const body = activeMemo(id)?.body || "";
  if (!body) {
    toast("복사할 메모가 없습니다.");
    return false;
  }
  const copied = await clipboardWrite(body);
  if (!copied) {
    toast("메모 복사에 실패했습니다.");
    return false;
  }
  toast("메모를 복사했습니다.");
  if (feedbackButton) flashButtonSuccess(feedbackButton, "메모 복사 완료");
  return true;
}
// Export the current memo through the OS "Save as" dialog. The file name is
// seeded from the memo's title; the backend makes it legal and writes UTF-8
// with a BOM so Notepad reads Korean correctly.
async function saveMemoAsTxt(id, feedbackButton = null) {
  const memo = activeMemo(id);
  if (!memo || !memo.body.trim()) {
    toast("저장할 내용이 없습니다.", true);
    return;
  }
  try {
    const saved = await invoke("save_text_file_as", {
      suggestedName: memoTitle(memo),
      content: memo.body,
    });
    if (!saved) return; // cancelled
    toast("저장했습니다: " + saved);
    if (feedbackButton) flashButtonSuccess(feedbackButton, "저장 완료");
  } catch (e) {
    toast("메모 저장 실패: " + String(e), true);
  }
}

// Briefly swap a tool button for a checkmark. Shared by copy and save so both
// confirm in the same place the user just clicked.
const buttonFlashState = new WeakMap();
function flashButtonSuccess(button, label) {
  const previous = buttonFlashState.get(button);
  if (previous) clearTimeout(previous.timer);
  const state = previous || {
    html: button.innerHTML,
    title: button.title,
    label: button.getAttribute("aria-label"),
    timer: null,
  };
  button.innerHTML = ICON.check;
  button.title = label;
  button.setAttribute("aria-label", label);
  button.classList.add("copy-success");
  state.timer = setTimeout(() => {
    buttonFlashState.delete(button);
    if (!button.isConnected) return;
    button.innerHTML = state.html;
    button.title = state.title;
    button.setAttribute("aria-label", state.label);
    button.classList.remove("copy-success");
  }, 1000);
  buttonFlashState.set(button, state);
}

// Type the memo into the pane's command line. run=false pastes it for review
// (bracketed-paste safe, no Enter); run=true writes it raw and presses Enter.
async function sendMemoToPane(id, text, run) {
  const t = terminals.get(id);
  if (!t || !t.term) return;
  const body = text || "";
  if (!body) return;
  armNotifyCycle(id);
  focusSession(id);
  if (run) {
    const normalizedBody = body.replace(/\r?\n/g, "\r").replace(/\r+$/, "");
    await invoke("pty_write", { id, data: normalizedBody });
    // Let TUIs consume the pasted text before receiving Enter as a distinct key.
    await sleep(32);
    await invoke("pty_write", { id, data: "\r" });
  } else {
    t.term.paste(body);
  }
}
let memoPopover = null;
let memoPopoverAnchor = null;
let memoPopoverResizeObserver = null;
let memoPopoverAnchorOffset = { x: 0, y: 0 };
let memoPopoverDrag = null;
let memoNativePaneHidden = false;
let memoNativePaneTransitions = Promise.resolve();
// v2: the single-textarea popover was 300×250. That is too narrow for a title
// list beside a body, so the key is bumped rather than reused — an old saved
// size would otherwise reopen the new layout at a width it cannot lay out in.
const MEMO_POPOVER_SIZE_KEY = "mymux.memoPopoverSize.v2";
const MEMO_SIDE_WIDTH_KEY = "mymux.memoSideWidth.v1";
const MEMO_POPOVER_MIN = { width: 420, height: 260 };
const MEMO_SIDE_MIN = 110;
function savedMemoPopoverSize() {
  try {
    const value = JSON.parse(localStorage.getItem(MEMO_POPOVER_SIZE_KEY) || "null");
    if (value && Number.isFinite(value.width) && Number.isFinite(value.height)) return value;
  } catch {}
  return { width: 560, height: 360 };
}
function clampMemoPopoverSize(size) {
  const maxWidth = Math.max(120, window.innerWidth - 16);
  const maxHeight = Math.max(120, window.innerHeight - 16);
  return {
    width: Math.max(
      Math.min(MEMO_POPOVER_MIN.width, maxWidth),
      Math.min(maxWidth, Math.round(size.width))
    ),
    height: Math.max(
      Math.min(MEMO_POPOVER_MIN.height, maxHeight),
      Math.min(maxHeight, Math.round(size.height))
    ),
  };
}
function savedMemoSideWidth() {
  const value = Number(localStorage.getItem(MEMO_SIDE_WIDTH_KEY));
  return Number.isFinite(value) && value > 0 ? value : 160;
}
// The list keeps a fixed width the user chose, but it can never grow past 60%
// of the popover — past that the body it exists to navigate has no room left.
function clampMemoSideWidth(width, popoverWidth) {
  const max = Math.max(MEMO_SIDE_MIN, Math.round(popoverWidth * 0.6));
  return Math.round(Math.min(max, Math.max(MEMO_SIDE_MIN, width)));
}
function applyMemoSideWidth(pop, width) {
  const next = clampMemoSideWidth(width, pop.offsetWidth || MEMO_POPOVER_MIN.width);
  pop.style.setProperty("--memo-side-w", `${next}px`);
  return next;
}
function memoPopoverAnchorPosition(pop = memoPopover, anchor = memoPopoverAnchor) {
  if (!pop || !anchor || !anchor.isConnected) return null;
  const anchorRect = anchor.getBoundingClientRect();
  const width = pop.offsetWidth;
  const height = pop.offsetHeight;
  const dock = anchor.closest(".pane-command-shortcuts");
  const opensRight = dock?.classList.contains("dock-side-left");
  let left = opensRight ? anchorRect.right + 8 : anchorRect.left - width - 8;
  if (left < 8 || left + width > window.innerWidth - 8) {
    const alternate = opensRight
      ? anchorRect.left - width - 8
      : anchorRect.right + 8;
    if (alternate >= 8 && alternate + width <= window.innerWidth - 8) left = alternate;
  }
  let top = anchorRect.top;
  return {
    left: Math.max(8, Math.min(window.innerWidth - width - 8, left)),
    top: Math.max(8, Math.min(window.innerHeight - height - 8, top)),
  };
}
function positionMemoPopover() {
  const base = memoPopoverAnchorPosition();
  if (!base || !memoPopover) return null;
  const width = memoPopover.offsetWidth;
  const height = memoPopover.offsetHeight;
  const left = Math.max(
    8,
    Math.min(window.innerWidth - width - 8, base.left + memoPopoverAnchorOffset.x)
  );
  const top = Math.max(
    8,
    Math.min(window.innerHeight - height - 8, base.top + memoPopoverAnchorOffset.y)
  );
  memoPopover.style.left = `${left}px`;
  memoPopover.style.top = `${top}px`;
  return { base, left, top };
}
function normalizeMemoPopoverAnchorOffset(position = positionMemoPopover()) {
  if (!position) return;
  memoPopoverAnchorOffset = {
    x: position.left - position.base.left,
    y: position.top - position.base.top,
  };
}
function cleanupMemoPopoverDrag() {
  if (!memoPopoverDrag) return;
  document.removeEventListener("pointermove", memoPopoverDrag.onMove);
  document.removeEventListener("pointerup", memoPopoverDrag.onUp);
  document.removeEventListener("pointercancel", memoPopoverDrag.onCancel);
  window.removeEventListener("blur", memoPopoverDrag.onBlur);
  memoPopoverDrag.pop.classList.remove("memo-dragging");
  memoPopoverDrag = null;
}
function onMemoViewportResize() {
  normalizeMemoPopoverAnchorOffset();
}
function hideNativePaneForMemo() {}
function restoreNativePaneAfterMemo() {}
function closeMemoPopover(restoreFocus = true, restoreNativePane = true) {
  const anchor = memoPopoverAnchor;
  cleanupMemoPopoverDrag();
  if (memoPopoverResizeObserver) {
    memoPopoverResizeObserver.disconnect();
    memoPopoverResizeObserver = null;
  }
  if (memoPopover) { memoPopover.remove(); memoPopover = null; }
  memoPopoverAnchor = null;
  memoPopoverAnchorOffset = { x: 0, y: 0 };
  document.removeEventListener("mousedown", onMemoOutside, true);
  document.removeEventListener("keydown", onMemoKey, true);
  window.removeEventListener("resize", onMemoViewportResize);
  if (restoreNativePane) restoreNativePaneAfterMemo();
  if (restoreFocus && anchor) {
    requestAnimationFrame(() => {
      if (anchor.isConnected) anchor.focus();
    });
  }
}
function onMemoOutside(e) {
  if (!memoPopover) return;
  if (memoPopover.contains(e.target)) return;
  if (memoPopoverAnchor && memoPopoverAnchor.contains(e.target)) return;
  closeMemoPopover(false);
}
function onMemoKey(e) {
  if (e.key !== "Escape") return;
  // This listener captures, so it would otherwise beat the rename box to the
  // key and close the whole popover instead of cancelling the rename.
  if (memoPopover && memoPopover.querySelector(".memo-rename")) return;
  e.preventDefault();
  e.stopPropagation();
  closeMemoPopover();
}
// Open (or toggle) the memo popover for a session, anchored to its memo button.
function openMemoPopover(id, anchorEl) {
  const wasOpen = memoPopover && Number(memoPopover.dataset.ptyId) === id;
  const replacingOpenMemo = memoPopover && !wasOpen;
  closeMemoPopover(false, !replacingOpenMemo);
  if (wasOpen) return; // clicking the same button again just closes it
  const t = terminals.get(id);
  if (!t) {
    if (replacingOpenMemo) restoreNativePaneAfterMemo();
    return;
  }
  // The native browser is a child WebView, not an HTML element, so z-index
  // cannot lift this popover over it. Hide the pane before mounting the memo.
  hideNativePaneForMemo();
  const pop = document.createElement("div");
  pop.className = "memo-popover";
  pop.dataset.ptyId = String(id);
  pop.setAttribute("role", "dialog");
  pop.setAttribute("aria-label", "세션 메모: " + sessionLabelFor(t));
  const head = document.createElement("div");
  head.className = "memo-head";
  const title = document.createElement("span");
  title.className = "memo-title";
  title.innerHTML = ICON.memo;
  const titleText = document.createElement("span");
  titleText.textContent = sessionLabelFor(t);
  title.appendChild(titleText);
  const xBtn = makeIconButton("memo-x", ICON.close, "메모 닫기");
  head.append(title, xBtn);

  const body = document.createElement("div");
  body.className = "memo-body";

  // Left: search over titles+bodies, ＋ new memo, then the title list. Fixed
  // width, draggable wider; each title is one ellipsised line so the list
  // shows exactly as much as the panel is wide.
  const side = document.createElement("div");
  side.className = "memo-side";
  const searchRow = document.createElement("div");
  searchRow.className = "memo-search-row";
  searchRow.innerHTML = ICON.search;
  const search = document.createElement("input");
  search.className = "memo-search";
  search.type = "search";
  search.placeholder = "검색";
  search.setAttribute("aria-label", "메모 검색");
  searchRow.appendChild(search);
  const addBtn = makeIconButton("memo-add", ICON.plus, "새 메모 추가", "새 메모");
  const list = document.createElement("ul");
  list.className = "memo-list";
  list.setAttribute("role", "listbox");
  list.setAttribute("aria-label", "메모 목록");
  side.append(searchRow, addBtn, list);

  const splitter = document.createElement("div");
  splitter.className = "memo-splitter";
  splitter.setAttribute("role", "separator");
  splitter.setAttribute("aria-orientation", "vertical");
  splitter.setAttribute("aria-label", "목록 너비 조절");

  // Right: the selected memo's body plus the actions that operate on it.
  const main = document.createElement("div");
  main.className = "memo-main";
  const ta = document.createElement("textarea");
  ta.className = "memo-text";
  ta.setAttribute("aria-label", "메모 내용");
  ta.placeholder = "붙여넣기(Ctrl+V) 하거나, 터미널에서 드래그하면 자동으로 쌓입니다.";
  const tools = document.createElement("div");
  tools.className = "memo-tools";
  const copyBtn = makeIconButton("memo-btn memo-copy", ICON.copy, "이 메모 복사", "복사");
  const typeBtn = makeIconButton("memo-btn memo-type", ICON.keyboard, "명령줄에 입력 (검토 후 직접 실행)", "입력");
  const runBtn = makeIconButton("memo-btn memo-run", ICON.play, "명령줄에 입력하고 바로 실행", "실행");
  const saveBtn = makeIconButton("memo-btn memo-save", ICON.save, "이 메모를 txt 파일로 저장", "txt");
  const delBtn = makeIconButton("memo-btn memo-delete", ICON.trash, "이 메모 삭제", "삭제");
  tools.append(copyBtn, typeBtn, runBtn, saveBtn, delBtn);
  main.append(ta, tools);

  body.append(side, splitter, main);
  pop.append(head, body);
  document.body.appendChild(pop);
  // Restore the user's last resize before positioning. The whole editor is
  // resizable; the textarea flexes to fill the remaining space.
  const size = clampMemoPopoverSize(savedMemoPopoverSize());
  pop.style.width = size.width + "px";
  pop.style.height = size.height + "px";
  memoPopover = pop;
  memoPopoverAnchor = anchorEl;
  memoPopoverAnchorOffset = { x: 0, y: 0 };
  positionMemoPopover();
  applyMemoSideWidth(pop, savedMemoSideWidth());
  memoPopoverResizeObserver = new ResizeObserver(() => {
    if (!memoPopover || memoPopover !== pop) return;
    const next = clampMemoPopoverSize({ width: pop.offsetWidth, height: pop.offsetHeight });
    normalizeMemoPopoverAnchorOffset();
    // Shrinking the popover can push the list past its 60% ceiling.
    applyMemoSideWidth(pop, savedMemoSideWidth());
    try { localStorage.setItem(MEMO_POPOVER_SIZE_KEY, JSON.stringify(next)); } catch {}
  });
  memoPopoverResizeObserver.observe(pop);
  head.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || event.target.closest(".memo-x")) return;
    event.preventDefault();
    cleanupMemoPopoverDrag();
    const rect = pop.getBoundingClientRect();
    const grabX = event.clientX - rect.left;
    const grabY = event.clientY - rect.top;
    const pointerId = event.pointerId;
    const onMove = (moveEvent) => {
      if (moveEvent.pointerId !== pointerId || memoPopover !== pop) return;
      const base = memoPopoverAnchorPosition(pop, anchorEl);
      if (!base) return;
      memoPopoverAnchorOffset = {
        x: moveEvent.clientX - grabX - base.left,
        y: moveEvent.clientY - grabY - base.top,
      };
      normalizeMemoPopoverAnchorOffset(positionMemoPopover());
    };
    const finish = (finishEvent) => {
      if (finishEvent.pointerId !== pointerId) return;
      cleanupMemoPopoverDrag();
    };
    const onBlur = () => cleanupMemoPopoverDrag();
    memoPopoverDrag = {
      pop,
      onMove,
      onUp: finish,
      onCancel: finish,
      onBlur,
    };
    pop.classList.add("memo-dragging");
    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", finish);
    document.addEventListener("pointercancel", finish);
    window.addEventListener("blur", onBlur);
  });
  // Drag the divider. The width is stored, not the ratio: the user picked a
  // width that fits their titles, and it should survive resizing the popover.
  splitter.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    const pointerId = event.pointerId;
    const startX = event.clientX;
    const startWidth = side.offsetWidth;
    const onMove = (moveEvent) => {
      if (moveEvent.pointerId !== pointerId) return;
      const next = applyMemoSideWidth(pop, startWidth + (moveEvent.clientX - startX));
      try { localStorage.setItem(MEMO_SIDE_WIDTH_KEY, String(next)); } catch {}
    };
    const finish = (finishEvent) => {
      if (finishEvent.pointerId !== pointerId) return;
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", finish);
      document.removeEventListener("pointercancel", finish);
      pop.classList.remove("memo-splitting");
    };
    pop.classList.add("memo-splitting");
    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", finish);
    document.addEventListener("pointercancel", finish);
  });

  search.addEventListener("input", () => renderMemoList(id));
  addBtn.addEventListener("click", () => {
    if (!addPaneMemo(id)) return;
    search.value = ""; // a brand-new memo would not match the current filter
    renderMemoList(id);
    ta.focus();
  });
  ta.addEventListener("input", () => {
    const current = memoPopover?.dataset.memoId;
    if (!current) return;
    setMemoBody(id, current, ta.value);
    renderMemoList(id); // the title tracks the first line
  });
  xBtn.addEventListener("click", () => closeMemoPopover());
  copyBtn.addEventListener("click", () => copyPaneMemo(id, copyBtn));
  typeBtn.addEventListener("click", () => { sendMemoToPane(id, ta.value, false); closeMemoPopover(false); });
  runBtn.addEventListener("click", async () => {
    try {
      await sendMemoToPane(id, ta.value, true);
    } catch (e) {
      toast("메모 실행 실패: " + String(e), true);
    }
    closeMemoPopover(false);
  });
  saveBtn.addEventListener("click", () => saveMemoAsTxt(id, saveBtn));
  // Two-step delete. A confirm() dialog would block the WebView's event loop
  // (and the CDP checks that drive this UI), so the button asks for itself.
  let deleteArmedTimer = null;
  const disarmDelete = () => {
    clearTimeout(deleteArmedTimer);
    deleteArmedTimer = null;
    delBtn.classList.remove("armed");
    delBtn.querySelector("span").textContent = "삭제";
  };
  delBtn.addEventListener("click", () => {
    const current = memoPopover?.dataset.memoId;
    if (!current) return;
    if (!deleteArmedTimer) {
      delBtn.classList.add("armed");
      delBtn.querySelector("span").textContent = "삭제?";
      deleteArmedTimer = setTimeout(disarmDelete, 3000);
      return;
    }
    disarmDelete();
    deletePaneMemo(id, current);
    renderMemoList(id);
    ta.focus();
  });

  renderMemoList(id);
  setTimeout(() => ta.focus(), 0);
  document.addEventListener("mousedown", onMemoOutside, true);
  document.addEventListener("keydown", onMemoKey, true);
  window.addEventListener("resize", onMemoViewportResize);
}

// Redraw the title list and load the current memo into the editor. The popover
// keeps the memo it is showing in `dataset.memoId` so the textarea's `input`
// handler always writes back to the right one.
function renderMemoList(id) {
  const pop = memoPopover;
  if (!pop || Number(pop.dataset.ptyId) !== id) return;
  const list = pop.querySelector(".memo-list");
  const ta = pop.querySelector(".memo-text");
  const query = (pop.querySelector(".memo-search")?.value || "").trim().toLowerCase();

  let memos = paneMemos(id);
  if (!memos.length) {
    addPaneMemo(id);
    memos = paneMemos(id);
  }
  const current = activeMemo(id);
  pop.dataset.memoId = current ? current.id : "";
  if (ta && ta.value !== (current?.body || "")) ta.value = current?.body || "";

  const shown = query
    ? memos.filter(
        (m) =>
          memoTitle(m).toLowerCase().includes(query) ||
          (m.body || "").toLowerCase().includes(query)
      )
    : memos;

  list.textContent = "";
  if (!shown.length) {
    const empty = document.createElement("li");
    empty.className = "memo-empty";
    empty.textContent = "검색 결과 없음";
    list.appendChild(empty);
    return;
  }
  for (const memo of shown) {
    const row = document.createElement("li");
    const name = memoTitle(memo);
    // One ellipsised line: the list shows exactly as much of each title as the
    // panel is wide, and widening it reveals more.
    row.className = "memo-item" + (current && memo.id === current.id ? " active" : "");
    row.textContent = name;
    row.title = name + "\n(더블클릭하면 이름을 바꿉니다)";
    row.setAttribute("role", "option");
    row.setAttribute("aria-selected", String(!!current && memo.id === current.id));
    row.addEventListener("click", () => {
      setActiveMemo(id, memo.id);
      renderMemoList(id);
      ta?.focus();
    });
    row.addEventListener("dblclick", () => startMemoRename(id, memo, row));
    list.appendChild(row);
  }
}

// Rename in place. Committing an empty name hands the title back to the first
// body line, which is how a memo gets its name in the first place.
function startMemoRename(id, memo, row) {
  if (row.querySelector("input")) return;
  const input = document.createElement("input");
  input.className = "memo-rename";
  input.value = memo.title || memoTitle(memo);
  input.setAttribute("aria-label", "메모 이름");
  row.textContent = "";
  row.appendChild(input);
  input.focus();
  input.select();

  let done = false;
  const commit = (save) => {
    if (done) return;
    done = true;
    if (save) setMemoTitle(id, memo.id, input.value);
    renderMemoList(id);
  };
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") { event.preventDefault(); commit(true); }
    else if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); commit(false); }
  });
  input.addEventListener("blur", () => commit(true));
}

// Rebuild the full session list, grouped by tab.
async function openSessionsWindow(dragPoint = null) {
  if (sessionsWindowOpening) return;
  sessionsWindowOpening = true;
  try {
    const Window = window.__TAURI__?.webviewWindow?.WebviewWindow;
    if (!Window) throw Error("Separate Sessions windows are unavailable in this runtime.");
    let popup = await Window.getByLabel("sessions");
    if (!popup) {
      popup = new Window("sessions", {
        url: "sessions-window.html",
        title: "Mymux Sessions",
        width: 390,
        height: 760,
        minWidth: 280,
        minHeight: 360,
        resizable: true,
        ...(dragPoint ? { x: Math.round(dragPoint.x - 190), y: Math.round(dragPoint.y - 20) } : { center: true }),
      });
      await new Promise((resolve, reject) => {
        popup.once("tauri://created", resolve);
        popup.once("tauri://error", (event) => reject(event?.payload || event));
      });
    }
    sessionsWindowOpen = true;
    sessionPanel.classList.add("sessions-detached");
    await popup.show().catch(() => {});
    await popup.setFocus();
    scheduleSessionsWindowSnapshot();
  } catch (error) {
    toast(`Could not open Sessions window: ${error}`, true);
  } finally {
    sessionsWindowOpening = false;
  }
}

async function closeSessionsWindow() {
  try {
    const Window = window.__TAURI__?.webviewWindow?.WebviewWindow;
    const popup = await Window?.getByLabel?.("sessions");
    if (popup) await popup.close();
  } catch (error) {
    console.warn("Could not close Sessions window", error);
  }
  sessionsWindowOpen = false;
  sessionPanel?.classList.remove("sessions-detached");
}

async function setupSessionsWindowBridge() {
  try {
    const events = window.__TAURI__?.event;
    if (!events?.listen) return;
    await events.listen("mymux:sessions-window-ready", () => {
      sessionsWindowOpen = true;
      sessionPanel?.classList.add("sessions-detached");
      scheduleSessionsWindowSnapshot();
    });
    await events.listen("mymux:sessions-window-closed", () => {
      sessionsWindowOpen = false;
      sessionPanel?.classList.remove("sessions-detached");
    });
    await events.listen("mymux:sessions-window-dock", closeSessionsWindow);
    await events.listen("mymux:sessions-window-action", (event) => handleSessionsWindowAction(event.payload || {}));
    await events.listen("mymux:sessions-window-drag", (event) => updateSessionsDockTarget(event.payload || {}));
    await events.listen("mymux:sessions-window-drop", (event) => finishSessionsWindowDrop(event.payload || {}));
    setupSessionsDetachDrag();
  } catch (error) {
    console.warn("Sessions window event bridge unavailable", error);
  }
}

function setupSessionsDetachDrag() {
  const handle = document.getElementById("sessions-drag-handle");
  if (!handle) return;
  let drag = null;
  handle.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || sessionsWindowOpen || event.target.closest("button")) return;
    drag = { pointerId: event.pointerId, startX: event.screenX, startY: event.screenY, outside: false };
    handle.setPointerCapture?.(event.pointerId);
  });
  handle.addEventListener("pointermove", (event) => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (Math.hypot(event.screenX - drag.startX, event.screenY - drag.startY) < 8) return;
    if (event.clientX < 0 || event.clientY < 0 || event.clientX > innerWidth || event.clientY > innerHeight) {
      drag.outside = true;
      sessionPanel?.classList.add("sessions-dragging");
    }
  });
  const finish = (event) => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const shouldDetach = drag.outside && (event.clientX < 0 || event.clientY < 0 || event.clientX > innerWidth || event.clientY > innerHeight);
    drag = null;
    sessionPanel?.classList.remove("sessions-dragging");
    if (shouldDetach) openSessionsWindow({ x: event.screenX, y: event.screenY });
  };
  handle.addEventListener("pointerup", finish);
  handle.addEventListener("pointercancel", finish);
}

function updateSessionsDockTarget(point) {
  const tabs = document.getElementById("terminal-tabs");
  if (!tabs || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
  const rect = tabs.getBoundingClientRect();
  const left = window.screenX + rect.left;
  const top = window.screenY + rect.top;
  const inside = point.x >= left && point.x <= left + rect.width && point.y >= top && point.y <= top + rect.height;
  tabs.classList.toggle("sessions-dock-target", inside);
  window.__TAURI__?.event?.emitTo?.("sessions", "mymux:sessions-window-dock-target", { inside }).catch(() => {});
}

function finishSessionsWindowDrop(point) {
  const tabs = document.getElementById("terminal-tabs");
  const rect = tabs?.getBoundingClientRect();
  const left = window.screenX + (rect?.left || 0);
  const top = window.screenY + (rect?.top || 0);
  const inside = !!rect && point.x >= left && point.x <= left + rect.width && point.y >= top && point.y <= top + rect.height;
  tabs?.classList.remove("sessions-dock-target");
  if (inside) closeSessionsWindow();
}

function handleSessionsWindowAction(action) {
  const ptyId = Number(action.ptyId);
  const t = Number.isFinite(ptyId) ? terminals.get(ptyId) : null;
  const row = Number.isFinite(ptyId) ? sessionListEl?.querySelector(`.session-item[data-pty-id="${ptyId}"]`) : null;
  if (action.type === "connect-favorite" || action.type === "remove-favorite") {
    const item = document.querySelectorAll("#ssh-fav-list .ssh-fav-item")[Number(action.favoriteIndex)];
    if (action.type === "remove-favorite") item?.querySelector(".ssh-fav-x")?.click();
    else item?.click();
    return;
  }
  if (action.type === "focus" && t) { focusSession(ptyId); return; }
  if (action.type === "agent-detail" && t) { showAgentDetail(ptyId, action.agentId); return; }
  if (action.type === "rename-tab") {
    const group = sessionListEl?.querySelector(`.session-group[data-tab-idx="${Number(action.tabIdx)}"]`);
    group?.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    return;
  }
  if (!row) return;
  if (action.type === "close") row.querySelector(".session-close")?.click();
  else if (action.type === "rename") row.querySelector(".session-name")?.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
  else if (action.type === "favorite") row.querySelector(".session-fav")?.click();
  else if (action.type === "toggle-agents") row.querySelector(".session-agents-toggle,.session-agent-more")?.click();
}

function scheduleSessionsWindowSnapshot() {
  if (!sessionsWindowOpen) return;
  clearTimeout(sessionsWindowSnapshotTimer);
  sessionsWindowSnapshotTimer = setTimeout(async () => {
    const events = window.__TAURI__?.event;
    if (!events?.emitTo) return;
    const value = (status) => document.querySelector(`[data-attention-status="${status}"] b`)?.textContent || "0";
    try {
      await events.emitTo("sessions", "mymux:sessions-window-update", {
        sessions: sessionListEl?.innerHTML || "",
        favorites: document.getElementById("ssh-fav-list")?.innerHTML || "",
        attention: document.getElementById("attention-items")?.innerHTML || "",
        counts: { working: value("working"), blocked: value("blocked"), done: value("done") },
        theme: document.documentElement.dataset.theme || "dark",
        accent: document.documentElement.dataset.accent || "blue",
      });
    } catch (error) { console.debug("Sessions window update skipped", error); }
  }, 60);
}

function refreshSessionList() {
  if (!sessionListEl) return;
  sessionListEl.innerHTML = "";

  if (terminals.size === 0) {
    sessionListEl.innerHTML = `<li class="session-empty">No active sessions.</li>`;
    refreshAttentionQueue();
    return;
  }

  for (const [tabIdx, tab] of tabs) {
    if (!tab.panes || tab.panes.length === 0) continue;

    const group = document.createElement("li");
    group.className = "session-group";
    group.dataset.tabIdx = String(tabIdx);
    group.textContent = tab.label || `Tab ${tabIdx + 1}`;
    group.title = "Double-click to rename · drop a session here to move it to this tab";
    group.addEventListener("dblclick", () => startRenameTab(tabIdx, group));
    // Dropping a session on this header moves it into the tab — handled by
    // startPaneDrag's hit-testing, not by HTML5 drop events (see below).
    sessionListEl.appendChild(group);

    tab.panes.forEach((ptyId, i) => {
      const t = terminals.get(ptyId);
      if (!t) return;
      const dot = isRemotePane(t) ? ICON.globe : "▸";

      const li = document.createElement("li");
      li.className = "session-item" + (ptyId === focusedPaneId ? " active" : "");
      if (t.unseen) li.classList.add("unseen");
      li.dataset.ptyId = ptyId;
      li.dataset.sessionKey = t.sessionKey || "";

      const dotEl = document.createElement("span");
      dotEl.className = "session-dot";
      dotEl.innerHTML = dot;

      const nameEl = document.createElement("span");
      nameEl.className = "session-name";
      nameEl.textContent = sessionLabelFor(t);
      nameEl.title = "Double-click to rename";

      const renameBtn = makeIconButton("session-action session-rename", ICON.edit, "세션 이름 변경");

      const paneNo = document.createElement("span");
      paneNo.className = "session-pane";
      paneNo.textContent = `#${i + 1}`;

      const closeBtn = makeIconButton("session-action session-close", ICON.close, "세션 닫기");

      const actionsEl = document.createElement("span");
      actionsEl.className = "session-actions";
      actionsEl.setAttribute("role", "group");
      actionsEl.setAttribute("aria-label", "세션 작업 버튼");
      actionsEl.append(renameBtn);

      // SSH panes: star saves this connection as a one-click favorite.
      if (t.type === "ssh" && t.session && t.session.kind === "ssh") {
        const favBtn = makeIconButton(
          "session-action session-fav",
          ICON.star,
          "SSH 즐겨찾기에 저장 (한 번 클릭으로 다시 연결)"
        );
        favBtn.addEventListener("click", (e) => { e.stopPropagation(); addSshFavFromSession(t.session); });
        actionsEl.append(favBtn);
      }
      actionsEl.append(closeBtn);
      li.append(dotEl, nameEl, paneNo, actionsEl);

      // Drag a session: reorder it within its own tab, drop it on another tab's
      // session row (or that tab's group header, or the tab header at the top)
      // to move it there, or drop it on a pane edge to re-tile.
      //
      // Mouse-driven, NOT HTML5 drag-and-drop. `dragDropEnabled` has to stay on
      // in tauri.conf.json for the explorer's OS file drop, and with it on the
      // webview hands every drag to the OS handler and delivers no `dragstart`
      // /`drop` of its own — which is exactly how the list's HTML5 drag died
      // when v0.1.43 turned the flag back on. startPaneDrag hit-tests targets
      // on each mouse move, so it is unaffected either way, and it is the same
      // engine the pane grip already uses.
      li.addEventListener("mousedown", (e) => {
        if (e.button !== 0) return;
        if (e.target.closest(".session-actions") || e.target.closest("input")) return;
        startPaneDrag(ptyId, e);
      });

      li.addEventListener("click", () => {
        // A completed drag is followed by a click on the row it started from.
        // Focusing on that click would fight the move that just happened.
        if (consumePaneDragClick()) return;
        focusSession(ptyId);
      });
      nameEl.addEventListener("dblclick", (e) => { e.stopPropagation(); startRenameSession(ptyId, nameEl); });
      renameBtn.addEventListener("click", (e) => { e.stopPropagation(); startRenameSession(ptyId, nameEl); });
      closeBtn.addEventListener("click", (e) => { e.stopPropagation(); closePane(ptyId); });

      sessionListEl.appendChild(li);
    });
  }

  // Rebuilding dropped the ctx pills and the agent rows — put both back.
  for (const [pid, tt] of terminals) {
    if (tt.ctxPct != null || tt.codexDetected || tt.aiMode) updateCtxUi(pid, tt);
    if (tt.agents && tt.agents.length) renderAgentRows(pid);
  }
  refreshAttentionQueue();
  scheduleSessionsWindowSnapshot();
}

// Lightweight: just move the active highlight without rebuilding.
function updateSessionActive() {
  if (!sessionListEl) return;
  sessionListEl.querySelectorAll(".session-item").forEach((el) => {
    el.classList.toggle("active", Number(el.dataset.ptyId) === focusedPaneId);
  });
  scheduleSessionsWindowSnapshot();
}

// ── Subagents under their session ───────────────────────────────────────────
// When the AI CLI in a pane hands work to a subagent, that agent shows up as a
// child row under the pane's session in the list: which agent, what it was
// asked to do, and whether it is still running.
//
// The data comes from Claude Code's own session transcript, read by the Rust
// `claude_agent_activity` command — see crates/mycli-desktop/src/agents.rs for
// how a transcript is matched to a pane. Scraping the pane was the alternative
// and is a worse one: a TUI repaint re-wraps and truncates the line an agent
// launch prints, and it never states plainly that an agent has finished.
//
// Codex panes are skipped (it has no subagents), and so are SSH panes: their
// transcript lives on the remote host, not in this machine's ~/.claude.
const AGENT_POLL_MS = 2500;
// Newest agent rows to draw under one session once it is fully expanded. The
// full list stays in `t.agents`; this only bounds how tall one session can get.
const AGENT_ROWS_MAX = 24;
// …and how many are drawn BEFORE the user asks for more. A single session can
// launch a dozen agents, and a dozen three-line rows buries every other session
// in the sidebar — so the default is a short preview with the rest one click
// away. Agents that are still running are always shown on top of this, because
// a preview that hides live work is worse than a long list.
const AGENT_ROWS_PREVIEW = 3;

const AGENT_STATUS = {
  running: { icon: "◐", label: "실행 중" },
  done: { icon: "✓", label: "완료" },
  failed: { icon: "✕", label: "실패" },
  cancelled: { icon: "⊘", label: "취소됨" },
  // Launched, but the transcript never recorded how it ended and the session
  // that owned it is gone — what an agent-team teammate normally leaves behind.
  ended: { icon: "◌", label: "종료됨" },
};

function agentStatusOf(agent) {
  return AGENT_STATUS[agent.status] || AGENT_STATUS.running;
}

function paneRunsClaude(t) {
  return !!t && !!t.aiMode && !t.codexDetected && t.ctxSource !== "codex" && !isRemotePane(t);
}

function agentPollTargets() {
  const targets = [];
  for (const [id, t] of terminals) {
    if (!paneRunsClaude(t)) continue;
    const cwd = t.cwd || (t.session && t.session.cwd) || null;
    if (!cwd) continue;
    targets.push({
      paneId: id,
      cwd,
      sinceMs: t.aiSince || null,
      transcript: t.agentTranscript || null,
    });
  }
  return targets;
}

// `id:status` per agent — everything a row's shape depends on. Elapsed time is
// deliberately left out: a running row is retimed in place instead of rebuilt.
function agentListSignature(agents) {
  return (agents || []).map((a) => `${a.id}:${a.status}`).join("|");
}

// Attention Queue is truthful to the transcript source: it reports spawned
// Claude agents and their recorded completion. Claude does not expose a
// reliable pending-approval/input state in these records, so Blocked stays
// explicitly unavailable instead of guessing from terminal text.
function attentionQueueRows() {
  const rows = [];
  for (const [paneId, t] of terminals) {
    for (const agent of t.agents || []) {
      rows.push({ paneId, session: sessionLabelFor(t), agent });
    }
  }
  return rows;
}

function attentionQueueCounts(rows) {
  return {
    working: rows.filter((r) => r.agent.status === "running").length,
    // null means the source has no trustworthy blocked/prompt-wait signal.
    blocked: null,
    done: rows.filter((r) => r.agent.status === "done").length,
  };
}

function refreshAttentionQueue() {
  const host = document.getElementById("attention-items");
  const rows = attentionQueueRows();
  const counts = attentionQueueCounts(rows);
  for (const [status, count] of Object.entries(counts)) {
    const button = document.querySelector(`[data-attention-status="${status}"]`);
    const value = button && button.querySelector("b");
    if (value) value.textContent = count == null ? "—" : String(count);
  }
  if (!host) return;
  host.replaceChildren();
  const visibleRows = [
    ...rows.filter((r) => r.agent.status === "running"),
    ...rows.filter((r) => r.agent.status === "done"),
  ];
  for (const row of visibleRows.slice(0, 8)) {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = `attention-item ${row.agent.status === "running" ? "is-working" : "is-done"}`;
    button.dataset.ownerPty = String(row.paneId);
    button.title = `${row.session} · ${row.agent.description || row.agent.name} — 클릭하여 세션으로 이동`;
    const state = document.createElement("span");
    state.className = "attention-state";
    state.textContent = row.agent.status === "running" ? "Working" : "Done";
    const label = document.createElement("span");
    label.className = "attention-label";
    label.textContent = row.agent.description || row.agent.name || row.session;
    const session = document.createElement("small");
    session.textContent = row.session;
    button.append(state, label, session);
    button.addEventListener("click", () => focusSession(row.paneId));
    item.appendChild(button);
    host.appendChild(item);
  }
  if (!rows.length) {
    const empty = document.createElement("li");
    empty.className = "attention-empty";
    empty.textContent = "Tracked Claude agents will appear here";
    host.appendChild(empty);
  } else if (rows.length > 8) {
    const more = document.createElement("li");
    more.className = "attention-empty";
    more.textContent = `+${rows.length - 8} more in Sessions`;
    host.appendChild(more);
  }
  scheduleSessionsWindowSnapshot();
}

// The first poll after a session is picked up reads a whole transcript, which
// can outlast the interval. Never let a second poll start on top of it.
let agentPollInFlight = false;

async function pollAgentActivity() {
  if (agentPollInFlight) return;
  const targets = agentPollTargets();
  if (targets.length === 0) return;
  let rows;
  agentPollInFlight = true;
  try {
    rows = await invoke("claude_agent_activity", { panes: targets });
  } catch (e) {
    // No transcript for this folder yet, or it could not be read. The session
    // simply shows no agents; there is nothing for the user to act on.
    console.debug("claude_agent_activity failed", e);
    return;
  } finally {
    // Must run on the failure path too, or one bad read stops every later poll.
    agentPollInFlight = false;
  }
  for (const row of rows || []) {
    const t = terminals.get(row.paneId);
    if (!t) continue;
    t.agentTranscript = row.transcript || null;
    const before = agentListSignature(t.agents);
    t.agents = row.agents || [];
    // Keep a bounded, prompt-free projection with the PTY owner so the mobile
    // session list can show the same subagent states even if the GUI closes.
    if (agentListSignature(t.agents) !== before) {
      void invoke("pty_mobile_agents_update", {
        id: Number(row.paneId),
        agents: t.agents.slice(-60).map((agent) => ({
          id: String(agent.id || ""),
          name: Array.from(String(agent.name || "Agent").replace(/[\u0000-\u001f\u007f]/g, " ")).slice(0, 80).join(""),
          description: Array.from(String(agent.description || "").replace(/[\u0000-\u001f\u007f]/g, " ")).slice(0, 256).join(""),
          status: agent.status,
        })),
      }).catch((error) => console.debug("mobile agent snapshot skipped", error));
      renderAgentRows(row.paneId);
    }
  }
  refreshAttentionQueue();
  tickAgentElapsed();
}

// A running agent's row shows how long it has been going, so its meta line has
// to move even on the polls where nothing about the list changed.
function tickAgentElapsed() {
  if (!sessionListEl) return;
  for (const [ptyId, t] of terminals) {
    if (!t.agents) continue;
    for (const agent of t.agents) {
      if (agent.status !== "running") continue;
      // Tool-use ids are `toolu_` plus base62, so they need no escaping here.
      const meta = sessionListEl.querySelector(
        `.session-agent[data-owner-pty="${ptyId}"][data-agent-id="${agent.id}"] .session-agent-meta`,
      );
      if (meta) meta.textContent = agentMetaText(agent);
    }
  }
}

function formatAgentDuration(ms) {
  if (ms == null || !Number.isFinite(ms) || ms < 0) return "";
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds}초`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}분 ${seconds % 60}초`;
  return `${Math.floor(minutes / 60)}시간 ${minutes % 60}분`;
}

function formatAgentTokens(total) {
  if (total == null || !Number.isFinite(total)) return "";
  return total < 1000 ? `${total} 토큰` : `${(total / 1000).toFixed(1)}k 토큰`;
}

// One line of status under the agent's name: elapsed time while it runs, and
// what it cost once it is done.
function agentMetaText(agent) {
  const parts = [];
  if (agent.status === "running") {
    const elapsed = agent.startedMs ? formatAgentDuration(Date.now() - agent.startedMs) : "";
    parts.push(elapsed ? `실행 중 · ${elapsed}` : "실행 중");
    if (agent.background) parts.push("백그라운드");
  } else {
    parts.push(agentStatusOf(agent).label);
    const spent = formatAgentDuration(agent.durationMs);
    if (spent) parts.push(spent);
    if (agent.toolUses != null) parts.push(`도구 ${agent.toolUses}회`);
    const tokens = formatAgentTokens(agent.totalTokens);
    if (tokens) parts.push(tokens);
  }
  return parts.join(" · ");
}

// Count pill on the session row that folds the agent rows away. Lives next to
// the action buttons and disappears with the last agent.
function updateAgentToggle(row, ptyId, agents) {
  let toggle = row.querySelector(".session-agents-toggle");
  if (agents.length === 0) {
    if (toggle) toggle.remove();
    return;
  }
  if (!toggle) {
    toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "session-agents-toggle";
    // Pressing the pill must fold the list, not pick the row up for a drag or
    // move the focus to the session.
    toggle.addEventListener("mousedown", (e) => e.stopPropagation());
    toggle.addEventListener("click", (e) => {
      e.stopPropagation();
      const t = terminals.get(ptyId);
      if (!t) return;
      t.agentsCollapsed = !t.agentsCollapsed;
      renderAgentRows(ptyId);
    });
    const actions = row.querySelector(".session-actions");
    if (actions) actions.before(toggle);
    else row.appendChild(toggle);
  }
  const t = terminals.get(ptyId);
  const running = agents.filter((a) => a.status === "running").length;
  const collapsed = !!(t && t.agentsCollapsed);
  toggle.textContent = `${collapsed ? "▸" : "▾"} ${running > 0 ? `${running}/${agents.length}` : agents.length}`;
  toggle.classList.toggle("has-running", running > 0);
  toggle.setAttribute(
    "aria-label",
    running > 0
      ? `agent ${agents.length}개 중 ${running}개 실행 중 — 목록 접기/펴기`
      : `agent ${agents.length}개 — 목록 접기/펴기`,
  );
  toggle.title = `${toggle.getAttribute("aria-label")}\n${
    collapsed ? "펴면" : "접으면"
  } 이 세션의 agent 줄이 ${collapsed ? "다시 보입니다" : "모두 숨습니다"}`;
}

// Rebuild the agent rows that belong to one session. They are siblings of the
// session row rather than nested children, because the session list is one flat
// <ul> and a row has to stay a direct <li> of it for the drag hit-testing.
// Which of a session's agents to actually draw. Everything still running, plus
// enough of the newest finished ones to reach the preview size — unless the
// user asked for the whole list, which is still capped so one busy session
// cannot fill the sidebar on its own.
function visibleAgents(agents, expanded) {
  if (expanded) return agents.slice(-AGENT_ROWS_MAX);
  const running = agents.filter((a) => a.status === "running");
  const room = Math.max(0, AGENT_ROWS_PREVIEW - running.length);
  // `slice(-0)` is `slice(0)`, which is the WHOLE array — so once the running
  // agents alone fill the preview, taking "the last 0 finished ones" would
  // quietly show every agent there is. Ask for none explicitly instead.
  const recent = room === 0 ? [] : agents.filter((a) => a.status !== "running").slice(-room);
  // Keep the launch order rather than grouping by status: the list reads as a
  // history, and a row must not jump when an agent finishes.
  const keep = new Set([...running, ...recent]);
  return agents.filter((a) => keep.has(a));
}

function renderAgentRows(ptyId) {
  if (!sessionListEl) return;
  sessionListEl
    .querySelectorAll(`li[data-owner-pty="${ptyId}"]`)
    .forEach((el) => el.remove());
  const row = sessionListEl.querySelector(`.session-item[data-pty-id="${ptyId}"]`);
  if (!row) return;
  const t = terminals.get(ptyId);
  const agents = (t && t.agents) || [];
  updateAgentToggle(row, ptyId, agents);
  row.classList.toggle("session-has-agents", agents.length > 0 && !(t && t.agentsCollapsed));
  if (agents.length === 0 || (t && t.agentsCollapsed)) return;

  const expanded = !!(t && t.agentsExpanded);
  const shown = visibleAgents(agents, expanded);
  const hidden = agents.length - shown.length;
  const hasTail = hidden > 0 || expanded;
  let anchor = row;
  for (const agent of shown) {
    const li = document.createElement("li");
    li.className = `session-agent status-${agent.status}`;
    li.dataset.ownerPty = String(ptyId);
    li.dataset.agentId = agent.id;

    const dot = document.createElement("span");
    dot.className = "session-agent-dot";
    dot.textContent = agentStatusOf(agent).icon;

    const name = document.createElement("span");
    name.className = "session-agent-name";
    name.textContent = agent.name;

    const desc = document.createElement("span");
    desc.className = "session-agent-desc";
    desc.textContent = agent.description || "(설명 없음)";

    const meta = document.createElement("span");
    meta.className = "session-agent-meta";
    meta.textContent = agentMetaText(agent);

    const body = document.createElement("span");
    body.className = "session-agent-body";
    body.append(name, desc, meta);

    li.append(dot, body);
    li.title = `${agent.name} — ${agent.description || "(설명 없음)"}\n클릭하면 프롬프트 전문을 봅니다`;
    li.addEventListener("click", (e) => {
      e.stopPropagation();
      showAgentDetail(ptyId, agent.id);
    });
    anchor.after(li);
    anchor = li;
  }
  if (!hasTail && anchor !== row) anchor.classList.add("session-agent-last");

  // Tail row: reveal the agents the preview left out, or fold them away again.
  if (!hasTail) return;
  const more = document.createElement("li");
  more.className = "session-agent-more session-agent-last";
  more.dataset.ownerPty = String(ptyId);
  const capped = expanded && agents.length > AGENT_ROWS_MAX;
  more.textContent = expanded ? "접기" : `+${hidden}개 더 보기`;
  more.title = capped
    ? `가장 최근 ${AGENT_ROWS_MAX}개만 표시합니다 (전체 ${agents.length}개)`
    : expanded
      ? "최근 몇 개만 남기고 접습니다"
      : `숨겨진 agent ${hidden}개를 모두 폅니다`;
  more.addEventListener("mousedown", (e) => e.stopPropagation());
  more.addEventListener("click", (e) => {
    e.stopPropagation();
    const target = terminals.get(ptyId);
    if (!target) return;
    target.agentsExpanded = !target.agentsExpanded;
    renderAgentRows(ptyId);
  });
  anchor.after(more);
}

// Drop everything we know about a pane's agents — the CLI that produced them is
// gone, so the list would only be stale history for a session that no longer
// exists.
function clearPaneAgents(ptyId, t) {
  if (!t) return;
  t.agents = null;
  t.agentTranscript = null;
  t.agentsExpanded = false;
  t.aiSince = 0;
  const row = sessionListEl && sessionListEl.querySelector(`.session-item[data-pty-id="${ptyId}"]`);
  if (row) {
    row.classList.remove("session-has-agents");
    row.querySelector(".session-agents-toggle")?.remove();
  }
  sessionListEl
    ?.querySelectorAll(`li[data-owner-pty="${ptyId}"]`)
    .forEach((el) => el.remove());
  refreshAttentionQueue();
}

// Full detail for one agent: what it was asked, what it cost, and the prompt
// it was handed — none of which fits on a sidebar row.
function showAgentDetail(ptyId, agentId) {
  const t = terminals.get(ptyId);
  const agent = ((t && t.agents) || []).find((a) => a.id === agentId);
  const modal = document.getElementById("agent-modal");
  if (!agent || !modal) return;

  const titleEl = document.getElementById("agent-modal-title");
  const descEl = document.getElementById("agent-modal-desc");
  const metaEl = document.getElementById("agent-modal-meta");
  const promptEl = document.getElementById("agent-modal-prompt");
  if (titleEl) titleEl.textContent = agent.name;
  if (descEl) descEl.textContent = agent.description || "(설명 없음)";

  if (metaEl) {
    metaEl.innerHTML = "";
    const rows = [
      ["상태", agentMetaText(agent)],
      ["모델", agent.model || ""],
      ["실행 방식", agent.background ? "백그라운드" : "전면"],
      ["시작", agent.startedMs ? new Date(agent.startedMs).toLocaleString() : ""],
      ["결과 요약", agent.summary || ""],
      ["세션", sessionLabelFor(t)],
    ];
    for (const [label, value] of rows) {
      if (!value) continue;
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      dd.textContent = value;
      metaEl.append(dt, dd);
    }
  }
  if (promptEl) promptEl.textContent = agent.prompt || "(프롬프트가 기록되지 않았습니다)";

  const copyBtn = document.getElementById("agent-modal-copy");
  if (copyBtn) {
    copyBtn.onclick = async () => {
      const copied = await clipboardWrite(agent.prompt || "");
      toast(copied ? "프롬프트를 복사했습니다." : "복사하지 못했습니다.", !copied);
    };
  }
  modal.classList.remove("hidden");
}

function hideAgentDetail() {
  document.getElementById("agent-modal")?.classList.add("hidden");
}

function setupAgentActivity() {
  document.getElementById("agent-modal-close")?.addEventListener("click", hideAgentDetail);
  document.getElementById("agent-modal-ok")?.addEventListener("click", hideAgentDetail);
  // Click outside the box closes it, the same as the app's other modals.
  document.getElementById("agent-modal")?.addEventListener("click", (e) => {
    if (e.target && e.target.id === "agent-modal") hideAgentDetail();
  });
  // One timer for the whole app: it returns immediately while no pane is
  // running a Claude CLI, so there is nothing to start and stop.
  setInterval(pollAgentActivity, AGENT_POLL_MS);
}

function focusAdjacentSession(currentId, direction) {
  // Follow the same group and pane order as the Sessions sidebar.
  const ids = Array.from(tabs.values()).flatMap(tab => tab.panes.filter(id => terminals.has(id)));
  const index = ids.indexOf(currentId);
  if (index < 0 || ids.length < 2) return;
  const nextId = ids[(index + direction + ids.length) % ids.length];
  focusSession(nextId);
}

// Click a session → switch to its tab (if needed) and move the cursor to it.
function focusSession(ptyId) {
  const tab = findTabForPane(ptyId);
  if (!tab) return;
  if (zoomedPaneId != null && zoomedPaneId !== ptyId) {
    clearPaneZoom();
    requestAnimationFrame(() => refitAllPanes());
  }
  if (activeTabIdx !== tab.tabIdx) {
    focusedPaneId = ptyId; // switchToTab will honor this when focusing
    switchToTab(tab.tabIdx);
  } else {
    setFocusedPane(ptyId);
  }
  terminals.get(ptyId)?.term.focus();
  showExplorerForSession(ptyId);
}

function showExplorerForSession(ptyId) {
  const t = terminals.get(ptyId);
  if (!t) return;
  const generation = ++explorerFocusGeneration;
  if (isRemotePane(t)) {
    if (t.sftpId == null) {
      showExplorerBlockedForSession(ptyId, t);
      if (t.sftpStatus === "unsupported") showSftpUnsupportedModal();
      return;
    }
    if (currentSftpId === t.sftpId) {
      t.remotePath = currentExplorerPath;
      if (t.session) t.session.remotePath = currentExplorerPath;
      return;
    }
    // `cwd` belongs to the local PTY process and is not a valid remote path.
    // Until SFTP has resolved a remote path, ask the server for its home dir.
    const rememberedPath = t.remotePath || t.session?.remotePath;
    if (rememberedPath) {
      explorerGo(rememberedPath, t.sftpId);
      return;
    }
    const expectedSftpId = t.sftpId;
    invoke("sftp_home_dir", { sessionId: expectedSftpId })
      .then((home) => {
        const live = terminals.get(ptyId);
        if (generation === explorerFocusGeneration && focusedPaneId === ptyId &&
            live && live.sftpId === expectedSftpId) explorerGo(home, expectedSftpId);
      })
      .catch(() => {
        const live = terminals.get(ptyId);
        if (generation === explorerFocusGeneration && focusedPaneId === ptyId &&
            live && live.sftpId === expectedSftpId) explorerGo("/", expectedSftpId);
      });
    return;
  }
  if (!t.cwd) return;
  if (currentSftpId == null && currentExplorerPath === t.cwd) return;
  explorerGo(t.cwd, null);
}

function showExplorerBlockedForSession(ptyId, terminal) {
  explorerBlockedPaneId = ptyId;
  explorerFocusGeneration++;
  explorerLoadGeneration++;
  currentSftpId = null;
  currentExplorerPath = "";
  const needsPassword = terminal?.sftpStatus === "needs-password";
  const status = terminal?.sftpStatus === "connecting"
    ? "SFTP 연결 중…"
    : terminal?.sftpStatus === "unsupported"
      ? "SFTP 미지원"
      : needsPassword
        ? "비밀번호 필요"
        : "SFTP 연결 안 됨";
  if (explorerPath) {
    explorerPath.textContent = status;
    explorerPath.title = "이 SSH 세션에는 현재 업로드할 수 없습니다.";
  }
  if (fileListEl) {
    fileListEl.innerHTML = "";
    const item = document.createElement("li");
    item.className = "explorer-blocked-message";
    item.textContent = terminal?.sftpStatus === "connecting"
      ? "SFTP 연결이 완료되면 이 세션의 원격 파일이 표시됩니다."
      : needsPassword
        ? "이 서버의 파일을 보려면 비밀번호가 한 번 필요합니다."
        : "이 SSH 세션의 SFTP 연결을 사용할 수 없어 업로드가 차단되었습니다.";
    fileListEl.appendChild(item);
    // A pane whose ssh command we adopted, but which authenticates with a
    // password we do not have. One click opens the existing SSH modal so the
    // user can type it once.
    if (needsPassword && terminal.adoptedSsh) {
      const { host, port, user } = terminal.adoptedSsh;
      const connect = document.createElement("li");
      const button = document.createElement("button");
      button.className = "explorer-connect-remote";
      button.textContent = `${host} 열기`;
      button.title = "이 서버의 파일을 보려면 비밀번호가 한 번 필요합니다";
      button.addEventListener("click", () => {
        openSshModal({ host, port, username: user, forPaneId: ptyId });
      });
      connect.appendChild(button);
      fileListEl.appendChild(connect);
    }
  }
  if (explorerMode) {
    explorerMode.querySelectorAll("option[data-sftp-blocked]").forEach((option) => option.remove());
    const option = document.createElement("option");
    option.value = `blocked:${ptyId}`;
    option.dataset.sftpBlocked = "true";
    option.textContent = `SSH: ${status}`;
    explorerMode.appendChild(option);
    explorerMode.value = option.value;
  }
  syncExplorerNav();
}

// Inline-rename a session (pane). WebView2 has no window.prompt, so edit in place.
function startRenameSession(ptyId, nameEl) {
  const t = terminals.get(ptyId);
  if (!t) return;
  const input = document.createElement("input");
  input.className = "rename-input";
  input.value = sessionLabelFor(t);
  input.spellcheck = false;
  nameEl.replaceWith(input);
  input.focus();
  input.select();

  let done = false;
  const commit = (save) => {
    if (done) return;
    done = true;
    if (save) {
      t.customName = input.value.trim() || null;
      const lbl = t.paneEl && t.paneEl.querySelector(".pane-label");
      if (lbl) lbl.textContent = sessionLabelFor(t);
    }
    refreshSessionList();
  };
  input.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Enter") commit(true);
    else if (e.key === "Escape") commit(false);
  });
  input.addEventListener("blur", () => commit(true));
  input.addEventListener("click", (e) => e.stopPropagation());
  input.addEventListener("dblclick", (e) => e.stopPropagation());
}

// Inline-rename a tab from the session-list group header.
function startRenameTab(tabIdx, groupEl) {
  const tab = tabs.get(tabIdx);
  if (!tab) return;
  const input = document.createElement("input");
  input.className = "rename-input";
  input.value = tab.label || `Tab ${tabIdx + 1}`;
  input.spellcheck = false;
  groupEl.replaceWith(input);
  input.focus();
  input.select();

  let done = false;
  const commit = (save) => {
    if (done) return;
    done = true;
    if (save) {
      tab.label = input.value.trim() || tab.label;
      setTabLabel(tabIdx, tab.label);
    }
    refreshSessionList();
  };
  input.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Enter") commit(true);
    else if (e.key === "Escape") commit(false);
  });
  input.addEventListener("blur", () => commit(true));
}

// Update the label span inside a tab in the tab bar.
function setTabLabel(tabIdx, label) {
  const tabDom = terminalTabs.querySelector(`.tab[data-id="${tabIdx}"]`);
  if (!tabDom) return;
  const span = tabDom.querySelector("span:not(.tab-close)");
  if (span) span.textContent = label;
}

// Inline-rename a tab directly in the tab bar (double-click the tab).
function startRenameTabInBar(tabIdx, tabDom) {
  const tab = tabs.get(tabIdx);
  if (!tab) return;
  const span = tabDom.querySelector("span:not(.tab-close)");
  if (!span) return;
  const input = document.createElement("input");
  input.className = "rename-input";
  input.value = tab.label || `Tab ${tabIdx + 1}`;
  input.spellcheck = false;
  span.replaceWith(input);
  input.focus();
  input.select();

  let done = false;
  const commit = (save) => {
    if (done) return;
    done = true;
    if (save) tab.label = input.value.trim() || tab.label;
    const newSpan = document.createElement("span");
    newSpan.textContent = tab.label;
    input.replaceWith(newSpan);
    refreshSessionList();
  };
  input.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Enter") commit(true);
    else if (e.key === "Escape") commit(false);
  });
  input.addEventListener("blur", () => commit(true));
  input.addEventListener("click", (e) => e.stopPropagation());
}

// ═══════════════════════════════════════════════
// THEME (dark / light + accent)
// ═══════════════════════════════════════════════

function cssVar(name, fallback) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

function currentThemeMode() {
  return document.documentElement.getAttribute("data-theme") || "dark";
}

// #rrggbb → rgba(r,g,b,a); falls back to a visible blue if the value isn't hex.
function hexToRgba(hex, a) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex).trim());
  if (!m) return `rgba(90,150,255,${a})`;
  return `rgba(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)},${a})`;
}

function terminalTheme() {
  const bg = cssVar("--term-bg", "#1a1a2e");
  const fg = cssVar("--term-fg", "#e0e0e0");
  const accent = cssVar("--accent", "#0f9ef0");
  const border = cssVar("--border", "#2a3a5c");
  return {
    background: bg,
    foreground: fg,
    cursor: accent,
    // Accent-tinted, translucent selection — the old `border` color sat almost
    // on top of the terminal background, so a selection (e.g. Ctrl+A on the
    // input line) was nearly invisible. Translucent keeps the text readable.
    selectionBackground: hexToRgba(accent, 0.42),
    selectionInactiveBackground: hexToRgba(accent, 0.30),
    black: bg,
    red: cssVar("--red", "#f44747"),
    green: cssVar("--green", "#4ec9b0"),
    yellow: cssVar("--yellow", "#dcdcaa"),
    blue: accent,
    magenta: "#c586c0",
    cyan: cssVar("--green", "#4ec9b0"),
    white: fg,
  };
}

function applyTerminalTheme() {
  const theme = terminalTheme();
  for (const [, t] of terminals) {
    try { t.term.options.theme = theme; } catch {}
  }
}

function setTheme(mode) {
  document.documentElement.setAttribute("data-theme", mode);
  try { localStorage.setItem("mycli-theme", mode); } catch {}
  if (btnTheme) btnTheme.innerHTML = mode === "dark" ? ICON.moon : ICON.sun;
  applyTerminalTheme();
  scheduleSessionsWindowSnapshot();
}

function setAccent(accent) {
  document.documentElement.setAttribute("data-accent", accent);
  try { localStorage.setItem("mycli-accent", accent); } catch {}
  document.querySelectorAll(".accent-swatch").forEach((sw) => {
    sw.classList.toggle("active", sw.dataset.accent === accent);
  });
  applyTerminalTheme();
  scheduleSessionsWindowSnapshot();
}

function initTheme() {
  let mode = "dark";
  let accent = "blue";
  try {
    mode = localStorage.getItem("mycli-theme") || "dark";
    accent = localStorage.getItem("mycli-accent") || "blue";
  } catch {}
  setTheme(mode);
  setAccent(accent);
}

// ═══════════════════════════════════════════════
// DRIVES (local explorer)
// ═══════════════════════════════════════════════

async function loadDrives() {
  if (!explorerDrives) return;
  try {
    const drives = await invoke("explorer_list_drives");
    explorerDrives.innerHTML = "";
    if (!drives || drives.length <= 1) return; // nothing to switch between
    for (const drive of drives) {
      const btn = document.createElement("button");
      btn.className = "drive-btn";
      btn.dataset.drive = drive;
      btn.textContent = drive.replace(/[\\/]+$/, ""); // "E:"
      btn.addEventListener("click", () => explorerGo(drive, null));
      explorerDrives.appendChild(btn);
    }
    highlightActiveDrive();
  } catch {
    explorerDrives.innerHTML = "";
  }
}

function highlightActiveDrive() {
  if (!explorerDrives) return;
  const btns = [...explorerDrives.querySelectorAll(".drive-btn")];
  if (currentSftpId == null) {
    const cur = (currentExplorerPath || "").toUpperCase().replace(/\//g, "\\");
    btns.forEach((b) => {
      const d = (b.dataset.drive || "").toUpperCase().replace(/[\\/]+$/, "");
      b.classList.toggle("active", !!d && cur.startsWith(d));
    });
    return;
  }
  // Remote shortcuts: only the LONGEST matching prefix lights up ("/" would
  // otherwise match every path).
  const cur = currentExplorerPath || "";
  let best = null;
  for (const b of btns) {
    const p = b.dataset.path;
    if (!p) continue;
    if (cur === p || cur.startsWith(p.endsWith("/") ? p : p + "/")) {
      if (!best || p.length > best.dataset.path.length) best = b;
    }
  }
  btns.forEach((b) => b.classList.toggle("active", b === best));
}

// Which source the drive-button row is rendered for ("local" or an sftp id).
// Local shows Windows drive letters; SFTP shows remote shortcuts instead:
// root + home, plus each mounted volume when the server has /Volumes (macOS —
// USB sticks and external drives live there).
let driveRowMode = "local";
async function renderDriveRow() {
  if (!explorerDrives) return;
  const mode = currentSftpId == null ? "local" : String(currentSftpId);
  if (driveRowMode === mode) { highlightActiveDrive(); return; }
  driveRowMode = mode;
  if (mode === "local") { await loadDrives(); highlightActiveDrive(); return; }
  explorerDrives.innerHTML = "";
  const sftpId = currentSftpId;
  const stale = () => currentSftpId !== sftpId || driveRowMode !== mode;
  const add = (label, path, title) => {
    const btn = document.createElement("button");
    btn.className = "drive-btn";
    btn.dataset.path = path;
    btn.textContent = label;
    btn.title = title || path;
    btn.addEventListener("click", () => explorerGo(path, sftpId));
    explorerDrives.appendChild(btn);
  };
  add("/", "/", "Root");
  try {
    const home = await invoke("sftp_home_dir", { sessionId: sftpId });
    if (stale()) return;
    if (home && home !== "/") add("~", home, "Home: " + home);
  } catch {}
  try {
    const vols = await invoke("sftp_list_dir", { sessionId: sftpId, path: "/Volumes" });
    if (stale()) return;
    for (const v of vols.filter((e) => e.is_dir)) {
      add(v.name.length > 12 ? v.name.slice(0, 11) + "…" : v.name, v.path, v.name);
    }
  } catch {} // no /Volumes — not a Mac; root/home shortcuts still apply
  highlightActiveDrive();
}

// ═══════════════════════════════════════════════
// COMMANDS
// ═══════════════════════════════════════════════

async function loadCommands() {
  try {
    const cmds = await invoke("list_commands");
    savedCmds = cmds;
    renderCmdList(cmds);
    renderAllPaneCommandShortcuts();
  } catch (err) {
    toast("Error: " + err, true);
  }
}

function commandShortcutLabel(cmd) {
  const alias = String(cmd.alias || "").trim();
  if (alias) return alias;
  const words = String(cmd.command || "").match(/[A-Za-z0-9]+/g) || [];
  const initials = words.slice(0, 3).map((word) => word[0]).join("");
  if (initials) return initials.toUpperCase();
  return Array.from(String(cmd.name || "CMD").trim()).slice(0, 3).join("") || "CMD";
}

function favoriteTarget(cmd) {
  const target = cmd.favoriteTarget || cmd.favorite_target;
  return target === "ai" || target === "both" ? target : "shell";
}

function favoriteIncludesMode(cmd, mode) {
  if (!cmd || !cmd.favorite) return false;
  const target = favoriteTarget(cmd);
  return target === "both" || target === mode;
}

function favoriteTargetForModes(shell, ai) {
  if (shell && ai) return "both";
  return ai ? "ai" : "shell";
}

function paneShortcutCommands(mode) {
  return [...savedCmds]
    .filter((cmd) => cmd && cmd.command && cmd.favorite)
    .filter((cmd) => favoriteIncludesMode(cmd, mode))
    .sort((a, b) => (a.name || "").localeCompare(b.name || ""));
}

const AI_COMMAND_DOCK_Y_KEY = "mymux.aiCommandDockY.v1";
const PANE_COMMAND_DOCK_SIDE_KEY = "mymux.paneCommandDockSide.v1";
let paneCommandDockSide = (() => {
  try { return localStorage.getItem(PANE_COMMAND_DOCK_SIDE_KEY) === "left" ? "left" : "right"; }
  catch { return "right"; }
})();

function savedAiCommandDockY() {
  try {
    const value = Number(localStorage.getItem(AI_COMMAND_DOCK_Y_KEY));
    return Number.isFinite(value) && value >= 0 && value <= 1 ? value : null;
  } catch {
    return null;
  }
}

function positionPaneCommandDock(t) {
  const host = t && t.commandShortcutsEl;
  if (!host || t.commandDockY == null) return;
  const paneHeight = t.paneEl.clientHeight;
  const dockHeight = host.offsetHeight;
  if (!paneHeight || !dockHeight) return;
  const minTop = 28;
  const maxTop = Math.max(minTop, paneHeight - dockHeight - 54);
  const top = Math.max(minTop, Math.min(maxTop, Math.round(t.commandDockY * paneHeight)));
  host.style.top = `${top}px`;
  host.style.bottom = "auto";
  if (memoPopoverAnchor && host.contains(memoPopoverAnchor)) positionMemoPopover();
}

function applyPaneCommandDockSide(host, side) {
  host.classList.toggle("dock-side-left", side === "left");
  host.classList.toggle("dock-side-right", side === "right");
  if (memoPopoverAnchor && host.contains(memoPopoverAnchor)) positionMemoPopover();
}

function setPaneCommandDockSide(side, focusPtyId = null) {
  if (side !== "left" && side !== "right") return;
  paneCommandDockSide = side;
  try { localStorage.setItem(PANE_COMMAND_DOCK_SIDE_KEY, side); } catch {}
  for (const [, t] of terminals) {
    if (!t.commandShortcutsEl) continue;
    applyPaneCommandDockSide(t.commandShortcutsEl, side);
    t.commandShortcutsEl.classList.remove("dock-side-preview-left", "dock-side-preview-right");
    const grip = t.commandShortcutsEl.querySelector(".pane-command-dock-grip");
    if (grip) {
      const sideLabel = side === "left" ? "왼쪽" : "오른쪽";
      const label = `명령 버튼 위치 변경 (현재 ${sideLabel}) — 드래그하거나 방향키/Enter/Space 사용`;
      grip.title = label;
      grip.setAttribute("aria-label", label);
    }
  }
  if (focusPtyId != null) {
    requestAnimationFrame(() => {
      terminals.get(focusPtyId)?.commandShortcutsEl
        ?.querySelector(".pane-command-dock-grip")?.focus();
    });
  }
}

function bindPaneCommandDockDrag(ptyId, handle) {
  handle.setAttribute("aria-keyshortcuts", "ArrowLeft ArrowRight Enter Space");
  handle.addEventListener("keydown", (event) => {
    let side = null;
    if (event.key === "ArrowLeft") side = "left";
    else if (event.key === "ArrowRight") side = "right";
    else if (event.key === "Enter" || event.key === " ") {
      side = paneCommandDockSide === "left" ? "right" : "left";
    }
    if (!side) return;
    event.preventDefault();
    event.stopPropagation();
    setPaneCommandDockSide(side, ptyId);
  });
  handle.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
  });
  handle.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    const t = terminals.get(ptyId);
    if (!t || !t.commandShortcutsEl) return;
    event.preventDefault();
    event.stopPropagation();
    setFocusedPane(ptyId);

    const dock = t.commandShortcutsEl;
    const paneRect = t.paneEl.getBoundingClientRect();
    const dockRect = dock.getBoundingClientRect();
    const grabOffset = event.clientY - dockRect.top;
    let previewSide = paneCommandDockSide;
    const onMove = (moveEvent) => {
      const minTop = 28;
      const maxTop = Math.max(minTop, paneRect.height - dock.offsetHeight - 54);
      const top = Math.max(minTop, Math.min(maxTop, moveEvent.clientY - paneRect.top - grabOffset));
      t.commandDockY = top / Math.max(paneRect.height, 1);
      dock.style.top = `${Math.round(top)}px`;
      dock.style.bottom = "auto";
      previewSide = moveEvent.clientX - paneRect.left < paneRect.width / 2 ? "left" : "right";
      applyPaneCommandDockSide(dock, previewSide);
      dock.classList.toggle("dock-side-preview-left", previewSide === "left");
      dock.classList.toggle("dock-side-preview-right", previewSide === "right");
    };
    const finish = (cancelled = false) => {
      if (t.commandDockY != null) {
        try { localStorage.setItem(AI_COMMAND_DOCK_Y_KEY, String(t.commandDockY)); } catch {}
      }
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointercancel", onCancel);
      if (cancelled) {
        applyPaneCommandDockSide(dock, paneCommandDockSide);
        dock.classList.remove("dock-side-preview-left", "dock-side-preview-right");
      } else {
        setPaneCommandDockSide(previewSide, ptyId);
      }
    };
    const onUp = () => finish(false);
    const onCancel = () => finish(true);
    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onUp);
    document.addEventListener("pointercancel", onCancel);
  });
}

function renderPaneCommandShortcuts(ptyId) {
  const t = terminals.get(ptyId);
  const host = t && t.commandShortcutsEl;
  if (!host) return;
  const mode = t.aiMode ? "ai" : "shell";
  if (memoPopoverAnchor && host.contains(memoPopoverAnchor)) closeMemoPopover(false);
  host.replaceChildren();
  host.classList.toggle("shell-mode", mode === "shell");
  host.classList.toggle("ai-mode", mode === "ai");
  applyPaneCommandDockSide(host, paneCommandDockSide);
  const sideLabel = paneCommandDockSide === "left" ? "왼쪽" : "오른쪽";
  const handle = makeIconButton(
    "pane-command-dock-grip",
    ICON.drag,
    `명령 버튼 위치 변경 (현재 ${sideLabel}) — 드래그하거나 방향키/Enter/Space 사용`
  );
  bindPaneCommandDockDrag(ptyId, handle);
  host.appendChild(handle);
  const memoBtn = makeIconButton(
    "pane-command-tool pane-command-memo" +
      (paneMemos(ptyId).some((m) => m.body.trim()) ? " has-memo" : ""),
    ICON.memo,
    "이 세션의 메모 열기 및 편집"
  );
  memoBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    setFocusedPane(ptyId);
    openMemoPopover(ptyId, memoBtn);
  });
  host.appendChild(memoBtn);
  const shortcuts = paneShortcutCommands(mode);
  const pageSize = 6;
  const pageCount = Math.max(1, Math.ceil(shortcuts.length / pageSize));
  const page = Math.min(t.commandShortcutPage || 0, pageCount - 1);
  t.commandShortcutPage = page;
  const pageStart = page * pageSize;
  for (const cmd of shortcuts.slice(pageStart, pageStart + pageSize)) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "pane-command-shortcut";
    button.textContent = commandShortcutLabel(cmd);
    button.title = [cmd.name, cmd.description, cmd.command].filter(Boolean).join("\n");
    button.setAttribute("aria-label", `Run ${cmd.name || cmd.command}`);
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      setFocusedPane(ptyId);
      runCommandCombo(cmd, ptyId);
    });
    host.appendChild(button);
  }
  if (shortcuts.length > pageSize) {
    const nextPage = (page + 1) % pageCount;
    const remaining = shortcuts.length - Math.min(shortcuts.length, pageStart + pageSize);
    const more = document.createElement("button");
    more.type = "button";
    more.className = "pane-command-shortcut pane-command-more";
    more.textContent = page === 0 ? `+${remaining}` : `${page + 1}/${pageCount}`;
    more.title = nextPage === 0
      ? "바로가기 첫 페이지로 이동"
      : `바로가기 다음 페이지 보기 (${nextPage + 1}/${pageCount})`;
    more.setAttribute("aria-label", more.title);
    more.addEventListener("click", (event) => {
      event.stopPropagation();
      t.commandShortcutPage = nextPage;
      renderPaneCommandShortcuts(ptyId);
    });
    host.appendChild(more);
  }
  if (t.commandDockY == null) t.commandDockY = savedAiCommandDockY();
  requestAnimationFrame(() => positionPaneCommandDock(t));
}

function renderAllPaneCommandShortcuts() {
  for (const ptyId of terminals.keys()) renderPaneCommandShortcuts(ptyId);
}

function setPaneAiMode(t, active) {
  if (!t || t.aiMode === active) return;
  t.aiMode = active;
  // When the AI CLI came up is what lets the transcript lookup pick THIS pane's
  // session out of the several a project folder can hold (see agents.rs).
  if (active) t.aiSince = Date.now();
  renderPaneCommandShortcuts(t.id);
}

const HARNESS_TEAMS_KEY = "mymux.harnessTeams.v1";
let teamMonitor = null;

async function openAutoTeam() {
  const button = document.getElementById("btn-auto-team");
  const status = document.getElementById("auto-team-status");
  if (button.disabled) return;
  const source = terminals.get(focusedPaneId);
  if (isRemotePane(source)) {
    status.textContent = "협업할 로컬 프로젝트의 터미널을 선택하세요.";
    return;
  }
  button.disabled = true;
  status.textContent = "사용 가능한 CLI와 모델을 확인하는 중…";
  try {
    const cwd = source?.cwd || await invoke("explorer_home_dir");
    const { lead, workers, warnings } = await invoke("discover_team_workers", { cwd });
    if (lead !== "claude" || !workers?.length) {
      status.textContent = ["Claude Code 리더와 사용 가능한 작업자가 필요합니다.", ...(warnings || [])].join("\n");
      return;
    }
    const teamId = crypto.randomUUID();
    const launcher = await invoke("prepare_team_lead", { teamId, cwd, workers, lead });
    if (browserTabActive) setBrowserView(false);
    if (viewerActive) setViewerView(false);
    // The generated path is one PTY argument, even for directories containing
    // spaces or shell metacharacters. User requests go to the interactive lead.
    const id = await spawnTerminal(undefined, cwd, null, {
      command: "node", args: [launcher],
      autoTeam: { teamId, workers, lead, warnings: warnings || [] },
    });
    status.textContent = id == null ? "협업 터미널을 열 수 없습니다." : "";
  } catch (error) {
    status.textContent = `협업 세션을 열 수 없습니다. ${error}`;
  } finally {
    button.disabled = false;
  }
}

function showAutoTeam(team) {
  if (teamMonitor?.team === team || (!teamMonitor && !team)) return;
  if (teamMonitor) clearTimeout(teamMonitor.timer);
  const panel = document.getElementById("auto-team-activity");
  const tasks = document.getElementById("auto-team-tasks");
  tasks.replaceChildren();
  panel.hidden = !team;
  teamMonitor = null;
  if (!team) return;
  const monitor = { team, timer: null };
  teamMonitor = monitor;
  const roster = document.getElementById("auto-team-roster");
  roster.textContent = [
    "Claude Code 터미널에 요청을 입력하세요.",
    ...team.workers.map(w => [w.name, w.model, w.role].filter(Boolean).join(" · ")),
    ...team.warnings,
  ].join("\n");
  const poll = async () => {
    try {
      const rows = await invoke("list_team_tasks", { teamId: team.teamId });
      if (teamMonitor !== monitor) return;
      renderTeamTasks(tasks, rows);
    } catch (error) {
      if (teamMonitor === monitor) tasks.textContent = `진행 상태 조회 실패 · ${error}`;
    }
    if (teamMonitor === monitor) monitor.timer = setTimeout(poll, 2000);
  };
  poll();
}

function renderTeamTasks(host, rows) {
  const labels = { running: "작업 중", completed: "완료", failed: "실패" };
  if (!rows.length) {
    host.textContent = "배정된 작업이 없습니다.";
    return;
  }
  const previous = new Map([...host.children].map(item => [item.dataset.taskId, item]));
  if (!previous.size) host.replaceChildren();
  for (const task of rows) {
    let item = previous.get(task.id);
    if (!item) {
      item = document.createElement("details");
      item.dataset.taskId = task.id;
      item.append(document.createElement("summary"), document.createElement("pre"));
      host.appendChild(item);
    }
    previous.delete(task.id);
    const summary = `${task.worker} · ${labels[task.status] || task.status}`;
    const transcript = [task.prompt, task.output, task.diagnostics].filter(Boolean).join("\n\n");
    if (item.firstChild.textContent !== summary) item.firstChild.textContent = summary;
    if (item.lastChild.textContent !== transcript) item.lastChild.textContent = transcript;
  }
  for (const stale of previous.values()) stale.remove();
}

function readHarnessTeams() {
  try {
    const value = JSON.parse(localStorage.getItem(HARNESS_TEAMS_KEY) || "[]");
    return Array.isArray(value) ? value.filter((team) => team && typeof team.name === "string" && Array.isArray(team.commandIds)) : [];
  } catch { return []; }
}
function renderHarnessTeams() {
  const host = document.getElementById("harness-teams");
  if (!host) return;
  host.replaceChildren();
  for (const team of readHarnessTeams()) {
    const row = document.createElement("div");
    row.className = "harness-team-row";
    const run = document.createElement("button");
    run.type = "button";
    run.className = "harness-team-run";
    run.textContent = team.name;
    run.title = `Launch named team: ${team.name}`;
    run.addEventListener("click", () => launchHarnessTeam(team));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "harness-team-delete";
    remove.textContent = "×";
    remove.title = `Delete team ${team.name}`;
    remove.addEventListener("click", () => {
      localStorage.setItem(HARNESS_TEAMS_KEY, JSON.stringify(readHarnessTeams().filter((item) => item.id !== team.id)));
      renderHarnessTeams();
    });
    row.append(run, remove);
    host.appendChild(row);
  }
}
const isClaudeCommand = (cmd) => /\bclaude(?:\.exe)?\b/i.test(cmd.command || "");
const isCodexCommand = (cmd) => /\bcodex(?:\.exe)?\b/i.test(cmd.command || "");
const isTeamWorkerCommand = (cmd) => isClaudeCommand(cmd) || isCodexCommand(cmd);
function commandModel(command) {
  const match = String(command || "").match(/(?:--model(?:=|\s+))(?:"([^"]+)"|'([^']+)'|([^\s]+))/i);
  return match ? (match[1] || match[2] || match[3]) : null;
}

// A form instead of two window.prompt() dialogs: the user picks the lead and
// workers from their saved commands rather than typing names from memory.
function createHarnessTeam() {
  const modal = document.getElementById("team-modal");
  const nameInput = document.getElementById("team-name");
  const leadSelect = document.getElementById("team-lead");
  const workerHost = document.getElementById("team-workers");
  if (!modal || !nameInput || !leadSelect || !workerHost) return;
  nameInput.value = "";
  showTeamModalError("");

  leadSelect.replaceChildren();
  const leads = savedCmds.filter(isClaudeCommand);
  for (const cmd of leads) {
    const option = document.createElement("option");
    option.value = cmd.id;
    option.textContent = `${cmd.name} — ${cmd.command}`;
    leadSelect.appendChild(option);
  }
  if (!leads.length) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "저장된 Claude Code 명령이 없습니다";
    leadSelect.appendChild(option);
  }
  leadSelect.disabled = !leads.length;

  workerHost.replaceChildren();
  const workers = savedCmds.filter(isTeamWorkerCommand);
  for (const cmd of workers) {
    const label = document.createElement("label");
    const box = document.createElement("input");
    box.type = "checkbox";
    box.value = cmd.id;
    box.checked = false;
    const name = document.createElement("span");
    const model = commandModel(cmd.command);
    name.textContent = `${cmd.name} · ${isCodexCommand(cmd) ? "Codex" : "Claude Code"}${model ? " " + model : ""}`;
    const detail = document.createElement("small");
    detail.textContent = cmd.command;
    detail.title = cmd.command;
    label.append(box, name, detail);
    workerHost.appendChild(label);
  }
  if (!workers.length) {
    const empty = document.createElement("div");
    empty.className = "team-worker-empty";
    empty.textContent = "저장된 Claude Code·Codex 명령이 없습니다.";
    workerHost.appendChild(empty);
  }
  if (!leads.length) {
    showTeamModalError("Commands 패널의 + 버튼으로 claude 명령을 먼저 저장하세요. 작업자는 claude --model sonnet 처럼 모델을 지정한 명령이나 codex 명령입니다. 저장한 명령 없이 바로 시작하려면 ‘팀 세션 열기’를 사용합니다.");
  }
  modal.classList.remove("hidden");
  nameInput.focus();
}

function closeHarnessTeamModal() {
  document.getElementById("team-modal")?.classList.add("hidden");
}

function showTeamModalError(message) {
  const el = document.getElementById("team-error");
  if (!el) return;
  el.textContent = message;
  el.classList.toggle("hidden", !message);
}

function saveHarnessTeamFromModal() {
  const name = document.getElementById("team-name").value.trim();
  const leadId = document.getElementById("team-lead").value;
  const workerIds = [...document.querySelectorAll("#team-workers input:checked")].map((box) => box.value);
  if (!name) { showTeamModalError("팀 이름을 입력하세요."); return; }
  if (!leadId) { showTeamModalError("리더로 쓸 Claude Code 명령을 먼저 저장하세요."); return; }
  if (!workerIds.length) { showTeamModalError("작업자로 쓸 명령을 하나 이상 고르세요."); return; }
  const teams = readHarnessTeams();
  if (teams.some((team) => team.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
    showTeamModalError("같은 이름의 팀이 이미 있습니다."); return;
  }
  teams.push({ id: crypto.randomUUID(), name, commandIds: [leadId, ...workerIds] });
  localStorage.setItem(HARNESS_TEAMS_KEY, JSON.stringify(teams));
  renderHarnessTeams();
  closeHarnessTeamModal();
  toast(`팀을 저장했습니다: ${name} · 이름 버튼을 누르면 실행합니다.`);
}

function initHarnessTeamModal() {
  const modal = document.getElementById("team-modal");
  if (!modal) return;
  document.getElementById("team-cancel")?.addEventListener("click", closeHarnessTeamModal);
  document.getElementById("team-confirm")?.addEventListener("click", saveHarnessTeamFromModal);
  modal.addEventListener("mousedown", (e) => { if (e.target === modal) closeHarnessTeamModal(); });
  modal.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeHarnessTeamModal(); }
    else if (e.key === "Enter" && e.target.id === "team-name" && !e.isComposing) { e.preventDefault(); saveHarnessTeamFromModal(); }
  });
}
function quoteHarnessArg(value, shellKind) {
  const text = String(value);
  if (shellKind === "powershell") return "'" + text.replace(/'/g, "''") + "'";
  if (shellKind === "cmd") return '"' + text.replace(/"/g, '\\"') + '"';
  return "'" + text.replace(/'/g, "'\\''") + "'";
}
function teamLeadCommand(base, configPath, shellKind) {
  const allowed = "mcp__mymux_team__list_workers,mcp__mymux_team__delegate_task,mcp__mymux_team__collect_results";
  const kickoff = "You are the lead of this named Mymux coding team. Use the configured Mymux team MCP tools to delegate independent coding work to workers, then collect and review every result before reporting. Keep every message to workers and every task/result exchange in English. Give workers bounded, non-overlapping scopes. Preserve unrelated work; do not commit, push, or deploy unless the user explicitly asks.";
  return `${base} --mcp-config ${quoteHarnessArg(configPath, shellKind)} --allowedTools ${quoteHarnessArg(allowed, shellKind)} ${quoteHarnessArg(kickoff, shellKind)}`;
}
async function launchHarnessTeam(team) {
  const commands = team.commandIds.map((id) => savedCmds.find((cmd) => cmd.id === id)).filter(Boolean);
  if (commands.length !== team.commandIds.length) { toast("A saved team command is missing. Edit the team after restoring its saved commands.", true); return; }
  if (commands.length < 2 || !/\bclaude(?:\.exe)?\b/i.test(commands[0].command)) { toast("Team lead command must be Claude Code and include at least one worker.", true); return; }
  // A worker is either Claude Code or Codex; each keeps the --model from its
  // saved command, so one team can mix e.g. Claude Opus, Claude Haiku and Codex.
  const workers = commands.slice(1).filter(isTeamWorkerCommand).map((cmd) => ({
    name: cmd.name,
    provider: isCodexCommand(cmd) ? "codex" : "claude",
    model: commandModel(cmd.command),
  }));
  if (!workers.length) { toast("이 팀에는 작업자로 쓸 Claude Code 또는 Codex 명령이 없습니다.", true); return; }
  if (browserTabActive) setBrowserView(false);
  if (viewerActive) setViewerView(false);

  const teamCwd = commands[0].cwd || undefined;
  let configPath;
  try {
    configPath = await invoke("prepare_harness_mcp", { teamId: team.id, cwd: teamCwd || await invoke("explorer_home_dir"), workers });
  } catch (error) {
    toast(`Could not prepare team coordinator: ${error}`, true);
    return;
  }
  const leadId = await spawnTerminal(undefined, teamCwd);
  if (leadId == null) return;
  const tabIdx = activeTabIdx;
  const tab = tabs.get(tabIdx);
  if (tab) {
    tab.label = team.name;
    const tabButton = terminalTabs.querySelector(`.tab[data-id="${tabIdx}"] span:first-child`);
    if (tabButton) tabButton.textContent = team.name;
  }
  const shellKind = paneShellKind(terminals.get(leadId));
  const command = teamLeadCommand(commands[0].command, configPath, shellKind);
  sendCommandWhenReady(leadId, command, { ...commands[0], favoriteTarget: "ai", favorite_target: "ai" });
  toast(`${team.name} 팀을 열었습니다. Claude Code 리더가 작업자 ${workers.length}명에게 일을 나눕니다.`, false);
}

function renderCmdList(cmds) {
  cmdListEl.innerHTML = "";

  // Filter by the search box (name / command / description).
  const q = (document.getElementById("cmd-search")?.value || "").trim().toLowerCase();
  const list = q
    ? cmds.filter((c) =>
        (c.name || "").toLowerCase().includes(q) ||
        (c.command || "").toLowerCase().includes(q) ||
        (c.description || "").toLowerCase().includes(q))
    : cmds;

  if (list.length === 0) { if (emptyEl) emptyEl.classList.remove("hidden"); return; }
  if (emptyEl) emptyEl.classList.add("hidden");

  // Favorites pinned to the top; otherwise keep stored order.
  const ordered = [...list].sort((a, b) => (b.favorite ? 1 : 0) - (a.favorite ? 1 : 0));

  for (const cmd of ordered) {
    const li = document.createElement("li");
    li.className = "cmd-item" + (cmd.favorite ? " is-fav" : "");
    li.innerHTML = `
      <button class="cmd-x" title="Delete (no confirm)">&times;</button>
      <div class="cmd-name">${esc(cmd.name)}</div>
      <div class="cmd-row">
        <span class="cmd-text">${cmd.alias ? `<span class="cmd-alias">${esc(cmd.alias)}</span>` : ""}${cmd.cwd ? `<span class="cmd-cwd">📁</span>` : ""}${esc(cmd.command)}</span>
        <span class="cmd-actions">
          <span class="favorite-mode-toggles" role="group" aria-label="바로가기 표시 모드">
            <button class="favorite-mode-toggle shell" type="button">쉘</button>
            <button class="favorite-mode-toggle ai" type="button">AI</button>
          </span>
          <button class="copy-btn" title="Copy">Copy</button>
          <button class="edit-btn" title="Edit">Edit</button>
          <button class="send-btn" title="Send to terminal">Send</button>
        </span>
      </div>
      ${cmd.description ? `<div class="cmd-desc">${esc(cmd.description)}</div>` : ""}
    `;
    li.querySelector(".cmd-text").title = cmd.cwd ? "in " + cmd.cwd : "";
    const cwdIcon = li.querySelector(".cmd-cwd");
    if (cwdIcon) cwdIcon.title = cmd.cwd;
    li.querySelector(".send-btn").addEventListener("click", (e) => { e.stopPropagation(); runCommandCombo(cmd); });
    const shellToggle = li.querySelector(".favorite-mode-toggle.shell");
    const aiToggle = li.querySelector(".favorite-mode-toggle.ai");
    const setModeButtonState = (button, mode, title) => {
      const active = favoriteIncludesMode(cmd, mode);
      button.classList.toggle("on", active);
      button.setAttribute("aria-pressed", String(active));
      button.title = title;
      button.setAttribute("aria-label", title);
    };
    setModeButtonState(shellToggle, "shell", "모든 쉘 세션에 표시");
    setModeButtonState(aiToggle, "ai", "모든 AI 코딩 세션에 표시");
    shellToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleFavoriteMode(cmd, "shell");
    });
    aiToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleFavoriteMode(cmd, "ai");
    });
    li.querySelector(".copy-btn").addEventListener("click", (e) => { e.stopPropagation(); copyCmd(cmd); });
    li.querySelector(".edit-btn").addEventListener("click", (e) => { e.stopPropagation(); openModal(cmd); });
    li.querySelector(".cmd-x").addEventListener("click", (e) => { e.stopPropagation(); quickDeleteCmd(cmd); });
    li.addEventListener("dblclick", () => runCommandCombo(cmd));
    cmdListEl.appendChild(li);
  }
}

async function toggleFavoriteMode(cmd, mode) {
  try {
    const shell = mode === "shell"
      ? !favoriteIncludesMode(cmd, "shell")
      : favoriteIncludesMode(cmd, "shell");
    const ai = mode === "ai"
      ? !favoriteIncludesMode(cmd, "ai")
      : favoriteIncludesMode(cmd, "ai");
    const favorite = shell || ai;
    const target = favoriteTargetForModes(shell, ai);
    await invoke("set_favorite", { id: cmd.id, favorite, favoriteTarget: target });
    await loadCommands();
  } catch (e) {
    toast("Error: " + e, true);
  }
}

async function quickDeleteCmd(cmd) {
  try {
    await invoke("delete_command", { id: cmd.id });
    await loadCommands();
    toast("Deleted");
  } catch (e) {
    toast("Error: " + e, true);
  }
}

// ── Modal ──
function openModal(cmd) {
  const inputCwd = document.getElementById("input-cwd");
  const inputAlias = document.getElementById("input-alias");
  if (cmd) {
    modalTitle.textContent = "Edit Command";
    inputName.value = cmd.name;
    inputCommand.value = cmd.command;
    inputDesc.value = cmd.description || "";
    if (inputCwd) inputCwd.value = cmd.cwd || "";
    if (inputAlias) inputAlias.value = cmd.alias || "";
    editingId = cmd.id;
  } else {
    modalTitle.textContent = "Add Command";
    form.reset();
    editingId = null;
  }
  // The native browser webview is a native overlay above all HTML, so it would
  // cover this modal — hide it while the modal is open.
  // External browser windows cannot cover Mymux dialogs.
  modalOverlay.classList.remove("hidden");
  inputName.focus();
}

function closeModal() {
  modalOverlay.classList.add("hidden");
  form.reset();
  editingId = null;
}

async function handleSave(e) {
  e.preventDefault();
  const name = inputName.value.trim();
  const command = inputCommand.value.trim();
  const description = inputDesc.value.trim();
  const cwd = (document.getElementById("input-cwd")?.value || "").trim();
  const alias = (document.getElementById("input-alias")?.value || "").trim();
  if (!name || !command) return;
  try {
    if (editingId) {
      await invoke("update_command", { id: editingId, name, command, description, cwd, alias });
      toast("Updated");
    } else {
      await invoke("add_command", { name, command, description, cwd, alias });
      toast("Added");
    }
    closeModal();
    await loadCommands();
  } catch (err) { toast("Error: " + err, true); }
}

async function copyCmd(cmd) {
  try { await clipboardWrite(cmd.command); toast("Copied"); } catch { toast("Copied"); }
}

async function deleteCmd(cmd) {
  if (!confirm(`Delete "${cmd.name}"?`)) return;
  try {
    await invoke("delete_command", { id: cmd.id });
    toast("Deleted");
    await loadCommands();
  } catch (err) { toast("Error: " + err, true); }
}

// ── Helpers ──
function esc(str) {
  const d = document.createElement("div");
  d.textContent = str;
  return d.innerHTML;
}

function toast(msg, isError) {
  toastEl.textContent = msg;
  toastEl.style.background = isError ? "var(--red)" : "var(--accent)";
  toastEl.classList.remove("hidden");
  clearTimeout(toastEl._timer);
  toastEl._timer = setTimeout(() => toastEl.classList.add("hidden"), 2000);
}

function formatSize(bytes) {
  if (bytes === 0) return "";
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  return (bytes / (1024 * 1024 * 1024)).toFixed(1) + " GB";
}

// Last path component, e.g. "E:\Project\Mymux" -> "Mymux".
function baseName(p) {
  if (!p) return "Terminal";
  const parts = String(p).replace(/[\\/]+$/, "").split(/[\\/]/);
  return parts[parts.length - 1] || String(p);
}

// ═══════════════════════════════════════════════
// AUTOCOMPLETE
// ═══════════════════════════════════════════════

function loadCommandHistory() {
  try {
    const parsed = JSON.parse(localStorage.getItem(COMMAND_HISTORY_KEY) || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry) => entry && typeof entry.command === "string" && entry.command.trim())
      .map((entry) => ({
        command: entry.command.trim(),
        count: Math.max(1, Number(entry.count) || 1),
        lastUsed: Number(entry.lastUsed) || 0,
      }))
      .slice(0, COMMAND_HISTORY_LIMIT);
  } catch {
    return [];
  }
}

function saveCommandHistory() {
  try {
    localStorage.setItem(COMMAND_HISTORY_KEY, JSON.stringify(commandHistory.slice(0, COMMAND_HISTORY_LIMIT)));
  } catch {}
}

function rememberCommand(command) {
  if (!commandHistoryEnabled) return;
  const normalized = String(command || "").trim();
  if (!normalized || normalized.length < 2) return;
  if (/^(cls|clear|exit)$/i.test(normalized)) return;
  if (normalized.startsWith("\x1b")) return;

  const now = Date.now();
  const existing = commandHistory.find((entry) => entry.command === normalized);
  if (existing) {
    existing.count = (existing.count || 1) + 1;
    existing.lastUsed = now;
  } else {
    commandHistory.push({ command: normalized, count: 1, lastUsed: now });
  }
  commandHistory.sort((a, b) => (b.count || 1) - (a.count || 1) || (b.lastUsed || 0) - (a.lastUsed || 0));
  commandHistory = commandHistory.slice(0, COMMAND_HISTORY_LIMIT);
  saveCommandHistory();
}

function handleTerminalInput(data, ptyId, submittedLine = "") {
  const tInfo = terminals.get(ptyId);
  if (tInfo && typeof tInfo.acInput !== "string") tInfo.acInput = "";
  const getInput = () => (tInfo ? tInfo.acInput : currentInput);
  const setInput = (value) => {
    currentInput = value;
    if (tInfo) tInfo.acInput = value;
  };
  // Ctrl+D at an empty prompt ends the shell — for an adopted pane that means
  // the ssh session is over and the Explorer belongs to the local disk again.
  if (data === "\x04" && !getInput()) releaseTypedSsh(ptyId);
  // Track what user types to build current input line
  if (data === "\r" || data === "\n") {
    // Enter pressed — detect cd command and sync explorer
    const typedRaw = getInput();
    const typed = typedRaw.trim();
    // Keystrokes are exactly what this pane sent, so they win whenever we have
    // them. The screen covers the case the keystroke buffer structurally cannot
    // see: a line recalled with ↑, or completed by the shell — `acInput` is
    // empty there, which is why the Explorer used to ignore those outright.
    //
    // The order matters the other way too. Inside an ssh session the pane's OSC
    // 133 marks still belong to the local shell that scrolled away, so the
    // screen reads back the remote prompt with the command glued to it.
    // Preferring that would stop `exit` from ever matching and the Explorer
    // would never come home.
    const submitted = typed || submittedLine;
    presetCtxSourceFromCmd(ptyId, tInfo, submitted);
    syncExplorerOnCd(submitted, ptyId);
    // `ssh …` typed at a local prompt — adopt it so the Explorer follows.
    // `exit`/`logout` gives the pane back. Both are fire-and-forget.
    if (/^ssh\s/.test(submitted)) adoptTypedSsh(submitted, ptyId);
    else if (/^(exit|logout)$/i.test(submitted)) releaseTypedSsh(ptyId);
    setInput("");
    hideAutocomplete();
    // Alias typed at the prompt: erase it and run the full combo instead
    // (cd into the saved directory, then the command — one Enter). Matched on
    // the literal keystrokes, because the backspace count below has to equal
    // what this pane actually typed.
    const aliasCmd = typed && savedCmds.find((c) => c.alias && c.alias === typed);
    if (aliasCmd) {
      invoke("pty_write", { id: ptyId, data: "\x7f".repeat(typedRaw.length) });
      runCommandCombo(aliasCmd, ptyId);
      return "consumed";
    }
    rememberCommand(submitted);
    return;
  }

  if (data === "\x1b") {
    // Escape — hide autocomplete
    hideAutocomplete();
    return;
  }

  // Tab — accept selected autocomplete
  if (data === "\t") {
    if (!acPopup.classList.contains("hidden") && acSelectedIdx >= 0) {
      const items = acList.querySelectorAll(".ac-item");
      if (items[acSelectedIdx]) {
        const item = items[acSelectedIdx];
        const saved = savedCmds.find((c) => c.id === item.dataset.cmdId);
        // cwd-bound commands expand to the full "cd … then run" line.
        const cmd = saved
          ? commandComboLine(saved, paneShellKind(terminals.get(ptyId)))
          : item.dataset.command;
        // Clear current input and type the command
        const backspaces = "\x7f".repeat(getInput().length);
        invoke("pty_write", { id: ptyId, data: backspaces });
        invoke("pty_write", { id: ptyId, data: cmd });
        setInput(cmd);
        hideAutocomplete();
        // Prevent default tab from being sent
        return "consumed";
      }
    }
    return;
  }

  // Arrow keys in autocomplete
  if (data === "\x1b[A" || data === "\x1b[B") {
    if (!acPopup.classList.contains("hidden")) {
      const items = acList.querySelectorAll(".ac-item");
      if (items.length > 0) {
        if (data === "\x1b[A") acSelectedIdx = Math.max(0, acSelectedIdx - 1);
        else acSelectedIdx = Math.min(items.length - 1, acSelectedIdx + 1);
        items.forEach((el, i) => el.classList.toggle("selected", i === acSelectedIdx));
      }
      return;
    }
    return;
  }

  if (data === "\x7f" || data === "\b") {
    // Backspace
    setInput(getInput().slice(0, -1));
  } else if (data.length === 1 && data.charCodeAt(0) >= 32) {
    // Printable character
    setInput(getInput() + data);
  } else {
    // Control sequences — ignore for autocomplete tracking
    return;
  }

  // Show/update autocomplete
  const input = getInput();
  if (input.length >= 1) {
    showAutocomplete(input, ptyId);
  } else {
    hideAutocomplete();
  }
}

function showAutocomplete(input, ptyId) {
  const lower = input.toLowerCase();
  let matches = (savedCommandSuggestionsEnabled ? savedCmds : []).filter(
    (c) =>
      (c.alias && c.alias.toLowerCase().startsWith(lower)) ||
      c.name.toLowerCase().includes(lower) ||
      c.command.toLowerCase().includes(lower)
  );
  // Alias hits first — they are deliberate abbreviations, not substring luck.
  matches.sort((a, b) =>
    ((b.alias && b.alias.toLowerCase().startsWith(lower)) ? 1 : 0) -
    ((a.alias && a.alias.toLowerCase().startsWith(lower)) ? 1 : 0));
  const existingCommands = new Set(matches.map((c) => commandComboLine(c, paneShellKind(terminals.get(ptyId)))));
  const historyMatches = (commandHistoryEnabled ? commandHistory : [])
    .filter((h) => h.command.toLowerCase().includes(lower) && !existingCommands.has(h.command))
    .sort((a, b) => {
      const aPrefix = a.command.toLowerCase().startsWith(lower) ? 1 : 0;
      const bPrefix = b.command.toLowerCase().startsWith(lower) ? 1 : 0;
      if (aPrefix !== bPrefix) return bPrefix - aPrefix;
      if ((a.count || 1) !== (b.count || 1)) return (b.count || 1) - (a.count || 1);
      return (b.lastUsed || 0) - (a.lastUsed || 0);
    })
    .map((h) => ({
      id: `history:${h.command}`,
      name: "History",
      command: h.command,
      description: `${h.count || 1}x`,
      alias: "",
      cwd: "",
      isHistory: true,
      historyCount: h.count || 1,
    }));
  matches = [...matches, ...historyMatches];

  if (matches.length === 0) {
    hideAutocomplete();
    return;
  }

  acList.innerHTML = "";
  acSelectedIdx = 0;

  const shellKind = paneShellKind(terminals.get(ptyId));
  matches.slice(0, 8).forEach((cmd, i) => {
    const li = document.createElement("li");
    li.className = "ac-item" + (i === 0 ? " selected" : "");
    li.dataset.command = cmd.command;
    li.dataset.cmdId = cmd.id;
    // Show what will ACTUALLY run — for cwd-bound commands that's the full
    // "cd <dir> then command" line, not just the bare command.
    const preview = commandComboLine(cmd, shellKind);
    const meta = cmd.isHistory ? ` <span class="ac-meta">${cmd.historyCount}x</span>` : "";
    li.innerHTML = `
      <span class="ac-name">${cmd.alias ? `<span class="cmd-alias">${esc(cmd.alias)}</span>` : ""}${esc(cmd.name)}${meta}</span>
      <span class="ac-cmd">${esc(preview)}</span>
    `;
    li.querySelector(".ac-cmd").title = preview;
    li.addEventListener("click", () => {
      const line = commandComboLine(cmd, paneShellKind(terminals.get(ptyId)));
      const current = terminals.get(ptyId)?.acInput ?? currentInput;
      const backspaces = "\x7f".repeat(current.length);
      invoke("pty_write", { id: ptyId, data: backspaces + line });
      currentInput = line;
      const pane = terminals.get(ptyId);
      if (pane) pane.acInput = line;
      hideAutocomplete();
      terminals.get(ptyId)?.term.focus();
    });
    acList.appendChild(li);
  });

  // Position popup near the terminal cursor
  const t = terminals.get(ptyId);
  if (t && t.term) {
    // Anchor a speech-bubble near the cursor — above by default, but flip
    // below when there isn't enough room above (cursor near the top edge).
    const screenEl = t.term.element || t.paneEl;
    const r = screenEl.getBoundingClientRect();
    const cols = Math.max(t.term.cols || 80, 1);
    const rows = Math.max(t.term.rows || 24, 1);
    const cw = r.width / cols;
    const ch = r.height / rows;
    const buf = t.term.buffer && t.term.buffer.active;
    const curX = buf ? buf.cursorX : 0;
    const curY = buf ? buf.cursorY : rows - 1;
    let left = r.left + curX * cw - 16; // tail aligns near the cursor
    const lineTop = r.top + curY * ch;
    const lineBottom = r.top + (curY + 1) * ch;
    // Keep the history/autocomplete bubble 5px farther from the input row so
    // its border and pointer never cover the text being typed.
    const gap = 17;
    acPopup.style.left = left + "px";
    // Reveal first so offsetHeight/Width are measurable (no repaint until JS yields).
    acPopup.classList.remove("hidden");
    const popupH = acPopup.offsetHeight;
    // Clamp with the ACTUAL width — the popup grows for long combo lines.
    left = Math.max(4, Math.min(left, window.innerWidth - acPopup.offsetWidth - 8));
    acPopup.style.left = left + "px";
    if (lineTop - gap - popupH >= 4) {
      // Enough room above → keep the bubble above the cursor.
      acPopup.style.bottom = (window.innerHeight - lineTop + gap) + "px";
      acPopup.style.top = "auto";
      acPopup.classList.remove("below");
    } else {
      // Near the top → flip below the cursor line so it isn't clipped.
      acPopup.style.top = (lineBottom + gap) + "px";
      acPopup.style.bottom = "auto";
      acPopup.classList.add("below");
    }
  } else {
    acPopup.classList.remove("hidden");
  }
}

function hideAutocomplete() {
  acPopup.classList.add("hidden");
  acSelectedIdx = -1;
}

// ═══════════════════════════════════════════════
// EXPLORER SYNC — follow terminal cd
// ═══════════════════════════════════════════════

async function resolveRemotePaneDir(ptyId, rawPath) {
  const t = terminals.get(ptyId);
  if (!t || !isRemotePane(t) || t.sftpId == null) return null;
  const sftpId = t.sftpId;
  let path = String(rawPath == null ? "" : rawPath).trim();
  path = path.replace(/^["']|["']$/g, "").trim();
  if (path === "-") return null;

  let candidate;
  if (!path || path === "~" || path === "$HOME") {
    candidate = await invoke("sftp_home_dir", { sessionId: sftpId });
  } else if (path.startsWith("~/")) {
    const home = await invoke("sftp_home_dir", { sessionId: sftpId });
    candidate = `${home.replace(/\/+$/, "")}/${path.slice(2)}`;
  } else if (path.startsWith("/")) {
    candidate = path;
  } else {
    const base = t.remotePath ||
      await invoke("sftp_home_dir", { sessionId: sftpId });
    candidate = `${String(base).replace(/\/+$/, "")}/${path}`;
  }

  const resolved = await invoke("sftp_resolve_dir", { sessionId: sftpId, path: candidate });
  const live = terminals.get(ptyId);
  if (!live || live.sftpId !== sftpId) return null;
  live.remotePath = resolved;
  live.cwd = resolved;
  if (live.session) {
    live.session.remotePath = resolved;
    live.session.cwd = resolved;
  }
  if (focusedPaneId === ptyId) explorerGo(resolved, sftpId);
  saveSessionNow();
  return resolved;
}

function syncExplorerOnCd(input, ptyId) {
  const t = terminals.get(ptyId);
  if (t && isRemotePane(t)) {
    if (t.sftpId == null) return;
    const match = String(input || "").match(/^cd(?:\s+--)?(?:\s+(.+))?$/i);
    if (!match) return;
    setTimeout(() => {
      resolveRemotePaneDir(ptyId, match[1] || "").catch(() => {
        // The shell remains authoritative. A failed SFTP validation means the
        // Explorer/persisted cwd is left at its last known-good directory.
      });
    }, 300);
    return;
  }
  syncLocalExplorerOnCd(input, ptyId);
}

function syncLocalExplorerOnCd(input, ptyId) {
  const tInfo = terminals.get(ptyId);
  if (!tInfo) return;
  const baseCwd = tInfo.cwd || currentExplorerPath;

  // POSIX paths must keep '/' and resolve against this pane, not whichever
  // folder the shared Explorer happens to show. The resulting cwd also selects
  // Claude's transcript directory for the agent rows.
  if (!IS_WINDOWS) {
    const match = String(input || "").trim().match(/^(?:cd|pushd)(?:\s+--)?(?:\s+(.+))?$/);
    if (!match) return;
    const sequence = tInfo.localCdSequence = (tInfo.localCdSequence || 0) + 1;
    setTimeout(async () => {
      try {
        const raw = match[1] || "";
        const home = !raw || /^(?:~|\$HOME)(?:\/|$)/.test(raw.replace(/^["']|["']$/g, ""))
          ? await invoke("explorer_home_dir") : null;
        const targetPath = posixCdTarget(raw, baseCwd, home);
        if (!targetPath) return;
        await invoke("explorer_list_local", { path: targetPath });
        const live = terminals.get(ptyId);
        if (live !== tInfo || live.localCdSequence !== sequence || isRemotePane(live)) return;
        explorerGo(targetPath, null);
        setPaneCwd(ptyId, targetPath);
      } catch {
        // Invalid paths leave the last known directory in place.
      }
    }, 300);
    return;
  }

  let targetPath = null;

  // Detect: cd path, cd /d path, pushd path
  const cdMatch = input.match(/^cd\s+\/d\s+(.+)$/i) || input.match(/^cd\s+(.+)$/i) || input.match(/^pushd\s+(.+)$/i);
  if (cdMatch) {
    targetPath = cdMatch[1].replace(/^["']|["']$/g, "").trim();
  }

  // Detect: drive letter (e.g., "E:", "D:")
  const driveMatch = input.match(/^([a-zA-Z]):[\\/]?$/);
  if (driveMatch) {
    targetPath = driveMatch[1] + ":\\";
  }

  // Detect: cd .. or cd .
  if (input === "cd ..") {
    const parent = baseCwd.replace(/[\\/]+$/, "");
    const idx = Math.max(parent.lastIndexOf("\\"), parent.lastIndexOf("/"));
    if (idx > 0) targetPath = parent.substring(0, idx);
    else if (idx === 0) targetPath = "/";
    else targetPath = parent;
  }

  if (input === "cd" || input === "cd ~" || input === "cd $HOME" || input === "cd %USERPROFILE%") {
    // Go home
    invoke("explorer_home_dir").then((home) => {
      explorerGo(home, null);
      setPaneCwd(ptyId, home);
    });
    return;
  }

  if (!targetPath) return;

  // Resolve relative paths
  if (!targetPath.match(/^[a-zA-Z]:/) && !targetPath.startsWith("/") && !targetPath.startsWith("\\")) {
    // Relative path — join with current explorer path
    targetPath = baseCwd.replace(/[\\/]+$/, "") + "\\" + targetPath;
  }

  // Normalize
  targetPath = targetPath.replace(/\//g, "\\");

  // Delay slightly to let the cd command execute, then try to list
  setTimeout(async () => {
    try {
      await invoke("explorer_list_local", { path: targetPath });
      // Success — the path exists, update explorer + the pane's cwd label.
      explorerGo(targetPath);
      setPaneCwd(ptyId, targetPath);
    } catch {
      // Path doesn't exist or error, don't update
    }
  }, 300);
}

// Lexical POSIX normalization keeps `cd ./src/../project/` on the same
// transcript slug as the shell's cwd. No shell expressions are evaluated here.
function posixCdTarget(rawPath, baseCwd, home) {
  let path = String(rawPath || "").trim();
  let quote = "";
  if ((path.startsWith('"') && path.endsWith('"')) || (path.startsWith("'") && path.endsWith("'"))) {
    quote = path[0];
    path = path.slice(1, -1);
    if (!path) return null;
  }
  if (path === "-") return null;
  if (!path || (!quote && path === "~") || (quote !== "'" && path === "$HOME")) path = home || "";
  else if (!quote && path.startsWith("~/")) path = home ? `${home}/${path.slice(2)}` : "";
  else if (quote !== "'" && path.startsWith("$HOME/")) path = home ? `${home}/${path.slice(6)}` : "";
  if (!path) return null;
  if (!path.startsWith("/")) {
    if (!baseCwd || !baseCwd.startsWith("/")) return null;
    path = `${baseCwd}/${path}`;
  }
  const parts = [];
  for (const part of path.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") parts.pop();
    else parts.push(part);
  }
  return "/" + parts.join("/");
}

// ── Check for updates on startup and on request ──
window.addEventListener("DOMContentLoaded", async () => {

  // Wait for the Tauri IPC bridge.
  while (!window.__TAURI__ || !window.__TAURI__.core) {
    await new Promise((r) => setTimeout(r, 100));
  }
  const inv = window.__TAURI__.core.invoke;
  const btn = document.getElementById("btn-update");
  if (!btn) return;
  const btnCheck = document.getElementById("btn-check-update");
  const status = document.getElementById("update-check-status");
  const versionEl = document.getElementById("update-modal-version");
  const notesEl = document.getElementById("update-modal-notes");
  let available = null;
  let checkInFlight = null;
  const showUpdate = (updateInfo) => {
    const version = typeof updateInfo === "string" ? updateInfo : updateInfo?.version;
    available = version ? {
      version,
      body: updateInfo?.body || "세션 레이아웃과 안정성 개선, 사용성 업데이트가 포함되어 있습니다.",
    } : null;
    btn.classList.toggle("hidden", !available);
    if (!available) return;
    if (versionEl) versionEl.textContent = `새 버전: v${version}`;
    if (notesEl) notesEl.textContent = available.body;
    btn.title = `New version ${version} — click to update`;
  };
  const check = async (manual = false) => {
    if (manual) {
      btnCheck.disabled = true;
      status.textContent = "Checking for updates…";
    }
    try {
      checkInFlight ??= inv("update_check").then(showUpdate).finally(() => { checkInFlight = null; });
      await checkInFlight;
      if (manual) {
        status.textContent = available ? `Update v${available.version} is available.` : "Mymux is up to date.";
        if (available) btn.scrollIntoView({ block: "nearest", inline: "nearest" });
      }
    } catch (err) {
      if (manual) status.textContent = "Could not check for updates. Try again.";
      else console.warn("update_check failed:", err);
    } finally {
      if (manual) btnCheck.disabled = btn.disabled;
    }
  };
  btnCheck?.addEventListener("click", () => check(true));

  const runInstall = async () => {
    if (btn.disabled || !available) return;
    btn.disabled = true;
    if (btnCheck) btnCheck.disabled = true;
    const original = btn.textContent;
    btn.textContent = "Updating…";
    try {
      // Remember what this update ships so the relaunched (new) version can
      // show the release notes in the post-update "수정사항" modal.
      try {
        localStorage.setItem("mymuxPendingUpdateNotes", JSON.stringify(available));
      } catch {}
      // Downloads, installs, and relaunches into the new version.
      await inv("update_install");
      // Normal return means the updater no longer found a newer version.
      showUpdate(null);
      if (status) status.textContent = "Mymux is up to date.";
    } catch (err) {
      if (typeof toast === "function") toast("Update failed: " + err, true);
      else console.error("update_install failed:", err);
    } finally {
      try { localStorage.removeItem("mymuxPendingUpdateNotes"); } catch {}
      btn.disabled = false;
      btn.textContent = original;
      if (btnCheck) btnCheck.disabled = !!checkInFlight;
    }
  };

  const modal = document.getElementById("update-modal");
  const modalOk = document.getElementById("update-modal-ok");
  const modalCancel = document.getElementById("update-modal-cancel");
  const modalClose = document.getElementById("update-modal-close");
  const closeUpdateModal = () => {
    if (modal) modal.classList.add("hidden");
    // Restore the native browser overlay only if we're still on the browser view.
    if (browserTabActive && browserMode === "native") showBrowserStart("external");
  };
  if (modalOk) modalOk.addEventListener("click", () => { closeUpdateModal(); runInstall(); });
  if (modalCancel) modalCancel.addEventListener("click", closeUpdateModal);
  if (modalClose) modalClose.addEventListener("click", closeUpdateModal);
  if (modal) {
    modal.addEventListener("click", (e) => { if (e.target === modal) closeUpdateModal(); });
    modal.addEventListener("keydown", (e) => { if (e.key === "Escape") closeUpdateModal(); });
  }

  btn.addEventListener("click", () => {
    if (btn.disabled || !available) return;
    // With open sessions, confirm first — updating closes every session.
    if (modal) {
      const warning = modal.querySelector(".update-session-warning");
      if (warning) {
        warning.textContent = terminals.size > 0
          ? "업데이트를 진행하면 열려 있는 모든 세션(창)이 닫히고 앱이 재시작됩니다. 계속하시겠습니까?"
          : "업데이트를 진행하면 앱이 재시작됩니다. 계속하시겠습니까?";
      }
      // The native browser overlay floats above all HTML; hide it so the modal shows.
      // External browser windows cannot cover Mymux dialogs.
      modal.classList.remove("hidden");
      if (modalOk) modalOk.focus();
      return;
    }
    runInstall();
  });
  await check();
});

// ── Startup guide: two side-by-side shells with install instructions ──
// Shown on launch when there is no previous session to restore. Left pane
// guides Claude Code install, right pane guides Codex CLI install. Each pane
// is a live shell, so the user can paste the commands right below the banner.

const GUIDE_CLAUDE =
  "\r\n" +
  "\x1b[1;36m══════ Install Claude Code ══════\x1b[0m\r\n" +
  "\r\n" +
  "\x1b[90mRequires Node.js 18+.\x1b[0m\r\n" +
  "\r\n" +
  "\x1b[1;32m▶ npm (all platforms)\x1b[0m\r\n" +
  "  \x1b[33mnpm install -g @anthropic-ai/claude-code\x1b[0m\r\n" +
  "\r\n" +
  "\x1b[1;32m▶ Native install\x1b[0m\r\n" +
  "  \x1b[90mmacOS/Linux\x1b[0m\r\n" +
  "  \x1b[33mcurl -fsSL https://claude.ai/install.sh | bash\x1b[0m\r\n" +
  "  \x1b[90mWindows (PowerShell)\x1b[0m\r\n" +
  "  \x1b[33mirm https://claude.ai/install.ps1 | iex\x1b[0m\r\n" +
  "\r\n" +
  "\x1b[1;32m▶ Run\x1b[0m   \x1b[33mclaude\x1b[0m\r\n" +
  "\x1b[90mDocs: docs.claude.com/claude-code\x1b[0m\r\n" +
  "\r\n" +
  "\x1b[2m↓ Paste a command into the shell below to install.\x1b[0m\r\n" +
  "\r\n";

const GUIDE_CODEX =
  "\r\n" +
  "\x1b[1;35m══════ Install Codex CLI ══════\x1b[0m\r\n" +
  "\r\n" +
  "\x1b[90mOpenAI Codex CLI. Requires a ChatGPT account\x1b[0m\r\n" +
  "\x1b[90mor an API key.\x1b[0m\r\n" +
  "\r\n" +
  "\x1b[1;32m▶ npm (all platforms)\x1b[0m\r\n" +
  "  \x1b[33mnpm install -g @openai/codex\x1b[0m\r\n" +
  "\r\n" +
  "\x1b[1;32m▶ Homebrew (macOS/Linux)\x1b[0m\r\n" +
  "  \x1b[33mbrew install codex\x1b[0m\r\n" +
  "\r\n" +
  "\x1b[1;32m▶ Run\x1b[0m   \x1b[33mcodex\x1b[0m\r\n" +
  "\x1b[90mDocs: github.com/openai/codex\x1b[0m\r\n" +
  "\r\n" +
  "\x1b[2m↓ Paste a command into the shell below to install.\x1b[0m\r\n" +
  "\r\n";

// Decide whether to show the install guide based on what is already installed.
// Once both CLIs are set up, no guide is shown — just a normal terminal.
async function maybeShowStartupGuide() {
  let claudeOk = false, codexOk = false;
  try {
    claudeOk = await invoke("tool_installed", { name: "claude" });
    codexOk = await invoke("tool_installed", { name: "codex" });
  } catch (e) {
    console.warn("tool_installed check failed:", e);
  }
  if (claudeOk && codexOk) {
    // Both set up → skip the guide entirely.
    await spawnTerminal();
    return;
  }
  // Show a guide pane only for the tools that still need installing.
  await openStartupGuide(!claudeOk, !codexOk);
}

async function openStartupGuide(showClaude, showCodex) {
  const guides = [];
  if (showClaude) guides.push(GUIDE_CLAUDE);
  if (showCodex) guides.push(GUIDE_CODEX);
  if (guides.length === 0) { await spawnTerminal(); return; }

  terminalWelcome.style.display = "none";

  const tabIdx = tabCounter++;
  const tabEl = document.createElement("div");
  tabEl.className = "terminal-instance active";

  const rootContainer = document.createElement("div");
  rootContainer.className = "pane-container horizontal";
  rootContainer.style.cssText = "flex:1 1 0;min-width:0;min-height:0;";
  tabEl.appendChild(rootContainer);
  terminalContainer.appendChild(tabEl);

  try {
    const shell = getDefaultShellId();
    const paneIds = [];

    // First guide pane.
    const firstId = await createPane(rootContainer, shell, null, null);
    terminals.get(firstId).term.write(guides[0]);
    paneIds.push(firstId);

    // Second guide pane (only when both tools need a guide), split left/right.
    if (guides.length === 2) {
      const divider = document.createElement("div");
      divider.className = "pane-divider";
      rootContainer.appendChild(divider);
      setupDividerDrag(divider, rootContainer, "horizontal");

      const secondId = await createPane(rootContainer, shell, null, null);
      terminals.get(secondId).term.write(guides[1]);
      paneIds.push(secondId);
    }

    tabs.set(tabIdx, {
      el: tabEl,
      rootEl: rootContainer,
      panes: paneIds,
      label: "Setup Guide",
      session: { kind: "local", shell: null, cwd: null },
    });
    addTab(tabIdx, "Setup Guide");
    switchToTab(tabIdx);
    refreshSessionList();

    await new Promise((r) => requestAnimationFrame(r));
    refitAllPanes();
    setFocusedPane(paneIds[0]);
  } catch (err) {
    console.error("Startup guide failed:", err);
    tabEl.remove();
    // Fall back to a single default terminal.
    try { await spawnTerminal(); } catch {}
  }
}
