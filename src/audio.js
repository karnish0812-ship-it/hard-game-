"use strict";

/**
 * Procedural Web Audio API sound effects (zero external assets).
 */
const audioState = {
  ctx: null,
  muted: false,
  humOsc: null,
  humGain: null,
};

function ensureAudioContext() {
  if (audioState.muted) return null;
  if (!audioState.ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    audioState.ctx = new AudioCtx();
  }
  if (audioState.ctx.state === "suspended") {
    audioState.ctx.resume().catch(() => {});
  }
  return audioState.ctx;
}

function toggleMute() {
  audioState.muted = !audioState.muted;
  if (audioState.muted && audioState.humGain && audioState.ctx) {
    audioState.humGain.gain.setTargetAtTime(0.0001, audioState.ctx.currentTime, 0.04);
  }
  return audioState.muted;
}

function playTone(freqStart, freqEnd, duration, type = "sine", gainPeak = 0.12) {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(35, freqEnd), now + duration);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/**
 * Soft wooden click for pigment shifts.
 */
function playPigmentShiftSfx(hue = 145) {
  const base = 260 + (hue / 360) * 140;
  playTone(base, base * 0.55, 0.045, "triangle", 0.11);
}

/**
 * Low ping for acoustic ripples.
 */
function playRipplePingSfx(intensity = 0.7) {
  const freq = 150 + intensity * 60;
  playTone(freq, freq * 0.72, 0.22, "sine", 0.09);
}

function playBrakeSfx() {
  playTone(190, 70, 0.16, "sawtooth", 0.07);
}

/**
 * Sentry chime (suspicious vs awake).
 */
function playAlertSfx(isAwake = false) {
  if (isAwake) {
    playTone(660, 440, 0.25, "square", 0.11);
  } else {
    playTone(523.25, 659.25, 0.14, "sine", 0.08);
  }
}

/**
 * Filtered noise burst for predator foliage rustle.
 */
function playPredatorRustleSfx() {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  const duration = 0.18;
  const bufferSize = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 1100;
  filter.Q.value = 1.8;

  const gain = ctx.createGain();
  gain.gain.value = 0.08;

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start();
}

/**
 * Continuous rising flywheel hum scaled by average RPM ratio.
 */
function updateFlywheelHum(rpmRatio, isPlaying) {
  if (audioState.muted || !isPlaying) {
    if (audioState.humGain && audioState.ctx) {
      audioState.humGain.gain.setTargetAtTime(0.0001, audioState.ctx.currentTime, 0.06);
    }
    return;
  }

  const ctx = ensureAudioContext();
  if (!ctx) return;

  if (!audioState.humOsc) {
    audioState.humOsc = ctx.createOscillator();
    audioState.humGain = ctx.createGain();
    audioState.humOsc.type = "triangle";
    audioState.humOsc.frequency.value = 65;
    audioState.humGain.gain.value = 0.0001;
    audioState.humOsc.connect(audioState.humGain);
    audioState.humGain.connect(ctx.destination);
    audioState.humOsc.start();
  }

  const clamped = Math.max(0, Math.min(1, rpmRatio));
  const targetFreq = 65 + clamped * 155;
  const targetGain = 0.015 + clamped * 0.045;
  audioState.humOsc.frequency.setTargetAtTime(targetFreq, ctx.currentTime, 0.08);
  audioState.humGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.08);
}

/**
 * Win chord.
 */
function playLevelClearSfx() {
  const notes = [440, 554.37, 659.25, 880];
  notes.forEach((freq, idx) => {
    setTimeout(() => playTone(freq, freq * 1.01, 0.22, "triangle", 0.09), idx * 70);
  });
}

/**
 * Lose chord.
 */
function playGameOverSfx() {
  const notes = [311.13, 277.18, 220];
  notes.forEach((freq, idx) => {
    setTimeout(() => playTone(freq, freq * 0.92, 0.28, "sawtooth", 0.08), idx * 90);
  });
}
