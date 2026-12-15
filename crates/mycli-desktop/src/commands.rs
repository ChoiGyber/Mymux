use mycli_core::{CommandStore, SavedCommand};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::io::{BufRead, BufReader, Write};
use std::path::PathBuf;
use std::process::{Child, ChildStdin, Command, Stdio};
use tauri::Manager;

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HarnessWorkerConfig {
    pub name: String,
    pub model: Option<String>,
    #[serde(default = "default_worker_provider")]
    pub provider: String,
    #[serde(default)]
    pub role: String,
}

fn default_worker_provider() -> String {
    "codex".to_owned()
}

pub fn team_root(app: &tauri::AppHandle, team_id: &str) -> Result<PathBuf, String> {
    if team_id.is_empty()
        || team_id.len() > 100
        || !team_id
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b'-')
    {
        return Err("Invalid team identifier".into());
    }
    Ok(app
        .path()
        .app_local_data_dir()
        .map_err(|e| e.to_string())?
        .join("teams")
        .join(team_id))
}

#[tauri::command]
pub fn prepare_harness_mcp(
    app: tauri::AppHandle,
    team_id: String,
    cwd: String,
    workers: Vec<HarnessWorkerConfig>,
) -> Result<String, String> {
    let root = team_root(&app, &team_id)?;
    let cwd_path = PathBuf::from(&cwd);
    if !cwd_path.is_dir() {
        return Err("Team working directory does not exist".into());
    }
    if workers.is_empty() || workers.len() > 32 {
        return Err("Choose between one and 32 workers".into());
    }
    let mut names = std::collections::HashSet::new();
    for worker in &workers {
        if worker.name.trim().is_empty() || worker.name.len() > 80 {
            return Err("Invalid worker name".to_string());
        }
        if !names.insert(&worker.name)
            || !matches!(worker.provider.as_str(), "claude" | "codex" | "opencode")
            || worker.role.len() > 300
            || (worker.provider == "opencode" && worker.model.is_none())
        {
            return Err("Invalid or duplicate worker profile".into());
        }
        if let Some(model) = &worker.model {
            if model.is_empty()
                || model.len() > 160
                || !model
                    .chars()
                    .all(|c| c.is_ascii_alphanumeric() || "/._:-".contains(c))
            {
                return Err("Invalid model identifier".to_string());
            }
        }
    }
    std::fs::create_dir_all(&root).map_err(|e| e.to_string())?;
    let server = app
        .path()
        .resolve(
            "resources/mymux-team-mcp.mjs",
            tauri::path::BaseDirectory::Resource,
        )
        .map_err(|e| format!("Team MCP server resource is unavailable: {e}"))?;
    let config = serde_json::json!({
        "mcpServers": { "mymux_team": {
            "command": crate::teams::executable("node").ok_or("Node.js is required for collaboration")?,
            "args": [server.to_string_lossy(), "--cwd", cwd_path.to_string_lossy(), "--state-dir", root.to_string_lossy(), "--workers-json", serde_json::to_string(&workers).map_err(|e| e.to_string())?]
        }}
    });
    let config_path = root.join("mcp.json");
    std::fs::write(
        &config_path,
        serde_json::to_vec_pretty(&config).map_err(|e| e.to_string())?,
    )
    .map_err(|e| e.to_string())?;
    Ok(config_path.to_string_lossy().into_owned())
}
#[derive(Serialize)]
pub struct CommandDto {
    pub id: String,
    pub name: String,
    pub command: String,
    pub description: String,
    pub favorite: bool,
    #[serde(rename = "favoriteTarget")]
    pub favorite_target: String,
    pub cwd: String,
    pub alias: String,
}

impl From<SavedCommand> for CommandDto {
    fn from(c: SavedCommand) -> Self {
        Self {
            id: c.id,
            name: c.name,
            command: c.command,
            description: c.description,
            favorite: c.favorite,
            favorite_target: c.favorite_target,
            cwd: c.cwd,
            alias: c.alias,
        }
    }
}

fn store() -> Result<CommandStore, String> {
    CommandStore::new().map_err(|e| e.to_string())
}

/// Built-in shortcut commands, seeded once. The autocomplete matches these by
/// name in any shell (PowerShell / Git Bash / CMD), so typing e.g. `cl` offers
/// `claude --dangerously-skip-permissions`.
const DEFAULT_COMMANDS: &[(&str, &str, &str)] = &[
    (
        "cl",
        "claude --dangerously-skip-permissions",
        "Claude Code (skip permission prompts)",
    ),
    ("cc", "claude --continue", "Claude Code: continue"),
    ("cr", "claude --resume", "Claude Code: resume session"),
    ("cp", "claude update", "Update Claude Code"),
    ("cy", "codex --yolo", "Codex (yolo mode)"),
    ("co", "codex", "Run Codex"),
    ("cor", "codex resume", "Codex: resume session"),
    ("cle", "clear", "Clear the screen"),
    (
        "c&p",
        "git add -A && git commit -m \"update\" && git push",
        "Commit and push",
    ),
];

const DEFAULT_WORKLOG_COMMAND: (&str, &str, &str, &str) = (
    "작업기록 남기고 마무리",
    "작업기록 남기고 마무리해줘",
    "AI session: record completed work and finish the task.",
    "LOG",
);

const DEFAULT_GYBER_BOT_CLAUDE_COMMAND: (&str, &str, &str) = (
    "gyber-bot claude",
    "ssh -o PreferredAuthentications=password -o PubkeyAuthentication=no -t gyber-bot claude",
    "Connect to gyber-bot and run Claude Code (password prompt)",
);

/// True when an ssh config names `host` in one of its `Host` lines, exactly
/// (no pattern matching; a negated `!host` does not count).
fn ssh_config_defines_host(config: &str, host: &str) -> bool {
    let separator = |c: char| c.is_whitespace() || c == '=';
    config.trim_start_matches('\u{feff}').lines().any(|line| {
        let Some((keyword, names)) = line.trim().split_once(separator) else {
            return false;
        };
        keyword.eq_ignore_ascii_case("host")
            && names
                .trim_start_matches(separator)
                .split_whitespace()
                .any(|name| name == host)
    })
}

