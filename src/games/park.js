import { TAU, drawPath, label, line, pulseRing, random, rounded, samplePath } from "../engine/draw.js";

const PATH = [
  { x: 70, y: 560 },
  { x: 180, y: 455 },
  { x: 355, y: 365 },
  { x: 520, y: 455 },
  { x: 710, y: 355 },
  { x: 910, y: 430 },
  { x: 1110, y: 335 },
];

const TARGETS = [
  { id: "signal", x: 360, y: 305, ko: "코스터 경보등", en: "Coaster Alarm", color: "#ff4d6d", mark: "!" },
  { id: "trace", x: 250, y: 455, ko: "정비 기록대", en: "Crew Log", color: "#36c8ff", mark: "L" },
  { id: "measure", x: 500, y: 220, ko: "대기열 계측탑", en: "Queue Meter", color: "#ffd45a", mark: "M" },
  { id: "config", x: 575, y: 355, ko: "제어실 규칙판", en: "Control Rules", color: "#ffd45a", mark: "R" },
  { id: "secret", x: 720, y: 500, ko: "마스터 키 캐비닛", en: "Key Cabinet", color: "#36c8ff", mark: "K" },
  { id: "build", x: 195, y: 245, ko: "정비 부품 공방", en: "Parts Workshop", color: "#5cff9c", mark: "B" },
  { id: "rollout", x: 410, y: 575, ko: "테스트 트랙", en: "Test Track", color: "#5cff9c", mark: "T" },
  { id: "memory", x: 805, y: 235, ko: "가이드 기억 보관소", en: "Guide Memory", color: "#a88bff", mark: "V" },
  { id: "model", x: 875, y: 375, ko: "예측 안내소", en: "Forecast Booth", color: "#a88bff", mark: "AI" },
  { id: "guard", x: 1000, y: 500, ko: "안전 게이트", en: "Safety Gate", color: "#ff4d6d", mark: "G" },
  { id: "verify", x: 1095, y: 330, ko: "입장 동선", en: "Open Lane", color: "#5cff9c", mark: "OK" },
  { id: "risk-scale", x: 665, y: 170, ko: "차량 추가", en: "Add Cars", color: "#ff4d6d", mark: "+", risk: true },
  { id: "risk-restart", x: 1010, y: 180, ko: "전체 리셋", en: "Full Reset", color: "#ff4d6d", mark: "R", risk: true },
  { id: "risk-rollback", x: 930, y: 610, ko: "되감기", en: "Rollback", color: "#ff4d6d", mark: "RB", risk: true },
];

export const parkMode = {
  id: "park",
  koName: "파크 레스큐",
  enName: "Park Rescue",
  metricLabels: {
    ko: ["가동률", "혼잡", "장애", "신뢰", "점수"],
    en: ["Uptime", "Crowd", "Fault", "Trust", "Score"],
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
    id: "park",
    player: { x: 125, y: 610, tx: 125, ty: 610, speed: 310, pendingTarget: null, carry: "" },
    targets: TARGETS.map((target) => ({ ...target, complete: false })),
    path: PATH,
    flowItems: Array.from({ length: 26 }, (_, index) => ({
      t: index * 0.041,
      speed: random(0.04, 0.075),
      bad: index > 10,
      wobble: random(0, TAU),
      color: ["#36c8ff", "#ffd45a", "#5cff9c", "#ff8fb0"][index % 4],
    })),
    particles: [],
    floaters: [],
    flowPulse: 0,
    rescuedGuests: 0,
  };
}

function update(world, dt, state) {
  const flow = state.currentIndex < state.steps.length ? 0.76 : 1.2;
  world.flowItems.forEach((guest) => {
    guest.t += guest.speed * dt * flow * (world.flowPulse > 0 ? 1.2 : 1);
    if (guest.t > 1.08) {
      guest.t = -0.04;
      guest.bad = state.currentIndex < state.steps.length && Math.random() > 0.45;
      guest.color = ["#36c8ff", "#ffd45a", "#5cff9c", "#ff8fb0"][Math.floor(random(0, 4))];
    }
    if (state.currentIndex > 8) guest.bad = false;
  });
  world.flowPulse = Math.max(0, world.flowPulse - dt * 0.78);
  tickFx(world, dt);
}

function draw(ctx, world, state) {
  drawParkBackdrop(ctx, state);
  drawParkGround(ctx);
  drawPath(ctx, world.path, "rgba(255,241,168,0.28)", 34);
  drawPath(ctx, world.path, "rgba(54,200,255,0.75)", 5);
  drawFlowRecovery(ctx, world, state);
  label(ctx, state.locale === "ko" ? "방문객 흐름" : "VISITOR FLOW", 232, 508, "#fff1a8", 12);
  drawGuests(ctx, world, state);
  drawRides(ctx, state);
  drawTargets(ctx, world, state);
  drawPlayer(ctx, world, state);
  drawFx(ctx, world);
}

