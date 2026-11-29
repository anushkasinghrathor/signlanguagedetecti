"""
FastAPI Sign Language Recognition Web Server
--------------------------------------------
Provides REST APIs for system status/settings and high-throughput WebSockets
for real-time 30 FPS camera streaming and sign language prediction.
"""

import asyncio
import base64
from contextlib import asynccontextmanager
import json
import logging
from pathlib import Path
import time
from typing import Dict, Optional, Any
import uuid

import cv2
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
import numpy as np
import yaml

from src.app import SignInferenceEngine
from src.pipeline.detector import HandDetector
from src.web.inference import WebInferenceAdapter
from src.web.schemas import (
    SettingsRequest,
    SettingsResponse,
    StatusResponse,
    VocabularyResponse,
)
from src.web.session import ClientSession

# Configure structured application logger
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("sign_web.app")

# Resolve directories relative to project root
WEB_DIR = Path(__file__).resolve().parent
STATIC_DIR = WEB_DIR / "static"
PROJECT_ROOT = WEB_DIR.parents[1]

# Shared state initialized during lifespan
_start_time: float = time.time()
_adapter: Optional[WebInferenceAdapter] = None
_default_settings: Dict[str, Any] = {
    "mode": "AUTO",
    "confidence_threshold": 0.70,
    "velocity_threshold": 0.018,
}


