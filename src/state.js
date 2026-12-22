"use strict";

/**
 * Core configuration constants for Chameleon Tachometer.
 */
const GAME_CONFIG = Object.freeze({
  WIDTH: 1280,
  HEIGHT: 720,
  FIXED_DT: 1 / 60,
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
 * Valid game state machine phases.
 */
const GAME_PHASES = Object.freeze({
  TITLE: "TITLE",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  LEVEL_CLEAR: "LEVEL_CLEAR",
  GAME_OVER: "GAME_OVER",
  VICTORY: "VICTORY",
});

/**
 * Top-level game lifecycle and scoring state.
 */
const gameState = {
  phase: GAME_PHASES.TITLE,
  level: 1,
  maxLevel: 5,
  score: 0,
  highScore: 0,
  elapsedTime: 0,
  phaseTimer: 0,
  targetTime: 20,
  loseReason: "",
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
  overheat: 0, // 0..1 global instability gauge
};

/**
 * Chameleon color-shift and camouflage state.
 */
const chameleonState = {
  activeIndex: 0,
  targetIndex: 0,
  currentHue: 145,
  targetHue: 145,
  matchAccuracy: 1,
};

/**
 * Input state for keyboard and pointer controls.
 */
const inputState = {
  throttleHeld: false,
  softBrake: false,
  torqueDial: 0.85, // 0.15..1.0 adjusted by mouse wheel
  pointerDown: false,
  pointerX: 0,
  pointerY: 0,
};

/**
 * Transitions the game state machine to a validated phase.
 */
function setGamePhase(nextPhase) {
  if (!Object.values(GAME_PHASES).includes(nextPhase)) {
    return;
  }
  gameState.phase = nextPhase;
  gameState.phaseTimer = 0;
}

/**
 * Resets mutable runtime state to initial values for a fresh run.
 */
function resetGameState() {
  gameState.phase = GAME_PHASES.TITLE;
  gameState.level = 1;
  gameState.score = 0;
  gameState.elapsedTime = 0;
  gameState.phaseTimer = 0;
  gameState.targetTime = 20;
  gameState.loseReason = "";

  tachState.rpm = 0;
  tachState.needleAngle = 0;
  tachState.overheat = 0;

  chameleonState.activeIndex = 0;
  chameleonState.targetIndex = 0;
  chameleonState.currentHue = 145;
  chameleonState.targetHue = 145;
  chameleonState.matchAccuracy = 1;

  inputState.throttleHeld = false;
  inputState.softBrake = false;
  inputState.torqueDial = 0.85;
  inputState.pointerDown = false;
}
