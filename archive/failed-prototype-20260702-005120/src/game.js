import "./style.css";
import { clamp, escapeHtml, label, rounded } from "./engine/draw.js";
import { immuneMode } from "./games/immune.js";
import { kitchenMode } from "./games/kitchen.js";
import { parkMode } from "./games/park.js";
import { RISK_ACTIONS, SCENARIO_STEPS, resolveMode } from "./scenario.js";

const WORLD_W = 1200;
const WORLD_H = 760;

const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const hud = document.querySelector("#hud");
const promptEl = document.querySelector("#prompt");
const debrief = document.querySelector("#debrief");
const langToggle = document.querySelector("#langToggle");
const modeToggle = document.querySelector("#modeToggle");
const modeMenu = document.querySelector("#modeMenu");
const debugEl = document.createElement("script");
debugEl.id = "debugState";
debugEl.type = "application/json";
document.body.append(debugEl);

const modes = {
  immune: immuneMode,
  kitchen: kitchenMode,
  park: parkMode,
};

const modeCopy = {
  immune: { ko: "인체", en: "Immune" },
  kitchen: { ko: "키친", en: "Kitchen" },
  park: { ko: "놀이동산", en: "Park" },
};

const liveCopy = {
  ko: {
    mode: "모드",
    step: "단계",
    target: "목표",
    move: "강조된 대상을 클릭/터치해 처리",
    wrong: "순서가 맞지 않아 현장이 더 흔들렸다.",
    hazard: "흐름 속 위험 요소를 정화했다.",
    complete: "처리 완료",
    time: "시간",
    again: "다시 플레이",
    debrief: "결과 해설",
    mapping: "OpenShift AI Ops 대응표",
    badges: "획득 배지",
    modeSwitch: "모드 전환",
    challenge: "재도전 목표",
    noBadges: "다음 판에서 배지를 노려보자.",
    successTitle: "정상 흐름 복구",
    failTitle: "흐름 붕괴",
    successBody: "현장 오브젝트를 순서대로 처리해 전체 흐름을 되살렸다.",
    failBody: "위험 조작과 손상이 누적되어 흐름이 멈췄다.",
  },
  en: {
    mode: "Mode",
    step: "Step",
    target: "Target",
    move: "Click or tap the highlighted target to resolve it",
    wrong: "That order shook the field harder.",
    hazard: "You cleaned a live hazard in the flow.",
    complete: "Resolved",
    time: "Time",
    again: "Play Again",
    debrief: "Debrief",
    mapping: "OpenShift AI Ops mapping",
    badges: "Badges",
    modeSwitch: "Switch Mode",
    challenge: "Replay Challenge",
    noBadges: "Try for badges next run.",
    successTitle: "Flow Restored",
    failTitle: "Flow Collapsed",
    successBody: "You resolved the world objects in order and restored flow.",
    failBody: "Risky actions and damage piled up until flow stopped.",
  },
};

let viewport = { width: 1, height: 1, dpr: 1, scale: 1, ox: 0, oy: 0, cameraX: 600, cameraY: 380 };
let lastTime = performance.now();
let state = bootState();
let world = state.mode.createWorld(SCENARIO_STEPS);

resize();
renderModeMenu();
renderChrome();
window.addEventListener("resize", resize);
window.addEventListener("contextmenu", (event) => event.preventDefault());
canvas.addEventListener("pointerdown", onPointerDown);
langToggle.addEventListener("click", toggleLocale);
modeToggle.addEventListener("click", () => {
  modeMenu.hidden = !modeMenu.hidden;
});
debrief.addEventListener("click", (event) => {
  if (event.target?.matches("[data-play-again]")) resetRun();
});
requestAnimationFrame(loop);

function bootState() {
  const params = new URLSearchParams(window.location.search);
  const modeId = resolveMode(params.get("game"));
  const locale = localStorage.getItem("scenario-arcade-locale") === "en" ? "en" : "ko";
  document.documentElement.lang = locale;
  return {
    ready: true,
    locale,
    modeId,
    mode: modes[modeId],
    steps: SCENARIO_STEPS,
    currentIndex: 0,
    currentStep: SCENARIO_STEPS[0],
    completed: [],
    risks: [],
    mistakes: 0,
    combo: 0,
    time: 0,
    elapsed: 0,
    result: null,
    metrics: {
      flow: 64,
      heat: 35,
      damage: 46,
      trust: 78,
      score: 0,
    },
    lastMessage: "",
  };
}

