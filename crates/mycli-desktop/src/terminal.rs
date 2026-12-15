use portable_pty::{native_pty_system, CommandBuilder, MasterPty, PtySize};
use std::collections::HashMap;
use std::io::{Read, Write};
use std::sync::{Arc, Mutex};
use std::thread;

/// Upper bound on retained output per session (decoded UTF-8 bytes). Whole
/// chunks are evicted from the front, so retention may undershoot by one chunk.
pub(crate) const OUTPUT_HISTORY_MAX_BYTES: usize = 1024 * 1024;
/// Maximum response size for a single mobile/output polling batch.
pub(crate) const OUTPUT_READ_BATCH_MAX_BYTES: usize = 64 * 1024;

/// Bounded, non-destructive PTY output history addressed by a monotonically
/// increasing byte offset into the decoded UTF-8 stream. Offset 0 is the first
/// byte the session ever produced; `base` is the offset of the oldest retained
/// byte and `end` is the offset the next byte will get.
#[derive(Default)]
pub(crate) struct OutputHistory {
    chunks: std::collections::VecDeque<(u64, String)>,
    base: u64,
    end: u64,
    retained: usize,
}

pub(crate) struct ReadResult {
    pub chunks: Vec<String>,
    /// Offset to pass to the next read (the stream end at read time).
    pub next: u64,
    pub exited: bool,
    /// The requested offset was older than the retained history (or past the
    /// stream end, which means the caller's cursor belongs to another stream).
    pub truncated: bool,
}

#[derive(serde::Serialize, serde::Deserialize)]
pub struct PtySessionSnapshot {
    pub id: u32,
    pub exited: bool,
    pub label: String,
}

#[derive(serde::Serialize, serde::Deserialize)]
pub struct MobilePtySessionSnapshot {
    pub id: String,
    pub exited: bool,
    pub label: String,
    pub agents: Vec<MobileAgentSnapshot>,
}

#[derive(serde::Serialize, serde::Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct MobileAgentSnapshot {
    pub id: String,
    pub name: String,
    pub description: String,
    pub status: String,
}

impl OutputHistory {
    pub(crate) fn push(&mut self, data: String) {
        if data.is_empty() {
            return;
        }
        let len = data.len();
        let start = self.end;
        self.end = self.end.saturating_add(len as u64);
        self.retained = self.retained.saturating_add(len);
        self.chunks.push_back((start, data));
        // Always keep the newest chunk, even if it alone exceeds the cap.
        while self.retained > OUTPUT_HISTORY_MAX_BYTES && self.chunks.len() > 1 {
            if let Some((_, old)) = self.chunks.pop_front() {
                self.retained -= old.len();
            }
        }
        self.base = self.chunks.front().map(|(s, _)| *s).unwrap_or(self.end);
    }

    fn chunks_from(&self, offset: u64) -> impl Iterator<Item = &(u64, String)> {
        let first = if offset == self.end {
            self.chunks.len()
        } else {
            self.chunks.partition_point(|(start, text)| {
                start.saturating_add(text.len() as u64) <= offset
            })
        };
        self.chunks.range(first..)
    }

    pub(crate) fn read_after(&self, offset: u64) -> (Vec<String>, u64, bool) {
        let truncated = offset < self.base || offset > self.end;
        let from = if truncated { self.base } else { offset };
        let mut out = Vec::new();
        for (start, text) in self.chunks_from(from) {
            if *start >= from {
                out.push(text.clone());
            } else {
                // Cursor lands inside this chunk: slice at a char boundary.
                let mut rel = ((from - *start) as usize).min(text.len());
                while rel < text.len() && !text.is_char_boundary(rel) {
                    rel += 1;
                }
                if rel < text.len() {
                    out.push(text[rel..].to_string());
                }
            }
        }
        (out, self.end, truncated)
    }

    pub(crate) fn read_after_limited(
        &self,
        offset: u64,
        max_bytes: usize,
    ) -> (Vec<String>, u64, bool) {
        let truncated = offset < self.base || offset > self.end;
        let from = if truncated { self.base } else { offset };
        let limit = max_bytes.clamp(4, OUTPUT_READ_BATCH_MAX_BYTES);
        let mut out = Vec::new();
        let mut cursor = from;
        let mut total = 0usize;
        'chunks: for (start, text) in self.chunks_from(from) {
            let chunk_end = start.saturating_add(text.len() as u64);
            let mut rel = ((cursor.saturating_sub(*start)) as usize).min(text.len());
            while rel < text.len() && !text.is_char_boundary(rel) {
                rel += 1;
            }
            if rel == text.len() {
                cursor = chunk_end;
                continue;
            }
            let remaining = limit - total;
            let mut take_end = (rel + remaining.min(text.len() - rel)).min(text.len());
            while take_end > rel && !text.is_char_boundary(take_end) {
                take_end -= 1;
            }
            if take_end == rel {
                break;
            }
            out.push(text[rel..take_end].to_string());
            total += take_end - rel;
            cursor = start.saturating_add(take_end as u64);
            if total == limit {
                break 'chunks;
            }
        }
        (out, cursor, truncated)
    }
}

#[cfg(test)]
mod output_history_tests {
    use super::{OUTPUT_HISTORY_MAX_BYTES, OutputHistory};

    #[test]
    fn limited_reads_keep_utf8_boundaries_and_advance_by_bytes() {
        let mut history = OutputHistory::default();
        history.push("A😀B".into());

        let (first, first_next, first_truncated) = history.read_after_limited(0, 4);
        assert_eq!(first, ["A"]);
        assert_eq!(first_next, 1);
        assert!(!first_truncated);

        let (second, second_next, second_truncated) =
            history.read_after_limited(first_next, 4);
        assert_eq!(second, ["😀"]);
        assert_eq!(second_next, 5);
        assert!(!second_truncated);

        let (third, third_next, third_truncated) =
            history.read_after_limited(second_next, 4);
        assert_eq!(third, ["B"]);
        assert_eq!(third_next, 6);
        assert!(!third_truncated);
    }

    #[test]
    fn stale_cursor_restarts_at_retained_history_and_marks_truncation() {
        let mut history = OutputHistory::default();
        history.push("old".into());
        history.push("n".repeat(OUTPUT_HISTORY_MAX_BYTES));

        let (chunks, next, truncated) = history.read_after_limited(0, 4);
        assert_eq!(chunks, ["nnnn"]);
        assert_eq!(next, 7);
        assert!(truncated);

        let (chunks, next, truncated) = history.read_after_limited(u64::MAX, 4);
        assert_eq!(chunks, ["nnnn"]);
        assert_eq!(next, 7);
        assert!(truncated);
    }
}

pub struct PtySession {
    writer: Box<dyn Write + Send>,
    master: Box<dyn MasterPty + Send>,
    output_buf: Arc<Mutex<OutputHistory>>,
    exited: Arc<Mutex<bool>>,
    /// The pane's shell — the root `pty_ai_process` walks down from.
    shell_pid: Option<u32>,
}

pub struct TerminalManager {
    pub(crate) sessions: Mutex<HashMap<u32, PtySession>>,
    pub(crate) next_id: Mutex<u32>,
    pub(crate) session_keys: Mutex<HashMap<String, u32>>,
    pub(crate) background_keys: Mutex<std::collections::HashSet<String>>,
    pub(crate) session_labels: Mutex<HashMap<u32, String>>,
    /// Per-PTY random handles. Never expose the frontend's `sessionKey` or
    /// process-local numeric ID through the mobile-facing adapter.
    pub(crate) mobile_session_ids: Mutex<HashMap<u32, String>>,
    pub(crate) mobile_agents: Mutex<HashMap<u32, Vec<MobileAgentSnapshot>>>,
}

impl TerminalManager {
    pub fn new() -> Self {
        Self {
            sessions: Mutex::new(HashMap::new()),
            next_id: Mutex::new(1),
            session_keys: Mutex::new(HashMap::new()),
            background_keys: Mutex::new(std::collections::HashSet::new()),
            session_labels: Mutex::new(HashMap::new()),
            mobile_session_ids: Mutex::new(HashMap::new()),
            mobile_agents: Mutex::new(HashMap::new()),
        }
    }
}

