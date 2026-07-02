import { TAU, blob, drawPath, label, line, pulseRing, random, rounded, samplePath } from "../engine/draw.js";

const FLOW_PATH = [
  { x: 70, y: 390 },
  { x: 210, y: 390 },
  { x: 365, y: 315 },
  { x: 535, y: 390 },
  { x: 735, y: 310 },
  { x: 930, y: 390 },
  { x: 1120, y: 390 },
];

const TARGETS = [
  { id: "signal", x: 245, y: 165, ko: "경고 벨", en: "Alert Bell", color: "#ff4d6d", mark: "!" },
  { id: "trace", x: 382, y: 155, ko: "주문 흔적", en: "Order Trace", color: "#36c8ff", mark: "L" },
  { id: "measure", x: 525, y: 165, ko: "열기 계측기", en: "Heat Meter", color: "#ffd45a", mark: "M" },
  { id: "config", x: 660, y: 168, ko: "레시피 보드", en: "Recipe Board", color: "#ffd45a", mark: "R" },
  { id: "secret", x: 825, y: 170, ko: "소스키 금고", en: "Sauce Key Vault", color: "#36c8ff", mark: "K" },
  { id: "build", x: 510, y: 615, ko: "포장 빌드대", en: "Package Bench", color: "#5cff9c", mark: "B" },
  { id: "rollout", x: 650, y: 625, ko: "출하 감독대", en: "Rollout Desk", color: "#5cff9c", mark: "D" },
  { id: "memory", x: 770, y: 540, ko: "기억 창고", en: "Memory Pantry", color: "#a88bff", mark: "V" },
  { id: "model", x: 770, y: 310, ko: "추천 창구", en: "Guide Window", color: "#a88bff", mark: "AI" },
  { id: "guard", x: 965, y: 390, ko: "검수 게이트", en: "Safety Gate", color: "#ff4d6d", mark: "G" },
  { id: "verify", x: 1120, y: 390, ko: "출하 레인", en: "Serve Lane", color: "#5cff9c", mark: "OK" },
  { id: "risk-scale", x: 1030, y: 170, ko: "창구 증설", en: "More Windows", color: "#ff4d6d", mark: "+", risk: true },
  { id: "risk-restart", x: 1070, y: 555, ko: "전체 재시작", en: "Full Restart", color: "#ff4d6d", mark: "R", risk: true },
  { id: "risk-rollback", x: 825, y: 630, ko: "되감기", en: "Rollback", color: "#ff4d6d", mark: "RB", risk: true },
];

export const kitchenMode = {
  id: "kitchen",
  koName: "키친 러시",
  enName: "Kitchen Rush",
  metricLabels: {
    ko: ["처리율", "열기", "장애", "신뢰", "점수"],
    en: ["Flow", "Heat", "Fault", "Trust", "Score"],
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
    id: "kitchen",
    player: { x: 105, y: 575, tx: 105, ty: 575, speed: 315, pendingTarget: null, carry: "" },
    targets: TARGETS.map((target) => ({ ...target, complete: false, pulse: 0 })),
    path: FLOW_PATH,
    flowItems: Array.from({ length: 16 }, (_, index) => ({
      t: index * 0.055,
      speed: random(0.052, 0.082),
      bad: index > 6,
      wobble: random(0, TAU),
    })),
    particles: [],
    floaters: [],
    linePulse: 0,
    rescuedOrders: 0,
  };
}

function update(world, dt, state) {
  const slow = state.currentIndex < state.steps.length ? 0.74 : 1.24;
  for (const item of world.flowItems) {
    item.t += item.speed * dt * slow * (world.linePulse > 0 ? 1.22 : 1);
    if (item.t > 1.08) {
      item.t = -0.05;
      item.bad = state.currentIndex < state.steps.length && Math.random() > 0.35;
      item.wobble = random(0, TAU);
    }
    if (state.currentIndex > 8) item.bad = false;
  }
  world.linePulse = Math.max(0, world.linePulse - dt * 0.78);
  tickFx(world, dt);
}

function draw(ctx, world, state) {
  drawKitchenBackdrop(ctx, state);
  drawBenches(ctx);
  drawPath(ctx, world.path, "rgba(2,7,12,0.74)", 48);
  drawPath(ctx, world.path, "rgba(239,248,255,0.25)", 36);
  drawPath(ctx, world.path, "rgba(54,200,255,0.72)", 6);
  drawLineRecovery(ctx, world, state);
  for (let i = 0; i < 26; i += 1) {
    const p = samplePath(world.path, (state.time * 0.11 + i / 26) % 1);
    rounded(ctx, p.x - 11, p.y - 3, 22, 6, 3, i % 2 ? "rgba(255,212,90,0.66)" : "rgba(54,200,255,0.58)");
  }
  drawFlowItems(ctx, world, state);
  drawTargets(ctx, world, state);
  drawPlayer(ctx, world, state);
  drawFx(ctx, world);
}

