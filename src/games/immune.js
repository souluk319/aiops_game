import { TAU, clamp, label, line, random, rounded, samplePath } from "../engine/draw.js";

const WORLD_W = 1200;
const WORLD_H = 760;
const BOARD_IMAGE = typeof Image !== "undefined" ? new Image() : null;
if (BOARD_IMAGE) BOARD_IMAGE.src = "/assets/immune-board-v1.png";

const FLOW_PATHS = [
  {
    id: "artery-main",
    kind: "artery",
    points: [
      { x: 574, y: 318 },
      { x: 594, y: 376 },
      { x: 604, y: 474 },
      { x: 596, y: 612 },
      { x: 500, y: 650 },
      { x: 400, y: 632 },
    ],
  },
  {
    id: "artery-lung",
    kind: "artery",
    points: [
      { x: 568, y: 318 },
      { x: 620, y: 260 },
      { x: 690, y: 224 },
      { x: 760, y: 208 },
    ],
  },
  {
    id: "artery-liver",
    kind: "artery",
    points: [
      { x: 568, y: 318 },
      { x: 530, y: 372 },
      { x: 470, y: 414 },
      { x: 396, y: 452 },
    ],
  },
  {
    id: "vein-return",
    kind: "vein",
    points: [
      { x: 424, y: 208 },
      { x: 508, y: 276 },
      { x: 548, y: 350 },
      { x: 566, y: 468 },
      { x: 586, y: 642 },
    ],
  },
  {
    id: "vein-kidney",
    kind: "vein",
    points: [
      { x: 756, y: 584 },
      { x: 710, y: 500 },
      { x: 664, y: 426 },
      { x: 586, y: 326 },
    ],
  },
  {
    id: "lymph-chain",
    kind: "lymph",
    points: [
      { x: 424, y: 252 },
      { x: 474, y: 318 },
      { x: 566, y: 336 },
      { x: 680, y: 390 },
      { x: 790, y: 568 },
    ],
  },
];

const TARGETS = [
  { id: "signal", organ: "lungs", x: 704, y: 228, ko: "폐 감염 경보", en: "Lung infection alarm", color: "#fff1a8", mark: "!" },
  { id: "trace", organ: "lymph", x: 470, y: 306, ko: "림프 흔적", en: "Lymph trace", color: "#8be9ff", mark: "L" },
  { id: "measure", organ: "heart", x: 558, y: 326, ko: "심박 수치", en: "Pulse reading", color: "#fff1a8", mark: "M" },
  { id: "config", organ: "liver", x: 464, y: 426, ko: "간 대사 규칙", en: "Liver rule", color: "#fff1a8", mark: "R" },
  { id: "secret", organ: "kidney", x: 708, y: 454, ko: "신장 여과 키", en: "Kidney filter key", color: "#8be9ff", mark: "K" },
  { id: "build", organ: "marrow", x: 398, y: 620, ko: "골수 생성소", en: "Marrow forge", color: "#7dffad", mark: "B" },
  { id: "rollout", organ: "blood", x: 600, y: 624, ko: "혈류 교체문", en: "Flow gate", color: "#7dffad", mark: "D" },
  { id: "memory", organ: "memory", x: 782, y: 552, ko: "면역 기억절", en: "Immune memory node", color: "#c4a5ff", mark: "V" },
  { id: "model", organ: "thymus", x: 600, y: 218, ko: "흉선 판정실", en: "Thymus test room", color: "#c4a5ff", mark: "AI" },
  { id: "guard", organ: "airway", x: 744, y: 248, ko: "기관지 차단막", en: "Airway guard", color: "#fff1a8", mark: "G" },
  { id: "verify", organ: "heart", x: 548, y: 314, ko: "심장 정상 박동", en: "Clean heartbeat", color: "#7dffad", mark: "OK" },
  { id: "risk-scale", organ: "risk", x: 1012, y: 536, ko: "백혈구 과증원", en: "Cell surge", color: "#ff4d6d", mark: "+", risk: true },
  { id: "risk-restart", organ: "risk", x: 190, y: 298, ko: "전신 충격", en: "Body shock", color: "#ff4d6d", mark: "R", risk: true },
  { id: "risk-rollback", organ: "risk", x: 1010, y: 192, ko: "면역 되감기", en: "Immune rewind", color: "#ff4d6d", mark: "RB", risk: true },
];