fn user_ssh_config_defines_host(host: &str) -> bool {
    dirs::home_dir()
        .and_then(|home| std::fs::read_to_string(home.join(".ssh").join("config")).ok())
        .is_some_and(|config| ssh_config_defines_host(&config, host))
}

#[cfg(test)]
mod ssh_config_host_tests {
    use super::ssh_config_defines_host;

    #[test]
    fn finds_a_host_alias_only_when_it_is_declared() {
        let config = "\u{feff}Host server-a\n    HostName 10.0.0.1\n\nHost gyber-bot 49.247.132.224\n    HostName 49.247.132.224\n";
        assert!(ssh_config_defines_host(config, "gyber-bot"), "alias among several names, BOM at start");
        assert!(ssh_config_defines_host("host=gyber-bot", "gyber-bot"), "keyword is case-insensitive, '=' allowed");
        assert!(ssh_config_defines_host("Host = gyber-bot", "gyber-bot"));
        assert!(!ssh_config_defines_host("Host gyber-bot-2\n", "gyber-bot"), "no prefix match");
        assert!(!ssh_config_defines_host("Host !gyber-bot *\n", "gyber-bot"), "a negated pattern is not a declaration");
        assert!(!ssh_config_defines_host("    HostName gyber-bot\n", "gyber-bot"), "HostName is not Host");
        assert!(!ssh_config_defines_host("# Host gyber-bot\n", "gyber-bot"), "comments are ignored");
        assert!(!ssh_config_defines_host("", "gyber-bot"));
    }
}

/// Seed built-in shortcuts once (tracked by a marker file so deletions stick).
fn seed_default_commands(s: &CommandStore) {
    let marker = match dirs::home_dir() {
        Some(h) => h.join(".mycli").join(".defaults_seeded"),
        None => return,
    };
    if !marker.exists() {
        let existing = s.list().unwrap_or_default();
        for (name, command, desc) in DEFAULT_COMMANDS {
            if !existing.iter().any(|c| c.name == *name) {
                let _ = s.add(SavedCommand::new(
                    name.to_string(),
                    command.to_string(),
                    desc.to_string(),
                ));
            }
        }
        let _ = std::fs::write(&marker, b"1");
    }

    // Add this shortcut to existing installs once without restoring it if the
    // user later removes it. The SSH password is requested by ssh at runtime;
    // it is never stored in the saved command.
    //
    // Only where ~/.ssh/config defines the host. Everyone else would get a
    // shortcut that asks for a password on whatever `gyber-bot` resolves to on
    // their network. The marker is written only once the shortcut was offered,
    // so a PC that adds the host to its ssh config later still receives it.
    let gyber_bot_marker = marker.with_file_name(".gyber_bot_claude_command_seeded_v1");
    if !gyber_bot_marker.exists() && user_ssh_config_defines_host("gyber-bot") {
        let existing = s.list().unwrap_or_default();
        if !existing
            .iter()
            .any(|c| c.command == DEFAULT_GYBER_BOT_CLAUDE_COMMAND.1)
        {
            let _ = s.add(SavedCommand::new(
                DEFAULT_GYBER_BOT_CLAUDE_COMMAND.0.to_string(),
                DEFAULT_GYBER_BOT_CLAUDE_COMMAND.1.to_string(),
                DEFAULT_GYBER_BOT_CLAUDE_COMMAND.2.to_string(),
            ));
        }
        let _ = std::fs::write(&gyber_bot_marker, b"1");
    }

    // This was added after the original defaults marker existed. Seed it with
    // its own one-time marker so existing installs receive it without making a
    // command the user deliberately deleted reappear on every launch.
    let worklog_marker = marker.with_file_name(".worklog_command_seeded_v1");
    if worklog_marker.exists() {
        return;
    }
    let existing = s.list().unwrap_or_default();
    if !existing
        .iter()
        .any(|c| c.command == DEFAULT_WORKLOG_COMMAND.1)
    {
        let mut cmd = SavedCommand::new(
            DEFAULT_WORKLOG_COMMAND.0.to_string(),
            DEFAULT_WORKLOG_COMMAND.1.to_string(),
            DEFAULT_WORKLOG_COMMAND.2.to_string(),
        );
        cmd.alias = DEFAULT_WORKLOG_COMMAND.3.to_string();
        cmd.favorite = true;
        cmd.favorite_target = "ai".to_string();
        let _ = s.add(cmd);
    }
    let _ = std::fs::write(&worklog_marker, b"1");
}

#[tauri::command]
pub fn list_commands() -> Result<Vec<CommandDto>, String> {
    let s = store()?;
    seed_default_commands(&s);
    let cmds = s.list().map_err(|e| e.to_string())?;
    Ok(cmds.into_iter().map(CommandDto::from).collect())
}

#[tauri::command]
pub fn add_command(
    name: String,
    command: String,
    description: String,
    cwd: Option<String>,
    alias: Option<String>,
) -> Result<CommandDto, String> {
    let s = store()?;
    let mut cmd = SavedCommand::new(name, command, description);
    cmd.cwd = cwd.unwrap_or_default();
    cmd.alias = alias.unwrap_or_default();
    let dto = CommandDto::from(cmd.clone());
    s.add(cmd).map_err(|e| e.to_string())?;
    Ok(dto)
}