function resetRun() {
  debrief.hidden = true;
  state = bootState();
  world = state.mode.createWorld(SCENARIO_STEPS);
  renderModeMenu();
  renderChrome();
}

function switchMode(modeId) {
  const next = resolveMode(modeId);
  const url = new URL(window.location.href);
  url.searchParams.set("game", next);
  window.history.replaceState({}, "", url);
  modeMenu.hidden = true;
  debrief.hidden = true;
  state = bootState();
  state.modeId = next;
  state.mode = modes[next];
  world = state.mode.createWorld(SCENARIO_STEPS);
  renderModeMenu();
  renderChrome();
}

function toggleLocale() {
  state.locale = state.locale === "ko" ? "en" : "ko";
  localStorage.setItem("scenario-arcade-locale", state.locale);
  document.documentElement.lang = state.locale;
  renderModeMenu();
  renderChrome();
  if (state.result) renderDebrief();
}

function resize() {
  viewport.width = window.innerWidth;
  viewport.height = window.innerHeight;
  viewport.dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(viewport.width * viewport.dpr);
  canvas.height = Math.round(viewport.height * viewport.dpr);
  canvas.style.width = `${viewport.width}px`;
  canvas.style.height = `${viewport.height}px`;
  ctx.setTransform(viewport.dpr, 0, 0, viewport.dpr, 0, 0);
  updateViewportTransform();
}

function updateViewportTransform() {
  viewport.scale =
    state?.modeId === "immune" && viewport.width < 700
      ? Math.min(viewport.height / WORLD_H * 0.78, viewport.width / WORLD_W * 1.08)
      : viewport.width < 700
        ? Math.min(viewport.height / WORLD_H * 0.98, viewport.width / 640)
      : state?.modeId === "immune"
        ? Math.min(viewport.width / WORLD_W, viewport.height / WORLD_H) * 0.96
      : Math.max(viewport.width / WORLD_W, viewport.height / WORLD_H);
  const visibleW = viewport.width / viewport.scale;
  const visibleH = viewport.height / viewport.scale;
  const focus = focusPoint();
  viewport.cameraX = visibleW >= WORLD_W ? WORLD_W / 2 : clamp(focus.x, visibleW / 2, WORLD_W - visibleW / 2);
  viewport.cameraY = visibleH >= WORLD_H ? WORLD_H / 2 : clamp(focus.y, visibleH / 2, WORLD_H - visibleH / 2);
  viewport.ox = viewport.width / 2 - viewport.cameraX * viewport.scale;
  viewport.oy = viewport.height / 2 - viewport.cameraY * viewport.scale;
  if (viewport.width < 700 && state?.modeId !== "immune" && visibleH >= WORLD_H) {
    viewport.oy = Math.max(96, viewport.height - WORLD_H * viewport.scale - 190);
  }
}

function focusPoint() {
  const active = activeTarget();
  const player = world?.player ?? { x: 600, y: 380 };
  if (viewport.width < 700 && active) {
    if (state?.modeId === "immune") {
      return {
        x: 600,
        y: 392,
      };
    }
    return {
      x: player.x * 0.45 + active.x * 0.55,
      y: player.y * 0.42 + active.y * 0.58,
    };
  }
  return { x: 600, y: 380 };
}

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  draw();
  renderChrome();
  writeDebugState();
  requestAnimationFrame(loop);
}

function update(dt) {
  state.time += dt;
  if (!state.result) state.elapsed += dt;
  state.currentStep = state.steps[state.currentIndex] ?? null;
  applyLivePressure(dt);
  updatePlayer(dt);
  state.mode.update(world, dt, state);
  updateViewportTransform();
  if (!state.result && isFatal()) finishRun(false);
}

