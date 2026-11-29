/**
 * Sign Language Recognition — Front-End Web Application
 * Handles camera ingestion, WebSocket streaming with backpressure,
 * canvas neon skeleton drawing, and HTML5 Web Speech API audio.
 */

// MediaPipe 21-joint skeletal connection topology
const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],       // Thumb
  [0, 5], [5, 6], [6, 7], [7, 8],       // Index
  [5, 9], [9, 10], [10, 11], [11, 12],   // Middle
  [9, 13], [13, 14], [14, 15], [15, 16], // Ring
  [13, 17], [17, 18], [18, 19], [19, 20],// Pinky
  [0, 17]                               // Palm base
];

class SignLanguageWebApp {
  constructor() {
    // DOM Element References
    this.video = document.getElementById("webcam-video");
    this.overlayCanvas = document.getElementById("overlay-canvas");
    this.overlayCtx = this.overlayCanvas.getContext("2d");
    this.captureCanvas = document.getElementById("capture-canvas");
    this.captureCtx = this.captureCanvas.getContext("2d", { willReadFrequently: true });
    this.placeholder = document.getElementById("video-placeholder");
    this.alertBanner = document.getElementById("alert-banner");

    // Controls
    this.btnToggleCamera = document.getElementById("btn-toggle-camera");
    this.btnStartHero = document.getElementById("btn-start-hero");
    this.btnToggleAudio = document.getElementById("btn-toggle-audio");
    this.modeButtons = document.querySelectorAll(".btn-mode");
    this.confSlider = document.getElementById("conf-slider");
    this.confSliderVal = document.getElementById("conf-slider-val");
    this.velSlider = document.getElementById("vel-slider");
    this.velSliderVal = document.getElementById("vel-slider-val");
    this.settingsSaved = document.getElementById("settings-status");
    this.btnClearTranscript = document.getElementById("btn-clear-transcript");
    this.btnCopyTranscript = document.getElementById("btn-copy-transcript");

    // Phase 1 UI Elements
    this.framingGuide = document.getElementById("framing-guide");
    this.framingStatusText = document.getElementById("framing-status-text");
    this.btnToggleFullscreen = document.getElementById("btn-toggle-fullscreen");
    this.videoContainer = document.querySelector(".video-container");

    this.sentenceOutput = document.getElementById("sentence-output");
    this.btnAddSpace = document.getElementById("btn-add-space");
    this.btnBackspace = document.getElementById("btn-backspace");
    this.btnSpeakSentence = document.getElementById("btn-speak-sentence");
    this.sentenceWords = [];

    this.btnOpenGuide = document.getElementById("btn-open-guide");
    this.btnCloseGuide = document.getElementById("btn-close-guide");
    this.btnGotIt = document.getElementById("btn-got-it");
    this.modalSignGuide = document.getElementById("modal-sign-guide");

    // Phase 2: Radial Confidence Ring & Practice Quiz Elements
    this.radialProgress = document.getElementById("radial-progress");
    this.triggerBadge = document.getElementById("trigger-badge");
    this.confGateStatus = document.getElementById("conf-gate-status");

    this.btnTogglePractice = document.getElementById("btn-toggle-practice");
    this.practicePanel = document.getElementById("practice-panel");
    this.quizScoreEl = document.getElementById("quiz-score");
    this.quizStreakEl = document.getElementById("quiz-streak");
    this.quizTargetBadge = document.getElementById("quiz-target-badge");
    this.quizTargetDesc = document.getElementById("quiz-target-desc");
    this.quizHoldText = document.getElementById("quiz-hold-text");
    this.quizHoldFill = document.getElementById("quiz-hold-fill");
    this.btnQuizSkip = document.getElementById("btn-quiz-skip");
    this.btnQuizExit = document.getElementById("btn-quiz-exit");

    this.isPracticeMode = false;
    this.quizScore = 0;
    this.quizStreak = 0;
    this.quizHoldDuration = 0.0;
    this.quizTargets = [
      "Peace", "1", "C", "2", "ThumbsUp", "3", "A", "4", "B", "5", "ILoveYou", "Stop", "Hello", "ThankYou", "Yes"
    ];
    this.quizTargetIndex = 0;
    this.quizTarget = "Peace";
    this.quizTargetGuides = {
      Peace: { badge: "Peace ✌️", desc: "Extend index & middle fingers in a 'V' shape." },
      C: { badge: "C 🤏", desc: "Curve fingers & thumb to form a 'C' shape." },
      ThumbsUp: { badge: "ThumbsUp 👍", desc: "Tight closed fist with thumb extended straight up." },
      A: { badge: "A ✊", desc: "Closed fist with thumb upright along index finger." },
      B: { badge: "B ✋", desc: "Open flat palm with 4 fingers upright, thumb folded across palm." },
      "1": { badge: "1 ☝️", desc: "Extend index finger straight up, fold other fingers with thumb." },
      "2": { badge: "2 ✌️", desc: "Extend index & middle fingers upright." },
      "3": { badge: "3 🤟", desc: "ASL 3: Extend thumb, index, and middle fingers upright." },
      "4": { badge: "4 🖖", desc: "Extend 4 fingers upright, fold thumb across palm." },
      "5": { badge: "5 🖐️", desc: "Open palm with all 5 fingers fully spread." },
      ILoveYou: { badge: "I Love You 🤟", desc: "Extend thumb, index, and pinky; fold middle and ring fingers." },
      Stop: { badge: "Stop 🛑", desc: "Flat hand with palm facing camera, fingers together." },
      Hello: { badge: "Hello 👋", desc: "Open palm facing camera waved side-to-side smoothly." },
      ThankYou: { badge: "ThankYou 🙏", desc: "Touch fingers near chin and move outward to camera." },
      Yes: { badge: "Yes ✊", desc: "Closed fist nodding up and down twice." },
    };

    // Phase 3: Two-Way Accessibility Bridge (Voice-to-Sign)
    this.btnToggleMic = document.getElementById("btn-toggle-mic");
    this.micIcon = document.getElementById("mic-icon");
    this.micText = document.getElementById("mic-text");
    this.voiceTranscriptText = document.getElementById("voice-transcript-text");
    this.voiceSignsStream = document.getElementById("voice-signs-stream");
    this.isListening = false;
    this.speechRecognition = null;
    this.voiceMatchMap = {
      hello: { name: "Hello", icon: "👋" },
      hi: { name: "Hello", icon: "👋" },
      thanks: { name: "ThankYou", icon: "🙏" },
      thank: { name: "ThankYou", icon: "🙏" },
      yes: { name: "Yes", icon: "✊" },
      yeah: { name: "Yes", icon: "✊" },
      peace: { name: "Peace", icon: "✌️" },
      victory: { name: "Peace", icon: "✌️" },
      thumbs: { name: "ThumbsUp", icon: "👍" },
      good: { name: "ThumbsUp", icon: "👍" },
      great: { name: "ThumbsUp", icon: "👍" },
      a: { name: "A", icon: "✊" },
      b: { name: "B", icon: "✋" },
      c: { name: "C", icon: "🤏" },
      "1": { name: "1", icon: "☝️" },
      one: { name: "1", icon: "☝️" },
      "2": { name: "2", icon: "✌️" },
      two: { name: "2", icon: "✌️" },
      "3": { name: "3", icon: "🤟" },
      three: { name: "3", icon: "🤟" },
      "4": { name: "4", icon: "🖖" },
      four: { name: "4", icon: "🖖" },
      "5": { name: "5", icon: "🖐️" },
      five: { name: "5", icon: "🖐️" },
      love: { name: "ILoveYou", icon: "🤟" },
      "i love you": { name: "ILoveYou", icon: "🤟" },
      stop: { name: "Stop", icon: "🛑" },
      halt: { name: "Stop", icon: "🛑" },
      wait: { name: "Stop", icon: "🛑" },
    };

    // HUD Display Elements
    this.signOutput = document.getElementById("sign-output");
    this.confPercent = document.getElementById("conf-percent");
    this.confBar = document.getElementById("conf-bar");
    this.fpsVal = document.getElementById("fps-val");
    this.handsVal = document.getElementById("hands-val");
    this.branchVal = document.getElementById("branch-val");
    this.connBadge = document.getElementById("conn-badge");
    this.connText = document.getElementById("conn-text");
    this.transcriptFeed = document.getElementById("transcript-feed");

    // State
    this.isCameraActive = false;
    this.mediaStream = null;
    this.ws = null;
    this.isProcessing = false;
    this.lastFrameSendTime = 0;
    this.watchdogTimer = null;
    this.speechEnabled = true;
    this.currentMode = "AUTO";
    this.reconnectAttempts = 0;
    this.reconnectTimer = null;
    this.settingsDebounceTimer = null;

    this.init();
  }

