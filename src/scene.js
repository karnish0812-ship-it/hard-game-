"use strict";

/**
 * Renders the dark chromatic jungle backdrop, layered foliage silhouettes,
 * central stone/bark walkway lane, and subtle ambient lighting gradients.
 */
function drawJungleScene(ctx, elapsedTime) {
  const { WIDTH, HEIGHT } = GAME_CONFIG;

  drawSkyAndCanopyGradient(ctx, WIDTH, HEIGHT);
  drawAmbientLightShafts(ctx, WIDTH, HEIGHT, elapsedTime);
  drawDistantFoliageLayer(ctx, WIDTH, HEIGHT);
  drawCentralWalkwayLane(ctx, WIDTH, HEIGHT);
  drawMidgroundFoliageLayer(ctx, WIDTH, HEIGHT, elapsedTime);
  drawForegroundFoliageFrame(ctx, WIDTH, HEIGHT, elapsedTime);
  drawAtmosphericVignette(ctx, WIDTH, HEIGHT);
}

function drawSkyAndCanopyGradient(ctx, w, h) {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
  skyGrad.addColorStop(0, "#080d16");
  skyGrad.addColorStop(0.45, "#0f1c24");
  skyGrad.addColorStop(0.75, "#112423");
  skyGrad.addColorStop(1, "#091112");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle chromatic canopy glow near the upper-center horizon
  const canopyGlow = ctx.createRadialGradient(w * 0.5, h * 0.28, 30, w * 0.5, h * 0.35, w * 0.55);
  canopyGlow.addColorStop(0, "rgba(42, 125, 108, 0.22)");
  canopyGlow.addColorStop(0.5, "rgba(26, 74, 82, 0.10)");
  canopyGlow.addColorStop(1, "rgba(8, 13, 22, 0)");
  ctx.fillStyle = canopyGlow;
  ctx.fillRect(0, 0, w, h);
}

