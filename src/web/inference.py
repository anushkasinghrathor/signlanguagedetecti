"""
Web Inference Adapter
---------------------
Bridges FastAPI request/WebSocket threads with MediaPipe HandDetector
and SignInferenceEngine without mutating core ML modules.
"""

import logging
from typing import Dict, List, Optional, Tuple, Any
import numpy as np
import cv2

from src.app import SignInferenceEngine
from src.pipeline.detector import HandDetector, normalize_landmarks
from src.pipeline.smoother import PredictionSmoother
from src.web.session import ClientSession

logger = logging.getLogger("sign_web.inference")


class WebInferenceAdapter:
    """
    Thread-safe adapter wrapping HandDetector and SignInferenceEngine.
    Provides raw landmark coordinate extraction for the browser canvas HUD.
    """

    def __init__(
        self,
        engine: SignInferenceEngine,
        detector: Optional[HandDetector] = None,
    ):
        self.engine = engine
        self.detector = detector or HandDetector(
            static_image_mode=False,
            max_num_hands=2,
            min_detection_confidence=0.7,
            min_tracking_confidence=0.5,
        )

    def process_frame_for_session(
        self,
        frame_bgr: np.ndarray,
        session: ClientSession,
    ) -> Tuple[Optional[str], float, str, int, bool, List[List[Dict[str, float]]]]:
        """
        Executes end-to-end detection, feature normalization, routing, and smoothing
        for a single client session.

        Args:
            frame_bgr: Decoded OpenCV image in BGR format.
            session: Active ClientSession holding per-user buffers and smoother.

        Returns:
            Tuple of:
            - label: Recognized sign string or None
            - confidence: Prediction confidence score in [0.0, 1.0]
            - active_branch: 'STATIC', 'DYNAMIC', or 'IDLE'
            - hands_count: Number of hands detected (0, 1, or 2)
            - is_new_trigger: True if this frame represents a new distinct sign
            - raw_landmarks: Normalized [{x, y, z} x 21] coordinates for each visible hand
        """
        # INVARIANT: 126-D feature vector: Left hand [0:63], Right hand [63:126]
        feature_vector = np.zeros(126, dtype=np.float32)
        raw_landmarks: List[List[Dict[str, float]]] = []
        hands_count = 0

        # Mirror frame horizontally to align with collector and desktop app training distribution
        frame_bgr = cv2.flip(frame_bgr, 1)

        # MediaPipe expects RGB format
        rgb_frame = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB)
        rgb_frame.flags.writeable = False
        results = self.detector.hands.process(rgb_frame)
        rgb_frame.flags.writeable = True

        if results.multi_hand_landmarks and results.multi_handedness:
            hands_count = len(results.multi_hand_landmarks)
            session.empty_hand_counter = 0

            for hand_landmarks, handedness in zip(
                results.multi_hand_landmarks, results.multi_handedness
            ):
                # Extract 21 points for ML feature vector
                pts = np.array(
                    [[lm.x, lm.y, lm.z] for lm in hand_landmarks.landmark],
                    dtype=np.float32,
                )
                norm_pts = normalize_landmarks(pts)

                # Determine hand label: 'Left' or 'Right'
                hand_label = handedness.classification[0].label

                # INVARIANT: 100% of the baseline training dataset was recorded in slot [63:126].
                # When 1 hand is present, ensure features populate [63:126] so recognition
                # never fails due to MediaPipe handedness confusion.
                if hands_count == 1:
                    feature_vector[63:126] = norm_pts
                elif hand_label == "Left":
                    feature_vector[0:63] = norm_pts
                else:
                    feature_vector[63:126] = norm_pts

                # Extract raw points for client-side neon canvas rendering
                hand_pts = [
                    {"x": float(lm.x), "y": float(lm.y), "z": float(lm.z)}
                    for lm in hand_landmarks.landmark
                ]
                raw_landmarks.append(hand_pts)

            # Compute landmark velocity relative to session's previous frame
            velocity = 0.0
            if session.prev_frame_features is not None:
                diff = feature_vector - session.prev_frame_features
                velocity = float(np.linalg.norm(diff) / np.sqrt(126))

            session.prev_frame_features = feature_vector.copy()
            session.sequence_buffer.append(feature_vector)
            session.velocity_window.append(velocity)
            smoothed_vel = sum(session.velocity_window) / len(session.velocity_window)

            # Route to Static MLP or Dynamic LSTM
            raw_label, raw_conf, active_branch = self.engine.route_and_predict(
                mode=session.mode,
                feature_vector=feature_vector,
                sequence_buffer=session.sequence_buffer,
                smoothed_velocity=smoothed_vel,
                velocity_threshold=session.velocity_threshold,
            )

            # Stabilize prediction with temporal consensus smoother
            smoothed = session.smoother.update(
                raw_label=raw_label,
                confidence=raw_conf,
                hands_detected=hands_count,
            )

            is_idle = smoothed.label == PredictionSmoother.IDLE_LABEL
            final_label = None if is_idle else smoothed.label

            # Handle new spoken trigger and transcript history
            if smoothed.is_new_trigger and not is_idle:
                session.transcript.append(smoothed.label)
                if len(session.transcript) > 50:
                    session.transcript = session.transcript[-50:]

            return (
                final_label,
                float(smoothed.confidence),
                active_branch,
                hands_count,
                bool(smoothed.is_new_trigger and not is_idle),
                raw_landmarks,
            )

        # No hands detected in current frame
        session.empty_hand_counter += 1
        if session.empty_hand_counter >= 10:
            session.sequence_buffer.clear()
            session.velocity_window.clear()
            session.prev_frame_features = None

        smoothed = session.smoother.update(
            raw_label=None,
            confidence=0.0,
            hands_detected=0,
        )

        return None, 0.0, "IDLE", 0, False, []