function drawKitchenBackdrop(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, 760);
  g.addColorStop(0, "#181a22");
  g.addColorStop(0.52, "#101923");
  g.addColorStop(1, "#0a1019");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1200, 760);
  for (let i = 0; i < 16; i += 1) {
    ctx.fillStyle = i % 2 ? "rgba(255,212,90,0.07)" : "rgba(54,200,255,0.06)";
    ctx.beginPath();
    ctx.ellipse(130 + i * 70, 120 + Math.sin(state.time * 0.4 + i) * 10, 80, 26, 0, 0, TAU);
    ctx.fill();
  }
}

function drawBenches(ctx) {
  rounded(ctx, 58, 238, 390, 318, 22, "rgba(18,53,59,0.72)");
  rounded(ctx, 470, 238, 360, 346, 22, "rgba(49,42,82,0.62)");
  rounded(ctx, 850, 245, 280, 330, 22, "rgba(52,31,38,0.54)");
  rounded(ctx, 198, 112, 720, 96, 22, "rgba(74,62,26,0.45)");
  rounded(ctx, 455, 585, 450, 86, 22, "rgba(30,70,49,0.52)");
}

function drawFlowItems(ctx, world, state) {
  for (const item of world.flowItems) {
    const p = samplePath(world.path, item.t);
    const y = p.y + Math.sin(state.time * 7 + item.wobble) * 5;
    ctx.save();
    ctx.translate(p.x, y);
    ctx.shadowColor = item.bad ? "#ff4d6d" : "#5cff9c";
    ctx.shadowBlur = item.bad ? 16 : 9;
    rounded(ctx, -16, -10, 32, 20, 10, item.bad ? "#ff4d6d" : "#fff1a8");
    rounded(ctx, -7, -5, 14, 10, 5, "rgba(7,17,31,0.55)");
    ctx.restore();
  }
}

function drawLineRecovery(ctx, world, state) {
  if (world.linePulse <= 0) return;
  ctx.save();
  const alpha = Math.min(0.86, world.linePulse);
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = alpha;
  drawPath(ctx, world.path, "rgba(92,255,156,0.5)", 20);
  drawPath(ctx, world.path, "rgba(255,241,168,0.72)", 5);
  for (let i = 0; i < 10; i += 1) {
    const p = samplePath(world.path, (state.time * 0.34 + i / 10) % 1);
    rounded(ctx, p.x - 18, p.y - 6, 36, 12, 6, "rgba(92,255,156,0.78)");
  }
  label(ctx, state.locale === "ko" ? "라인 안정" : "LINE STABLE", 600, 270, "#5cff9c", 13);
  ctx.restore();
}

function drawTargets(ctx, world, state) {
  const active = state.currentStep?.id;
  for (const target of world.targets) {
    const isActive = target.id === active;
    ctx.save();
    ctx.globalAlpha = target.complete || isActive || target.risk ? 1 : 0.82;
    if (isActive) pulseRing(ctx, target.x, target.y, "#fff1a8", state.time, 48, 0.58);
    drawKitchenProp(ctx, target, state);
    ctx.restore();
  }
}

