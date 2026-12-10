# Mymux 음성 엔진 (Mymux Voice) 설계

작성일: 2026-12-10 · 관련 저장소: `ChoiGyber/Mymux`, `ChoiGyber/MyTel`

## 1. 의도

mytel(F8을 누른 채 말하면 포커스된 CLI에 문장을 입력하는 로컬 받아쓰기 프로그램)은 지금 Mymux와 함께 잘 동작한다. 사용자는 이것을 **Mymux와 같은 서비스에서 제공하는 기능처럼** 보이게 하려고 한다.

- mytel은 CUDA 런타임을 포함하면 약 720MB이므로 Mymux 설치 파일에 넣지 않는다. **별도로 설치하는 "Mymux 음성 엔진"** 으로 배포한다.
- 이 엔진은 **단독으로도** 설치하고 사용할 수 있어야 한다(Mymux 없이 F8 받아쓰기).
- Mymux의 마이크 버튼(패인 버튼, Ctrl+Space, 🎙 팝오버의 녹음 버튼)은 이 엔진으로 인식한다.
- Mymux 안에 있던 **기존 음성 설치 기능은 삭제**한다.
- Windows뿐 아니라 **macOS용 엔진 설치 파일도 만든다.**

## 2. 목표 / 비목표 / 실패 조건

목표
- Windows용 `Mymux-Voice-Setup-<ver>-x64.exe`, macOS(Apple Silicon)용 `Mymux-Voice-<ver>-arm64.pkg`를 만든다.
- 엔진만 설치해도 F8 받아쓰기와 하단 파형 창이 동작한다(현재 mytel 기능 유지).
- Mymux는 설치된 엔진을 자동으로 찾아 마이크 버튼의 인식에 사용한다.
- 이름, 아이콘, 파형 창 색상, 설치 화면 문구가 Mymux 브랜드로 통일된다.

비목표
- Mymux 설치 파일에 엔진을 포함하지 않는다.
- 인식 엔진을 상주 서버로 바꾸지 않는다(호출할 때마다 프로세스를 띄우는 현재 방식 유지).
- 마이크 버튼이 mytel 프로세스를 원격 조작하는 방식(접근 B)은 만들지 않는다.
- Intel Mac용 엔진은 만들지 않는다(1차 범위는 Apple Silicon).

실패 조건(동작해도 실패로 본다)
- 패인 버튼으로 녹음한 문장이 포커스된 다른 패인이나 다른 창에 들어간다.
- 엔진을 설치했는데도 Mymux가 "설치되지 않음"으로 표시하거나, 사용자가 실행 파일 경로를 직접 골라야 한다.
- 기존 Mytel 0.1.x 사용자가 업데이트하면 설정(마이크, 단축키)이 사라지거나 두 벌이 설치된다.
- 엔진 설치 파일이 "Mytel"이라는 이름을 화면에 남긴다.

## 3. 현재 구조

Mymux (`crates/mycli-desktop`)
- `frontend/app.js`의 `setupVoiceInput()`: WebView에서 `getUserMedia` + `MediaRecorder`로 녹음하고, 패인 버튼 캔버스에 입력 레벨 막대를 그리며, 3초 침묵 시 자동 정지(패인 버튼만)하고, 최대 2분에서 멈춘다. 녹음은 `blobToWav16k`로 16kHz 모노 WAV로 바꾼 뒤 `invoke("voice_transcribe_local", { audioBase64, mode, runnerPath, model, language })`를 호출하고, 결과를 녹음을 시작한 패인에 `term.paste(text)`로 붙여넣는다(Enter 없음).
- `src/voice.rs`: `voice_transcribe_local`은 `mode`가 `standalone`이면 Faster-Whisper-XXL 실행 파일을, `python`이면 번들된 `resources/whisper_wrapper.py`를 지정된 Python으로 실행한다. 그 밖에 `voice_check_local`, `voice_pick_runner`, `voice_setup_local`(Python 내려받기 → venv → pip → faster-whisper 설치 → 모델 사전 다운로드), `voice_managed_status`가 있다. `main.rs`에 다섯 명령이 등록되어 있다.
- `frontend/index.html`의 `#voice-popover`: 모델/언어 선택, ⚡ 자동 설치, 수동 설치 안내(단독 실행 파일 / Python), 실행 파일 경로와 찾아보기, 설치 확인, Ctrl+Space 체크박스, 녹음 버튼, 상태 문구.
- `tauri.conf.json`, `tauri.windows.conf.json`의 resources에 `whisper_wrapper.py`가 있다.
- 검사 스크립트: `scripts/check-voice-buttons.mjs`, `scripts/check-whisper-wrapper.py`, `scripts/terminal-harness/voice-*.mjs`.

