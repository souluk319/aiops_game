#!/usr/bin/env node
import { spawn } from "node:child_process";
import { mkdir, rm, writeFile } from "node:fs/promises";
import http from "node:http";
import net from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";

const rootDir = process.cwd();
const artifactDir = path.join(rootDir, "tmp", "verification");
const viteBin = path.join(rootDir, "node_modules", "vite", "bin", "vite.js");
const modes = ["immune", "kitchen", "park"];
const risks = ["risk-scale", "risk-restart", "risk-rollback"];
const stepIds = ["signal", "trace", "measure", "config", "secret", "build", "rollout", "memory", "model", "guard", "verify"];
const mappingTerms = ["Events/Alerts", "Logs", "Metrics", "ConfigMap", "Secret/Certificate", "Source/Build/Image", "Deployment/Rollout", "Vector DB/RAG", "Model Serving", "Guardrails/Policy", "Route/Service verification"];
const modeStepLabels = {
  immune: ["폐 감염 경보", "림프 흔적", "심박 수치", "간 대사 규칙", "신장 여과 키", "골수 생성소", "혈류 교체문", "면역 기억절", "흉선 판정실", "기관지 차단막", "심장 정상 박동"],
  kitchen: ["경고 벨", "주문 흔적", "열기 계측기", "레시피 보드", "소스키 금고", "포장 빌드대", "출하 감독대", "기억 창고", "추천 창구", "검수 게이트", "출하 레인"],
  park: ["코스터 경보등", "정비 기록대", "대기열 계측탑", "제어실 규칙판", "마스터 키 캐비닛", "정비 부품 공방", "테스트 트랙", "가이드 기억 보관소", "예측 안내소", "안전 게이트", "입장 동선"],
};

const expectations = {
  immune: {
    firstLabel: "폐 감염 경보",
    landmarks: ["heart", "lungs", "liver", "stomach", "intestine", "kidneys", "blood-vessel", "lymph-node", "bone-marrow", "white-blood-cell", "red-blood-cell-flow"],
  },
  kitchen: {
    firstLabel: "경고 벨",
    landmarks: ["order-line", "cook-cell", "recipe-board", "sauce-key", "package-bench", "serve-lane"],
  },
  park: {
    firstLabel: "코스터 경보등",
    landmarks: ["coaster", "visitor-flow", "ops-booth", "gate", "maintenance", "guide-kiosk"],
  },
};

const chromeCandidates = [
  "/Users/kugnus/Library/Caches/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-mac-arm64/chrome-headless-shell",
  "/Users/kugnus/Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell",
  "/Users/kugnus/Library/Caches/ms-playwright/chromium_headless_shell-1169/chrome-mac/headless_shell",
  process.env.CHROME_PATH,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
].filter(Boolean);

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class CdpClient {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    ws.addEventListener("message", (event) => {
      const message = JSON.parse(event.data);
      if (!message.id || !this.pending.has(message.id)) return;
      const { resolve, reject } = this.pending.get(message.id);
      this.pending.delete(message.id);
      if (message.error) reject(new Error(`${message.error.message}: ${message.error.data ?? ""}`));
      else resolve(message.result ?? {});
    });
  }

  send(method, params = {}, sessionId) {
    const id = this.nextId++;
    const payload = sessionId ? { id, method, params, sessionId } : { id, method, params };
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify(payload));
    });
  }

  close() {
    this.ws.close();
  }
}