function drawKitchenProp(ctx, target, state) {
  if (target.risk) {
    ctx.fillStyle = "rgba(62, 13, 30, 0.9)";
    ctx.strokeStyle = "#ff4d6d";
    ctx.lineWidth = 3;
    ctx.shadowColor = "#ff4d6d";
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(target.x, target.y, 28, 0, TAU);
    ctx.fill();
    ctx.stroke();
    label(ctx, target.mark, target.x, target.y, "#ff9caf", target.mark.length > 1 ? 11 : 18);
    label(ctx, state.locale === "ko" ? "위험" : "RISK", target.x, target.y - 44, "#ff4d6d", 11);
    return;
  }

  const done = target.complete;
  const base = done ? "#1d5c3c" : target.color;
  ctx.shadowColor = base;
  ctx.shadowBlur = 13;
  switch (target.id) {
    case "signal":
      rounded(ctx, target.x - 30, target.y - 8, 60, 34, 17, "#ff4d6d");
      ctx.fillStyle = "#ff87a0";
      ctx.beginPath();
      ctx.arc(target.x, target.y - 8, 31, Math.PI, TAU);
      ctx.fill();
      line(ctx, target.x - 36, target.y + 20, target.x + 36, target.y + 20, "#5b1425", 7);
      label(ctx, "!", target.x, target.y - 6, "#07111d", 22);
      break;
    case "trace":
      drawTicketStack(ctx, target.x, target.y, "#36c8ff", "L");
      break;
    case "measure":
      drawThermometer(ctx, target.x, target.y);
      break;
    case "config":
      drawRecipeBoard(ctx, target.x, target.y);
      break;
    case "secret":
      drawSafe(ctx, target.x, target.y);
      break;
    case "build":
      drawBench(ctx, target.x, target.y, "#5cff9c", "B");
      break;
    case "rollout":
      drawBench(ctx, target.x, target.y, "#5cff9c", "D");
      break;
    case "memory":
      drawJar(ctx, target.x, target.y);
      break;
    case "model":
      drawWindow(ctx, target.x, target.y);
      break;
    case "guard":
      drawGate(ctx, target.x, target.y, "#ff4d6d", "G");
      break;
    case "verify":
      drawGate(ctx, target.x, target.y, "#5cff9c", "OK");
      break;
    default:
      drawBench(ctx, target.x, target.y, target.color, target.mark);
  }
  if (done) {
    ctx.fillStyle = "#5cff9c";
    ctx.beginPath();
    ctx.arc(target.x + 31, target.y - 25, 8, 0, TAU);
    ctx.fill();
  }
  if (done || target.id === state.currentStep?.id) {
    label(ctx, local(target, state.locale), target.x, target.y + 46, "#eff8ff", 12);
  }
}

function drawTicketStack(ctx, x, y, color, mark) {
  rounded(ctx, x - 30, y - 20, 58, 34, 7, "rgba(239,248,255,0.9)");
  rounded(ctx, x - 22, y - 12, 58, 34, 7, color);
  label(ctx, mark, x + 7, y + 4, "#07111d", 18);
}

function drawThermometer(ctx, x, y) {
  rounded(ctx, x - 9, y - 34, 18, 56, 9, "#eff8ff");
  rounded(ctx, x - 5, y - 28, 10, 46, 5, "#ffd45a");
  ctx.fillStyle = "#ff4d6d";
  ctx.beginPath();
  ctx.arc(x, y + 22, 15, 0, TAU);
  ctx.fill();
}

function drawRecipeBoard(ctx, x, y) {
  rounded(ctx, x - 42, y - 28, 84, 56, 9, "#744f25");
  rounded(ctx, x - 32, y - 18, 64, 36, 7, "#fff1a8");
  line(ctx, x - 22, y - 8, x + 22, y - 8, "#6b4a20", 3);
  line(ctx, x - 22, y + 5, x + 14, y + 5, "#6b4a20", 3);
}

function drawSafe(ctx, x, y) {
  rounded(ctx, x - 35, y - 28, 70, 56, 12, "#214760");
  ctx.strokeStyle = "#36c8ff";
  ctx.lineWidth = 4;
  ctx.strokeRect(x - 27, y - 20, 54, 40);
  ctx.beginPath();
  ctx.arc(x, y, 13, 0, TAU);
  ctx.stroke();
}

function drawBench(ctx, x, y, color, mark) {
  rounded(ctx, x - 48, y - 16, 96, 32, 12, color);
  rounded(ctx, x - 35, y + 10, 70, 18, 8, "rgba(7,17,31,0.72)");
  label(ctx, mark, x, y - 2, "#07111d", mark.length > 1 ? 12 : 18);
}

function drawJar(ctx, x, y) {
  rounded(ctx, x - 24, y - 28, 48, 58, 13, "#a88bff");
  rounded(ctx, x - 18, y - 38, 36, 14, 7, "#eff8ff");
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.beginPath();
  ctx.arc(x - 8, y - 4, 5, 0, TAU);
  ctx.arc(x + 9, y + 10, 4, 0, TAU);
  ctx.fill();
}

function drawWindow(ctx, x, y) {
  rounded(ctx, x - 44, y - 30, 88, 60, 12, "#3b2f68");
  rounded(ctx, x - 30, y - 17, 60, 34, 9, "#a88bff");
  label(ctx, "AI", x, y, "#07111d", 15);
}

function drawGate(ctx, x, y, color, mark) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x - 32, y + 28);
  ctx.lineTo(x - 32, y - 14);
  ctx.quadraticCurveTo(x, y - 42, x + 32, y - 14);
  ctx.lineTo(x + 32, y + 28);
  ctx.stroke();
  rounded(ctx, x - 22, y - 8, 44, 22, 8, color);
  label(ctx, mark, x, y + 2, "#07111d", mark.length > 1 ? 11 : 16);
}

