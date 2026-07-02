#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const required = [
  "README.md",
  "AGENTS.md",
  "index.html",
  "src/main.ts",
  "src/style.css",
  "vite.config.ts",
  "docs/v3-cafe-ops/PRODUCTION_GATE.md",
  "docs/v3-cafe-ops/OCP_MAPPING.md",
  "docs/v3-cafe-ops/ASSET_PROMPTS.md",
  "docs/v3-cafe-ops/ASSET_SOURCES.md",
  "docs/v3-cafe-ops/ASSET_MANIFEST.md",
  "docs/v3-cafe-ops/FREE_ASSET_LEDGER.md",
  "docs/v3-cafe-ops/FIRST_BUILD.md",
];

let failed = false;
for (const file of required) {
  if (!existsSync(join(root, file))) {
    console.error(`missing ${file}`);
    failed = true;
  }
}

const readme = readFileSync(join(root, "README.md"), "utf8");
if (!readme.includes("Cafe Ops v3")) {
  console.error("README must point to Cafe Ops v3");
  failed = true;
}

const freeAssets = [
  "assets/source/free-vetted/archives/kenney_food-kit.zip",
  "assets/source/free-vetted/archives/kenney_ui-pack.zip",
  "assets/source/free-vetted/archives/puny-characters.zip",
  "assets/source/free-vetted/archives/sprite-sheets-julia.zip",
  "assets/source/free-vetted/archives/square_characters_animated_8_directions_top_down_free_cc0.zip",
  "assets/source/free-vetted/archives/karsiori_bar_cafe_items.zip",
  "assets/source/free-vetted/archives/karsiori_food_pack.zip",
  "assets/source/free-vetted/archives/kaykit_restaurant_bits_main.zip",
  "assets/source/free-vetted/raw/coffeeshopstuff.png",
  "assets/source/free-vetted/raw/hero_player.png",
  "assets/source/free-vetted/raw/hero_player_full_animation.png",
  "assets/source/free-vetted/extracted/kenney_food-kit/License.txt",
  "assets/source/free-vetted/extracted/kenney_ui-pack/License.txt",
  "assets/source/free-vetted/extracted/karsiori_bar_cafe_items/FREE Pixel Art Bar and Cafe Items Pack/Espresso Machine 1.png",
  "assets/source/free-vetted/extracted/karsiori_food_pack/Pixel Art Food Pack/Cup of coffee.png",
  "assets/source/free-vetted/extracted/kaykit_restaurant_bits_main/KayKit-Restaurant-Bits-1.0-main/addons/kaykit_restaurant_bits/Assets/LICENSE.txt",
  "assets/review/free-vetted-contact-sheet.png",
  "public/assets/cafe/coffeeshopstuff.png",
  "public/assets/cafe/hero_player_full_animation.png",
  "public/assets/cafe/julia_32x32.png",
  "public/assets/cafe/button_round_blue.png",
  "public/assets/cafe/audio/tap-a.ogg",
  "public/assets/cafe/audio/click-a.ogg",
  "public/assets/cafe/audio/click-b.ogg",
  "public/assets/cafe/audio/switch-a.ogg",
  "public/assets/cafe/fonts/kenney-future.ttf",
  "public/assets/cafe/ui/star_lit.png",
  "public/assets/cafe/ui/star_dim.png",
  "public/assets/cafe/ui/button_result.png",
  "public/assets/cafe/ui/icon_repeat.png",
  "public/assets/cafe/operator_walk_down.png",
  "public/assets/cafe/operator_walk_left.png",
  "public/assets/cafe/operator_walk_right.png",
  "public/assets/cafe/operator_walk_up.png",
  "public/assets/cafe/customer_base.png",
  "public/assets/cafe/julia_32x32.png",
  "public/assets/cafe/julia_drink_32x32.png",
  "public/assets/cafe/props/espresso_machine.png",
  "public/assets/cafe/props/blender.png",
  "public/assets/cafe/props/coffee_pot_machine.png",
  "public/assets/cafe/props/cup.png",
  "public/assets/cafe/props/glass.png",
  "public/assets/cafe/props/shaker.png",
  "public/assets/cafe/props/coffee_pot.png",
  "public/assets/cafe/props/burger.png",
  "public/assets/cafe/props/stew.png",
  "public/assets/cafe/menu/latte.png",
  "public/assets/cafe/menu/espresso.png",
  "public/assets/cafe/menu/croissant.png",
  "public/assets/cafe/menu/donut.png",
  "public/assets/cafe/menu/coffee.png",
  "public/assets/cafe/menu/cookie.png",
  "public/assets/cafe/menu/waffle.png",
  "public/assets/cafe/menu/muffin.png",
  "public/assets/cafe/menu/pancake.png",
  "public/assets/cafe/menu/milkcookies.png",
  "public/assets/cafe/menu/sundae.png",
];

