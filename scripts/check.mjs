#!/usr/bin/env node
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd();

const requiredFiles = [
  "index.html",
  "src/game.js",
  "src/scenario.js",
  "src/engine/draw.js",
  "src/games/immune.js",
  "src/games/kitchen.js",
  "src/games/park.js",
  "src/style.css",
  "README.md",
  "package.json",
];

const stepIds = ["signal", "trace", "measure", "config", "secret", "build", "rollout", "memory", "model", "guard", "verify"];
const riskIds = ["risk-scale", "risk-restart", "risk-rollback"];
const modeIds = ["immune", "kitchen", "park"];

const requiredMappings = [
  "Events/Alerts",
  "Logs",
  "Metrics",
  "ConfigMap",
  "Secret/Certificate",
  "Source/Build/Image",
  "Deployment/Rollout",
  "Vector DB/RAG",
  "Model Serving",
  "Guardrails/Policy",
  "Route/Service verification",
];

const requiredObjects = {
  immune: ["폐 감염 경보", "림프 흔적", "심박 수치", "간 대사 규칙", "신장 여과 키", "골수 생성소", "혈류 교체문", "면역 기억절", "흉선 판정실", "기관지 차단막", "심장 정상 박동", "백혈구", "적혈구", "심장", "폐", "간", "위", "장", "신장", "림프", "골수"],
  kitchen: ["경고 벨", "주문 흔적", "열기 계측기", "레시피 보드", "소스키 금고", "포장 빌드대", "출하 감독대", "기억 창고", "추천 창구", "검수 게이트", "출하 레인", "러너"],
  park: ["코스터 경보등", "정비 기록대", "대기열 계측탑", "제어실 규칙판", "마스터 키 캐비닛", "정비 부품 공방", "테스트 트랙", "가이드 기억 보관소", "예측 안내소", "안전 게이트", "입장 동선", "방문객", "정비"],
};
const requiredStepObjects = {
  immune: ["폐 감염 경보", "림프 흔적", "심박 수치", "간 대사 규칙", "신장 여과 키", "골수 생성소", "혈류 교체문", "면역 기억절", "흉선 판정실", "기관지 차단막", "심장 정상 박동"],
  kitchen: ["경고 벨", "주문 흔적", "열기 계측기", "레시피 보드", "소스키 금고", "포장 빌드대", "출하 감독대", "기억 창고", "추천 창구", "검수 게이트", "출하 레인"],
  park: ["코스터 경보등", "정비 기록대", "대기열 계측탑", "제어실 규칙판", "마스터 키 캐비닛", "정비 부품 공방", "테스트 트랙", "가이드 기억 보관소", "예측 안내소", "안전 게이트", "입장 동선"],
};

const forbiddenMarkers = ["crosshair", "action-card", "scenario-panel", "mapping-panel", "dashboard", "drawgrid", "gridbackground", "diagonalgrid", "circuitbackground"];

function fail(message) {
  console.error(`check: ${message}`);
  process.exitCode = 1;
}

function read(file) {
  return readFileSync(join(root, file), "utf8");
}

for (const file of requiredFiles) {
  try {
    statSync(join(root, file));
  } catch {
    fail(`missing ${file}`);
  }
}

const html = read("index.html");
const game = read("src/game.js");
const style = read("src/style.css");
const scenario = read("src/scenario.js");
const modeSources = Object.fromEntries(modeIds.map((modeId) => [modeId, read(`src/games/${modeId}.js`)]));
const runtimeSource = [html, game, style, ...Object.values(modeSources)].join("\n");

