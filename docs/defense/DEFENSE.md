# DEFENSE: Real-Time Sign Language Recognition & Full-Stack Web App

> **Capstone Whiteboard Cheat Sheet (Lane B Customer-Facing Defense)**
> Answers all four Whiteboard Defense questions in direct, human words.
> Last updated: 2026-11-29

---

## 1. What It Does (2 Sentences)
A production-grade, real-time sign language recognition web application and assistive bridge that detects 12 static signs (letters A-C, numbers 1-5, ThumbsUp, Peace, ILoveYou, Stop) and 3 dynamic phrases (Hello, ThankYou, Yes) from commodity webcams at 40+ FPS. It enables two-way communication between deaf and hearing individuals via low-latency speech synthesis, live sentence composition, a gamified practice quiz, and hearing-partner voice-to-sign visual translation.

---

## 2. How It Works (Request / Frame Trace)

```
[ Client Webcam (Browser) ] (320x240 @ 30 FPS / JPEG quality 0.65)
              │
              ▼ WebSocket Stream (sub-35KB per frame)
[ FastAPI ASGI Server ] (Async WebSocket endpoint /ws/stream)
              │
              ▼ cv2.flip(frame_bgr, 1) (Matches training mirror distribution)
[ MediaPipe Hands Detector ] (21 3D joint landmarks per hand)
              │
              ▼ Single-Hand Invariant Slotting: feature_vector[63:126] = norm_pts
[ Wrist & Scale Normalizer ] (Wrist-relative centering + Euclidean scale division)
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
[ Browser Frontend HUD ]
  - SVG Radial Confidence Ring Gauge (0-100% dynamic color stroke)
  - Smart Framing Guide HUD (Viewfinder alignment)
  - Smart Sentence Builder (Space, Backspace, Speak All, Copy, Clear)
  - Native Web Audio Chimes (Harmonic C5-E5-G5-C6 arpeggio)
  - Native Web Speech API (Offline TTS speech + STT Voice-to-Sign)
```

---

## 3. Key Decisions and Why X over Y

1. **Keypoint-Based ML over Raw Video 3D-CNNs:**
   - *Alternative Considered:* 3D Convolutional Neural Networks (e.g. I3D, SlowFast) on raw RGB frames.
   - *Why Chosen:* 3D-CNNs require expensive GPUs, overfit heavily to background lighting and skin-tone variations, and suffer 100ms+ inference latency. MediaPipe landmark abstraction converts raw pixels into scale- and translation-invariant 126-D coordinate vectors, allowing our MLP and LSTM models to run in <2ms on ordinary laptop CPUs with 100% test accuracy.
   - *Reference:* `docs/DECISIONS.md` (D-003).

2. **Dual-Model Velocity Routing over a Single Monolithic Architecture:**
   - *Alternative Considered:* Running a heavy recurrent neural network across all static letters and dynamic gestures simultaneously.
   - *Why Chosen:* Static poses (e.g. letters `A`, `B`, numbers `1-5`) require zero temporal history; running an LSTM on them introduces artificial lag. Moving gestures (e.g. `ThankYou`, `Hello`) require multi-frame temporal trajectory. Routing by 5-frame hand velocity (threshold 0.018) delivers instant zero-delay static recognition alongside fluid dynamic tracking.
   - *Reference:* `docs/DECISIONS.md` (D-003, D-005).

3. **Single-Hand Invariant Slotting `[63:126]`:**
   - *Alternative Considered:* Trusting MediaPipe's runtime handedness label ("Left" vs. "Right").
   - *Why Chosen:* In mirrored selfie webcam feeds, MediaPipe frequently flips handedness labels when hands cross the midline. By enforcing single-hand poses into slot `[63:126]`, the classifier maintains 99%+ accuracy regardless of handedness confusion.