const ORGAN_ZONES = {
  lungs: { x: 624, y: 246, rx: 188, ry: 118, ko: "폐", en: "Lungs", color: "#72ecff" },
  lymph: { x: 470, y: 306, rx: 64, ry: 44, ko: "림프절", en: "Lymph", color: "#c4a5ff" },
  heart: { x: 558, y: 326, rx: 66, ry: 58, ko: "심장", en: "Heart", color: "#ff5575" },
  liver: { x: 464, y: 426, rx: 124, ry: 74, ko: "간", en: "Liver", color: "#9868f2" },
  stomach: { x: 688, y: 430, rx: 64, ry: 70, ko: "위", en: "Stomach", color: "#ffd45a" },
  intestine: { x: 600, y: 560, rx: 134, ry: 78, ko: "장", en: "Intestine", color: "#ff9ec2" },
  kidney: { x: 708, y: 454, rx: 86, ry: 64, ko: "신장", en: "Kidney", color: "#40d2ff" },
  marrow: { x: 398, y: 620, rx: 86, ry: 58, ko: "골수", en: "Marrow", color: "#7dffad" },
  blood: { x: 600, y: 624, rx: 118, ry: 52, ko: "혈류", en: "Blood flow", color: "#7dffad" },
  memory: { x: 782, y: 552, rx: 72, ry: 62, ko: "면역 기억절", en: "Memory", color: "#c4a5ff" },
  thymus: { x: 600, y: 218, rx: 64, ry: 48, ko: "흉선", en: "Thymus", color: "#c4a5ff" },
  airway: { x: 744, y: 248, rx: 72, ry: 58, ko: "기관지", en: "Airway", color: "#72ecff" },
};

export const immuneMode = {
  id: "immune",
  koName: "인체",
  enName: "Immune",
  metricLabels: {
    ko: ["순환", "염증", "손상", "면역", "점수"],
    en: ["Flow", "Inflame", "Damage", "Immune", "Score"],
  },
  createWorld,
  update,
  draw,
  hitTest,
  hitHazard,
  handleTarget,
  handleHazard,
  hazardTarget,
  debugState,
};

function createWorld() {
  return {
    id: "immune",
    player: { x: 468, y: 636, tx: 468, ty: 636, speed: 470, pendingTarget: null },
    targets: TARGETS.map((target) => ({ ...target, complete: false, flash: 0 })),
    flowPaths: FLOW_PATHS,
    cells: Array.from({ length: 132 }, (_, index) => ({
      path: index % FLOW_PATHS.length,
      t: random(0, 1),
      speed: random(0.05, 0.13),
      bad: index > 104,
      wobble: random(0, TAU),
      size: random(0.72, 1.22),
    })),
    enemies: Array.from({ length: 18 }, (_, index) => ({
      x: index === 0 ? 704 : random(642, 784),
      y: index === 0 ? 250 : random(196, 306),
      vx: random(-22, 20),
      vy: random(-18, 18),
      r: random(8, 15),
      phase: random(0, TAU),
      weak: 0,
    })),
    pulses: [],
    particles: [],
    floaters: [],
    organBursts: [],
    restored: 0,
  };
}