if (!/<canvas[\s\S]*id=["']game["']/i.test(html)) fail("first surface must be a canvas");
if (!/id=["']langToggle["']/.test(html)) fail("language toggle missing");
if (!/id=["']modeToggle["']/.test(html)) fail("mode toggle missing");
if (!/cursor:\s*pointer/.test(style)) fail("canvas cursor must be pointer");
if (!/resolveMode\(value\)[\s\S]*"immune"/.test(scenario)) fail("default mode must resolve to immune");
if (!/debugState/.test(game)) fail("browser-verifiable debug state missing");
if (!/applyLivePressure/.test(game)) fail("live pressure loop missing");
if (!/state\.elapsed > 90/.test(game)) fail("run timer pressure missing");
if (!/targetId === "risk-scale"[\s\S]*targetId === "risk-restart"[\s\S]*else/.test(game)) fail("risk actions must have distinct effects");
if (!/state\.mode\.debugState/.test(game)) fail("live pressure must read mode hazard load");
if (/@media \(max-width: 680px\)[\s\S]*\.meter b[\s\S]*display:\s*block/.test(style) === false) fail("mobile HUD must keep metric labels visible");
if (!/linePulse/.test(modeSources.kitchen) || !/라인 안정|LINE STABLE/.test(modeSources.kitchen)) fail("kitchen hazard recovery must visibly stabilize the line");
if (!/flowPulse/.test(modeSources.park) || !/동선 안정|FLOW RESTORED/.test(modeSources.park)) fail("park hazard recovery must visibly restore the flow");

for (const marker of forbiddenMarkers) {
  if (runtimeSource.toLowerCase().includes(marker)) fail(`forbidden live UI marker found: ${marker}`);
}

for (const modeId of modeIds) {
  if (!game.includes(`?game=${modeId}`) && !game.includes(modeId)) fail(`mode ${modeId} is not wired`);
  const source = modeSources[modeId];
  for (const id of [...stepIds, ...riskIds]) {
    if (!source.includes(`id: "${id}"`)) fail(`${modeId} missing target ${id}`);
  }
  for (const object of requiredObjects[modeId]) {
    if (!source.includes(object)) fail(`${modeId} missing playable object text: ${object}`);
  }
  for (const fn of ["createWorld", "update", "draw", "hitTest", "handleTarget", "debugState"]) {
    if (!source.includes(fn)) fail(`${modeId} missing module contract function ${fn}`);
  }
}

for (const id of stepIds) {
  if (!scenario.includes(`id: "${id}"`)) fail(`scenario missing step ${id}`);
}

for (const mapping of requiredMappings) {
  if (!scenario.includes(mapping)) fail(`scenario missing mapping noun: ${mapping}`);
}

const scenarioStepCount = [...scenario.matchAll(/id: "[-a-z]+"/g)].filter((match) => stepIds.includes(match[0].slice(5, -1))).length;
if (scenarioStepCount !== 11) fail(`scenario must have 11 beats, found ${scenarioStepCount}`);

try {
  const scenarioModule = await import(pathToFileURL(join(root, "src/scenario.js")));
  const actualStepIds = scenarioModule.SCENARIO_STEPS.map((step) => step.id);
  if (JSON.stringify(actualStepIds) !== JSON.stringify(stepIds)) fail(`scenario step order mismatch: ${actualStepIds.join(" > ")}`);
  const actualRiskIds = scenarioModule.RISK_ACTIONS.map((risk) => risk.id);
  if (JSON.stringify(actualRiskIds) !== JSON.stringify(riskIds)) fail(`risk action order mismatch: ${actualRiskIds.join(" > ")}`);

  const modeModules = {
    immune: await import(pathToFileURL(join(root, "src/games/immune.js"))),
    kitchen: await import(pathToFileURL(join(root, "src/games/kitchen.js"))),
    park: await import(pathToFileURL(join(root, "src/games/park.js"))),
  };
  const modeExports = {
    immune: modeModules.immune.immuneMode,
    kitchen: modeModules.kitchen.kitchenMode,
    park: modeModules.park.parkMode,
  };
  for (const modeId of modeIds) {
    const world = modeExports[modeId].createWorld(scenarioModule.SCENARIO_STEPS);
    const targetIds = world.targets.map((target) => target.id);
    const uniqueIds = new Set(targetIds);
    if (uniqueIds.size !== targetIds.length) fail(`${modeId} target ids must be unique`);
    for (const [index, stepId] of stepIds.entries()) {
      const target = world.targets.find((item) => item.id === stepId);
      if (!target) fail(`${modeId} runtime world missing step target ${stepId}`);
      else if (target.ko !== requiredStepObjects[modeId][index]) fail(`${modeId} ${stepId} label mismatch: ${target.ko}`);
    }
    for (const riskId of riskIds) {
      const risk = world.targets.find((item) => item.id === riskId);
      if (!risk?.risk) fail(`${modeId} runtime world missing risk target ${riskId}`);
    }
    const debug = modeExports[modeId].debugState(world, { currentIndex: 0, steps: scenarioModule.SCENARIO_STEPS });
    if (!debug || typeof debug !== "object") fail(`${modeId} debugState must return an object`);
  }
} catch (error) {
  fail(`runtime contract import failed: ${error.message}`);
}

if (process.exitCode) process.exit(process.exitCode);
console.log("check: three-mode scenario arcade contract passed");