#[tauri::command]
pub fn update_command(
    id: String,
    name: String,
    command: String,
    description: String,
    cwd: Option<String>,
    alias: Option<String>,
) -> Result<(), String> {
    let s = store()?;
    // Preserve shortcut settings; the edit form does not carry either field.
    let existing = s
        .list()
        .map_err(|e| e.to_string())?
        .iter()
        .find(|c| c.id == id)
        .cloned();
    let favorite = existing.as_ref().map(|c| c.favorite).unwrap_or(false);
    let favorite_target = existing
        .as_ref()
        .map(|c| c.favorite_target.clone())
        .unwrap_or_else(|| "shell".to_string());
    let cmd = SavedCommand {
        id,
        name,
        command,
        description,
        favorite,
        favorite_target,
        cwd: cwd.unwrap_or_default(),
        alias: alias.unwrap_or_default(),
    };
    s.update(cmd).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn set_favorite(
    id: String,
    favorite: bool,
    favorite_target: Option<String>,
) -> Result<(), String> {
    if favorite {
        if let Some(target) = favorite_target.as_deref() {
            if !is_valid_favorite_target(target) {
                return Err(format!("Invalid favorite target: {target}"));
            }
        }
    }
    let s = store()?;
    let mut cmds = s.list().map_err(|e| e.to_string())?;
    if let Some(c) = cmds.iter_mut().find(|c| c.id == id) {
        c.favorite = favorite;
        if favorite {
            if let Some(target) = favorite_target {
                c.favorite_target = target;
            }
        }
        s.update(c.clone()).map_err(|e| e.to_string())?;
    }
    Ok(())
}

fn is_valid_favorite_target(target: &str) -> bool {
    matches!(target, "shell" | "ai" | "both")
}

#[cfg(test)]
mod favorite_target_tests {
    use super::is_valid_favorite_target;

    #[test]
    fn accepts_all_supported_favorite_targets() {
        for target in ["shell", "ai", "both"] {
            assert!(is_valid_favorite_target(target), "{target}");
        }
    }

    #[test]
    fn rejects_unknown_favorite_targets() {
        for target in ["", "all", "terminal", "Shell"] {
            assert!(!is_valid_favorite_target(target), "{target}");
        }
    }
}

#[tauri::command]
pub fn delete_command(id: String) -> Result<(), String> {
    let s = store()?;
    s.remove(&id).map_err(|e| e.to_string())
}

/// Read a text/code file for the in-app viewer. Returns Err("BINARY") for
/// non-text files (so the frontend can open them with the OS default app),
/// and Err on files larger than ~2 MB.
///
/// Off the main thread: a slow disk or network path must not hold up typing.
#[tauri::command(async)]
pub fn read_text_file(path: String) -> Result<String, String> {
    use std::io::Read;
    let meta = std::fs::metadata(&path).map_err(|e| e.to_string())?;
    if meta.len() > 2_000_000 {
        return Err("File is too large (over 2 MB)".into());
    }
    let mut buf = Vec::new();
    std::fs::File::open(&path)
        .map_err(|e| e.to_string())?
        .read_to_end(&mut buf)
        .map_err(|e| e.to_string())?;
    let sample = &buf[..buf.len().min(8000)];
    if sample.contains(&0u8) {
        return Err("BINARY".into());
    }
    Ok(String::from_utf8_lossy(&buf).to_string())
}

/// Save text back to a local file (overwrites). Used by the in-app editor.
#[tauri::command]
pub fn write_text_file(path: String, content: String) -> Result<(), String> {
    std::fs::write(&path, content).map_err(|e| e.to_string())
}

/// Turn a memo title into a file name the Save dialog can start from.
///
/// Illegal characters are replaced rather than rejected: a title is free text
/// the user wrote for themselves, and refusing to export it because it happens
/// to contain a colon would be the wrong trade.
fn sanitize_txt_filename(title: &str) -> String {
    let mut name: String = title
        .chars()
        .map(|c| match c {
            '\\' | '/' | ':' | '*' | '?' | '"' | '<' | '>' | '|' => '_',
            c if (c as u32) < 0x20 => '_',
            c => c,
        })
        .collect();
    // Windows rejects names ending in a space or a dot.
    name = name.trim().trim_end_matches('.').trim().to_string();
    // Chars, not bytes: a Korean title would otherwise be cut mid-character.
    if name.chars().count() > 60 {
        name = name
            .chars()
            .take(60)
            .collect::<String>()
            .trim_end()
            .to_string();
    }
    if name.is_empty() {
        name = "메모".to_string();
    }
    if !name.to_ascii_lowercase().ends_with(".txt") {
        name.push_str(".txt");
    }
    name
}

/// Save text through the OS "Save as" dialog. `Ok(None)` means the user
/// cancelled, which is not an error.
///
/// Written as UTF-8 **with a BOM** and CRLF line endings. This is a .txt a
/// Windows user opens in Notepad or drops into Excel; without the BOM those
/// tools can still guess the codepage wrong and render Korean as mojibake.
///
/// Runs as a sync command (like `pick_key_file`) so the blocking dialog
/// dispatches to the main thread from a worker without deadlocking.
#[tauri::command]
pub fn save_text_file_as(
    app: tauri::AppHandle,
    suggested_name: String,
    content: String,
) -> Result<Option<String>, String> {
    use tauri_plugin_dialog::DialogExt;
    let Some(chosen) = app
        .dialog()
        .file()
        .set_file_name(sanitize_txt_filename(&suggested_name))
        .add_filter("텍스트 문서", &["txt"])
        .blocking_save_file()
    else {
        return Ok(None);
    };
    let path = chosen
        .into_path()
        .map_err(|e| format!("Cannot resolve the chosen path: {e}"))?;
    let mut bytes = Vec::with_capacity(content.len() + 3);
    bytes.extend_from_slice(&[0xEF, 0xBB, 0xBF]);
    // Normalize to CRLF without doubling a \r that is already there.
    bytes.extend_from_slice(
        content
            .replace("\r\n", "\n")
            .replace('\n', "\r\n")
            .as_bytes(),
    );
    std::fs::write(&path, bytes).map_err(|e| e.to_string())?;
    Ok(Some(path.to_string_lossy().into_owned()))
}

#[cfg(test)]
mod txt_filename_tests {
    use super::sanitize_txt_filename;

    #[test]
    fn replaces_characters_windows_refuses() {
        assert_eq!(
            sanitize_txt_filename(r#"build: a/b\c*d?e"f<g>h|i"#),
            "build_ a_b_c_d_e_f_g_h_i.txt"
        );
    }

    #[test]
    fn keeps_korean_and_adds_the_extension_once() {
        assert_eq!(sanitize_txt_filename("빌드 로그"), "빌드 로그.txt");
        assert_eq!(sanitize_txt_filename("빌드 로그.txt"), "빌드 로그.txt");
        assert_eq!(sanitize_txt_filename("빌드 로그.TXT"), "빌드 로그.TXT");
    }

    #[test]
    fn falls_back_when_nothing_usable_is_left() {
        assert_eq!(sanitize_txt_filename(""), "메모.txt");
        assert_eq!(sanitize_txt_filename("   "), "메모.txt");
        assert_eq!(sanitize_txt_filename("..."), "메모.txt");
    }

    #[test]
    fn truncates_on_character_boundaries() {
        let long = "가".repeat(200);
        let out = sanitize_txt_filename(&long);
        assert_eq!(out.chars().count(), 64, "60 chars + \".txt\"");
        assert!(out.ends_with(".txt"));
        assert!(out.starts_with("가가가"));
    }

    #[test]
    fn strips_control_characters_from_a_pasted_first_line() {
        assert_eq!(sanitize_txt_filename("log\tline\u{7}"), "log_line_.txt");
    }
}

fn sorted_dirs_desc(dir: &std::path::Path) -> Vec<std::path::PathBuf> {
    let mut v: Vec<_> = std::fs::read_dir(dir)
        .map(|rd| {
            rd.flatten()
                .map(|e| e.path())
                .filter(|p| p.is_dir())
                .collect()
        })
        .unwrap_or_default();
    v.sort();
    v.reverse();
    v
}

fn collect_rollout_candidates(
    sessions: &std::path::Path,
) -> Vec<(std::time::SystemTime, std::path::PathBuf)> {
    let mut candidates = Vec::new();
    for year in sorted_dirs_desc(sessions) {
        for month in sorted_dirs_desc(&year) {
            for day in sorted_dirs_desc(&month) {
                if let Ok(rd) = std::fs::read_dir(&day) {
                    for e in rd.flatten() {
                        let path = e.path();
                        if path.extension().is_some_and(|x| x == "jsonl") {
                            if let Ok(modified) = e.metadata().and_then(|m| m.modified()) {
                                candidates.push((modified, path));
                            }
                        }
                    }
                }
            }
        }
    }
    candidates.sort_by(|a, b| b.0.cmp(&a.0));
    candidates
}

fn normalize_rollout_cwd_for(value: &str, windows: bool) -> Option<String> {
    let mut normalized = if windows {
        value.replace('\\', "/").to_lowercase()
    } else {
        value.to_string()
    };
    while normalized.ends_with('/') {
        let preserve_root = normalized == "/"
            || windows
                && normalized.len() == 3
                && normalized.as_bytes()[1] == b':'
                && normalized.as_bytes()[2] == b'/';
        if preserve_root {
            break;
        }
        normalized.pop();
    }
    (!normalized.is_empty()).then_some(normalized)
}

fn rollout_session_cwd_for(path: &std::path::Path, windows: bool) -> Option<String> {
    let file = std::fs::File::open(path).ok()?;
    for line in BufReader::new(file).lines().map_while(Result::ok) {
        let Ok(event) = serde_json::from_str::<Value>(&line) else {
            continue;
        };
        if event.get("type").and_then(Value::as_str) != Some("session_meta") {
            continue;
        }
        if let Some(cwd) = event.pointer("/payload/cwd").and_then(Value::as_str) {
            return normalize_rollout_cwd_for(cwd, windows);
        }
    }
    None
}

fn select_rollout_candidate_for(
    candidates: &[(std::time::SystemTime, std::path::PathBuf)],
    cwd: Option<&str>,
    windows: bool,
) -> Option<std::path::PathBuf> {
    if let Some(target) = cwd.and_then(|value| normalize_rollout_cwd_for(value, windows)) {
        for (_, path) in candidates {
            if rollout_session_cwd_for(path, windows).as_deref() == Some(target.as_str()) {
                return Some(path.clone());
            }
        }
    }
    candidates.first().map(|(_, path)| path.clone())
}

fn select_rollout_candidate(
    candidates: &[(std::time::SystemTime, std::path::PathBuf)],
    cwd: Option<&str>,
) -> Option<std::path::PathBuf> {
    select_rollout_candidate_for(candidates, cwd, cfg!(windows))
}

/// Tail of the newest matching Codex CLI rollout
/// (~/.codex/sessions/Y/M/D/*.jsonl). When a pane cwd is supplied, search every
/// date directory and prefer the newest rollout whose session metadata has that
/// exact normalized cwd. Fall back to the globally newest rollout only when no
/// exact match exists. Rollouts exceed the general text-reader cap, hence a
/// dedicated tail reader.
#[tauri::command]
pub async fn codex_rollout_tail(max_bytes: Option<u64>, cwd: Option<String>) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || read_codex_rollout_tail(max_bytes, cwd))
        .await
        .map_err(|e| e.to_string())?
}