for (const file of freeAssets) {
  if (!existsSync(join(root, file))) {
    console.error(`missing free asset ${file}`);
    failed = true;
  }
}

const sources = readFileSync(join(root, "docs/v3-cafe-ops/ASSET_SOURCES.md"), "utf8");
if (!sources.includes("free-first")) {
  console.error("ASSET_SOURCES must remain free-first");
  failed = true;
}

const ledger = readFileSync(join(root, "docs/v3-cafe-ops/FREE_ASSET_LEDGER.md"), "utf8");
for (const marker of ["Karsiori Free Pixel Art Bar and Cafe Items Pack", "Karsiori Free Pixel Art Food Pack", "KayKit Restaurant Bits", "CC0"]) {
  if (!ledger.includes(marker)) {
    console.error(`missing free asset ledger marker ${marker}`);
    failed = true;
  }
}

const main = readFileSync(join(root, "src/main.ts"), "utf8");
const viteConfig = readFileSync(join(root, "vite.config.ts"), "utf8");
if (!viteConfig.includes("chunkSizeWarningLimit: 1400")) {
  console.error("vite config must keep Phaser engine bundle warning threshold explicit");
  failed = true;
}
if (/spawnOrder\(\);\r?\n\s*this\.startJam\(\);/.test(main)) {
  console.error("game must not start already jammed");
  failed = true;
}
if (/private load\s*=|this\.load\s*[+\-*/]?=/.test(main)) {
  console.error("Phaser loader must not be reused as a heat metric");
  failed = true;
}
if (main.includes("PORTRAIT ? 420 : 360")) {
  console.error("HUD bar update width must match draw width");
  failed = true;
}
const livePlay = main.split("class ResultScene")[0] ?? main;
for (const term of ["OCP", "OpenShift", "AIOps", "Namespace", "Pod", "ConfigMap"]) {
  if (livePlay.includes(term)) {
    console.error(`forbidden live-play term ${term}`);
    failed = true;
  }
}
for (const marker of ["Mood/Heat -> Metrics", "Wave/leak -> Event", "Turbo shift -> Risk"]) {
  if (!main.includes(marker)) {
    console.error(`missing result decoder marker ${marker}`);
    failed = true;
  }
}

