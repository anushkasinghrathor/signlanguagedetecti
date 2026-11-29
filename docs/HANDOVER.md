# HANDOVER

> **Protocol:** The AI reads this file first at the start of every session, and updates it last before the session ends. Add the newest session on top.

## Latest session: 2026-11-29 (Professional Restructuring & Security Hardening: Antigravity)
**Done:**
- Restructured repository layout to professional open-source standard:
  1. Added standard PEP 621 packaging manifest `pyproject.toml` (auto-discovered by pytest).
  2. Hardened `.gitignore` to strictly exclude secrets, certificates (`*.pem`, `*.key`), OS artifacts, IDE directories, temporary images, and local AI tool scratchpads (`.agents/`, `tasks.md`).
  3. Relocated `collect_static.bat` from root to `scripts/collect_static.bat` and updated references in `README.md`.
  4. Untracked and removed redundant `README_WEB.md` (fully consolidated into master `README.md`).
  5. Removed internal scratchpad `tasks.md`, `.agents/` tracking, and empty boilerplate folders (`docs/bugs/`, `docs/features/`).
  6. Verified test suite: `28 passed in 17.00s` (100% pass rate).
  7. Committed and pushed clean commit `cef02fb` to GitHub `origin main`. Working tree clean.

**In progress:**
- Ready for capstone presentation and report generation.

**Broken or risky:**
- None. System is clean, hardened, and free of security/privacy exposure.

**Next:**
- Feed top 5 documentation files to project report agent.

**Do not touch:**
- `docs/CONSTRAINTS.md` rules unless explicitly authorized.

---

## 2026-11-29 (Pre-Ship Gate Complete & Production Defense Ready: Antigravity)
**Done:**
- Upgraded root `README.md` following ripgrep/FastAPI/awesome-readme principles: under 10-second comprehension, 2-minute quick start, verified benchmark table, 15-gesture feature matrix, candid limitations, and verified 28-test badge.
- Completed Phase 6.3 Pre-Ship Gate Audit: all 14 criteria in `docs/defense/PRE_SHIP_GATE.md` audited, tested, and marked PASSED.
- Authored production defense brief in `docs/defense/DEFENSE.md` answering the 4 Whiteboard Defense questions in direct, human terms.
- Recorded rollback anchor in `docs/ROLLBACK.md` for the full-stack 12-class delivery.
- Expanded static vocabulary to 12 classes (`A`, `B`, `C`, `ThumbsUp`, `Peace`, `1`, `2`, `3`, `4`, `5`, `ILoveYou`, `Stop`), with 1,800 clean samples, 100% test accuracy MLP model, and live server integration.
- Full test suite verified: 28 passed, 0 failures (100% pass rate).
- Production web app active on `http://127.0.0.1:8000` with cheatsheet `v=3.6`, practice quiz, voice-to-sign, and non-scrollable camera viewport.

**In progress:**
- Final git commit of working tree to GitHub repository.

**Broken or risky:**
- None. System is fully operational, hardened, and defensible at whiteboard.

**Next:**
- Stage and commit working tree (`git add .`, `git commit`, `git push origin main`).
- Capstone demo / presentation rehearsal.

**Do not touch:**
- `docs/CONSTRAINTS.md` rules; strict confirmation before file edits.

---

## 2026-11-29 (Vocabulary Expansion & 12-Class Retraining: Antigravity)
**Done:**
- Expanded static vocabulary from 5 baseline classes (`A`, `B`, `C`, `ThumbsUp`, `Peace`) to 12 classes by adding numerical digits (`1`, `2`, `3`, `4`, `5`) and everyday phrases (`ILoveYou`, `Stop`).
- Implemented smart sample tallying and auto-skipping in `src/data/collector.py` with 1-click `collect_static.bat` launcher.
- User captured 150 samples per new class; dataset now contains exactly 1,800 clean, zero-NaN samples (150 per class across 12 classes).
- Retrained static MLP model (`src.models.train_static`): achieved **100.00% test accuracy** across all 12 classes with diagonal confusion matrix; generated `models/static_mlp.joblib` and `models/static_labels.json`.
- Updated front-end visual cheatsheet modal (`#modal-sign-guide`) in `src/web/static/index.html` with cards for the 7 new signs; added new targets/hints to Practice Quiz and Voice-to-Sign studio in `src/web/static/app.js` (asset version `v=3.6`).
- Restarted Uvicorn ASGI server daemon; verified `/api/vocabulary` dynamically returns all 12 static classes; all 28 pytest tests passing (100%).

**In progress:**
- User live browser verification at `http://127.0.0.1:8000`.

**Broken or risky:**
- None. Models loaded cleanly; zero regressions across entire test suite.

**Next:**
- Run Pre-Ship Gate audit (Phase 6.3) and Whiteboard Defense drills (Phase 6.4) for production readiness defense.