fn read_codex_rollout_tail(max_bytes: Option<u64>, cwd: Option<String>) -> Result<String, String> {
    use std::io::{Read, Seek, SeekFrom};
    let max_bytes = max_bytes.unwrap_or(65536).min(1_000_000);
    let sessions = dirs::home_dir()
        .ok_or("Home directory not found")?
        .join(".codex")
        .join("sessions");

    let candidates = collect_rollout_candidates(&sessions);
    let path =
        select_rollout_candidate(&candidates, cwd.as_deref()).ok_or("No codex rollout found")?;
    let mut f = std::fs::File::open(&path).map_err(|e| e.to_string())?;
    let len = f.metadata().map_err(|e| e.to_string())?.len();
    let start = len.saturating_sub(max_bytes);
    f.seek(SeekFrom::Start(start)).map_err(|e| e.to_string())?;
    let mut buf = Vec::new();
    f.take(max_bytes).read_to_end(&mut buf).map_err(|e| e.to_string())?;
    Ok(String::from_utf8_lossy(&buf).to_string())
}

#[cfg(test)]
mod codex_rollout_tests {
    use super::{
        collect_rollout_candidates, normalize_rollout_cwd_for, select_rollout_candidate_for,
    };
    use std::path::{Path, PathBuf};
    use std::time::{Duration, SystemTime};