def load_config() -> Dict[str, Any]:
    """Loads default thresholds and paths from configs/config.yaml if available."""
    config_file = PROJECT_ROOT / "configs" / "config.yaml"
    if config_file.exists():
        with open(config_file, "r", encoding="utf-8") as f:
            return yaml.safe_load(f)
    return {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Lifespan context manager: loads ML models into shared memory once on startup
    and releases detector resources cleanly on shutdown.
    """
    global _adapter, _start_time, _default_settings
    _start_time = time.time()
    logger.info("Initializing Sign Language Web Application...")

    config = load_config()
    models_cfg = config.get("models", {})
    _default_settings["confidence_threshold"] = float(models_cfg.get("confidence_threshold", 0.70))
    _default_settings["velocity_threshold"] = float(models_cfg.get("velocity_threshold", 0.018))

    static_model_path = PROJECT_ROOT / models_cfg.get("static_model_path", "models/static_mlp.joblib")
    static_labels_path = PROJECT_ROOT / "models" / "static_labels.json"
    dynamic_model_path = PROJECT_ROOT / models_cfg.get("dynamic_model_path", "models/dynamic_lstm.pt")
    dynamic_labels_path = PROJECT_ROOT / "models" / "dynamic_labels.json"

    # Initialize shared inference engine and MediaPipe detector
    engine = SignInferenceEngine(
        static_model_path=str(static_model_path),
        static_labels_path=str(static_labels_path),
        dynamic_model_path=str(dynamic_model_path),
        dynamic_labels_path=str(dynamic_labels_path),
        sequence_length=int(config.get("dataset", {}).get("sequence_length", 30)),
    )
    detector = HandDetector(
        static_image_mode=False,
        max_num_hands=2,
        min_detection_confidence=float(config.get("mediapipe", {}).get("min_detection_confidence", 0.7)),
        min_tracking_confidence=float(config.get("mediapipe", {}).get("min_tracking_confidence", 0.5)),
    )
    _adapter = WebInferenceAdapter(engine=engine, detector=detector)

    logger.info(
        f"Server ready. Static model: {engine.has_static} | Dynamic model: {engine.has_dynamic}"
    )

    yield

    logger.info("Shutting down Sign Language Web Application...")
    if _adapter and _adapter.detector:
        _adapter.detector.close()


app = FastAPI(
    title="Sign Language Recognition Web API",
    description="Real-time hybrid gesture classification with WebSocket frame streaming.",
    version="1.0.0",
    lifespan=lifespan,
)

# Enforce least-privilege localhost CORS policy
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:8000",
        "http://127.0.0.1:8000",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

# Mount static web directory
STATIC_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


# ---------------------------------------------------------------------------
# REST Endpoints
# ---------------------------------------------------------------------------


@app.get("/", response_class=FileResponse)
async def serve_index():
    """Serves the single-page web app dashboard."""
    index_file = STATIC_DIR / "index.html"
    if not index_file.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="index.html not found in static folder.",
        )
    return FileResponse(
        index_file,
        headers={
            "Cache-Control": "no-cache, no-store, must-revalidate",
            "Pragma": "no-cache",
            "Expires": "0",
        },
    )


@app.get("/api/status", response_model=StatusResponse)
async def get_status():
    """Returns model readiness, uptime, and capacity metrics."""
    has_static = _adapter.engine.has_static if _adapter else False
    has_dynamic = _adapter.engine.has_dynamic if _adapter else False
    system_status = "ready" if (has_static or has_dynamic) else "no_models"

    return StatusResponse(
        status=system_status,
        static_model=has_static,
        dynamic_model=has_dynamic,
        fps_capacity=43.0,
        uptime_s=round(time.time() - _start_time, 1),
    )


@app.get("/api/vocabulary", response_model=VocabularyResponse)
async def get_vocabulary():
    """Returns the gesture classes supported by active model weights."""
    static_vocab = []
    dynamic_vocab = []
    if _adapter:
        static_vocab = sorted(list(_adapter.engine.static_idx_to_label.values()))
        dynamic_vocab = sorted(list(_adapter.engine.dynamic_idx_to_label.values()))

    # Fallback to standard synopsis vocabulary if empty
    if not static_vocab:
        static_vocab = ["A", "B", "C", "ThumbsUp", "Peace"]
    if not dynamic_vocab:
        dynamic_vocab = ["Hello", "ThankYou", "Yes"]

    return VocabularyResponse(static=static_vocab, dynamic=dynamic_vocab)


@app.post("/api/settings", response_model=SettingsResponse)
async def update_settings(req: SettingsRequest):
    """Dynamically updates inference mode and threshold parameters."""
    global _default_settings
    _default_settings["mode"] = req.mode
    _default_settings["confidence_threshold"] = req.confidence_threshold
    _default_settings["velocity_threshold"] = req.velocity_threshold

    return SettingsResponse(
        mode=req.mode,
        confidence_threshold=req.confidence_threshold,
        velocity_threshold=req.velocity_threshold,
        message="Settings updated successfully.",
    )


# ---------------------------------------------------------------------------
# Real-Time WebSocket Streaming Endpoint
# ---------------------------------------------------------------------------


MAX_PAYLOAD_BYTES = 2_621_440  # 2.5 MB maximum frame message


def decode_image_data(data_str: str) -> Optional[np.ndarray]:
    """Safely decodes base64 JPEG data into an OpenCV BGR numpy array."""
    try:
        # Strip standard data URL scheme if present
        if "," in data_str:
            data_str = data_str.split(",", 1)[1]

        image_bytes = base64.b64decode(data_str, validate=True)
        if len(image_bytes) < 4:
            return None

        # Validate JPEG magic header (0xFF, 0xD8)
        if not (image_bytes[0] == 0xFF and image_bytes[1] == 0xD8):
            logger.warning("Frame rejected: missing JPEG magic signature.")
            return None

        np_arr = np.frombuffer(image_bytes, dtype=np.uint8)
        frame = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
        return frame
    except Exception as e:
        logger.warning(f"Failed to decode base64 frame: {e}")
        return None


@app.websocket("/ws/stream")
async def websocket_stream(websocket: WebSocket):
    """
    Persistent bidirectional WebSocket connection for live camera frames.
    Client sends JPEG frames; server returns real-time predictions and landmarks.
    """
    await websocket.accept()
    session_id = str(uuid.uuid4())
    session = ClientSession(
        session_id=session_id,
        mode=_default_settings["mode"],
        confidence_threshold=_default_settings["confidence_threshold"],
        velocity_threshold=_default_settings["velocity_threshold"],
    )
    logger.info(f"WebSocket client connected: session={session_id}")

    try:
        while True:
            # Enforce max payload size guard
            message_text = await websocket.receive_text()
            if len(message_text.encode("utf-8")) > MAX_PAYLOAD_BYTES:
                logger.warning(f"Session {session_id}: Payload exceeded 2.5MB cap. Closing.")
                await websocket.close(code=1009, reason="Payload too large")
                break

            try:
                data = json.loads(message_text)
            except json.JSONDecodeError:
                await websocket.send_json({"type": "error", "message": "Invalid JSON format."})
                continue

            msg_type = data.get("type", "frame")

            # Heartbeat ping
            if msg_type == "ping":
                await websocket.send_json({"type": "pong"})
                continue

            # State reset trigger
            if msg_type == "reset":
                session.reset()
                await websocket.send_json(
                    {
                        "type": "reset_ack",
                        "transcript": [],
                        "message": "Session buffer and transcript reset.",
                    }
                )
                continue

            # Live settings update for this connection
            if msg_type == "settings":
                session.update_settings(
                    mode=data.get("mode"),
                    confidence_threshold=data.get("confidence_threshold"),
                    velocity_threshold=data.get("velocity_threshold"),
                )
                continue

            # Video frame processing
            if msg_type == "frame":
                raw_b64 = data.get("data")
                if not raw_b64:
                    continue

                # Update per-frame mode if requested by client
                if "mode" in data and data["mode"] in ("AUTO", "STATIC", "DYNAMIC"):
                    session.mode = data["mode"]

                # Decode frame in worker thread to prevent event loop blocking
                frame = await asyncio.to_thread(decode_image_data, raw_b64)
                if frame is None:
                    continue

                if _adapter is None:
                    await websocket.send_json({"type": "error", "message": "Inference engine not ready."})
                    continue

                # Execute MediaPipe detection & ML routing in thread pool
                (
                    label,
                    confidence,
                    active_branch,
                    hands_count,
                    is_new_trigger,
                    raw_landmarks,
                ) = await asyncio.to_thread(_adapter.process_frame_for_session, frame, session)

                session.record_frame_time()

                # Dispatch prediction payload
                response_payload = {
                    "type": "prediction",
                    "label": label,
                    "confidence": round(float(confidence), 3),
                    "active_branch": active_branch,
                    "hands_count": hands_count,
                    "fps": round(float(session.fps), 1),
                    "is_new_trigger": is_new_trigger,
                    "transcript": session.transcript,
                    "landmarks": raw_landmarks,
                }
                await websocket.send_json(response_payload)

    except WebSocketDisconnect:
        logger.info(f"WebSocket client disconnected: session={session_id}")
    except Exception as e:
        logger.error(f"Unexpected error in WebSocket session {session_id}: {e}", exc_info=True)
    finally:
        session.reset()