  async init() {
    this.bindEvents();
    await this.fetchSystemStatus();
    await this.fetchVocabulary();
    this.connectWebSocket();
  }

  bindEvents() {
    this.btnToggleCamera.addEventListener("click", () => this.toggleCamera());
    if (this.btnStartHero) {
      this.btnStartHero.addEventListener("click", () => this.startCamera());
    }

    this.btnToggleAudio.addEventListener("click", () => this.toggleAudio());

    this.modeButtons.forEach((btn) => {
      btn.addEventListener("click", (e) => {
        this.modeButtons.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        this.currentMode = btn.dataset.mode;
        this.scheduleSettingsUpdate();
      });
    });

    this.confSlider.addEventListener("input", (e) => {
      this.confSliderVal.textContent = parseFloat(e.target.value).toFixed(2);
      this.scheduleSettingsUpdate();
    });

    this.velSlider.addEventListener("input", (e) => {
      this.velSliderVal.textContent = parseFloat(e.target.value).toFixed(3);
      this.scheduleSettingsUpdate();
    });

    this.btnClearTranscript.addEventListener("click", () => this.clearTranscript());
    this.btnCopyTranscript.addEventListener("click", () => this.copyTranscript());

    // Phase 1 Listeners
    if (this.btnToggleFullscreen) {
      this.btnToggleFullscreen.addEventListener("click", () => this.toggleFullscreen());
    }
    if (this.btnAddSpace) {
      this.btnAddSpace.addEventListener("click", () => this.addSpace());
    }
    if (this.btnBackspace) {
      this.btnBackspace.addEventListener("click", () => this.backspace());
    }
    if (this.btnSpeakSentence) {
      this.btnSpeakSentence.addEventListener("click", () => this.speakSentence());
    }
    if (this.btnOpenGuide) {
      this.btnOpenGuide.addEventListener("click", () => this.openGuide());
    }
    if (this.btnCloseGuide) {
      this.btnCloseGuide.addEventListener("click", () => this.closeGuide());
    }
    if (this.btnGotIt) {
      this.btnGotIt.addEventListener("click", () => this.closeGuide());
    }
    if (this.modalSignGuide) {
      this.modalSignGuide.addEventListener("click", (e) => {
        if (e.target === this.modalSignGuide) this.closeGuide();
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "Escape") this.closeGuide();
      });
    }