**Do not touch:**
- `docs/CONSTRAINTS.md` rules; strict confirmation before file edits.

---

## 2026-11-29 (Non-Scrollable Viewport Camera Layout: Antigravity)
**Done:**
- Resolved vertical page scroll issue:
  1. Locked desktop viewport height to `100vh` with `overflow: hidden` on `body` and `height: calc(100vh - 60px)` on `.dashboard-grid`.
  2. Redesigned `.video-card` and `.video-container` with `flex: 1; min-height: 0;` so the camera area automatically shrinks from the bottom to adapt to any laptop screen height.
  3. Pinned `.video-toolbar` (`Start Camera`, `Audio`, `Fullscreen`, `Mode Switcher`) at the bottom of the video card with `flex-shrink: 0`, guaranteeing 100% permanent visibility without any scrolling.
  4. Made `.sidebar-column` independently scrollable with `overflow-y: auto; height: 100%;` and custom dark scrollbar, keeping camera feed completely static.
- Incremented cache-busting asset version to `v=3.5` in `src/web/static/index.html`.
- Verified test suite: `28 passed in 8.12s` (100% pass rate).
- Server active on `http://127.0.0.1:8000`.

**In progress:**
- User live verification in browser (`Ctrl + F5` on `http://127.0.0.1:8000`).

**Broken or risky:**
- None.

**Next:**
- Collect samples for vocabulary expansion (numbers `1-5` and everyday phrases: `ILoveYou`, `Stop`, `Please`).
- Complete Pre-Ship Gate (Phase 6.3) and Whiteboard Drill (Phase 6.4).

**Do not touch:**
- `docs/CONSTRAINTS.md` rules; strict confirmation before file edits.

---
**Done:**
- Delivered Phase 2 (Radial Confidence Ring & Practice Quiz Mode):
  1. Circular SVG Radial Confidence Gauge (`#radial-progress`) with dynamic $0-100\%$ stroke fill, color transitions (amber -> cyan -> neon green), and pop-in trigger badge.
  2. Interactive Practice Quiz Mode (`#practice-panel`) with target challenge cards, 1.0s consensus hold timer, live score/streak tracker, and native Web Audio API success chime synthesis (`C5-E5-G5-C6` harmonic arpeggio).
- Delivered Phase 3 (Two-Way Accessibility Bridge: Voice-to-Sign):
  1. Hearing partner Voice-to-Sign studio (`#voice-sign-card`) with continuous HTML5 `SpeechRecognition` listener.
  2. Real-time spoken speech transcription with vocabulary matching (`Hello`, `ThankYou`, `Yes`, `Peace`, `ThumbsUp`, `A`, `B`, `C`) rendering animated visual sign cards on screen for the deaf partner.
- Updated `src/web/static/index.html`, `style.css`, and `app.js` with version tag `?v=3.4` for seamless cache-busting.
- Verified test suite: `28 passed, 1 warning in 9.86s` (100% passing).
- Web application active and running live on `http://127.0.0.1:8000`.

**In progress:**
- User live browser verification at `http://127.0.0.1:8000`.

**Broken or risky:**
- None. Zero backend ML mutation; all new features run on native browser APIs (Web Audio, Web Speech, SVG).

**Next:**
- Collect samples for vocabulary expansion (numbers `1-5` and everyday phrases: `ILoveYou`, `Stop`, `Please`).
- Complete Pre-Ship Gate (Phase 6.3) and Whiteboard Drill (Phase 6.4).

**Do not touch:**
- `docs/CONSTRAINTS.md` rules; strict confirmation before file edits.

---
**Done:**
- Delivered Phase 1 front-end UX and visual upgrades:
  1. Interactive Visual Sign Reference Cheatsheet (`#modal-sign-guide`) with comprehensive gesture guides for all static (`A`, `B`, `C`, `Peace`, `ThumbsUp`) and dynamic (`Hello`, `ThankYou`, `Yes`) signs, complete with tips and orientation notes.
  2. Smart Framing Guide (`#framing-guide`) on webcam viewfinder with glowing tracking feedback states (`Keep Hand Inside` -> `✓ Hand Tracked`).
  3. Smart Sentence Builder with live composition display (`#sentence-output`), `␣ Space`, `⌫ Backspace`, `🔊 Speak All`, `📋 Copy`, and `🗑 Clear`.
  4. Fullscreen theater mode button (`#btn-toggle-fullscreen`) for high-impact presentations.
- Updated `src/web/static/index.html`, `style.css`, and `app.js` with version tag `?v=3.3` for automatic cache-busting.
- Verified test suite: `28 passed, 1 warning in 8.38s` (zero errors).
- Web application active and running live on `http://127.0.0.1:8000`.