function update(world, dt, state) {
  const progress = state.currentIndex / state.steps.length;
  world.cells.forEach((cell) => {
    cell.t += cell.speed * dt * (0.9 + progress * 0.65);
    if (cell.t > 1) {
      cell.t -= 1;
      cell.path = Math.floor(random(0, world.flowPaths.length));
      cell.bad = state.currentIndex < 8 && Math.random() > 0.72 + progress * 0.18;
    }
    if (state.currentIndex > 8) cell.bad = false;
  });
  world.enemies.forEach((enemy) => {
    enemy.x += enemy.vx * dt;
    enemy.y += enemy.vy * dt;
    enemy.phase += dt * 1.15;
    enemy.weak = Math.max(0, enemy.weak - dt);
    if (enemy.x < 620 || enemy.x > 820) enemy.vx *= -1;
    if (enemy.y < 172 || enemy.y > 338) enemy.vy *= -1;
  });
  world.targets.forEach((target) => {
    target.flash = Math.max(0, target.flash - dt);
  });
  world.pulses.forEach((pulse) => {
    pulse.life -= dt;
    pulse.r += pulse.speed * dt;
  });
  world.pulses = world.pulses.filter((pulse) => pulse.life > 0);
  world.organBursts.forEach((burstItem) => {
    burstItem.life -= dt;
    burstItem.r += dt * 78;
  });
  world.organBursts = world.organBursts.filter((burstItem) => burstItem.life > 0);
  world.restored = Math.max(0, world.restored - dt * 0.65);
  tickFx(world, dt);
}

function draw(ctx, world, state) {
  drawAnatomyBoard(ctx);
  drawOrganReadability(ctx, state);
  drawLivingFlow(ctx, world, state);
  drawInfection(ctx, world, state);
  drawAllTargets(ctx, world, state);
  drawActiveTarget(ctx, world, state);
  drawCompleted(ctx, world);
  drawRiskPowers(ctx, world, state);
  drawPulses(ctx, world);
  drawPlayer(ctx, world, state);
  drawFx(ctx, world);
}