function drawAmbientLightShafts(ctx, w, h, t) {
  ctx.save();
  const sway = Math.sin(t * 0.35) * 14;
  const shafts = [
    { x: w * 0.28 + sway * 0.6, topW: 55, botW: 210, alpha: 0.045 },
    { x: w * 0.52 + sway, topW: 85, botW: 300, alpha: 0.06 },
    { x: w * 0.74 - sway * 0.5, topW: 50, botW: 190, alpha: 0.04 },
  ];

  for (const s of shafts) {
    const grad = ctx.createLinearGradient(s.x, 0, s.x, h * 0.85);
    grad.addColorStop(0, `rgba(110, 220, 185, ${s.alpha})`);
    grad.addColorStop(0.6, `rgba(70, 175, 155, ${s.alpha * 0.45})`);
    grad.addColorStop(1, "rgba(20, 50, 55, 0)");

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(s.x - s.topW * 0.5, 0);
    ctx.lineTo(s.x + s.topW * 0.5, 0);
    ctx.lineTo(s.x + s.botW * 0.5, h * 0.88);
    ctx.lineTo(s.x - s.botW * 0.5, h * 0.88);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawDistantFoliageLayer(ctx, w, h) {
  ctx.save();
  const horizonY = h * 0.42;

  // Distant misty ridge & tree-line silhouettes
  ctx.fillStyle = "#0d1b20";
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, horizonY + 18);

  const peaks = [
    [0.08, -22], [0.18, 6], [0.27, -34], [0.36, -8],
    [0.45, -16], [0.55, -14], [0.64, -30], [0.73, -4],
    [0.84, -28], [0.93, 4], [1.0, -12],
  ];
  for (const [px, py] of peaks) {
    ctx.lineTo(w * px, horizonY + py);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Distant palm/fern crowns
  ctx.fillStyle = "#102326";
  const crowns = [
    { x: w * 0.14, y: horizonY - 12, r: 44 },
    { x: w * 0.31, y: horizonY - 22, r: 52 },
    { x: w * 0.69, y: horizonY - 20, r: 50 },
    { x: w * 0.86, y: horizonY - 14, r: 46 },
  ];
  for (const c of crowns) {
    drawPalmCrown(ctx, c.x, c.y, c.r, 7);
  }
  ctx.restore();
}

function drawCentralWalkwayLane(ctx, w, h) {
  ctx.save();
  const horizonY = h * 0.43;
  const cx = w * 0.5;
  const topHalfW = 74;
  const botHalfW = 290;

  // Outer moss/curb border
  ctx.fillStyle = "#13221c";
  ctx.beginPath();
  ctx.moveTo(cx - topHalfW - 14, horizonY);
  ctx.lineTo(cx + topHalfW + 14, horizonY);
  ctx.lineTo(cx + botHalfW + 34, h);
  ctx.lineTo(cx - botHalfW - 34, h);
  ctx.closePath();
  ctx.fill();

  // Main stone/bark walkway surface
  const laneGrad = ctx.createLinearGradient(0, horizonY, 0, h);
  laneGrad.addColorStop(0, "#182026");
  laneGrad.addColorStop(0.5, "#1f262d");
  laneGrad.addColorStop(1, "#15191f");

  ctx.fillStyle = laneGrad;
  ctx.beginPath();
  ctx.moveTo(cx - topHalfW, horizonY);
  ctx.lineTo(cx + topHalfW, horizonY);
  ctx.lineTo(cx + botHalfW, h);
  ctx.lineTo(cx - botHalfW, h);
  ctx.closePath();
  ctx.fill();

  // Perspective stone/bark slab seams
  ctx.strokeStyle = "rgba(9, 13, 18, 0.65)";
  ctx.lineWidth = 2;
  const rows = 9;
  for (let i = 1; i < rows; i++) {
    const p = Math.pow(i / rows, 1.55);
    const y = horizonY + p * (h - horizonY);
    const halfW = topHalfW + p * (botHalfW - topHalfW);

    ctx.beginPath();
    ctx.moveTo(cx - halfW, y);
    ctx.lineTo(cx + halfW, y);
    ctx.stroke();

    // Subtle alternating vertical joint
    const jointOffset = (i % 2 === 0 ? 0.28 : -0.24) * halfW;
    const prevP = Math.pow((i - 1) / rows, 1.55);
    const prevY = horizonY + prevP * (h - horizonY);
    ctx.beginPath();
    ctx.moveTo(cx + jointOffset * 0.85, prevY);
    ctx.lineTo(cx + jointOffset, y);
    ctx.stroke();
  }

  // Subtle center ambient sheen on walkway
  const sheen = ctx.createLinearGradient(0, horizonY, 0, h);
  sheen.addColorStop(0, "rgba(80, 190, 160, 0.08)");
  sheen.addColorStop(0.6, "rgba(60, 140, 130, 0.04)");
  sheen.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.moveTo(cx - topHalfW * 0.6, horizonY);
  ctx.lineTo(cx + topHalfW * 0.6, horizonY);
  ctx.lineTo(cx + botHalfW * 0.5, h);
  ctx.lineTo(cx - botHalfW * 0.5, h);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawMidgroundFoliageLayer(ctx, w, h, t) {
  ctx.save();
  const sway = Math.sin(t * 0.8) * 4;

  // Left & right mid-ground jungle banks
  ctx.fillStyle = "#0b1719";
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.34);
  ctx.quadraticCurveTo(w * 0.16, h * 0.42, w * 0.29, h * 0.68);
  ctx.lineTo(w * 0.24, h);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w, h);
  ctx.lineTo(w, h * 0.34);
  ctx.quadraticCurveTo(w * 0.84, h * 0.42, w * 0.71, h * 0.68);
  ctx.lineTo(w * 0.76, h);
  ctx.closePath();
  ctx.fill();

  // Mid-ground fern & broadleaf clusters
  ctx.fillStyle = "#0e1f20";
  drawFernCluster(ctx, w * 0.11 + sway * 0.5, h * 0.66, 95, -0.35);
  drawFernCluster(ctx, w * 0.21 + sway * 0.3, h * 0.78, 80, -0.15);
  drawFernCluster(ctx, w * 0.89 - sway * 0.5, h * 0.66, 95, 0.35);
  drawFernCluster(ctx, w * 0.79 - sway * 0.3, h * 0.78, 80, 0.15);

  ctx.restore();
}

function drawForegroundFoliageFrame(ctx, w, h, t) {
  ctx.save();
  const sway = Math.sin(t * 1.1) * 5;
  ctx.fillStyle = "#060c10";

  // Top-left & top-right overhanging canopy silhouettes
  drawLeafArc(ctx, -20, -10, 220, 0.25 + sway * 0.002, 5);
  drawLeafArc(ctx, w + 20, -10, 220, Math.PI - 0.25 - sway * 0.002, 5);

  // Bottom-left & bottom-right foreground framing fronds
  drawFernCluster(ctx, 40 + sway, h + 10, 165, 0.45);
  drawFernCluster(ctx, w - 40 - sway, h + 10, 165, -0.45);

  ctx.restore();
}

function drawAtmosphericVignette(ctx, w, h) {
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.28, w * 0.5, h * 0.5, w * 0.72);
  vig.addColorStop(0, "rgba(0, 0, 0, 0)");
  vig.addColorStop(1, "rgba(4, 7, 12, 0.62)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}

function drawPalmCrown(ctx, cx, cy, radius, fronds) {
  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.quadraticCurveTo(
      cx + Math.cos(a - 0.25) * radius * 0.65,
      cy + Math.sin(a - 0.25) * radius * 0.65,
      cx + Math.cos(a) * radius,
      cy + Math.sin(a) * radius
    );
    ctx.quadraticCurveTo(
      cx + Math.cos(a + 0.25) * radius * 0.65,
      cy + Math.sin(a + 0.25) * radius * 0.65,
      cx,
      cy
    );
    ctx.fill();
  }
}

function drawFernCluster(ctx, cx, cy, size, tilt) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);
  const blades = 5;
  for (let i = 0; i < blades; i++) {
    const spread = (i - (blades - 1) / 2) * 0.34;
    const len = size * (1 - Math.abs(i - (blades - 1) / 2) * 0.14);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(
      Math.sin(spread) * len * 0.5 - 18,
      -Math.cos(spread) * len * 0.55,
      Math.sin(spread) * len,
      -Math.cos(spread) * len
    );
    ctx.quadraticCurveTo(
      Math.sin(spread) * len * 0.5 + 18,
      -Math.cos(spread) * len * 0.55,
      0,
      0
    );
    ctx.fill();
  }
  ctx.restore();
}

function drawLeafArc(ctx, cx, cy, radius, baseAngle, count) {
  for (let i = 0; i < count; i++) {
    const a = baseAngle + (i - count / 2) * 0.22;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.quadraticCurveTo(
      cx + Math.cos(a - 0.18) * radius * 0.6,
      cy + Math.sin(a - 0.18) * radius * 0.6,
      cx + Math.cos(a) * radius,
      cy + Math.sin(a) * radius
    );
    ctx.quadraticCurveTo(
      cx + Math.cos(a + 0.18) * radius * 0.6,
      cy + Math.sin(a + 0.18) * radius * 0.6,
      cx,
      cy
    );
    ctx.fill();
  }
}
