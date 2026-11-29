"""
Pydantic Schemas and Request/Response Data Models
-------------------------------------------------
Strict validation for REST endpoints and WebSocket payloads.
"""

from typing import List, Optional, Literal, Dict, Any
from pydantic import BaseModel, Field


class StatusResponse(BaseModel):
    """System health, model readiness, and server runtime metrics."""
    status: str = Field(..., description="Server status (ready / degraded)")
    static_model: bool = Field(..., description="Whether static MLP weights are active")
    dynamic_model: bool = Field(..., description="Whether dynamic LSTM weights are active")
    fps_capacity: float = Field(..., description="Estimated maximum processing FPS")
    uptime_s: float = Field(..., description="Server uptime in seconds")


class VocabularyResponse(BaseModel):
    """List of supported static and dynamic sign gestures."""
    static: List[str] = Field(..., description="List of recognized static signs")
    dynamic: List[str] = Field(..., description="List of recognized dynamic signs")


class SettingsRequest(BaseModel):
    """Live configurable inference parameters."""
    mode: Literal["AUTO", "STATIC", "DYNAMIC"] = Field("AUTO", description="Inference routing mode")
    confidence_threshold: float = Field(
        0.70, ge=0.0, le=1.0, description="Minimum confidence required to accept a prediction"
    )
    velocity_threshold: float = Field(
        0.018, ge=0.0, le=1.0, description="Velocity cutoff for routing to dynamic branch"
    )


class SettingsResponse(BaseModel):
    """Updated settings response."""
    mode: str
    confidence_threshold: float
    velocity_threshold: float
    message: str = "Settings updated successfully"


class LandmarkPoint(BaseModel):
    """Normalized 3D hand landmark coordinate from MediaPipe."""
    x: float
    y: float
    z: float


class PredictionMessage(BaseModel):
    """Payload emitted to the WebSocket client for each processed frame."""
    type: str = "prediction"
    label: Optional[str] = Field(None, description="Recognized sign name or None if Idle")
    confidence: float = Field(0.0, description="Smoothed confidence score in [0.0, 1.0]")
    active_branch: str = Field("IDLE", description="Current branch: STATIC, DYNAMIC, or IDLE")
    hands_count: int = Field(0, description="Number of hands detected in frame")
    fps: float = Field(0.0, description="Rolling server processing FPS")
    is_new_trigger: bool = Field(False, description="True only on initial change of recognized sign")
    transcript: List[str] = Field(default_factory=list, description="Recent history of recognized signs")
    landmarks: List[List[Dict[str, float]]] = Field(
        default_factory=list, description="Raw normalized 21-joint landmarks per detected hand"
    )
