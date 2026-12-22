"use strict";

(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  let lastTimestamp = 0;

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

  function bindInputListeners() {
    window.addEventListener("keydown", (e) => {
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        inputState.throttleHeld = true;
      }
      if (e.code === "KeyR" && gameState.phase === "GAMEOVER") {
        resetGameState();
      }
    });

    window.addEventListener("keyup", (e) => {
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        inputState.throttleHeld = false;
      }
    });

    canvas.addEventListener("pointerdown", (e) => {
      inputState.pointerDown = true;
      inputState.throttleHeld = true;
      updatePointerPosition(e.clientX, e.clientY);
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
   * Updates simulation state for the current frame.
   */
  function update(dt) {
    gameState.elapsedTime += dt;

    // Placeholder RPM response to verify input + state loop in Phase 1
    const targetRpm = inputState.throttleHeld ? tachState.maxRpm * 0.85 : 900;
    tachState.rpm += (targetRpm - tachState.rpm) * Math.min(1, dt * 6);
  }

  /**
   * Renders the 1280x720 frame.
   */
  function render() {
    const { WIDTH, HEIGHT, COLORS } = GAME_CONFIG;

    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Center tachometer placeholder dial
    const cx = WIDTH / 2;
    const cy = HEIGHT / 2 + 20;
    const radius = 210;

    ctx.beginPath();
    ctx.arc(cx, cy, radius, Math.PI * 0.75, Math.PI * 2.25);
    ctx.strokeStyle = COLORS.panel;
    ctx.lineWidth = 24;
    ctx.lineCap = "round";
    ctx.stroke();

    // RPM needle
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

    // Center hub
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.text;
    ctx.fill();

    // Title & status HUD
    ctx.fillStyle = COLORS.text;
    ctx.font = "700 32px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("CHAMELEON TACHOMETER", cx, 64);

    ctx.fillStyle = COLORS.muted;
    ctx.font = "500 18px system-ui, sans-serif";
    ctx.fillText(
      `Phase 1 Setup Ready  |  Hold SPACE / W / Click to test RPM (${Math.round(tachState.rpm)} RPM)`,
      cx,
      HEIGHT - 40
    );
  }

  function frame(timestamp) {
    if (!lastTimestamp) {
      lastTimestamp = timestamp;
    }
    const dt = Math.min((timestamp - lastTimestamp) / 1000, GAME_CONFIG.MAX_DT);
    lastTimestamp = timestamp;

    update(dt);
    render();
    requestAnimationFrame(frame);
  }

  bindInputListeners();
  requestAnimationFrame(frame);
})();