function drawAnatomyBoard(ctx) {
  ctx.save();
  const bg = ctx.createLinearGradient(0, 0, WORLD_W, WORLD_H);
  bg.addColorStop(0, "#101426");
  bg.addColorStop(0.48, "#201631");
  bg.addColorStop(1, "#061724");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  if (BOARD_IMAGE?.complete && BOARD_IMAGE.naturalWidth > 0) {
    coverImage(ctx, BOARD_IMAGE, 0, 0, WORLD_W, WORLD_H);
    ctx.fillStyle = "rgba(4, 8, 18, 0.18)";
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  } else {
    drawFallbackBody(ctx);
  }

  const vignette = ctx.createRadialGradient(600, 384, 160, 600, 384, 680);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(0.78, "rgba(2,8,18,0.2)");
  vignette.addColorStop(1, "rgba(2,8,18,0.5)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  ctx.restore();
}

function coverImage(ctx, image, x, y, width, height) {
  const imageRatio = image.naturalWidth / image.naturalHeight;
  const targetRatio = width / height;
  let sx = 0;
  let sy = 0;
  let sw = image.naturalWidth;
  let sh = image.naturalHeight;
  if (imageRatio > targetRatio) {
    sw = image.naturalHeight * targetRatio;
    sx = (image.naturalWidth - sw) / 2;
  } else {
    sh = image.naturalWidth / targetRatio;
    sy = (image.naturalHeight - sh) / 2;
  }
  ctx.drawImage(image, sx, sy, sw, sh, x, y, width, height);
}

function drawFallbackBody(ctx) {
  ctx.save();
  const body = ctx.createLinearGradient(430, 80, 780, 720);
  body.addColorStop(0, "rgba(236,250,255,0.5)");
  body.addColorStop(0.52, "rgba(255,148,178,0.42)");
  body.addColorStop(1, "rgba(255,212,180,0.45)");
  ctx.fillStyle = body;
  ctx.shadowColor = "rgba(114,236,255,0.42)";
  ctx.shadowBlur = 30;
  ctx.beginPath();
  ctx.ellipse(600, 92, 58, 70, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(600, 146);
  ctx.bezierCurveTo(454, 158, 382, 302, 420, 520);
  ctx.bezierCurveTo(448, 674, 530, 718, 600, 718);
  ctx.bezierCurveTo(670, 718, 752, 674, 780, 520);
  ctx.bezierCurveTo(818, 302, 746, 158, 600, 146);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(239,248,255,0.5)";
  ctx.lineWidth = 7;
  ctx.stroke();
  drawSimpleOrganFallback(ctx);
  ctx.restore();
}

function drawSimpleOrganFallback(ctx) {
  organBlob(ctx, 542, 242, 54, 78, "#72ecff", -0.14);
  organBlob(ctx, 658, 242, 54, 78, "#72ecff", 0.14);
  organBlob(ctx, 558, 326, 54, 48, "#ff5575", -0.14);
  stationShape(ctx, 468, 426, "#9868f2", [[-95, -26], [-24, -62], [116, -30], [92, 38], [-24, 60], [-108, 22]]);
  organBlob(ctx, 688, 430, 42, 66, "#ffd45a", 0.2);
  organBlob(ctx, 472, 500, 28, 48, "#40d2ff", -0.25);
  organBlob(ctx, 722, 500, 28, 48, "#40d2ff", 0.25);
}

function drawOrganReadability(ctx, state) {
  const active = activeTarget(state);
  ctx.save();
  Object.entries(ORGAN_ZONES).forEach(([id, organ]) => {
    const isActive = active?.organ === id || (id === "lungs" && active?.organ === "airway");
    if (!isActive) return;
    ctx.globalAlpha = 0.82;
    ctx.strokeStyle = organ.color;
    ctx.lineWidth = 3;
    ctx.shadowColor = organ.color;
    ctx.shadowBlur = 20;
    ctx.beginPath();
    ctx.ellipse(organ.x, organ.y, organ.rx, organ.ry, 0, 0, TAU);
    ctx.stroke();
    label(ctx, state.locale === "ko" ? organ.ko : organ.en, organ.x, organ.y - organ.ry - 14, "#eff8ff", 14);
  });
  ctx.restore();
}

function drawLivingFlow(ctx, world, state) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  world.flowPaths.forEach((path) => {
    const color = path.kind === "artery" ? "rgba(255,92,122,0.22)" : path.kind === "vein" ? "rgba(73,220,255,0.2)" : "rgba(176,145,255,0.16)";
    smoothPath(ctx, path.points, color, path.kind === "lymph" ? 7 : 9);
  });
  world.cells.forEach((cell) => {
    const path = world.flowPaths[cell.path];
    const p = samplePath(path.points, cell.t);
    const q = samplePath(path.points, Math.min(1, cell.t + 0.012));
    const angle = Math.atan2(q.y - p.y, q.x - p.x);
    const danger = cell.bad && state.currentIndex < 8;
    ctx.save();
    ctx.translate(p.x, p.y + Math.sin(state.time * 8 + cell.wobble) * 2.4);
    ctx.rotate(angle + Math.sin(cell.wobble + state.time) * 0.12);
    ctx.scale(cell.size, cell.size);
    ctx.fillStyle = danger ? "rgba(255,42,86,0.74)" : path.kind === "vein" ? "rgba(80,225,255,0.76)" : "rgba(255,100,128,0.84)";
    ctx.shadowColor = danger ? "#ff2a56" : path.kind === "vein" ? "#40d2ff" : "#ff6b83";
    ctx.shadowBlur = danger ? 12 : 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 4.6, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.32)";
    ctx.beginPath();
    ctx.ellipse(-2, -1, 2.8, 1.5, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  });
  ctx.restore();
}

function drawInfection(ctx, world, state) {
  if (state.currentIndex > 8) return;
  ctx.save();
  const haze = ctx.createRadialGradient(704, 228, 16, 704, 228, 140);
  haze.addColorStop(0, "rgba(255,77,109,0.28)");
  haze.addColorStop(1, "rgba(255,77,109,0)");
  ctx.fillStyle = haze;
  ctx.fillRect(560, 120, 300, 250);
  ctx.restore();

  world.enemies.forEach((enemy) => {
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    ctx.rotate(enemy.phase);
    const alpha = enemy.weak > 0 ? 0.32 : 0.78;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "rgba(255,55,94,0.9)";
    ctx.shadowColor = "#ff4d6d";
    ctx.shadowBlur = 15;
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * TAU;
      const r = enemy.r * (i % 2 ? 1.28 : 0.62);
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,215,225,0.74)";
    ctx.beginPath();
    ctx.arc(enemy.r * 0.16, -enemy.r * 0.14, enemy.r * 0.18, 0, TAU);
    ctx.fill();
    ctx.restore();
  });
}

