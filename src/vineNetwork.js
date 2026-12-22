"use strict";

/**
 * Runtime state for the node-and-edge vine network across the central walkway.
 */
const vineNetworkState = {
  laneCount: 2,
  nodes: [],
  edges: [],
};

/**
 * Maps an energy level (0..1) to a chromatic HSL color string.
 */
function getVineEnergyColor(energy, alpha = 1) {
  const e = Math.max(0, Math.min(1, energy));
  // 200 (cool cyan-blue) -> 145 (emerald) -> 52 (charged gold-lime)
  const hue = 200 - e * 148;
  const sat = 72 + e * 22;
  const light = 42 + e * 22;
  return `hsla(${hue.toFixed(0)}, ${sat.toFixed(0)}%, ${light.toFixed(0)}%, ${alpha})`;
}

/**
 * Builds a node-and-edge vine network with 1, 2, or 3 split lanes
 * connected across the central walkway.
 */
function buildVineNetwork(laneCount) {
  const count = Math.max(1, Math.min(3, laneCount));
  vineNetworkState.laneCount = count;
  vineNetworkState.nodes = [];
  vineNetworkState.edges = [];

  const { WIDTH, HEIGHT } = GAME_CONFIG;
  const cx = WIDTH * 0.5;
  const rowYs = [HEIGHT * 0.48, HEIGHT * 0.62, HEIGHT * 0.77, HEIGHT * 0.90];
  const rowHalfWidths = [56, 98, 150, 210];

  // Generate nodes per row and lane
  const grid = [];
  for (let r = 0; r < rowYs.length; r++) {
    const rowNodes = [];
    const y = rowYs[r];
    const halfW = rowHalfWidths[r];

    for (let l = 0; l < count; l++) {
      const t = count === 1 ? 0.5 : l / (count - 1);
      const x = count === 1 ? cx : cx - halfW + t * (halfW * 2);
      const energy = 0.25 + ((r + l) % 3) * 0.28;
      const node = {
        id: `n-${r}-${l}`,
        row: r,
        lane: l,
        x,
        y,
        energy: Math.min(1, energy),
        radius: 10 + r * 1.8,
        pulsePhase: r * 0.9 + l * 1.3,
      };
      vineNetworkState.nodes.push(node);
      rowNodes.push(node);
    }
    grid.push(rowNodes);
  }

  // Connect vertical lane edges + cross-walkway split/merge edges
  for (let r = 0; r < grid.length - 1; r++) {
    const currRow = grid[r];
    const nextRow = grid[r + 1];

    for (let l = 0; l < currRow.length; l++) {
      const from = currRow[l];
      const toSame = nextRow[l];
      vineNetworkState.edges.push({
        from,
        to: toSame,
        energy: (from.energy + toSame.energy) * 0.5,
        curveOffset: (l - (count - 1) / 2) * 18,
      });

      // Cross-lane diagonal connections across the walkway
      if (l + 1 < nextRow.length) {
        const toRight = nextRow[l + 1];
        vineNetworkState.edges.push({
          from,
          to: toRight,
          energy: (from.energy + toRight.energy) * 0.45,
          curveOffset: 24,
        });
      }
      if (l - 1 >= 0) {
        const toLeft = nextRow[l - 1];
        vineNetworkState.edges.push({
          from,
          to: toLeft,
          energy: (from.energy + toLeft.energy) * 0.45,
          curveOffset: -24,
        });
      }
    }
  }
}

/**
 * Renders the curved chromatic vine edges and glowing nodes.
 */
function drawVineNetwork(ctx, network, elapsedTime) {
  if (!network || !network.nodes.length) {
    return;
  }

  ctx.save();

  // Draw curved vine edges
  for (const edge of network.edges) {
    const { from, to, energy, curveOffset } = edge;
    const midX = (from.x + to.x) * 0.5 + curveOffset + Math.sin(elapsedTime * 1.4 + from.row) * 4;
    const midY = (from.y + to.y) * 0.5;

    // Outer chromatic glow
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.quadraticCurveTo(midX, midY, to.x, to.y);
    ctx.strokeStyle = getVineEnergyColor(energy, 0.24);
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.stroke();

    // Inner vine core
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.quadraticCurveTo(midX, midY, to.x, to.y);
    ctx.strokeStyle = getVineEnergyColor(energy, 0.9);
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }

  // Draw vine nodes
  for (const node of network.nodes) {
    const pulse = 1 + Math.sin(elapsedTime * 2.6 + node.pulsePhase) * 0.12;
    const r = node.radius * pulse;

    // Soft node halo
    ctx.beginPath();
    ctx.arc(node.x, node.y, r * 1.65, 0, Math.PI * 2);
    ctx.fillStyle = getVineEnergyColor(node.energy, 0.2);
    ctx.fill();

    // Node body
    ctx.beginPath();
    ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
    ctx.fillStyle = "#0e171c";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = getVineEnergyColor(node.energy, 0.95);
    ctx.stroke();

    // Inner energy dot
    ctx.beginPath();
    ctx.arc(node.x, node.y, r * 0.38, 0, Math.PI * 2);
    ctx.fillStyle = getVineEnergyColor(node.energy, 1);
    ctx.fill();
  }

  ctx.restore();
}
