use crate::commands::{HarnessWorkerConfig, prepare_harness_mcp, team_root};
use serde::Serialize;
use serde_json::{Value, json};
use std::{
    fs,
    path::{Path, PathBuf},
    time::Duration,
};
use tauri::Manager;

// Launch native binaries directly. The Windows OpenCode npm distribution
// includes a native binary next to the shim, which would require cmd.exe.
pub(crate) fn executable(name: &str) -> Option<PathBuf> {
    let path = std::env::var_os("PATH")?;
    for dir in std::env::split_paths(&path).filter(|dir| dir.is_absolute()) {
        let file = dir.join(format!("{name}{}", std::env::consts::EXE_SUFFIX));
        if file.is_file() {
            #[cfg(unix)]
            {
                use std::os::unix::fs::PermissionsExt;
                if fs::metadata(&file).ok()?.permissions().mode() & 0o111 == 0 {
                    continue;
                }
            }
            return Some(file);
        }
        #[cfg(windows)]
        if name == "opencode" {
            let npm = dir.join("node_modules/opencode-ai/bin/opencode.exe");
            if npm.is_file() {
                return Some(npm);
            }
        }
    }
    None
}

#[derive(Serialize)]
pub struct TeamDiscovery {
    lead: Option<&'static str>,
    workers: Vec<HarnessWorkerConfig>,
    warnings: Vec<String>,
}

fn profile(name: &str, provider: &str, model: Option<&str>, role: &str) -> HarnessWorkerConfig {
    HarnessWorkerConfig {
        name: name.into(),
        provider: provider.into(),
        model: model.map(str::to_owned),
        role: role.into(),
    }
}

fn add_catalog_workers(out: &mut TeamDiscovery, catalog: &str) {
    let models: Vec<_> = catalog
        .lines()
        .map(str::trim)
        .filter(|s| {
            s.contains('/')
                && s.len() <= 160
                && s.bytes()
                    .all(|b| b.is_ascii_alphanumeric() || b"/._:-".contains(&b))
        })
        .collect();
    // Only label a hosted model free when OpenCode's own catalog explicitly
    // marks the ID free. Ollama Qwen runs via the user's configured provider.
    let qwen = models
        .iter()
        .copied()
        .filter(|s| {
            let s = s.to_ascii_lowercase();
            s.contains("qwen")
                && (s.starts_with("ollama/") || s.ends_with("-free") || s.ends_with(":free"))
        })
        .min_by_key(|s| (!s.starts_with("ollama/"), !s.contains("coder"), *s));
    let deepseek = models.iter().copied().find(|s| {
        let s = s.to_ascii_lowercase();
        s.contains("deepseek") && (s.ends_with("-free") || s.ends_with(":free"))
    });
    if let Some(id) = qwen {
        out.workers.push(profile(
            "OpenCode Qwen",
            "opencode",
            Some(id),
            "Repository exploration, summarization and bounded code analysis.",
        ));
    } else {
        out.warnings
            .push("OpenCode 목록에 로컬 또는 무료 Qwen 모델이 없습니다.".into());
    }
    if let Some(id) = deepseek {
        out.workers.push(profile(
            "OpenCode DeepSeek Free",
            "opencode",
            Some(id),
            "Independent review, edge cases and verification suggestions.",
        ));
    } else {
        out.warnings
            .push("OpenCode 목록에 무료로 표시된 DeepSeek 모델이 없습니다.".into());
    }
}

// Claude Code workers, one per model alias, so the lead can match the model
// to the task. The aliases follow the latest model of each family, so this
// list does not need a release when a new model ships. Other models can be
// used through a saved `claude --model <id>` command in a named team.
fn claude_workers() -> Vec<HarnessWorkerConfig> {
    vec![
        profile(
            "Claude Opus",
            "claude",
            Some("opus"),
            "Architecture, complex reasoning and independent design review.",
        ),
        profile(
            "Claude Sonnet",
            "claude",
            Some("sonnet"),
            "Implementation, focused fixes and refactoring.",
        ),
        profile(
            "Claude Haiku",
            "claude",
            Some("haiku"),
            "Fast repository exploration, summaries and small mechanical edits.",
        ),
    ]
}

#[tauri::command]
pub async fn discover_team_workers(cwd: Option<String>) -> Result<TeamDiscovery, String> {
    if executable("node").is_none() {
        return Err("협업에 필요한 Node.js를 찾을 수 없습니다.".into());
    }
    let claude = executable("claude").is_some();
    let codex = executable("codex").is_some();
    let lead = claude.then_some("claude");
    let mut out = TeamDiscovery {
        lead,
        workers: Vec::new(),
        warnings: Vec::new(),
    };
    if !claude {
        return Ok(out);
    }
    out.workers.extend(claude_workers());
    if codex {
        out.workers.push(profile(
            "Codex",
            "codex",
            None,
            "Implementation, focused fixes and test execution.",
        ));
    }
    if let Some(binary) = executable("opencode") {
        let mut cmd = tokio::process::Command::new(binary);
        cmd.arg("models")
            .kill_on_drop(true)
            .env("NO_COLOR", "1")
            .stdin(std::process::Stdio::null());
        if let Some(cwd) = cwd {
            cmd.current_dir(cwd);
        }
        #[cfg(windows)]
        cmd.creation_flags(0x08000000);
        match tokio::time::timeout(Duration::from_secs(20), cmd.output()).await {
            Ok(Ok(result)) if result.status.success() => add_catalog_workers(&mut out, &String::from_utf8_lossy(&result.stdout)),
            _ => out.warnings.push("OpenCode 모델 목록을 읽지 못했습니다. 해당 프로젝트에서 opencode models를 확인하세요.".into())
        }
    } else {
        out.warnings
            .push("OpenCode 실행 파일을 찾을 수 없습니다.".into());
    }
    Ok(out)
}