function drawAllTargets(ctx, world, state) {
  const active = activeTarget(state);
  world.targets
    .filter((target) => !target.risk && target.id !== active?.id && !target.complete)
    .forEach((target) => {
      ctx.save();
      ctx.globalAlpha = 0.34;
      ctx.strokeStyle = target.color;
      ctx.lineWidth = 2;
      ctx.shadowColor = target.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(target.x, target.y, 17, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = "rgba(5,14,28,0.62)";
      ctx.beginPath();
      ctx.arc(target.x, target.y, 9, 0, TAU);
      ctx.fill();
      ctx.restore();
    });
}

function drawActiveTarget(ctx, world, state) {
  const active = world.targets.find((target) => target.id === state.currentStep?.id);
  if (!active) return;
  const zone = ORGAN_ZONES[active.organ] ?? { x: active.x, y: active.y, rx: 70, ry: 54, color: active.color };
  const pulse = 0.5 + Math.sin(state.time * 7.2) * 0.5;

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = "rgba(255,241,168,0.72)";
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 12]);
  ctx.beginPath();
  ctx.moveTo(world.player.x, world.player.y);
  ctx.quadraticCurveTo((world.player.x + active.x) / 2, Math.min(world.player.y, active.y) - 90, active.x, active.y);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = active.color;
  ctx.lineWidth = 4;
  ctx.shadowColor = active.color;
  ctx.shadowBlur = 22;
  ctx.beginPath();
  ctx.ellipse(zone.x, zone.y, zone.rx + 8 + pulse * 7, zone.ry + 8 + pulse * 5, 0, 0, TAU);
  ctx.stroke();

  ctx.fillStyle = "rgba(8, 13, 25, 0.82)";
  ctx.strokeStyle = active.color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(active.x, active.y, 24 + pulse * 4, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = active.color;
  ctx.beginPath();
  ctx.arc(active.x, active.y, 10, 0, TAU);
  ctx.fill();
  label(ctx, active.mark, active.x, active.y + 1, "#07111d", active.mark.length > 1 ? 10 : 16);
  drawMissionBadge(ctx, active, state);
  ctx.restore();
}

function drawMissionBadge(ctx, target, state) {
  const text = state.locale === "ko" ? target.ko : target.en;
  const badgeRight = target.x < 600;
  const x = clamp(target.x + (badgeRight ? 124 : -124), 158, 1042);
  const y = clamp(target.y - 42, 86, 672);
  line(ctx, target.x + (badgeRight ? 24 : -24), target.y - 6, x + (badgeRight ? -80 : 80), y, "rgba(255,241,168,0.76)", 2);
  rounded(ctx, x - 90, y - 20, 180, 40, 15, "rgba(8, 14, 24, 0.9)");
  ctx.strokeStyle = "#fff1a8";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x - 90, y - 20, 180, 40, 15);
  ctx.stroke();
  label(ctx, text, x, y, "#fff1a8", state.locale === "ko" ? 12 : 11);
}

function drawCompleted(ctx, world) {
  world.targets
    .filter((target) => target.complete && !target.risk)
    .forEach((target) => {
      ctx.save();
      ctx.fillStyle = "#7dffad";
      ctx.shadowColor = "#7dffad";
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(target.x, target.y, 8, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.8)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(target.x - 5, target.y);
      ctx.lineTo(target.x - 1, target.y + 5);
      ctx.lineTo(target.x + 8, target.y - 7);
      ctx.stroke();
      ctx.restore();
    });
}