mytel (`D:\project\mytel`, `ChoiGyber/MyTel`)
- `mytel/asr.py`의 `Recognizer`: Windows에서 cuBLAS DLL 경로를 PATH에 넣고 faster-whisper(CUDA는 `turbo`, CPU는 `small` INT8)를, Apple Silicon에서는 mlx-whisper(`whisper-large-v3-turbo`)를 쓴다.
- `mytel/cli.py`: 전역 키(F8 등) → 녹음 → 인식 → `target.send_line`으로 포커스 창에 입력. `--settings settings.ini`를 읽는다.
- `overlay_win.py`, `overlay_mac.py`: 화면 하단 파형 창. 창 제목은 "Mytel 음성 입력".
- `packaging/build-runtime.ps1`(임베디드 CPython 3.12.10 + 의존성), `packaging/mytel.iss`(Inno Setup, `AppId=Mytel.LocalDictation`, 설치 위치 `{localappdata}\Programs\Mytel`), `update-0.1.2.iss`.
- macOS용 설치 파일은 없다(venv에서 직접 실행).

## 4. 접근 방식

| 접근 | 내용 | 장단점 |
|---|---|---|
| **A. 녹음은 Mymux, 인식은 엔진 (선택)** | 녹음·막대 그래프·자동 정지·패인 붙여넣기는 그대로 두고, 인식만 설치된 엔진의 Python으로 실행한다. | 포커스와 무관하게 정확한 패인에 입력된다. 바뀌는 코드가 가장 적다. 엔진이 실행 중일 필요가 없다. |
| B. 마이크 버튼이 mytel을 원격 조작 | 버튼이 실행 중인 mytel에 시작/정지 신호를 보내고, mytel이 파형 창을 띄우고 키 입력으로 보낸다. | F8과 화면이 같아지지만, mytel 상주가 필요하고 포커스가 정확해야 하며 프로세스 간 통신을 새로 만들어야 한다. |
| C. Mymux 설치 파일에 엔진 포함 | 한 번에 설치된다. | 용량(약 720MB) 때문에 사용자가 거절했다. |

사용자가 A를 선택했다.

## 5. 설계

### 5.1 엔진과 Mymux 사이의 약속(계약)

엔진 설치 파일은 설치를 마치면 **엔진 정보 파일**을 고정된 위치에 쓴다. Mymux는 이 파일만 읽는다.

- Windows: `%LOCALAPPDATA%\Mymux Voice\engine.json`
- macOS: `~/Library/Application Support/Mymux Voice/engine.json`

```json
{
  "schema": 1,
  "version": "0.2.0",
  "python": "C:\\Users\\<user>\\AppData\\Local\\Programs\\Mymux Voice\\runtime\\python.exe",
  "device": "cuda"
}
```

- `python`: 엔진에 포함된 인터프리터의 절대 경로. 사용자가 설치 폴더를 바꿔도 이 값이 따라간다.
- `device`: 설치할 때 고른 기본 장치(`cuda`, `cpu`, `mlx`). 표시용이며 실제 선택은 엔진이 한다.
- 제거 프로그램은 이 파일을 지운다.

인식 호출 규약(엔진에 새로 추가하는 진입점):

```
<python> -B -m mytel.transcribe <input.wav> --model <name|auto> --language <ko|en|auto|...>
<python> -B -m mytel.transcribe --version
<python> -B -m mytel.transcribe --prefetch --model <name|auto>
```