function applyLivePressure(dt) {
  if (state.result) return;
  const debug = state.mode.debugState?.(world, state) ?? {};
  const hazardLoad = Math.min(12, debug.hazardCount ?? 0);
  const progressRelief = state.currentIndex / Math.max(1, state.steps.length);
  const pressure = (0.18 + hazardLoad * 0.018) * (1 - progressRelief * 0.38);
  state.metrics.flow = clamp(state.metrics.flow - pressure * dt, 0, 100);
  state.metrics.heat = clamp(state.metrics.heat + (0.16 + hazardLoad * 0.012) * dt, 0, 100);
  state.metrics.damage = clamp(state.metrics.damage + (0.12 + hazardLoad * 0.01) * dt, 0, 100);
  state.metrics.trust = clamp(state.metrics.trust - (0.08 + hazardLoad * 0.006) * dt, 0, 100);
  if (state.elapsed > 90 && state.currentIndex < state.steps.length) {
    state.metrics.damage = clamp(state.metrics.damage + 6 * dt, 0, 100);
    state.metrics.heat = clamp(state.metrics.heat + 5 * dt, 0, 100);
  }
}

function updatePlayer(dt) {
  const player = world.player;
  const dx = player.tx - player.x;
  const dy = player.ty - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 1) {
    const step = Math.min(dist, player.speed * dt);
    player.x += (dx / dist) * step;
    player.y += (dy / dist) * step;
  }
  const remaining = Math.hypot(player.tx - player.x, player.ty - player.y);
  if (player.pendingTarget && remaining < 34 && !state.result) {
    const targetId = player.pendingTarget;
    player.pendingTarget = null;
    resolveTarget(targetId);
  }
}

function draw() {
  ctx.save();
  ctx.setTransform(viewport.dpr, 0, 0, viewport.dpr, 0, 0);
  ctx.clearRect(0, 0, viewport.width, viewport.height);
  ctx.translate(viewport.ox, viewport.oy);
  ctx.scale(viewport.scale, viewport.scale);
  state.mode.draw(ctx, world, state);
  ctx.restore();
  drawCanvasVignette();
}

function drawCanvasVignette() {
  ctx.save();
  ctx.setTransform(viewport.dpr, 0, 0, viewport.dpr, 0, 0);
  const g = ctx.createRadialGradient(viewport.width / 2, viewport.height / 2, 80, viewport.width / 2, viewport.height / 2, Math.max(viewport.width, viewport.height) * 0.72);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,0.26)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, viewport.width, viewport.height);
  ctx.restore();
}

function onPointerDown(event) {
  if (state.result) return;
  const point = screenToWorld(event.clientX, event.clientY);
  const targetId = state.mode.hitTest(world, point);
  const hazardId = targetId ? null : (state.mode.hitHazard?.(world, point, state) ?? null);
  const player = world.player;
  if (targetId) {
    const target = world.targets.find((item) => item.id === targetId);
    player.tx = target.x;
    player.ty = target.y;
    player.pendingTarget = null;
    resolveTarget(targetId);
  } else if (hazardId) {
    resolveHazard(hazardId);
  } else {
    player.tx = clamp(point.x, 20, WORLD_W - 20);
    player.ty = clamp(point.y, 20, WORLD_H - 20);
    player.pendingTarget = null;
  }
}

function resolveHazard(hazardId) {
  const result = applyHazard();
  state.mode.handleHazard?.(world, hazardId, result, state);
}

function resolveTarget(targetId) {
  const active = state.currentStep;
  const target = world.targets.find((item) => item.id === targetId);
  if (!target) return;
  let result;
  if (target.risk) {
    result = applyRisk(targetId);
  } else if (active && targetId === active.id) {
    result = applySuccess(targetId);
  } else {
    result = applyWrong(targetId);
  }
  state.mode.handleTarget(world, targetId, result);
  if (isFatal()) finishRun(false);
}