function drawRiskPowers(ctx, world, state) {
  world.targets
    .filter((target) => target.risk)
    .forEach((target) => {
      const pulse = 0.5 + Math.sin(state.time * 5 + target.x) * 0.5;
      ctx.save();
      ctx.fillStyle = "rgba(39, 8, 24, 0.86)";
      ctx.strokeStyle = "#ff4d6d";
      ctx.lineWidth = 2;
      ctx.shadowColor = "#ff4d6d";
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(target.x, target.y, 24, 0, TAU);
      ctx.fill();
      ctx.stroke();
      label(ctx, target.mark, target.x, target.y + 1, "#ffb2c0", target.mark.length > 1 ? 10 : 15);
      ctx.globalAlpha = 0.16 + pulse * 0.14;
      ctx.beginPath();
      ctx.arc(target.x, target.y, 38 + pulse * 8, 0, TAU);
      ctx.stroke();
      ctx.restore();
    });
}

function drawPulses(ctx, world) {
  world.organBursts.forEach((burstItem) => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, burstItem.life);
    ctx.strokeStyle = burstItem.color;
    ctx.lineWidth = 5;
    ctx.shadowColor = burstItem.color;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.ellipse(burstItem.x, burstItem.y, burstItem.r * 1.5, burstItem.r, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
  });
  world.pulses.forEach((pulse) => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pulse.life);
    ctx.strokeStyle = pulse.color;
    ctx.lineWidth = 4;
    ctx.shadowColor = pulse.color;
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.arc(pulse.x, pulse.y, pulse.r, 0, TAU);
    ctx.stroke();
    ctx.restore();
  });
}