function drawPlayer(ctx, world, state) {
  const p = world.player;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = "rgba(0,0,0,0.36)";
  ctx.beginPath();
  ctx.ellipse(0, 18, 22, 8, 0, 0, TAU);
  ctx.fill();
  rounded(ctx, -18, -24, 36, 36, 12, "#36c8ff");
  rounded(ctx, -11, -15, 22, 26, 8, "#fff1a8");
  ctx.fillStyle = "#07111d";
  ctx.beginPath();
  ctx.arc(-5, -5, 2.2, 0, TAU);
  ctx.arc(6, -5, 2.2, 0, TAU);
  ctx.fill();
  rounded(ctx, -24, -39, 48, 15, 7, "#eff8ff");
  label(ctx, state.locale === "ko" ? "러너" : "RUN", 0, -31, "#07111d", 10);
  ctx.restore();
}

function hitTest(world, point) {
  return world.targets.find((target) => Math.hypot(target.x - point.x, target.y - point.y) < 58)?.id ?? null;
}

function hitHazard(world, point) {
  let picked = null;
  let best = Number.POSITIVE_INFINITY;
  world.flowItems.forEach((item, index) => {
    if (!item.bad) return;
    const p = samplePath(world.path, item.t);
    const distance = Math.hypot(p.x - point.x, p.y - point.y);
    if (distance < 32 && distance < best) {
      picked = `flow:${index}`;
      best = distance;
    }
  });
  return picked;
}

function handleTarget(world, targetId, result) {
  const target = world.targets.find((item) => item.id === targetId);
  if (!target) return;
  if (result.kind === "success") target.complete = true;
  burst(world, target.x, target.y, result.kind === "wrong" ? "#ff4d6d" : target.color);
  world.floaters.push({
    x: target.x,
    y: target.y - 66,
    text: result.text,
    color: result.kind === "wrong" ? "#ff4d6d" : target.color,
    life: 1.4,
  });
}

function handleHazard(world, hazardId, result) {
  const index = Number(String(hazardId).split(":")[1]);
  const item = world.flowItems[index];
  if (!item) return;
  const p = samplePath(world.path, item.t);
  item.bad = false;
  item.t = Math.max(0, item.t - 0.08);
  world.rescuedOrders += 1;
  world.linePulse = 1;
  world.flowItems.forEach((other, otherIndex) => {
    if (otherIndex !== index && Math.abs(other.t - item.t) < 0.16) other.bad = false;
  });
  burst(world, p.x, p.y, "#5cff9c");
  world.floaters.push({ x: p.x, y: p.y - 34, text: result.text, color: "#5cff9c", life: 0.95 });
}

function hazardTarget(world) {
  const index = world.flowItems.findIndex((item) => item.bad);
  if (index < 0) return null;
  const p = samplePath(world.path, world.flowItems[index].t);
  return { id: `flow:${index}`, x: p.x, y: p.y };
}

function debugState(world) {
  return {
    landmarks: ["order-line", "cook-cell", "recipe-board", "sauce-key", "package-bench", "serve-lane"],
    flowCount: world.flowItems.length,
    hazardCount: world.flowItems.filter((item) => item.bad).length,
    targetCount: world.targets.length,
  };
}

function tickFx(world, dt) {
  world.particles.forEach((p) => {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  });
  world.particles = world.particles.filter((p) => p.life > 0);
  world.floaters.forEach((f) => {
    f.y -= 25 * dt;
    f.life -= dt;
  });
  world.floaters = world.floaters.filter((f) => f.life > 0);
}

function burst(world, x, y, color) {
  for (let i = 0; i < 18; i += 1) {
    const a = random(0, TAU);
    const s = random(70, 165);
    world.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: random(2, 5), color, life: random(0.35, 0.9) });
  }
}

function drawFx(ctx, world) {
  for (const particle of world.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, particle.life);
    ctx.fillStyle = particle.color;
    ctx.shadowColor = particle.color;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.r, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  for (const floater of world.floaters) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, floater.life);
    rounded(ctx, floater.x - 120, floater.y - 15, 240, 27, 9, "rgba(5,14,27,0.84)");
    label(ctx, floater.text, floater.x, floater.y - 1, floater.color, 12);
    ctx.restore();
  }
}

function local(target, locale) {
  return locale === "ko" ? target.ko : target.en;
}
