"use strict";

/**
 * Structured 5-level progression configuration for Chameleon Tachometer.
 */
const LEVELS = Object.freeze([
  {
    level: 1,
    name: "Canopy Awakening",
    lanes: 1,
    couplingStrength: 4.5,
    redlineThreshold: { amber: 0.82, red: 0.96 },
    sentryCount: 1,
    sentrySpeed: 55,
    eyeCadence: { blinkDur: 1.2, watchDur: 2.0, hideDur: 3.6 },
    duration: 20,
  },
  {
    level: 2,
    name: "Split Vine",
    lanes: 2,
    couplingStrength: 5.2,
    redlineThreshold: { amber: 0.80, red: 0.95 },
    sentryCount: 2,
    sentrySpeed: 68,
    eyeCadence: { blinkDur: 1.1, watchDur: 2.3, hideDur: 3.2 },
    duration: 25,
  },
  {
    level: 3,
    name: "Triple Canopy",
    lanes: 3,
    couplingStrength: 5.8,
    redlineThreshold: { amber: 0.78, red: 0.93 },
    sentryCount: 2,
    sentrySpeed: 82,
    eyeCadence: { blinkDur: 1.0, watchDur: 2.5, hideDur: 2.8 },
    duration: 30,
  },
  {
    level: 4,
    name: "Redline Gauntlet",
    lanes: 3,
    couplingStrength: 6.5,
    redlineThreshold: { amber: 0.75, red: 0.91 },
    sentryCount: 3,
    sentrySpeed: 95,
    eyeCadence: { blinkDur: 0.9, watchDur: 2.7, hideDur: 2.4 },
    duration: 35,
  },
  {
    level: 5,
    name: "Apex Camouflage",
    lanes: 3,
    couplingStrength: 7.2,
    redlineThreshold: { amber: 0.72, red: 0.89 },
    sentryCount: 3,
    sentrySpeed: 112,
    eyeCadence: { blinkDur: 0.85, watchDur: 3.0, hideDur: 2.1 },
    duration: 40,
  },
]);

/**
 * Returns the config object for the given 1-based level number.
 */
function getLevelConfig(levelNum) {
  const idx = Math.max(0, Math.min(LEVELS.length - 1, levelNum - 1));
  return LEVELS[idx];
}
