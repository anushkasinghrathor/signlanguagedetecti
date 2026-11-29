"""
Client WebSocket Session State Manager
--------------------------------------
Maintains per-connection isolated buffers, smoother instances, and transcripts.
"""

from collections import deque
import time
from typing import Deque, List, Optional
import numpy as np

from src.pipeline.smoother import PredictionSmoother


class ClientSession:
    """
    Encapsulates all transient state for an individual WebSocket connection.
    Guarantees isolation between concurrent browser sessions.
    """

    def __init__(
        self,
        session_id: str,
        sequence_length: int = 30,
        mode: str = "AUTO",
        confidence_threshold: float = 0.70,
        velocity_threshold: float = 0.018,
    ):
        self.session_id = session_id
        self.sequence_length = sequence_length
        self.mode = mode
        self.confidence_threshold = confidence_threshold
        self.velocity_threshold = velocity_threshold

        # Sliding sequence buffer for dynamic LSTM (30 frames)
        self.sequence_buffer: Deque[np.ndarray] = deque(maxlen=sequence_length)

        # 5-frame moving average for velocity estimation
        self.velocity_window: Deque[float] = deque(maxlen=5)

        # Isolated temporal prediction smoother (5-frame window, 3-frame consensus)
        self.smoother = PredictionSmoother(
            window_size=5,
            min_consensus=3,
            confidence_threshold=confidence_threshold,
            idle_reset_frames=3,
        )

        # Recognized sign history for the transcript HUD (bounded to last 50)
        self.transcript: List[str] = []

        # Tracking state
        self.empty_hand_counter: int = 0
        self.prev_frame_features: Optional[np.ndarray] = None

        # Rolling FPS calculation
        self.frame_times: Deque[float] = deque(maxlen=30)
        self.fps: float = 0.0

    def reset(self) -> None:
        """Clears sequence buffer, smoother, transcript, and velocity state."""
        self.sequence_buffer.clear()
        self.velocity_window.clear()
        self.smoother.reset()
        self.transcript.clear()
        self.empty_hand_counter = 0
        self.prev_frame_features = None

    def update_settings(
        self,
        mode: Optional[str] = None,
        confidence_threshold: Optional[float] = None,
        velocity_threshold: Optional[float] = None,
    ) -> None:
        """Applies updated configuration parameters to the active session."""
        if mode is not None:
            self.mode = mode
            self.smoother.reset()
        if confidence_threshold is not None:
            self.confidence_threshold = confidence_threshold
            self.smoother.confidence_threshold = confidence_threshold
        if velocity_threshold is not None:
            self.velocity_threshold = velocity_threshold

    def record_frame_time(self) -> None:
        """Updates rolling processing FPS over the last 30 frames."""
        now = time.monotonic()
        self.frame_times.append(now)
        if len(self.frame_times) >= 2:
            dt = self.frame_times[-1] - self.frame_times[0]
            if dt > 0:
                self.fps = (len(self.frame_times) - 1) / dt