async function main() {
  await mkdir(artifactDir, { recursive: true });
  const port = await freePort();
  let profileDir = path.join(tmpdir(), `ocp-arcade-chrome-profile-${Date.now()}`);
  const server = spawn(process.execPath, [viteBin, "--host", "127.0.0.1", "--port", String(port), "--strictPort"], {
    cwd: rootDir,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let chrome;
  let cdp;
  try {
    await waitForHttp(`http://127.0.0.1:${port}`, 20000);
    let wsUrl = await waitForCdp(Number(process.env.CDP_PORT ?? 9222), 1200).catch(() => null);
    if (!wsUrl) {
      const chromePaths = await findExecutables(chromeCandidates);
      const ports = [9778, 9779, 9780, 9781, 9782];
      for (const [browserIndex, chromePath] of chromePaths.entries()) {
        const headlessArgs = chromePath.includes("chrome-headless-shell") || chromePath.includes("headless_shell") ? [] : ["--headless=new"];
        const shmArgs = chromePath.includes("chrome-headless-shell") || chromePath.includes("headless_shell") ? [] : ["--disable-dev-shm-usage"];
        for (let attempt = 0; attempt < 2 && !wsUrl; attempt += 1) {
          await delay(700);
          const cdpPort = await preferredPort(ports.map((candidate) => candidate + attempt * 10 + browserIndex * 100));
          profileDir = path.join(tmpdir(), `ocp-arcade-chrome-profile-${Date.now()}-${browserIndex}-${attempt}`);
          let browserStderr = "";
          chrome = spawn(chromePath, [
            ...headlessArgs,
            "--disable-gpu",
            ...shmArgs,
            "--no-first-run",
            "--no-default-browser-check",
            `--user-data-dir=${profileDir}`,
            `--remote-debugging-port=${cdpPort}`,
            "about:blank",
          ], { stdio: ["ignore", "pipe", "pipe"] });
          chrome.stderr.on("data", (chunk) => {
            browserStderr += String(chunk);
          });
          wsUrl = await waitForCdp(cdpPort, 20000).catch(async () => {
            console.error(`browser attempt failed: ${chromePath} on ${cdpPort}${browserStderr.trim() ? `\n${browserStderr.trim()}` : ""}`);
            await stopProcess(chrome);
            chrome = null;
            await rm(profileDir, { recursive: true, force: true });
            return null;
          });
        }
        if (wsUrl) break;
      }
      if (!wsUrl) {
        throw new Error("Timed out waiting for Chrome DevTools");
      }
    }
    cdp = await connectCdp(wsUrl);
    const sessionId = await createPage(cdp);
    await rm(artifactDir, { recursive: true, force: true });
    await mkdir(artifactDir, { recursive: true });

    for (const mode of modes) await verifyFirstScreen(cdp, sessionId, port, mode);
    for (const mode of modes) await verifyHazardInteraction(cdp, sessionId, port, mode);
    for (const mode of modes) await verifyWrongTarget(cdp, sessionId, port, mode);
    for (const mode of modes) await verifyRiskRecovery(cdp, sessionId, port, mode);
    for (const mode of modes) await verifyMidRunRisk(cdp, sessionId, port, mode);
    for (const mode of modes) await verifyMidRunHazardAndWrong(cdp, sessionId, port, mode);
    for (const mode of modes) await verifyFailureDebriefLock(cdp, sessionId, port, mode);
    for (const mode of modes) await verifyPartialFailureDebrief(cdp, sessionId, port, mode);
    for (const mode of modes) await verifyGoldenRun(cdp, sessionId, port, mode);
    console.log("browser: immune, kitchen, and park verified across first screen, hazards, wrong taps, risk recovery, failures, and golden run");
  } finally {
    if (cdp) cdp.close();
    if (chrome) await stopProcess(chrome);
    await stopProcess(server);
    await rm(profileDir, { recursive: true, force: true });
  }
}

async function verifyFirstScreen(cdp, sessionId, port, mode) {
  await setViewport(cdp, sessionId, 390, 844, true);
  await navigate(cdp, sessionId, `http://127.0.0.1:${port}/?game=${mode}&verify=first`);
  const state = await waitForState(cdp, sessionId, (item) => item.ready && item.mode === mode && item.currentIndex === 0, `${mode} first state`);
  assert.equal(state.canvas.width, 390, `${mode} canvas fills mobile width`);
  assert.equal(state.canvas.height, 844, `${mode} canvas fills mobile height`);
  assert.equal(state.lang, "ko", `${mode} default locale is Korean`);
  assert.equal(state.cursor, "pointer", `${mode} cursor is pointer`);
  assert.ok(state.promptText.includes(expectations[mode].firstLabel), `${mode} first prompt points to the first object`);
  assert.ok(state.activeStation.label.includes(expectations[mode].firstLabel), `${mode} active station matches first beat`);
  assert.ok(state.hazardTarget, `${mode} exposes a live moving hazard to clean`);
  assert.ok(state.modeDebug.hazardCount > 0, `${mode} starts with cleanable hazards`);
  for (const landmark of expectations[mode].landmarks) {
    assert.ok(state.modeDebug.landmarks.includes(landmark), `${mode} missing landmark ${landmark}`);
  }
  assert.equal(state.visibleForbidden.length, 0, `${mode} live DOM hides technical terms`);
  await screenshot(cdp, sessionId, `first-${mode}-mobile.png`);
}

async function verifyHazardInteraction(cdp, sessionId, port, mode) {
  await setViewport(cdp, sessionId, 1280, 800, false);
  await navigate(cdp, sessionId, `http://127.0.0.1:${port}/?game=${mode}&verify=hazard`);
  let state = await waitForState(cdp, sessionId, (item) => item.ready && item.mode === mode && item.hazardTarget, `${mode} hazard target`);
  const beforeScore = state.metrics.score;
  const beforeIndex = state.currentIndex;
  await click(cdp, sessionId, state.hazardTarget.point.x, state.hazardTarget.point.y);
  state = await waitForState(cdp, sessionId, (item) => item.metrics.score > beforeScore, `${mode} hazard clean`, 10000);
  assertNoLiveForbidden(state, `${mode} hazard live state`);
  assert.equal(state.currentIndex, beforeIndex, `${mode} hazard clean must not advance scenario`);
  assert.deepEqual(state.completed, [], `${mode} hazard clean must not complete scenario steps`);
  assert.equal(state.debriefVisible, false, `${mode} hazard clean should stay in live game`);
  await screenshot(cdp, sessionId, `hazard-${mode}-desktop.png`);
}

async function verifyWrongTarget(cdp, sessionId, port, mode) {
  await setViewport(cdp, sessionId, 1280, 800, false);
  await navigate(cdp, sessionId, `http://127.0.0.1:${port}/?game=${mode}&verify=wrong-target`);
  let state = await waitForState(cdp, sessionId, (item) => item.ready && item.mode === mode, `${mode} wrong target start`);
  const wrong = state.stations.find((station) => station.id === "trace");
  assert.ok(wrong, `${mode} trace target exists for wrong-order test`);
  await click(cdp, sessionId, wrong.point.x, wrong.point.y);
  state = await waitForState(cdp, sessionId, (item) => item.mistakes === 1, `${mode} wrong target penalty`, 10000);
  assertNoLiveForbidden(state, `${mode} wrong-target live state`);
  assert.equal(state.currentIndex, 0, `${mode} wrong target should not advance currentIndex`);
  assert.deepEqual(state.completed, [], `${mode} wrong target should not complete any step`);
  await screenshot(cdp, sessionId, `wrong-${mode}-desktop.png`);
}

async function verifyRiskRecovery(cdp, sessionId, port, mode) {
  await setViewport(cdp, sessionId, 1280, 800, false);
  for (const riskId of risks) {
    await navigate(cdp, sessionId, `http://127.0.0.1:${port}/?game=${mode}&verify=risk-${riskId}`);
    let state = await waitForState(cdp, sessionId, (item) => item.ready && item.mode === mode, `${mode} ${riskId} risk start`);
    const risk = state.stations.find((station) => station.id === riskId);
    assert.ok(risk, `${mode} ${riskId} target exists`);
    await click(cdp, sessionId, risk.point.x, risk.point.y);
    state = await waitForState(cdp, sessionId, (item) => item.mistakes >= 1, `${mode} ${riskId} mistake`, 10000);
    assertNoLiveForbidden(state, `${mode} ${riskId} live risk state`);
    assert.equal(state.currentIndex, 0, `${mode} ${riskId} should not advance the scenario`);
    await screenshot(cdp, sessionId, `risk-${mode}-${riskId}-desktop.png`);
    await click(cdp, sessionId, state.activeStation.point.x, state.activeStation.point.y);
    state = await waitForState(cdp, sessionId, (item) => item.currentIndex === 1, `${mode} recover after ${riskId}`, 10000);
    assertNoLiveForbidden(state, `${mode} ${riskId} recovered live state`);
    assert.equal(state.completed.includes("signal"), true, `${mode} normal recovery still works after ${riskId}`);
  }
}

async function verifyMidRunRisk(cdp, sessionId, port, mode) {
  await setViewport(cdp, sessionId, 1280, 800, false);
  for (const riskId of risks) {
    await navigate(cdp, sessionId, `http://127.0.0.1:${port}/?game=${mode}&verify=mid-risk-${riskId}`);
    let state = await completeSteps(cdp, sessionId, 3, mode);
    assert.equal(state.currentIndex, 3, `${mode} setup should reach step 4 before ${riskId}`);
    assert.deepEqual(state.completed, stepIds.slice(0, 3), `${mode} setup completion order before ${riskId}`);
    const risk = state.stations.find((station) => station.id === riskId);
    await click(cdp, sessionId, risk.point.x, risk.point.y);
    state = await waitForState(cdp, sessionId, (item) => item.mistakes >= 1, `${mode} mid-run ${riskId} penalty`, 10000);
    assertNoLiveForbidden(state, `${mode} mid-run ${riskId} live state`);
    assert.equal(state.currentIndex, 3, `${mode} ${riskId} should not advance mid-run scenario`);
    assert.deepEqual(state.completed, stepIds.slice(0, 3), `${mode} ${riskId} should preserve completed prefix`);
    await click(cdp, sessionId, state.activeStation.point.x, state.activeStation.point.y);
    state = await waitForState(cdp, sessionId, (item) => item.currentIndex === 4, `${mode} recover after mid-run ${riskId}`, 10000);
    assertNoLiveForbidden(state, `${mode} mid-run ${riskId} recovered live state`);
    assert.deepEqual(state.completed, stepIds.slice(0, 4), `${mode} should resume correct order after ${riskId}`);
  }
}

async function verifyMidRunHazardAndWrong(cdp, sessionId, port, mode) {
  await setViewport(cdp, sessionId, 1280, 800, false);
  await navigate(cdp, sessionId, `http://127.0.0.1:${port}/?game=${mode}&verify=mid-hazard-wrong`);
  let state = await completeSteps(cdp, sessionId, 3, mode);
  assert.equal(state.currentIndex, 3, `${mode} setup should reach step 4 before hazard/wrong`);
  assert.deepEqual(state.completed, stepIds.slice(0, 3), `${mode} setup completion order before hazard/wrong`);
  const scoreBeforeHazard = state.metrics.score;
  await click(cdp, sessionId, state.hazardTarget.point.x, state.hazardTarget.point.y);
  state = await waitForState(cdp, sessionId, (item) => item.metrics.score > scoreBeforeHazard, `${mode} mid-run hazard clean`, 10000);
  assertNoLiveForbidden(state, `${mode} mid-run hazard live state`);
  assert.equal(state.currentIndex, 3, `${mode} hazard should not advance mid-run scenario`);
  assert.deepEqual(state.completed, stepIds.slice(0, 3), `${mode} hazard should preserve completed prefix`);
  const wrong = state.stations.find((station) => station.id === "secret");
  assert.ok(wrong, `${mode} has a later target for mid-run wrong-order test`);
  await click(cdp, sessionId, wrong.point.x, wrong.point.y);
  state = await waitForState(cdp, sessionId, (item) => item.mistakes >= 1, `${mode} mid-run wrong target penalty`, 10000);
  assertNoLiveForbidden(state, `${mode} mid-run wrong live state`);
  assert.equal(state.currentIndex, 3, `${mode} wrong target should not advance mid-run scenario`);
  assert.deepEqual(state.completed, stepIds.slice(0, 3), `${mode} wrong target should preserve completed prefix`);
  await click(cdp, sessionId, state.activeStation.point.x, state.activeStation.point.y);
  state = await waitForState(cdp, sessionId, (item) => item.currentIndex === 4, `${mode} recover after mid-run hazard/wrong`, 10000);
  assertNoLiveForbidden(state, `${mode} mid-run hazard/wrong recovered live state`);
  assert.deepEqual(state.completed, stepIds.slice(0, 4), `${mode} should resume correct order after hazard/wrong`);
}

async function verifyFailureDebriefLock(cdp, sessionId, port, mode) {
  await setViewport(cdp, sessionId, 1280, 800, false);
  await navigate(cdp, sessionId, `http://127.0.0.1:${port}/?game=${mode}&verify=failure-lock`);
  let state = await waitForState(cdp, sessionId, (item) => item.ready && item.mode === mode, `${mode} failure start`);
  for (let index = 0; index < 8 && !state.debriefVisible; index += 1) {
    const risk = state.stations.find((station) => station.id === "risk-scale");
    await click(cdp, sessionId, risk.point.x, risk.point.y);
    state = await waitForState(cdp, sessionId, (item) => item.mistakes > index || item.debriefVisible, `${mode} failure risk ${index + 1}`, 10000);
  }
  state = await waitForState(cdp, sessionId, (item) => item.debriefVisible && item.result?.success === false, `${mode} failed debrief`, 10000);
  assert.equal(state.completed.length, 0, `${mode} failure test should not complete any step`);
  for (const term of mappingTerms) {
    assert.equal(state.visibleText.includes(term), false, `${mode} failed run should not reveal mapping term ${term}`);
  }
}

async function verifyPartialFailureDebrief(cdp, sessionId, port, mode) {
  await setViewport(cdp, sessionId, 1280, 800, false);
  await navigate(cdp, sessionId, `http://127.0.0.1:${port}/?game=${mode}&verify=partial-failure`);
  let state = await completeSteps(cdp, sessionId, 2, mode);
  assert.deepEqual(state.completed, stepIds.slice(0, 2), `${mode} partial failure setup completed prefix`);
  for (let index = 0; index < 8 && !state.debriefVisible; index += 1) {
    const risk = state.stations.find((station) => station.id === "risk-scale");
    await click(cdp, sessionId, risk.point.x, risk.point.y);
    state = await waitForState(cdp, sessionId, (item) => item.mistakes > index || item.debriefVisible, `${mode} partial failure risk ${index + 1}`, 10000);
  }
  state = await waitForState(cdp, sessionId, (item) => item.debriefVisible && item.result?.success === false, `${mode} partial failed debrief`, 10000);
  assertMappingPairs(state, mode, 2, `${mode} partial failure completed mapping`);
  for (const term of mappingTerms.slice(0, 2)) {
    assert.equal(state.visibleText.includes(term), true, `${mode} partial failure should reveal completed mapping ${term}`);
  }
  for (const term of mappingTerms.slice(2)) {
    assert.equal(state.visibleText.includes(term), false, `${mode} partial failure should hide uncompleted mapping ${term}`);
  }
  await screenshot(cdp, sessionId, `partial-failure-${mode}-desktop.png`);
}

async function verifyGoldenRun(cdp, sessionId, port, mode) {
  await setViewport(cdp, sessionId, 1280, 800, false);
  await navigate(cdp, sessionId, `http://127.0.0.1:${port}/?game=${mode}&verify=golden`);
  let state = await waitForState(cdp, sessionId, (item) => item.ready && item.mode === mode && item.activeStation, `${mode} golden start`);
  const maxSteps = 14;
  for (let index = 0; index < maxSteps && state.activeStation; index += 1) {
    assertStepState(state, mode, index);
    const before = state.currentIndex;
    await click(cdp, sessionId, state.activeStation.point.x, state.activeStation.point.y);
    state = await waitForState(
      cdp,
      sessionId,
      (item) => item.currentIndex > before || item.debriefVisible,
      `${mode} step ${before + 1}`,
      11000,
    );
    if (state.debriefVisible) break;
  }
  state = await waitForState(cdp, sessionId, (item) => item.debriefVisible && item.result?.success === true, `${mode} successful debrief`, 10000);
  assert.equal(state.completed.length, 11, `${mode} golden path completes every scenario beat`);
  assert.deepEqual(state.completed, stepIds, `${mode} golden path completes scenario in exact order`);
  assert.equal(state.currentIndex, stepIds.length, `${mode} golden path ends at final index`);
  assert.equal(state.result.grade, "S", `${mode} golden path earns S grade`);
  assert.equal(state.mistakes, 0, `${mode} golden path has no mistakes`);
  assertMappingPairs(state, mode, stepIds.length, `${mode} golden mapping`);
  for (const term of mappingTerms) {
    assert.ok(state.visibleText.includes(term), `${mode} completed debrief includes ${term}`);
  }
  await screenshot(cdp, sessionId, `golden-${mode}-desktop.png`);
  await cdp.send("Runtime.evaluate", { expression: "document.querySelector('.mapping details')?.scrollIntoView({ block: 'start' });", awaitPromise: true }, sessionId);
  await delay(200);
  await screenshot(cdp, sessionId, `golden-${mode}-mapping-desktop.png`);
}

function assertMappingPairs(state, mode, count, message) {
  assert.equal(state.mappingItems.length, count, `${message} item count`);
  for (let index = 0; index < count; index += 1) {
    const item = state.mappingItems[index];
    assert.equal(item.label, `${index + 1}. ${modeStepLabels[mode][index]}`, `${message} item ${index + 1} world label`);
    assert.ok(item.mapping.startsWith(mappingTerms[index]), `${message} item ${index + 1} starts with OCP term ${mappingTerms[index]}`);
    for (const otherTerm of mappingTerms.filter((_, otherIndex) => otherIndex !== index)) {
      assert.equal(item.mapping.includes(otherTerm), false, `${message} item ${index + 1} should not include unrelated term ${otherTerm}`);
    }
  }
}

async function completeSteps(cdp, sessionId, count, mode) {
  let state = await waitForState(cdp, sessionId, (item) => item.ready && item.mode === mode && item.activeStation, `${mode} completeSteps start`);
  for (let index = 0; index < count; index += 1) {
    assertStepState(state, mode, index);
    const before = state.currentIndex;
    await click(cdp, sessionId, state.activeStation.point.x, state.activeStation.point.y);
    state = await waitForState(cdp, sessionId, (item) => item.currentIndex === before + 1, `${mode} complete setup step ${before + 1}`, 10000);
  }
  return state;
}

function assertStepState(state, mode, index) {
  assert.equal(state.currentStepId, stepIds[index], `${mode} step ${index + 1} id`);
  assert.equal(state.activeStation.id, stepIds[index], `${mode} active target ${index + 1} id`);
  assert.equal(state.activeStation.label, modeStepLabels[mode][index], `${mode} active target ${index + 1} label`);
  assert.ok(state.promptText.includes(modeStepLabels[mode][index]), `${mode} prompt includes step ${index + 1} world object`);
}

function assertNoLiveForbidden(state, message) {
  assert.equal(state.debriefVisible, false, `${message} should remain live`);
  assert.deepEqual(state.visibleForbidden, [], `${message} should hide technical mapping terms`);
}

async function state(cdp, sessionId) {
  const forbiddenTerms = JSON.stringify([
    "OpenShift",
    "OCP",
    "Kubernetes",
    "Pod",
    "Namespace",
    "dashboard",
    "card",
    "scenario-panel",
    "mapping-panel",
    ...mappingTerms,
  ]);
  const result = await cdp.send("Runtime.evaluate", {
    expression: `(() => {
      const debug = JSON.parse(document.querySelector("#debugState")?.textContent || "{}");
      const canvas = document.querySelector("canvas");
      const rect = canvas.getBoundingClientRect();
      const visibleText = document.body.innerText || "";
      const semanticText = [
        document.title,
        ...Array.from(document.querySelectorAll("[aria-label]"), (node) => node.getAttribute("aria-label") || "")
      ].join("\\n");
      const forbidden = ${forbiddenTerms};
      return {
        ...debug,
        lang: document.documentElement.lang,
        cursor: getComputedStyle(canvas).cursor,
        canvas: { width: Math.round(rect.width), height: Math.round(rect.height) },
        visibleText,
        mappingItems: Array.from(document.querySelectorAll(".mapping li"), (node) => ({
          label: node.querySelector("b")?.innerText || "",
          mapping: node.querySelector("span")?.innerText || "",
          text: node.innerText || "",
        })),
        visibleForbidden: (debug.debriefVisible ? [] : forbidden.filter((term) => (visibleText + "\\n" + semanticText).includes(term))),
      };
    })()`,
    returnByValue: true,
    awaitPromise: true,
  }, sessionId);
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text ?? "Runtime evaluation failed");
  return result.result.value;
}

async function waitForState(cdp, sessionId, predicate, label, timeoutMs = 10000) {
  const started = Date.now();
  let last;
  while (Date.now() - started < timeoutMs) {
    last = await state(cdp, sessionId).catch(() => null);
    if (last && predicate(last)) return last;
    await delay(120);
  }
  throw new Error(`Timed out waiting for ${label}. Last: ${JSON.stringify(last)}`);
}

async function navigate(cdp, sessionId, url) {
  await cdp.send("Page.navigate", { url }, sessionId);
  await cdp.send("Runtime.evaluate", { expression: "localStorage.clear()", awaitPromise: true }, sessionId).catch(() => {});
  await cdp.send("Page.reload", { ignoreCache: true }, sessionId);
  await waitForState(cdp, sessionId, (item) => item.ready === true, `load ${url}`);
}

async function click(cdp, sessionId, x, y) {
  await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, button: "none" }, sessionId);
  await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 }, sessionId);
  await delay(30);
  await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 }, sessionId);
}