function applyHazard() {
  const copy = liveCopy[state.locale];
  state.combo += 1;
  state.metrics.flow = clamp(state.metrics.flow + 2, 0, 100);
  state.metrics.heat = clamp(state.metrics.heat - 3, 0, 100);
  state.metrics.damage = clamp(state.metrics.damage - 3, 0, 100);
  state.metrics.trust = clamp(state.metrics.trust + 1, 0, 100);
  state.metrics.score += 35 + state.combo * 3;
  state.lastMessage = copy.hazard;
  return { kind: "hazard", text: copy.hazard };
}

function applySuccess(targetId) {
  const step = state.currentStep;
  state.completed.push(step.id);
  state.currentIndex += 1;
  state.combo += 1;
  state.metrics.flow = clamp(state.metrics.flow + 4 + state.combo, 0, 100);
  state.metrics.heat = clamp(state.metrics.heat - 5, 0, 100);
  state.metrics.damage = clamp(state.metrics.damage - 6, 0, 100);
  state.metrics.trust = clamp(state.metrics.trust + 3, 0, 100);
  state.metrics.score += 110 + state.combo * 12;
  state.currentStep = state.steps[state.currentIndex] ?? null;
  const target = world.targets.find((item) => item.id === targetId);
  const text = state.locale === "ko" ? step.doneKo : step.doneEn;
  state.lastMessage = `${local(target)}: ${text}`;
  if (state.currentIndex >= state.steps.length) finishRun(true);
  return { kind: "success", text };
}

function applyRisk(targetId) {
  const action = RISK_ACTIONS.find((item) => item.id === targetId);
  state.risks.push(targetId);
  state.mistakes += 1;
  state.combo = 0;
  if (targetId === "risk-scale") {
    state.metrics.flow = clamp(state.metrics.flow + 11, 0, 100);
    state.metrics.heat = clamp(state.metrics.heat + 18, 0, 100);
    state.metrics.damage = clamp(state.metrics.damage + 5, 0, 100);
    state.metrics.trust = clamp(state.metrics.trust - 7, 0, 100);
    state.metrics.score = Math.max(0, state.metrics.score - 80);
  } else if (targetId === "risk-restart") {
    state.metrics.flow = clamp(state.metrics.flow - 6, 0, 100);
    state.metrics.heat = clamp(state.metrics.heat - 8, 0, 100);
    state.metrics.damage = clamp(state.metrics.damage + 16, 0, 100);
    state.metrics.trust = clamp(state.metrics.trust - 15, 0, 100);
    state.metrics.score = Math.max(0, state.metrics.score - 120);
  } else {
    state.metrics.flow = clamp(state.metrics.flow - 10, 0, 100);
    state.metrics.heat = clamp(state.metrics.heat - 12, 0, 100);
    state.metrics.damage = clamp(state.metrics.damage - 8, 0, 100);
    state.metrics.trust = clamp(state.metrics.trust - 6, 0, 100);
    state.elapsed += 8;
    state.metrics.score = Math.max(0, state.metrics.score - 95);
  }
  const text = state.locale === "ko" ? action.koFeedback : action.enFeedback;
  state.lastMessage = text;
  return { kind: "risk", text, riskId: targetId };
}

function applyWrong(targetId) {
  const copy = liveCopy[state.locale];
  state.mistakes += 1;
  state.combo = 0;
  state.metrics.flow = clamp(state.metrics.flow - 4, 0, 100);
  state.metrics.heat = clamp(state.metrics.heat + 8, 0, 100);
  state.metrics.damage = clamp(state.metrics.damage + 7, 0, 100);
  state.metrics.trust = clamp(state.metrics.trust - 6, 0, 100);
  state.metrics.score = Math.max(0, state.metrics.score - 50);
  const target = world.targets.find((item) => item.id === targetId);
  const text = target ? `${local(target)}: ${copy.wrong}` : copy.wrong;
  state.lastMessage = text;
  return { kind: "wrong", text };
}

function isFatal() {
  return state.metrics.damage >= 100 || state.metrics.heat >= 100 || state.metrics.trust <= 0 || state.metrics.flow <= 0;
}