- 입력은 16kHz 모노 16비트 WAV이다(Mymux가 이미 만드는 형식).
- 표준 출력에는 인식된 문장만 UTF-8로 쓴다. 실패하면 0이 아닌 종료 코드와 함께 표준 오류에 한국어 원인을 쓴다.
- `--model auto`는 `Recognizer`의 기본값(CUDA는 `turbo`, CPU는 `small`, Apple Silicon은 `mlx-community/whisper-large-v3-turbo`)을 쓴다.
- `--version`은 엔진 버전, 장치, 기본 모델을 한 줄로 출력한다(Mymux "설치 확인" 표시용).
- 내부적으로 `Recognizer`를 그대로 사용하므로 cuBLAS 경로 처리와 MLX 분기가 F8 경로와 같다.

### 5.2 mytel(엔진) 변경 — `ChoiGyber/MyTel`

1. `mytel/transcribe.py` 추가: 위 규약을 구현한다. WAV를 `wave` + numpy로 읽어 `Recognizer.transcribe`에 넘긴다. Windows에서 pythonw/python 어느 쪽으로 실행해도 표준 출력이 UTF-8이 되게 한다. CUDA 라이브러리 오류가 나면 CPU로 한 번 다시 시도한다(Mymux의 `whisper_wrapper.py`가 하던 처리).
2. 브랜드 변경: 표시 이름을 **Mymux Voice**(한국어 화면에서는 "Mymux 음성 엔진")로 바꾼다. 파형 창 제목, 실행 오류 메시지 상자 제목, CLI 안내 문구, README가 대상이다. 파이썬 패키지 이름 `mytel`과 저장소 이름은 그대로 둔다(내부 식별자).
3. 파형 창 색상을 Mymux 다크 테마(`--bg: #15161a`, 기본 강조색)에 맞춘다. 상태(녹음/인식/전송/없음/오류) 구성은 유지한다.
4. Windows 설치 파일(`packaging/mytel.iss` → `packaging/mymux-voice.iss`):
   - `AppId`는 기존 `Mytel.LocalDictation`을 유지해 0.1.x 설치본을 그 자리에서 업그레이드한다. `AppName=Mymux Voice`, `OutputBaseFilename=Mymux-Voice-Setup-<ver>-x64`.
   - 새로 설치할 때 기본 위치는 `{localappdata}\Programs\Mymux Voice`. 기존 설치가 있으면 Inno Setup이 이전 폴더를 그대로 사용한다.
   - 시작 메뉴/바탕 화면/시작 프로그램 바로 가기 이름은 "Mymux Voice". 업그레이드 시 옛 "Mytel" 바로 가기를 지운다.
   - Mymux 아이콘(`crates/mycli-desktop/icons`의 ico)을 설치 파일과 바로 가기에 쓴다.
   - 설치 마지막 단계에서 `engine.json`을 쓰고, 제거할 때 지운다.
   - 기존 설치 화면의 선택 항목(엔진, 모델, 언어, 녹음 키, 마이크, Enter 전송, 파형 창, 바로 가기, 로그인 시 실행)은 유지한다. `settings.ini` 형식도 유지한다.
5. macOS 설치 파일(`packaging/macos/`):
   - python-build-standalone의 CPython 3.12 `aarch64-apple-darwin` install_only 배포본에 mytel과 의존성(mlx-whisper 포함)을 설치해 런타임을 만든다.
   - 이것을 `Mymux Voice.app`(실행 파일은 런타임 Python으로 `-m mytel --settings ...`를 실행하는 작은 실행기)으로 감싸고, `pkgbuild`/`productbuild`로 `/Applications`에 설치하는 `.pkg`를 만든다.
   - 손쉬운 사용·입력 모니터링·마이크 권한은 `Mymux Voice.app`에 부여된다. 첫 실행 시 권한이 없으면 시스템 설정의 해당 화면을 여는 안내를 띄운다.
   - postinstall 스크립트가 `~/Library/Application Support/Mymux Voice/engine.json`과 기본 `settings.ini`를 쓴다.
   - 빌드는 GitHub Actions `macos-14`(arm64) 러너에서 한다. 서명/공증은 Mymux mac 빌드가 쓰는 방식과 같은 수준으로 맞춘다(builder 확인 사항).
