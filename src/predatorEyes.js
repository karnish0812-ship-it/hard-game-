"use strict";

const EYE_STATES = Object.freeze({
  HIDDEN: "HIDDEN",
  BLINK: "BLINK",
  WATCHING: "WATCHING",
});

const predatorState = {
  eyes: [],
  overwhelm: 0, // 0..1
};

/**
 * Initializes camouflaged predator eyes hidden in the left/right foliage edges.
 */
function initPredatorEyes(level = 1) {
  const cfg = typeof getLevelConfig === "function" ? getLevelConfig(level) : null;
  const cad = cfg ? cfg.eyeCadence : { blinkDur: 1.1, watchDur: 2.3, hideDur: 3.2 };

  predatorState.overwhelm = 0;
  predatorState.eyes = [
    { x: 118, y: 260, state: EYE_STATES.HIDDEN, timer: 1.8, ...cad },
    { x: 1162, y: 290, state: EYE_STATES.HIDDEN, timer: 3.4, ...cad },
    { x: 156, y: 500, state: EYE_STATES.HIDDEN, timer: 4.9, ...cad },
  ];
}

/**
 * Advances predator eye state machine (HIDDEN -> BLINK -> WATCHING -> HIDDEN)
 * and gently decays overwhelm when not triggered.
 */
function updatePredatorEyes(dt) {
  for (const eye of predatorState.eyes) {
    eye.timer -= dt;
    if (eye.timer > 0) continue;

    if (eye.state === EYE_STATES.HIDDEN) {
      eye.state = EYE_STATES.BLINK;
      eye.timer = eye.blinkDur;
      if (typeof playPredatorRustleSfx === "function") {
        playPredatorRustleSfx();
      }
    } else if (eye.state === EYE_STATES.BLINK) {
      eye.state = EYE_STATES.WATCHING;
      eye.timer = eye.watchDur;
    } else {
      eye.state = EYE_STATES.HIDDEN;
      eye.timer = eye.hideDur;
    }
  }

  predatorState.overwhelm = Math.max(0, predatorState.overwhelm - 0.08 * dt);
}

/**
 * Called whenever the player adjusts the tachometer (pigment or torque).
 * If any predator eye is WATCHING, fills the Predator Overwhelm meter.
 */
function onTachometerAdjusted(amount = 0.24) {
  if (gameState.phase !== GAME_PHASES.PLAYING) {
    return;
  }
  const isWatched = predatorState.eyes.some((e) => e.state === EYE_STATES.WATCHING);
  if (isWatched) {
    predatorState.overwhelm = Math.min(1, predatorState.overwhelm + amount);
  }
}

/**
 * Renders camouflaged predator eyes in the foliage edges.
 */
function drawPredatorEyes(ctx, elapsedTime) {
  ctx.save();
  for (const eye of predatorState.eyes) {
    if (eye.state === EYE_STATES.HIDDEN) {
      continue;
    }

    const isWatching = eye.state === EYE_STATES.WATCHING;
    const openness = isWatching ? 1 : 0.35 + 0.25 * Math.sin(elapsedTime * 18);
    const color = isWatching ? GAME_CONFIG.COLORS.danger : GAME_CONFIG.COLORS.warning;

    // Pair of predator eyes
    for (const offset of [-14, 14]) {
      const ex = eye.x + offset;
      const ey = eye.y;

      ctx.beginPath();
      ctx.ellipse(ex, ey, 10, Math.max(2, 7 * openness), 0, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      // Vertical slit pupil
      ctx.beginPath();
      ctx.ellipse(ex, ey, 2.2, Math.max(1.5, 5.5 * openness), 0, 0, Math.PI * 2);
      ctx.fillStyle = "#080c10";
      ctx.fill();
    }

    // Level 1 diegetic guidance: subtle "WAIT" cue when eye is WATCHING
    if (gameState.level === 1 && gameState.phase === GAME_PHASES.PLAYING && isWatching) {
      ctx.fillStyle = "rgba(248, 81, 73, 0.85)";
      ctx.font = "700 11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("WAIT", eye.x, eye.y + 22);
    }
  }
  ctx.restore();
}