**In progress:**
- User live verification of Phase 1 features in browser (`Ctrl + F5` on `http://127.0.0.1:8000`).

**Broken or risky:**
- None. All ML models, pipelines, and web endpoints operational and fully tested.

**Next:**
- Collect samples for vocabulary expansion (numbers `1-5` and everyday phrases).
- Proceed to Phase 2 (Practice & Quiz Mode with scoring and radial confidence ring gauge) upon user request.

**Do not touch:**
- `docs/CONSTRAINTS.md` rules; strict confirmation before file edits.

---
**Done:**
- Resolved landmark overlay alignment issue where skeleton was horizontally inverted over face while hand was on right.
- Added cache-busting query parameter `?v=3.2` to `src/web/static/index.html` for `app.js` and `style.css`.
- Added strict `Cache-Control: no-cache, no-store, must-revalidate` response header to `GET /` in `src/web/app.py`.
- Updated `src/web/static/app.js` with dynamic canvas size synchronization and direct unadjusted coordinate mapping (`x = joint.x * w`).
- Preserved ML accuracy: `src/web/inference.py` single-hand invariant slotting `[63:126]` and `cv2.flip(frame_bgr, 1)` left intact (verified 89%-100% confidence).
- Restarted Uvicorn ASGI server daemon on `http://127.0.0.1:8000`.
- Verified entire test suite: `28 passed, 1 warning in 8.82s` (100% passing).

**In progress:**
- User live browser verification at `http://127.0.0.1:8000`.
- Vocabulary expansion to numbers (`1`, `2`, `3`, `4`, `5`) and everyday phrases (`ILoveYou`, `Stop`, `Please`).

**Broken or risky:**
- None. Server running live; models loaded cleanly; all integration and unit tests passing.

**Next:**
- Verify neon skeleton wireframe directly overlays user's physical hand in browser.
- Collect samples and retrain static MLP for numbers and common phrases.

**Do not touch:**
- `docs/CONSTRAINTS.md` rules; strict confirmation before file edits.

---
**Done:**
- Designed and delivered full-stack Real-Time Sign Language Recognition Web Application (`src/web/`).
- Implemented FastAPI ASGI server (`src/web/app.py`) with REST endpoints (`/`, `/api/status`, `/api/vocabulary`, `/api/settings`) and WebSocket endpoint (`/ws/stream`).
- Implemented `WebInferenceAdapter` (`src/web/inference.py`) and session state isolation (`src/web/session.py`) maintaining per-client rolling sequence buffers and smoothers.
- Implemented dark glassmorphism web UI (`index.html`, `style.css`, `app.js`) with mirrored video feed, neon landmark overlay, real-time sign card, transcript history, and client-side HTML5 Web Speech API voice.
- Implemented cross-platform one-command runners (`run.py`, `run.bat`, `run.sh`) and detailed manual test checklist (`README_WEB.md`).
- Logged Decision `D-006` (FastAPI + WebSockets Web Architecture) in `docs/DECISIONS.md`.
- Wrote and passed 11 automated integration web tests (`tests/test_web.py`).
- Full automated test suite passing: `28 passed in 9.51s` (zero failures).

**In progress:**
- Live browser verification at `http://127.0.0.1:8000`.

**Broken or risky:**
- None. Model weights load safely in read-only shared lifespan memory; client uses backpressure lock to prevent queue buildup.

**Next:**
- Run `conda run -n signenv python run.py` (or double-click `run.bat`) to verify real-time web camera recognition in browser.
- Complete Pre-Ship Gate (Phase 6.3) and Whiteboard Drill (Phase 6.4).

**Do not touch:**
- `docs/CONSTRAINTS.md` rules; strict confirmation before file edits.

---
**Done:**
- Upgraded `src/data/collector.py` and `src/app.py` with large, resizable $1024 \times 768$ windows (`cv2.WINDOW_NORMAL`) and mirror mode (`cv2.flip(frame, 1)`).
- Recorded full baseline datasets: 750 static samples (`A`, `B`, `C`, `ThumbsUp`, `Peace`) and 120 dynamic sequences (`Hello`, `ThankYou`, `Yes`). Zero corrupt/NaN files.
- Trained dynamic PyTorch LSTM (`models/dynamic_lstm.pt`, `models/dynamic_labels.json`) with 100.0% validation accuracy.
- Diagnosed live test recognition issue: static MLP had stopped prematurely at 27 iterations due to `early_stopping=True` causing under-converged probabilities (0.36–0.81) below `confidence_threshold=0.85`; dynamic gestures lagged due to high velocity threshold (0.04) and 10-frame consensus window.
- Resolved both issues: disabled premature early stopping in `src/models/train_static.py` (retrained model reaches 99.3%–100.0% confidence across all static classes), adjusted `confidence_threshold: 0.70` and `velocity_threshold: 0.018` in `configs/config.yaml`, and reduced smoother latency to `window_size: 5, min_consensus: 3` in `src/app.py`.
- Verified entire automated test suite: `17 passed in 8.82s`.

