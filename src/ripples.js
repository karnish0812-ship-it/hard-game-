"use strict";

/**
 * State for expanding acoustic sound-ripple rings.
 */
const rippleState = {
  ripples: [],
  lastShiftTime: -10,
  lastEmitTime: -10,
  cooldown: 0.14,
};

/**
 * Emits an expanding acoustic ripple ring if the cooldown has elapsed.
 */
function emitSoundRipple(x, y, intensity = 0.7, color = "#39c5cf") {
  const now = gameState.elapsedTime;
  if (now - rippleState.lastEmitTime < rippleState.cooldown) {
    return;
  }
  rippleState.lastEmitTime = now;

  const clamped = Math.max(0.25, Math.min(1, intensity));
  if (typeof playRipplePingSfx === "function") {
    playRipplePingSfx(clamped);
  }
  rippleState.ripples.push({
    x,
    y,
    radius: 26,
    maxRadius: 180 + clamped * 190,
    speed: 240 + clamped * 220,
    alpha: 0.55 + clamped * 0.35,
    lineWidth: 2.5 + clamped * 3.5,
    color,
  });
}

/**
 * Emits a pigment-shift ripple scaled by how quickly the player shifted.
 */
function triggerShiftRipple(color) {
  const now = gameState.elapsedTime;
  const dtSinceLast = now - rippleState.lastShiftTime;
  rippleState.lastShiftTime = now;

  // Faster shift (< 0.45s) yields higher intensity
  const speedFactor = Math.max(0.3, Math.min(1, 1.15 - dtSinceLast * 1.4));
  emitSoundRipple(TACH_DIAL.CX, TACH_DIAL.CY, speedFactor, color);
}

/**
 * Emits a brake ripple when the player engages the soft-brake.
 */
function triggerBrakeRipple() {
  emitSoundRipple(TACH_DIAL.CX, TACH_DIAL.CY, 0.75, "#8b949e");
}

/**
 * Advances and prunes active acoustic ripples.
 */
function updateRipples(dt) {
  for (let i = rippleState.ripples.length - 1; i >= 0; i--) {
    const r = rippleState.ripples[i];
    r.radius += r.speed * dt;
    const progress = r.radius / r.maxRadius;
    r.alpha = Math.max(0, (1 - progress) * 0.8);

    if (r.radius >= r.maxRadius) {
      rippleState.ripples.splice(i, 1);
    }
  }
}

/**
 * Renders active acoustic ripple rings.
 */
function drawRipples(ctx) {
  if (!rippleState.ripples.length) {
    return;
  }

  ctx.save();
  for (const r of rippleState.ripples) {
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    ctx.strokeStyle = r.color;
    ctx.globalAlpha = r.alpha;
    ctx.lineWidth = r.lineWidth;
    ctx.stroke();
  }
  ctx.restore();
}
