"use strict";

/**
 * Available chameleon pigment states around the tachometer dial.
 */
const PIGMENT_STATES = Object.freeze([
  { id: "EMERALD", label: "Emerald", hue: 145, color: "#3fb950", angle: -Math.PI * 0.75 },
  { id: "AMBER", label: "Amber", hue: 40, color: "#d29922", angle: -Math.PI * 0.25 },
  { id: "CYAN", label: "Cyan", hue: 185, color: "#39c5cf", angle: Math.PI * 0.25 },
  { id: "CRIMSON", label: "Crimson", hue: 4, color: "#f85149", angle: Math.PI * 0.75 },
]);

const TACH_DIAL = Object.freeze({
  CX: 640,
  CY: 380,
  RADIUS: 210,
  NODE_RADIUS: 20,
});

/**
 * Cycles the active pigment state by +1 or -1.
 */
function cyclePigment(delta) {
  const len = PIGMENT_STATES.length;
  chameleonState.activeIndex = (chameleonState.activeIndex + delta + len) % len;
  const p = PIGMENT_STATES[chameleonState.activeIndex];
  chameleonState.currentHue = p.hue;
  if (typeof triggerShiftRipple === "function") {
    triggerShiftRipple(p.color);
  }
  if (typeof playPigmentShiftSfx === "function") {
    playPigmentShiftSfx(p.hue);
  }
  if (typeof onTachometerAdjusted === "function") {
    onTachometerAdjusted(0.24);
  }
}

/**
 * Hit-tests the 4 interactive pigment dial nodes at (x, y).
 * Returns true if a pigment node was clicked.
 */
function selectPigmentAt(x, y) {
  const { CX, CY, RADIUS, NODE_RADIUS } = TACH_DIAL;
  const ringR = RADIUS + 32;

  for (let i = 0; i < PIGMENT_STATES.length; i++) {
    const p = PIGMENT_STATES[i];
    const nx = CX + Math.cos(p.angle) * ringR;
    const ny = CY + Math.sin(p.angle) * ringR;
    const dx = x - nx;
    const dy = y - ny;
    if (dx * dx + dy * dy <= (NODE_RADIUS + 8) * (NODE_RADIUS + 8)) {
      chameleonState.activeIndex = i;
      chameleonState.currentHue = p.hue;
      if (typeof triggerShiftRipple === "function") {
        triggerShiftRipple(p.color);
      }
      if (typeof playPigmentShiftSfx === "function") {
        playPigmentShiftSfx(p.hue);
      }
      if (typeof onTachometerAdjusted === "function") {
        onTachometerAdjusted(0.24);
      }
      return true;
    }
  }
  return false;
}

/**
 * Returns flywheel cooling/damping multiplier based on active pigment match.
 */
function getPigmentCoolingMultiplier() {
  const isMatch = chameleonState.activeIndex === chameleonState.targetIndex;
  chameleonState.matchAccuracy = isMatch ? 1 : 0.35;
  return isMatch ? 2.2 : 0.55;
}

/**
 * Renders the interactive Pigment-Shift Tachometer dial and 4 pigment nodes.
 */
function drawPigmentTachometer(ctx, elapsedTime) {
  const { CX, CY, RADIUS, NODE_RADIUS } = TACH_DIAL;
  const { COLORS } = GAME_CONFIG;
  const activePigment = PIGMENT_STATES[chameleonState.activeIndex];
  const targetPigment = PIGMENT_STATES[chameleonState.targetIndex];

  ctx.save();

  // Outer dial arc
  ctx.beginPath();
  ctx.arc(CX, CY, RADIUS, Math.PI * 0.75, Math.PI * 2.25);
  ctx.strokeStyle = COLORS.panel;
  ctx.lineWidth = 22;
  ctx.lineCap = "round";
  ctx.stroke();

  // Active pigment arc highlight with smooth needle easing
  const rpmRatio = Math.max(0, Math.min(1, tachState.rpm / tachState.maxRpm));
  const startAngle = Math.PI * 0.75;
  const endAngle = Math.PI * 2.25;
  const targetAngle = startAngle + rpmRatio * (endAngle - startAngle);
  if (!tachState.needleAngle) tachState.needleAngle = startAngle;
  tachState.needleAngle += (targetAngle - tachState.needleAngle) * 0.18;
  const angle = tachState.needleAngle;

  ctx.beginPath();
  ctx.arc(CX, CY, RADIUS, startAngle, angle);
  ctx.strokeStyle = activePigment.color;
  ctx.lineWidth = 8;
  ctx.lineCap = "round";
  ctx.stroke();

  // RPM needle
  ctx.beginPath();
  ctx.moveTo(CX, CY);
  ctx.lineTo(CX + Math.cos(angle) * (RADIUS - 28), CY + Math.sin(angle) * (RADIUS - 28));
  ctx.strokeStyle = activePigment.color;
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.stroke();

  // Center hub
  ctx.beginPath();
  ctx.arc(CX, CY, 14, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.text;
  ctx.fill();

  // Interactive 4 pigment nodes around the dial
  const ringR = RADIUS + 32;
  for (let i = 0; i < PIGMENT_STATES.length; i++) {
    const p = PIGMENT_STATES[i];
    const nx = CX + Math.cos(p.angle) * ringR;
    const ny = CY + Math.sin(p.angle) * ringR;
    const isActive = i === chameleonState.activeIndex;
    const isTarget = i === chameleonState.targetIndex;

    if (isTarget) {
      const pulse = 1 + Math.sin(elapsedTime * 5) * 0.14;
      ctx.beginPath();
      ctx.arc(nx, ny, (NODE_RADIUS + 7) * pulse, 0, Math.PI * 2);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Level 1 diegetic guidance: pulsing highlight ring on the first tachometer node
    if (gameState.level === 1 && gameState.phase === GAME_PHASES.PLAYING && i === 0) {
      const guidePulse = 1 + Math.sin(elapsedTime * 4) * 0.22;
      ctx.beginPath();
      ctx.arc(nx, ny, (NODE_RADIUS + 14) * guidePulse, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(230, 237, 243, 0.55)";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.beginPath();
    ctx.arc(nx, ny, isActive ? NODE_RADIUS + 2 : NODE_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = isActive ? p.color : "#141b26";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = p.color;
    ctx.stroke();

    ctx.fillStyle = isActive ? "#0b0e14" : COLORS.text;
    ctx.font = "700 10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(p.label.slice(0, 3).toUpperCase(), nx, ny);
  }

  // Target pigment indicator
  ctx.fillStyle = targetPigment.color;
  ctx.font = "600 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(
    `TARGET: ${targetPigment.label.toUpperCase()}  |  ACTIVE: ${activePigment.label.toUpperCase()}`,
    CX,
    CY + RADIUS - 18
  );

  ctx.restore();
}