function drawParkBackdrop(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, 760);
  g.addColorStop(0, "#102131");
  g.addColorStop(0.5, "#173244");
  g.addColorStop(1, "#0b1722");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1200, 760);
  for (let i = 0; i < 28; i += 1) {
    ctx.fillStyle = i % 2 ? "rgba(255,212,90,0.12)" : "rgba(54,200,255,0.1)";
    ctx.beginPath();
    ctx.arc(55 + i * 45, 82 + Math.sin(state.time + i) * 18, 3 + (i % 4), 0, TAU);
    ctx.fill();
  }
}

function drawParkGround(ctx) {
  rounded(ctx, 55, 100, 1090, 590, 34, "rgba(44,116,77,0.8)");
  rounded(ctx, 75, 122, 1050, 548, 28, "rgba(61,150,91,0.48)");
  rounded(ctx, 105, 540, 160, 95, 20, "rgba(97,72,144,0.7)");
  rounded(ctx, 315, 230, 190, 150, 22, "rgba(30,66,91,0.72)");
  rounded(ctx, 810, 300, 180, 165, 22, "rgba(40,77,102,0.72)");
}

function drawRides(ctx, state) {
  drawCoaster(ctx, 365, 305, state);
  drawWheel(ctx, 880, 375, state);
  rounded(ctx, 180, 220, 95, 70, 18, "#314a5e");
  label(ctx, state.locale === "ko" ? "상점" : "SHOP", 227, 255, "#fff1a8", 16);
  rounded(ctx, 705, 477, 96, 70, 18, "#314a5e");
  label(ctx, state.locale === "ko" ? "키" : "KEY", 753, 510, "#36c8ff", 15);
}

function drawCoaster(ctx, x, y, state) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = "#fff1a8";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(0, 0, 78, Math.PI * 0.1, Math.PI * 1.72);
  ctx.stroke();
  ctx.strokeStyle = "#36c8ff";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 54, Math.PI * 0.1, Math.PI * 1.72);
  ctx.stroke();
  const shake = Math.sin(state.time * 10) * (state.currentIndex < 7 ? 4 : 1);
  rounded(ctx, -48 + shake, -14, 96, 34, 12, state.currentIndex < 7 ? "#ff4d6d" : "#5cff9c");
  label(ctx, state.locale === "ko" ? "코스터" : "COASTER", 0, -52, "#eff8ff", 14);
  ctx.restore();
}

function drawWheel(ctx, x, y, state) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(state.time * 0.18);
  ctx.strokeStyle = "#bfefff";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 70, 0, TAU);
  ctx.stroke();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TAU;
    line(ctx, 0, 0, Math.cos(a) * 70, Math.sin(a) * 70, "rgba(239,248,255,0.55)", 2);
    rounded(ctx, Math.cos(a) * 70 - 13, Math.sin(a) * 70 - 8, 26, 16, 7, i % 2 ? "#ffd45a" : "#36c8ff");
  }
  ctx.restore();
  line(ctx, x, y + 70, x - 45, y + 140, "#bfefff", 6);
  line(ctx, x, y + 70, x + 45, y + 140, "#bfefff", 6);
}

function drawGuests(ctx, world, state) {
  for (const guest of world.flowItems) {
    const p = samplePath(world.path, guest.t);
    ctx.save();
    ctx.translate(p.x, p.y + Math.sin(state.time * 6 + guest.wobble) * 4);
    ctx.fillStyle = guest.bad ? "#ff4d6d" : guest.color;
    ctx.shadowColor = guest.bad ? "#ff4d6d" : guest.color;
    ctx.shadowBlur = guest.bad ? 11 : 5;
    ctx.beginPath();
    ctx.arc(0, -8, 6, 0, TAU);
    ctx.fill();
    rounded(ctx, -4, -3, 8, 16, 5, guest.bad ? "#ff4d6d" : guest.color);
    ctx.restore();
  }
}

