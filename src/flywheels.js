"use strict";

/**
 * Attaches rotating flywheel data to every node in the vine network.
 */
function initFlywheels(network) {
  if (!network || !network.nodes.length) {
    return;
  }

  for (const node of network.nodes) {
    const isDriver = node.row === 0;
    node.flywheel = {
      rpm: 400,
      targetRpm: isDriver ? 400 : 0,
      maxRpm: 6000,
      angle: Math.random() * Math.PI * 2,
      radius: node.radius * 1.45,
      isDriver,
    };
  }
}

/**
 * Escalation state for Levels 3-5: periodic RPM surge waves and pigment-lock shifts.
 */
const escalationState = {
  surgeCooldown: 6.0,
  surgeActiveTimer: 0,
  lockTimer: 7.5,
};

/**
 * Updates flywheel RPMs, transfers spin torque across coupled vine edges,
 * advances rotation angles, and syncs vine energy levels.
 */
function updateFlywheels(network, dt, throttleHeld) {
  if (!network || !network.nodes.length) {
    return;
  }

  const level = gameState.level;
  const isEscalated = level >= 3;

  // Periodic RPM surge waves & brief pigment-lock requirements in Levels 3-5
  if (isEscalated && gameState.phase === GAME_PHASES.PLAYING) {
    if (escalationState.surgeActiveTimer > 0) {
      escalationState.surgeActiveTimer = Math.max(0, escalationState.surgeActiveTimer - dt);
    } else {
      escalationState.surgeCooldown -= dt;
      if (escalationState.surgeCooldown <= 0) {
        escalationState.surgeActiveTimer = 1.6;
        escalationState.surgeCooldown = Math.max(3.5, 7.5 - level * 0.7);
        if (typeof triggerScreenShake === "function") triggerScreenShake(5, 0.25);
      }
    }

    escalationState.lockTimer -= dt;
    if (escalationState.lockTimer <= 0) {
      chameleonState.targetIndex = (chameleonState.targetIndex + 1 + Math.floor(Math.random() * 3)) % PIGMENT_STATES.length;
      chameleonState.targetHue = PIGMENT_STATES[chameleonState.targetIndex].hue;
      escalationState.lockTimer = Math.max(4.5, 9.0 - level * 0.8);
    }
  } else {
    escalationState.surgeActiveTimer = 0;
  }

  const surgeBoost = escalationState.surgeActiveTimer > 0 ? 1800 : 0;

  // 1. Update driver flywheels from throttle input & apply natural drag
  for (const node of network.nodes) {
    const fw = node.flywheel;
    if (!fw) continue;

    if (fw.isDriver) {
      if (inputState.softBrake) {
        fw.targetRpm = 300;
        fw.rpm += (fw.targetRpm - fw.rpm) * Math.min(1, dt * 6.5);
      } else {
        const dial = inputState.torqueDial ?? 0.85;
        fw.targetRpm = (throttleHeld ? fw.maxRpm * dial : 500) + surgeBoost;
        fw.rpm += (fw.targetRpm - fw.rpm) * Math.min(1, dt * 4.5);
      }
    } else {
      // Passive drag (stronger during soft-brake)
      const drag = inputState.softBrake ? 1.8 : 0.65;
      fw.rpm *= Math.max(0, 1 - dt * drag);
    }
  }

  // 2. Transfer spin torque across coupled vine edges
  const cfg = typeof getLevelConfig === "function" ? getLevelConfig(level) : null;
  const couplingStrength = cfg ? cfg.couplingStrength : 5.2;
  for (const edge of network.edges) {
    const fwA = edge.from.flywheel;
    const fwB = edge.to.flywheel;
    if (!fwA || !fwB) continue;

    const diff = fwA.rpm - fwB.rpm;
    const torque = diff * couplingStrength * dt;

    fwB.rpm += torque;
    if (!fwA.isDriver) {
      fwA.rpm -= torque * 0.35;
    }
  }

  // 2b. Cross-lane lateral torque transfer in Levels 3-5
  if (isEscalated) {
    for (let i = 0; i < network.nodes.length - 1; i++) {
      const a = network.nodes[i];
      const b = network.nodes[i + 1];
      if (a.row === b.row && a.flywheel && b.flywheel) {
        const latTorque = (a.flywheel.rpm - b.flywheel.rpm) * 3.0 * dt;
        a.flywheel.rpm -= latTorque;
        b.flywheel.rpm += latTorque;
      }
    }
  }

  // 3. Clamp RPM, advance rotation angle, sync energy, and track redline
  let redlineIntensity = 0;
  for (const node of network.nodes) {
    const fw = node.flywheel;
    if (!fw) continue;

    fw.rpm = Math.max(0, Math.min(fw.maxRpm, fw.rpm));
    const ratio = fw.rpm / fw.maxRpm;
    const radPerSec = (fw.rpm / 60) * Math.PI * 2 * 0.08;
    fw.angle = (fw.angle + radPerSec * dt) % (Math.PI * 2);
    node.energy = Math.max(0.08, Math.min(1, ratio));

    if (ratio > 0.95) {
      redlineIntensity = Math.max(redlineIntensity, 1.0);
    } else if (ratio > 0.8) {
      redlineIntensity = Math.max(redlineIntensity, 0.45);
    }
  }

  // Update global overheat/instability gauge (governed by pigment match cooling)
  const coolingMult = typeof getPigmentCoolingMultiplier === "function" ? getPigmentCoolingMultiplier() : 1;
  if (redlineIntensity > 0) {
    tachState.overheat = Math.min(1, tachState.overheat + (redlineIntensity * 0.28 * dt) / Math.max(0.5, coolingMult * 0.6));
  } else {
    tachState.overheat = Math.max(0, tachState.overheat - 0.18 * coolingMult * dt);
  }

  for (const edge of network.edges) {
    edge.energy = (edge.from.energy + edge.to.energy) * 0.5;
  }
}