async function screenshot(cdp, sessionId, fileName) {
  const result = await cdp.send("Page.captureScreenshot", { format: "png", fromSurface: true }, sessionId);
  await writeFile(path.join(artifactDir, fileName), Buffer.from(result.data, "base64"));
}

async function setViewport(cdp, sessionId, width, height, mobile) {
  await cdp.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile }, sessionId);
}

async function createPage(cdp) {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  await cdp.send("Page.enable", {}, sessionId);
  await cdp.send("Runtime.enable", {}, sessionId);
  return sessionId;
}

async function connectCdp(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });
  return new CdpClient(ws);
}

async function waitForCdp(port, timeoutMs) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const body = await requestJson(`http://127.0.0.1:${port}/json/version`, 900);
      if (body.webSocketDebuggerUrl) return body.webSocketDebuggerUrl;
    } catch {}
    await delay(150);
  }
  throw new Error("Timed out waiting for Chrome DevTools");
}

async function waitForHttp(url, timeoutMs) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const statusCode = await requestStatus(url, 900);
      if (statusCode >= 200 && statusCode < 400) return;
    } catch {}
    await delay(150);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function requestJson(url, timeoutMs) {
  return JSON.parse(await requestText(url, timeoutMs));
}

async function requestStatus(url, timeoutMs) {
  return new Promise((resolve, reject) => {
    const request = http.get(url, { timeout: timeoutMs }, (response) => {
      response.resume();
      response.on("end", () => resolve(response.statusCode ?? 0));
    });
    request.on("timeout", () => {
      request.destroy(new Error("request timeout"));
    });
    request.on("error", reject);
  });
}

