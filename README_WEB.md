# Real-Time Sign Language Recognition — Web Application

A full-stack, cross-platform web application that runs real-time sign language recognition directly in modern web browsers (Chrome, Edge, Firefox, Safari) using your laptop webcam, computer vision (MediaPipe Hands), deep learning (MLP & PyTorch LSTM), and client-side speech synthesis.

---

## 1. Quick Start (One Command)

### Option A: Python Runner (Cross-Platform)
```bash
conda run -n signenv python run.py
```
*Automatically starts the FastAPI server and launches your default web browser to `http://127.0.0.1:8000`.*

### Option B: Windows One-Click
Double-click `run.bat` in the project root folder.

### Option C: Linux / macOS
```bash
chmod +x run.sh
./run.sh
```

---

## 2. Architecture & Data Flow

```
[ Browser (Webcam Stream) ]
       │  navigator.mediaDevices.getUserMedia()
       ▼
[ Offscreen Canvas (640x480, JPEG 0.70) ]
       │  WebSocket JSON / Base64 Frame (ws://127.0.0.1:8000/ws/stream)
       ▼
[ FastAPI Server (lifespan shared models) ]
       │  cv2.imdecode & HandDetector (126-D feature vector)
       ▼
[ SignInferenceEngine ]
   ├── Static MLP: A, B, C, ThumbsUp, Peace (models/static_mlp.joblib)
   └── Dynamic LSTM: Hello, ThankYou, Yes (models/dynamic_lstm.pt)
       │
       ▼
[ PredictionSmoother (5-frame window, 3-frame consensus) ]
       │
       ▼
[ WebSocket Response Payload (JSON) ]
       │  { label, confidence, branch, fps, hands_count, landmarks }
       ▼
[ Browser Glassmorphism HUD ]
   ├── Real-time neon skeletal wireframe overlay
   ├── Live sign cards & confidence progress bar
   ├── Subtitle transcript history
   └── Web Speech API (window.speechSynthesis) voice output
```

---

## 3. Supported Vocabulary

| Category | Gestures | Engine |
| :--- | :--- | :--- |
| **Static Signs** | `A`, `B`, `C`, `ThumbsUp`, `Peace` | Scikit-learn Multi-Layer Perceptron (MLP) |
| **Dynamic Signs** | `Hello`, `ThankYou`, `Yes` | Stacked 2-Layer PyTorch LSTM |

---

## 4. REST & WebSocket API Reference

The server binds to `http://127.0.0.1:8000`.

### REST Endpoints
- `GET /`: Serves the single-page web dashboard.
- `GET /api/status`: Returns system health, model readiness, uptime, and capacity.
- `GET /api/vocabulary`: Returns active static and dynamic gesture classes.
- `POST /api/settings`: Updates live configuration parameters without server restart:
  ```json
  {
    "mode": "AUTO",
    "confidence_threshold": 0.70,
    "velocity_threshold": 0.018
  }
  ```

### WebSocket Endpoint (`/ws/stream`)
- **Client Frame Ingestion:**
  ```json
  {
    "type": "frame",
    "data": "data:image/jpeg;base64,...",
    "mode": "AUTO"
  }
  ```
- **Server Prediction Response:**
  ```json
  {
    "type": "prediction",
    "label": "Hello",
    "confidence": 0.998,
    "active_branch": "DYNAMIC",
    "hands_count": 1,
    "fps": 41.5,
    "is_new_trigger": true,
    "transcript": ["Hello"],
    "landmarks": [...]
  }
  ```
- **Control Commands:**
  - `{"type": "reset"}`: Clears sequence buffers, smoother state, and transcript.
  - `{"type": "ping"}`: Returns `{"type": "pong"}` for connection health checking.

---

## 5. Manual Verification Checklist

1. **Camera Permission:**
   - Click **Start Live Camera**. Browser will prompt for webcam permission.
   - Click **Allow**. The video should appear mirrored like looking into a mirror.
2. **Neon Skeleton Tracking:**
   - Hold your hand in front of the camera.
   - Cyan glowing joints and wireframe connections should track your hand in real time.
3. **Static Sign Recognition:**
   - Make an **`A`** (fist), **`B`** (open palm), **`C`** (curved hand), **`ThumbsUp`**, or **`Peace`** (V-sign).
   - The sign name locks in green, the confidence bar reaches $\ge 90\%$, and speech plays.
4. **Dynamic Gesture Recognition:**
   - Wave your hand (**`Hello`**), nod fist downward (**`Yes`**), or move hand from chin forward (**`ThankYou`**).
   - Active branch badge switches to `DYNAMIC` and announces the motion word.
5. **Mode Switching:**
   - Click `STATIC` or `DYNAMIC` pills on the toolbar to lock the pipeline to a specific branch.
6. **Audio Toggle & Transcript:**
   - Toggle **Audio: ON / OFF** to mute speech synthesis.
   - Click **Copy** to copy subtitle transcript to clipboard, or **Clear** to reset it.
7. **Connection Recovery:**
   - Stop server (`CTRL+C`) and restart it. The connection indicator will turn red and auto-reconnect once the server is back online.

---

## 6. Running Automated Tests

Run the full suite of unit and integration tests across ML models and web endpoints:
```bash
conda run -n signenv pytest tests/ -v
```
All **28 automated tests** will execute and report pass/fail status.

---

## 7. Troubleshooting

- **"Camera permission denied" error:**
  - Check the lock icon or camera icon in your browser URL address bar and set Camera to **Allow**.
- **Model files reported as `false` in `/api/status`:**
  - Check that `models/static_mlp.joblib` and `models/dynamic_lstm.pt` exist.
  - Run `conda run -n signenv python -m src.models.train_static` and `train_dynamic` to re-generate them if missing.
- **Port 8000 already in use:**
  - Change the port in `run.py` (e.g. `PORT = 8080`) or stop any process occupying port 8000.