6. 배포: 설치 파일은 `ChoiGyber/MyTel` 저장소의 GitHub Release 자산으로 올린다. Mymux는 `https://github.com/ChoiGyber/MyTel/releases/latest` 링크를 연다. 실제 업로드와 저장소 공개 여부는 사용자가 결정한다.

### 5.3 Mymux 변경 — `ChoiGyber/Mymux`

삭제
- `voice.rs`: `voice_setup_local`, `voice_managed_status`, `voice_pick_runner`, `voice_check_local`과 이에 딸린 Python 내려받기·venv·pip·모델 기록·`LocalMode`(standalone/python) 코드. `main.rs`의 명령 등록에서도 뺀다.
- `resources/whisper_wrapper.py`와 두 `tauri*.conf.json`의 resources 항목, `scripts/check-whisper-wrapper.py`, 루트의 `faster-whisper.spec`.
- `index.html`의 ⚡ 자동 설치 영역, 수동 설치 안내(단독 실행 파일/Python), 실행 파일 경로와 찾아보기, `voice-pip-run`, 해당 CSS.
- `app.js`의 자동 설치·관리 상태·실행 파일 선택 로직과 `mymux.voice.localMode`, `mymux.voice.runner.*` 저장 값(시작 시 한 번 지운다).

추가/변경
- `voice.rs`
  - `voice_engine_status() -> Option<EngineStatus>`: `engine.json`을 읽고 `python` 파일이 존재하면 `{ version, python, device }`를 돌려준다. 없거나 깨졌으면 `None`.
  - `voice_engine_check() -> Result<String, String>`: `<python> -B -m mytel.transcribe --version`을 실행해 결과 문자열을 돌려준다.
  - `voice_transcribe_local(audio_base64, model, language)`: 인자에서 `mode`, `runner_path`를 없앤다. 엔진 정보 파일에서 Python 경로를 읽어 5.1 규약대로 실행한다. 기존의 크기 제한, 임시 폴더, 녹음 길이·모델에 따른 시간 제한, 콘솔 창 숨김, 표준 오류 전달은 유지한다. Python 경로는 프론트엔드에서 받지 않는다(임의 실행 방지).
  - Linux에서는 `voice_engine_status`가 항상 `None`을 돌려주고, 프론트엔드는 음성 UI 전체를 숨긴다(8절). 명령 등록은 OS와 관계없이 같게 둔다.
- `index.html` `#voice-popover`
  - 엔진 상태 줄: "✅ Mymux 음성 엔진 0.2.0 · CUDA" 또는 "엔진이 설치되지 않았습니다" + [엔진 내려받기 ↗] 버튼(+ 용량 안내 "약 720MB, Mymux와 별도 설치") + [다시 확인] 버튼.
  - 모델 선택: `자동(엔진 기본값)`을 첫 항목이자 기본값으로 추가하고, 기존 모델 목록은 유지한다.
  - 언어, Ctrl+Space 체크박스, 녹음 버튼, 상태 문구는 유지한다.
- `app.js`
  - `engineProblem()`은 엔진 상태만 본다. 엔진이 없으면 녹음 전에 "Mymux 음성 엔진이 설치되지 않았습니다. 🎙 에서 [엔진 내려받기]를 눌러 설치하세요."를 표시한다.
  - 팝오버를 열 때, 그리고 창이 포커스를 다시 얻을 때 `voice_engine_status`를 다시 읽어, 엔진을 설치하고 돌아오면 재시작 없이 바로 쓸 수 있게 한다.
  - 🎙 버튼의 빨간 점(`not-ready`)은 "설정 창을 연 적이 있고 엔진이 없음"일 때 표시한다.
  - 녹음, 막대 그래프, 침묵 자동 정지, 최대 길이, 패인 붙여넣기 로직은 바꾸지 않는다.
- 검사: `scripts/check-voice-buttons.mjs`는 그대로 통과해야 한다. `scripts/terminal-harness/voice-settings.mjs`를 새 팝오버에 맞게 고친다. `voice.rs`에 엔진 정보 파일 파싱 단위 테스트를 추가한다.
- `CHANGELOG.md`에 변경 사항(기존 자동 설치 제거, 엔진 별도 설치로 전환, 이미 자동 설치로 받은 `%APPDATA%`/앱 데이터의 Python 런타임 폴더는 지워도 된다는 안내)을 적는다.