function drawPlayer(ctx, world, state) {
  const p = world.player;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = "rgba(0,0,0,0.26)";
  ctx.beginPath();
  ctx.ellipse(0, 27, 33, 11, 0, 0, TAU);
  ctx.fill();
  ctx.rotate(Math.sin(state.time * 2.6) * 0.08);
  ctx.fillStyle = "#f7fbff";
  ctx.shadowColor = "#ffffff";
  ctx.shadowBlur = 18;
  ctx.beginPath();
  for (let i = 0; i < 15; i += 1) {
    const a = (i / 15) * TAU;
    const r = (i % 2 ? 21 : 30) + Math.sin(state.time * 5 + i) * 1.3;
    const x = Math.cos(a + state.time * 0.75) * r;
    const y = Math.sin(a + state.time * 0.75) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#8be9ff";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = "#1db9f0";
  ctx.beginPath();
  ctx.arc(-8, -3, 4, 0, TAU);
  ctx.arc(8, 4, 4, 0, TAU);
  ctx.fill();
  label(ctx, state.locale === "ko" ? "백혈구" : "WBC", 0, -43, "#eff8ff", 11);
  ctx.restore();
}

function hitTest(world, point) {
  let picked = null;
  let best = Number.POSITIVE_INFINITY;
  for (const target of world.targets) {
    const distance = Math.hypot(target.x - point.x, target.y - point.y);
    const radius = target.risk ? 62 : 58;
    if (distance < radius && distance < best) {
      picked = target.id;
      best = distance;
    }
  }
  return picked;
}

function hitHazard(world, point) {
  let picked = null;
  let best = Number.POSITIVE_INFINITY;
  world.enemies.forEach((enemy, index) => {
    const distance = Math.hypot(enemy.x - point.x, enemy.y - point.y);
    if (distance < 34 && distance < best) {
      picked = `enemy:${index}`;
      best = distance;
    }
  });
  return picked;
}

function handleTarget(world, targetId, result) {
  const target = world.targets.find((item) => item.id === targetId);
  if (!target) return;
  if (result.kind === "success") target.complete = true;
  const color = result.kind === "success" ? target.color : "#ff4d6d";
  const zone = ORGAN_ZONES[target.organ] ?? target;
  target.flash = 0.75;
  world.pulses.push({ x: target.x, y: target.y, color, life: 0.74, r: 14, speed: 118 });
  world.organBursts.push({ x: zone.x ?? target.x, y: zone.y ?? target.y, color, life: 0.82, r: 22 });
  if (result.kind === "success") world.restored = 1;
  burst(world, target.x, target.y, color);
  world.floaters.push({ x: target.x, y: target.y - 54, text: result.text, color, life: 1.05 });
}

function handleHazard(world, hazardId, result) {
  const index = Number(String(hazardId).split(":")[1]);
  const enemy = world.enemies[index];
  if (!enemy) return;
  burst(world, enemy.x, enemy.y, "#7dffad");
  world.floaters.push({ x: enemy.x, y: enemy.y - 36, text: result.text, color: "#7dffad", life: 0.9 });
  enemy.x = random(638, 790);
  enemy.y = random(188, 318);
  enemy.vx = random(-20, 20);
  enemy.vy = random(-16, 16);
  enemy.phase = random(0, TAU);
  enemy.weak = 0.9;
  world.restored = 1;
  world.cells.forEach((cell, idx) => {
    if (idx % 5 === 0) cell.bad = false;
  });
}

function hazardTarget(world) {
  let best = null;
  let bestDistance = -1;
  world.enemies.forEach((enemy, index) => {
    const nearestTarget = Math.min(...TARGETS.filter((target) => !target.risk).map((target) => Math.hypot(target.x - enemy.x, target.y - enemy.y)));
    if (nearestTarget > bestDistance) {
      best = { id: `enemy:${index}`, x: enemy.x, y: enemy.y };
      bestDistance = nearestTarget;
    }
  });
  return best;
}

function debugState(world) {
  return {
    landmarks: [
      "heart",
      "lungs",
      "liver",
      "stomach",
      "intestine",
      "kidneys",
      "blood-vessel",
      "lymph-node",
      "bone-marrow",
      "white-blood-cell",
    "red-blood-cell-flow",
      "적혈구",
      "anatomy-board",
    ],
    boardReady: Boolean(BOARD_IMAGE?.complete && BOARD_IMAGE.naturalWidth > 0),
    flowCount: world.cells.length,
    hazardCount: world.enemies.length,
    targetCount: world.targets.length,
    vesselCount: world.flowPaths.length,
  };
}

function activeTarget(state) {
  return TARGETS.find((target) => target.id === state.currentStep?.id) ?? null;
}

function organBlob(ctx, x, y, rx, ry, color, rotation = 0) {
  ctx.save();
  ctx.fillStyle = `${color}cc`;
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function stationShape(ctx, cx, cy, color, points) {
  ctx.save();
  ctx.fillStyle = `${color}d9`;
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  points.forEach(([x, y], index) => {
    const next = points[(index + 1) % points.length];
    if (index === 0) ctx.moveTo(cx + x, cy + y);
    ctx.quadraticCurveTo(cx + x, cy + y, cx + (x + next[0]) / 2, cy + (y + next[1]) / 2);
  });
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function smoothPath(ctx, points, color, width) {
  if (points.length < 2) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length - 1; i += 1) {
    const current = points[i];
    const next = points[i + 1];
    ctx.quadraticCurveTo(current.x, current.y, (current.x + next.x) / 2, (current.y + next.y) / 2);
  }
  const last = points.at(-1);
  ctx.lineTo(last.x, last.y);
  ctx.stroke();
  ctx.restore();
}

function tickFx(world, dt) {
  world.particles.forEach((particle) => {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life -= dt;
  });
  world.particles = world.particles.filter((particle) => particle.life > 0);
  world.floaters.forEach((floater) => {
    floater.y -= 25 * dt;
    floater.life -= dt;
  });
  world.floaters = world.floaters.filter((floater) => floater.life > 0);
}

function burst(world, x, y, color) {
  for (let i = 0; i < 24; i += 1) {
    const a = random(0, TAU);
    const s = random(80, 200);
    world.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: random(2, 5), color, life: random(0.35, 0.88) });
  }
}

function drawFx(ctx, world) {
  world.particles.forEach((particle) => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, particle.life);
    ctx.fillStyle = particle.color;
    ctx.shadowColor = particle.color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.r, 0, TAU);
    ctx.fill();
    ctx.restore();
  });
  world.floaters.forEach((floater) => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, floater.life));
    rounded(ctx, floater.x - 116, floater.y - 14, 232, 28, 10, "rgba(5,14,27,0.82)");
    label(ctx, floater.text, floater.x, floater.y, floater.color, 12);
    ctx.restore();
  });
}
