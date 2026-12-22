"use strict";

/**
 * Juice & VFX state: drifting vine pollen/spores, redline sparks, and soft screen shake.
 */
const vfxState = {
  spores: [],
  sparks: [],
  shakeTime: 0,
  shakeIntensity: 0,
};

function initVfx() {
  vfxState.spores = [];
  vfxState.sparks = [];
  vfxState.shakeTime = 0;
  vfxState.shakeIntensity = 0;

  for (let i = 0; i < 28; i++) {
    vfxState.spores.push({
      x: 420 + Math.random() * 440,
      y: 300 + Math.random() * 380,
      vx: (Math.random() - 0.5) * 14,
      vy: -8 - Math.random() * 14,
      radius: 1.5 + Math.random() * 2.2,
      phase: Math.random() * Math.PI * 2,
    });
  }
}

function triggerScreenShake(intensity = 5, duration = 0.22) {
  vfxState.shakeIntensity = Math.max(vfxState.shakeIntensity, intensity);
  vfxState.shakeTime = Math.max(vfxState.shakeTime, duration);
}

function spawnRedlineSparks(x, y, count = 2) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 50 + Math.random() * 90;
    vfxState.sparks.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 20,
      life: 0.25 + Math.random() * 0.25,
      maxLife: 0.5,
      color: Math.random() > 0.4 ? "#f85149" : "#d29922",
    });
  }
}

function updateVfx(dt, network) {
  if (vfxState.shakeTime > 0) {
    vfxState.shakeTime = Math.max(0, vfxState.shakeTime - dt);
    if (vfxState.shakeTime === 0) vfxState.shakeIntensity = 0;
  }

  // Drift glowing pollen/spores
  for (const s of vfxState.spores) {
    s.x += (s.vx + Math.sin(gameState.elapsedTime * 1.6 + s.phase) * 8) * dt;
    s.y += s.vy * dt;
    if (s.y < 290) {
      s.y = 690;
      s.x = 420 + Math.random() * 440;
    }
  }

  // Emit redline sparks from over-revving flywheels
  if (network && network.nodes) {
    for (const node of network.nodes) {
      const fw = node.flywheel;
      if (fw && fw.rpm / fw.maxRpm > 0.82 && Math.random() < 0.35) {
        spawnRedlineSparks(node.x, node.y, 1);
      }
    }
  }

  // Update sparks
  for (let i = vfxState.sparks.length - 1; i >= 0; i--) {
    const p = vfxState.sparks[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 180 * dt;
    p.life -= dt;
    if (p.life <= 0) {
      vfxState.sparks.splice(i, 1);
    }
  }
}

function drawVfx(ctx, elapsedTime) {
  ctx.save();

  // Glowing pollen/spores
  for (const s of vfxState.spores) {
    const alpha = 0.25 + 0.3 * Math.sin(elapsedTime * 2.5 + s.phase);
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(110, 235, 195, ${alpha.toFixed(2)})`;
    ctx.fill();
  }

  // Redline spark particles
  for (const p of vfxState.sparks) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
  }

  ctx.restore();
}