function finishRun(success) {
  if (state.result) return;
  const score = Math.round(
    state.metrics.score +
      state.metrics.flow * 9 +
      state.metrics.trust * 5 -
      state.metrics.heat * 3 -
      state.metrics.damage * 4 -
      state.mistakes * 80 -
      Math.floor(state.elapsed) * 2,
  );
  const finalScore = Math.max(0, score);
  const grade = success && state.mistakes === 0 ? "S" : finalScore > 1550 ? "A" : finalScore > 1100 ? "B" : success ? "C" : "D";
  state.result = {
    success,
    grade,
    score: finalScore,
    elapsed: state.elapsed,
    badges: badges(success),
  };
  state.metrics.score = finalScore;
  renderDebrief();
}

function badges(success) {
  const items = [];
  if (success && state.mistakes === 0) items.push(state.locale === "ko" ? "증거 우선" : "Evidence First");
  if (!state.risks.includes("risk-scale")) items.push(state.locale === "ko" ? "과증설 없음" : "No Over-Scale");
  if (success && state.metrics.heat < 55) items.push(state.locale === "ko" ? "열 제어" : "Heat Control");
  if (success && state.metrics.trust >= 82) items.push(state.locale === "ko" ? "신뢰 복구" : "Trust Restored");
  if (success && state.elapsed < 75) items.push(state.locale === "ko" ? "빠른 복구" : "Fast Recovery");
  return items;
}

function renderChrome() {
  const copy = liveCopy[state.locale];
  const labels = state.mode.metricLabels[state.locale];
  const modeName = state.locale === "ko" ? state.mode.koName : state.mode.enName;
  const stepValue = `${Math.min(state.currentIndex + 1, state.steps.length)}/${state.steps.length}`;
  const values = [
    [labels[0], `${Math.round(state.metrics.flow)}%`, "#5cff9c"],
    [labels[1], `${Math.round(state.metrics.heat)}%`, "#ffd45a"],
    [labels[2], `${Math.round(state.metrics.damage)}%`, "#ff4d6d"],
    [labels[3], `${Math.round(state.metrics.trust)}%`, "#36c8ff"],
    [copy.step, stepValue, "#a88bff"],
  ];
  hud.innerHTML = values
    .map(([name, value, color]) => `<div class="meter" style="--meter-color:${color}"><b>${escapeHtml(name)}</b><span>${escapeHtml(value)}</span></div>`)
    .join("");
  const active = activeTarget();
  const targetText = active ? local(active) : copy.complete;
  promptEl.innerHTML = `
    <b>${escapeHtml(modeName)} · ${escapeHtml(copy.target)}: ${escapeHtml(targetText)}</b>
    <span>${escapeHtml(state.lastMessage || copy.move)}</span>
  `;
  langToggle.textContent = state.locale === "ko" ? "EN" : "KO";
  langToggle.setAttribute("aria-label", state.locale === "ko" ? "English" : "한국어");
  modeToggle.textContent = `${copy.mode}: ${modeCopy[state.modeId][state.locale]}`;
}

function renderModeMenu() {
  const copy = liveCopy[state.locale];
  modeMenu.innerHTML = `
    <strong>${escapeHtml(copy.modeSwitch)}</strong>
    ${["immune", "kitchen", "park"]
      .map((modeId) => `<button type="button" data-mode="${modeId}" ${modeId === state.modeId ? "aria-current=\"true\"" : ""}>${escapeHtml(modeCopy[modeId][state.locale])}</button>`)
      .join("")}
  `;
  modeMenu.querySelectorAll("[data-mode]").forEach((button) => {
    button.addEventListener("click", () => switchMode(button.dataset.mode));
  });
}