pub(crate) fn list_local(manager: &TerminalManager) -> Vec<PtySessionSnapshot> {
    let sessions = manager.sessions.lock().unwrap();
    let labels = manager.session_labels.lock().unwrap();
    let mut snapshot: Vec<_> = sessions
        .iter()
        .map(|(id, session)| PtySessionSnapshot {
            id: *id,
            exited: *session.exited.lock().unwrap(),
            label: labels.get(id).cloned().unwrap_or_else(|| "Terminal".into()),
        })
        .collect();
    snapshot.sort_by_key(|session| session.id);
    snapshot
}

pub(crate) fn list_mobile(manager: &TerminalManager) -> Vec<MobilePtySessionSnapshot> {
    let sessions = manager.sessions.lock().unwrap();
    let labels = manager.session_labels.lock().unwrap();
    let mut mobile_ids = manager.mobile_session_ids.lock().unwrap();
    let agents = manager.mobile_agents.lock().unwrap();
    let mut snapshot: Vec<_> = sessions
        .iter()
        .map(|(id, session)| {
            let mobile_id = mobile_session_id(&mut mobile_ids, *id);
            MobilePtySessionSnapshot {
                id: mobile_id,
                exited: *session.exited.lock().unwrap(),
                label: labels.get(id).cloned().unwrap_or_else(|| "Terminal".into()),
                agents: agents.get(id).cloned().unwrap_or_default(),
            }
        })
        .collect();
    snapshot.sort_by(|a, b| a.id.cmp(&b.id));
    snapshot
}

pub(crate) fn ensure_mobile_session_id(manager: &TerminalManager, id: u32) -> String {
    let mut mobile_ids = manager.mobile_session_ids.lock().unwrap();
    mobile_session_id(&mut mobile_ids, id)
}

fn mobile_session_id(mobile_ids: &mut HashMap<u32, String>, id: u32) -> String {
    mobile_ids
        .entry(id)
        .or_insert_with(|| uuid::Uuid::new_v4().to_string())
        .clone()
}

#[cfg(test)]
mod mobile_session_id_tests {
    use super::mobile_session_id;
    use std::collections::HashMap;

    #[test]
    fn mobile_ids_are_stable_per_live_pty_and_distinct_between_ptys() {
        let mut ids = HashMap::new();
        let first = mobile_session_id(&mut ids, 10);
        assert_eq!(mobile_session_id(&mut ids, 10), first);
        assert_ne!(mobile_session_id(&mut ids, 11), first);
    }
}

pub(crate) fn resolve_mobile_session_id(
    manager: &TerminalManager,
    mobile_id: &str,
) -> Result<u32, String> {
    manager
        .mobile_session_ids
        .lock()
        .unwrap()
        .iter()
        .find_map(|(id, candidate)| (candidate == mobile_id).then_some(*id))
        .ok_or_else(|| "Session not found".into())
}

pub(crate) fn update_mobile_agents(
    manager: &TerminalManager,
    id: u32,
    agents: Vec<MobileAgentSnapshot>,
) -> Result<(), String> {
    let sessions = manager.sessions.lock().unwrap();
    if !sessions.contains_key(&id) {
        return Err("Session not found".into());
    }
    manager.mobile_agents.lock().unwrap().insert(id, agents);
    Ok(())
}

/// Find an executable on the PATH.
fn find_in_path(exe: &str) -> Option<std::path::PathBuf> {
    let paths = std::env::var_os("PATH")?;
    std::env::split_paths(&paths)
        .map(|dir| dir.join(exe))
        .find(|candidate| candidate.is_file())
}

/// Locate Git Bash (no startup banner). Avoids System32\bash.exe (the WSL
/// launcher) and Windows Store aliases.
#[cfg(windows)]
fn find_git_bash() -> Option<std::path::PathBuf> {
    let candidates = [
        r"C:\Program Files\Git\bin\bash.exe",
        r"C:\Program Files\Git\usr\bin\bash.exe",
        r"C:\Program Files (x86)\Git\bin\bash.exe",
    ];
    for c in candidates {
        let p = std::path::PathBuf::from(c);
        if p.is_file() {
            return Some(p);
        }
    }
    if let Some(local) = dirs::data_local_dir() {
        let p = local.join(r"Programs\Git\bin\bash.exe");
        if p.is_file() {
            return Some(p);
        }
    }
    if let Some(p) = find_in_path("bash.exe") {
        let s = p.to_string_lossy().to_lowercase();
        if !s.contains("system32") && !s.contains("windowsapps") {
            return Some(p);
        }
    }
    None
}