    fn unique_test_dir() -> PathBuf {
        let nonce = SystemTime::now()
            .duration_since(SystemTime::UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        std::env::temp_dir().join(format!("mymux-rollout-test-{}-{nonce}", std::process::id()))
    }

    fn write_rollout(path: &Path, cwd: &str, marker: &str) {
        std::fs::create_dir_all(path.parent().unwrap()).unwrap();
        let meta = serde_json::json!({
            "type": "session_meta",
            "payload": { "cwd": cwd, "marker": marker }
        });
        std::fs::write(path, format!("{meta}\n")).unwrap();
    }

    fn set_modified(path: &Path, modified: SystemTime) {
        let file = std::fs::OpenOptions::new().write(true).open(path).unwrap();
        file.set_times(std::fs::FileTimes::new().set_modified(modified))
            .unwrap();
    }

    #[test]
    fn cwd_normalization_is_target_aware() {
        assert_eq!(
            normalize_rollout_cwd_for(r"D:\Project\Mymux\\", true),
            Some("d:/project/mymux".to_string())
        );
        assert_eq!(
            normalize_rollout_cwd_for("d:/PROJECT/mymux/", true),
            Some("d:/project/mymux".to_string())
        );
        assert_eq!(
            normalize_rollout_cwd_for(r"C:\", true),
            Some("c:/".to_string())
        );
        assert_eq!(normalize_rollout_cwd_for("/", true), Some("/".to_string()));
        assert_eq!(
            normalize_rollout_cwd_for("/Project/Mymux/", false),
            Some("/Project/Mymux".to_string())
        );
        assert_eq!(
            normalize_rollout_cwd_for("/project/mymux/", false),
            Some("/project/mymux".to_string())
        );
        assert_ne!(
            normalize_rollout_cwd_for("/Project/Mymux", false),
            normalize_rollout_cwd_for("/project/mymux", false)
        );
        assert_eq!(
            normalize_rollout_cwd_for(r"/tmp\Name/", false),
            Some(r"/tmp\Name".to_string())
        );
        assert_eq!(normalize_rollout_cwd_for("/", false), Some("/".to_string()));
    }

    #[test]
    fn exact_cwd_does_not_match_parent_prefix() {
        let root = unique_test_dir();
        let prefix = root.join("prefix.jsonl");
        let exact = root.join("exact.jsonl");
        write_rollout(&prefix, r"D:\Project\Mymux-old", "prefix");
        write_rollout(&exact, r"d:/project/mymux/", "exact");
        let candidates = vec![
            (
                SystemTime::UNIX_EPOCH + Duration::from_secs(2),
                prefix.clone(),
            ),
            (
                SystemTime::UNIX_EPOCH + Duration::from_secs(1),
                exact.clone(),
            ),
        ];

        assert_eq!(
            select_rollout_candidate_for(&candidates, Some(r"D:\Project\Mymux"), true),
            Some(exact)
        );
        assert_eq!(
            select_rollout_candidate_for(&candidates, Some(r"D:\Project\Missing"), true),
            Some(prefix)
        );
        std::fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn prior_day_exact_session_beats_newer_unrelated_rollout() {
        let root = unique_test_dir();
        let matching = root
            .join("2026")
            .join("07")
            .join("29")
            .join("matching.jsonl");
        let unrelated = root
            .join("2026")
            .join("07")
            .join("30")
            .join("unrelated.jsonl");
        write_rollout(&matching, r"D:\Project\Mymux", "matching-prior-day");
        write_rollout(&unrelated, r"D:\Project\Other", "unrelated-newer-day");
        set_modified(&matching, SystemTime::UNIX_EPOCH + Duration::from_secs(1));
        set_modified(&unrelated, SystemTime::UNIX_EPOCH + Duration::from_secs(2));

        let candidates = collect_rollout_candidates(&root);
        assert_eq!(candidates.len(), 2, "all date directories must be searched");
        assert_eq!(
            candidates[0].1, unrelated,
            "candidates must be ordered by mtime"
        );

        assert_eq!(
            select_rollout_candidate_for(&candidates, Some(r"D:\Project\Mymux"), true),
            Some(matching)
        );
        std::fs::remove_dir_all(root).unwrap();
    }
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CodexResetCredits {
    pub available_count: u64,
    pub credits: Vec<CodexResetCredit>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CodexResetCredit {
    pub id: Option<String>,
    pub title: Option<String>,
    pub description: Option<String>,
    pub expires_at: Option<i64>,
}

fn app_server_request(
    _child: &mut Child,
    stdin: &mut ChildStdin,
    reader: &mut BufReader<std::process::ChildStdout>,
    id: u64,
    method: &str,
    params: Option<Value>,
) -> Result<Value, String> {
    let request = serde_json::json!({
        "method": method,
        "id": id,
        "params": params.unwrap_or_else(|| serde_json::json!({})),
    });
    writeln!(stdin, "{}", request).map_err(|e| format!("Codex app-server write failed: {e}"))?;
    stdin
        .flush()
        .map_err(|e| format!("Codex app-server flush failed: {e}"))?;
    let mut line = String::new();
    loop {
        line.clear();
        let n = reader
            .read_line(&mut line)
            .map_err(|e| format!("Codex app-server read failed: {e}"))?;
        if n == 0 {
            return Err("Codex app-server closed before replying".to_string());
        }
        let value: Value = match serde_json::from_str(line.trim()) {
            Ok(v) => v,
            Err(_) => continue,
        };
        if value.get("id").and_then(Value::as_u64) != Some(id) {
            continue;
        }
        if let Some(error) = value.get("error") {
            return Err(format!("Codex app-server error: {error}"));
        }
        return Ok(value.get("result").cloned().unwrap_or(Value::Null));
    }
}

fn start_codex_app_server()
-> Result<(Child, ChildStdin, BufReader<std::process::ChildStdout>), String> {
    let mut command = Command::new("codex");
    command
        .args(["app-server", "--stdio"])
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null());

    // CREATE_NO_WINDOW prevents the periodically polled app-server process
    // from flashing a console window and interrupting terminal input.
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        command.creation_flags(0x0800_0000);
    }

    let mut child = command
        .spawn()
        .map_err(|e| format!("Cannot start Codex app-server: {e}"))?;
    let stdin = child
        .stdin
        .take()
        .ok_or("Codex app-server stdin unavailable")?;
    let stdout = child
        .stdout
        .take()
        .ok_or("Codex app-server stdout unavailable")?;
    Ok((child, stdin, BufReader::new(stdout)))
}

fn initialize_codex_app_server(
    child: &mut Child,
    stdin: &mut ChildStdin,
    reader: &mut BufReader<std::process::ChildStdout>,
) -> Result<(), String> {
    app_server_request(
        child,
        stdin,
        reader,
        1,
        "initialize",
        Some(serde_json::json!({
            "clientInfo": { "name": "mymux", "title": "Mymux", "version": env!("CARGO_PKG_VERSION") },
            "capabilities": { "experimentalApi": true }
        })),
    )?;
    writeln!(
        stdin,
        "{}",
        serde_json::json!({"method":"initialized","params":{}})
    )
    .map_err(|e| format!("Codex app-server initialized failed: {e}"))?;
    stdin
        .flush()
        .map_err(|e| format!("Codex app-server flush failed: {e}"))?;
    Ok(())
}

#[tauri::command]
pub async fn codex_reset_credits() -> Result<CodexResetCredits, String> {
    tauri::async_runtime::spawn_blocking(read_codex_reset_credits)
        .await
        .map_err(|e| e.to_string())?
}

fn read_codex_reset_credits() -> Result<CodexResetCredits, String> {
    let (mut child, mut stdin, mut reader) = start_codex_app_server()?;
    let result = (|| {
        initialize_codex_app_server(&mut child, &mut stdin, &mut reader)?;
        let result = app_server_request(
            &mut child,
            &mut stdin,
            &mut reader,
            2,
            "account/rateLimits/read",
            None,
        )?;
        let credits = result.get("rateLimitResetCredits");
        let rows = credits
            .and_then(|v| v.get("credits"))
            .and_then(Value::as_array)
            .map(|items| {
                items
                    .iter()
                    .map(|item| CodexResetCredit {
                        id: item.get("id").and_then(Value::as_str).map(str::to_string),
                        title: item
                            .get("title")
                            .and_then(Value::as_str)
                            .map(str::to_string),
                        description: item
                            .get("description")
                            .and_then(Value::as_str)
                            .map(str::to_string),
                        expires_at: item.get("expiresAt").and_then(Value::as_i64),
                    })
                    .collect()
            })
            .unwrap_or_default();
        Ok(CodexResetCredits {
            available_count: credits
                .and_then(|v| v.get("availableCount"))
                .and_then(Value::as_u64)
                .unwrap_or(0),
            credits: rows,
        })
    })();
    let _ = child.kill();
    let _ = child.wait();
    result
}

#[tauri::command]
pub async fn codex_consume_reset_credit(credit_id: Option<String>) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || consume_codex_reset_credit(credit_id))
        .await
        .map_err(|e| e.to_string())?
}

fn consume_codex_reset_credit(credit_id: Option<String>) -> Result<String, String> {
    let (mut child, mut stdin, mut reader) = start_codex_app_server()?;
    let result = (|| {
        initialize_codex_app_server(&mut child, &mut stdin, &mut reader)?;
        let mut params = serde_json::json!({ "idempotencyKey": uuid::Uuid::new_v4().to_string() });
        if let Some(id) = credit_id.filter(|s| !s.trim().is_empty()) {
            params["creditId"] = Value::String(id);
        }
        let result = app_server_request(
            &mut child,
            &mut stdin,
            &mut reader,
            3,
            "account/rateLimitResetCredit/consume",
            Some(params),
        )?;
        Ok(result
            .get("outcome")
            .and_then(Value::as_str)
            .unwrap_or("unknown")
            .to_string())
    })();
    let _ = child.kill();
    result
}

/// Account-wide Claude usage (5-hour + weekly rate-limit utilization) fetched
/// straight from Anthropic's OAuth usage endpoint, using the token Claude Code
/// already stored in `~/.claude/.credentials.json`. This lets the toolbar's CL
/// readout work WITHOUT oh-my-claudecode's HUD statusline and WITHOUT a Claude
/// session running inside a Mymux pane — a valid stored login is all it needs.
///
/// SAFE MODE — strictly read-only: if the stored token is missing or expired we
/// return an error and the CL segment simply hides. We NEVER refresh the token
/// or rewrite the credentials file, so there is zero chance of racing Claude
/// Code's own token rotation and logging the user out.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ClaudeUsage {
    five_h: Option<u8>,
    five_h_resets_at: Option<String>,
    wk: Option<u8>,
    wk_resets_at: Option<String>,
}