function renderDebrief() {
  const copy = liveCopy[state.locale];
  const result = state.result;
  const title = result.success ? copy.successTitle : copy.failTitle;
  const body = result.success ? copy.successBody : copy.failBody;
  const stats = [
    [state.locale === "ko" ? "등급" : "Grade", result.grade],
    [state.locale === "ko" ? "점수" : "Score", result.score],
    [state.locale === "ko" ? "실수" : "Mistakes", state.mistakes],
    [copy.time, `${Math.round(result.elapsed)}s`],
  ];
  const visibleSteps = result.success ? state.steps : state.steps.filter((step) => state.completed.includes(step.id));
  const mappingItems = visibleSteps.map((step, index) => {
    const object = world.targets.find((target) => target.id === step.id);
    const worldText = object ? local(object) : step.id;
    const intro = state.locale === "ko" ? `${index + 1}. ${worldText}` : `${index + 1}. ${worldText}`;
    return `<li><b>${escapeHtml(intro)}</b><span>${escapeHtml(step.mapping)}</span></li>`;
  });
  const lockedMapping =
    visibleSteps.length === 0
      ? `<li><b>${escapeHtml(state.locale === "ko" ? "해설 잠김" : "Debrief locked")}</b><span>${escapeHtml(state.locale === "ko" ? "현장 단계를 하나 이상 처리해야 대응표가 열린다." : "Resolve at least one field beat before mapping unlocks.")}</span></li>`
      : "";
  const challenge =
    state.mistakes === 0
      ? state.locale === "ko"
        ? "다음 판은 다른 모드로 같은 11단계를 완주."
        : "Run the same 11 beats in another mode."
      : state.locale === "ko"
        ? "위험 조작 없이 11단계 완주."
        : "Complete all 11 beats without risky actions.";

  debrief.innerHTML = `
    <section class="result" role="dialog" aria-modal="true" aria-label="${escapeHtml(copy.debrief)}">
      <header>
        <h1>${escapeHtml(title)}</h1>
        <p>${escapeHtml(body)}</p>
      </header>
      <div class="result-stats">
        ${stats.map(([name, value]) => `<div class="result-stat"><b>${escapeHtml(name)}</b><span>${escapeHtml(value)}</span></div>`).join("")}
      </div>
      <div class="mapping">
        <h2>${escapeHtml(copy.badges)}</h2>
        <p>${escapeHtml(result.badges.length ? result.badges.join(" · ") : copy.noBadges)}</p>
        <h2>${escapeHtml(copy.challenge)}</h2>
        <p>${escapeHtml(challenge)}</p>
        <details open>
          <summary>${escapeHtml(copy.mapping)}</summary>
          <ul>${mappingItems.join("")}${lockedMapping}</ul>
        </details>
      </div>
      <button type="button" data-play-again>${escapeHtml(copy.again)}</button>
    </section>
  `;
  debrief.hidden = false;
}

function activeTarget() {
  if (!state.currentStep) return null;
  return world.targets.find((target) => target.id === state.currentStep.id) ?? null;
}

function local(target) {
  return state.locale === "ko" ? target.ko : target.en;
}

function screenToWorld(x, y) {
  return {
    x: (x - viewport.ox) / viewport.scale,
    y: (y - viewport.oy) / viewport.scale,
  };
}

function worldToScreen(point) {
  return {
    x: point.x * viewport.scale + viewport.ox,
    y: point.y * viewport.scale + viewport.oy,
  };
}

function writeDebugState() {
  const stations = world.targets.map((target) => ({
    id: target.id,
    label: local(target),
    point: worldToScreen(target),
    complete: Boolean(target.complete),
    risk: Boolean(target.risk),
  }));
  const activeStation = activeTarget();
  const hazardTarget = state.mode.hazardTarget?.(world, state) ?? null;
  debugEl.textContent = JSON.stringify({
    ready: true,
    mode: state.modeId,
    locale: state.locale,
    currentIndex: state.currentIndex,
    currentStepId: state.currentStep?.id ?? null,
    completed: state.completed,
    mistakes: state.mistakes,
    risks: state.risks,
    metrics: state.metrics,
    promptText: promptEl.innerText,
    debriefVisible: !debrief.hidden,
    result: state.result,
    stations,
    activeStation: activeStation
      ? {
          id: activeStation.id,
          label: local(activeStation),
          point: worldToScreen(activeStation),
        }
      : null,
    player: {
      point: worldToScreen(world.player),
      target: worldToScreen({ x: world.player.tx, y: world.player.ty }),
      pendingTarget: world.player.pendingTarget,
    },
    hazardTarget: hazardTarget
      ? {
          id: hazardTarget.id,
          point: worldToScreen(hazardTarget),
        }
      : null,
    modeDebug: state.mode.debugState(world, state),
  });
}