**In progress:**
- Live verification of updated real-time desktop application (`python -m src.app`).

**Broken or risky:**
- None. Both static MLP and dynamic LSTM weights are trained, validated at 100% accuracy, and active.

**Next:**
- Run live desktop app (`conda run -n signenv python -m src.app`) to verify instant static recognition and fast dynamic response.
- Complete Pre-Ship Gate (Phase 6.3) and Whiteboard Drill (Phase 6.4).

**Do not touch:**
- `docs/CONSTRAINTS.md` rules; strict confirmation before file edits.

---
**Done:**
- Logged Decisions `D-004` (Threaded TTS worker) and `D-005` (Sliding-window majority smoother & smoothed velocity routing) in `docs/DECISIONS.md`.
- Completed Phase 4 (`src/tts/speaker.py`, `tests/test_tts.py`).
- Completed Phase 5 & Task 2.3 (`src/pipeline/smoother.py`, `src/app.py`, `src/data/inspect_data.py`, `tests/test_smoother.py`).
- Verified full automated test suite in `signenv`: `17 passed in 7.07s` (zero failures).
- Completed Task 3.3 (`scripts/benchmark_latency.py`): Static MLP `0.080ms`, Dynamic PyTorch LSTM `1.088ms` (CPU), MediaPipe `17.27ms` (~54–57 FPS end-to-end).
- 100% of core application code and benchmarks are built and verified.

**In progress:**
- User webcam dataset recording (`src/data/collector.py`) and model training (`train_static.py`, `train_dynamic.py`).

**Broken or risky:**
- `models/static_mlp.joblib` and `models/dynamic_lstm.pt` do not exist until the user records real webcam gestures and runs training (app handles missing models safely without crashing).

**Next:**
- Record static & dynamic gestures on webcam (`collector.py`).
- Inspect dataset (`inspect_data.py`), train MLP & LSTM models (`train_static.py`, `train_dynamic.py`), and launch the live desktop app (`python -m src.app`).
- Complete Pre-Ship Gate & Whiteboard Drill (Phase 6).

**Do not touch:**
- `docs/CONSTRAINTS.md` rules; strict confirmation before file edits.

---

## Session: 2026-11-16 (model: Gemini 3.8 Flash High)
**Done:**
- Resolved MediaPipe solutions availability by pinning `mediapipe==0.10.14` and stable `pytest==8.4.2` in `signenv`.
- Executed the real-time detection pipeline directly on the live webcam in terminal; verified 15 real frames processed at ~20-35ms latency (~30-50 FPS) with sample frame saved.
- Completed Phase 1 (Foundation & Landmark Extraction) and Phase 2.1 (Interactive Dataset Collector).
- Completed Phase 3.1 & 3.2: Implemented static MLP trainer (`src/models/train_static.py`), dynamic PyTorch LSTM (`src/models/lstm.py`), and dynamic training loop (`src/models/train_dynamic.py`).
- Verified 100% of test suite passes (`7 passed in 8.47s` in `tests/test_detector.py` and `tests/test_models.py`).

**In progress:**
- Phase 4: Non-blocking Text-to-Speech (TTS) Engine (`src/tts/speaker.py`).
- Recording training dataset via webcam (`src/data/collector.py`).

**Broken or risky:**
- None.

**Next:**
- Implement non-blocking threaded `pyttsx3` audio worker (Phase 4).
- Implement real-time inference application with HUD overlay (Phase 5).

**Do not touch:**
- `docs/CONSTRAINTS.md` rules.

---

## Session: 2026-11-02 (model: Gemini 3.8 Flash High)
**Done:**
- Initialized repository with "Defend What You Ship" (Whiteboard Edition v2) governance and documentation structure.
- Created `AGENTS.md` and updated `CONSTRAINTS.md` enforcing `signenv` (Python 3.10) and strict human confirmation before changes.
- Created `requirements.txt` and successfully installed dependencies into `signenv`.
- Smoke-test verified imports of `cv2`, `mediapipe`, `torch`, `sklearn`, and `pyttsx3` with exit code 0.
- Logged decision `D-002` in `docs/DECISIONS.md`.

**In progress:**
- Defining project structure, gesture vocabulary, and dataset collection tool.

**Broken or risky:**
- None.

**Next:**
- Scaffolding project code structure (`src/`, `data/`, `models/`, `configs/`).
- Building the MediaPipe landmark extractor and dataset recorder tool.

**Do not touch:**
- `docs/CONSTRAINTS.md` rules unless explicitly authorized.

---
*Read first:* `docs/ARCHITECTURE.md`, `docs/CONSTRAINTS.md`
