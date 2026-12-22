"use strict";

/**
 * Core configuration constants for Chameleon Tachometer.
 */
const GAME_CONFIG = Object.freeze({
  WIDTH: 1280,
  HEIGHT: 720,
  MAX_DT: 0.05,
  COLORS: {
    bg: "#121722",
    panel: "#1a2130",
    text: "#e6edf3",
    muted: "#8b949e",
    accent: "#3fb950",
    warning: "#d29922",
    danger: "#f85149",
  },
});

/**
 * Top-level game lifecycle and scoring state.
 */
const gameState = {
  phase: "READY", // "READY" | "PLAYING" | "GAMEOVER"
  score: 0,
  highScore: 0,
  elapsedTime: 0,
};

/**
 * Tachometer needle, RPM, and target-zone state.
 */
const tachState = {
  rpm: 0,
  maxRpm: 8000,
  needleAngle: 0,
  targetZoneStart: 0.45,
  targetZoneEnd: 0.65,
};

/**
 * Chameleon color-shift and camouflage state.
 */
const chameleonState = {
  currentHue: 140,
  targetHue: 140,
  matchAccuracy: 1,
};

/**
 * Input state for keyboard and pointer controls.
 */
const inputState = {
  throttleHeld: false,
  pointerDown: false,
  pointerX: 0,
  pointerY: 0,
};

/**
 * Resets mutable runtime state to initial values for a fresh run.
 */
function resetGameState() {
  gameState.phase = "READY";
  gameState.score = 0;
  gameState.elapsedTime = 0;

  tachState.rpm = 0;
  tachState.needleAngle = 0;

  chameleonState.currentHue = 140;
  chameleonState.targetHue = 140;
  chameleonState.matchAccuracy = 1;

  inputState.throttleHeld = false;
  inputState.pointerDown = false;
}