function drawFlowRecovery(ctx, world, state) {
  if (world.flowPulse <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = Math.min(0.9, world.flowPulse);
  drawPath(ctx, world.path, "rgba(92,255,156,0.42)", 22);
  drawPath(ctx, world.path, "rgba(255,241,168,0.78)", 6);
  for (let i = 0; i < 12; i += 1) {
    const p = samplePath(world.path, (state.time * 0.32 + i / 12) % 1);
    ctx.fillStyle = "rgba(92,255,156,0.78)";
    ctx.beginPath();
    ctx.arc(p.x, p.y - 10, 6, 0, TAU);
    ctx.fill();
  }
  label(ctx, state.locale === "ko" ? "동선 안정" : "FLOW RESTORED", 620, 292, "#5cff9c", 13);
  ctx.restore();
}

function drawTargets(ctx, world, state) {
  const active = state.currentStep?.id;
  for (const target of world.targets) {
    const isActive = target.id === active;
    ctx.save();
    if (isActive) pulseRing(ctx, target.x, target.y, "#fff1a8", state.time, 48, 0.64);
    drawParkProp(ctx, target, state);
    ctx.restore();
  }
}

function drawParkProp(ctx, target, state) {
  if (target.risk) {
    ctx.fillStyle = "rgba(62, 13, 30, 0.9)";
    ctx.strokeStyle = "#ff4d6d";
    ctx.lineWidth = 3;
    ctx.shadowColor = "#ff4d6d";
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(target.x, target.y, 29, 0, TAU);
    ctx.fill();
    ctx.stroke();
    label(ctx, target.mark, target.x, target.y + 1, "#ff9caf", target.mark.length > 1 ? 11 : 18);
    label(ctx, state.locale === "ko" ? "위험" : "RISK", target.x, target.y - 45, "#ff4d6d", 11);
    return;
  }
  ctx.shadowColor = target.complete ? "#5cff9c" : target.color;
  ctx.shadowBlur = 12;
  switch (target.id) {
    case "signal":
      drawBeacon(ctx, target.x, target.y);
      break;
    case "trace":
      drawLogKiosk(ctx, target.x, target.y);
      break;
    case "measure":
      drawQueueTower(ctx, target.x, target.y);
      break;
    case "config":
      drawControlPanel(ctx, target.x, target.y);
      break;
    case "secret":
      drawKeyCabinet(ctx, target.x, target.y);
      break;
    case "build":
      drawWorkshop(ctx, target.x, target.y);
      break;
    case "rollout":
      drawTrackArch(ctx, target.x, target.y, "#5cff9c", "T");
      break;
    case "memory":
      drawGuideKiosk(ctx, target.x, target.y);
      break;
    case "model":
      drawForecastBooth(ctx, target.x, target.y);
      break;
    case "guard":
      drawTrackArch(ctx, target.x, target.y, "#ff4d6d", "G");
      break;
    case "verify":
      drawOpenLane(ctx, target.x, target.y);
      break;
    default:
      drawControlPanel(ctx, target.x, target.y);
  }
  if (target.complete) {
    ctx.fillStyle = "#5cff9c";
    ctx.beginPath();
    ctx.arc(target.x + 30, target.y - 25, 8, 0, TAU);
    ctx.fill();
  }
  if (target.complete || target.id === state.currentStep?.id) {
    label(ctx, local(target, state.locale), target.x, target.y + 44, "#eff8ff", 12);
  }
}

function drawBeacon(ctx, x, y) {
  rounded(ctx, x - 32, y + 8, 64, 18, 8, "#314a5e");
  ctx.fillStyle = "#ff4d6d";
  ctx.beginPath();
  ctx.arc(x, y, 31, Math.PI, TAU);
  ctx.fill();
  ctx.strokeStyle = "#fff1a8";
  ctx.lineWidth = 4;
  ctx.stroke();
  label(ctx, "!", x, y - 5, "#07111d", 22);
}

function drawLogKiosk(ctx, x, y) {
  rounded(ctx, x - 28, y - 32, 56, 62, 10, "#36c8ff");
  rounded(ctx, x - 20, y - 22, 40, 38, 7, "#eff8ff");
  line(ctx, x - 12, y - 10, x + 12, y - 10, "#173244", 3);
  line(ctx, x - 12, y + 2, x + 8, y + 2, "#173244", 3);
}

function drawQueueTower(ctx, x, y) {
  line(ctx, x, y + 36, x, y - 34, "#fff1a8", 7);
  ctx.fillStyle = "#ffd45a";
  ctx.beginPath();
  ctx.arc(x, y - 26, 24, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "#173244";
  ctx.lineWidth = 4;
  ctx.stroke();
  line(ctx, x, y - 26, x + 10, y - 38, "#173244", 3);
  line(ctx, x, y - 26, x - 10, y - 18, "#173244", 3);
}

function drawControlPanel(ctx, x, y) {
  rounded(ctx, x - 42, y - 28, 84, 56, 12, "#233e52");
  rounded(ctx, x - 30, y - 15, 60, 24, 8, "#ffd45a");
  line(ctx, x - 24, y + 17, x + 24, y + 17, "#36c8ff", 5);
  label(ctx, "R", x, y - 2, "#07111d", 16);
}

function drawKeyCabinet(ctx, x, y) {
  rounded(ctx, x - 34, y - 30, 68, 60, 12, "#1f4c64");
  ctx.strokeStyle = "#36c8ff";
  ctx.lineWidth = 4;
  ctx.strokeRect(x - 25, y - 21, 50, 42);
  ctx.fillStyle = "#ffd45a";
  ctx.beginPath();
  ctx.arc(x - 5, y - 2, 8, 0, TAU);
  ctx.fill();
  line(ctx, x + 2, y - 2, x + 18, y - 2, "#ffd45a", 5);
}

function drawWorkshop(ctx, x, y) {
  rounded(ctx, x - 44, y - 22, 88, 44, 12, "#5cff9c");
  rounded(ctx, x - 28, y + 10, 56, 20, 8, "#173929");
  line(ctx, x - 18, y - 3, x + 18, y - 3, "#173929", 5);
  label(ctx, "B", x, y - 15, "#07111d", 16);
}

function drawTrackArch(ctx, x, y, color, mark) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(x, y, 36, Math.PI * 0.08, Math.PI * 1.7);
  ctx.stroke();
  rounded(ctx, x - 24, y - 8, 48, 24, 8, color);
  label(ctx, mark, x, y + 2, "#07111d", mark.length > 1 ? 11 : 16);
}

function drawGuideKiosk(ctx, x, y) {
  rounded(ctx, x - 34, y - 30, 68, 60, 15, "#a88bff");
  rounded(ctx, x - 22, y - 42, 44, 16, 8, "#eff8ff");
  label(ctx, "V", x, y, "#07111d", 17);
}

function drawForecastBooth(ctx, x, y) {
  rounded(ctx, x - 45, y - 32, 90, 64, 14, "#49366d");
  rounded(ctx, x - 28, y - 16, 56, 32, 10, "#a88bff");
  label(ctx, "AI", x, y, "#07111d", 15);
}

function drawOpenLane(ctx, x, y) {
  drawTrackArch(ctx, x, y, "#5cff9c", "OK");
  line(ctx, x - 54, y + 35, x + 54, y + 35, "#fff1a8", 6);
}

function drawPlayer(ctx, world, state) {
  const p = world.player;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = "rgba(0,0,0,0.34)";
  ctx.beginPath();
  ctx.ellipse(0, 19, 22, 8, 0, 0, TAU);
  ctx.fill();
  rounded(ctx, -16, -25, 32, 42, 12, "#ffd45a");
  rounded(ctx, -20, -42, 40, 18, 9, "#36c8ff");
  label(ctx, state.locale === "ko" ? "정비" : "OPS", 0, -33, "#07111d", 10);
  ctx.restore();
}

function hitTest(world, point) {
  let picked = null;
  let best = Number.POSITIVE_INFINITY;
  for (const target of world.targets) {
    const radius = target.risk ? 96 : 66;
    const distance = Math.hypot(target.x - point.x, target.y - point.y);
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
  world.flowItems.forEach((guest, index) => {
    if (!guest.bad) return;
    const p = samplePath(world.path, guest.t);
    const distance = Math.hypot(p.x - point.x, p.y - point.y);
    if (distance < 34 && distance < best) {
      picked = `guest:${index}`;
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
  world.floaters.push({ x: target.x, y: target.y - 66, text: result.text, color: result.kind === "wrong" ? "#ff4d6d" : target.color, life: 1.4 });
}

function handleHazard(world, hazardId, result) {
  const index = Number(String(hazardId).split(":")[1]);
  const guest = world.flowItems[index];
  if (!guest) return;
  const p = samplePath(world.path, guest.t);
  guest.bad = false;
  guest.color = "#5cff9c";
  world.rescuedGuests += 1;
  world.flowPulse = 1;
  world.flowItems.forEach((other, otherIndex) => {
    if (otherIndex !== index && Math.abs(other.t - guest.t) < 0.16) {
      other.bad = false;
      other.color = "#5cff9c";
    }
  });
  burst(world, p.x, p.y, "#5cff9c");
  world.floaters.push({ x: p.x, y: p.y - 34, text: result.text, color: "#5cff9c", life: 0.95 });
}

function hazardTarget(world) {
  const index = world.flowItems.findIndex((guest) => guest.bad);
  if (index < 0) return null;
  const p = samplePath(world.path, world.flowItems[index].t);
  return { id: `guest:${index}`, x: p.x, y: p.y };
}

function debugState(world) {
  return {
    landmarks: ["coaster", "visitor-flow", "ops-booth", "gate", "maintenance", "guide-kiosk"],
    flowCount: world.flowItems.length,
    hazardCount: world.flowItems.filter((guest) => guest.bad).length,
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
    rounded(ctx, floater.x - 118, floater.y - 15, 236, 27, 9, "rgba(5,14,27,0.84)");
    label(ctx, floater.text, floater.x, floater.y - 1, floater.color, 12);
    ctx.restore();
  }
}

function local(target, locale) {
  return locale === "ko" ? target.ko : target.en;
}