/// Write (idempotently) a Git Bash init file with a one-line `path $` prompt
/// at every width — when the path wouldn't fit, its leading components are
/// abbreviated fish-style to their first character (`/d/P/ChurchLivePro-
/// Bulletin`), with a `...tail` cut as the last resort — then returns its
/// forward-slash path for `--rcfile`. Sources the normal startup so
/// PATH/aliases still work.
///
/// The prompt readline owns must NEVER wrap. readline's SIGWINCH redisplay of
/// a WRAPPED prompt is broken twice over (verified with
/// examples/conpty_probe.rs): it repositions with a cursor-up computed for the
/// pre-resize layout — leaving stale prompt rows on screen — and it
/// over-backspaces by the byte length of the invisible color escapes, parking
/// the cursor left of the `$`. ConPTY compounds it: a width-only resize
/// delivers no winch to msys bash at all until the next keypress, so the
/// buggy redisplay fires exactly when the user starts typing. Truncating at
/// print time keeps the prompt a single row at any pane width — redisplay is
/// always a clean single-row rewrite, and history stays uniform (a
/// path-on-its-own-line variant left mismatched leftover prompts above).
/// Shrinking below an already-printed prompt's width can still leave one
/// stale row (every terminal shows that with git-bash); the next prompt
/// self-corrects. The path goes through `${__mymux_p}` (promptvars expansion
/// of a plain variable) rather than being spliced into PS1, so directory
/// names containing `$(`/backticks are never re-evaluated.
#[cfg(windows)]
fn mymux_bashrc() -> Option<String> {
    let dir = dirs::home_dir()?.join(".mycli");
    std::fs::create_dir_all(&dir).ok()?;
    let path = dir.join("mymux.bashrc");
    let content = r#"# Mymux Git Bash init — one-line "path $" prompt; when the path is too wide
# the leading directories are abbreviated to one character (fish-style).
# The prompt readline owns must never wrap — see mymux_bashrc() in terminal.rs.
[ -f /etc/profile ] && . /etc/profile
[ -f ~/.bashrc ] && . ~/.bashrc
__mymux_prompt() {
  local __e=$?
  # OSC 133;D — previous command finished (with its exit code). Emitted here in
  # PROMPT_COMMAND (before PS1's 133;A) so the frontend can bracket command
  # output for prompt-jump / block-copy. Zero-width; consumed by the parser.
  printf '\033]133;D;%s\033\\' "$__e"
  local p="${PWD/#$HOME/\~}" cols=${COLUMNS:-80}
  if (( cols < 12 )); then __mymux_p=""; return; fi
  if (( ${#p} + 4 > cols )); then
    local IFS=/ out= i
    local -a a
    read -ra a <<< "$p"
    local n=${#a[@]}
    for (( i=0; i<n-1; i++ )); do out+="${a[i]:0:1}/"; done
    out+="${a[n-1]}"
    p=$out
    if (( ${#p} + 4 > cols )); then
      local keep=$(( cols - 8 ))
      p="...${p: -keep}"
    fi
  fi
  __mymux_p=$p
}
PROMPT_COMMAND=__mymux_prompt
# 133;A marks the prompt start, 133;B the prompt end / command-input start
# (both wrapped in \[ \] so readline counts them as zero-width — they must not
# affect the never-wrap prompt width). 133;B lets the frontend locate where the
# typed command begins, for copy/cut of the current input line.
PS1='\[\033]133;A\033\\\]\[\033[36m\]${__mymux_p}\[\033[0m\] \$ \[\033]133;B\033\\\]'

# Mymux: richer tab-completion (closer to PowerShell, where the tool supports it).
if ! shopt -oq posix; then
  for __f in /usr/share/bash-completion/bash_completion /etc/bash_completion; do
    [ -r "$__f" ] && . "$__f" && break
  done
  unset __f
fi

# Tool completions are CACHED so the prompt is never blocked by slow CLI startup
# (e.g. `claude completion bash` can take several seconds). Source the cached
# script instantly if present, then refresh it silently in the background
# (monitor mode off + disown = no "[1] 1234 / Done" job-control output).
__mymux_comp_dir="$HOME/.mycli/completions"
mkdir -p "$__mymux_comp_dir" 2>/dev/null
__mymux_bg() {
  local __m=; case $- in *m*) __m=1;; esac
  set +m
  ( "$1" completion bash >"$2.tmp" 2>/dev/null && mv -f "$2.tmp" "$2" 2>/dev/null ) >/dev/null 2>&1 &
  disown 2>/dev/null
  [ -n "$__m" ] && set -m
}
__mymux_load_completion() {
  command -v "$1" >/dev/null 2>&1 || return
  local __cache="$__mymux_comp_dir/$1.bash"
  [ -r "$__cache" ] && . "$__cache" 2>/dev/null
  # Regenerate when missing or older than a day — in the background.
  if [ ! -r "$__cache" ] || [ -n "$(find "$__cache" -mtime +1 2>/dev/null)" ]; then
    __mymux_bg "$1" "$__cache"
  fi
}
__mymux_load_completion claude
__mymux_load_completion codex
__mymux_load_completion gh
"#;
    std::fs::write(&path, content).ok()?;
    Some(path.to_string_lossy().replace('\\', "/"))
}

/// PowerShell init script (injected via `-EncodedCommand`): a one-line
/// `PS path>` prompt that NEVER wraps, the PowerShell twin of mymux_bashrc().
///
/// The stock prompt prints the FULL cwd, so in a narrow pane it wraps — and
/// PSReadLine repaints the input line from absolute coordinates captured when
/// the prompt was drawn. Any pty_resize between prompt and typing (guaranteed
/// at startup: panes spawn before flex layout/font metrics settle, then
/// refit) reflows that wrapped line, the saved coordinates go stale, and the
/// first keystrokes render at a bogus spot ("커서가 이상한 데" + the
/// `PS D:\Project\Chur      ePro-Bulletin>` gap = the old width's padding
/// merged by xterm reflow). Same disease readline had; same cure: when the
/// path wouldn't fit, abbreviate leading directories fish-style to one
/// character, then `...tail`-cut as a last resort. CJK chars are budgeted at
/// 2 cells. A short prompt line never rewraps, so PSReadLine's coordinates
/// survive resizes.
///
/// `-EncodedCommand` (not `-File`) because inline commands are exempt from
/// ExecutionPolicy — a .ps1 would die on the default `Restricted` policy —
/// and base64 sidesteps cmdline quoting. `-NoExit` keeps the session
/// interactive; the user's $PROFILE still loads first (no `-NoProfile`), our
/// `global:` definitions simply win afterwards, exactly like `--rcfile`.
#[cfg(windows)]
fn mymux_ps_init_b64() -> &'static str {
    const PS_INIT: &str = r#"function global:__mymux_vlen([string]$s) {
  $n = 0
  foreach ($c in $s.ToCharArray()) { if ([int]$c -ge 0x1100) { $n += 2 } else { $n += 1 } }
  return $n
}
function global:prompt {
  $__ok = $?; $__lec = $LASTEXITCODE
  $w = 0
  try { $w = $Host.UI.RawUI.WindowSize.Width } catch {}
  if (-not $w -or $w -lt 1) { $w = 80 }
  $p = "$PWD"
  $m = $w - 6
  if ($m -lt 6) { return '> ' }
  if ((__mymux_vlen $p) -gt $m) {
    $parts = $p -split '\\'
    for ($i = 1; $i -lt $parts.Count - 1; $i++) {
      if ($parts[$i].Length -gt 1) { $parts[$i] = $parts[$i].Substring(0, 1) }
    }
    $p = $parts -join '\'
    if ((__mymux_vlen $p) -gt $m) {
      $budget = $m - 3
      $tail = ''
      for ($i = $p.Length - 1; $i -ge 0; $i--) {
        $cw = 1; if ([int]$p[$i] -ge 0x1100) { $cw = 2 }
        if ($budget - $cw -lt 0) { break }
        $budget -= $cw
        $tail = [string]$p[$i] + $tail
      }
      $p = '...' + $tail
    }
  }
  # OSC 133 shell-integration marks (zero-width): D = previous command's exit,
  # A = prompt start, B = command-input start. Lets the frontend jump between
  # prompts, copy command output blocks, and copy/cut the current input line.
  # PSReadLine ignores OSC escapes when measuring the prompt, so these don't
  # affect the never-wrap layout (same approach Windows Terminal uses).
  $__e = if ($__ok) { 0 } elseif ($__lec) { $__lec } else { 1 }
  $__x = [char]27
  $__m = "$__x]133;D;$__e$__x\" + "$__x]133;A$__x\"
  $__b = "$__x]133;B$__x\"
  "$__m" + "PS $p$('>' * ($NestedPromptLevel + 1)) " + "$__b"
}
"#;
    static B64: std::sync::OnceLock<String> = std::sync::OnceLock::new();
    B64.get_or_init(|| {
        let utf16le: Vec<u8> = PS_INIT
            .encode_utf16()
            .flat_map(|u| u.to_le_bytes())
            .collect();
        base64_encode(&utf16le)
    })
}

/// Standard base64 — a dozen lines beats pulling in a crate for one constant.
#[cfg(windows)]
fn base64_encode(data: &[u8]) -> String {
    const TBL: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity(data.len().div_ceil(3) * 4);
    for chunk in data.chunks(3) {
        let n = (u32::from(chunk[0]) << 16)
            | (u32::from(*chunk.get(1).unwrap_or(&0)) << 8)
            | u32::from(*chunk.get(2).unwrap_or(&0));
        out.push(TBL[(n >> 18) as usize & 63] as char);
        out.push(TBL[(n >> 12) as usize & 63] as char);
        out.push(if chunk.len() > 1 { TBL[(n >> 6) as usize & 63] as char } else { '=' });
        out.push(if chunk.len() > 2 { TBL[n as usize & 63] as char } else { '=' });
    }
    out
}

/// PowerShell launcher: `-NoLogo` (no banner) + the never-wrapping prompt.
#[cfg(windows)]
fn powershell_builder(candidates: &[&str]) -> Option<CommandBuilder> {
    for exe in candidates {
        if let Some(p) = find_in_path(exe) {
            let mut c = CommandBuilder::new(p);
            c.arg("-NoLogo");
            c.arg("-NoExit");
            c.arg("-EncodedCommand");
            c.arg(mymux_ps_init_b64());
            return Some(c);
        }
    }
    None
}

/// Unix: launch `shell` as a LOGIN shell (`-l`). Login — not merely
/// interactive — matters on macOS: /etc/zprofile runs path_helper there, so a
/// non-login shell is missing Homebrew and user PATH entries. This mirrors
/// what Terminal.app/iTerm2 do for every new tab.
#[cfg(not(windows))]
fn login_shell(shell: std::path::PathBuf) -> CommandBuilder {
    let mut c = CommandBuilder::new(shell);
    c.arg("-l");
    c
}

/// macOS's default zsh prompt can wrap a long cwd in a narrow split pane.
/// zsh then keeps its logical cursor on the wrapped line while xterm paints
/// the next input against a different visual column; Backspace consequently
/// looks like it inserts a space or moves like Tab.  Use a small ZDOTDIR
/// wrapper that sources the user's normal .zshrc first, then installs the same
/// one-line prompt contract as the Windows shells.
#[cfg(not(windows))]
fn mymux_zsh_dir() -> Option<std::path::PathBuf> {
    let home = dirs::home_dir()?;
    let dir = home.join(".mycli").join("zsh");
    std::fs::create_dir_all(&dir).ok()?;
    let content = r#"# Mymux zsh init: preserve the user's config, then keep the prompt on one row.
if [[ -n "${MYMUX_USER_ZDOTDIR:-}" && -r "$MYMUX_USER_ZDOTDIR/.zshrc" ]]; then
  source "$MYMUX_USER_ZDOTDIR/.zshrc"
elif [[ -r "$HOME/.zshrc" ]]; then
  source "$HOME/.zshrc"
fi

# Let zsh measure/truncate the expanded path in display cells on EVERY redraw.
# ${#PWD} counts characters, so CJK paths can still wrap; a precmd-only budget
# also stays stale when the pane shrinks while ZLE is editing the first line.
# %~ inserts the path literally: a directory named "%{foo" must not become a
# zero-width prompt escape and corrupt ZLE's cursor accounting.
setopt prompt_percent
PROMPT=$'%{\e]133;A\e\\%}%F{cyan}%-8(l.%-4<...<%~%<<.)%f $ %{\e]133;B\e\\%}'
"#;
    // ZDOTDIR also redirects zsh's login startup files, so proxy the user's
    // .zshenv and .zprofile as well as .zshrc before applying our prompt.
    std::fs::write(
        dir.join(".zshenv"),
        "[[ -r \"$HOME/.zshenv\" ]] && source \"$HOME/.zshenv\"\n",
    )
    .ok()?;
    std::fs::write(
        dir.join(".zprofile"),
        "[[ -r \"$HOME/.zprofile\" ]] && source \"$HOME/.zprofile\"\n",
    )
    .ok()?;
    std::fs::write(dir.join(".zshrc"), content).ok()?;
    Some(dir)
}

#[cfg(not(windows))]
fn zsh_login_shell(shell: std::path::PathBuf) -> CommandBuilder {
    let mut c = login_shell(shell);
    if let Some(dir) = mymux_zsh_dir() {
        let user_zdotdir = std::env::var_os("ZDOTDIR")
            .and_then(|v| std::path::PathBuf::from(v).to_str().map(str::to_owned))
            .unwrap_or_default();
        c.env("ZDOTDIR", dir);
        c.env("MYMUX_USER_ZDOTDIR", user_zdotdir);
    }
    c
}

/// Default shell. On Windows prefer Git Bash (clean, no product banner); if it
/// isn't installed, fall back to PowerShell with `-NoLogo` so the startup
/// banner is suppressed. On Unix (macOS/Linux) spawn the user's `$SHELL` as a
/// login shell.
fn default_shell_builder() -> CommandBuilder {
    #[cfg(windows)]
    {
        if let Some(path) = find_git_bash() {
            let mut c = CommandBuilder::new(path);
            if let Some(rc) = mymux_bashrc() {
                // Custom prompt (dir before $). --rcfile makes it non-login, so
                // the rcfile re-sources /etc/profile; CHERE_INVOKING keeps cwd.
                c.arg("--rcfile");
                c.arg(rc);
                c.arg("-i");
                c.env("CHERE_INVOKING", "1");
            } else {
                c.arg("--login");
                c.arg("-i");
            }
            return c;
        }
        if let Some(c) = powershell_builder(&["pwsh.exe", "powershell.exe"]) {
            return c;
        }
        CommandBuilder::new_default_prog()
    }
    #[cfg(not(windows))]
    {
        let shell = std::env::var("SHELL")
            .map(std::path::PathBuf::from)
            .unwrap_or_else(|_| "/bin/sh".into());
        if shell.file_name().and_then(|n| n.to_str()) == Some("zsh") {
            zsh_login_shell(shell)
        } else {
            login_shell(shell)
        }
    }
}

/// Resolve a shell identifier into a launchable command. Known ids get the
/// right flags (PowerShell `-NoLogo`, Git Bash custom prompt); anything else is
/// treated as a literal executable plus the given args.
fn build_command(shell: Option<&str>, args: Option<&Vec<String>>) -> CommandBuilder {
    let Some(s) = shell else {
        return default_shell_builder();
    };

    #[cfg(windows)]
    {
        match s.to_lowercase().as_str() {
            "powershell" | "pwsh" | "pwsh.exe" => {
                if let Some(c) = powershell_builder(&["pwsh.exe", "powershell.exe"]) {
                    return c;
                }
            }
            "powershell.exe" | "windows-powershell" => {
                if let Some(c) = powershell_builder(&["powershell.exe"]) {
                    return c;
                }
            }
            "bash" | "git-bash" => {
                if let Some(path) = find_git_bash() {
                    let mut c = CommandBuilder::new(path);
                    if let Some(rc) = mymux_bashrc() {
                        c.arg("--rcfile");
                        c.arg(rc);
                        c.arg("-i");
                        c.env("CHERE_INVOKING", "1");
                    } else {
                        c.arg("--login");
                        c.arg("-i");
                    }
                    return c;
                }
            }
            _ => {}
        }
    }

    #[cfg(not(windows))]
    {
        // The UI stores Windows-centric ids ("powershell" is the shipped
        // default preference) — resolve them to something that exists here
        // instead of failing to spawn a literal "powershell"/"cmd.exe".
        match s.to_lowercase().as_str() {
            "powershell" | "pwsh" | "pwsh.exe" | "powershell.exe" | "windows-powershell" => {
                if let Some(p) = find_in_path("pwsh") {
                    let mut c = CommandBuilder::new(p);
                    c.arg("-NoLogo");
                    return c;
                }
                return default_shell_builder();
            }
            "cmd" | "cmd.exe" => return default_shell_builder(),
            "bash" | "git-bash" => {
                return login_shell(find_in_path("bash").unwrap_or_else(|| "/bin/bash".into()));
            }
            "zsh" => {
                return zsh_login_shell(find_in_path("zsh").unwrap_or_else(|| "/bin/zsh".into()));
            }
            _ => {}
        }
    }

    let mut c = CommandBuilder::new(s);
    if let Some(args) = args {
        for a in args {
            c.arg(a);
        }
    }
    c
}

// ── Account pin sanitation (see `pane_command`) ─────────────────────────────

/// Proxies that multiplex several Claude accounts pin a shell to one of them
/// through these. `TC_ACCT` names the account; `ANTHROPIC_BASE_URL` carries the
/// same choice in its path when the proxy is account-scoped.
const ACCOUNT_PIN_VAR: &str = "TC_ACCT";
const ANTHROPIC_BASE_URL_VAR: &str = "ANTHROPIC_BASE_URL";
const ACCOUNT_SCOPED_PATH: &str = "/tc-acct/";

/// The proxy root behind an account-scoped local URL, e.g.
/// `http://127.0.0.1:3456/tc-acct/someone` → `http://127.0.0.1:3456`.
///
/// Returns `None` — meaning "leave this alone" — for everything else: the
/// proxy's own root URL, `api.anthropic.com`, a company gateway, and an
/// account-scoped path on a REMOTE host, which is somebody else's routing and
/// not ours to rewrite.
fn account_scoped_proxy_root(url: &str) -> Option<String> {
    let parsed = reqwest::Url::parse(url.trim()).ok()?;
    if !matches!(parsed.scheme(), "http" | "https") {
        return None;
    }
    if !parsed.path().starts_with(ACCOUNT_SCOPED_PATH) {
        return None;
    }
    // Only a proxy running on this machine is ours to normalize. `host_str`
    // brackets IPv6 literals, so strip those before parsing the address.
    let host = parsed.host_str()?;
    let bare = host.trim_start_matches('[').trim_end_matches(']');
    let loopback = bare.eq_ignore_ascii_case("localhost")
        || bare
            .parse::<std::net::IpAddr>()
            .map(|ip| ip.is_loopback())
            .unwrap_or(false);
    if !loopback {
        return None;
    }
    // Serialized by the URL crate so the port and any IPv6 brackets come back
    // in their canonical form; path, query and fragment are dropped with it.
    Some(parsed.origin().ascii_serialization())
}

/// Drop an inherited account pin from the environment a new shell will start
/// with.
///
/// Mymux is a long-running parent process, so whatever pin existed when the app
/// was launched is inherited by every pane opened afterwards — including panes
/// opened long after that account was removed from the proxy or the Claude
/// login was changed. Neither of those touches an already-running process, so
/// the pane keeps requesting an account that no longer exists and every call
/// fails with `Unknown account pin` (404) instead of falling back to the
/// proxy's account rotation. See issue #4.
///
/// This edits only the environment a shell is *started* with. A pin the user
/// exports inside a pane is deliberate and stays in effect there.
fn sanitize_account_pin(cmd: &mut CommandBuilder) {
    cmd.env_remove(ACCOUNT_PIN_VAR);
    let root = cmd
        .get_env(ANTHROPIC_BASE_URL_VAR)
        .and_then(|value| value.to_str())
        .and_then(account_scoped_proxy_root);
    if let Some(root) = root {
        cmd.env(ANTHROPIC_BASE_URL_VAR, root);
    }
}

/// Tell a Unix pane's programs which terminal they are drawing on.
///
/// portable-pty starts the child with our own environment, and an app opened
/// from the Dock or Finder (or a Linux desktop launcher) has no `TERM` in it at
/// all. zsh then knows no cursor movement: every keystroke is redrawn from
/// column 0 with spaces painted over the prompt, and zsh-autosuggestions' grey
/// hint is left behind as ordinary text. A typed command looks scattered with
/// tab-wide gaps, and the command capture reads that debris back off the
/// screen, so a restored session re-runs it. A `TERM` inherited from another
/// terminal describes that terminal, not this one — every pane is xterm.js.
///
/// Windows panes run through ConPTY and are left as they are.
#[cfg(not(windows))]
fn declare_terminal_type(cmd: &mut CommandBuilder) {
    cmd.env("TERM", "xterm-256color");
}

/// The command a new pane is spawned with. Every pane goes through here —
/// default shell, PowerShell, Git Bash, CMD, SSH, a custom executable — so the
/// account-pin sanitation above, and on Unix the terminal type, cannot be
/// missed by a shell-specific builder.
fn pane_command(shell: Option<&str>, args: Option<&Vec<String>>) -> CommandBuilder {
    let mut cmd = build_command(shell, args);
    sanitize_account_pin(&mut cmd);
    #[cfg(not(windows))]
    declare_terminal_type(&mut cmd);
    cmd
}

/// Streaming UTF-8 decode: append `incoming` to `pending`, return the decoded
/// complete prefix, and leave an incomplete trailing sequence (≤3 bytes) in
/// `pending` for the next read. PTY reads are raw byte chunks, so a multi-byte
/// character (Hangul is 3 bytes in UTF-8) can be split across two reads;
/// decoding each chunk independently turns the split character into U+FFFD —
/// visible as randomly "broken" Korean/CJK in the terminal. Genuinely invalid
/// bytes (not mere truncation) still decode lossily as before.
fn decode_utf8_stream(pending: &mut Vec<u8>, incoming: &[u8]) -> String {
    pending.extend_from_slice(incoming);
    let chunk = std::mem::take(pending);
    match std::str::from_utf8(&chunk) {
        Ok(s) => s.to_string(),
        // error_len() == None ⇔ the only problem is an incomplete sequence at
        // the very end: decode the valid prefix now, carry the tail.
        Err(e) if e.error_len().is_none() => {
            let valid = e.valid_up_to();
            *pending = chunk[valid..].to_vec();
            String::from_utf8_lossy(&chunk[..valid]).into_owned()
        }
        Err(_) => String::from_utf8_lossy(&chunk).into_owned(),
    }
}

#[tauri::command]
pub fn pty_spawn(
    state: tauri::State<'_, Arc<TerminalManager>>,
    shell: Option<String>,
    args: Option<Vec<String>>,
    cwd: Option<String>,
    cols: u16,
    rows: u16,
    session_key: Option<String>,
    label: Option<String>,
    include_identity: Option<bool>,
    team_instance: Option<String>,
) -> Result<serde_json::Value, String> {
    let _ = state;
    let mut key = session_key.unwrap_or_else(|| uuid::Uuid::new_v4().to_string());
    // A saved team can outlive its lead. A fresh key starts a regular shell
    // even if the daemon still has the old, exited PTY under the saved key.
    if let Some(instance) = team_instance {
        let reply = crate::pty_server::request("mobileList", serde_json::json!({}))?;
        let live = reply["sessions"].as_array().is_some_and(|rows| {
            rows.iter().any(|row| {
                row["id"].as_str() == Some(instance.as_str()) && row["exited"] == false
            })
        });
        if !live {
            key = uuid::Uuid::new_v4().to_string();
        }
    }
    let response = crate::pty_server::request("spawn", serde_json::json!({
        "sessionKey": key,
        "label": label.unwrap_or_else(|| "Terminal".into()),
        "shell": shell,
        "args": args,
        "cwd": cwd,
        "cols": cols,
        "rows": rows,
    }))?;
    let id = response
        .get("id")
        .and_then(serde_json::Value::as_u64)
        .ok_or_else(|| "PTY server did not return a session id".to_owned())?;
    if include_identity == Some(true) {
        Ok(serde_json::json!({
            "id": id,
            "sessionKey": key,
            "instance": response["mobileId"],
            "attached": response["attached"]
        }))
    } else {
        Ok(serde_json::json!(id))
    }
}

pub(crate) fn spawn_local(
    manager: &TerminalManager,
    shell: Option<String>,
    args: Option<Vec<String>>,
    cwd: Option<String>,
    cols: u16,
    rows: u16,
) -> Result<u32, String> {
    let pty_system = native_pty_system();

    let pair = pty_system
        .openpty(PtySize {
            // Honor the caller's fitted grid; only guard against a degenerate 0.
            // Never force an 80×24 floor here — that would make a narrow pane's
            // PTY wider than the visible xterm grid, so wrapped lines and header
            // rules overflow and get truncated at the right edge instead of
            // wrapping. The frontend already sends the real fitted size.
            rows: rows.max(1),
            cols: cols.max(1),
            pixel_width: 0,
            pixel_height: 0,
        })
        .map_err(|e| e.to_string())?;

    // Start in the requested directory if it exists, else the home directory.
    let work_dir = cwd
        .filter(|s| !s.is_empty())
        .map(std::path::PathBuf::from)
        .filter(|p| p.is_dir())
        .unwrap_or_else(|| dirs::home_dir().unwrap_or_else(|| ".".into()));

    let mut cmd = pane_command(shell.as_deref(), args.as_ref());
    cmd.cwd(&work_dir);

    let mut child = pair.slave.spawn_command(cmd).map_err(|e| e.to_string())?;
    let shell_pid = child.process_id();
    drop(pair.slave);

    let writer = pair.master.take_writer().map_err(|e| e.to_string())?;
    let mut reader = pair.master.try_clone_reader().map_err(|e| e.to_string())?;

    let id = {
        let mut next = manager.next_id.lock().unwrap();
        let id = *next;
        *next += 1;
        id
    };

    let output_buf: Arc<Mutex<OutputHistory>> = Arc::new(Mutex::new(OutputHistory::default()));
    let exited: Arc<Mutex<bool>> = Arc::new(Mutex::new(false));

    let buf_clone = Arc::clone(&output_buf);
    let exit_clone = Arc::clone(&exited);

    // Reader thread: PTY stdout -> buffer
    thread::spawn(move || {
        let mut buf = [0u8; 8192];
        let mut pending: Vec<u8> = Vec::new();
        loop {
            match reader.read(&mut buf) {
                Ok(0) => break,
                Ok(n) => {
                    let data = decode_utf8_stream(&mut pending, &buf[..n]);
                    if data.is_empty() {
                        continue;
                    }
                    let mut out = buf_clone.lock().unwrap();
                    out.push(data);
                }
                Err(_) => break,
            }
        }
        // EOF with a dangling partial sequence — it can't complete anymore.
        if !pending.is_empty() {
            let mut out = buf_clone.lock().unwrap();
            out.push(String::from_utf8_lossy(&pending).into_owned());
        }
        *exit_clone.lock().unwrap() = true;
    });

    // Child wait thread
    let exit_clone2 = Arc::clone(&exited);
    thread::spawn(move || {
        let _ = child.wait();
        *exit_clone2.lock().unwrap() = true;
    });

    {
        let mut sessions = manager.sessions.lock().unwrap();
        sessions.insert(
            id,
            PtySession {
                writer,
                master: pair.master,
                output_buf,
                exited,
                shell_pid,
            },
        );
    }

    Ok(id)
}

/// Read retained output after a byte offset. Non-destructive: every reader
/// keeps its own cursor and passes back the returned `next`.
#[derive(serde::Serialize)]
pub struct PtyReadReply {
    pub chunks: Vec<String>,
    pub next: u64,
    pub exited: bool,
    pub truncated: bool,
}

#[tauri::command]
pub fn pty_list(
    _state: tauri::State<'_, Arc<TerminalManager>>,
) -> Result<Vec<PtySessionSnapshot>, String> {
    let response = crate::pty_server::request("list", serde_json::json!({}))?;
    serde_json::from_value(response.get("sessions").cloned().unwrap_or_default())
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn pty_mobile_agents_update(
    _state: tauri::State<'_, Arc<TerminalManager>>,
    id: u32,
    agents: Vec<MobileAgentSnapshot>,
) -> Result<(), String> {
    crate::pty_server::request(
        "mobileAgentsUpdate",
        serde_json::json!({ "id": id, "agents": agents }),
    )?;
    Ok(())
}

/// One pane's cursor in a batched read.
#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PtyReadRequest {
    pub id: u32,
    pub offset: Option<u64>,
    pub max_bytes: Option<u64>,
}

#[derive(serde::Serialize)]
pub struct PtyReadManyReply {
    pub id: u32,
    pub chunks: Vec<String>,
    pub next: u64,
    pub exited: bool,
    pub truncated: bool,
    /// Set when this pane could not be read, e.g. it was closed meanwhile.
    pub error: Option<String>,
}

fn read_many_reply(id: u32, response: &serde_json::Value) -> PtyReadManyReply {
    PtyReadManyReply {
        id,
        chunks: response
            .get("data")
            .cloned()
            .and_then(|data| serde_json::from_value(data).ok())
            .unwrap_or_default(),
        next: response.get("next").and_then(serde_json::Value::as_u64).unwrap_or(0),
        exited: response.get("exited").and_then(serde_json::Value::as_bool).unwrap_or(false),
        truncated: response.get("truncated").and_then(serde_json::Value::as_bool).unwrap_or(false),
        error: response.get("error").and_then(serde_json::Value::as_str).map(str::to_owned),
    }
}

/// Read every pane the window is polling in one IPC round trip.
///
/// Each webview IPC call crosses the WebView2 network stack, the browser
/// process and this process, about 4 ms and three processes' worth of CPU.
/// Polling each pane separately made that cost scale with the number of
/// sessions (181 calls a second with four panes). Runs off the main thread so
/// output polling never queues in front of a keystroke.
#[tauri::command(async)]
pub fn pty_read_many(reads: Vec<PtyReadRequest>) -> Result<Vec<PtyReadManyReply>, String> {
    use std::sync::atomic::{AtomicBool, Ordering};
    static BATCH_UNSUPPORTED: AtomicBool = AtomicBool::new(false);

    if reads.is_empty() {
        return Ok(Vec::new());
    }
    let read_json = |read: &PtyReadRequest| {
        serde_json::json!({
            "id": read.id, "offset": read.offset.unwrap_or(0), "maxBytes": read.max_bytes,
        })
    };
    if !BATCH_UNSUPPORTED.load(Ordering::Relaxed) {
        let payload = serde_json::json!({ "reads": reads.iter().map(read_json).collect::<Vec<_>>() });
        match crate::pty_server::request("readMany", payload) {
            Ok(response) => {
                let replies = response
                    .get("replies")
                    .and_then(serde_json::Value::as_array)
                    .map(|list| {
                        list.iter()
                            .filter_map(|reply| {
                                let id = reply.get("id").and_then(serde_json::Value::as_u64)?;
                                Some(read_many_reply(id as u32, reply))
                            })
                            .collect()
                    })
                    .unwrap_or_default();
                return Ok(replies);
            }
            // A server left running by an older build does not know the
            // operation. Fall back to one request per pane for this run.
            Err(error) if error.starts_with("unknown PTY server operation") => {
                BATCH_UNSUPPORTED.store(true, Ordering::Relaxed);
            }
            Err(error) => return Err(error),
        }
    }
    Ok(reads
        .iter()
        .map(|read| match crate::pty_server::request("read", read_json(read)) {
            Ok(response) => read_many_reply(read.id, &response),
            Err(error) => read_many_reply(read.id, &serde_json::json!({ "error": error })),
        })
        .collect())
}

#[tauri::command(async)]
pub fn pty_read(
    _state: tauri::State<'_, Arc<TerminalManager>>,
    id: u32,
    offset: Option<u64>,
    max_bytes: Option<u64>,
) -> Result<PtyReadReply, String> {
    let response = crate::pty_server::request(
        "read",
        serde_json::json!({ "id": id, "offset": offset.unwrap_or(0), "maxBytes": max_bytes }),
    )?;
    let chunks = serde_json::from_value(response.get("data").cloned().unwrap_or_default())
        .map_err(|e| e.to_string())?;
    Ok(PtyReadReply {
        chunks,
        next: response.get("next").and_then(serde_json::Value::as_u64).unwrap_or(0),
        exited: response.get("exited").and_then(serde_json::Value::as_bool).unwrap_or(false),
        truncated: response.get("truncated").and_then(serde_json::Value::as_bool).unwrap_or(false),
    })
}

pub(crate) fn read_local_limited(
    manager: &TerminalManager,
    id: u32,
    offset: u64,
    max_bytes: Option<usize>,
) -> Result<ReadResult, String> {
    let sessions = manager.sessions.lock().unwrap();
    let session = sessions.get(&id).ok_or("Session not found")?;

    let history = session.output_buf.lock().unwrap();
    let (chunks, next, truncated) = match max_bytes {
        Some(limit) => history.read_after_limited(offset, limit),
        None => history.read_after(offset),
    };
    let exited = *session.exited.lock().unwrap();

    Ok(ReadResult { chunks, next, exited, truncated })
}

#[tauri::command]
pub fn pty_write(
    _state: tauri::State<'_, Arc<TerminalManager>>,
    id: u32,
    data: String,
) -> Result<(), String> {
    crate::pty_server::request("write", serde_json::json!({ "id": id, "data": data }))?;
    Ok(())
}

pub(crate) fn write_local(manager: &TerminalManager, id: u32, data: String) -> Result<(), String> {
    let mut sessions = manager.sessions.lock().unwrap();
    let session = sessions.get_mut(&id).ok_or("Session not found")?;
    session
        .writer
        .write_all(data.as_bytes())
        .map_err(|e| e.to_string())?;
    session.writer.flush().map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn pty_resize(
    _state: tauri::State<'_, Arc<TerminalManager>>,
    id: u32,
    cols: u16,
    rows: u16,
) -> Result<(), String> {
    crate::pty_server::request("resize", serde_json::json!({ "id": id, "cols": cols, "rows": rows }))?;
    Ok(())
}

pub(crate) fn resize_local(manager: &TerminalManager, id: u32, cols: u16, rows: u16) -> Result<(), String> {
    let sessions = manager.sessions.lock().unwrap();
    let session = sessions.get(&id).ok_or("Session not found")?;
    session
        .master
        .resize(PtySize {
            rows,
            cols,
            pixel_width: 0,
            pixel_height: 0,
        })
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn pty_close(
    _state: tauri::State<'_, Arc<TerminalManager>>,
    id: u32,
) -> Result<(), String> {
    crate::pty_server::request("close", serde_json::json!({ "id": id }))?;
    Ok(())
}

pub(crate) fn close_local(manager: &TerminalManager, id: u32) -> Result<(), String> {
    let mut sessions = manager.sessions.lock().unwrap();
    sessions.remove(&id);
    manager.session_keys.lock().unwrap().retain(|_, value| *value != id);
    manager.session_labels.lock().unwrap().remove(&id);
    manager.mobile_session_ids.lock().unwrap().remove(&id);
    manager.mobile_agents.lock().unwrap().remove(&id);
    Ok(())
}

#[tauri::command]
pub fn terminal_background_handoff(session_keys: Vec<String>) -> Result<Vec<String>, String> {
    let response = crate::pty_server::request("handoff", serde_json::json!({ "sessionKeys": session_keys }))?;
    serde_json::from_value(response.get("kept").cloned().unwrap_or_default()).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn terminal_shutdown() -> Result<(), String> {
    crate::pty_server::request("shutdown", serde_json::json!({}))?;
    Ok(())
}

/// Which program owns the pane right now, read off the process tree under its
/// shell instead of the screen: "claude", "codex", "ssh" (whatever runs, runs
/// on another machine) or None.
///
/// The screen-based guess (the frontend's `ctxSource`) only learns that an AI
/// CLI has exited when the shell prompt comes back with an OSC 133 mark. CMD and
/// ssh sessions never send one, so after Claude quits there, Codex started in
/// the same pane would still count as Claude. The process tree can't go stale
/// like that. Only the Windows wheel workaround asks (#40), so elsewhere the
/// table is empty and the answer is always None.
///
/// Off the main thread: the answer needs a snapshot of every process on the
/// machine, and nothing else may wait behind that.
#[tauri::command(async)]
pub fn pty_ai_process(
    _state: tauri::State<'_, Arc<TerminalManager>>,
    id: u32,
) -> Result<Option<String>, String> {
    let response = crate::pty_server::request("aiProcess", serde_json::json!({ "id": id }))?;
    Ok(response.get("process").and_then(serde_json::Value::as_str).map(str::to_owned))
}

pub(crate) fn ai_process_local(manager: &TerminalManager, id: u32) -> Result<Option<String>, String> {
    let shell_pid = {
        let sessions = manager.sessions.lock().unwrap();
        let session = sessions.get(&id).ok_or("Session not found")?;
        session.shell_pid
    };
    Ok(shell_pid.and_then(|pid| outermost_ai(pid, &process_table()).map(str::to_string)))
}

/// What a process image name says about the program, if it is one we track.
/// Codex's npm launcher runs a platform binary named `codex-<target-triple>`.
fn classify_process(exe: &str) -> Option<&'static str> {
    let file = exe
        .rsplit(['\\', '/'])
        .next()
        .unwrap_or(exe)
        .to_ascii_lowercase();
    let stem = file.strip_suffix(".exe").unwrap_or(&file);
    if stem == "claude" || stem.starts_with("claude-") {
        Some("claude")
    } else if stem == "codex" || stem.starts_with("codex-") {
        Some("codex")
    } else if matches!(stem, "ssh" | "plink" | "mosh" | "mosh-client") {
        Some("ssh")
    } else {
        None
    }
}

/// Breadth-first from the shell: the tracked program closest to the shell is
/// the one the user launched. Whatever it starts itself — `codex exec` from a
/// Claude tool call, an `ssh` from a Codex shell command — sits deeper and must
/// not mask it. `procs` is (pid, parent pid, image name).
fn outermost_ai(shell_pid: u32, procs: &[(u32, u32, String)]) -> Option<&'static str> {
    if let Some((_, _, exe)) = procs.iter().find(|(pid, _, _)| *pid == shell_pid) {
        if let Some(found) = classify_process(exe) {
            return Some(found);
        }
    }
    let mut seen = std::collections::HashSet::from([shell_pid]);
    let mut level = vec![shell_pid];
    // A pid can be reused for a process whose recorded parent is long gone, so
    // the walk is bounded and never revisits a pid.
    for _ in 0..8 {
        let mut next = Vec::new();
        let mut found = None;
        for (pid, ppid, exe) in procs {
            if level.contains(ppid) && seen.insert(*pid) {
                if found.is_none() {
                    found = classify_process(exe);
                }
                next.push(*pid);
            }
        }
        if found.is_some() || next.is_empty() {
            return found;
        }
        level = next;
    }
    None
}

#[cfg(windows)]
fn process_table() -> Vec<(u32, u32, String)> {
    use windows_sys::Win32::Foundation::{CloseHandle, INVALID_HANDLE_VALUE};
    use windows_sys::Win32::System::Diagnostics::ToolHelp::{
        CreateToolhelp32Snapshot, Process32FirstW, Process32NextW, PROCESSENTRY32W,
        TH32CS_SNAPPROCESS,
    };

    let mut table = Vec::new();
    // SAFETY: the snapshot handle is checked before use and closed once; the
    // entry is a plain C struct whose dwSize is set before the first call.
    unsafe {
        let snapshot = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
        if snapshot == INVALID_HANDLE_VALUE {
            return table;
        }
        let mut entry: PROCESSENTRY32W = std::mem::zeroed();
        entry.dwSize = std::mem::size_of::<PROCESSENTRY32W>() as u32;
        let mut more = Process32FirstW(snapshot, &mut entry);
        while more != 0 {
            let name = &entry.szExeFile;
            let len = name.iter().position(|&c| c == 0).unwrap_or(name.len());
            table.push((
                entry.th32ProcessID,
                entry.th32ParentProcessID,
                String::from_utf16_lossy(&name[..len]),
            ));
            more = Process32NextW(snapshot, &mut entry);
        }
        CloseHandle(snapshot);
    }
    table
}

#[cfg(not(windows))]
fn process_table() -> Vec<(u32, u32, String)> {
    Vec::new()
}

#[cfg(test)]
mod ai_process_tests {
    use super::{classify_process, outermost_ai};

    fn table(rows: &[(u32, u32, &str)]) -> Vec<(u32, u32, String)> {
        rows.iter()
            .map(|&(p, pp, n)| (p, pp, n.to_string()))
            .collect()
    }

    #[test]
    fn image_names_map_to_the_programs_we_track() {
        assert_eq!(classify_process("claude.exe"), Some("claude"));
        assert_eq!(classify_process("CLAUDE.EXE"), Some("claude"));
        assert_eq!(
            classify_process(r"C:\Users\me\.local\bin\claude.exe"),
            Some("claude")
        );
        assert_eq!(classify_process("codex.exe"), Some("codex"));
        assert_eq!(
            classify_process("codex-x86_64-pc-windows-msvc.exe"),
            Some("codex")
        );
        assert_eq!(classify_process("ssh.exe"), Some("ssh"));
        assert_eq!(classify_process("plink.exe"), Some("ssh"));
        for other in [
            "cmd.exe",
            "pwsh.exe",
            "node.exe",
            "conhost.exe",
            "claudette.exe",
            "codexer.exe",
        ] {
            assert_eq!(classify_process(other), None, "{other}");
        }
    }

    #[test]
    fn codex_after_claude_in_the_same_cmd_pane_is_codex() {
        // Claude has exited; Codex runs through its npm launcher (node → binary).
        let procs = table(&[
            (10, 1, "cmd.exe"),
            (20, 10, "node.exe"),
            (21, 20, "codex-x86_64-pc-windows-msvc.exe"),
        ]);
        assert_eq!(outermost_ai(10, &procs), Some("codex"));
    }

    #[test]
    fn claude_is_found_under_the_shell() {
        let procs = table(&[
            (10, 1, "pwsh.exe"),
            (11, 10, "claude.exe"),
            (99, 1, "codex.exe"),
        ]);
        assert_eq!(
            outermost_ai(10, &procs),
            Some("claude"),
            "another pane's Codex must not count"
        );
    }

    #[test]
    fn what_claude_starts_does_not_mask_claude() {
        let procs = table(&[
            (10, 1, "cmd.exe"),
            (11, 10, "claude.exe"),
            (12, 11, "bash.exe"),
            (13, 12, "codex.exe"),
        ]);
        assert_eq!(outermost_ai(10, &procs), Some("claude"));
    }

    #[test]
    fn ssh_means_the_program_runs_elsewhere() {
        let procs = table(&[(10, 1, "cmd.exe"), (11, 10, "ssh.exe")]);
        assert_eq!(outermost_ai(10, &procs), Some("ssh"));
        // An ssh pane spawns ssh itself as the shell.
        assert_eq!(outermost_ai(30, &table(&[(30, 1, "ssh.exe")])), Some("ssh"));
    }

    #[test]
    fn a_plain_shell_or_a_missing_shell_answers_none() {
        let procs = table(&[(10, 1, "cmd.exe"), (11, 10, "git.exe")]);
        assert_eq!(outermost_ai(10, &procs), None);
        assert_eq!(outermost_ai(77, &procs), None);
    }

    #[test]
    fn a_parent_loop_from_pid_reuse_terminates() {
        let procs = table(&[(10, 11, "cmd.exe"), (11, 10, "node.exe")]);
        assert_eq!(outermost_ai(10, &procs), None);
    }
}

#[cfg(test)]
mod utf8_stream_tests {
    use super::decode_utf8_stream;

    // A Hangul syllable split across two PTY reads must not become U+FFFD.
    #[test]
    fn hangul_split_across_reads() {
        let bytes = "한글".as_bytes(); // 3 bytes each
        let mut pending = Vec::new();
        let first = decode_utf8_stream(&mut pending, &bytes[..4]);
        let second = decode_utf8_stream(&mut pending, &bytes[4..]);
        assert_eq!(first, "한");
        assert_eq!(second, "글");
        assert!(pending.is_empty());
    }

    #[test]
    fn byte_at_a_time_reassembles() {
        let bytes = "가나다 abc 🙂".as_bytes();
        let mut pending = Vec::new();
        let mut out = String::new();
        for b in bytes {
            out.push_str(&decode_utf8_stream(&mut pending, &[*b]));
        }
        assert_eq!(out, "가나다 abc 🙂");
        assert!(pending.is_empty());
    }

    // Genuinely invalid bytes must still be replaced, not carried forever.
    #[test]
    fn invalid_bytes_still_replaced() {
        let mut pending = Vec::new();
        let s = decode_utf8_stream(&mut pending, &[b'a', 0xFF, b'b']);
        assert_eq!(s, "a\u{FFFD}b");
        assert!(pending.is_empty());
    }
}

/// Issue #4: a stale account pin inherited from the Mymux process pinned every
/// new pane to a deleted account, and every request 404'd with no fallback.
#[cfg(test)]
mod account_pin_tests {
    use super::*;

    const SCOPED: &str = "http://localhost:3456/tc-acct/deleted-account";

    #[test]
    fn account_scoped_local_urls_normalize_to_the_proxy_root() {
        for (url, root) in [
            (SCOPED, "http://localhost:3456"),
            ("http://127.0.0.1:3456/tc-acct/someone", "http://127.0.0.1:3456"),
            ("https://127.0.0.1:8443/tc-acct/someone", "https://127.0.0.1:8443"),
            ("http://[::1]:3456/tc-acct/someone", "http://[::1]:3456"),
            // Trailing segments, a query and a fragment all go with the path.
            ("http://localhost:3456/tc-acct/someone/v1/messages?beta=1#x", "http://localhost:3456"),
            // No explicit port — the default one stays implicit.
            ("http://localhost/tc-acct/someone", "http://localhost"),
        ] {
            assert_eq!(account_scoped_proxy_root(url).as_deref(), Some(root), "{url}");
        }
    }

    #[test]
    fn everything_else_is_left_alone() {
        for url in [
            // The proxy's own root — already what we would normalize to.
            "http://localhost:3456",
            "http://localhost:3456/",
            // A real endpoint and a company gateway.
            "https://api.anthropic.com",
            "https://gateway.example.com/v1",
            // Account-scoped, but on someone else's host: not our routing.
            "https://proxy.example.com:3456/tc-acct/someone",
            // Not a URL at all.
            "",
            "not a url",
        ] {
            assert_eq!(account_scoped_proxy_root(url), None, "{url}");
        }
    }

    #[test]
    fn an_inherited_pin_is_dropped_before_the_shell_starts() {
        // CommandBuilder seeds itself from the parent environment, so setting
        // these is exactly the shape an inherited pin arrives in.
        let mut cmd = CommandBuilder::new("test-shell");
        cmd.env(ACCOUNT_PIN_VAR, "deleted-account");
        cmd.env(ANTHROPIC_BASE_URL_VAR, SCOPED);

        sanitize_account_pin(&mut cmd);

        assert_eq!(cmd.get_env(ACCOUNT_PIN_VAR), None);
        assert_eq!(
            cmd.get_env(ANTHROPIC_BASE_URL_VAR).and_then(|v| v.to_str()),
            Some("http://localhost:3456"),
        );
    }

    #[test]
    fn a_normal_base_url_and_unrelated_vars_survive() {
        let mut cmd = CommandBuilder::new("test-shell");
        cmd.env(ANTHROPIC_BASE_URL_VAR, "https://api.anthropic.com");
        cmd.env("ANTHROPIC_API_KEY", "keep-me");

        sanitize_account_pin(&mut cmd);

        assert_eq!(
            cmd.get_env(ANTHROPIC_BASE_URL_VAR).and_then(|v| v.to_str()),
            Some("https://api.anthropic.com"),
        );
        assert_eq!(cmd.get_env("ANTHROPIC_API_KEY").and_then(|v| v.to_str()), Some("keep-me"));
    }

    /// Every shell the UI can ask for, not just the default one — a
    /// shell-specific builder must not be able to carry the pin through.
    #[test]
    fn every_shell_kind_is_sanitized() {
        let shells = [
            None,
            Some("powershell"),
            Some("pwsh"),
            Some("powershell.exe"),
            Some("bash"),
            Some("git-bash"),
            Some("cmd"),
            Some("zsh"),
            Some("some-custom-shell"),
        ];
        for shell in shells {
            let mut cmd = build_command(shell, None);
            cmd.env(ACCOUNT_PIN_VAR, "deleted-account");
            cmd.env(ANTHROPIC_BASE_URL_VAR, SCOPED);

            sanitize_account_pin(&mut cmd);

            let label = shell.unwrap_or("<default>");
            assert_eq!(cmd.get_env(ACCOUNT_PIN_VAR), None, "{label}");
            assert_eq!(
                cmd.get_env(ANTHROPIC_BASE_URL_VAR).and_then(|v| v.to_str()),
                Some("http://localhost:3456"),
                "{label}",
            );
        }
    }

    /// The sanitation is only guaranteed for every pane while the spawn path
    /// goes through `pane_command`. Guard that structurally so a later edit
    /// cannot quietly reintroduce a raw `build_command` spawn.
    #[test]
    fn panes_are_spawned_through_the_sanitizing_builder() {
        let source = include_str!("terminal.rs");
        let spawn_site = source
            .split_once("pub(crate) fn spawn_local(")
            .expect("spawn_local must exist")
            .1;
        let body = spawn_site
            .split_once("spawn_command(")
            .expect("pty_spawn must spawn the command")
            .0;
        assert!(
            body.contains("pane_command("),
            "pty_spawn must build its command with pane_command so the account pin is sanitized",
        );
        assert!(
            !body.contains("build_command("),
            "pty_spawn must not call build_command directly — that skips sanitize_account_pin",
        );
    }
}

/// A Mymux started from the Dock or Finder has no `TERM` to hand down, and one
/// started from another terminal hands down THAT terminal's type. Either way the
/// pane is drawn by xterm.js, so every Unix pane must say so.
#[cfg(all(test, not(windows)))]
mod terminal_type_tests {
    use super::*;

    #[test]
    fn every_unix_pane_declares_the_xterm_it_draws_on() {
        for shell in [None, Some("zsh"), Some("bash"), Some("cmd"), Some("some-custom-shell")] {
            let cmd = pane_command(shell, None);
            assert_eq!(
                cmd.get_env("TERM").and_then(|v| v.to_str()),
                Some("xterm-256color"),
                "{}",
                shell.unwrap_or("<default>"),
            );
        }
    }

    #[test]
    fn an_inherited_terminal_type_is_replaced() {
        for inherited in [None, Some("dumb"), Some("screen")] {
            let mut cmd = CommandBuilder::new("test-shell");
            match inherited {
                Some(term) => cmd.env("TERM", term),
                None => cmd.env_remove("TERM"),
            }

            declare_terminal_type(&mut cmd);

            assert_eq!(
                cmd.get_env("TERM").and_then(|v| v.to_str()),
                Some("xterm-256color"),
                "{inherited:?}",
            );
        }
    }
}

#[cfg(all(test, windows))]
mod tests {
    use super::base64_encode;

    // RFC 4648 test vectors — PowerShell decodes -EncodedCommand with
    // Convert.FromBase64String, so any padding mistake bricks the shell launch.
    #[test]
    fn base64_rfc4648_vectors() {
        assert_eq!(base64_encode(b""), "");
        assert_eq!(base64_encode(b"f"), "Zg==");
        assert_eq!(base64_encode(b"fo"), "Zm8=");
        assert_eq!(base64_encode(b"foo"), "Zm9v");
        assert_eq!(base64_encode(b"foob"), "Zm9vYg==");
        assert_eq!(base64_encode(b"fooba"), "Zm9vYmE=");
        assert_eq!(base64_encode(b"foobar"), "Zm9vYmFy");
    }

    // The exact bytes PowerShell will decode: UTF-16LE of the init script.
    #[test]
    fn ps_init_b64_roundtrip() {
        let b64 = super::mymux_ps_init_b64();
        assert!(!b64.is_empty());
        assert!(b64.len() % 4 == 0);
        assert!(b64.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'+' || b == b'/' || b == b'='));
    }
}
