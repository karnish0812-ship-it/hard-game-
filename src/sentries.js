"use strict";

const SENTRY_ALERTS = Object.freeze({
  CALM: "CALM",
  SUSPICIOUS: "SUSPICIOUS",
  AWAKE: "AWAKE",
});

const sentryState = {
  sentries: [],
};

/**
 * Spawns sound-sensitive sentries patrolling horizontally along the central walkway.
 */
function initSentries(level = 1) {
  const cfg = typeof getLevelConfig === "function" ? getLevelConfig(level) : null;
  const count = cfg ? cfg.sentryCount : 2;
  const speed = cfg ? cfg.sentrySpeed : 60 + level * 10;
  const ys = [340, 440, 540];

  sentryState.sentries = [];
  for (let i = 0; i < count; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    sentryState.sentries.push({
      x: dir > 0 ? 520 : 760,
      y: ys[i % ys.length],
      vx: dir * (speed + i * 8),
      minX: 460,
      maxX: 820,
      radius: 15 + (i % 2) * 2,
      alertState: SENTRY_ALERTS.CALM,
      alertCooldown: 0,
    });
  }
}

/**
 * Updates sentry patrols and checks collisions with expanding acoustic ripples.
 */
function updateSentries(dt) {
  for (const s of sentryState.sentries) {
    // Horizontal patrol along the central walkway
    s.x += s.vx * dt;
    if (s.x <= s.minX) {
      s.x = s.minX;
      s.vx = Math.abs(s.vx);
    } else if (s.x >= s.maxX) {
      s.x = s.maxX;
      s.vx = -Math.abs(s.vx);
    }

    if (s.alertCooldown > 0) {
      s.alertCooldown = Math.max(0, s.alertCooldown - dt);
      continue;
    }

    // Check collision against active acoustic ripple rings
    for (const r of rippleState.ripples) {
      const dist = Math.hypot(s.x - r.x, s.y - r.y);
      if (Math.abs(dist - r.radius) <= s.radius + 8) {
        escalateSentryAlert(s);
        s.alertCooldown = 0.65;
        break;
      }
    }
  }
}

function escalateSentryAlert(sentry) {
  if (sentry.alertState === SENTRY_ALERTS.CALM) {
    sentry.alertState = SENTRY_ALERTS.SUSPICIOUS;
    if (typeof playAlertSfx === "function") playAlertSfx(false);
    if (typeof triggerScreenShake === "function") triggerScreenShake(4, 0.18);
  } else if (sentry.alertState === SENTRY_ALERTS.SUSPICIOUS) {
    sentry.alertState = SENTRY_ALERTS.AWAKE;
    if (typeof playAlertSfx === "function") playAlertSfx(true);
    if (typeof triggerScreenShake === "function") triggerScreenShake(8, 0.3);
    // Massive threat spike when a sentry wakes up
    tachState.overheat = Math.min(1, tachState.overheat + 0.55);
  } else {
    tachState.overheat = Math.min(1, tachState.overheat + 0.35);
  }
}

/**
 * Renders patrolling sentry sprites and their alert-state indicators.
 */
function drawSentries(ctx, elapsedTime) {
  ctx.save();
  for (const s of sentryState.sentries) {
    let color = "#39c5cf";
    let badge = "";

    if (s.alertState === SENTRY_ALERTS.SUSPICIOUS) {
      color = GAME_CONFIG.COLORS.warning;
      badge = "?";
    } else if (s.alertState === SENTRY_ALERTS.AWAKE) {
      color = GAME_CONFIG.COLORS.danger;
      badge = "!";
    }

    const jitterX = s.alertState === SENTRY_ALERTS.AWAKE ? Math.sin(elapsedTime * 35) * 2.5 : 0;
    const drawX = s.x + jitterX;

    // Alert aura
    if (s.alertState !== SENTRY_ALERTS.CALM) {
      ctx.beginPath();
      ctx.arc(drawX, s.y, s.radius * 1.6, 0, Math.PI * 2);
      ctx.fillStyle = s.alertState === SENTRY_ALERTS.AWAKE ? "rgba(248, 81, 73, 0.25)" : "rgba(210, 153, 34, 0.2)";
      ctx.fill();
    }

    // Sentry body
    ctx.beginPath();
    ctx.arc(drawX, s.y, s.radius, 0, Math.PI * 2);
    ctx.fillStyle = "#111822";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = color;
    ctx.stroke();

    // Direction eye
    const eyeOffset = s.vx >= 0 ? 5 : -5;
    ctx.beginPath();
    ctx.arc(drawX + eyeOffset, s.y - 2, 4, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();

    if (badge) {
      ctx.fillStyle = color;
      ctx.font = "800 16px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(badge, drawX, s.y - s.radius - 8);
    }
  }
  ctx.restore();
}