    // Phase 2 & 3 Listeners
    if (this.btnTogglePractice) {
      this.btnTogglePractice.addEventListener("click", () => this.togglePracticeMode());
    }
    if (this.btnQuizSkip) {
      this.btnQuizSkip.addEventListener("click", () => this.nextQuizTarget());
    }
    if (this.btnQuizExit) {
      this.btnQuizExit.addEventListener("click", () => this.togglePracticeMode(false));
    }
    if (this.btnToggleMic) {
      this.btnToggleMic.addEventListener("click", () => this.toggleMic());
    }

    window.addEventListener("resize", () => this.syncCanvasSize());
    window.addEventListener("beforeunload", () => this.cleanup());
  }

  // -------------------------------------------------------------------------
  // REST API Client
  // -------------------------------------------------------------------------

  async fetchSystemStatus() {
    try {
      const res = await fetch("/api/status");
      if (!res.ok) throw new Error("Status check failed");
      const data = await res.json();

      if (!data.static_model && !data.dynamic_model) {
        this.showAlert(
          "⚠️ Notice: No trained models detected on server. Hand tracking is active, but gestures cannot be recognized until models are trained."
        );
      }
    } catch (err) {
      console.warn("Could not reach /api/status:", err);
    }
  }

  async fetchVocabulary() {
    try {
      const res = await fetch("/api/vocabulary");
      if (!res.ok) return;
      const data = await res.json();

      if (data.static && data.static.length > 0) {
        const staticContainer = document.getElementById("vocab-static");
        staticContainer.innerHTML = data.static
          .map((sign) => `<span class="pill">${sign}</span>`)
          .join("");
      }

      if (data.dynamic && data.dynamic.length > 0) {
        const dynamicContainer = document.getElementById("vocab-dynamic");
        dynamicContainer.innerHTML = data.dynamic
          .map((sign) => `<span class="pill pill-dyn">${sign}</span>`)
          .join("");
      }
    } catch (err) {
      console.warn("Could not reach /api/vocabulary:", err);
    }
  }

  scheduleSettingsUpdate() {
    clearTimeout(this.settingsDebounceTimer);
    this.settingsDebounceTimer = setTimeout(async () => {
      const payload = {
        mode: this.currentMode,
        confidence_threshold: parseFloat(this.confSlider.value),
        velocity_threshold: parseFloat(this.velSlider.value),
      };

      try {
        const res = await fetch("/api/settings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          this.showSettingsSaved();
          if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({ type: "settings", ...payload }));
          }
        }
      } catch (err) {
        console.warn("Settings update failed:", err);
      }
    }, 250);
  }

  showSettingsSaved() {
    this.settingsSaved.classList.add("visible");
    setTimeout(() => this.settingsSaved.classList.remove("visible"), 1200);
  }

  showAlert(msg) {
    this.alertBanner.textContent = msg;
    this.alertBanner.classList.remove("hidden");
  }

  hideAlert() {
    this.alertBanner.classList.add("hidden");
  }

  // -------------------------------------------------------------------------
  // Camera Management
  // -------------------------------------------------------------------------

  async toggleCamera() {
    if (this.isCameraActive) {
      this.stopCamera();
    } else {
      await this.startCamera();
    }
  }

  async startCamera() {
    this.hideAlert();
    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: "user",
          frameRate: { ideal: 30 },
        },
        audio: false,
      });

      this.video.srcObject = this.mediaStream;
      await this.video.play();

      this.isCameraActive = true;
      this.placeholder.classList.add("hidden");
      if (this.framingGuide) this.framingGuide.classList.remove("hidden");
      document.getElementById("camera-btn-text").textContent = "Stop Camera";
      document.getElementById("camera-btn-icon").textContent = "⏹";

      this.syncCanvasSize();
      this.startFrameLoop();
    } catch (err) {
      console.error("Camera access error:", err);
      let errMsg = "Unable to access camera.";
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        errMsg = "Camera permission denied. Please allow camera access in your browser address bar.";
      } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
        errMsg = "No camera device found on this system.";
      }
      this.showAlert(errMsg);
    }
  }

  stopCamera() {
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop());
      this.mediaStream = null;
    }
    this.video.srcObject = null;
    this.isCameraActive = false;
    this.placeholder.classList.remove("hidden");
    if (this.framingGuide) this.framingGuide.classList.add("hidden");
    document.getElementById("camera-btn-text").textContent = "Start Camera";
    document.getElementById("camera-btn-icon").textContent = "▶";
    this.clearCanvas();
  }

  syncCanvasSize() {
    if (this.video.videoWidth) {
      this.overlayCanvas.width = this.video.clientWidth;
      this.overlayCanvas.height = this.video.clientHeight;
    }
  }

  clearCanvas() {
    this.overlayCtx.clearRect(0, 0, this.overlayCanvas.width, this.overlayCanvas.height);
  }

  // -------------------------------------------------------------------------
  // WebSocket Connection & Frame Streaming
  // -------------------------------------------------------------------------

  connectWebSocket() {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = window.location.host;
    const wsUrl = `${protocol}//${host}/ws/stream`;

    this.updateConnStatus("connecting", "Connecting...");
    this.ws = new WebSocket(wsUrl);

    this.ws.onopen = () => {
      this.reconnectAttempts = 0;
      clearTimeout(this.reconnectTimer);
      this.updateConnStatus("connected", "Connected");
    };

    this.ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        this.handleServerMessage(msg);
      } catch (err) {
        console.error("Error parsing WebSocket message:", err);
      }
    };

    this.ws.onclose = () => {
      this.updateConnStatus("disconnected", "Disconnected");
      this.isProcessing = false;
      this.scheduleReconnect();
    };

    this.ws.onerror = (err) => {
      console.warn("WebSocket error:", err);
      this.ws.close();
    };
  }

  updateConnStatus(state, label) {
    this.connBadge.className = `badge badge-${state}`;
    this.connText.textContent = label;
  }

  scheduleReconnect() {
    const delay = Math.min(1000 * Math.pow(1.5, this.reconnectAttempts), 8000);
    this.reconnectAttempts++;
    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => {
      console.log(`Reconnecting WebSocket (attempt ${this.reconnectAttempts})...`);
      this.connectWebSocket();
    }, delay);
  }

  startFrameLoop() {
    const sendNext = () => {
      if (!this.isCameraActive) return;

      const now = performance.now();
      // Cap at ~30 FPS (minimum 33ms interval)
      if (now - this.lastFrameSendTime >= 33 && !this.isProcessing) {
        this.captureAndSendFrame();
      }

      requestAnimationFrame(sendNext);
    };

    requestAnimationFrame(sendNext);
  }

  captureAndSendFrame() {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    if (this.video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;

    // Draw offscreen at optimized 320x240 resolution for high-FPS, low-latency streaming
    this.captureCanvas.width = 320;
    this.captureCanvas.height = 240;
    this.captureCtx.drawImage(this.video, 0, 0, 320, 240);
    const jpegData = this.captureCanvas.toDataURL("image/jpeg", 0.65);

    const payload = {
      type: "frame",
      data: jpegData,
      mode: this.currentMode,
      timestamp: performance.now(),
    };

    this.isProcessing = true;
    this.lastFrameSendTime = performance.now();
    this.ws.send(JSON.stringify(payload));

    // Watchdog timer: reset lock after 1.0s if response drops to prevent deadlock
    clearTimeout(this.watchdogTimer);
    this.watchdogTimer = setTimeout(() => {
      this.isProcessing = false;
    }, 1000);
  }

  handleServerMessage(msg) {
    if (msg.type === "prediction") {
      this.isProcessing = false;
      clearTimeout(this.watchdogTimer);
      this.updateHUD(msg);
      this.drawLandmarksOverlay(msg.landmarks);

      if (msg.is_new_trigger && msg.label) {
        this.showTriggerBadge();
        if (!this.isPracticeMode) {
          this.addWordToSentence(msg.label);
          this.speakLabel(msg.label);
        }
      }

      if (this.isPracticeMode) {
        this.processPracticeFrame(msg);
      }
    } else if (msg.type === "reset_ack") {
      this.sentenceWords = [];
      this.renderSentence();
      this.renderTranscript([]);
    }
  }

  // -------------------------------------------------------------------------
  // UI Rendering & Canvas Overlay
  // -------------------------------------------------------------------------

  updateHUD(msg) {
    // Label display
    const label = msg.label || "Idle";
    this.signOutput.textContent = label;
    this.signOutput.style.color = msg.label ? "#00e676" : "#8b9bb4";

    // Circular Radial & Bar Confidence gauges
    const conf = msg.confidence || 0.0;
    const percent = Math.round(conf * 100);
    this.confPercent.textContent = `${percent}%`;
    this.confBar.style.width = `${percent}%`;

    if (this.radialProgress) {
      const circumference = 314.16;
      const offset = circumference - (conf * circumference);
      this.radialProgress.style.strokeDashoffset = offset;

      if (conf >= 0.85) {
        this.radialProgress.style.stroke = "#00e676";
      } else if (conf >= 0.70) {
        this.radialProgress.style.stroke = "#00e5ff";
      } else if (conf >= 0.40) {
        this.radialProgress.style.stroke = "#ffd740";
      } else {
        this.radialProgress.style.stroke = "rgba(255, 255, 255, 0.15)";
      }
    }

    if (this.confGateStatus) {
      if (msg.hands_count === 0) {
        this.confGateStatus.textContent = "Waiting for hand...";
      } else if (conf >= 0.70) {
        this.confGateStatus.textContent = "✓ Gate Passed";
      } else {
        this.confGateStatus.textContent = "Holding gesture...";
      }
    }

    // Metrics
    this.fpsVal.textContent = msg.fps || 0;
    this.handsVal.textContent = msg.hands_count || 0;
    this.branchVal.textContent = msg.active_branch || "IDLE";

    // Viewfinder Framing Guide state
    if (this.framingGuide) {
      if (msg.hands_count > 0) {
        this.framingGuide.classList.add("tracking-active");
        if (this.framingStatusText) this.framingStatusText.textContent = "✓ Hand Tracked";
      } else {
        this.framingGuide.classList.remove("tracking-active");
        if (this.framingStatusText) this.framingStatusText.textContent = "Keep Hand Inside";
      }
    }

    // Transcript
    if (msg.transcript) {
      this.renderTranscript(msg.transcript);
    }
  }

  drawLandmarksOverlay(handsList) {
    this.clearCanvas();
    if (!handsList || handsList.length === 0) return;

    if (
      this.video.clientWidth > 0 &&
      (this.overlayCanvas.width !== this.video.clientWidth ||
        this.overlayCanvas.height !== this.video.clientHeight)
    ) {
      this.syncCanvasSize();
    }

    const w = this.overlayCanvas.width;
    const h = this.overlayCanvas.height;

    this.overlayCtx.save();

    handsList.forEach((hand) => {
      // 1. Draw connecting skeleton lines
      this.overlayCtx.strokeStyle = "rgba(0, 229, 255, 0.75)";
      this.overlayCtx.lineWidth = 2.5;
      this.overlayCtx.lineCap = "round";
      this.overlayCtx.shadowColor = "#00e5ff";
      this.overlayCtx.shadowBlur = 8;

      HAND_CONNECTIONS.forEach(([i, j]) => {
        if (hand[i] && hand[j]) {
          const x1 = hand[i].x * w;
          const y1 = hand[i].y * h;
          const x2 = hand[j].x * w;
          const y2 = hand[j].y * h;

          this.overlayCtx.beginPath();
          this.overlayCtx.moveTo(x1, y1);
          this.overlayCtx.lineTo(x2, y2);
          this.overlayCtx.stroke();
        }
      });

      // 2. Draw 21 joint landmark nodes
      hand.forEach((joint, idx) => {
        const x = joint.x * w;
        const y = joint.y * h;

        this.overlayCtx.beginPath();
        this.overlayCtx.arc(x, y, idx === 0 ? 5 : 3.5, 0, 2 * Math.PI);
        this.overlayCtx.fillStyle = idx === 0 ? "#ffd740" : "#ffffff";
        this.overlayCtx.shadowColor = "#00e5ff";
        this.overlayCtx.shadowBlur = 6;
        this.overlayCtx.fill();
      });
    });

    this.overlayCtx.restore();
  }

  renderTranscript(transcriptList) {
    if (!transcriptList || transcriptList.length === 0) {
      this.transcriptFeed.innerHTML =
        '<p class="transcript-empty">Recognized signs will appear here in chronological order...</p>';
      return;
    }

    this.transcriptFeed.innerHTML = transcriptList
      .map((item) => `<span class="transcript-tag">${item}</span>`)
      .join("");

    this.transcriptFeed.scrollTop = this.transcriptFeed.scrollHeight;
  }

  // -------------------------------------------------------------------------
  // Speech Synthesis & Transcript Actions
  // -------------------------------------------------------------------------

  toggleAudio() {
    this.speechEnabled = !this.speechEnabled;
    const icon = document.getElementById("audio-icon");
    const text = document.getElementById("audio-text");

    if (this.speechEnabled) {
      this.btnToggleAudio.classList.add("btn-audio-active");
      icon.textContent = "🔊";
      text.textContent = "Audio: ON";
    } else {
      this.btnToggleAudio.classList.remove("btn-audio-active");
      icon.textContent = "🔇";
      text.textContent = "Audio: OFF";
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    }
  }

  speakLabel(label) {
    if (!this.speechEnabled || !label || !("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel(); // Cancel any lingering queued words
    const utterance = new SpeechSynthesisUtterance(label);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  }

  // -------------------------------------------------------------------------
  // Sentence Builder & Composition
  // -------------------------------------------------------------------------

  addWordToSentence(word) {
    if (!word) return;
    this.sentenceWords.push(word);
    this.renderSentence();
  }

  addSpace() {
    if (this.sentenceWords.length > 0 && this.sentenceWords[this.sentenceWords.length - 1] !== " ") {
      this.sentenceWords.push(" ");
      this.renderSentence();
    }
  }

  backspace() {
    if (this.sentenceWords.length > 0) {
      this.sentenceWords.pop();
      this.renderSentence();
    }
  }

  getSentenceString() {
    let result = "";
    for (let i = 0; i < this.sentenceWords.length; i++) {
      const w = this.sentenceWords[i];
      if (w === " ") {
        result += " ";
      } else {
        if (result.length > 0 && !result.endsWith(" ")) {
          result += " ";
        }
        result += w;
      }
    }
    return result.trim();
  }

  renderSentence() {
    if (!this.sentenceOutput) return;
    const text = this.getSentenceString();
    if (!text) {
      this.sentenceOutput.innerHTML =
        '<span class="sentence-placeholder">Signs will compose a sentence here automatically...</span>';
    } else {
      this.sentenceOutput.textContent = text;
    }
  }

  speakSentence() {
    const text = this.getSentenceString();
    if (text) {
      this.speakLabel(text);
    }
  }

  // -------------------------------------------------------------------------
  // Sign Cheatsheet Guide & Fullscreen
  // -------------------------------------------------------------------------

  openGuide() {
    if (this.modalSignGuide) {
      this.modalSignGuide.classList.remove("hidden");
    }
  }

  closeGuide() {
    if (this.modalSignGuide) {
      this.modalSignGuide.classList.add("hidden");
    }
  }

  toggleFullscreen() {
    if (!this.videoContainer) return;
    if (!document.fullscreenElement) {
      this.videoContainer.requestFullscreen().catch((err) => {
        console.warn("Fullscreen error:", err);
      });
      const icon = document.getElementById("fullscreen-icon");
      if (icon) icon.textContent = "🗗";
    } else {
      document.exitFullscreen().catch((err) => {
        console.warn("Exit fullscreen error:", err);
      });
      const icon = document.getElementById("fullscreen-icon");
      if (icon) icon.textContent = "⛶";
    }
  }

  clearTranscript() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: "reset" }));
    }
    this.sentenceWords = [];
    this.renderSentence();
    this.renderTranscript([]);
  }

  copyTranscript() {
    const sentence = this.getSentenceString();
    const tags = Array.from(this.transcriptFeed.querySelectorAll(".transcript-tag")).map(
      (el) => el.textContent
    );
    const textToCopy = sentence || tags.join(" ");
    if (!textToCopy) return;

    navigator.clipboard.writeText(textToCopy).then(() => {
      const orig = this.btnCopyTranscript.textContent;
      this.btnCopyTranscript.textContent = "✓ Copied!";
      setTimeout(() => {
        this.btnCopyTranscript.textContent = orig;
      }, 1500);
    });
  }

  showTriggerBadge() {
    if (!this.triggerBadge) return;
    this.triggerBadge.classList.remove("hidden");
    clearTimeout(this.triggerBadgeTimer);
    this.triggerBadgeTimer = setTimeout(() => {
      this.triggerBadge.classList.add("hidden");
    }, 850);
  }

  // -------------------------------------------------------------------------
  // Phase 2: Practice & Quiz Mode Logic
  // -------------------------------------------------------------------------

  togglePracticeMode(forceState) {
    this.isPracticeMode = typeof forceState === "boolean" ? forceState : !this.isPracticeMode;
    const label = document.getElementById("practice-btn-label");

    if (this.btnTogglePractice) {
      if (this.isPracticeMode) {
        this.btnTogglePractice.classList.add("active");
        if (label) label.textContent = "Exit Quiz";
      } else {
        this.btnTogglePractice.classList.remove("active");
        if (label) label.textContent = "Practice Quiz";
      }
    }

    if (this.practicePanel) {
      if (this.isPracticeMode) {
        this.practicePanel.classList.remove("hidden");
        this.updateQuizUI();
      } else {
        this.practicePanel.classList.add("hidden");
        this.quizHoldDuration = 0.0;
        this.updateQuizHoldBar();
      }
    }
  }

  nextQuizTarget() {
    this.quizTargetIndex = (this.quizTargetIndex + 1) % this.quizTargets.length;
    this.quizTarget = this.quizTargets[this.quizTargetIndex];
    this.quizHoldDuration = 0.0;
    this.updateQuizUI();
  }

  updateQuizUI() {
    const info = this.quizTargetGuides[this.quizTarget] || { badge: this.quizTarget, desc: "" };
    if (this.quizTargetBadge) this.quizTargetBadge.textContent = info.badge;
    if (this.quizTargetDesc) this.quizTargetDesc.textContent = info.desc;
    if (this.quizScoreEl) this.quizScoreEl.textContent = this.quizScore;
    if (this.quizStreakEl) this.quizStreakEl.textContent = `${this.quizStreak} 🔥`;
    this.updateQuizHoldBar();
  }

  updateQuizHoldBar() {
    const fraction = Math.min(1.0, this.quizHoldDuration / 1.0);
    const percent = Math.round(fraction * 100);
    if (this.quizHoldFill) this.quizHoldFill.style.width = `${percent}%`;
    if (this.quizHoldText) this.quizHoldText.textContent = `${this.quizHoldDuration.toFixed(1)}s / 1.0s`;
  }

  processPracticeFrame(msg) {
    if (!this.isPracticeMode || !this.quizTarget) return;

    if (msg.label === this.quizTarget && msg.confidence >= 0.70) {
      this.quizHoldDuration += 0.033; // ~30 FPS frame delta
      this.updateQuizHoldBar();

      if (this.quizHoldDuration >= 1.0) {
        // Target achieved!
        this.quizScore += 100;
        this.quizStreak += 1;
        this.playSuccessChime();

        // Celebratory flash on badge
        if (this.quizTargetBadge) {
          this.quizTargetBadge.textContent = `✓ ${this.quizTarget} (+100!)`;
        }

        setTimeout(() => {
          this.nextQuizTarget();
        }, 1200);
      }
    } else {
      this.quizHoldDuration = Math.max(0.0, this.quizHoldDuration - 0.04);
      this.updateQuizHoldBar();
    }
  }

  playSuccessChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";

      const now = ctx.currentTime;
      osc.frequency.setValueAtTime(523.25, now);        // C5
      osc.frequency.setValueAtTime(659.25, now + 0.09); // E5
      osc.frequency.setValueAtTime(783.99, now + 0.18); // G5
      osc.frequency.setValueAtTime(1046.50, now + 0.27);// C6

      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

      osc.start(now);
      osc.stop(now + 0.5);
    } catch (e) {
      console.warn("Web Audio chime failed:", e);
    }
  }

  // -------------------------------------------------------------------------
  // Phase 3: Two-Way Accessibility Bridge (Voice-to-Sign)
  // -------------------------------------------------------------------------

  toggleMic() {
    if (this.isListening) {
      this.stopMic();
    } else {
      this.startMic();
    }
  }

  startMic() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      alert("Web Speech Recognition is not supported in this browser. Please use Google Chrome or Edge.");
      return;
    }

    try {
      this.speechRecognition = new SpeechRec();
      this.speechRecognition.continuous = true;
      this.speechRecognition.interimResults = true;
      this.speechRecognition.lang = "en-US";

      this.speechRecognition.onstart = () => {
        this.isListening = true;
        if (this.btnToggleMic) this.btnToggleMic.classList.add("listening");
        if (this.micIcon) this.micIcon.textContent = "🛑";
        if (this.micText) this.micText.textContent = "Stop";
      };

      this.speechRecognition.onresult = (event) => {
        let transcript = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        this.handleVoiceTranscript(transcript);
      };

      this.speechRecognition.onerror = (event) => {
        console.warn("Speech recognition error:", event.error);
        if (event.error === "not-allowed") {
          alert("Microphone permission denied. Please allow microphone access in address bar.");
          this.stopMic();
        }
      };

      this.speechRecognition.onend = () => {
        if (this.isListening) {
          try { this.speechRecognition.start(); } catch (e) {}
        } else {
          this.stopMic();
        }
      };

      this.speechRecognition.start();
    } catch (err) {
      console.error("Failed to start speech recognition:", err);
      this.stopMic();
    }
  }

  stopMic() {
    this.isListening = false;
    if (this.speechRecognition) {
      try { this.speechRecognition.stop(); } catch (e) {}
      this.speechRecognition = null;
    }
    if (this.btnToggleMic) this.btnToggleMic.classList.remove("listening");
    if (this.micIcon) this.micIcon.textContent = "🎤";
    if (this.micText) this.micText.textContent = "Listen";
  }

  handleVoiceTranscript(transcript) {
    if (!transcript) return;
    if (this.voiceTranscriptText) {
      this.voiceTranscriptText.textContent = `"${transcript}"`;
    }

    const words = transcript.toLowerCase().replace(/[^a-z0-9 ]/g, "").split(/\s+/);
    const matched = [];

    words.forEach((w) => {
      if (this.voiceMatchMap[w]) {
        matched.push(this.voiceMatchMap[w]);
      }
    });

    if (this.voiceSignsStream) {
      if (matched.length === 0) {
        this.voiceSignsStream.innerHTML =
          '<span class="no-voice-signs">Listening... speak words like "Hello", "Thank you", "Yes", "Peace"</span>';
      } else {
        this.voiceSignsStream.innerHTML = matched
          .map(
            (item) =>
              `<div class="voice-sign-card-pill"><span class="icon">${item.icon}</span><span>${item.name}</span></div>`
          )
          .join("");
        this.voiceSignsStream.scrollLeft = this.voiceSignsStream.scrollWidth;
      }
    }
  }

  cleanup() {
    this.stopCamera();
    if (this.ws) {
      this.ws.close();
    }
    clearTimeout(this.reconnectTimer);
    clearTimeout(this.watchdogTimer);
  }
}

// Instantiate on DOM load
document.addEventListener("DOMContentLoaded", () => {
  window.app = new SignLanguageWebApp();
});