### 5.4 F8과 마이크 버튼의 공존

엔진이 실행 중(F8 대기)이고 Mymux 패인 버튼으로도 녹음하면 마이크를 두 프로세스가 동시에 열 수 있다. Windows와 macOS 모두 공유 모드 입력을 허용하므로 둘 다 동작한다. F8로 Mymux 패인에 말하면 지금처럼 키 입력으로 들어가고, 패인 버튼은 붙여넣기로 들어간다. 별도 조정은 하지 않는다.

### 5.5 검토에서 보완한 사항 (설계자 결정)

- **macOS 모델 이름**: `mytel.transcribe`가 Mymux의 faster-whisper 모델 이름을 mlx-community 저장소로 바꿔 준다(`tiny`→`mlx-community/whisper-tiny-mlx`, `small`→`whisper-small-mlx`, `medium`→`whisper-medium-mlx`, `large-v3`→`whisper-large-v3-mlx`, `turbo`/`auto`→`whisper-large-v3-turbo`). 대응하지 않는 이름은 오류로 돌려준다.
- **모델 미리 받기**: 엔진 설치 파일(Windows 설치 마지막 단계, macOS postinstall)이 기본 모델을 `--prefetch`로 미리 받는다. Mymux는 🎙에서 모델을 바꾸면 `--prefetch`를 실행하고, 끝날 때까지 상태 문구에 "모델 내려받는 중…"을 표시하며 녹음 버튼을 막는다(진행 막대는 두지 않는다).
- **설치 장치 설정 반영**: `mytel.transcribe`는 엔진 폴더의 `settings.ini`에서 `device`를 읽어, 설치할 때 CPU를 고른 사용자에게 CUDA를 먼저 시도하지 않는다.
- **macOS 엔진 설정**: 1차 범위에서는 설정 화면을 만들지 않는다. 기본값(F8, 기본 마이크, Enter 전송, 파형 창)으로 설치하고, 바꾸는 방법(`settings.ini` 편집)을 README에 적는다.
- **업그레이드 화면**: 기존 설치를 업그레이드할 때는 폴더 선택 화면을 건너뛰어 옛 "Mytel" 경로가 보이지 않게 한다.

## 6. 사용자 결정 사항 (대화에서 확정)

- 접근 A를 사용한다.
- Mymux의 기존 음성 설치 기능은 삭제한다.
- 엔진은 Mymux와 별도로, 단독으로도 설치할 수 있어야 한다(용량 때문).
- macOS용 엔진도 이번에 만든다.

## 7. 설계자가 정한 사항 (검토 가능)

- 제품 이름 "Mymux Voice"/"Mymux 음성 엔진", 정보 파일 위치와 형식, `mytel.transcribe` 진입점.
- 기존 Mytel 설치본은 같은 AppId로 업그레이드한다.
- 배포는 MyTel 저장소 Release에서 한다.
- 모델 선택의 기본값을 "자동"으로 바꾼다.
- macOS 엔진은 Apple Silicon만 지원한다.

## 8. 추가 결정

- **Linux (사용자 결정)**: Linux판 Mymux에서는 음성 입력을 숨긴다. 패인 마이크 버튼, 🎙 버튼과 팝오버, Ctrl+Space 단축키를 표시하거나 등록하지 않는다. 기존 설치 기능은 모든 OS에서 삭제한다.
- **macOS 서명 (설계자 결정, 사용자 미확정)**: Mymux mac 빌드와 같은 ad-hoc 서명으로 만들고 공증하지 않는다. 설치 허용 방법과 업데이트 후 권한을 다시 켜는 방법을 첫 실행 안내와 README에 적는다. Developer ID가 생기면 서명·공증 단계를 추가한다.

## 9. builder에게 맡기는 사항

- `mytel.transcribe`의 세부 오류 문구, 파형 창의 정확한 색상 값.
- macOS `.app` 실행기 구현 방식(셸 스크립트 또는 작은 C 실행기)과 권한 안내 UI.
- GitHub Actions 워크플로 구성.
