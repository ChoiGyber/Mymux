# Changelog

## v0.3.19 - 2026-12-28

### Added

- The Sessions footer can check for an update, open a GitHub issue draft with the app version and OS, or open GitHub private vulnerability reporting.

### Changed

- On Windows, Mymux uses its own toolbar as the title bar. Minimize, maximize or restore, and close are next to + SSH.
- The Sessions and Keys toolbar buttons are hidden. The Sessions panel still opens and collapses using its own toggle.

### Fixed

- On macOS, Mymux attempts to recover the focused terminal when it detects a Hangul key delivered without composition. An active composition and focus in other fields are preserved.

## v0.3.18 - 2026-12-20

### Added

- Team workers can be Claude Code on different models. An AI team session now offers Claude Opus, Sonnet and Haiku workers next to Codex and OpenCode, and a named team can use any saved `claude --model <id>` command as a worker.

### Fixed

- Claude Code workers can now edit files in the project. Before, every file write was refused, so a Claude worker could not change anything.
- A collapsed Sessions panel keeps a narrow strip on the right with its expand button, instead of disappearing.
- The Commands panel header no longer overlaps: team actions moved into a new "AI 팀 세션" section with a short guide on how to use it.
- Creating a named team uses a form to pick the lead and workers from saved commands, instead of two text prompts.

### Changed

- The in-app browser is hidden. Links from terminals and the file viewer open in your default browser.

## v0.3.17 - 2026-12-15

### Added

- Start an opt-in collaboration session from Saved Commands. Claude Code coordinates Codex and available OpenCode Qwen and DeepSeek Free workers in the selected local project. The panel shows each assignment, status and result.
- Press Ctrl+Shift+PageUp or Ctrl+Shift+PageDown in a terminal to cycle through sessions across tabs.
- Drag the handle on selected terminal text onto another pane or a Sessions list entry to paste into that session. Selection still copies automatically.

## v0.3.16 - 2026-11-26

### Fixed

- On macOS, switching keyboard input sources now refreshes the focused terminal input field to address Hangul splitting into separate consonants and vowels after typing in English. A switch that arrives during composition preserves the syllable being entered.

## v0.3.15 - 2026-11-23

### Added

- **A diagnostic record for Hangul that splits into jamo on a Mac after Cmd+Tab.** macOS only; typing works as before. When a separate jamo such as "ㅎ" reaches a program, Mymux writes the last few seconds of input events, together with which view held the keyboard when the window regained focus, to `~/.mycli/ime-incidents.log` and says so in a toast. Every ASCII character in the record is masked as `*`, so a password typed nearby stays out of it. Send that file along with the report; the record is removed once the cause is fixed.

## v0.3.14 - 2026-11-22

### Fixed

- **The "Ctrl+Space 눌러서 말하기" checkbox in 🎙 settings sits on the line of its text again.** It had been laid out on a row of its own above the text.

## v0.3.13 - 2026-11-21

### Removed

- **The Deepgram cloud voice engine.** Voice input now runs only on the local faster-whisper engine, and the 🎙 settings open straight on its setup: no engine choice, no API key. If you used Deepgram, set up the local engine with "⚡ 자동 설치하고 바로 연결" in 🎙. The encrypted key you saved stays in `%APPDATA%\mymux\deepgram.key.dpapi`; delete that file if you no longer need it.

### Changed

- **The red dot on 🎙 waits until you have opened the voice settings.** It marks an unfinished voice setup, and no longer shows for someone who has never used voice input.

## v0.3.12 - 2026-11-21

### Added

- **Voice recordings stop by themselves.** A recording started with a pane's mic button now ends once you have spoken and then stay quiet for 3 seconds, and is transcribed straight away; clicking the button again still works. Every recording, push-to-talk included, stops at 2 minutes with a notice, and what was recorded is still transcribed. Push-to-talk (Ctrl+Space) and the popover's hold button still stop only when released.

### Fixed

- **Moving the mouse over the 🎙 popover's record button stopped a pane recording.** Only a press that began on that button ends there now.
- **No sign of a recording after switching tabs.** While the recording pane is out of sight, a "recording" badge shows at the bottom of the window.
- **In very narrow panes the recording waveform pushed the close button out.** Below 130 px the waveform narrows instead.
- **The popover said "release to transcribe" during a pane recording.** It now describes the pane button.
- **A missing voice engine or model was reported only after you had finished speaking.** The local engine and model are now checked when you press the button, before anything is recorded.

## v0.3.11 - 2026-11-20

### Fixed

- **Voice input never reached the pane after a long recording.** Local transcription had a fixed 90-second limit, and a large model on a CPU (large-v3 takes about three times the speech length) ran past it on anything longer than about half a minute; the error then blamed a missing model. The limit now grows with the recording length and the model size (up to 30 minutes), and a timeout says how long the recording was and suggests a shorter one or the small model.

### Changed

- **The pane mic button shows a bar graph.** The input level scrolls left as bars, newest on the right, instead of a raw waveform that jittered every frame.

## v0.3.10 - 2026-11-20

### Added

- **A mic button on every pane.** Click to record, click again to transcribe into that pane (pasted, no Enter). While recording the button shows the live microphone waveform; while transcribing, a dimmed icon with moving dots. Uses the engine, model and language set in the 🎙 popover. One recording at a time: another pane's button stops the running one, and closing the pane or its tab drops the recording.

### Fixed

- **Ctrl+Space push-to-talk also sent the key to the program in the pane.** Every press, and every auto-repeat while held, reached the terminal as NUL (PowerShell opened its completion menu). The shortcut is now consumed before the terminal sees it.

## v0.3.9 - 2026-11-20

### Fixed

- **Hangul drawn on top of the previous character.** While a syllable was being composed, its preview stayed where the composition had started, which is before the previous syllable was echoed. The preview now follows the cursor.
- **The app kept a CPU core busy while idle and froze for 0.8 s every minute.** Terminal output was polled with one IPC call per pane (181 calls a second with four panes); it is now one batched call that slows down when panes are quiet and wakes at once on a keystroke (about 10 calls a second). The Codex credit lookup that blocked the main thread now runs in the background.
- **Clicking a pane sent dozens of focus reports to the program in it**, and splitting a pane overflowed the call stack: focus restoring reacted to the focus events it caused itself.
- **Hangul typed while the UI was stalled could arrive several times over** when the IME delivered text without composition events.
- **Built-in browser view froze after a click.** The view received only every fourth frame, so a page that repainted once or twice never showed the result.
- Keystrokes no longer wait behind output reads: the PTY client waits for a busy pipe instead of failing, and no longer starts a thread and a health check for every read and key press.

### Changed

- The Mobile button is hidden until the mobile gateway is finished.
- A developer's SSH shortcut (`gyber-bot claude`) is added to the command list only on PCs whose `~/.ssh/config` defines that host. The first v0.3.9 build added it everywhere.

## v0.3.8 - 2026-11-09

### Improved

- Open the managed browser view immediately and move blocking browser work off the UI thread.
- Keep PTY output history bounded while allowing independent readers to replay output from their own offsets.
- Make the Sessions panel toggle work with a detached Sessions window, and make new terminal tabs open directly without showing the command picker.

All notable changes to **Mymux** are documented here.
Mymux의 주요 변경 사항을 기록합니다.