/**
 * Renders rotating flywheel sprites attached to each vine node.
 */
function drawFlywheels(ctx, network, elapsedTime = 0) {
  if (!network || !network.nodes.length) {
    return;
  }

  ctx.save();
  for (const node of network.nodes) {
    const fw = node.flywheel;
    if (!fw) continue;

    const energy = fw.rpm / fw.maxRpm;
    let color = getVineEnergyColor(energy, 0.95);

    // Redline glow: >80% amber, >95% pulsing red
    if (energy > 0.95) {
      const pulse = 0.55 + 0.45 * Math.sin(elapsedTime * 16);
      color = `rgba(248, 81, 73, ${pulse.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(node.x, node.y, fw.radius * 1.45, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(248, 81, 73, ${(0.25 * pulse).toFixed(2)})`;
      ctx.fill();
    } else if (energy > 0.8) {
      color = GAME_CONFIG.COLORS.warning;
      ctx.beginPath();
      ctx.arc(node.x, node.y, fw.radius * 1.35, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(210, 153, 34, 0.22)";
      ctx.fill();
    }

    ctx.save();
    ctx.translate(node.x, node.y);
    ctx.rotate(fw.angle);

    // Outer flywheel rim
    ctx.beginPath();
    ctx.arc(0, 0, fw.radius, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Rotating spokes
    const spokes = 4;
    ctx.strokeStyle = "rgba(230, 237, 243, 0.55)";
    ctx.lineWidth = 2;
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (fw.radius - 2), Math.sin(a) * (fw.radius - 2));
      ctx.stroke();
    }

    // Center hub
    ctx.beginPath();
    ctx.arc(0, 0, fw.radius * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = fw.isDriver ? "#e6edf3" : "#1a2130";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = color;
    ctx.stroke();

    ctx.restore();
  }
  ctx.restore();
}