#[tauri::command]
pub fn prepare_team_lead(
    app: tauri::AppHandle,
    team_id: String,
    cwd: String,
    workers: Vec<HarnessWorkerConfig>,
    lead: String,
) -> Result<String, String> {
    if lead != "claude" {
        return Err("Claude Code is required to lead the team".into());
    }
    let binary = executable(&lead).ok_or_else(|| format!("Missing {lead} executable"))?;
    let root = team_root(&app, &team_id)?;
    if !Path::new(&cwd).is_absolute() {
        return Err("Select a local project directory".into());
    }
    fs::create_dir_all(root.parent().ok_or("Missing teams directory")?)
        .map_err(|e| e.to_string())?;
    // A repeated launch must never overwrite the config of a running team.
    fs::create_dir(&root).map_err(|e| format!("Cannot create team session: {e}"))?;
    let config = json!({"lead": lead, "executable": binary, "cwd": cwd, "workers": workers});
    prepare_harness_mcp(app.clone(), team_id, cwd, workers)?;
    fs::write(
        root.join("lead.json"),
        serde_json::to_vec(&config).map_err(|e| e.to_string())?,
    )
    .map_err(|e| e.to_string())?;
    let launcher = root.join("lead.cjs");
    let template = app
        .path()
        .resolve(
            "resources/mymux-team-lead.cjs",
            tauri::path::BaseDirectory::Resource,
        )
        .map_err(|e| e.to_string())?;
    fs::copy(template, &launcher).map_err(|e| format!("Cannot prepare team launcher: {e}"))?;
    Ok(launcher.to_string_lossy().into_owned())
}

#[tauri::command]
pub async fn list_team_tasks(app: tauri::AppHandle, team_id: String) -> Result<Vec<Value>, String> {
    let dir = team_root(&app, &team_id)?.join("tasks");
    tauri::async_runtime::spawn_blocking(move || read_recent_tasks(&dir))
        .await
        .map_err(|e| e.to_string())?
}

fn read_recent_tasks(dir: &Path) -> Result<Vec<Value>, String> {
    let entries = match fs::read_dir(dir) {
        Ok(it) => it,
        Err(err) if err.kind() == std::io::ErrorKind::NotFound => return Ok(Vec::new()),
        Err(err) => return Err(err.to_string()),
    };
    let mut files: Vec<_> = entries
        .flatten()
        .filter_map(|e| {
            let p = e.path();
            if p.extension()?.to_str()? != "json" || !e.file_type().ok()?.is_file() {
                return None;
            }
            let meta = e.metadata().ok()?;
            if meta.len() > 2 * 1024 * 1024 {
                return None;
            }
            Some((meta.modified().ok()?, p))
        })
        .collect();
    files.sort_unstable_by(|a, b| b.0.cmp(&a.0));
    let mut rows = Vec::new();
    for (_, path) in files.into_iter().take(50) {
        let bytes = fs::read(path).map_err(|e| e.to_string())?;
        let row: Value = serde_json::from_slice(&bytes).map_err(|e| e.to_string())?;
        rows.push(row);
    }
    Ok(rows)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn catalog_uses_real_ids_and_never_substitutes_a_paid_deepseek() {
        let mut out = TeamDiscovery {
            lead: None,
            workers: vec![],
            warnings: vec![],
        };
        add_catalog_workers(
            &mut out,
            "other/deepseek-pro\nollama/qwen4:latest\nollama/qwen2.5-coder:opencode\nopencode/deepseek-test-free",
        );
        assert_eq!(
            out.workers[0].model.as_deref(),
            Some("ollama/qwen2.5-coder:opencode")
        );
        assert_eq!(
            out.workers[1].model.as_deref(),
            Some("opencode/deepseek-test-free")
        );
        out.workers.clear();
        add_catalog_workers(&mut out, "vendor/deepseek\nvendor/qwen\n");
        assert!(out.workers.is_empty());
    }

    #[test]
    fn claude_workers_cover_several_models_with_unique_names() {
        let workers = claude_workers();
        let models: Vec<_> = workers.iter().map(|w| w.model.as_deref()).collect();
        assert_eq!(models, [Some("opus"), Some("sonnet"), Some("haiku")]);
        assert!(workers.iter().all(|w| w.provider == "claude"));
        let mut names: Vec<_> = workers.iter().map(|w| w.name.as_str()).collect();
        names.dedup();
        assert_eq!(names.len(), workers.len());
    }
}