for (const marker of ["private heat = 34", "patienceWidth", "selectFrame", "box.on(\"pointerdown\"", "z.on(\"pointerdown\"", "event.stopPropagation()", "private routeOrder", "b.age - a.age", "selected.target === id", "private reactCustomer", "private turnoverCustomer", "if (o.customer) this.turnoverCustomer(o.customer)", "getData(\"away\")", "setData(\"away\", true)", "Happy", "Upset", "Combo x", "PREP", "prepping", "prepFill", "busyStations", "is busy", "itemKey", "servedDish", "private startPrepFx", "pulse", "bubble", "glow", "pickupStack", "private addPickupStack", "scaleX: 1.55", "private burst", "private tipTrail", "0xffcf4a", "servicePips", "i < this.served", "heatOverlay", "private updateHeatOverlay", "0xff3322", "Back.easeOut", "setAlpha(0.16).setScale(0.38)", "LAST CALL", "lastCallText", "this.elapsed >= 24", "this.missed >= 4", "Phaser.Math.Clamp(resultLoad, 0, 100)", "Math.sin(this.elapsed * 30)", "Math.PI * 2", "routeGuide", "private showRouteGuide", "stationTarget", "private showStationTarget", "private clearRouteGuide", "fillCircle", "timeBar", "remaining < 0.25", "stationStatus", "private updateStationStatus", "meter.maxH", "repairing", "REPAIR", "Repairing machine", "duration: 720", "turboAura", "this.turboAura?.setVisible(true)", "bubbleAlertBg", "bubbleAlert", "setVisible(urgent)", "setDepth(active ? 36 : 28)", "0xff6a4b", "Math.sin(this.elapsed * 16)", "data.served > 0 || data.satisfaction >= 25 ? 1 : 0", "repairButton", "turboButton", "turboUsedCallout", "repairGlow", "repairCallout", "private updateRepairCue", "private updateTurboCue", "USED", "FIX!", "tileSprite", "setTileScale", "customerJulia", "customerDrink", "private drawPickupCounter", "PICKUP", "prop-espresso", "prop-blender", "prop-coffee-pot", "private drawServiceProps", "prop-burger", "customerBubble", "bubbleMeter", "private showCustomerTarget", "private clearCustomerTarget", "private makeOrderBubble", "private updateOrderBubble", "private deliverToCustomer", "private nextOrderCustomer", "!o.done && o.customer === customer", "if (!customer)", "this.nextOrder = 0.8", "!o.done && !o.serving", "const ring", "-7 Mood +5 Heat", "-8 Mood +10 Heat", "Turbo +18 Heat", "private drawResultStar", "uiStarLit", "uiStarDim", "uiResultButton", "uiRepeat", "private drawResultBar", "private drawResultMenuBadge", "Hyperspace Games", "CC-BY 3.0", "CC0 Kenney/Karsiori", "baseScale * 0.9", "pointerup", "pointerout", "replayButton.on(\"pointerdown\"", "window.history.replaceState", "ORDER_URGENT_SECONDS", "ORDER_PATIENCE_SECONDS", "0xffd0c5", "private drawOrderRailSlots", "private orderSlot", "sndTap", "sndGood", "sndBad", "sndSwitch", "private drawCafeFloorDetails", "serviceLane", "private drawTableCluster", "fillEllipse", "const labelY", "setDepth(17)", "private animateCustomer", "-idle-${start}", "s.play(animKey)", "Sine.easeInOut", "customerLine", "lineBetween(order.box.x", "order.customerLine?.setVisible(false)", "private startStationIdleFx", "this.startStationIdleFx(s)", "0xe7e1d6", "0x8ed7ee", "0xffb33f", "private drawActionIcon", "\"route\" | \"repair\" | \"turbo\"", "fillTriangle", "new Phaser.Geom.Point", "demandBadge", "demandText", "waiting.length", "urgent = waiting.some", "private showOpeningCue", "RUSH START", "TAP SERVE - 12 TICKETS", "cameras.main.flash", "private settleServedDish", "this.settleServedDish(dish, customer)", "customer.x + (PORTRAIT ? 26 : 20)", "const startX = customer.x", "duration: 460", "private showIncidentCue", "STEAM LEAK", "REPAIR ESPRESSO", "this.showIncidentCue", "routeButton", "routeGlow", "private updateRouteCue", "this.updateRouteCue()", "this.orders.some((o) => !o.done && !o.serving)", "turboTrailCooldown", "private dropTurboTrail", "this.dropTurboTrail()", "duration: 420", "private showScoreBadge", "this.showScoreBadge(gained, this.streak)", "combo > 1 ? `+${points}  x${combo}` : `+${points}`", "private rushWave = 0", "this.updateRushWaves()", "private updateRushWaves", "ORDER WAVE", "[16, 30][this.rushWave]", "serviceGoalText", "setText(`${this.served}/12`", "fresh ? 1.12", "tableDecorIcons", "[\"CF\", \"espresso\", \"coffee\"]", "Morning rush: tickets live, counter hot", "TODAY'S MENU", "Counter open", "\"SERVE\"", "\"FIX\"", "\"RUSH\"", "Counter clear", "private isPaused = false", "private pauseOverlay", "private drawPauseButton", "private setPaused", "BREAK TIME", "RESUME", "this.setPaused(true)", "this.setPaused(false)", "this.isPaused || this.runEnded", "this.time.paused = true", "this.time.paused = false", "this.tweens.pauseAll()", "this.tweens.resumeAll()", "private playerShadow", "getData(\"shadow\")", "OCP decoder", "open.filter((o) => o.target !== \"espresso\")", "__CAFE_OPS_RESULT__", "__CAFE_OPS_RESULT__ = undefined", "const resultLoad = Math.max(this.heat, this.riskUsed ? 18 : 0)", "mode: Phaser.Scale.FIT", "autoCenter: Phaser.Scale.CENTER_BOTH"]) {
  if (!main.includes(marker)) {
    console.error(`missing ticket interaction marker ${marker}`);
    failed = true;
  }
}

for (const forbidden of ["this.input.once(\"pointerdown\"", "Rush queue: route orders", "Route orders, fix jams", "Tap station", "MENU SERVICE LINES", "\"Route\", \"route\"", "\"Repair\", \"repair\"", "\"Turbo\", \"turbo\""]) {
  if (main.includes(forbidden)) {
    console.error(`forbidden broad result input ${forbidden}`);
    failed = true;
  }
}

if (failed) process.exit(1);
console.log("check: cafe ops v3 reset gate passed");





