"""
Unit & Integration Tests for Sign Language Recognition Web Application
-----------------------------------------------------------------------
Verifies REST endpoints, Pydantic validation, static file serving,
and WebSocket frame streaming, ping/pong, reset, and security boundaries.
"""

import base64
import cv2
from fastapi.testclient import TestClient
import numpy as np
import pytest

from src.web.app import app


@pytest.fixture(scope="module")
def client():
    """Module-scoped FastAPI TestClient running the lifespan context."""
    with TestClient(app) as test_client:
        yield test_client


def make_test_jpeg_b64(width: int = 640, height: int = 480) -> str:
    """Generates a valid base64-encoded JPEG frame for testing."""
    synthetic_frame = np.zeros((height, width, 3), dtype=np.uint8)
    cv2.putText(
        synthetic_frame,
        "Test Frame",
        (50, 100),
        cv2.FONT_HERSHEY_SIMPLEX,
        1.0,
        (255, 255, 255),
        2,
    )
    success, encoded_bytes = cv2.imencode(".jpg", synthetic_frame)
    assert success, "Failed to encode synthetic JPEG image"
    b64_str = base64.b64encode(encoded_bytes.tobytes()).decode("utf-8")
    return f"data:image/jpeg;base64,{b64_str}"


# ---------------------------------------------------------------------------
# REST Endpoint Tests
# ---------------------------------------------------------------------------


def test_serve_index(client: TestClient):
    """GET / must return 200 with the web dashboard HTML content."""
    res = client.get("/")
    assert res.status_code == 200
    assert "text/html" in res.headers["content-type"]
    assert "SIGN RECOGNITION AI" in res.text


def test_api_status(client: TestClient):
    """GET /api/status must report model readiness, status, and uptime."""
    res = client.get("/api/status")
    assert res.status_code == 200
    data = res.json()
    assert "status" in data
    assert "static_model" in data
    assert "dynamic_model" in data
    assert "fps_capacity" in data
    assert "uptime_s" in data
    assert data["fps_capacity"] >= 30.0
    assert data["uptime_s"] >= 0.0


def test_api_vocabulary(client: TestClient):
    """GET /api/vocabulary must return static and dynamic gesture classes."""
    res = client.get("/api/vocabulary")
    assert res.status_code == 200
    data = res.json()
    assert "static" in data
    assert "dynamic" in data
    assert len(data["static"]) >= 3
    assert len(data["dynamic"]) >= 2
    assert "A" in data["static"]
    assert "Hello" in data["dynamic"]


def test_api_settings_valid(client: TestClient):
    """POST /api/settings must update mode and thresholds and return 200."""
    payload = {
        "mode": "STATIC",
        "confidence_threshold": 0.75,
        "velocity_threshold": 0.025,
    }
    res = client.post("/api/settings", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["mode"] == "STATIC"
    assert data["confidence_threshold"] == 0.75
    assert data["velocity_threshold"] == 0.025


def test_api_settings_invalid_mode(client: TestClient):
    """POST /api/settings must return 422 if an invalid mode is submitted."""
    payload = {
        "mode": "INVALID_MODE",
        "confidence_threshold": 0.75,
        "velocity_threshold": 0.025,
    }
    res = client.post("/api/settings", json=payload)
    assert res.status_code == 422


def test_api_settings_out_of_range(client: TestClient):
    """POST /api/settings must reject thresholds outside [0.0, 1.0]."""
    # Confidence > 1.0
    res1 = client.post(
        "/api/settings",
        json={"mode": "AUTO", "confidence_threshold": 1.5, "velocity_threshold": 0.02},
    )
    assert res1.status_code == 422

    # Confidence < 0.0
    res2 = client.post(
        "/api/settings",
        json={"mode": "AUTO", "confidence_threshold": -0.1, "velocity_threshold": 0.02},
    )
    assert res2.status_code == 422

    # Velocity > 1.0
    res3 = client.post(
        "/api/settings",
        json={"mode": "AUTO", "confidence_threshold": 0.70, "velocity_threshold": 1.5},
    )
    assert res3.status_code == 422


# ---------------------------------------------------------------------------
# WebSocket Endpoint Tests
# ---------------------------------------------------------------------------


def test_websocket_ping_pong(client: TestClient):
    """WebSocket client sending 'ping' must receive 'pong'."""
    with client.websocket_connect("/ws/stream") as ws:
        ws.send_json({"type": "ping"})
        msg = ws.receive_json()
        assert msg["type"] == "pong"


def test_websocket_reset(client: TestClient):
    """WebSocket client sending 'reset' must receive 'reset_ack'."""
    with client.websocket_connect("/ws/stream") as ws:
        ws.send_json({"type": "reset"})
        msg = ws.receive_json()
        assert msg["type"] == "reset_ack"
        assert "transcript" in msg


def test_websocket_frame_prediction(client: TestClient):
    """WebSocket client streaming a valid frame must receive a prediction payload."""
    jpeg_b64 = make_test_jpeg_b64()
    with client.websocket_connect("/ws/stream") as ws:
        ws.send_json({"type": "frame", "data": jpeg_b64, "mode": "AUTO"})
        msg = ws.receive_json()
        assert msg["type"] == "prediction"
        assert "label" in msg
        assert "confidence" in msg
        assert "active_branch" in msg
        assert "hands_count" in msg
        assert "fps" in msg
        assert "is_new_trigger" in msg
        assert "landmarks" in msg
        assert isinstance(msg["landmarks"], list)


def test_websocket_corrupt_frame_handled_gracefully(client: TestClient):
    """Sending a corrupted base64 string must not terminate the WebSocket session."""
    with client.websocket_connect("/ws/stream") as ws:
        # Send corrupt frame
        ws.send_json({"type": "frame", "data": "data:image/jpeg;base64,INVALID_NOT_A_JPEG=="})

        # Connection should stay alive and handle subsequent ping
        ws.send_json({"type": "ping"})
        msg = ws.receive_json()
        assert msg["type"] == "pong"


def test_websocket_oversized_payload_rejected(client: TestClient):
    """Payloads exceeding 2.5 MB must trigger WebSocket close code 1009."""
    oversized_data = "X" * 2_700_000
    with pytest.raises(Exception):
        with client.websocket_connect("/ws/stream") as ws:
            ws.send_text(oversized_data)
            # Socket will be closed by server with 1009
            ws.receive_text()
