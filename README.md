# Real-Time Sign Language Recognition & Assistive Studio

[![Python 3.10](https://img.shields.io/badge/python-3.10-blue.svg)](https://www.python.org/downloads/release/python-3100/)
[![Tests Passing](https://img.shields.io/badge/tests-28%20passed-brightgreen.svg)]()
[![FastAPI + WebSockets](https://img.shields.io/badge/backend-FastAPI%20%2B%20WebSockets-009688.svg)](https://fastapi.tiangolo.com/)
[![Throughput: 40+ FPS](https://img.shields.io/badge/performance-40%2B%20FPS%20(CPU)-success.svg)]()
[![Methodology: Defend What You Ship](https://img.shields.io/badge/methodology-Defend%20What%20You%20Ship%20v2-orange.svg)](docs/defense/DEFENSE.md)

> **Real-time sign language recognition and two-way assistive communication platform translating 15 gestures into text and speech at 40+ FPS using MediaPipe, PyTorch, and FastAPI.**

---

## What It Is & Problem Solved

Communication between deaf or hard-of-hearing individuals and hearing partners often suffers from high friction, requiring cumbersome typing, costly cloud translation APIs, or bulky specialized sensory gloves. 

This project delivers a **100% offline, zero-install, real-time sign language recognition platform** that runs directly in any modern browser on standard laptop hardware. It extracts 126-D scale- and translation-invariant 3D hand landmarks via MediaPipe, automatically routes stillness vs. motion between a high-speed Multi-Layer Perceptron (MLP) and a 2-layer PyTorch LSTM, and stabilizes predictions through a sliding-window consensus smoother. It features an interactive single-page dashboard with a non-scrollable camera HUD, SVG radial confidence ring, smart viewfinder framing guide, practice quiz mode, and a two-way voice-to-sign visual bridge.

Developed based on the project synopsis by **Kriti Pandey** and **Anushka Singh**, engineered under the **Defend What You Ship (Whiteboard Edition v2)** methodology.

---

## System Architecture

```text
[ Client Webcam (Browser) ] (320x240 @ 30 FPS / JPEG quality 0.65)
              │
              ▼ WebSocket Stream (/ws/stream)
[ FastAPI ASGI Server ] (Uvicorn event loop)
              │
              ▼ cv2.flip(frame_bgr, 1) (Matches training mirror distribution)
[ MediaPipe Hands ] (21 3D joint landmarks per hand)
              │
              ▼ Single-Hand Invariant Slotting: feature_vector[63:126] = norm_pts
[ Coordinate Normalizer ] (Wrist-relative centering + Euclidean scale division)
              │
              ▼ Velocity-Based Auto Router (5-frame smoothed velocity vs. 0.018 threshold)
              ├──────────────────────────────────┐
              ▼                                  ▼
     [ Stationary Pose ]                 [ Dynamic Motion ]
   Scikit-Learn MLP (128->64)         PyTorch 2-Layer LSTM (128 H)
   12 Static Signs (100% Acc)         30-Frame Sequence (100% Acc)
              │                                  │
              └─────────────────┬────────────────┘
                                │
                                ▼
[ 10-Frame Majority Consensus Smoother ] (tau >= 0.85, 6/10 consensus agreement)
                                │
                                ▼ JSON Message
[ Browser Frontend Assistive Studio ]
  - SVG Radial Confidence Ring Gauge (0-100% dynamic color stroke)
  - Smart Framing Guide HUD (Viewfinder alignment)
  - Smart Sentence Builder (Space, Backspace, Speak All, Copy, Clear)
  - Native Web Audio Chimes (Harmonic C5-E5-G5-C6 arpeggio)
  - Native Web Speech API (Offline TTS speech + STT Voice-to-Sign)
```

---

## Quick Start (Under 2 Minutes)

### 1. Environment Setup
Clone the repository and activate the dedicated `signenv` Conda environment:
```powershell
conda activate signenv
pip install -r requirements.txt
```

### 2. Verify System Health (Automated Tests)
Run the 28-test verification suite to validate mathematical invariants, models, and endpoints:
```powershell
conda run -n signenv python -m pytest tests/ -v
```
*Expected output:*
```text
tests/test_detector.py::... PASSED
tests/test_models.py::... PASSED
tests/test_smoother.py::... PASSED
tests/test_tts.py::... PASSED
tests/test_web.py::... PASSED
======================== 28 passed, 1 warning in 7.56s ========================
```

### 3. Launch the Live Web Application
Launch the server with the 1-click launcher (automatically opens `http://127.0.0.1:8000` in your default browser):

**On Windows:**
```powershell
run.bat
```
*(Or cross-platform via Python: `conda run -n signenv python run.py`)*

*Expected terminal output:*
```text
=================================================================
 SIGN LANGUAGE RECOGNITION — REAL-TIME WEB APPLICATION
=================================================================
 Server URL: http://127.0.0.1:8000
 Press CTRL+C to stop the application gracefully.
=================================================================
INFO:     Started server process [Uvicorn]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
[+] Opening browser at: http://127.0.0.1:8000
```

Click **"Start Camera"** on the dashboard to start real-time recognition!

---

## Supported Vocabulary (15 Signs)

| Category | Gestures Recognized | Engine & Input Shape | Accuracy |
|---|---|---|---|
| **Static Numbers** | `1`, `2`, `3`, `4`, `5` | Scikit-learn MLP `(126,)` | **100.00%** |
| **Static Alphabet** | `A`, `B`, `C` | Scikit-learn MLP `(126,)` | **100.00%** |
| **Static Phrases** | `ThumbsUp` 👍, `Peace` ✌️, `ILoveYou` 🤟, `Stop` 🛑 | Scikit-learn MLP `(126,)` | **100.00%** |
| **Dynamic Gestures** | `Hello` 👋, `ThankYou` 🙏, `Yes` ✊ | PyTorch 2-Layer LSTM `(30, 126)` | **100.00%** |

---

## Key Features

1. **Non-Scrollable Viewport & Responsive Camera HUD:**
   The entire dashboard fits comfortably inside 100% of any laptop screen (`100vh`) without page scrolling. The camera view auto-shrinks from the bottom on smaller displays, keeping all action buttons permanently pinned and visible.
2. **Radial Confidence Ring & Smart Framing Guide:**
   Circular SVG gauge with dynamic color shifting (Amber $\rightarrow$ Cyan $\rightarrow$ Neon Green) and live consensus hold feedback. Viewfinder guides you with visual tracking cues (`Keep Hand Inside` $\to$ `✓ Hand Tracked`).
3. **Interactive Sentence Builder:**
   Accumulates recognized signs into composed sentences with controls for `␣ Space`, `⌫ Backspace`, `🔊 Speak All`, `📋 Copy`, and `🗑 Clear`.
4. **Gamified Practice Quiz Mode:**
   Interactive training challenge that prompts you with target gestures, tracks live score streaks, requires a 1.0-second hold consensus, and synthesizes native Web Audio harmonic chimes (`C5-E5-G5-C6` arpeggio).
5. **Hearing-Partner Voice-to-Sign Studio:**
   Two-way accessibility bridge using HTML5 continuous speech recognition: spoken words from a hearing partner instantly translate into animated visual sign cards on screen for the deaf partner.
6. **Built-in Visual Cheatsheet (`📖 Sign Guide`):**
   Full-screen modal reference guide documenting handshapes, orientations, and signing tips for all 15 supported gestures.

---

## Verified Latency & Performance Budget

Benchmarks measured locally on CPU hardware inside `signenv` using `scripts/benchmark_latency.py`:

| Pipeline Stage | Mean Latency | 95th Percentile | Latency Budget | Status |
|---|---|---|---|---|
| **Static MLP Inference (12 classes)** | **0.110 ms** | 0.143 ms | < 15.0 ms | **PASS** |
| **Dynamic PyTorch LSTM (3 classes)** | **1.176 ms** | 1.633 ms | < 15.0 ms | **PASS** |
| **Landmark Normalization** | **0.011 ms** | 0.015 ms | < 1.0 ms | **PASS** |
| **Prediction Consensus Smoother** | **0.011 ms** | 0.014 ms | < 1.0 ms | **PASS** |
| **MediaPipe Landmark Extraction** | **22.30 ms** | 25.46 ms | < 33.3 ms | **PASS** |
| **Total Static Pipeline Throughput** | **22.42 ms** | — | **~44.6 FPS** | **PASS** |
| **Total Dynamic Pipeline Throughput**| **23.49 ms** | — | **~42.6 FPS** | **PASS** |

Run the benchmark anytime:
```powershell
conda run -n signenv python scripts/benchmark_latency.py
```

---

## Why Use This (Engineering Benefits)

- **Zero Cloud & Zero GPU Dependency:** Runs entirely on commodity laptop CPUs. Zero subscription fees, zero external API latency, and zero private video data transmitted to the cloud.
- **Single-Hand Invariant Slotting (`[63:126]`):** Overcomes MediaPipe's known selfie-mirror handedness flipping bug, ensuring 99%+ recognition accuracy regardless of whether the hand is detected as left or right.
- **Dual-Model Speed:** Static letters and numbers trigger instantaneously without waiting for a 30-frame temporal buffer, while dynamic motions receive full temporal trajectory modeling.
- **Client-Side Speech Synthesis:** Utilizes the browser's native Web Speech API for TTS and STT, eliminating audio lag, Windows COM thread locking (`pyttsx3`), and network audio buffering.
- **Strictly Defensible:** Every architecture choice, dependency, and trade-off is recorded in `docs/DECISIONS.md` and verified against the Pre-Ship Gate checklist.

---

## When NOT to Use This (Candid Limitations)

- **Continuous Grammatical Sign Language (ASL/ISL Sentences):** This system recognizes discrete signs and phrases. It does not parse full continuous ASL grammar (facial expressions, spatial indexing, non-manual markers).
- **Extreme Low-Light Environments:** MediaPipe landmark detection degrades if the hand is poorly illuminated or heavily motion-blurred. (Detected by our confidence gate $< 0.70$).
- **Webcam Exclusivity on Windows:** On Windows, USB/integrated webcams are exclusive to one process. If your browser tab has the camera active, desktop OpenCV scripts (`collector.py` or `src/app.py`) cannot access the camera until "Stop Camera" is clicked.

---

## Developer Guide & Model Retraining

### 1. Incremental Dataset Collector
Collect new gestures using the interactive OpenCV collector (supports smart auto-skip for already-recorded classes):
```powershell
# Run the collection helper script:
.\scripts\collect_static.bat

# Or run directly via Python CLI:
conda run -n signenv python -m src.data.collector --mode static

# For dynamic motion gestures (30-frame sequence):
conda run -n signenv python -m src.data.collector --mode dynamic
```

### 2. Inspect Dataset Health
Verify row counts, class balance, and check for `NaN` / corrupted vectors:
```powershell
conda run -n signenv python -m src.data.inspect_data
```

### 3. Retrain Classifiers
```powershell
# Retrain Static MLP (writes models/static_mlp.joblib & models/static_labels.json):
conda run -n signenv python -m src.models.train_static

# Retrain Dynamic LSTM (writes models/dynamic_lstm.pt & models/dynamic_labels.json):
conda run -n signenv python -m src.models.train_dynamic
```

### 4. Alternative Desktop OpenCV Runner
If you prefer running a classic desktop window with native SAPI5 audio rather than the web browser:
```powershell
conda run -n signenv python -m src.app
```
*Keyboard shortcuts:* `M` (cycle mode), `S` (toggle TTS mute), `C` (clear history), `Q` (quit).

---

## Repository Layout

```text
signlanguagedetection/
├── configs/
│   └── config.yaml             # Central configuration (camera, vocabulary, thresholds)
├── data/                       # Recorded dataset storage (Git-ignored)
│   ├── static/                 # Static single-frame CSV dataset (1,800 samples)
│   └── dynamic/                # Dynamic 30-frame sequence .npy files (120 sequences)
├── docs/                       # Living Architecture & Whiteboard Defense Documentation
│   ├── ARCHITECTURE.md         # System map and trust boundaries
│   ├── CONSTRAINTS.md          # Hard boundaries (never/always/only)
│   ├── DATA.md                 # 126-D data structures and memory layout
│   ├── DECISIONS.md            # Architectural decisions log (D-001 through D-007)
│   ├── FAILURE.md              # Failure modes and resilience matrix
│   ├── FLOW.md                 # End-to-end execution flow
│   ├── HANDOVER.md             # Session continuity log
│   ├── ROLLBACK.md             # Rollback procedures and safety anchors
│   ├── TESTING.md              # Automated commands and manual customer path
│   └── defense/
│       ├── DEFENSE.md          # Capstone 1-page whiteboard brief
│       ├── PRE_SHIP_GATE.md    # 14-item pre-ship checklist (Audited & Passed)
│       └── WHITEBOARD_DRILL.md # 12 defense drill practice questions
├── models/                     # Trained model checkpoints & label maps
│   ├── static_mlp.joblib       # 12-class Scikit-Learn MLP
│   ├── static_labels.json      # Dynamic label mapping for static signs
│   ├── dynamic_lstm.pt         # 3-class PyTorch LSTM
│   └── dynamic_labels.json     # Dynamic label mapping for dynamic signs
├── scripts/
│   ├── benchmark_latency.py    # Latency and FPS benchmark
│   └── collect_static.bat      # 1-Click static dataset collector launcher
├── src/                        # Core Application Source Code
│   ├── data/                   # collector.py, inspect_data.py
│   ├── models/                 # lstm.py, train_static.py, train_dynamic.py
│   ├── pipeline/               # detector.py, smoother.py
│   ├── tts/                    # speaker.py (threaded offline pyttsx3 worker)
│   ├── web/                    # FastAPI server, WebSockets, inference adapter
│   │   ├── app.py              # ASGI server endpoints & WebSocket loop
│   │   ├── inference.py        # WebInferenceAdapter with invariant slotting
│   │   ├── session.py          # Per-client ring buffer and smoothing
│   │   └── static/             # Frontend Single-Page Application
│   │       ├── index.html      # Responsive dashboard HUD (v=3.6)
│   │       ├── style.css       # Dark-mode glassmorphism styling
│   │       └── app.js          # WebSockets, Web Audio API, Web Speech API
│   └── app.py                  # Classic OpenCV desktop application
├── tests/                      # Automated Test Suite (28 passed in 7.56s)
│   ├── test_detector.py        # MediaPipe invariants & coordinate normalization
│   ├── test_models.py          # MLP & LSTM synthetic training & tensor shapes
│   ├── test_smoother.py        # Majority voting, consensus, & auto-routing
│   ├── test_tts.py             # Non-blocking audio queue & debounce cooldown
│   └── test_web.py             # REST endpoints & WebSocket protocol tests
├── pyproject.toml              # Modern Python packaging manifest (PEP 621)
├── run.bat                     # 1-Click Windows web app launcher
├── run.sh                      # 1-Click Linux/macOS web app launcher
├── run.py                      # Cross-platform Python web app runner
├── requirements.txt            # Pinned dependency manifest
└── AGENTS.md                   # AI governance rules (Defend What You Ship)
```

---

## Engineering Governance

This project strictly adheres to the **"Defend What You Ship (Whiteboard Edition v2)"** methodology:
- Every architectural choice is recorded in [docs/DECISIONS.md](docs/DECISIONS.md) before writing code.
- All 14 criteria of the [Pre-Ship Gate](docs/defense/PRE_SHIP_GATE.md) are verified and passed.
- All four Whiteboard Defense questions are answered without notes in [docs/defense/DEFENSE.md](docs/defense/DEFENSE.md).
