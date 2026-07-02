#!/usr/bin/env node
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { delimiter, join, resolve } from "node:path";
import { spawn } from "node:child_process";
import Module, { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const root = process.cwd();
const baseUrl = process.env.VERIFY_URL ?? "http://127.0.0.1:5174/";
const screens = join(root, "tmp", "screens");
mkdirSync(screens, { recursive: true });

function loadPlaywright() {
  const candidates = [
    ...((process.env.NODE_PATH ?? "").split(delimiter).filter(Boolean)),
    join(homedir(), ".cache", "codex-runtimes", "codex-primary-runtime", "dependencies", "node", "node_modules"),
    join(homedir(), ".cache", "codex-runtimes", "codex-primary-runtime", "dependencies", "node", "node_modules", ".pnpm", "node_modules"),
    root,
  ];
  process.env.NODE_PATH = [...new Set(candidates)].join(delimiter);
  Module._initPaths();
  try {
    return require("playwright");
  } catch {
    // fall back to explicit package resolution below
  }
  for (const path of candidates) {
    try {
      return require(require.resolve("playwright", { paths: [path] }));
    } catch {
      // keep looking
    }
  }
  console.error("missing playwright; run inside Codex runtime or set NODE_PATH to a Playwright install");
  process.exit(1);
}

async function isUp() {
  try {
    const res = await fetch(baseUrl);
    return res.ok;
  } catch {
    return false;
  }
}

async function ensureServer() {
  if (await isUp()) return undefined;
  const npm = process.platform === "win32" ? "npm.cmd" : "npm";
  const child = spawn(npm, ["run", "dev", "--", "--port", "5174"], { cwd: root, stdio: "pipe" });
  for (let i = 0; i < 60; i++) {
    if (await isUp()) return child;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  child.kill();
  throw new Error(`dev server did not start at ${baseUrl}`);
}

async function capture(page, name, width, height, result = false, afterReady) {
  const errors = [];
  const failed = [];
  page.on("console", (msg) => { if (msg.type() === "error") errors.push(msg.text()); });
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("requestfailed", (req) => failed.push(req.url()));
  await page.setViewportSize({ width, height });
  await page.goto(result ? `${baseUrl}?result` : baseUrl, { waitUntil: "networkidle", timeout: 20000 });
  await page.waitForFunction(result ? () => window.__CAFE_OPS_RESULT__ : () => window.__CAFE_OPS_READY__ === true, null, { timeout: 10000 });
  await page.waitForTimeout(700);
  if (afterReady) {
    await afterReady(page);
    await page.waitForTimeout(450);
  }
  const file = join(screens, `verify-${name}.png`);
  await page.screenshot({ path: file, fullPage: true });
  if (errors.length || failed.length) throw new Error(`${name}: console=${errors.length} failed=${failed.length}`);
  return file;
}

async function runMode(browser, mode, viewport = { width: 1920, height: 1080 }, shotName) {
  const page = await browser.newPage({ viewport });
  const buttons = viewport.width < 600
    ? { serve: 215, fix: 269, rush: 323, y: 795 }
    : { serve: 1280, fix: 1450, rush: 1620, y: 992 };
  const errors = [];
  const failed = [];
  page.on("console", (msg) => { if (msg.type() === "error") errors.push(msg.text()); });
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("requestfailed", (req) => failed.push(req.url()));
  await page.goto(baseUrl, { waitUntil: "networkidle", timeout: 20000 });
  await page.waitForFunction(() => window.__CAFE_OPS_READY__ === true, null, { timeout: 10000 });
  if (mode === "rush") await page.mouse.click(buttons.rush, buttons.y);
  const started = Date.now();
  let nextFix = 0;
  while (Date.now() - started < 70000) {
    const result = await page.evaluate(() => window.__CAFE_OPS_RESULT__);
    if (result) {
      let shot;
      if (shotName || mode === "idle") {
        shot = join(screens, shotName ?? "verify-result-failure.png");
        await page.waitForTimeout(500);
        await page.screenshot({ path: shot, fullPage: true });
      }
      await page.close();
      return { mode, result, errors: errors.length, failed: failed.length, shot: shot ? resolve(shot) : undefined };
    }
    if (!mode.startsWith("idle")) {
      await page.mouse.click(buttons.serve, buttons.y);
      if (Date.now() > nextFix) {
        await page.mouse.click(buttons.fix, buttons.y);
        nextFix = Date.now() + 1200;
      }
    }
    await page.waitForTimeout(mode === "idle" ? 1000 : 300);
  }
  await page.close();
  throw new Error(`${mode}: run timed out`);
}

const { chromium } = loadPlaywright();
const server = await ensureServer();
try {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const shots = [
    await capture(page, "mobile", 390, 844),
    await capture(page, "route-mobile", 390, 844, false, async (page) => {
      await page.mouse.click(215, 795);
    }),
    await capture(page, "wide", 1280, 720),
    await capture(page, "fullhd", 1920, 1080),
    await capture(page, "route-fullhd", 1920, 1080, false, async (page) => {
      await page.mouse.click(1280, 992);
    }),
    await capture(page, "result-mobile", 390, 844, true),
    await capture(page, "result-fullhd", 1920, 1080, true),
  ];
  await page.close();
  const runs = [];
  for (const mode of ["success", "rush", "idle"]) runs.push(await runMode(browser, mode));
  runs.push(await runMode(browser, "success-mobile", { width: 390, height: 844 }, "verify-result-success-mobile.png"));
  runs.push(await runMode(browser, "idle-mobile", { width: 390, height: 844 }, "verify-result-failure-mobile.png"));
  await browser.close();

  const success = runs.find((r) => r.mode === "success")?.result;
  const rush = runs.find((r) => r.mode === "rush")?.result;
  const idle = runs.find((r) => r.mode === "idle")?.result;
  const successMobile = runs.find((r) => r.mode === "success-mobile")?.result;
  const idleMobile = runs.find((r) => r.mode === "idle-mobile")?.result;
  if (success?.outcome !== "success" || success.served !== 12 || success.missed > 1) throw new Error("success run failed");
  if (rush?.outcome !== "success" || rush.served !== 12 || rush.missed > 1 || !rush.riskUsed || rush.load < 18) throw new Error("rush run failed");
  if (idle?.outcome !== "failure" || idle.missed < 6) throw new Error("idle failure run failed");
  if (successMobile?.outcome !== "success" || successMobile.served !== 12 || successMobile.missed > 1) throw new Error("mobile success run failed");
  if (idleMobile?.outcome !== "failure" || idleMobile.missed < 6) throw new Error("mobile idle failure run failed");

  console.log(JSON.stringify({ ok: true, shots: shots.map((p) => resolve(p)), runs }, null, 2));
} finally {
  server?.kill();
}