4. **FastAPI WebSockets + Browser Web Speech API over Desktop Native Audio / Cloud TTS:**
   - *Alternative Considered:* Cloud TTS APIs (Google Cloud / AWS Polly) or desktop Python COM threads (`pyttsx3`).
   - *Why Chosen:* Cloud APIs add recurring cost, network latency, and break when internet drops. Native Windows COM threads (`pyttsx3`) suffer audio buffer freezing. Leveraging native client-side HTML5 Web Speech API (`SpeechSynthesis` & `SpeechRecognition`) guarantees zero-latency, private, offline execution directly inside the browser.
   - *Reference:* `docs/DECISIONS.md` (D-006).

---

## 4. Data Structures and Why

1. **`collections.deque(maxlen=30)` (Dynamic Sequence Buffer):**
   - *Purpose:* Stores the rolling 30-frame temporal window for LSTM inference.
   - *Why It Fits:* $O(1)$ push to right and automatic $O(1)$ eviction of oldest frame from left without list reallocations or memory copies.
2. **`collections.deque(maxlen=10)` (Sliding-Window Consensus Queue):**
   - *Purpose:* Holds the 10 most recent model predictions and confidence scores.
   - *Why It Fits:* Enables majority voting (requiring $\ge 6/10$ consensus at confidence $\ge 0.85$) to eliminate single-frame transition flicker and false triggers.
3. **`numpy.ndarray` with shape `(126,)` (Contiguous Float32 Feature Vector):**
   - *Purpose:* Represents dual-hand keypoints (2 hands $\times$ 21 landmarks $\times$ 3 coordinates $[x, y, z]$).
   - *Why It Fits:* Contiguous memory layout enables SIMD CPU acceleration for wrist subtraction and Euclidean scale normalization in sub-millisecond time.

---

## 5. How a Malicious Actor Could Abuse It & Defense Controls

1. **Payload Flooding / Denial-of-Service:**
   - *Threat:* An attacker sends multi-megabyte base64 strings or rapid floods over the WebSocket to exhaust server RAM.
   - *Defense:* The WebSocket endpoint enforces a strict 2MB per-frame payload size limit, decodes frames asynchronously, throttles frame ingestion to 43 FPS, and immediately drops malformed connections.
2. **Corrupted Image Ingestion:**
   - *Threat:* Malformed JPEG bytes designed to crash `cv2.imdecode` or cause C++ buffer overruns.
   - *Defense:* `cv2.imdecode` outputs are strictly validated for `None` or invalid dimensions before passing to MediaPipe; corrupted frames are logged and discarded without worker crash.
3. **Rapid Contradictory Gestures / Audio Flooding:**
   - *Threat:* Rapidly flicking hand gestures to cause text flickering and audio speech queue backlog.
   - *Defense:* The 10-frame consensus smoother requires a gesture to be held stably before locking in, and client-side speech synthesis enforces a 2.0-second debounce cooldown.

---

## 6. Where It Fails & How We Notice

1. **Low Lighting / Severe Camera Blur:**
   - *Limit:* MediaPipe landmark detection confidence drops below 0.70.
   - *Detection:* Detected immediately by the pipeline. The UI displays *"No Hands Detected"*, the radial confidence gauge turns amber/red, and trigger emissions are suppressed.
2. **Hand Exits Viewfinder Boundary:**
   - *Limit:* Partial hand visibility causes MediaPipe landmark distortion.
   - *Detection:* Framing guide HUD transitions from green (`✓ Hand Tracked`) to amber (`Keep Hand Inside Target Box`), prompting the user visually.
3. **WebSocket Network Disconnect:**
   - *Limit:* Local network glitch or server restart terminates the connection.
   - *Detection:* The frontend immediately displays a yellow *"Reconnecting"* badge and runs an exponential backoff auto-reconnect watchdog (`scheduleReconnect()`).

---

## 7. What I Would Change with More Time

1. **Continuous Sentence Parsing with an LLM:**
   - Integrate an on-device local SLM (e.g., Gemma 2B) to assemble recognized word tokens into grammatically fluid natural sentences rather than raw token lists.
2. **Client-Side WebGPU / Wasm Inference:**
   - Compile MediaPipe and the MLP/LSTM models to ONNX Web runtime / WebGPU, allowing 100% serverless, zero-install, peer-to-peer browser execution.