async function requestText(url, timeoutMs) {
  return new Promise((resolve, reject) => {
    const request = http.get(url, { timeout: timeoutMs }, (response) => {
      let body = "";
      response.setEncoding("utf8");
      response.on("data", (chunk) => {
        body += chunk;
      });
      response.on("end", () => resolve(body));
    });
    request.on("timeout", () => {
      request.destroy(new Error("request timeout"));
    });
    request.on("error", reject);
  });
}

async function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      server.close(() => resolve(address.port));
    });
    server.on("error", reject);
  });
}

async function preferredPort(candidates) {
  for (const port of candidates) {
    const available = await canListen(port);
    if (available) return port;
  }
  return freePort();
}

async function canListen(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.listen(port, "127.0.0.1", () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findExecutable(paths) {
  const executables = await findExecutables(paths);
  if (executables[0]) return executables[0];
  throw new Error("Could not find Chrome. Set CHROME_PATH.");
}

async function findExecutables(paths) {
  const { access } = await import("node:fs/promises");
  const found = [];
  for (const candidate of paths) {
    try {
      await access(candidate);
      found.push(candidate);
    } catch {}
  }
  return found;
}

async function stopProcess(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  const exited = new Promise((resolve) => child.once("exit", resolve));
  child.kill("SIGTERM");
  const result = await Promise.race([exited.then(() => "done"), delay(1600).then(() => "timeout")]);
  if (result === "timeout" && child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
}

const assert = {
  equal(actual, expected, message) {
    if (actual !== expected) throw new Error(`${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  },
  ok(value, message) {
    if (!value) throw new Error(message);
  },
  deepEqual(actual, expected, message) {
    const actualJson = JSON.stringify(actual);
    const expectedJson = JSON.stringify(expected);
    if (actualJson !== expectedJson) throw new Error(`${message}: expected ${expectedJson}, got ${actualJson}`);
  },
};

main().catch((error) => {
  console.error(error.stack ?? error.message);
  process.exit(1);
});