/// Read Claude Code's stored OAuth credentials blob (JSON string).
///
/// Windows/Linux keep it at `<config>/.credentials.json`. macOS keeps it in the
/// login **Keychain** (generic password, service `Claude Code-credentials`) and
/// writes NO file — so on a Mac the file read always misses and the CL usage
/// readout silently hid. Fall back to reading the Keychain via the `security`
/// CLI (read-only: `find-generic-password -w` only reads, never writes), which
/// returns the very same JSON shape the file would have.
fn read_claude_credentials(config_dir: &std::path::Path) -> Result<String, String> {
    if let Ok(raw) = std::fs::read_to_string(config_dir.join(".credentials.json")) {
        return Ok(raw);
    }
    #[cfg(target_os = "macos")]
    {
        let out = std::process::Command::new("/usr/bin/security")
            .args([
                "find-generic-password",
                "-s",
                "Claude Code-credentials",
                "-w",
            ])
            .output()
            .map_err(|e| e.to_string())?;
        if out.status.success() {
            let s = String::from_utf8_lossy(&out.stdout).trim().to_string();
            if !s.is_empty() {
                return Ok(s);
            }
        }
    }
    Err("no credentials".to_string())
}

#[tauri::command]
pub async fn claude_account_usage() -> Result<ClaudeUsage, String> {
    // Honor CLAUDE_CONFIG_DIR (custom profiles) the same way Claude Code / OMC do.
    let config_dir = std::env::var_os("CLAUDE_CONFIG_DIR")
        .map(std::path::PathBuf::from)
        .unwrap_or_else(|| dirs::home_dir().unwrap_or_default().join(".claude"));
    let raw = read_claude_credentials(&config_dir)?;
    let v: serde_json::Value = serde_json::from_str(&raw).map_err(|e| e.to_string())?;
    // The token lives under `claudeAiOauth` (nested), with a flat-root fallback.
    let oauth = v.get("claudeAiOauth").unwrap_or(&v);
    let token = oauth
        .get("accessToken")
        .and_then(|x| x.as_str())
        .ok_or("no accessToken")?;
    // Expiry gate — no refresh in safe mode. `expiresAt` is epoch milliseconds.
    if let Some(exp) = oauth.get("expiresAt").and_then(|x| x.as_i64()) {
        let now_ms = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_millis() as i64)
            .unwrap_or(0);
        if exp <= now_ms {
            return Err("token expired".into());
        }
    }
    // builder().build() surfaces a TLS/backend init failure as an Err instead of
    // panicking the way Client::new() would inside this async command.
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(10))
        .build()
        .map_err(|e| e.to_string())?;
    let resp = client
        .get("https://api.anthropic.com/api/oauth/usage")
        .header("Authorization", format!("Bearer {token}"))
        .header("anthropic-beta", "oauth-2025-04-20")
        .header("Content-Type", "application/json")
        .send()
        .await
        .map_err(|e| e.to_string())?;
    if !resp.status().is_success() {
        return Err(format!("usage api http {}", resp.status().as_u16()));
    }
    let j: serde_json::Value = resp.json().await.map_err(|e| e.to_string())?;
    // `five_hour.utilization` / `seven_day.utilization` are 0-100 percentages.
    let pct = |bucket: &str| {
        j.get(bucket)
            .and_then(|b| b.get("utilization"))
            .and_then(|u| u.as_f64())
            .map(|f| f.clamp(0.0, 100.0).round() as u8)
    };
    let reset = |bucket: &str| {
        j.get(bucket)
            .and_then(|b| b.get("resets_at"))
            .and_then(|r| r.as_str())
            .map(|s| s.to_string())
    };
    Ok(ClaudeUsage {
        five_h: pct("five_hour"),
        five_h_resets_at: reset("five_hour"),
        wk: pct("seven_day"),
        wk_resets_at: reset("seven_day"),
    })
}