For installers, see the [GitHub Releases](https://github.com/ChoiGyber/Mymux/releases).
설치 파일은 [GitHub Releases](https://github.com/ChoiGyber/Mymux/releases)에서 받으세요.

---

## v0.3.7 — 2026-11-04

### Added

- **Named Claude-led harness teams.** Save a team name and its Claude Code/Codex commands, then launch the team by selecting that name. Claude can delegate bounded tasks to configured Codex workers through a team-scoped MCP server, run up to three tasks concurrently, and collect their results. Agent instructions and result handoffs are in English.

### Improved

- **Claude 5-hour reset countdown.** Show a live countdown beside the account-wide 5h usage percentage.
- **Browser toolbar responsiveness.** Defer browser startup until after the click handler returns and prevent duplicate toggle requests.

## v0.3.6 — 2026-11-03

### Fixed / 수정

- **Prevent duplicate Hangul IME input.** Distinguish xterm's deferred keydown fallback from the actual `input` event even when WebView keeps `window.event` stale, so one commit is not sent twice while genuine repeated Hangul remains intact.

- **브라우저 응답성을 개선합니다 / Improve browser responsiveness.** Remove a redundant UI-thread dispatch around native WebView creation and navigation, serialize address lookups, and preserve an address while the user is editing it.

---

### Fixed / 수정

- **브라우저 가져오기에 진행 모달을 표시합니다 / Show a progress modal while importing browser data.** The modal names the selected browser, profile, and data types while the import runs, then switches to results or an error message.

- **브라우저 주소 이동 피드백을 표시하고 현재 주소 재입력을 새로고침으로 처리합니다 / Show browser navigation feedback and reload when the current address is entered again.** The status reports when the navigation request is accepted; page-load completion is not tracked.

---

## v0.3.5 — 2026-11-03

### Added / 추가

- **Sessions 창을 탭처럼 분리하고 다시 붙일 수 있습니다 / Detach and reattach
  the Sessions panel like a tab.** Drag the Sessions heading outside the main
  window to open a separate live view, then drag its heading onto the main tab
  bar to dock it again. Session and agent lists remain available in the detached
  window.

- **브라우저 첫 실행 안내와 나중에 가져오기를 추가했습니다 / Added a first-run
  browser import prompt with a Later option.** The browser icon opens a managed
  browser that local CLI tools can control; browser profile import remains
  available from the Browser panel.

### Fixed / 수정

- **CLI 브라우저 제어 대상에서 빈 탭을 제외합니다 / Exclude blank tabs from CLI
  browser targets.** This aligns target selection with the regression test and
  avoids treating an uninitialized page as an agent-controlled website.

- **백그라운드 세션 유지 권한을 등록합니다 / Register permissions for background
  session handoff.** The close flow can now invoke the PTY server handoff and
  shutdown commands through the app's explicit command manifest.

---

## v0.3.4 — 2026-10-30

### Added / 추가

- **내장 브라우저를 터미널 탭에서 열고 CLI로 제어합니다 / Open and control the
  built-in browser from terminal sessions.** Added browser navigation and tabs,
  plus a local browser-control helper for CLI workflows. The helper targets the
  selected browser page and keeps the browser debugging connection on loopback.

- **새 터미널에서 저장된 명령을 고를 수 있습니다 / Choose a saved command for a
  new terminal.** The Commands panel is shown when a new terminal is created so
  configured AI CLI commands are easy to select.

### Fixed / 수정

- **한글 조합 위치와 Codex 포커스 전환 입력을 보정했습니다 / Improved Korean
  IME composition positioning and Codex focus-switch input handling.** Added
  targeted regression checks for composition geometry and terminal focus
  reporting. These checks do not replace native Windows IME acceptance.

- **음성 입력 관리 상태와 로컬 설정 흐름을 보완했습니다 / Improved voice-input
  setup and managed status reporting.**

---

## v0.3.3 — 2026-10-20

### Fixed / 버그 수정

- **세션 패널의 폭을 조절한 뒤에도 접기가 동작합니다 / The session panel folds
  again after it has been resized.** 패널 폭을 드래그했거나 이전에 저장된 폭이
  있으면, 접어도 폭은 그대로이고 목록만 사라져서 아이콘이 넓은 헤더 가운데에
  남았습니다. 폭을 인라인 스타일로 지정해서 접힘 규칙(34px)보다 먼저 적용되었기
  때문입니다. 이제 폭을 CSS 변수로 보관하므로 접으면 34px 로 줄어들고, 다시
  펼치면 조절해 둔 폭으로 돌아옵니다.

  A panel whose width had been dragged or saved kept that width when folded and
  only hid the list, leaving the icon in the middle of a wide header. The width
  was an inline style, which outranks the folded rule (34px). It is now kept in a
  CSS variable: folding shrinks the panel to 34px, and unfolding restores the
  width you set.

- **Windows 에서 세션을 추가하거나 전환할 때 Codex 입력창에 `[I` 가 쌓이던 문제를
  고쳤습니다 / Fixed `[I` piling up in the Codex prompt on Windows when adding or
  switching sessions.** Windows 의 ConPTY 는 패인을 만들 때마다 포커스 리포팅
  모드(DECSET 1004)를 켭니다. v0.2.2 의 정리는 OSC 133 을 보내는 셸(PowerShell,
  Git Bash)에서만 동작해서, CMD·ssh·WSL 패인은 이 모드가 계속 켜져 있었습니다.
  거기에 대체 화면을 쓰는 Codex 는 실행 중에 정리 시점이 없어서, 포커스가 움직일
  때마다 보내진 `ESC[I` 가 입력창에 `[I` 글자로 남았습니다. 이제 패인이 처음
  출력을 내는 즉시 이 모드를 끕니다. 정리는 한 번만 실행하므로 이후에 프로그램이
  요청하는 경우에는 영향이 없습니다. 콘솔 포커스 이벤트를 기다리는 앱은 CMD·ssh·WSL
  패인에서도 그 이벤트를 받지 못하게 됩니다(PowerShell 패인은 v0.2.2 부터
  동일합니다).

  ConPTY switches focus reporting (DECSET 1004) on for every new pane. The v0.2.2
  cleanup only ran for shells that emit OSC 133 (PowerShell, Git Bash), so CMD,
  ssh and WSL panes kept it on. Codex stays on the alternate screen and never
  reaches a cleanup point, so each focus change typed a stray `[I` into its
  prompt. The mode is now cleared as soon as a pane produces its first output.
  The cleanup runs once, so it never overrides a later request from a program.
  Apps that wait for console focus events no longer receive them in CMD, ssh and
  WSL panes either (PowerShell panes have behaved this way since v0.2.2).

---

## v0.3.2 — 2026-10-02

### Fixed / 버그 수정

- **Windows 에서 Claude 를 끈 뒤 같은 패인에서 켠 Codex 의 휠이 정상 동작합니다
  / Codex started after Claude in the same pane keeps its mouse wheel on
  Windows (#40).** v0.3.1 의 Claude Code 휠 우회(휠 → PgUp/PgDn)는 화면으로
  패인 주인을 짐작했는데, CMD·SSH 에서는 Claude 가 끝난 걸 알 수 없어 그다음에
  켠 Codex 까지 Claude 로 보고 휠을 바꿨습니다. 이제 패인 셸 아래에서 실제로
  실행 중인 프로세스를 보고 판단합니다. 덤으로 SSH 로 원격 서버의 Claude 를 쓸
  때(원격에선 휠이 정상)는 더 이상 휠을 바꾸지 않고, 셸 별칭으로 띄운 Claude 도
  인식합니다. macOS·Linux 는 바뀌지 않습니다.

  v0.3.1's Claude Code wheel workaround (wheel → PgUp/PgDn) guessed the pane's
  owner from the screen, and in CMD or SSH sessions it could not tell that
  Claude had exited — so Codex started next in the same pane lost its wheel
  too. The owner is now read from the processes actually running under the
  pane's shell. As a bonus, Claude on a remote server over SSH (where the wheel
  already works) is left alone, and Claude launched through a shell alias is
  recognised. macOS and Linux are unchanged.

---

## v0.3.1 — 2026-10-01

### Fixed / 버그 수정

- **macOS·Linux 에서 Dock·런처로 띄운 Mymux 의 zsh 입력줄이 흩어지던 문제를
  고쳤습니다 / Fixed scattered zsh input lines when Mymux is launched from the
  Dock or a desktop launcher (macOS/Linux).** Dock·Finder·Linux 런처로 실행한
  앱에는 `TERM` 환경변수가 없어, zsh 가 커서 이동을 못 하고 키를 칠 때마다 줄
  처음부터 다시 그렸습니다. 그래서 입력한 명령이 탭 간격으로 흩어져 보이고
  zsh-autosuggestions 의 회색 힌트가 글자처럼 남았으며, 세션 복원 때 이 잔해가
  명령으로 다시 실행될 수 있었습니다. 이제 모든 패인이 `TERM=xterm-256color`
  로 시작합니다(다른 터미널에서 물려받은 값도 교체). Windows 는 바뀌지 않습니다.

  An app started from the Dock, Finder or a Linux launcher has no `TERM`, so zsh
  lost cursor movement and redrew every keystroke from column 0 — typed commands
  looked scattered with tab-wide gaps, zsh-autosuggestions' grey hint was left
  behind as text, and a restored session could re-run that debris. Every pane
  now starts with `TERM=xterm-256color` (an inherited value is replaced too).
  Windows is unchanged.

- **Windows 에서 Claude Code fullscreen 패인의 마우스 휠이 동작합니다 / The mouse
  wheel now scrolls Claude Code's fullscreen view on Windows (#40).** Claude Code
  의 fullscreen 렌더러(`tui: fullscreen`, 최근 설치의 기본값)는 Windows 에서
  휠에 반응하지 않습니다 — Windows Terminal 을 포함한 모든 터미널에서 같은
  Claude Code 쪽 문제입니다. Mymux 가 Claude Code 패인에서만 휠을 PgUp/PgDn 으로
  바꿔 보내, 반 화면씩 스크롤됩니다. Codex·macOS·Linux 는 바뀌지 않습니다.

  Claude Code's fullscreen renderer (`tui: fullscreen`, the default for recent
  installs) ignores the wheel on native Windows in every terminal, Windows
  Terminal included — an upstream Claude Code issue. In a Claude Code pane Mymux
  now turns the wheel into PgUp/PgDn, which scrolls the view half a screen at a
  time. Codex, macOS and Linux are unchanged.

---

## v0.3.0 — 2026-09-16

### Added / 새로 추가

- **AI 세션이 띄운 agent 작업이 세션 하위에 표시됩니다 / A session's AI agents now
  appear beneath it.** 패인에서 Claude Code 가 서브에이전트(코드 리뷰·검토·탐색
  등)를 띄우면, 그 목록이 세션 행 아래에 종류·설명·진행 상태와 함께 나타납니다.
  기본은 실행 중인 것과 최신 몇 개만 보여 주고, `+N개 더 보기`로 전체를 펴거나
  세션 옆 개수 배지로 통째로 접을 수 있습니다. 항목을 누르면 프롬프트 전문과
  소요 시간·토큰이 담긴 상세 창이 열립니다. 화면을 긁지 않고 Claude Code 의
  세션 기록(transcript)에서 직접 읽어 정확합니다.

  When Claude Code in a pane spawns subagents, they show up as child rows under
  that session — agent type, description and status. The list previews the
  running ones plus the newest few, with `+N more` to expand and a count badge
  to fold the whole group; clicking a row opens its full prompt, duration and
  token totals. Read straight from Claude Code's session transcript, not scraped
  from the screen.

- **크롬·엣지의 북마크·방문 기록·저장된 비밀번호를 가져올 수 있습니다 / Import
  Chrome/Edge bookmarks, history and saved passwords.** 브라우저 패널의 새
  “크롬·엣지에서 가져오기”에서 프로필을 골라 읽어옵니다. 북마크·기록은 클릭하면
  Mymux 내장 브라우저에서 열리고, 비밀번호는 가린 채 표시하며 눈 버튼으로만
  잠깐 드러냅니다. 원본 프로필은 읽기만 하고 바꾸지 않으며, 명시적 동의를 받은
  뒤에만 실행합니다. 최신 크롬·엣지의 App-Bound Encryption 으로 잠긴 비밀번호는
  브라우저 밖에서 읽을 수 없어 “읽을 수 없음”으로 정직하게 표시합니다.

  A new "Import from Chrome/Edge" control in the browser panel reads a chosen
  profile. Bookmarks and history open in the in-app browser on click; passwords
  stay masked behind a reveal toggle. The source profile is read-only and
  nothing runs without explicit consent. Passwords locked by the newest
  Chrome/Edge App-Bound Encryption cannot be read outside the browser and are
  shown as such rather than guessed.

### Fixed / 버그 수정

- **터미널 안의 링크를 그냥 클릭하면 내장 브라우저에서 열립니다 / A plain click on a
  terminal link opens it in the in-app browser.** 이전에는 Ctrl+클릭만 열렸습니다.
  이제 링크 클릭이 곧바로 Mymux 브라우저로 들어갑니다. 다만 vim·htop 처럼 마우스를
  쓰는 프로그램이 켜져 있을 때는 클릭이 그 프로그램의 것이므로, 그 경우에만
  Ctrl+클릭으로 엽니다.

  Previously only Ctrl+Click opened a link. A plain click now goes straight to
  the Mymux browser — except while a mouse-using program (vim, htop) owns the
  click, where Ctrl+Click still applies.

- **세션 드래그로 탭을 옮기는 기능이 실제로 동작합니다 / Dragging a session between
  tabs actually works now.** v0.2.6 에 이 기능 코드가 들어갔지만, 탐색기 파일
  드롭을 위해 켠 설정 하나 때문에 Windows 에서 세션 드래그가 전부 죽어 있었습니다.
  두 기능이 공존하도록 세션 드래그를 포인터 기반으로 다시 구현해, 탭간 이동과 같은
  탭 안 순서 변경이 모두 동작합니다.

  v0.2.6 shipped the code for this, but a setting enabled for the explorer's file
  drop silently killed every session drag on Windows. Session dragging is now
  pointer-based so both features coexist — cross-tab moves and same-tab
  reordering both work.

---

## v0.2.6 — 2026-09-11

### Added / 새로 추가

- **세션을 드래그해서 다른 탭으로 옮길 수 있습니다 / Drag a session into another tab.**
  세션 리스트 행을 상단 탭 헤더에 떨구면 해당 탭으로 이동합니다. 세션창 하단 바를
  드래그한 채 다른 탭 헤더나 세션 행·그룹에 떨궈도 이동합니다.

  Drop a session-list row onto a top tab header to move it there. Dragging the
  session pane's bottom bar onto another tab's header (or its session rows)
  moves it too.

### Fixed / 버그 수정

- **균등화 뒤 아래·옆으로 분리하면 pane이 안 보이던 문제를 고쳤습니다 / A pane no longer
  vanishes after equalizing then splitting.** 너비·높이 균등화가 남긴 `width: 0` /
  `height: 0` 핀이 새 분할 축까지 살아남아, 윗쪽 pane이 왼쪽 끝에 붙은 줄처럼
  납작해졌습니다. 분할·방향전환·탭간 이동 경로에서 핀을 제거합니다.

  Equalizing left `width: 0` / `height: 0` pins behind, and a later split on the
  other axis collapsed the pane into an invisible strip. Those pins are now
  cleared on every split, flip, and cross-tab move.

- **Pane이 옆으로 좁아져도 X 버튼이 유지됩니다 / The close button stays visible in
  narrow panes.** 세션 이름이 버튼들을 밖으로 밀어내 X가 잘리던 것을, 라벨
  말줄임 + 버튼 점진적 숨김(닫기는 항상 표시)으로 바꿨습니다.

  The session label used to push the action buttons out of view. It now
  ellipsizes first, then split/flip buttons hide progressively — close is
  never hidden.

---

## v0.2.5 — 2026-09-06

### Fixed / 버그 수정

- **Claude Code 패인에서 우클릭 붙여넣기가 두 번 되던 문제를 고쳤습니다 / One right-click pastes
  once again in a Claude Code pane.** 드래그로 복사한 뒤 프롬프트 입력창에 마우스 오른쪽 버튼을
  누르면 같은 내용이 두 번 입력됐습니다. 붙여넣는 주체가 둘이었기 때문입니다. Claude Code 가
  우클릭을 받으면 스스로 클립보드를 읽어 넣고, Mymux 의 우클릭 붙여넣기도 함께 돌았습니다.

  이제 프로그램이 클릭만 요청한 경우에 한해 우클릭을 터미널이 가져가고, 붙여넣기는 Mymux 한
  쪽에서만 일어납니다. 선택해 둔 상태로 우클릭하면 복사 대신 붙여넣기가 되던 것도 함께
  사라졌습니다. vim 이나 htop 처럼 드래그까지 요청한 프로그램의 우클릭은 예전 그대로 프로그램에
  전달되고, Ctrl 을 누른 우클릭도 그대로 전달됩니다.

  One right-click was pasting twice because two things pasted: Claude Code reads the OS
  clipboard itself when it receives a right-button report, and Mymux pasted as well. The
  terminal now keeps that report to itself in click-only tracking modes, so Mymux is the
  single paste path. Right-clicking with a selection copies again instead of pasting.
  Motion-tracking programs (vim, htop) and modifier-held right-clicks are unchanged.

---

## v0.2.4 — 2026-09-01

### Fixed / 버그 수정

- **Claude Code 패인에서 답변을 드래그해도 선택이 안 되던 문제를 고쳤습니다 / Dragging over a
  Claude Code answer selects text again.** 같은 앱인데 Codex 패인은 드래그 복사가 잘 되고 Claude
  Code 패인만 드래그 자체가 되지 않았습니다. 특정 PC 에서만 그런 것처럼 보였지만, PC 차이가 아니라
  그 순간 Claude Code 가 마우스 트래킹을 켰는지의 차이였습니다.

  프로그램이 마우스 트래킹을 켜면 터미널은 모든 버튼 동작을 그 프로그램에 넘깁니다. 그래서 드래그가
  선택을 만들지 못했고, 선택이 없으니 자동 복사도 돌지 않았습니다. 게다가 그 드래그는 프로그램에
  시작 지점과 끝 지점이 다른 **엉뚱한 클릭 한 번**으로 전달되고 있었습니다. 이제 프로그램이 클릭만
  요청한 경우(모션은 요청하지 않은 경우)에 한해 드래그를 터미널이 되찾아 선택으로 씁니다. vim 이나
  htop 처럼 드래그 자체를 요청한 프로그램은 예전 그대로 동작하고, 클릭은 어느 경우에도 프로그램에
  그대로 전달되므로 Claude Code 메뉴 선택도 계속 됩니다.

  A program that turns on mouse tracking receives every button action, so a drag produced no
  selection — and with no selection the auto-copy never ran. Worse, that drag reached the program
  as a stray click whose press and release were at different columns. The terminal now reclaims
  the drag, but only when the program asked for clicks alone and never for motion. Programs that
  did ask for motion (vim's mouse visual select, htop) are untouched, and clicks still reach the
  program in every case, so picking a Claude Code menu option keeps working.

  맥에서는 텍스트를 강제로 선택하는 키가 Shift 가 아니라 Option 이고 그 동작이 기본으로 꺼져 있어,
  같은 증상이 있으면서 우회 방법조차 없었습니다. 이번에 함께 켜서 맥에서도 드래그 선택이 되고,
  Option+드래그로 직접 선택하는 것도 가능해졌습니다 — 다만 맥에서는 이제 vim 같은 화면에서도
  Option+드래그가 터미널 선택이 됩니다.

  On macOS the modifier that forces a selection is Option, not Shift, and it was off by default —
  so the Mac had the same symptom with no workaround at all. It is now enabled, which both fixes
  the drag and gives Mac users Option+drag to select directly, at the cost of Option+drag no
  longer reaching a motion-tracking TUI there.

  ([#45](https://github.com/ChoiGyber/Mymux/issues/45))

---

## v0.2.3 — 2026-08-29

### Fixed / 버그 수정

- **터미널의 링크를 눌렀을 때 아무 일도 안 일어나던 문제를 고쳤습니다 / Clicking a link in the
  terminal no longer does nothing.** Ctrl+클릭을 해도 내장 브라우저도, 밖의 브라우저도, 오류 안내도
  뜨지 않았습니다.

  터미널에서 링크가 만들어지는 길은 두 개입니다. 하나는 화면에 찍힌 URL 글자를 찾아내는 길이고,
  다른 하나는 프로그램이 스스로 "여기부터 여기까지가 링크다" 라고 표시하는 길(OSC 8)입니다.
  요즘 CLI 는 뒤쪽을 씁니다. Mymux 는 앞쪽에만 처리기를 달아 둔 탓에, 뒤쪽 링크는 터미널
  라이브러리의 기본 동작으로 흘렀고 그 기본 동작은 이 앱에서 뜨지 않는 확인 창을 여는 것이어서
  클릭이 통째로 사라졌습니다. 이제 두 길이 같은 처리기를 지나갑니다.

  A terminal has two independent paths for links: one finds bare URL text on screen, the other
  is a hyperlink the program marks out itself (OSC 8). Modern CLIs use the latter. Mymux had a
  handler on the first path only, so the second fell through to the terminal library's own
  default — a confirmation dialog this app never shows — and the click vanished entirely.
  Both paths now go through the same handler.

  평범한 클릭은 여전히 실행 중인 프로그램의 몫이고, 링크를 여는 것은 Ctrl+클릭입니다.
  A plain click still belongs to the running program; Ctrl+Click opens the link.

  ([#42](https://github.com/ChoiGyber/Mymux/issues/42))

---

## v0.2.2 — 2026-08-28

### Fixed / 버그 수정

- **codex 입력창에 저절로 찍히던 `[I` 가 사라졌습니다 / No more stray `[I` typed into the
  codex prompt.** Switching away to another window — or moving between sessions — and coming
  back would leave characters in the codex input box that nobody typed. They were the remains
  of a terminal *focus report*: an escape sequence the terminal sends to say "the window got
  focus again". codex never asked for those reports (its binary does not even contain the
  sequence that turns them on), but it was receiving them anyway, and it printed what it could
  not interpret straight into the prompt.

  The reports were switched on by ConPTY, the Windows console layer, at the moment each pane
  is created — so every pane was born with them enabled and nothing ever switched them back
  off. Mymux now turns them off when the shell prompt takes the pane back, and again when a
  full-screen program leaves the alternate screen. Programs that genuinely ask for focus
  reports keep receiving them exactly as before.

  창을 다른 곳으로 옮겼다 돌아오거나 세션 사이를 오가면, 입력한 적 없는 글자가 codex 입력창에
  남아 있었습니다. 터미널이 "창이 다시 포커스를 받았다" 고 알리는 *포커스 리포트* 의 잔해였습니다.
  codex 는 그 리포트를 요청한 적이 없는데(그걸 켜는 시퀀스가 실행 파일에 아예 없습니다) 계속
  받고 있었고, 해석하지 못한 부분을 그대로 입력창에 찍었습니다.

  리포트를 켜는 것은 Windows 콘솔 계층인 ConPTY 였고, 패인이 만들어지는 순간에 켰습니다. 그래서
  모든 패인이 켜진 상태로 태어났고 아무도 다시 끄지 않았습니다. 이제 셸 프롬프트가 패인을 되찾을
  때, 그리고 전체 화면 프로그램이 대체 화면에서 나올 때 정리합니다. 포커스 리포트를 정말로
  요청한 프로그램은 예전과 똑같이 받습니다.

  ([#38](https://github.com/ChoiGyber/Mymux/issues/38))

---

## v0.2.1 — 2026-08-28

### Fixed / 버그 수정

- **The app no longer freezes for good while you type Korean / 한글을 입력하다 앱이 영구히
  멈추는 일이 없어졌습니다.** If the focus moved while an IME composition was in flight —
  Alt-Tab, another window stealing focus, waking the PC from sleep — Mymux could lock up
  permanently. The window stayed on screen and the shells inside the panes kept running,
  so it looked like the app alone had died, and nothing short of killing the process
  brought it back. One report had it wedged for over seven hours overnight.

  The cause was in Tauri's windowing layer, not in Mymux: `tao 0.35.3` held two
  process-wide locks across a `PeekMessage` call, and that call hands focus messages
  straight back to the same window procedure. The window procedure then tried to take a
  lock the very same thread was already holding, and stopped there forever — no CPU use,
  no error, no recovery. Upstream fixed this in a later `tao`, but the Tauri release we
  build on pins the older one, so a patched copy now lives in `vendor/tao` and a guard in
  CI refuses to publish a build that has lost it.

  IME 로 한글을 조합하는 도중 포커스가 바뀌면 — Alt-Tab, 다른 창이 포커스를 가져갈 때,
  절전에서 복귀할 때 — Mymux 가 영구히 멈출 수 있었습니다. 창은 그대로 떠 있고 패인 안의
  셸도 계속 살아 있어서 앱만 죽은 것처럼 보였고, 프로세스를 강제 종료하는 것 말고는 돌아올
  방법이 없었습니다. 실제로 밤사이 7시간 넘게 잠긴 사례가 있었습니다.

  원인은 Mymux 가 아니라 Tauri 의 창 라이브러리였습니다. `tao 0.35.3` 이 프로세스 전역 락
  두 개를 `PeekMessage` 호출을 건너 쥐고 있었는데, 이 호출은 포커스 메시지를 같은 창
  프로시저로 그대로 되돌려 줍니다. 창 프로시저는 자기 스레드가 이미 쥐고 있는 락을 다시
  잠그려 하다 그대로 멈췄습니다 — CPU 도 안 쓰고, 에러도 없고, 회복도 없었습니다.
  업스트림 `tao` 는 이후 버전에서 고쳤지만 우리가 쓰는 Tauri 릴리즈가 옛 버전을 고정하고
  있어, 수정한 사본을 `vendor/tao` 에 두고 그 수정이 사라진 빌드는 게시되지 않도록 CI 에
  검사를 걸었습니다.

---

## v0.2.0 — 2026-08-27

### Fixed / 버그 수정

- **The window remembers its size again / 창 크기를 다시 기억합니다.** Mymux opened at
  the same small default every single time, and that default was tight enough that the
  two side panels left the terminal about 300px. Split that pane and each half came out
  at 18 columns, so the shell wrapped its output into a vertical sliver — and once a line
  was drawn that narrow, enlarging the window did not bring it back. Size, position and
  the maximized state now carry over between runs, and a saved position that no longer
  lands on a connected monitor is pulled back into view.

  Mymux 는 실행할 때마다 같은 작은 기본 크기로 떴고, 그 크기에서는 좌우 사이드바가 폭을
  차지하고 나면 터미널에 300px 남짓만 남았습니다. 그 상태로 패인을 나누면 각 패인이 18칸이
  되어 셸 출력이 세로로 한 글자씩 쌓였고, 한 번 그렇게 그려진 줄은 창을 키워도 돌아오지
  않았습니다. 이제 크기·위치·최대화 상태가 실행 사이에 유지되고, 저장된 위치가 지금 연결된
  모니터 밖이면 보이는 자리로 당겨 옵니다.

- **Closing the window actually quits / 창을 닫으면 앱도 끝납니다.** The main window
  going away did not end the process: a hidden companion window kept it alive, so
  `Mymux.exe` stayed in the background with nothing on screen. That leftover process also
  held its own copy of the window geometry, and a later shutdown could write the stale
  size back over a newer one. An update that is downloading is the one case that still
  holds the app open — killing it mid-install can leave a Linux AppImage with no
  executable at all.

  main 창이 사라져도 프로세스는 끝나지 않았습니다. 숨겨진 보조 창이 앱을 붙들고 있어서
  화면에 아무것도 없는 채로 `Mymux.exe` 가 백그라운드에 남았습니다. 그렇게 남은 프로세스는
  자기 세대의 창 크기를 들고 있어서, 나중에 종료될 때 낡은 값이 최신 크기를 덮어쓸 수도
  있었습니다. 업데이트를 내려받는 중일 때만 예외로 앱을 붙들어 둡니다 — 설치 도중에 죽이면
  리눅스 AppImage 는 실행 파일이 통째로 사라질 수 있기 때문입니다.

### Added / 새 기능

- **The Commands panel folds and moves / Commands 패널을 접고 옮길 수 있습니다.** A
  compact toggle shrinks the panel to its essentials, and the panel can be dragged to a
  spot that suits your layout. A floating panel now reappears where you left it without
  needing a tab click first.

  컴팩트 토글로 패널을 최소 형태로 줄일 수 있고, 원하는 자리로 끌어다 놓을 수 있습니다.
  플로팅 상태로 둔 패널은 탭을 한 번 눌러 주지 않아도 두었던 자리에 그대로 다시 나타납니다.

### Changed / 개선

- **A first-run window no longer opens larger than the screen / 첫 실행 창이 화면을 넘지
  않습니다.** The configured size is in logical pixels, so on a display scaled to 150%
  the default could be taller than the desktop itself — reachable title bar, off-screen
  bottom edge. The window is now measured against the monitor's work area on first run
  and shrunk to fit, taskbar excluded. It is only ever made smaller, and a size you
  chose yourself is left alone.

  설정의 창 크기는 논리 픽셀이라, 배율이 150% 인 화면에서는 기본값이 바탕화면보다 커질 수
  있었습니다. 제목 표시줄은 잡히는데 아래쪽이 화면 밖으로 나가는 상태입니다. 이제 첫 실행에
  한해 모니터의 작업 영역(작업표시줄 제외)과 견주어 넘치면 맞춰 줄입니다. 늘리는 일은 없고,
  직접 정한 크기는 건드리지 않습니다.

- **Internal upkeep / 내부 정리.** The Electron runtime and its packaging tooling moved to
  current stable releases, and an IPC permission the frontend never used was removed from
  the app's capability set.

  Electron 런타임과 패키징 도구를 현재 안정 버전으로 올렸고, 프런트엔드가 쓰지 않는 IPC 권한
  하나를 앱 권한 목록에서 뺐습니다.

---

## v0.1.59 — 2026-08-25

### Changed / 개선

- **Command suggestions now have two switches / 명령 제안 스위치가 두 개로.** The
  Commands panel used to offer one checkbox, and it only silenced the typing
  history — your saved commands kept filling the popup with no way to stop them.
  There is a second checkbox now: turn off **Saved command suggestions** and the
  saved list (built-in shortcuts included) stays out of the autocomplete popup,
  and with both off the popup never appears at all. The panel itself is
  untouched — the list still runs on click, and an alias plus Enter still runs
  its full command. Both switches are remembered across restarts. The two labels
  and their tooltips are English only now.

  Commands 패널에는 체크박스가 하나뿐이었고 그 하나는 입력 히스토리만 껐습니다.
  처음부터 들어 있던 `cl`·`cy` 같은 저장된 명령은 끌 방법이 없어 타이핑할 때마다
  팝업이 계속 떴습니다. 이제 체크박스가 하나 더 있습니다 — **Saved command
  suggestions** 를 끄면 저장된 명령이 자동완성 팝업에서 빠지고, 둘 다 끄면 팝업이
  아예 뜨지 않습니다. 패널 자체는 그대로입니다. 목록은 여전히 클릭으로 실행되고,
  약어 + Enter 도 전체 명령을 그대로 실행합니다. 두 스위치 모두 재시작해도
  유지됩니다. 두 라벨과 툴팁은 영어로만 표시됩니다.

---

## v0.1.58 — 2026-08-22

### Added / 새 기능

- **Session memos hold more than one note / 세션 메모를 여러 개로.** The 🗒 popover
  now has a title list on the left and the selected note's body on the right,
  with a search box above a "new memo" button and a divider you can drag to
  whatever width your titles need. Titles come from the first line on their own,
  or double-click to name one. Each memo saves to a `.txt` through the normal
  Windows Save dialog. Existing notes are carried over as your first memo.

  🗒 팝오버가 왼쪽 제목 목록 · 오른쪽 본문으로 나뉩니다. 검색창과 ＋ 새 메모 버튼이
  위에 있고, 가운데 구분선을 끌어 제목이 보이는 만큼 목록 폭을 넓힐 수 있습니다.
  제목은 본문 첫 줄에서 자동으로 붙고 더블클릭하면 직접 이름을 줍니다. 메모마다
  Windows 기본 저장 대화상자로 `.txt` 저장이 됩니다. 쓰던 메모는 첫 번째 메모로
  그대로 옮겨집니다.

- **Local voice input says what to install / 음성입력 설치 안내.** Choosing local
  faster-whisper now shows the exact steps and links for either route — a single
  standalone executable with no Python, or `pip install faster-whisper` with the
  wrapper script bundled in the app. An "설치 확인" button runs your setup and
  reports what is missing. Recording is converted to WAV in the app, so no
  separate ffmpeg is needed.

  로컬 faster-whisper 를 고르면 무엇을 설치해야 하는지와 링크가 그대로 나옵니다.
  Python 이 필요 없는 단독 실행 파일, 또는 `pip install faster-whisper` 두 경로를
  고를 수 있고 래퍼 스크립트는 앱에 동봉돼 있습니다. [설치 확인] 버튼이 실제로
  실행해 보고 빠진 것을 알려줍니다. 녹음은 앱이 WAV 로 바꿔 넘기므로 ffmpeg 를
  따로 깔지 않아도 됩니다.

- **Dragging a session puts the pane where you dropped it / 세션을 끌면 그 자리로.**
  A vertical stack takes the session as an equal sibling at the drop point; a
  horizontal row splits the pane you dropped on and puts the arrival underneath.
  Works across tabs too, and the list order now always matches the screen.

  세로로 쌓인 곳에 놓으면 그 자리에 균등하게 끼워지고, 가로로 늘어선 곳에 놓으면
  놓은 패인 아래로 들어갑니다. 다른 탭에서 끌어와도 같고, 목록 순서와 화면 위치가
  이제 항상 일치합니다.

### Fixed / 버그 수정

- **The Explorer ignored `ssh` recalled with ↑ / ↑ 로 부른 `ssh` 를 놓치던 문제.**
  Typing `ssh host` made the Explorer follow the session, but pressing ↑ to reuse
  the command did nothing at all — adoption only watched literal keystrokes, and
  an arrow key clears that buffer. It now reads the submitted line off the screen
  when no keystrokes were seen.

  `ssh host` 를 직접 치면 탐색기가 따라왔지만, ↑ 로 같은 명령을 불러 실행하면
  아무 일도 일어나지 않았습니다. 감지가 눌린 키만 보고 있었고 방향키는 그 버퍼를
  비우기 때문입니다. 이제 키 입력이 없으면 화면에서 제출된 명령줄을 읽습니다.

- **Per-host SSH keys were never tried / 호스트별 SSH 키를 안 쓰던 문제.** Key
  auto-detection only looked for `id_ed25519`, `id_ecdsa` and `id_rsa`, so a key
  named for its host (`id_ed25519_myserver`) was never offered and the connection
  failed with no explanation. Any key in `~/.ssh` with a matching `.pub` is now
  tried as well, and a connection that fails after the host was resolved says why.

  키 자동 탐지가 `id_ed25519`·`id_ecdsa`·`id_rsa` 세 이름만 봐서, 호스트 이름을 붙인
  키(`id_ed25519_myserver`)는 아예 시도되지 않고 이유 없이 실패했습니다. 이제
  `~/.ssh` 안에서 `.pub` 짝이 있는 키도 함께 시도하고, 접속에 실패하면 이유를
  알려줍니다.

---

## v0.1.57 — 2026-08-14

### Fixed
- **SFTP stopped working entirely, without saying so.** Every SFTP command
  (`connect`, `list_dir`, `home_dir`, `read`/`write`, upload) was an async Tauri
  command that then called `block_on` on its own tokio runtime. Tauri already
  runs those on a runtime thread, so the nesting panicked — and a panicked
  command's promise never resolves or rejects, leaving the Explorer stuck on
  "SFTP 연결 중…" with no error at all. The commands are now `async fn` and
  await directly. A connection that used to hang past three minutes completes in
  under a second. SSH authentication failures now say which key failed and why
  instead of one generic message. /
  SSH 탐색기 기능 전체가 아무 말 없이 멈춰 있던 문제를 수정했습니다. SFTP 명령이
  런타임 중첩으로 패닉하면서 그 요청이 영원히 끝나지 않아, 오류 하나 없이 "SFTP
  연결 중…"에 갇혔습니다. 이제 정상적으로 연결되며, 실패할 때는 어떤 키가 왜
  거부됐는지 알려줍니다. (#11)
- **Per-session usage was blank without oh-my-claudecode.** Claude Code hands
  context-window numbers only to its statusline command, so a PC with no
  statusline configured showed the global usage but never the per-session badge,
  model or effort. Mymux now installs its own statusline when — and only when —
  none is configured; an OMC or other user-chosen statusline is left untouched.
  The Codex badge no longer falls back to the rollout's cumulative token total,
  which exceeds the context window and pinned the badge at 100%. /
  OMC 플러그인이 없는 PC에서 세션별 사용량·모델·effort가 비어 있던 문제를
  수정했습니다. statusline이 아예 없을 때만 Mymux 것을 설치하며, 이미 설정된
  statusline은 건드리지 않습니다. Codex 배지가 100%로 굳던 문제도 함께
  고쳤습니다. (#9, #8)

### Added
- **The Explorer follows an `ssh` you typed yourself.** Until now only sessions
  opened with the `+ SSH` button counted as remote, so connecting by typing
  `ssh user@host` at the prompt left the Explorer on the local disk. Mymux now
  recognises the command — including `-p`, `-i` and `~/.ssh/config` aliases —
  and opens the same SFTP view beside it. `exit` gives the pane back to the
  local disk, and if the server wants a password the Explorer offers a one-click
  connect instead. /
  패인에 직접 입력한 `ssh`도 탐색기가 따라갑니다. `-p`·`-i`·`~/.ssh/config`
  별칭을 인식하며, `exit`하면 로컬로 돌아옵니다. 비밀번호가 필요한 서버는
  탐색기에서 한 번 클릭으로 연결할 수 있습니다. (#7)

---

## v0.1.56 — 2026-08-13

### Fixed
- **Splitting a pane no longer shrinks the existing pane to a sliver.** On some
  PCs, adding a pane collapsed the pane you were working in to a barely visible
  strip in the top-left corner while the new pane came up as a black, empty
  area. WebView2 exposes the new flex tree over several layout frames while
  fonts and the window scale are still settling, so xterm could measure a pane
  that was momentarily 0×0 and hand that size straight to the PTY; a second
  split starting before the first finished could land on the same half-built
  tree. Splitting is now single-flight, the split container is normalized
  before the new pane is created rather than only after, and the refit waits
  (up to eight frames) until both branches actually have a rectangle. /
  일부 PC에서 패인을 추가하면 작업 중이던 패인이 좌측 상단에 거의 보이지 않는
  크기로 찌그러지고 새 패인은 검은 빈 화면으로 뜨던 문제를 수정했습니다.
  WebView2가 글꼴과 창 배율이 자리 잡는 동안 새 레이아웃을 여러 프레임에 걸쳐
  내놓기 때문에 크기가 아직 0인 패인을 그대로 측정하는 경로가 있었습니다. 이제
  분할은 한 번에 하나만 진행되고, 양쪽 가지가 실제 크기를 가질 때까지 기다린
  뒤에만 크기를 다시 맞춥니다. (#10)

---

## v0.1.55 — 2026-08-11

### Fixed
- **New panes no longer inherit a stale account pin.** Mymux is a long-running
  parent process, so a multi-account proxy pin that was set when the app started
  (`TC_ACCT`, or an account-scoped `ANTHROPIC_BASE_URL` such as
  `http://localhost:3456/tc-acct/<account>`) was handed to every pane opened
  afterwards — including panes opened long after that account had been removed
  or the Claude login changed, because neither touches the environment of a
  process that is already running. Those panes kept asking for an account that
  no longer existed and every call failed with `404 Unknown account pin` instead
  of falling back to the proxy's account rotation. The pin is now cleared at the
  single point where a pane is spawned, so it applies to PowerShell, Git Bash,
  CMD, SSH and custom shells alike. A real endpoint, a company gateway, the
  proxy's own root URL and an account-scoped address on a remote host are all
  left untouched, and a pin you export yourself inside a pane still works
  there. / 앱 실행 중에 계정을 삭제하거나 로그인을 바꿔도 새 패인이 예전 계정
  pin을 그대로 물려받아 `404 Unknown account pin`이 반복되던 문제를
  수정했습니다. 이제 패인이 시작하는 환경에서만 pin을 정리하므로 모든 셸에
  동일하게 적용되고, 일반 주소나 패인 안에서 직접 설정한 pin은 그대로
  유지됩니다.

---

## v0.1.54 — 2026-08-11

### Added
- **Per-session usage without oh-my-claudecode.** The pane badge and the
  session-list `%` are read from `ctx:NN%` printed into the pane, and Claude
  Code hands those context-window numbers to its statusline command only — so a
  PC with no statusline set up showed the toolbar's account usage while every
  session stayed blank. Mymux can now be that statusline: the 🔔 settings modal
  gained a row to switch it on. It writes `settings.json` only when no
  statusline is configured, leaves another tool's statusline (OMC HUD and the
  like) untouched, backs the file up first, and can be switched back off. /
  OMC 없이도 세션별 사용량이 표시되도록 Mymux가 Claude statusline 역할을
  대신합니다 (🔔 설정에서 켜기·끄기).
- **Usage source at a glance.** The same row reports Codex too. Codex has no
  statusline — its per-session usage comes from the session rollout — so it
  shows whether that data is available instead of offering an install.

### Fixed
- **Vendored xterm guard.** The test pinning the bundled xterm build still
  asserted 6.0.0 after the macOS input-drift fix pinned it back to 5.5.0, so the
  desktop test suite was failing. It now matches the pinned assets and covers
  the canvas addon.

---

## v0.1.53 — 2026-08-11

### Fixed
- **Blank space after closing a stacked session.** Closing one half of a
  vertical split left the freed area empty instead of letting the remaining
  session grow into it. Collapsing the split overwrote the surviving pane's
  whole inline style, which also erased its own flex-column layout; the pane
  fell back to block layout and its terminal kept the old, shorter height.
  Side-by-side splits were unaffected because block layout still fills the
  width. / 세로로 나눈 세션 중 하나를 닫으면 그 자리가 빈 공간으로 남고 남은
  세션이 채우지 못하던 문제를 수정했습니다.
- **Panes disappearing when closing a sibling.** In a tab holding three or more
  sessions side by side, closing one dropped every sibling but the first out of
  the view while their terminals stayed open. Collapsing now only unwraps a
  split that really has a single child, and re-lays the dividers otherwise.
- **Split dividers and tab roots.** Collapsing a split no longer removes a
  nested split's divider by mistake, and no longer detaches the tab's own root
  container from the page.

---

## v0.1.52 — 2026-08-03

### Fixed
- **Vertical split layout stability.** Strengthened zero-basis flex sizing and
  minimum-size constraints across the terminal layout, restored sessions, and
  re-tiled panes so the existing session keeps its full area and remains
  clickable when opening a session below it.
- **Post-split terminal measurement.** Refit panes across the first layout
  frames after creating a split so a newly mounted terminal cannot cover its
  sibling while xterm is measuring.

---

## v0.1.51 — 2026-08-03

### Fixed
- **Vertical split pane visibility.** Prevented terminal panes and nested split
  containers from retaining an intrinsic minimum size that could cover the
  existing tmux pane and leave it black or unclickable after adding/removing a
  session.
- **macOS zsh input alignment.** Added a managed zsh startup wrapper with a
  compact prompt and terminal prompt markers so long directories do not make
  typed text, Backspace, or the cursor appear offset.
- **Terminal focus and IME handling.** Updated the bundled xterm.js assets and
  focus restoration guards used during pane/window changes.

---

## v0.1.50 — 2026-08-02

### Security
- **Emergency Tauri IPC hardening.** Updated Tauri to 2.11.5, which includes
  the remote-origin custom-command ACL fix introduced in 2.11.1. Mymux now
  declares every custom command in an AppManifest and grants those commands
  only to the trusted local `main` and `buddy-overlay` webviews; the remote
  Native Browser pane has no privileged IPC capability.
- **Removed the unused arbitrary command IPC.** The unreferenced
  `execute_command` endpoint is no longer compiled or registered.
- **Stored-XSS hardening.** User-controlled command, history, and working
  directory values are assigned to tooltip DOM properties instead of being
  interpolated into HTML attributes.

---

## v0.1.49 — 2026-07-30

### Fixed
- **Session-list usage shows the percentage only.** The sidebar session pill
  again shows just the context usage percentage; the full "model | reasoning |
  usage" readout stays in the hover tooltip and the pane's top-right badge.
- **세션 목록 사용량은 퍼센트만 표시.** 사이드바 세션 pill이 다시 컨텍스트 사용량
  퍼센트만 보여줍니다. 전체 "모델 | 추론 | 사용량"은 hover 툴팁과 패인 우상단
  배지에만 나옵니다.

### Added / Changed
- **Command-history toggle in the Commands panel.** A new switch turns
  command-history suggestions on or off — when off, typed commands are no longer
  recorded and history entries stop appearing in autocomplete (saved history is
  kept). Also enlarged the voice-input microphone button for readability.
- **Commands 패널에 명령 히스토리 토글 추가.** 명령 히스토리 제안을 껐다 켤 수
  있습니다 — 끄면 입력한 명령을 기록하지 않고 자동완성에도 히스토리를 제안하지
  않습니다(저장된 기록은 유지). 음성 입력 마이크 버튼도 더 크게 키웠습니다.

---

## v0.1.48 — 2026-07-30

### Fixed
- **Clearer Deepgram voice-token errors.** When requesting a temporary Deepgram
  token fails, voice input now explains the cause instead of showing a bare
  status code: a 403 means the API key lacks the required "Member" permission,
  and a 401 means the key is invalid or expired.
- **음성 입력 Deepgram 토큰 오류 안내 개선.** Deepgram 임시 토큰 발급이 실패하면
  상태 코드만 보여주지 않고 원인을 안내합니다 — 403은 API 키에 "Member" 권한이
  없다는 뜻이고, 401은 키가 유효하지 않거나 만료됐다는 뜻입니다.

---

## v0.1.46 — 2026-07-30

### Fixed
- **Hidden Codex background checks on Windows.** The periodic Codex app-server
  usage check no longer opens a console window or steals terminal input.
- **SFTP upload verification.** The release includes the loopback SFTP E2E
  coverage for password authentication, exact content, no-overwrite publishing,
  and cleanup after failed uploads.

---

## v0.1.45 — 2026-07-30

### Added
- **Secure SFTP upload batches.** Remote uploads now show aggregate progress,
  support cancellation, keep the selected SSH session and destination fixed for
  the whole batch, and publish through temporary sibling paths without
  overwriting an existing remote file.
- **Upload-to-AI handoff.** After uploading into an SSH session running an AI
  CLI, Mymux can place the uploaded file names into that pane's input for review
  without submitting them.
- **SSH/SFTP session-aware Explorer.** Remote `cd` commands and pane focus keep
  each session's Explorer path in sync, while servers without SFTP show a clear
  blocked state without disrupting their SSH terminals.

### Fixed
- **Hardened upload source validation and cleanup.** Uploads reject symlinks and
  unsafe names, detect local file or directory replacement while streaming,
  clean partial remote trees in reverse creation order, and serialize
  cross-process known-host updates.
- **Pane-specific Codex usage lookup.** Codex rollout snapshots now prefer the
  session matching each pane's working directory instead of always reading the
  globally newest rollout.

---

## v0.1.44 — 2026-07-29

### Added / 새 기능
- **Equalize split sizes.** Two new toolbar buttons make every column the same
  width and every pane in each column the same height. Nested splits are
  weighted by pane count, so three or more columns come out truly even, and
  each column's stack is equalized independently.
- **분할 크기 균등화.** 툴바의 새 버튼 두 개로 모든 세로줄(컬럼)의 너비를
  똑같이, 그리고 각 세로줄 안의 패인 높이를 똑같이 맞춥니다. 중첩 분할도
  패인 수 기준으로 가중치를 줘서 3열 이상도 정확히 균등해지고, 세로줄마다
  독립적으로 높이가 정리됩니다.
- **Post-update changelog modal.** After an update, the first launch of the new
  version shows a "What's new / 수정사항" modal with the release notes. The
  pre-update confirmation now also shows the incoming version and notes.
- **업데이트 후 수정사항 모달.** 업데이트가 끝나고 새 버전을 처음 실행하면
  수정사항 모달로 변경 내용을 보여줍니다. 업데이트 전 확인 창에도 새 버전과
  릴리즈 노트가 표시됩니다.
- **Session restore prompt.** On launch, Mymux now asks whether to reopen the
  previous session layout ("복원하기") or start fresh ("새로 시작") instead of
  silently reconnecting everything.
- **이전 세션 복원 선택.** 시작 시 이전 세션 구성을 복원할지 새로 시작할지
  물어봅니다. 조용히 전부 다시 여는 대신 선택할 수 있습니다.
- **Codex reset credits.** The CX badge's `R-n` counter now shows your actual
  available Codex rate-limit reset credits (read via `codex app-server`), and
  clicking it consumes one credit after confirmation.
- **Codex 리셋권.** CX 배지의 `R-n`이 실제 사용 가능한 Codex 리셋권 개수를
  표시하고, 클릭하면 확인 후 리셋권 1개를 사용합니다.
- **Explorer follows the focused session.** Clicking a session focuses the
  explorer on that pane's working directory (SSH sessions jump to their SFTP
  path), and `cd` sync now works with multiple panes open.
- **탐색기가 포커스된 세션을 따라갑니다.** 세션을 클릭하면 그 패인의 작업
  디렉토리(SSH는 SFTP 경로)로 탐색기가 이동하고, 패인이 여러 개여도 `cd`
  동기화가 동작합니다.
- **SFTP drop-upload confirmation.** Dropping files onto a remote explorer now
  confirms the target and file list before uploading, and unsafe file names are
  rejected server-side.
- **SFTP 드롭 업로드 확인.** 원격 탐색기에 파일을 끌어다 놓으면 업로드 전에
  대상과 파일 목록을 확인하며, 위험한 파일 이름은 업로드하지 않습니다.

### Fixed / 버그 수정
- **Uniform toolbar icon heights.** The bell (notification settings) and other
  icon buttons now share one fixed height with the text buttons.
- **툴바 아이콘 높이 통일.** 알림 설정(종) 아이콘 등 툴바 버튼들의 높이가
  텍스트 버튼과 똑같이 맞춰졌습니다.

---

## v0.1.43 — 2026-07-29

### Added
- Explorer local drag-and-drop copy and SFTP upload.
- Terminal tab creation with a closing confirmation modal.
- Browser page tabs, page management, and browser information controls.
- CX usage refresh and persistent locally detected reset-count badge (`R-n`).

### Fixed
- CDP browser requests no longer wait indefinitely when an AI-control URL fails.
- SSH sessions now recover model, effort, and usage badges from remote CLI status output.

---

## v0.1.42 — 2026-07-26

### Fixed
- **Windows Korean first-syllable split after switching back to the window.**
  When you Alt-Tabbed away (to a browser, docs, another app) and came straight
  back to type Korean into an AI CLI (Claude Code, Codex), the very first
  syllable could split into separate jamo ("자" → "ㅈ ㅏ") — so it looked like a
  typo and you'd Backspace and retype. Cause: on window return the focus keeper
  did a real OS-level `blur()`+`focus()` on the terminal's input field to revive
  focus, and one of its retries could land in the gap between your first keydown
  and the IME's `compositionstart`, desyncing Windows' IME mid-syllable. The
  keeper now re-syncs xterm's focus state with a synthetic focus event when the
  field already has focus, so the live IME composition is never disturbed. This
  is the Windows counterpart to the macOS first-syllable fix in v0.1.41.
- **Windows 한글 첫 음절 깨짐(창 복귀 직후).** 다른 창(브라우저·문서·다른 앱)에
  갔다가 Mymux로 돌아와 곧바로 AI CLI(Claude Code, Codex)에 한글을 치면 첫 음절이
  자모로 쪼개지곤 했습니다("자" → "ㅈ ㅏ") — 오타처럼 보여 백스페이스로 지우고 다시
  치게 되던 문제입니다. 원인은 창 복귀 시 포커스를 되살리려고 터미널 입력 필드를
  실제로 `blur()`+`focus()` 하던 코드로, 그 재시도가 첫 키 입력과 IME
  `compositionstart` 사이 틈에 끼어들며 조합 중인 IME를 흐트러뜨렸습니다. 이제
  입력 필드에 이미 포커스가 있으면 합성 focus 이벤트로 xterm 상태만 갱신해, 진행
  중인 IME 조합을 전혀 건드리지 않습니다. v0.1.41의 macOS 첫 음절 수정에 대응하는
  Windows판입니다.

---

## v0.1.41 — 2026-07-24

### Fixed
- **macOS Korean/CJK input.** Typing Korean in the shell, Claude Code, and Codex
  now composes correctly — including the first syllable, which previously split
  into separate jamo ("ㅈ ㅏ 도행전"). On macOS WebKit the first character of a
  run arrives as a committed `insertText` before composition starts; that jamo is
  now seeded into the input so the following composition builds the whole
  syllable. The old v0.1.34 shim (which broke Backspace and the shortcut
  autocomplete in the shell) is removed. See `docs/macos-webkit-gotchas.md`.
- **macOS Backspace and shortcut autocomplete.** No longer corrupted by the IME
  path — IME bytes are routed through the terminal's normal input pipeline
  instead of straight to the PTY, keeping command tracking and autocomplete in
  sync.

---

## v0.1.40 — 2026-07-23

### Added / New features
- **Clear unsent AI input.** Press Ctrl+Shift+Backspace to clear the current
  unsent input in Claude Code or Codex.
- **Editable pane memos.** Every terminal pane now has a matching monochrome
  memo button beside its command shortcuts. The resizable editor focuses
  immediately, auto-saves per session, remembers its size, and includes
  one-click copy, type, run, and clear actions.
- **Terminal font selector.** Choose D2Coding, Cascadia Code, Consolas, or the
  system monospace stack from the toolbar. The choice persists and immediately
  remeasures and refits every open terminal.
- **Global mode-specific command shortcuts.** Each saved command now has
  independent `쉘` and `AI` visibility toggles that apply to every session in
  that mode. AI shortcuts send prompt text directly, while shell shortcuts keep
  their configured working-directory behavior. Paged `+N` controls expose every
  configured shortcut without making the pane-edge dock grow indefinitely.

### Fixed
- **Accurate Codex context usage.** The current-context percentage now uses
  `last_token_usage` instead of cumulative token usage.
- **Correct AI badge ownership.** Claude Code and Codex session badges now keep
  the correct owner and model without leaking model data between sessions.
- **Movable pane command dock.** The command shortcut and memo dock can be
  dragged vertically or between the left and right pane edges. Its side persists
  across panes and is also selectable with ArrowLeft, ArrowRight, Enter, or
  Space on the drag handle.
- **Compact session usage.** Session-list usage pills and tooltips now show only
  the current percentage; full model and reasoning details remain in the pane.
- **Right-aligned toolbar actions.** The title and global usage stay at the left
  while every other toolbar control is grouped at the right edge, with
  horizontal scrolling preserved in narrow windows.
- **Visible memos over the native browser.** Opening a session memo now hides
  the native browser child pane while the popover is active and restores it
  exactly once when the memo closes, including rapid toggles and session closes.
- **Clearer history popup.** The history/autocomplete popup is positioned 5px
  farther from the input so it no longer obscures typed text.

---

## v0.1.39 — 2026-07-23

### Added / New features
- **Draggable session actions.** Rename, memo, favorite, and close buttons can
  be dragged between the left and right side of each session row, with the
  chosen position preserved across restarts.
- **Session model and usage details.** Session rows now show the active model,
  reasoning effort, and context usage together in the usage badge.

---

## v0.1.38 — 2026-07-22

### Added / New features
- **Usage-reset "N" flash.** When a CL or CX rate-limit window resets (detected
  as a large drop in usage), an "N" briefly pulses next to the badge so a freed-up
  budget is obvious at a glance.
  CL·CX 사용량 한도가 리셋되면(사용률 급락으로 감지) 배지 옆에 "N"이 잠깐 깜빡여
  여유가 생긴 걸 한눈에 알 수 있습니다.
- **Flip split orientation.** Toggle a split between side-by-side and stacked
  (상하 ↔ 좌우) via Ctrl+Shift+O, the pane's ↻ button, or the command palette —
  no drag-retiling needed.
  분할된 패인을 상하 ↔ 좌우로 즉시 전환합니다 (Ctrl+Shift+O · 패인 ↻ 버튼 ·
  커맨드 팔레트).

### Fixed
- **Buddy speaks the real context %.** The mascot's context-usage line now shows
  the actual current percentage (matching the badge) instead of the fixed
  50/70/85 milestone value.
  마스코트가 말하는 컨텍스트 사용량이 고정값(50/70/85) 대신 실제 현재 %(배지와
  동일)로 표시됩니다.

---

## v0.1.37 — 2026-07-22

### Added / New features
- **Per-session scratch memo (🗒).** Each session gets a memo button that opens a
  popover notepad. Drag-selecting text in the terminal auto-collects it line by
  line, and the memo can be copied, typed into the command line for review, or
  run outright. Memos persist in the session file across restarts and are dropped
  when the pane is closed.
  세션마다 🗒 메모 버튼이 생깁니다. 터미널에서 드래그한 텍스트가 한 줄씩 자동으로
  쌓이고, 복사·명령줄 입력(검토용)·바로 실행이 가능하며, 재시작 후에도 유지됩니다
  (패인을 닫으면 삭제).
- **Desktop completion buddy overlay.** When a task finishes while Mymux is
  minimized or covered by another window, a character pops up at the screen
  corner with a dialect-flavored "done" bubble for 15 seconds (fade in/out).
  Clicking it brings the app forward and jumps straight to that session.
  작업이 끝났을 때 창이 최소화되었거나 다른 창에 가려져 있으면, 화면 모서리에
  캐릭터가 15초간 사투리 완료 말풍선과 함께 나타납니다(페이드 인/아웃). 클릭하면
  앱이 앞으로 오면서 그 세션으로 바로 이동합니다.

---

## v0.1.36 — 2026-07-22

### Added / New features
- **Mode-aware favorite command shortcuts.** A favorite selected while a shell
  is active appears only in shell shortcuts; a favorite selected while an AI
  session is active appears only in that session's draggable AI command dock.
  Moving a favorite to the other active mode updates its target directly.
- **Built-in work-record prompt.** `작업기록 남기고 마무리해줘` is seeded once as
  the `LOG` favorite in the AI command dock. Its position stays clear of the
  input area and can be moved vertically along the pane edge.

---

## v0.1.35 — 2026-07-22

### Added / New features
- **Shell command shortcuts.** Star a saved command beside `Send` to pin it as
  a compact shortcut on each shell pane. The shortcut uses the command alias
  when present, otherwise an automatically derived abbreviation, and runs with
  the same directory-aware behavior as `Send`.
- **Command history autocomplete.** Commands entered at a shell prompt are
  remembered locally and suggested alongside saved commands, ranked by use.

### Fixed / Bug fixes
- **Codex context usage refresh.** The usage badge now reads real
  `token_count` session events instead of matching unrelated output that merely
  contains the same text, so the context percentage updates with the model.

---

## v0.1.34 — 2026-07-18

### Fixed / 버그 수정
- **Session-list usage badge shows % only / 세션 목록 사용량 배지 % 단독 표시.**
  v0.1.33 made the session-list pill show the full `model | reasoning | usage`
  text, crowding the sidebar. The pill now shows just the usage percentage
  again; the full readout is still available as a hover tooltip, and the
  pane's top-right badge keeps showing the complete text.

  v0.1.33에서 세션 목록 pill에 `모델 | 리즈닝 | 사용량` 전체 텍스트가 들어가
  목록이 복잡해졌습니다. 다시 사용량 %만 표시하고, 전체 정보는 마우스를
  올리면 툴팁으로 확인할 수 있습니다. 패인 우상단 배지는 기존대로 전체
  정보를 유지합니다.

- **macOS Korean input in TUIs / macOS TUI 한글 입력 수정.**
  On macOS WebKit the Korean IME fires no composition events and delivers each
  refinement as an `insertReplacementText` input event, so TUIs (Claude Code,
  Codex) received split jamo instead of composed syllables. A macOS-only
  `beforeinput` shim now erases the partial already sent and forwards the
  composed syllable straight to the PTY.

  macOS WebKit에서 한글 IME가 composition 이벤트 없이 `insertReplacementText`
  input 이벤트로만 조합 결과를 전달해, TUI(Claude Code·Codex)에서 음절이
  자모로 분리 입력되던 문제를 수정했습니다. macOS 전용 `beforeinput` shim이
  이미 전송된 조각을 지우고 완성된 음절을 PTY로 직접 보냅니다.

- **macOS toolbar CL usage readout / macOS 툴바 CL 사용량 표시.**
  On macOS Claude Code keeps its OAuth credentials in the login Keychain and
  writes no `.credentials.json`, so the account-wide CL (5h/wk) readout stayed
  blank. Credentials are now also read from the Keychain (read-only fallback);
  Windows/Linux behavior is unchanged.

  macOS에서는 Claude Code가 자격증명을 로그인 Keychain에 저장해 툴바의
  CL(5h/wk) 사용량이 표시되지 않던 문제를 수정했습니다. Keychain에서 읽기
  전용으로 자격증명을 읽어오며, Windows·Linux 동작은 그대로입니다.

---

## v0.1.33 — 2026-07-18

### Added / 새 기능
- **Session badge reasoning setting / 세션 배지 리즈닝 설정 표시.**
  Codex session badges now show `model | reasoning effort | usage` in both the
  pane's top-right corner and the session list. The reasoning value is read
  from the active session rollout when available, with
  `~/.codex/config.toml`'s `model_reasoning_effort` as the fallback.

  Codex 세션 배지가 패인 우상단과 세션 목록 모두에서
  `모델 | 리즈닝 설정 | 사용량`을 표시합니다. 활성 세션의 롤아웃 값을 우선
  사용하고, 없으면 `~/.codex/config.toml`의 `model_reasoning_effort`를
  사용합니다.

---

## v0.1.32 — 2026-07-18

### Fixed / 버그 수정
- **Codex model & usage readouts / Codex 모델·사용량 표시 복구.**
  The per-pane ctx badge and the toolbar `CX` readout stopped recognizing newer
  Codex CLI builds — Codex changed its footer wording (`Context left: 97%` vs
  `97% context left`) and repaints it with cursor motions instead of newlines.
  Parsing now accepts both phrasings anchored to the footer tail, model
  detection is limited to gpt/o/codex model ids so Claude's own `Model:`
  statusline can never bleed into the Codex slot, and the active model is also
  read from Codex's session settings and `~/.codex/config.toml` as fallbacks.
  The toolbar `CL` readout can now also fetch account-wide Claude usage straight
  from Anthropic's usage endpoint using the login Claude Code already stored
  (strictly read-only — the token is never refreshed or rewritten), so it works
  without an active Claude pane or the OMC HUD statusline.

  패인 우상단 ctx 배지와 툴바의 `CX` 사용량이 최신 Codex CLI에서 표시되지
  않던 문제를 고쳤습니다. Codex가 문구를 바꾸고(`97% context left` →
  `Context left: 97%`) 푸터를 줄바꿈 없이 커서 이동으로 다시 그리면서 인식이
  깨졌는데, 이제 두 표현 모두 푸터 끝 기준으로 인식합니다. 모델 감지는
  gpt/o/codex 계열 id로 제한해 Claude 상태줄의 `Model:`이 Codex 칸을 덮어쓰지
  못하게 했고, 세션 설정 이벤트와 `~/.codex/config.toml`의 모델도 참조합니다.
  또한 툴바 `CL` 표시는 Claude Code가 저장해 둔 로그인으로 Anthropic 사용량
  API를 직접 조회하므로(엄격한 읽기 전용 — 토큰을 갱신하거나 다시 쓰지 않음)
  Claude 패인이나 OMC HUD 상태줄 없이도 동작합니다.

- **macOS terminal input drift / macOS 터미널 입력 밀림.**
  On macOS (WKWebView) xterm.js applies CSS letter-spacing as trailing space
  that is not folded into its cell-width math, so every glyph drifted slightly
  right and the cursor column desynced from zsh — typed characters landed in
  the wrong column and Backspace looked like it typed a space. Letter-spacing
  is now forced to 0 on macOS (SF Mono/Menlo don't need the CJK-tuned spacing)
  and the now-inert 자−/자+ buttons are hidden there. Windows is unchanged.

  macOS(WKWebView)에서 xterm.js가 CSS 자간을 셀 폭 계산에 반영하지 않고 뒤에
  여백으로만 붙여, 글자가 조금씩 오른쪽으로 밀리고 커서 열이 zsh와 어긋나던
  문제를 고쳤습니다(입력이 엉뚱한 칸에 찍히고 Backspace가 공백을 입력하는
  것처럼 보이던 증상). macOS에서는 자간을 0으로 고정하고(SF Mono/Menlo는 자간
  보정이 필요 없음) 의미가 없어진 자−/자+ 버튼을 숨겼습니다. Windows 동작은
  그대로입니다.

---

## v0.1.31 — 2026-07-13

### Added / 새 기능
- **Per-session context usage badge (Claude Code & Codex) with mascot callouts / 세션별 컨텍스트 사용량(ctx) 배지 + 마스코트 안내.**
  Every pane running Claude Code (or Codex CLI) now shows a pinned badge in its
  top-right corner — `model | effort | 67%` — plus a small percentage pill next
  to the session name in the session list (hover for the full text). The value
  is read straight from the tool's own statusline, so it works for local and
  SSH sessions alike; Codex's "context left" is converted to used%. The badge
  color slides continuously from green through scarlet to red as usage grows,
  and dims when the reading goes stale. On first crossing 50%/70%/85% the buddy
  mascot pops up and says so in your chosen dialect (e.g. "70% 넘었구먼유~ 슬슬
  정리해유~"); compacting re-arms the callout. Two new 🔔 toggles control the
  badge and the callouts (both default on).

  Claude Code(또는 Codex CLI)가 실행 중인 모든 패인 우상단에 `모델 | effort | 67%`
  형태의 고정 배지가, 세션 목록의 이름 옆에는 % 알약 배지가 표시됩니다(마우스를
  올리면 전체 내용). 값은 도구가 직접 그리는 상태줄에서 읽어오므로 로컬·SSH
  세션 모두 동작하고, Codex의 "context left"(잔량)는 사용량으로 변환해 보여줍니다.
  배지 색은 사용량에 따라 초록→다홍→빨강으로 서서히 변하고, 갱신이 끊기면
  흐려집니다. 사용량이 50%/70%/85%를 처음 넘는 순간 마스코트가 나타나 선택한
  사투리로 알려주며(예: "70% 넘었구먼유~ 슬슬 정리해유~"), /compact로 내려가면
  다시 알려줄 수 있게 재장전됩니다. 🔔 설정에 배지·알림 토글 2개가 추가됐습니다
  (기본 켬).

- **Account-wide Claude/Codex usage in the toolbar / 상단 툴바에 계정 전체 사용량 표시.**
  The title bar now shows your overall subscription usage at a glance:
  `CL 5h:34% wk:12% │ CX 30d:5%`. Claude's 5-hour/weekly rate-limit percentages
  are read from any pane's statusline; Codex usage is mined from its newest
  session log on disk, so it stays current even for Codex sessions running
  outside Mymux. Values use the same green→scarlet→red ramp, and the tooltip
  shows time-until-reset and your Codex plan.

  상단 타이틀 옆에 구독 전체 사용량이 `CL 5h:34% wk:12% │ CX 30d:5%` 형태로
  표시됩니다. Claude의 5시간/주간 한도 사용률은 아무 패인의 상태줄에서 읽고,
  Codex 사용량은 디스크의 최신 세션 기록에서 가져오므로 Mymux 밖에서 실행한
  Codex 세션도 반영됩니다. 색상은 동일한 초록→다홍→빨강 그라데이션이고,
  툴팁에서 리셋까지 남은 시간과 Codex 플랜을 확인할 수 있습니다.

---

## v0.1.30 — 2026-07-12

### Fixed / 버그 수정
- **Idle sessions no longer re-notify — the task-done flash fires once until you act / 유휴 세션 알림 반복 완전 수정.**
  A pane sitting completely idle could keep flashing its task-done notification
  over and over. v0.1.26 already limited the flash to once per interaction, but
  the "you interacted" signal wrongly included data the terminal generates by
  itself — focus reports (some TUIs such as Claude Code enable them), color and
  status query replies, and mouse hover/scroll reports — so every window-focus
  change kept re-arming the notification. Re-arming now requires real input:
  typing, pasting, clicking inside the running app, or launching a command from
  the UI (cd buttons, command combos).

  아무 작업도 하지 않는 유휴 세션에서 완료 알림이 계속 반복해서 울리던 문제를
  고쳤습니다. v0.1.26에서 알림을 "상호작용당 1회"로 제한했지만, "사용자가
  입력했다"는 판정에 터미널이 스스로 만들어내는 데이터(일부 TUI가 켜는 포커스
  리포트, 색상·상태 질의 응답, 마우스 호버/스크롤 리포트)까지 포함돼 있어 창
  포커스가 바뀔 때마다 알림이 다시 장전되던 것이 원인입니다. 이제 실제
  입력(타이핑, 붙여넣기, 실행 중인 앱 안에서의 클릭, cd 버튼·명령 콤보 등 UI로
  명령 실행)만 알림을 다시 장전합니다.

---

## v0.1.29 — 2026-07-10

### Added / 새 기능
- **Buddy mascot defaults to on, with dialect-flavored encouragement / 마스코트 기본 활성화 + 사투리 격려 말풍선.**
  A finished task now shows the 🦊 buddy as the "마스코트" character by default
  (previously the classic fox), with its speech bubble on by default too. The
  bubble's encouragement line can be spoken in one of five styles picked in the
  🔔 notify settings: 표준어 (standard), 경상도, 전라도, 강원도, or 충청도 — now the
  default. A brand-new install also gets a one-time explainer bubble on its very
  first completed task ("작업이 끝나면 제가 알려드려요! 🔔 아이콘으로 끌 수도 있어요."),
  which never repeats afterward.

  작업이 끝나면 나타나는 🦊 버디가 이제 기본값으로 "마스코트" 캐릭터로 표시됩니다
  (기존엔 클래식 여우였음), 말풍선 격려 메시지도 기본으로 켜져 있습니다. 말풍선
  문구는 🔔 알림 설정에서 표준어·경상도·전라도·강원도·충청도 중 하나로 고를 수 있고,
  이제 기본값은 충청도입니다. 처음 설치한 사용자는 첫 작업이 끝났을 때 한 번만
  "작업이 끝나면 제가 알려드려요! 🔔 아이콘으로 끌 수도 있어요."라는 안내 말풍선을
  보게 되고, 이후로는 다시 뜨지 않습니다.

---

## v0.1.28 — 2026-07-09

### Fixed / 버그 수정
- **No more doubled Hangul input after returning to the window / 창 복귀 후 한글 중복 입력 수정.**
  Alt-Tabbing back and typing Korean could commit each syllable twice and pop a
  detached IME candidate window, because the focus restore blurred/refocused the
  input mid-composition. Mymux now leaves an actively-composing textarea alone and
  stops the post-return refocus retries as soon as IME composition begins.

  창에 돌아와 한글을 입력하면 음절이 두 번씩 입력되고 작은 IME 후보창이 분리돼
  뜨던 문제를 고쳤습니다. 포커스 복원이 조합 도중 입력창을 blur/refocus 하던 것이
  원인으로, 이제 조합 중인 입력창은 건드리지 않고 IME 조합이 시작되면 복귀
  재포커스 재시도를 중단합니다.

---

## v0.1.27 — 2026-07-09

### Added / 새 기능
- **Re-run last command over SSH without tmux / tmux 없는 SSH에서도 명령 재실행.**
  Command re-run on session restore previously needed Mymux shell-integration
  (OSC 133), which a plain remote server doesn't have. Mymux now also tracks the
  typed command line locally, so an SSH pane's last command (e.g. `htop`,
  `tail -f log`) can be re-run on reconnect even without tmux on the remote.
  Full-screen apps (vim/htop/tmux) are ignored via alt-screen detection, and the
  command fires once the remote prompt settles. Best-effort: line editing and
  history navigation aren't tracked — tmux still restores state most fully.

  세션 복원 시 명령 재실행이 기존엔 Mymux 셸 통합(OSC 133)에 의존해, 그것이 없는
  일반 원격 서버에선 동작하지 않았습니다. 이제 입력한 명령줄을 로컬에서도 추적해,
  원격에 tmux가 없어도 SSH 패인의 마지막 명령(`htop`, `tail -f log` 등)을 재접속
  시 재실행합니다. 전체화면 앱(vim/htop/tmux)은 alt-screen 감지로 무시하고, 원격
  프롬프트가 준비되면 실행합니다. best-effort(줄 편집·히스토리 추적은 제외) —
  가장 완전한 상태 복원은 여전히 tmux입니다.

### Fixed / 버그 수정
- **SSH tmux setting now restored for key-auth too / key 인증 SSH의 tmux 설정 복원.**
  Key/agent-auth SSH sessions now reattach their tmux session on restore, matching
  password-auth behavior.

  키·에이전트 인증 SSH 세션도 복원 시 tmux 세션에 다시 붙습니다(비밀번호 인증과 동일).

---

## v0.1.26 — 2026-07-09

### Fixed / 버그 수정
- **Completion buddy no longer repeats on stopped sessions / 멈춘 세션 알림 반복 완전 제거.**
  A stopped/idle program that keeps ringing the bell or re-emitting an OSC
  desktop-notification (some TUIs, pollers, shells) could re-flash the pane/fox
  over and over. All notify paths (bell, OSC 9/777, OSC 133;D, output-silence)
  now share one "notify once until you type again" guard.

  멈춘 프로그램이 계속 bell을 울리거나 OSC 알림을 반복 발생시키면 패인/여우가
  계속 번쩍이던 문제를 완전히 고쳤습니다. 모든 알림 경로(bell·OSC 9/777·OSC
  133;D·출력 침묵)가 "다시 입력 전까지 1회만" 규칙을 공유합니다.

- **No more scroll bounce while reading scrollback / 스크롤백 보는 중 화면 튕김 제거.**
  When you had scrolled up to read history, an automatic focus restore (Alt-Tab
  return, or a background app stealing focus) snapped the view to the bottom,
  then you scrolled up again, over and over — an intermittent up/down bounce. The
  scroll position is now preserved across focus restores.

  스크롤을 올려 기록을 보는 동안 자동 포커스 복원(Alt-Tab 복귀나 다른 앱의 포커스
  가로채기)이 화면을 맨 아래로 끌어내려, 다시 올리면 또 내려가던 간헐적 위아래
  튕김을 고쳤습니다. 포커스 복원 시 스크롤 위치를 유지합니다.

---

## v0.1.25 — 2026-07-09

### Added / 새 기능
- **Buddy character picker with a mascot fox / 마스코트 여우 + 캐릭터 선택기.**
  The completion buddy can now be the original fox or a rounder mascot fox that
  cheers when a task finishes. Pick it from preview cards in the bell (🔔) modal —
  Off / Fox / Mascot — so the two characters are easy to tell apart.

  작업 완료 캐릭터로 기존 여우 외에 둥근 **마스코트 여우**(완료 시 환호 모션)를
  고를 수 있습니다. 종(🔔) 모달의 **미리보기 카드**(끄기 / 여우 / 마스코트)로
  선택해 두 캐릭터를 한눈에 구별합니다.

- **Re-run last commands after restore / 세션 복원 시 명령 재실행.**
  Mymux remembers the last command each pane ran and, after restoring a session,
  offers to re-run them (e.g. relaunch `claude`/`codex`) from a single checklist.
  Toggle with "don't ask again".

  각 패인에서 마지막으로 실행한 명령을 기억했다가, 세션 복원 후 **일괄 확인
  목록**으로 다시 실행할지 물어봅니다(예: `claude`/`codex` 재실행). "앞으로 묻지
  않기"로 끌 수 있습니다.

### Fixed / 버그 수정
- **Completion buddy no longer repeats on idle sessions / 멈춘 세션 알림 반복 제거.**
  A finished-but-idle pane whose prompt re-emitted shell-integration marks could
  re-trigger the fox/flash repeatedly. It now notifies once until you type again.

  프롬프트가 셸 통합 마크를 다시 내보내던 멈춘 패인에서 여우/번쩍임이 반복
  발생하던 문제를 고쳐, 다시 입력하기 전까지 **한 번만** 알립니다.

- **Snappier typing when returning to a session / 세션 복귀 시 입력 지연 완화.**
  Coming back from another window no longer leaves typed characters buffered for a
  beat; visible panes are force-repainted on return so echo shows immediately.

  다른 창에서 돌아올 때 입력한 글자가 잠시 멈췄다 몰려 표시되던 현상을 줄였습니다.
  복귀 시 보이는 패인을 강제로 다시 그려 에코가 즉시 나타납니다.

- **More visible scrollback scrollbar / 스크롤바 가시성 개선.**
  The terminal's scrollback scrollbar is wider and higher-contrast so it's easy to
  see when content scrolls above the command line.

  터미널 스크롤백 스크롤바를 더 굵고 대비 높게 바꿔, 명령줄 위로 내용이 스크롤될
  때 잘 보이도록 했습니다.

---

## v0.1.24 — 2026-07-07

### Added / 새 기능
- **Fox buddy on task completion / 작업 완료 여우 캐릭터.**
  An optional cute fox pops up at the bottom-right inside the pane whose
  task just finished, swaying its head and blinking for 10 seconds. If it's
  already out it glides over to the newly finished pane. Drag it anywhere,
  click to dismiss. Toggle in the bell (🔔) settings modal.

  작업이 끝난 패인 우측 하단에 귀여운 여우가 나타나 머리를 흔들며 눈을
  껌뻑입니다(10초). 이미 떠 있으면 새로 끝난 패인으로 미끄러져 이동합니다.
  드래그로 옮기고 클릭하면 사라지며, 종(🔔) 설정에서 켜고 끕니다.

- **Directory-bound command combos + aliases / 디렉토리·약어 명령 콤보.**
  Saved commands can carry a directory and a short alias. Type the alias at a
  prompt and press Enter to run "cd &lt;dir&gt; then command" as one line
  (PowerShell-safe). Autocomplete previews the full line it will run.

  저장 명령에 디렉토리와 약어를 지정할 수 있습니다. 프롬프트에서 약어를 치고
  Enter를 누르면 "cd &lt;디렉토리&gt; → 명령"이 한 줄로 실행되고,
  자동완성이 실행될 전체 라인을 미리 보여줍니다.

- **SSH favorites / SSH 즐겨찾기.**
  Star a live SSH session (or the SSH modal) to save it; one click in the
  session panel reconnects — key auth goes straight in, password auth asks
  only for the password. tmux settings are remembered too.

  실행 중인 SSH 세션(또는 SSH 모달)에 별표를 눌러 저장하면, 세션 패널에서
  한 번 클릭으로 재접속합니다 — 키 인증은 바로 접속, 비밀번호 인증은
  비밀번호만 물어봅니다. tmux 설정도 함께 기억합니다.

- **Right-click a folder's cd button / 폴더 cd 버튼 우클릭.**
  Opens a session at that folder AND runs a chosen saved command there.

  해당 폴더에서 세션을 열고 선택한 저장 명령을 바로 실행합니다.

- **Ubuntu/Linux installers / 우분투·리눅스 설치본.**
  Releases now include a `.deb` and an AppImage for Linux, alongside the
  Windows and macOS builds.

  이제 릴리즈에 Windows·macOS와 함께 리눅스용 `.deb`와 AppImage가 포함됩니다.

## v0.1.23 — 2026-07-06

### Added / 새 기능
- **Remote explorer shortcuts / SSH 탐색기 바로가기.**
  In SFTP mode the drive-button row now shows remote shortcuts instead of
  being empty: root (/) and home (~), plus one button per mounted volume when
  the server has /Volumes (macOS — USB sticks and external drives mount
  there). Symlinks that point at directories (e.g. /Volumes/"Macintosh HD")
  now open as folders too.

  SSH(SFTP) 모드에서 비어 있던 드라이브 버튼 줄에 원격 바로가기가 표시됩니다:
  루트(/)·홈(~), 그리고 서버에 /Volumes가 있으면(macOS) 마운트된 볼륨마다
  버튼 하나씩 — USB·외장장치를 원클릭으로 진입합니다. 디렉토리를 가리키는
  심볼릭 링크("Macintosh HD" 등)도 폴더로 열립니다.

- **Task-done flash settings / 작업 완료 알림 설정.**
  A new bell button in the toolbar opens a settings modal to choose where the
  completion pulse shows: the pane border, the session-list row, either, both,
  or neither. The choice persists across restarts.

  툴바의 종(🔔) 버튼으로 알림 설정 모달을 열어 작업 완료 번쩍임을 어디에
  표시할지 선택합니다: 창 틀(패인 테두리)·세션 목록 이름 중 하나, 둘 다,
  또는 모두 해제. 설정은 재시작 후에도 유지됩니다.

## v0.1.22 — 2026-07-06

### Added / 새 기능
- **Click the explorer path to copy it / 탐색기 경로 클릭 복사.**
  Clicking the current-directory label in the explorer header copies the full
  path to the clipboard, with a confirmation toast. Hovering shows a pointer
  cursor and underline so it reads as clickable.

  탐색기 상단의 현재 디렉토리 경로를 클릭하면 전체 경로가 클립보드에
  복사되고 확인 토스트가 뜹니다. 마우스를 올리면 포인터 커서와 밑줄로
  클릭 가능함을 표시합니다.

### Changed / 변경
- **Toasts auto-hide after 2 seconds / 토스트 2초로 단축.**
  Notification toasts (Copied, Updated, …) now disappear after 2 seconds
  instead of 2.5.

  안내 토스트(복사됨, 갱신됨 등)가 2.5초 대신 2초 후에 사라집니다.

## v0.1.21 — 2026-07-06

### Added / 새 기능
- **Update confirmation with open sessions / 업데이트 확인 모달.**
  Clicking the Update button while sessions are open now shows a confirmation
  modal warning that updating closes every session and restarts the app.
  Confirm to update; Cancel (or Esc / clicking outside) keeps Mymux running
  as-is. With no sessions open the update starts immediately, as before.

  세션이 열려 있는 상태에서 업데이트 버튼을 누르면, 모든 세션(창)이 닫히고
  앱이 재시작된다는 확인 모달을 먼저 보여줍니다. 확인하면 업데이트가
  진행되고, 취소(또는 Esc·바깥 클릭)하면 Mymux가 그대로 유지됩니다. 열린
  세션이 없으면 기존처럼 바로 업데이트합니다.

### Fixed / 버그 수정
- **Task-done flash for sporadic-output tasks / 띄엄띄엄 출력 작업도 완료 알림.**
  Tasks that print in bursts with quiet gaps in between (plugin updates,
  downloads) never triggered the task-done pane flash, because each burst had
  to stream continuously for 5 seconds on its own. The work window now
  accumulates across quiet gaps since the last keystroke, and flashes at most
  once per keystroke cycle so periodic-output programs (watch, pollers) don't
  re-flash every few seconds.

  중간중간 조용해지며 띄엄띄엄 출력하는 작업(플러그인 업데이트, 다운로드)은
  각 출력 구간이 단독으로 5초를 채워야 해서 완료 반짝임이 전혀 뜨지
  않았습니다. 이제 작업 시간이 마지막 키 입력 이후로 조용한 틈을 넘어
  누적되며, 키 입력 사이에 최대 1회만 반짝여 주기적 출력 프로그램(watch 등)이
  몇 초마다 반복해서 반짝이는 일도 없습니다.

## v0.1.20 — 2026-07-06

### Added / 새 기능
- **Hover dismisses the task-done flash / 알림 깜빡임 hover 해제.**
  Moving the mouse over a flashing pane (or its session-list row) acknowledges
  the notification and stops the pulse on both immediately, instead of waiting
  out the 10-second animation.

  깜빡이는 패인(또는 세션 목록 행)에 마우스를 올리면 알림을 확인한 것으로
  간주해 두 곳의 펄스를 즉시 멈춥니다. 10초 애니메이션이 끝나길 기다릴
  필요가 없습니다.

### Fixed / 버그 수정
- **Mouse wheel works over Claude Code (and similar CLIs) / 휠 스크롤 정상화.**
  Programs that turn on mouse tracking without switching to the full-screen
  buffer (e.g. Claude Code) used to swallow the mouse wheel — the view only
  moved by dragging the scrollbar, and wheel-triggered redraws could leave
  blank, half-painted regions. The wheel now always scrolls the scrollback on
  the normal screen; full-screen apps (vim, htop, less) still receive wheel
  events as before.

  전체 화면 버퍼 없이 마우스 트래킹만 켜는 프로그램(예: Claude Code)이 휠
  이벤트를 삼켜서 스크롤바를 드래그해야만 화면이 움직이고, 휠에 반응한
  리드로우가 화면 중간을 비워 놓는 문제를 수정했습니다. 이제 일반 화면에서는
  휠이 항상 스크롤백을 움직이며, 전체 화면 앱(vim·htop·less)은 기존대로 휠
  이벤트를 받습니다.

## v0.1.19 — 2026-07-06

### Added / 새 기능
- **Per-session task-done notification / 세션별 작업 완료 알림.**
  When a command that ran 5+ seconds finishes (OSC 133 shell integration), or a
  program streams output for 5+ seconds and then goes quiet, the pane border and
  its session-list row pulse for 10 seconds. The base color is scarlet, shifted
  per session so several finishing panes are tellable apart at a glance. Short
  commands and plain typing never trigger it.

  5초 이상 걸린 명령이 끝나거나(OSC 133 셸 통합), 프로그램이 5초 이상 출력을
  이어가다 멈추면 패인 외곽선과 세션 목록 행이 10초간 펄스합니다. 기본색은
  다홍색이며 세션마다 색조가 조금씩 달라 여러 패인이 동시에 끝나도 한눈에
  구분됩니다. 짧은 명령이나 단순 타이핑에는 반응하지 않습니다.

## v0.1.18 — 2026-07-04

### Added / 새 기능
- **Shell prompt jump & command blocks (OSC 133) / 프롬프트 점프·명령 블록.**
  The shells Mymux launches (Git Bash, PowerShell) now mark each prompt.
  **Ctrl+Shift+↑ / ↓** jumps between prompts, and the command palette can copy a
  whole command + its output as one block — no manual drag-selecting.

  Mymux가 실행하는 셸(Git Bash·PowerShell)이 각 프롬프트를 표시합니다.
  **Ctrl+Shift+↑ / ↓** 로 프롬프트 사이를 이동하고, 커맨드 팔레트로 명령과 그
  출력을 블록째 복사할 수 있습니다(드래그 선택 불필요).
- **Copy / cut the current command line / 현재 명령줄 복사·잘라내기.**
  At a shell prompt, **Ctrl+A** selects the whole command you're editing,
  **Ctrl+C** copies it, and **Ctrl+X** cuts it (clearing the line in the shell).
  Use **Home** to jump to the line start. In a full-screen app (vim, etc.)
  Ctrl+A passes through to the app.

  셸 프롬프트에서 **Ctrl+A** 로 편집 중인 명령 전체를 선택하고, **Ctrl+C** 복사,
  **Ctrl+X** 잘라내기(셸 입력줄도 비움). 줄 맨 앞으로는 **Home**. 전체화면 앱
  (vim 등)에서는 Ctrl+A가 그 앱으로 전달됩니다.
- **Command palette / 커맨드 팔레트 (Ctrl+Shift+P).**
  A fuzzy launcher for every action — split, zoom, broadcast, search, prompt
  jump, input copy/cut, SSH, theme, font — findable by typing.

  모든 동작(분할·줌·브로드캐스트·검색·프롬프트 점프·입력 복사/잘라내기·SSH·
  테마·글꼴)을 타이핑으로 찾아 실행하는 퍼지 런처.
- **Keyboard shortcuts help / 단축키 안내.**
  A **⌨ Keys** button in the toolbar opens a modal listing every shortcut,
  grouped and bilingual.

  툴바의 **⌨ Keys** 버튼으로 모든 단축키를 그룹별·한영 병기로 보는 창을 엽니다.

### Fixed / 버그 수정
- **Text selection is now clearly visible / 텍스트 선택이 또렷하게 보이도록 수정.**
  The selection colour was almost identical to the terminal background, so a
  selection (drag, or Ctrl+A) was barely visible. It's now an accent-tinted
  highlight.

  선택 색이 터미널 배경과 거의 같아 드래그·Ctrl+A 선택이 잘 안 보이던 문제를,
  강조색 하이라이트로 수정했습니다.

---

## v0.1.17 — 2026-07-04

### Added / 새 기능
- **Scrollback search / 스크롤백 검색 (Ctrl+Shift+F).**
  A search bar over the terminal finds text in the focused pane's scrollback —
  Enter/Shift+Enter steps through matches, Esc closes and returns focus.

  터미널 위 검색바로 현재 패인의 스크롤백을 검색합니다. Enter/Shift+Enter로
  이동, Esc로 닫고 터미널로 복귀.
- **Ctrl+Click opens links / Ctrl+클릭으로 링크 열기.**
  URLs in terminal output are underlined on hover; Ctrl+Click opens them in
  the in-app browser tab (or the OS browser when the Browser feature is off).
  A plain click still selects text.

  터미널 출력의 URL에 마우스를 올리면 밑줄, Ctrl+클릭 시 내장 브라우저 탭에서
  열립니다(브라우저 기능이 꺼져 있으면 기본 브라우저). 일반 클릭은 그대로 선택.
- **Pane zoom / 패인 최대화 (Ctrl+Shift+Z).**
  Temporarily maximize the focused pane over its tab, tmux-style; press again
  to restore. Any split/close/move restores the layout automatically.

  tmux처럼 현재 패인을 탭 전체로 임시 확대, 다시 누르면 복원. 분할·닫기·이동
  시 자동 복원.
- **Activity badges & taskbar alerts / 활동 배지·작업표시줄 알림.**
  Output or a completion bell in a hidden pane marks its session row and tab
  with a dot until viewed; when the whole window is in the background, the
  taskbar icon flashes (no focus steal) — so a finished Claude/Codex run is
  noticeable from another app.

  보이지 않는 패인에 출력/완료 벨이 오면 세션 목록과 탭에 점 배지가 남고,
  창이 백그라운드면 작업표시줄 아이콘이 깜빡입니다(포커스는 안 뺏음) — 다른
  앱을 쓰다가도 Claude/Codex 작업 종료를 알 수 있습니다.
- **Input broadcast / 입력 브로드캐스트 (Ctrl+Shift+B).**
  tmux synchronize-panes: toggle per tab to type into every pane at once
  (e.g. the same command on several SSH servers). Red pane borders warn while
  it's on.

  tmux synchronize-panes처럼 탭 단위로 켜면 입력이 그 탭의 모든 패인에 동시
  전달됩니다(여러 SSH 서버에 같은 명령 등). 켜진 동안 패인 테두리가 붉게 표시.

### Fixed / 버그 수정
- **Panes whose shell exited are cleaned up / 셸이 종료된 패인이 정리되도록 수정.**
  When a shell exited (`exit`, an SSH drop, a crash) the pane used to linger
  frozen on screen — the cleanup routine was called but had never been defined,
  so the error was silently swallowed. Exited panes now close automatically.

  셸이 종료(`exit`·SSH 끊김·크래시)되면 해당 패인이 얼어붙은 채 남던 문제를
  수정했습니다(정리 함수가 호출되지만 정의돼 있지 않아 조용히 무시되던 버그).
  이제 종료된 패인은 자동으로 닫힙니다.

---

## v0.1.16 — 2026-07-03

### Fixed / 버그 수정
- **No more zombie processes when opening files on macOS/Linux / macOS·Linux에서
  파일 열기 시 좀비 프로세스가 남던 문제 수정.**
  `open`/`xdg-open` were spawned and their handles dropped without being reaped,
  leaving one defunct process per "open" for the app's lifetime. The launcher
  child is now reaped on a detached thread. (Windows unaffected.)

  파일을 열 때 실행한 `open`/`xdg-open` 프로세스를 회수하지 않아 열 때마다
  좀비 프로세스가 하나씩 쌓이던 문제를, 별도 스레드에서 자식을 회수하도록
  수정했습니다. (Windows는 영향 없음.)
- **No scroll flicker when dragging a session into another tab / 세션을 다른 탭으로
  드래그할 때 스크롤이 잠깐 튀던 현상 제거.**
  Moving a pane to another tab re-asserted its bottom-scroll pin only on the
  next animation frame, so the pane briefly painted old scrollback before
  snapping to the bottom. The pin is now applied synchronously, matching the
  split/close/retile paths.

  패인을 다른 탭으로 옮길 때 하단 스크롤 고정을 다음 프레임에서야 적용해
  옛 출력이 한 프레임 보였다 맨 아래로 튀던 현상을, 분할·닫기·재배치 경로와
  동일하게 즉시 적용하도록 수정했습니다.

---

## v0.1.15 — 2026-07-03

### Fixed / 버그 수정
- **Korean text no longer breaks intermittently in the terminal / 터미널에서
  한글이 간헐적으로 깨져 보이던 문제 수정.**
  Terminal output is read from the PTY in fixed-size chunks, and a Korean
  character (3 bytes in UTF-8) that straddled a chunk boundary was decoded as
  the broken-character symbol (`�`). Incomplete byte sequences are now carried
  over to the next read, so characters always arrive whole.

  터미널 출력을 일정 크기 단위로 읽는 과정에서 한글 한 글자(UTF-8 3바이트)가
  경계에 걸리면 깨진 문자(`�`)로 표시되던 문제를 수정했습니다. 이제 잘린
  바이트를 다음 읽기로 이월해 글자가 항상 온전하게 표시됩니다.
- **Panes stay scrolled to the bottom when splitting/closing/moving panes /
  패인 분할·닫기·이동 후에도 스크롤이 맨 아래에 유지.**
  Rearranging a live pane (split, close, drag-retile, move to another tab)
  made the browser reset its scroll position, so a long session would freeze
  on older output with the prompt hidden below. The bottom-follow state is now
  preserved across all pane rearrangements.

  세션이 길게 쌓인 패인을 분할·닫기·드래그 재배치·탭 이동하면 스크롤이 위로
  튀어 프롬프트가 화면 아래에 숨던 문제를 수정했습니다. 재배치 후에도 맨 아래
  따라가기 상태가 유지됩니다.

### Added / 새 기능
- **macOS is now buildable from source / macOS 소스 빌드 지원.**
  Windows-only pieces (ConPTY sideload, NSIS hooks) moved to a platform-scoped
  config; on macOS/Linux terminals now launch the user's `$SHELL` as a login
  shell and the shell picker's Windows ids resolve sensibly. See the README
  for build steps. (No macOS installer is published yet.)

  Windows 전용 구성 요소를 플랫폼별 설정으로 분리해 macOS에서도 소스 빌드가
  가능해졌습니다. macOS/Linux에서는 사용자의 `$SHELL`이 로그인 셸로 실행됩니다.
  빌드 방법은 README 참고. (macOS 설치 파일 배포는 아직 없습니다.)

## v0.1.14 — 2026-07-03

### Changed / 변경
- **PowerShell is the initial default shell / 초기 기본 쉘이 PowerShell로 변경.**
  New installs open PowerShell for new terminals (pwsh if installed, otherwise
  the built-in Windows PowerShell). Git Bash and CMD remain one click away in
  the toolbar dropdown, and an explicit choice you already made is kept.

  새로 설치하면 새 터미널이 PowerShell로 열립니다(pwsh가 있으면 pwsh, 없으면
  Windows 내장 PowerShell). Git Bash/CMD는 툴바 드롭다운에서 바로 선택할 수
  있고, 이미 직접 고른 쉘 설정은 그대로 유지됩니다.
- **Publisher is now "ChoiGyber" / 게시자 표기를 "ChoiGyber"로 변경.**
  The installer and the Windows installed-apps list showed "mycli" as the
  publisher; both now show "ChoiGyber".

  설치기와 Windows 앱 목록의 게시자가 "mycli"로 표시되던 것을 "ChoiGyber"로
  바꿨습니다.

### Added / 새 기능
- **App version shown in the session panel / 세션 패널에 앱 버전 표시.**
  The GitHub button at the bottom right now shows the running version
  (e.g. `v0.1.14`), so you can tell at a glance which build you're on.

  오른쪽 하단 깃허브 버튼 안에 실행 중인 버전이 표시됩니다(예: `v0.1.14`).
  어떤 빌드를 쓰고 있는지 한눈에 확인할 수 있습니다.

### Fixed / 버그 수정
- **Typing no longer lands at the wrong spot in PowerShell panes / PowerShell
  터미널에서 입력 커서가 엉뚱한 곳에 찍히던 문제 수정.**
  In a narrow pane the stock `PS <full path>>` prompt wrapped onto a second
  row; the resize that always follows startup then reflowed that line, and
  PSReadLine kept rendering keystrokes at its stale coordinates — a torn
  prompt with a gap in the middle and a misplaced cursor. PowerShell panes now
  get a prompt that abbreviates the path fish-style whenever it wouldn't fit,
  so the prompt always stays on one row at any pane width.

  좁은 화면에서 PowerShell 기본 프롬프트(`PS <전체 경로>>`)가 두 줄로 감긴 뒤
  창 크기가 바뀌면(시작 직후 항상 발생) 프롬프트가 중간이 벌어진 채 찢어지고
  입력 커서가 엉뚱한 위치에 찍히던 문제를 수정했습니다. 이제 폭이 부족하면
  경로를 fish 스타일로 축약해 프롬프트가 어떤 폭에서도 항상 한 줄을 유지합니다.
- **Installer no longer fails with "Error opening file for writing:
  OpenConsole.exe" / 설치 중 OpenConsole.exe 쓰기 오류 팝업 수정.**
  Every open terminal session keeps the bundled ConPTY host running, which
  locked the file and made installs/updates fail with an Abort/Retry popup.
  The installer now moves the locked binaries aside and writes fresh copies —
  no terminal windows are killed in the process.

  터미널 세션이 열려 있으면 번들된 ConPTY 호스트(OpenConsole.exe)가 파일을
  잠가 설치/업데이트가 Abort/Retry 팝업으로 실패하던 문제를 수정했습니다.
  이제 설치기가 잠긴 파일을 옆으로 치워두고 새 파일을 기록하며, 실행 중인
  터미널은 종료되지 않습니다.

## v0.1.13 — 2026-07-02

### Added / 새 기능
- **Drag-select copies automatically / 드래그 선택 자동 복사.**
  Finishing a mouse selection in a terminal pane copies it to the clipboard
  (PuTTY-style) — no Ctrl+C or right-click needed.

  터미널에서 마우스로 텍스트를 드래그해 선택하면 자동으로 클립보드에 복사됩니다
  (PuTTY 방식). Ctrl+C나 우클릭이 필요 없습니다.

### Fixed / 버그 수정
- **Ctrl+C / Ctrl+V work with the Korean IME / 한글 입력 상태에서 Ctrl+C/V 동작.**
  With the Korean IME active the shortcuts arrived as "ㅊ"/"ㅍ" and never fired;
  they now match the physical key. Paste also goes through xterm's
  bracketed-paste path, so multi-line pastes no longer execute line by line.

  한글 IME가 켜져 있으면 단축키가 "ㅊ"/"ㅍ"로 들어와 무시되던 문제를 물리 키 기준
  매칭으로 수정했습니다. 붙여넣기가 bracketed-paste 경로를 타므로 여러 줄
  붙여넣기가 줄마다 실행되지 않습니다.
- **TUI "copied" actions reach the Windows clipboard (OSC 52) / TUI 복사가 실제
  클립보드에 반영.** Claude Code, tmux, vim 등이 OSC 52로 보내는 복사 요청을
  터미널이 무시해 "복사됨"이라고 떠도 클립보드가 비어 있던 문제를 수정했습니다.
  (클립보드 읽기 질의에는 보안상 응답하지 않습니다.)
- **One click to focus a split pane / 분할 패인 한 번 클릭 포커스.**
  Clicking another pane could bounce focus back to the old one, needing a
  second click. Focus state now tracks the mousedown and xterm's own focus.

  다른 패인을 클릭해도 포커스가 이전 패인으로 튕겨 두 번 클릭해야 하던 문제를
  수정했습니다.
- **Resize no longer corrupts the bash prompt / 창 크기 변경 시 프롬프트 깨짐 수정.**
  Widening a window whose prompt had wrapped left stale prompt rows and parked
  the cursor left of the `$` until Enter. The prompt now always stays on one
  row — when the pane is too narrow, leading directories abbreviate fish-style
  (`/d/P/ChurchLivePro-Bulletin`).

  프롬프트가 줄바꿈된 상태에서 창을 넓히면 잔해 줄이 남고 커서가 `$` 왼쪽에
  박히던 문제를 수정했습니다. 프롬프트는 항상 한 줄을 유지하며, 패인이 좁으면
  앞 디렉토리를 fish 스타일로 한 글자씩 축약합니다(`/d/P/ChurchLivePro-Bulletin`).

## v0.1.12 — 2026-07-02

### Added / 새 기능
- **Terminal text controls: font zoom & letter spacing / 터미널 글자 크기·자간 조절.**
  A toolbar adds A−/A+ (= Ctrl −/+) to zoom the terminal font and 자−/자+ to
  tune letter spacing (persisted as a ratio of the font size, since CJK glyphs
  look cramped at zero).

  툴바에 A−/A+(= Ctrl −/+)로 터미널 글자 크기를, 자−/자+로 자간을 조절합니다.
  자간은 글자 크기 대비 비율로 저장되며(한글/CJK가 0에서 답답해 보이는 문제 완화),
  크기를 바꿔도 비율이 유지됩니다.
- **Paste a clipboard image with Ctrl+V / Ctrl+V로 클립보드 이미지 붙여넣기.**
  A screenshot on the clipboard is saved to a temp PNG and its path is typed
  in, so the running tool (Claude Code / Codex) can attach it. Falls back to
  text paste when there's no image.

  클립보드에 이미지(스크린샷)가 있으면 임시 PNG로 저장하고 그 경로를 입력해 줘서
  실행 중인 도구(Claude Code / Codex)가 첨부할 수 있습니다. 이미지가 없으면 텍스트
  붙여넣기로 동작합니다.

### Fixed / 버그 수정
- **Long lines no longer truncated in narrow / split panes / 좁은·분할 패널에서 긴 줄 잘림 수정.**
  The PTY was forced to at least 80 columns, so in a narrow split the program
  laid out to 80 and its long lines and header rules overflowed the visible
  grid until a manual session switch. The PTY now spawns at the pane's real
  width and a per-pane observer reconciles the grid as the layout settles.

  PTY를 최소 80칸으로 강제해서, 좁은 분할 패널에서는 프로그램이 80칸 기준으로
  그려 긴 줄·헤더가 화면 밖으로 잘리던 문제(세션을 수동 전환해야 고쳐짐)를
  수정했습니다. 이제 PTY가 패널 실제 폭으로 시작하고, 패널별 옵저버가 레이아웃이
  안정될 때 그리드를 맞춥니다.
- **Snappy typing after Alt-Tab; faster paste / Alt-Tab 후 입력 버벅임·붙여넣기 지연 수정.**
  Returning via Alt-Tab could make typed characters repeat in place or drop
  (the focus-restore fired far too many times), and pasting crawled (the output
  poll piled up under bursts). Focus restore is now coalesced and yields to
  live typing, and the terminal output loop is single-flight, parallel, and
  batched.

  Alt-Tab으로 복귀한 뒤 글자가 제자리에서 반복되거나 씹히고(포커스 복원이 과도하게
  반복됨), 붙여넣기가 느리던(출력 폴링이 몰릴 때 중첩됨) 문제를 수정했습니다. 포커스
  복원을 합치고 타이핑 중에는 양보하도록 했으며, 터미널 출력 루프를 중복 없이 병렬·
  일괄 처리하도록 바꿨습니다.

---

## v0.1.11 — 2026-06-29

### Fixed / 버그 수정
- **Terminal cursor stays active after Alt-Tab / Alt-Tab 후 터미널 커서 유지.**
  Returning to Mymux with Alt-Tab left the terminal cursor hollow until you
  clicked. The active session's cursor now revives automatically on return.
- **Alt-Tab으로 복귀하면 커서가 풀려 클릭해야 입력되던 문제 수정.** 작업하던 세션의
  커서가 복귀 즉시 다시 활성화됩니다.

---

## v0.1.10 — 2026-06-29

### Added / 새 기능
- **Drag to reorder & move sessions; resizable session panel / 세션 리스트 드래그 + 패널 너비 조절.**
  Drag a session in the list to reorder it within its tab, or drop it onto
  another tab (or its header) to move the pane there. Drag the session panel's
  left edge to resize it; the width is remembered.

  세션 목록에서 세션을 끌어 같은 탭 안에서 순서를 바꾸거나, 다른 탭(또는 탭
  헤더)에 놓아 그 탭으로 옮길 수 있습니다. 세션 패널 왼쪽 가장자리를 끌어 너비를
  조절할 수 있고, 너비는 저장됩니다.

### Fixed / 버그 수정
- **No ghost console flash when closing a pane / 세션 종료 시 검은 콘솔 깜빡임 제거.**
  Closing a terminal pane briefly flashed a black console window (Windows 11's
  default-terminal handoff). Mymux now bundles a headless ConPTY host
  (`conpty.dll` + `OpenConsole.exe`) next to the executable to bypass it.

  터미널 세션을 닫을 때 검은 콘솔 창이 잠깐 깜빡이던 문제(Windows 11 기본 터미널
  handoff)를 헤드리스 ConPTY 호스트를 실행 파일 옆에 번들해 해결했습니다.

- **Plain-drag selection + Ctrl+C/V in the terminal / 터미널 드래그 선택 + Ctrl+C·V.**
  A plain mouse drag now selects terminal text (no modifier needed). Ctrl+C
  copies the selection (and still sends SIGINT when nothing is selected);
  Ctrl+V pastes.

  이제 마우스로 그냥 끌면 터미널 텍스트가 선택됩니다(키 조합 불필요). Ctrl+C로
  선택 영역을 복사하고(선택이 없으면 기존대로 SIGINT 전송), Ctrl+V로 붙여넣습니다.

---

## v0.1.9 — 2026-06-28

### Fixed / 버그 수정
- **First-session prompt cursor misalignment / 시작 직후 첫 세션의 프롬프트 커서 정렬 오류.**
  앱을 켜고 **처음 생성되는 터미널**에서 깜빡이는 커서가 `$` 프롬프트 끝이 아니라
  그 왼쪽에 그려지던 문제. (앱 실행 중 새로 연 세션은 정상이었습니다.)

  The very first terminal opened at startup drew its blinking cursor a few
  columns **left of the `$`** instead of after it. Sessions opened later were
  fine.

  - **원인 / Root cause:** 첫 세션은 `document.fonts.ready` 보정 패스가 끝난
    *뒤*에 만들어져 폰트 재측정을 받지 못했고, 그 세션에 유일하게 적용되던
    `refitAllPanes()`(=`fit()`)는 열·행만 다시 잡을 뿐 xterm이 캐싱한 **문자 셀
    크기(char-cell metric)를 재측정하지 않습니다.** 그래서 임베드 폰트(D2Coding)와
    레이아웃이 안정되기 전에 측정된 stale 셀 메트릭으로 첫 프롬프트를 그려 커서가
    몇 칸 어긋났습니다.

    The first session is created *after* the `document.fonts.ready` pass runs, so
    it never got a font re-measure. Its only correction — `refitAllPanes()` —
    calls `fit()`, which re-grids cols/rows but does **not** re-measure xterm's
    cached character cell. The pane kept a stale metric (taken before the
    embedded font and layout settled) and rendered the cursor off by a few cells.

  - **수정 / Fix:** `remeasureFontCells()`를 추가했습니다. 각 터미널의 `fontSize`를
    토글(Ctrl +/- 와 동일 경로)해 xterm이 문자 셀을 **강제로 재측정**하게 하고,
    texture atlas를 갱신한 뒤 refit 합니다. 이 보정은 `document.fonts.ready`
    시점과 **세션 복원 직후**(레이아웃 안정 시) 모두 실행되어, 시작 시 첫 세션도
    올바른 셀 크기로 그려집니다.

    Added `remeasureFontCells()`, which toggles each terminal's `fontSize` (the
    same path Ctrl +/- uses) to force xterm to re-measure the cell, then clears
    the texture atlas and refits. It now runs on `document.fonts.ready` **and**
    again after session restore settles, so the startup session is corrected.

- **Pane status-bar name shown twice / 패인 상태바 이름 중복.** 폴더명으로 연 세션은
  라벨과 작업폴더 칩이 같은 이름이라 두 번 표시됐습니다(`Mymux   Mymux`). 칩이 라벨과
  같으면 비워서 숨기되(`.pane-cwd:empty`), `cd`로 다른 폴더에 가면 다시 나타나 위치
  추적은 유지합니다.

  The pane status bar repeated the folder name (label + cwd chip) for
  folder-named sessions; the chip is now blanked/hidden when it equals the label,
  and reappears after you `cd` somewhere with a different name.

- **Terminal focus stolen by background apps / 백그라운드 앱에 터미널 포커스 뺏김.** 일부
  보안 프로그램(예: WIZVERA Veraport)이 수 초마다 핸들러 창을 띄워 OS 포커스를 가로채면
  터미널 커서가 비활성(hollow)이 됐습니다. 창이 포커스를 되찾는 즉시 활성 패인을 복원하고,
  xterm이 포커스를 다시 인식하도록 textarea를 bounce 합니다. (다른 입력/패인으로 의도
  이동한 경우는 존중. 근본 원인이 외부 앱이면 그 앱을 끄는 것이 정석.)

  When a background app (e.g. WIZVERA Veraport's handler, popping every ~7s)
  briefly steals OS focus, the terminal cursor went hollow. Focus is now restored
  on window refocus, bouncing the textarea so xterm re-registers it; deliberate
  moves to another input/pane are respected.

### Notes / 참고
- v0.1.8에서 시도한 불필요한 `ESC[1;1R` 커서 위치 보고 제거는 **실제 원인이 아니었습니다**
  (헛다리). 0.1.7·0.1.8에서 동일한 증상이 났던 이유가 바로 위의 stale 셀 메트릭이며,
  이번 릴리즈에서 근본 원인을 수정했습니다.

  The v0.1.8 change (removing an unsolicited `ESC[1;1R` cursor report) addressed a
  red herring — the misalignment persisted on both 0.1.7 and 0.1.8 because the
  real cause was the stale cell metric above, now fixed.

---

## Earlier releases / 이전 릴리즈
See the commit history and [GitHub Releases](https://github.com/ChoiGyber/Mymux/releases)
for v0.1.8 and earlier.
v0.1.8 이하의 변경 내역은 커밋 기록과 GitHub Releases를 참고하세요.
## v0.1.47 — 2026-07-30

- Add selectable Deepgram and local faster-whisper voice input.
- Store Deepgram API keys with Windows DPAPI and use short-lived tokens.
- Add microphone icon and Ctrl+Space push-to-talk input.
