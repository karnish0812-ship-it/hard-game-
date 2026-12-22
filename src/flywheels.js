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
 * Updates flywheel RPMs, transfers spin torque across coupled vine edges,
 * advances rotation angles, and syncs vine energy levels.
 */
function updateFlywheels(network, dt, throttleHeld) {
  if (!network || !network.nodes.length) {
    return;
  }

  // 1. Update driver flywheels from throttle input & apply natural drag
  for (const node of network.nodes) {
    const fw = node.flywheel;
    if (!fw) continue;

    if (fw.isDriver) {
      fw.targetRpm = throttleHeld ? fw.maxRpm * 0.9 : 500;
      fw.rpm += (fw.targetRpm - fw.rpm) * Math.min(1, dt * 4.5);
    } else {
      // Passive drag on coupled flywheels
      fw.rpm *= Math.max(0, 1 - dt * 0.65);
    }
  }

  // 2. Transfer spin torque across coupled vine edges
  const couplingStrength = 5.2;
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

  // 3. Clamp RPM, advance rotation angle, and sync node/edge energy
  for (const node of network.nodes) {
    const fw = node.flywheel;
    if (!fw) continue;

    fw.rpm = Math.max(0, Math.min(fw.maxRpm, fw.rpm));
    const radPerSec = (fw.rpm / 60) * Math.PI * 2 * 0.08;
    fw.angle = (fw.angle + radPerSec * dt) % (Math.PI * 2);
    node.energy = Math.max(0.08, Math.min(1, fw.rpm / fw.maxRpm));
  }

  for (const edge of network.edges) {
    edge.energy = (edge.from.energy + edge.to.energy) * 0.5;
  }
}

/**
 * Renders rotating flywheel sprites attached to each vine node.
 */
function drawFlywheels(ctx, network) {
  if (!network || !network.nodes.length) {
    return;
  }

  ctx.save();
  for (const node of network.nodes) {
    const fw = node.flywheel;
    if (!fw) continue;

    const energy = fw.rpm / fw.maxRpm;
    const color = getVineEnergyColor(energy, 0.95);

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