/// Open a path with the OS default application (used for binary/exe files).
/// The path is always passed as a single structured argument — never through a
/// shell — so metacharacters in file names can't inject commands.
#[tauri::command]
pub fn open_external(path: String) -> Result<(), String> {
    #[cfg(windows)]
    {
        // CREATE_NO_WINDOW (0x0800_0000) → no flashing console window.
        use std::os::windows::process::CommandExt;
        std::process::Command::new("explorer")
            .arg(&path)
            .creation_flags(0x0800_0000)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    // On Unix, dropping a Child does NOT reap it — `open`/`xdg-open` fork the
    // real handler and exit within milliseconds, so spawn-and-drop would leave a
    // defunct (zombie) PID per call for the app's whole lifetime. Reap on a
    // detached thread: non-blocking for the caller, no zombie left behind.
    #[cfg(target_os = "macos")]
    {
        let mut child = std::process::Command::new("open")
            .arg(&path)
            .spawn()
            .map_err(|e| e.to_string())?;
        std::thread::spawn(move || {
            let _ = child.wait();
        });
    }
    #[cfg(all(unix, not(target_os = "macos")))]
    {
        let mut child = std::process::Command::new("xdg-open")
            .arg(&path)
            .spawn()
            .map_err(|e| e.to_string())?;
        std::thread::spawn(move || {
            let _ = child.wait();
        });
    }
    Ok(())
}

/// Flash the taskbar icon without stealing focus — called when a terminal
/// bell / completion notification arrives while the window is in the
/// background, so a finished long task is noticeable from another app.
#[tauri::command]
pub fn window_attention(window: tauri::WebviewWindow) -> Result<(), String> {
    window
        .request_user_attention(Some(tauri::UserAttentionType::Informational))
        .map_err(|e| e.to_string())
}

/// Show the desktop buddy overlay at the active monitor's bottom-right and hand
/// the finished session's details to its webview. Called when a task completes
/// while the main window is in the background, so the notice is visible even
/// with Mymux minimized or covered by another app. (macOS positions native
/// windows freely too; the OS just tends to be watched top-right — either way
/// the overlay owns its own coordinates.)
#[tauri::command]
pub fn buddy_overlay_show(
    app: tauri::AppHandle,
    session_id: i64,
    title: String,
    character: String,
    dialect: String,
    long_task: bool,
) -> Result<(), String> {
    use tauri::{Emitter, Manager};
    let overlay = app
        .get_webview_window("buddy-overlay")
        .ok_or_else(|| "buddy-overlay window missing".to_string())?;
    // Bottom-right of the current monitor (fall back to the primary monitor).
    let monitor = overlay
        .current_monitor()
        .ok()
        .flatten()
        .or_else(|| overlay.primary_monitor().ok().flatten());
    if let Some(m) = monitor {
        let ms = m.size();
        let mp = m.position();
        if let Ok(os) = overlay.outer_size() {
            // Reserve scales with DPI: a fixed logical margin is more physical
            // pixels at high scale, so multiply by the monitor's scale factor.
            let margin = (24.0 * m.scale_factor()) as i32;
            let reserve = (56.0 * m.scale_factor()) as i32; // clear taskbar / Dock
            let x = mp.x + ms.width as i32 - os.width as i32 - margin;
            let y = mp.y + ms.height as i32 - os.height as i32 - reserve;
            let _ = overlay.set_position(tauri::PhysicalPosition::new(x, y));
        }
    }
    overlay.show().map_err(|e| e.to_string())?;
    let _ = overlay.set_always_on_top(true);
    // Target the overlay explicitly — Tauri v2 emit() broadcasts app-wide.
    app.emit_to(
        "buddy-overlay",
        "buddy:show",
        serde_json::json!({
            "sessionId": session_id,
            "title": title,
            "character": character,
            "dialect": dialect,
            "longTask": long_task,
        }),
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

/// Hide the buddy overlay — its 15s fade-out timer fired, or the app regained
/// focus and no longer needs the desktop notice.
#[tauri::command]
pub fn buddy_overlay_hide(app: tauri::AppHandle) -> Result<(), String> {
    use tauri::Manager;
    if let Some(overlay) = app.get_webview_window("buddy-overlay") {
        overlay.hide().map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// Buddy clicked: bring the main window forward (un-minimize + focus) and tell
/// the frontend which session to jump to.
#[tauri::command]
pub fn buddy_overlay_focus_main(
    app: tauri::AppHandle,
    session_id: Option<i64>,
) -> Result<(), String> {
    use tauri::{Emitter, Manager};
    if let Some(overlay) = app.get_webview_window("buddy-overlay") {
        let _ = overlay.hide();
    }
    if let Some(main) = app.get_webview_window("main") {
        let _ = main.unminimize();
        let _ = main.show();
        let _ = main.set_focus();
        // Bring the app forward regardless; only the session jump needs an id.
        if let Some(sid) = session_id {
            let _ = app.emit_to("main", "buddy:goto", sid);
        }
    }
    Ok(())
}

/// Open a native file picker and return the chosen path (e.g. an SSH key file).
/// Returns None if the user cancels. Runs on a worker thread (sync command) so
/// the blocking dialog dispatches to the main thread without deadlocking.
#[tauri::command]
pub fn pick_key_file(app: tauri::AppHandle) -> Option<String> {
    use tauri_plugin_dialog::DialogExt;
    app.dialog()
        .file()
        .blocking_pick_file()
        .map(|f| f.to_string())
}

/// If the clipboard holds an image, save it as a temp PNG and return its path;
/// otherwise return None. The terminal paste path calls this first so Ctrl+V of
/// a screenshot drops a file path the running tool (Claude Code / Codex) can
/// attach, instead of pasting nothing. Falls back to text paste when None.
#[tauri::command]
pub fn paste_clipboard_image(app: tauri::AppHandle) -> Result<Option<String>, String> {
    use image::ImageEncoder;
    use tauri_plugin_clipboard_manager::ClipboardExt;

    let img = match app.clipboard().read_image() {
        Ok(img) => img,
        Err(_) => return Ok(None), // no image on the clipboard
    };
    let (width, height) = (img.width(), img.height());

    let nanos = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let path = std::env::temp_dir().join(format!("mymux-clip-{nanos}.png"));

    let file = std::fs::File::create(&path).map_err(|e| e.to_string())?;
    image::codecs::png::PngEncoder::new(std::io::BufWriter::new(file))
        .write_image(img.rgba(), width, height, image::ExtendedColorType::Rgba8)
        .map_err(|e| e.to_string())?;

    Ok(Some(path.to_string_lossy().into_owned()))
}

/// Recursively copy a file or directory tree.
fn copy_recursive(src: &std::path::Path, dest: &std::path::Path) -> std::io::Result<()> {
    if src.is_dir() {
        std::fs::create_dir_all(dest)?;
        for entry in std::fs::read_dir(src)? {
            let entry = entry?;
            copy_recursive(&entry.path(), &dest.join(entry.file_name()))?;
        }
    } else {
        if let Some(parent) = dest.parent() {
            std::fs::create_dir_all(parent)?;
        }
        std::fs::copy(src, dest)?;
    }
    Ok(())
}

/// Copy `src` (file or folder) into `dest_dir`, keeping its name. Refuses to
/// overwrite an existing item.
#[tauri::command]
pub fn fs_copy_path(src: String, dest_dir: String) -> Result<(), String> {
    let s = std::path::PathBuf::from(&src);
    let name = s.file_name().ok_or("Invalid path")?;
    let d = std::path::Path::new(&dest_dir).join(name);
    if d == s {
        return Err("Same location.".into());
    }
    if d.exists() {
        return Err("An item with the same name already exists.".into());
    }
    copy_recursive(&s, &d).map_err(|e| e.to_string())
}

/// Move `src` (file or folder) into `dest_dir`. Falls back to copy+delete across
/// volumes. Refuses to overwrite an existing item.
#[tauri::command]
pub fn fs_move_path(src: String, dest_dir: String) -> Result<(), String> {
    let s = std::path::PathBuf::from(&src);
    let name = s.file_name().ok_or("Invalid path")?;
    let d = std::path::Path::new(&dest_dir).join(name);
    if d == s {
        return Err("Same location.".into());
    }
    if d.exists() {
        return Err("An item with the same name already exists.".into());
    }
    if std::fs::rename(&s, &d).is_ok() {
        return Ok(());
    }
    // Cross-volume rename fails → copy then remove the source.
    copy_recursive(&s, &d).map_err(|e| e.to_string())?;
    if s.is_dir() {
        std::fs::remove_dir_all(&s).map_err(|e| e.to_string())?;
    } else {
        std::fs::remove_file(&s).map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// Create a new folder named `name` inside `dir`. Refuses empty names, names
/// containing path separators, and names that already exist.
#[tauri::command]
pub fn fs_create_dir(dir: String, name: String) -> Result<String, String> {
    let trimmed = name.trim();
    if trimmed.is_empty() {
        return Err("Folder name cannot be empty.".into());
    }
    if trimmed.contains('/') || trimmed.contains('\\') {
        return Err("Folder name cannot contain / or \\.".into());
    }
    let target = std::path::Path::new(&dir).join(trimmed);
    if target.exists() {
        return Err("An item with the same name already exists.".into());
    }
    std::fs::create_dir(&target).map_err(|e| e.to_string())?;
    Ok(target.to_string_lossy().to_string())
}
