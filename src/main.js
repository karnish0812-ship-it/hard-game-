"use strict";

(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  let lastTimestamp = 0;
  let accumulator = 0;

  /**
   * Maps client pointer coordinates to the 1280x720 logical canvas space.
   */
  function updatePointerPosition(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = GAME_CONFIG.WIDTH / rect.width;
    const scaleY = GAME_CONFIG.HEIGHT / rect.height;
    inputState.pointerX = (clientX - rect.left) * scaleX;
    inputState.pointerY = (clientY - rect.top) * scaleY;
  }

  /**
   * Handles primary action (Start / Advance / Restart) based on current phase.
   */
  function handlePrimaryAction() {
    switch (gameState.phase) {
      case GAME_PHASES.TITLE:
        setGamePhase(GAME_PHASES.PLAYING);
        break;
      case GAME_PHASES.PAUSED:
        setGamePhase(GAME_PHASES.PLAYING);
        break;
      case GAME_PHASES.LEVEL_CLEAR: {
        gameState.level += 1;
        const cfg = getLevelConfig(gameState.level);
        gameState.targetTime = cfg.duration;
        tachState.overheat = 0;
        buildVineNetwork(cfg.lanes);
        initFlywheels(vineNetworkState);
        initSentries(gameState.level);
        initPredatorEyes(gameState.level);
        setGamePhase(GAME_PHASES.PLAYING);
        break;
      }
      case GAME_PHASES.GAME_OVER:
      case GAME_PHASES.VICTORY: {
        resetGameState();
        const cfg = getLevelConfig(gameState.level);
        gameState.targetTime = cfg.duration;
        buildVineNetwork(cfg.lanes);
        initFlywheels(vineNetworkState);
        initSentries(gameState.level);
        initPredatorEyes(gameState.level);
        setGamePhase(GAME_PHASES.PLAYING);
        break;
      }
      default:
        break;
    }
  }

  function bindInputListeners() {
    window.addEventListener("keydown", (e) => {
      if (e.code === "Space") {
        e.preventDefault();
        if (gameState.phase !== GAME_PHASES.PLAYING && !e.repeat) {
          handlePrimaryAction();
          return;
        }
        if (!inputState.softBrake && !e.repeat) {
          triggerBrakeRipple();
          playBrakeSfx();
        }
        inputState.softBrake = true;
      }

      if (e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        inputState.throttleHeld = true;
      }

      if (e.code === "Enter" && !e.repeat) {
        handlePrimaryAction();
      }

      if (e.code === "KeyP" || e.code === "Escape") {
        if (!e.repeat && (gameState.phase === GAME_PHASES.PLAYING || gameState.phase === GAME_PHASES.PAUSED)) {
          setGamePhase(gameState.phase === GAME_PHASES.PLAYING ? GAME_PHASES.PAUSED : GAME_PHASES.PLAYING);
        }
      }

      if (e.code === "KeyR" && !e.repeat) {
        resetGameState();
        const cfg = getLevelConfig(gameState.level);
        gameState.targetTime = cfg.duration;
        buildVineNetwork(cfg.lanes);
        initFlywheels(vineNetworkState);
        initSentries(gameState.level);
        initPredatorEyes(gameState.level);
        initVfx();
        setGamePhase(GAME_PHASES.PLAYING);
      }

      if (e.code === "Digit1" || e.code === "Digit2" || e.code === "Digit3" || e.code === "Digit4") {
        const idx = Number(e.code.replace("Digit", "")) - 1;
        chameleonState.activeIndex = idx;
        chameleonState.currentHue = PIGMENT_STATES[idx].hue;
        triggerShiftRipple(PIGMENT_STATES[idx].color);
        playPigmentShiftSfx(PIGMENT_STATES[idx].hue);
        onTachometerAdjusted(0.24);
      }

      if (e.code === "KeyA" || e.code === "ArrowLeft") {
        cyclePigment(-1);
      } else if (e.code === "KeyD" || e.code === "ArrowRight") {
        cyclePigment(1);
      }

      if (e.code === "KeyM" && !e.repeat) {
        toggleMute();
      }
    });

    window.addEventListener("keyup", (e) => {
      if (e.code === "Space") {
        inputState.softBrake = false;
      }
      if (e.code === "ArrowUp" || e.code === "KeyW") {
        inputState.throttleHeld = false;
      }
    });

    canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const step = e.deltaY < 0 ? 0.06 : -0.06;
        inputState.torqueDial = Math.max(0.15, Math.min(1.0, inputState.torqueDial + step));
        onTachometerAdjusted(0.16);
      },
      { passive: false }
    );

    canvas.addEventListener("pointerdown", (e) => {
      updatePointerPosition(e.clientX, e.clientY);
      if (gameState.phase !== GAME_PHASES.PLAYING) {
        handlePrimaryAction();
        return;
      }
      if (selectPigmentAt(inputState.pointerX, inputState.pointerY)) {
        return;
      }
      inputState.pointerDown = true;
      inputState.throttleHeld = true;
    });

    window.addEventListener("pointermove", (e) => {
      if (inputState.pointerDown) {
        updatePointerPosition(e.clientX, e.clientY);
      }
    });

    window.addEventListener("pointerup", () => {
      inputState.pointerDown = false;
      inputState.throttleHeld = false;
    });
  }

  /**
   * Fixed-timestep simulation update (runs at 60 Hz).
   */
  function fixedUpdate(dt) {
    if (gameState.phase === GAME_PHASES.PAUSED) {
      updateFlywheelHum(0, false);
      return;
    }

    gameState.elapsedTime += dt;
    gameState.phaseTimer += dt;
    updateRipples(dt);
    updateVfx(dt, vineNetworkState);

    if (gameState.phase === GAME_PHASES.PLAYING) {
      const targetRpm = inputState.softBrake
        ? 300
        : inputState.throttleHeld
        ? tachState.maxRpm * inputState.torqueDial
        : 900;
      tachState.rpm += (targetRpm - tachState.rpm) * Math.min(1, dt * 6);
      updateFlywheels(vineNetworkState, dt, inputState.throttleHeld);
      updateFlywheelHum(tachState.rpm / tachState.maxRpm, true);
      updateSentries(dt);
      updatePredatorEyes(dt);

      // Lose triggers: Overheat full, Sentry fully AWAKE, or Predator Overwhelm full
      const awakeSentry = sentryState.sentries.some((s) => s.alertState === SENTRY_ALERTS.AWAKE);
      if (tachState.overheat >= 1) {
        gameState.loseReason = "CORE OVERHEATED";
        playGameOverSfx();
        setGamePhase(GAME_PHASES.GAME_OVER);
      } else if (awakeSentry) {
        gameState.loseReason = "SENTRY AWAKENED";
        playGameOverSfx();
        setGamePhase(GAME_PHASES.GAME_OVER);
      } else if (predatorState.overwhelm >= 1) {
        gameState.loseReason = "PREDATOR OVERWHELMED";
        playGameOverSfx();
        setGamePhase(GAME_PHASES.GAME_OVER);
      } else if (gameState.phaseTimer >= gameState.targetTime && tachState.overheat < 0.8) {
        // Win trigger: survived target timer while keeping flywheels stable
        gameState.score += 1000 * gameState.level;
        gameState.highScore = Math.max(gameState.highScore, gameState.score);
        playLevelClearSfx();
        setGamePhase(gameState.level >= gameState.maxLevel ? GAME_PHASES.VICTORY : GAME_PHASES.LEVEL_CLEAR);
      }
    } else {
      // Gently idle the needle outside active play
      tachState.rpm += (900 - tachState.rpm) * Math.min(1, dt * 4);
      updateFlywheels(vineNetworkState, dt, false);
      updateFlywheelHum(0, false);
    }
  }

  /**
   * Renders the 1280x720 frame.
   */
  function render() {
    const { WIDTH, HEIGHT, COLORS } = GAME_CONFIG;

    ctx.save();
    if (vfxState.shakeTime > 0) {
      const sx = (Math.random() - 0.5) * vfxState.shakeIntensity * 2;
      const sy = (Math.random() - 0.5) * vfxState.shakeIntensity * 2;
      ctx.translate(sx, sy);
    }

    drawJungleScene(ctx, gameState.elapsedTime);
    drawPredatorEyes(ctx, gameState.elapsedTime);
    drawVineNetwork(ctx, vineNetworkState, gameState.elapsedTime);
    drawVfx(ctx, gameState.elapsedTime);
    drawFlywheels(ctx, vineNetworkState, gameState.elapsedTime);
    drawSentries(ctx, gameState.elapsedTime);
    drawRipples(ctx);
    drawPigmentTachometer(ctx, gameState.elapsedTime);
    ctx.restore();

    drawPhaseOverlay(WIDTH, HEIGHT, COLORS);
  }

  function drawTachometerPlaceholder(cx, cy, radius) {
    const { COLORS } = GAME_CONFIG;

    ctx.beginPath();
    ctx.arc(cx, cy, radius, Math.PI * 0.75, Math.PI * 2.25);
    ctx.strokeStyle = COLORS.panel;
    ctx.lineWidth = 24;
    ctx.lineCap = "round";
    ctx.stroke();

    const rpmRatio = Math.max(0, Math.min(1, tachState.rpm / tachState.maxRpm));
    const startAngle = Math.PI * 0.75;
    const endAngle = Math.PI * 2.25;
    const angle = startAngle + rpmRatio * (endAngle - startAngle);

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(angle) * (radius - 28), cy + Math.sin(angle) * (radius - 28));
    ctx.strokeStyle = `hsl(${chameleonState.currentHue}, 75%, 55%)`;
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.text;
    ctx.fill();
  }

  function drawPhaseOverlay(w, h, colors) {
    ctx.save();
    ctx.textAlign = "center";

    if (gameState.phase === GAME_PHASES.PLAYING) {
      const timeLeft = Math.max(0, Math.ceil(gameState.targetTime - gameState.phaseTimer));
      const cfg = getLevelConfig(gameState.level);

      // Top-Left Corner: Level, Stability Timer, Score
      ctx.textAlign = "left";
      ctx.fillStyle = colors.text;
      ctx.font = "800 20px system-ui, sans-serif";
      ctx.fillText(`LEVEL ${gameState.level}/${gameState.maxLevel}`, 28, 38);

      ctx.fillStyle = colors.muted;
      ctx.font = "600 13px system-ui, sans-serif";
      ctx.fillText(`${cfg.name.toUpperCase()}  |  SCORE ${gameState.score}`, 28, 58);

      ctx.fillStyle = timeLeft <= 5 ? colors.accent : colors.text;
      ctx.font = "700 16px system-ui, sans-serif";
      ctx.fillText(`STABILITY ${timeLeft}s`, 28, 82);

      // Top-Right Corner: Overheat & Predator Overwhelm Bars
      const barW = 210;
      const barH = 10;
      const barX = w - barW - 28;

      const drawCornerBar = (label, ratio, y, fillColor) => {
        const clamped = Math.max(0, Math.min(1, ratio));
        ctx.textAlign = "right";
        ctx.fillStyle = colors.muted;
        ctx.font = "700 11px system-ui, sans-serif";
        ctx.fillText(`${label} ${Math.round(clamped * 100)}%`, w - 28, y - 5);

        ctx.fillStyle = "rgba(18, 23, 34, 0.85)";
        ctx.fillRect(barX, y, barW, barH);
        ctx.fillStyle = fillColor;
        ctx.fillRect(barX, y, barW * clamped, barH);
        ctx.strokeStyle = "rgba(230, 237, 243, 0.28)";
        ctx.lineWidth = 1;
        ctx.strokeRect(barX, y, barW, barH);
      };

      const overheatColor =
        tachState.overheat > 0.75 ? colors.danger : tachState.overheat > 0.4 ? colors.warning : colors.accent;
      drawCornerBar("OVERHEAT", tachState.overheat, 34, overheatColor);

      const overwhelmColor =
        predatorState.overwhelm > 0.7 ? colors.danger : predatorState.overwhelm > 0.35 ? colors.warning : "#39c5cf";
      drawCornerBar("PREDATOR OVERWHELM", predatorState.overwhelm, 66, overwhelmColor);

      if (typeof escalationState !== "undefined" && escalationState.surgeActiveTimer > 0) {
        ctx.textAlign = "right";
        ctx.fillStyle = colors.warning;
        ctx.font = "800 13px system-ui, sans-serif";
        ctx.fillText("SURGE WAVE!", w - 28, 96);
      }

      // Bottom-Center: Minimal Key Hints
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(139, 148, 158, 0.8)";
      ctx.font = "500 13px system-ui, sans-serif";
      const muteLabel = audioState.muted ? "[M] Unmute" : "[M] Mute";
      ctx.fillText(
        `[1-4 / A-D] Shift Pigment   |   [Scroll] Torque   |   [Space] Soft-Brake   |   [R] Restart   |   ${muteLabel}`,
        w / 2,
        h - 20
      );
      ctx.restore();
      return;
    }

    // Translucent backdrop for non-playing states
    ctx.fillStyle = "rgba(8, 12, 18, 0.72)";
    ctx.fillRect(0, 0, w, h);

    // Crisp modal card
    const cardW = 480;
    const cardH = 240;
    const cardX = (w - cardW) / 2;
    const cardY = (h - cardH) / 2;

    ctx.fillStyle = "rgba(22, 28, 39, 0.96)";
    ctx.fillRect(cardX, cardY, cardW, cardH);
    ctx.strokeStyle = "rgba(230, 237, 243, 0.2)";
    ctx.lineWidth = 2;
    ctx.strokeRect(cardX, cardY, cardW, cardH);

    const titles = {
      [GAME_PHASES.TITLE]: "CHAMELEON TACHOMETER",
      [GAME_PHASES.PAUSED]: "PAUSED",
      [GAME_PHASES.LEVEL_CLEAR]: `LEVEL ${gameState.level} CLEAR!`,
      [GAME_PHASES.GAME_OVER]: "GAME OVER",
      [GAME_PHASES.VICTORY]: "VICTORY!",
    };

    const buttonLabels = {
      [GAME_PHASES.TITLE]: "START GAME",
      [GAME_PHASES.PAUSED]: "RESUME",
      [GAME_PHASES.LEVEL_CLEAR]: "NEXT LEVEL",
      [GAME_PHASES.GAME_OVER]: "RETRY LEVEL",
      [GAME_PHASES.VICTORY]: "PLAY AGAIN",
    };

    ctx.fillStyle = colors.text;
    ctx.font = "800 34px system-ui, sans-serif";
    ctx.fillText(titles[gameState.phase], w / 2, cardY + 68);

    if (gameState.phase === GAME_PHASES.GAME_OVER && gameState.loseReason) {
      ctx.fillStyle = colors.danger;
      ctx.font = "700 18px system-ui, sans-serif";
      ctx.fillText(gameState.loseReason, w / 2, cardY + 105);
    } else if (gameState.phase === GAME_PHASES.VICTORY) {
      ctx.fillStyle = colors.accent;
      ctx.font = "700 18px system-ui, sans-serif";
      ctx.fillText(`FINAL SCORE: ${gameState.score}`, w / 2, cardY + 105);
    }

    // Action Button
    const btnW = 210;
    const btnH = 44;
    const btnX = (w - btnW) / 2;
    const btnY = cardY + 136;

    ctx.fillStyle = gameState.phase === GAME_PHASES.GAME_OVER ? colors.danger : colors.accent;
    ctx.fillRect(btnX, btnY, btnW, btnH);

    ctx.fillStyle = "#0b0e14";
    ctx.font = "800 16px system-ui, sans-serif";
    ctx.fillText(buttonLabels[gameState.phase], w / 2, btnY + 28);

    ctx.fillStyle = colors.muted;
    ctx.font = "500 12px system-ui, sans-serif";
    ctx.fillText("Press SPACE / ENTER or Click  |  [R] Instant Restart", w / 2, cardY + 212);

    ctx.restore();
  }

  function frame(timestamp) {
    if (!lastTimestamp) {
      lastTimestamp = timestamp;
    }
    const clampedDt = Math.min((timestamp - lastTimestamp) / 1000, GAME_CONFIG.MAX_DT);
    lastTimestamp = timestamp;
    accumulator += clampedDt;

    while (accumulator >= GAME_CONFIG.FIXED_DT) {
      fixedUpdate(GAME_CONFIG.FIXED_DT);
      accumulator -= GAME_CONFIG.FIXED_DT;
    }

    render();
    requestAnimationFrame(frame);
  }

  const initialCfg = getLevelConfig(gameState.level);
  gameState.targetTime = initialCfg.duration;
  buildVineNetwork(initialCfg.lanes);
  initFlywheels(vineNetworkState);
  initSentries(gameState.level);
  initPredatorEyes(gameState.level);
  initVfx();
  bindInputListeners();
  requestAnimationFrame(frame);
})();
