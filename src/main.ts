import Phaser from "phaser";
import "./style.css";

type StationId = "espresso" | "cold" | "bakery";

const UI_FONT = '"Kenney Future", Arial, sans-serif';
const PORTRAIT = window.innerHeight > window.innerWidth;
const W = PORTRAIT ? 900 : 1920;
const H = PORTRAIT ? 1950 : 1080;
const HUD_H = PORTRAIT ? 330 : 170;
const PLAY_BOTTOM = H - HUD_H;
const ORDER_PATIENCE_SECONDS = 20;
const ORDER_URGENT_SECONDS = 14;
const ORDER_WARN_SECONDS = 10;
const stations = PORTRAIT
  ? [
      { id: "espresso" as const, name: "Espresso", x: 230, y: 855, color: 0xd85a3c },
      { id: "cold" as const, name: "Cold Bar", x: 670, y: 855, color: 0x48b8d9 },
      { id: "bakery" as const, name: "Bakery", x: 450, y: 1160, color: 0xf0ad3d },
    ]
  : [
      { id: "espresso" as const, name: "Espresso", x: 430, y: 610, color: 0xd85a3c },
      { id: "cold" as const, name: "Cold Bar", x: 950, y: 560, color: 0x48b8d9 },
      { id: "bakery" as const, name: "Bakery", x: 1450, y: 620, color: 0xf0ad3d },
    ];
const menu = [
  ["LT", "espresso", "latte"],
  ["ES", "espresso", "espresso"],
  ["CP", "espresso", "cappuccino"],
  ["CF", "espresso", "coffee"],
  ["IC", "cold", "iced"],
  ["TE", "cold", "tea"],
  ["SM", "cold", "smoothie"],
  ["SU", "cold", "sundae"],
  ["CR", "bakery", "croissant"],
  ["CK", "bakery", "cake"],
  ["DN", "bakery", "donut"],
  ["SW", "bakery", "sandwich"],
  ["CO", "bakery", "cookie"],
  ["WA", "bakery", "waffle"],
  ["MF", "bakery", "muffin"],
  ["PC", "bakery", "pancake"],
  ["JU", "cold", "juice"],
  ["SP", "espresso", "special"],
  ["MC", "bakery", "milkcookies"],
] as const;
const iconNames = menu.map((m) => m[2]);
const tableDecorIcons = ["coffee", "cookie", "waffle", "muffin", "pancake", "milkcookies", "sundae"] as const;
const stationMenuIcons: Record<StationId, string[]> = {
  espresso: ["latte", "espresso", "cappuccino", "coffee", "special"],
  cold: ["iced", "tea", "smoothie", "juice", "sundae"],
  bakery: ["croissant", "cake", "donut", "cookie", "waffle"],
};

type Order = {
  box: Phaser.GameObjects.Container;
  target: StationId;
  itemKey: string;
  age: number;
  done: boolean;
  bg: Phaser.GameObjects.Rectangle;
  patience: Phaser.GameObjects.Rectangle;
  patienceWidth: number;
  selectFrame: Phaser.GameObjects.Rectangle;
  customer?: Phaser.GameObjects.Sprite;
  customerBubble?: Phaser.GameObjects.Container;
  bubbleMeter?: Phaser.GameObjects.Rectangle;
  bubbleMeterWidth?: number;
  bubbleAlertBg?: Phaser.GameObjects.Arc;
  bubbleAlert?: Phaser.GameObjects.Text;
  customerLine?: Phaser.GameObjects.Graphics;
  customerTarget?: Phaser.GameObjects.Ellipse;
  customerTargetTween?: Phaser.Tweens.Tween;
  serving?: boolean;
};

type Outcome = "success" | "failure" | "timeout";

type ResultData = {
  score: number;
  satisfaction: number;
  load: number;
  riskUsed: boolean;
  served: number;
  missed: number;
  bestCombo: number;
  elapsed: number;
  outcome: Outcome;
};

class CafeScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Sprite;
  private playerShadow!: Phaser.GameObjects.Ellipse;
  private playerMarker!: Phaser.GameObjects.Container;
  private playerTarget = new Phaser.Math.Vector2(PORTRAIT ? 450 : 960, PORTRAIT ? 1370 : 700);
  private pendingStation?: StationId;
  private orders: Order[] = [];
  private selectedOrder?: Order;
  private busyStations = new Set<StationId>();
  private customers: Phaser.GameObjects.Sprite[] = [];
  private pickupStack: Phaser.GameObjects.Image[] = [];
  private customerCursor = 0;
  private score = 0;
  private scoreBadgeAnchor = new Phaser.Math.Vector2(PORTRAIT ? 450 : 960, PORTRAIT ? 760 : 420);
  private satisfaction = 100;
  private heat = 34;
  private streak = 0;
  private bestCombo = 0;
  private served = 0;
  private missed = 0;
  private elapsed = 0;
  private nextOrder = 0;
  private rushWave = 0;
  private jam = false;
  private repairing = false;
  private jamAt = 8;
  private riskUsed = false;
  private turboTrailCooldown = 0;
  private runEnded = false;
  private isPaused = false;
  private pauseOverlay?: Phaser.GameObjects.Container;
  private statText!: Phaser.GameObjects.Text;
  private queueText!: Phaser.GameObjects.Text;
  private toast!: Phaser.GameObjects.Text;
  private servicePips: Phaser.GameObjects.Rectangle[] = [];
  private serviceGoalText!: Phaser.GameObjects.Text;
  private timeBar!: Phaser.GameObjects.Rectangle;
  private lastCallText!: Phaser.GameObjects.Text;
  private heatOverlay!: Phaser.GameObjects.Rectangle;
  private satBar!: Phaser.GameObjects.Rectangle;
  private loadBar!: Phaser.GameObjects.Rectangle;
  private routeGuide?: Phaser.GameObjects.Graphics;
  private routeTarget?: Phaser.GameObjects.Ellipse;
  private stationTarget?: Phaser.GameObjects.Ellipse;
  private stationTargetTween?: Phaser.Tweens.Tween;
  private turboAura?: Phaser.GameObjects.Ellipse;
  private routeButton?: Phaser.GameObjects.Image;
  private routeGlow?: Phaser.GameObjects.Ellipse;
  private repairButton?: Phaser.GameObjects.Image;
  private turboButton?: Phaser.GameObjects.Image;
  private repairGlow?: Phaser.GameObjects.Ellipse;
  private repairCallout?: Phaser.GameObjects.Text;
  private turboUsedCallout?: Phaser.GameObjects.Text;
  private smoke!: Phaser.GameObjects.Container;
  private stationStatus = new Map<StationId, {
    fill: Phaser.GameObjects.Rectangle;
    light: Phaser.GameObjects.Arc;
    glow: Phaser.GameObjects.Arc;
    maxH: number;
    demandBadge: Phaser.GameObjects.Arc;
    demandText: Phaser.GameObjects.Text;
  }>();

  constructor() {
    super("cafe");
  }

  preload() {
    this.load.image("cafe", "/assets/cafe/coffeeshopstuff.png");
    this.load.spritesheet("operatorDown", "/assets/cafe/operator_walk_down.png", {
      frameWidth: 64,
      frameHeight: 64,
    });
    this.load.spritesheet("operatorLeft", "/assets/cafe/operator_walk_left.png", {
      frameWidth: 64,
      frameHeight: 64,
    });
    this.load.spritesheet("operatorRight", "/assets/cafe/operator_walk_right.png", {
      frameWidth: 64,
      frameHeight: 64,
    });
    this.load.spritesheet("operatorUp", "/assets/cafe/operator_walk_up.png", {
      frameWidth: 64,
      frameHeight: 64,
    });
    this.load.spritesheet("customer", "/assets/cafe/customer_base.png", {
      frameWidth: 32,
      frameHeight: 32,
    });
    this.load.spritesheet("customerJulia", "/assets/cafe/julia_32x32.png", {
      frameWidth: 32,
      frameHeight: 32,
    });
    this.load.spritesheet("customerDrink", "/assets/cafe/julia_drink_32x32.png", {
      frameWidth: 32,
      frameHeight: 32,
    });
    this.load.image("btnBlue", "/assets/cafe/button_round_blue.png");
    this.load.image("btnGreen", "/assets/cafe/button_round_green.png");
    this.load.image("btnRed", "/assets/cafe/button_round_red.png");
    this.load.image("btnYellow", "/assets/cafe/button_round_yellow.png");
    this.load.image("ok", "/assets/cafe/icon_checkmark.png");
    this.load.image("bad", "/assets/cafe/icon_cross.png");
    this.load.image("uiStarLit", "/assets/cafe/ui/star_lit.png");
    this.load.image("uiStarDim", "/assets/cafe/ui/star_dim.png");
    this.load.image("uiResultButton", "/assets/cafe/ui/button_result.png");
    this.load.image("uiRepeat", "/assets/cafe/ui/icon_repeat.png");
    this.load.audio("sndTap", "/assets/cafe/audio/tap-a.ogg");
    this.load.audio("sndGood", "/assets/cafe/audio/click-a.ogg");
    this.load.audio("sndBad", "/assets/cafe/audio/click-b.ogg");
    this.load.audio("sndSwitch", "/assets/cafe/audio/switch-a.ogg");
    this.load.image("prop-espresso", "/assets/cafe/props/espresso_machine.png");
    this.load.image("prop-blender", "/assets/cafe/props/blender.png");
    this.load.image("prop-coffee-pot", "/assets/cafe/props/coffee_pot_machine.png");
    this.load.image("prop-cup", "/assets/cafe/props/cup.png");
    this.load.image("prop-glass", "/assets/cafe/props/glass.png");
    this.load.image("prop-shaker", "/assets/cafe/props/shaker.png");
    this.load.image("prop-pot", "/assets/cafe/props/coffee_pot.png");
    this.load.image("prop-burger", "/assets/cafe/props/burger.png");
    this.load.image("prop-stew", "/assets/cafe/props/stew.png");
    iconNames.forEach((name) => this.load.image(`menu-${name}`, `/assets/cafe/menu/${name}.png`));
  }

  create() {
    this.makeCafeFrames();
    (window as unknown as { __CAFE_OPS_RESULT__?: ResultData }).__CAFE_OPS_RESULT__ = undefined;
    if (new URLSearchParams(window.location.search).has("result")) {
      this.scene.start("result", { score: 1120, satisfaction: 82, load: 48, riskUsed: true, served: 12, missed: 2, bestCombo: 6, elapsed: 39, outcome: "success" } satisfies ResultData);
      return;
    }
    this.drawRoom();
    this.drawCustomers();
    this.drawStations();
    this.drawHud();

    this.addOperatorAnimation("op-down", "operatorDown");
    this.addOperatorAnimation("op-left", "operatorLeft");
    this.addOperatorAnimation("op-right", "operatorRight");
    this.addOperatorAnimation("op-up", "operatorUp");

    this.playerShadow = this.add.ellipse(PORTRAIT ? 450 : 960, PORTRAIT ? 1418 : 760, PORTRAIT ? 114 : 92, PORTRAIT ? 34 : 28, 0x120c0e, 0.28).setDepth(48);
    this.player = this.add.sprite(PORTRAIT ? 450 : 960, PORTRAIT ? 1370 : 720, "operatorDown", 0).setScale(PORTRAIT ? 2.65 : 2.25).setDepth(50);
    this.player.play("op-down");
    this.playerMarker = this.add.container(this.player.x, this.player.y).setDepth(51);
    this.playerMarker.add([
      this.add.ellipse(0, PORTRAIT ? 58 : 48, PORTRAIT ? 118 : 96, PORTRAIT ? 46 : 36, 0x48b8d9, 0.12)
        .setStrokeStyle(PORTRAIT ? 6 : 5, 0xfff1c0, 0.72),
      this.add.triangle(0, PORTRAIT ? -96 : -82, -18, 0, 18, 0, 0, 24, 0xffdf6e, 0.96)
        .setStrokeStyle(3, 0x321015, 0.9),
    ]);
    this.tweens.add({ targets: this.playerMarker, scale: 1.06, duration: 520, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    this.turboAura = this.add.ellipse(this.player.x, this.player.y, PORTRAIT ? 116 : 92, PORTRAIT ? 74 : 58, 0xffdf6e, 0.2)
      .setStrokeStyle(PORTRAIT ? 7 : 5, 0xffdf6e, 0.72)
      .setDepth(49)
      .setVisible(false);
    this.startAmbientServiceFlow();

    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => {
      if (this.isPaused) return;
      if (p.y > H - HUD_H) return;
      this.playerTarget.set(p.x, p.y);
      this.pendingStation = undefined;
      this.clearRouteGuide();
    });

    for (let i = 0; i < 4; i++) this.spawnOrder();
    this.showOpeningCue();
    this.time.addEvent({ delay: 1000, loop: true, callback: () => this.updateCounters() });
    (window as unknown as { __CAFE_OPS_READY__: boolean }).__CAFE_OPS_READY__ = true;
  }

  private showOpeningCue() {
    const y = PORTRAIT ? PLAY_BOTTOM - 224 : PLAY_BOTTOM - 210;
    const banner = this.add.rectangle(W / 2, y, PORTRAIT ? 560 : 560, PORTRAIT ? 94 : 74, 0x17151b, 0.78)
      .setStrokeStyle(4, 0xffdf6e, 0.78)
      .setDepth(120)
      .setScale(0.88);
    const title = this.add.text(W / 2, y - (PORTRAIT ? 16 : 13), "RUSH START", {
      fontFamily: UI_FONT,
      fontSize: PORTRAIT ? "39px" : "32px",
      color: "#fff6dd",
      fontStyle: "bold",
      stroke: "#321015",
      strokeThickness: 5,
    }).setOrigin(0.5).setDepth(121).setScale(0.88);
    const sub = this.add.text(W / 2, y + (PORTRAIT ? 26 : 22), "TAP SERVE - 12 TICKETS", {
      fontFamily: UI_FONT,
      fontSize: PORTRAIT ? "24px" : "19px",
      color: "#ffdf6e",
      fontStyle: "bold",
    }).setOrigin(0.5).setDepth(121).setScale(0.88);
    this.cameras.main.flash(140, 255, 223, 110, false);
    this.tweens.add({ targets: [banner, title, sub], scale: 1, duration: 220, ease: "Back.easeOut" });
    this.tweens.add({ targets: [banner, title, sub], alpha: 0, y: y - 32, delay: 1250, duration: 280, ease: "Sine.easeIn", onComplete: () => {
      banner.destroy();
      title.destroy();
      sub.destroy();
    } });
    this.burst(W / 2, y + (PORTRAIT ? 58 : 48), true);
  }

  update(_: number, delta: number) {
    if (this.isPaused) return;
    const dt = delta / 1000;
    this.elapsed += dt;
    this.nextOrder -= dt;
    if (this.nextOrder <= 0 && this.orders.length < 8) this.spawnOrder();
    if (!this.jam && this.elapsed > this.jamAt) this.startJam();
    this.updateRushWaves();

    const speed = this.riskUsed ? 390 : 300;
    const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, this.playerTarget.x, this.playerTarget.y);
    this.turboTrailCooldown -= dt;
    if (d > 8) {
      const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, this.playerTarget.x, this.playerTarget.y);
      this.player.x += Math.cos(angle) * speed * dt;
      this.player.y += Math.sin(angle) * speed * dt;
      this.playOperatorWalk(angle);
      if (this.riskUsed && this.turboTrailCooldown <= 0) this.dropTurboTrail();
    } else {
      if (this.pendingStation) this.tryStation(this.pendingStation);
    }
    this.playerShadow.setPosition(this.player.x, this.player.y + (PORTRAIT ? 48 : 40));
    this.playerMarker.setPosition(this.player.x, this.player.y);
    this.updateRouteGuide();
    this.updateRouteCue();
    this.updateRepairCue();
    this.updateTurboCue();
    this.updateStationStatus();
    this.updateHeatOverlay();

    this.orders.forEach((o, i) => {
      if (o.serving) return;
      o.age += dt;
      const patience = Math.max(0, 1 - o.age / ORDER_PATIENCE_SECONDS);
      o.patience.width = o.patienceWidth * patience;
      o.patience.setFillStyle(o.age > ORDER_URGENT_SECONDS ? 0xff6a4b : o.age > ORDER_WARN_SECONDS ? 0xffdf6e : 0x73e3a2, 1);
      const slot = this.orderSlot(i);
      o.box.x = slot.x + Math.sin(this.elapsed * 3 + i) * (o.age > ORDER_URGENT_SECONDS ? 12 : 5);
      o.box.y = slot.y + Math.sin(this.elapsed * 9 + i) * (o.age > ORDER_URGENT_SECONDS ? 10 : 2);
      const urgent = o.age > ORDER_URGENT_SECONDS;
      const active = urgent || o === this.selectedOrder;
      this.updateOrderBubble(o, urgent);
      o.box.setAlpha(active ? 1 : 0.18).setDepth(active ? 34 : 18);
      if (urgent) {
        o.box.angle = Math.sin(this.elapsed * 18 + i) * 4;
        o.box.setScale(0.94 + Math.sin(this.elapsed * 12 + i) * 0.035);
        o.bg.setFillStyle(Math.sin(this.elapsed * 10) > 0 ? 0xffd0c5 : 0x5a2424, 1);
      } else {
        o.box.angle = 0;
        o.box.setScale(active ? 0.94 : 0.52);
        o.bg.setFillStyle(active ? 0x2f2420 : 0x24191a, active ? 0.96 : 0.34);
      }
      if (o.age > ORDER_PATIENCE_SECONDS && !o.done) {
        o.done = true;
        if (this.selectedOrder === o) this.selectedOrder = undefined;
        this.clearCustomerTarget(o);
        this.sound.play("sndBad", { volume: 0.35 });
        this.missed += 1;
        this.streak = 0;
        this.satisfaction -= 12;
        this.heat += 7;
        this.flash(o.box.x, o.box.y, false);
        this.floatText("-12 Mood +7 Heat", o.box.x - 70, o.box.y - 42, "#ff8b76");
        this.reactCustomer(false, o.customer?.x ?? o.box.x, o.customer?.y ?? o.box.y, o.customer);
        if (o.customer) this.turnoverCustomer(o.customer);
        this.say("Order walked away");
      }
    });
    this.orders = this.orders.filter((o) => {
      if (!o.done) return true;
      this.clearCustomerTarget(o);
      o.customerLine?.destroy();
      o.customerBubble?.destroy();
      o.box.destroy();
      return false;
    });

    if (this.served >= 12) this.finishRun("success");
    else if (this.missed >= 6 || this.satisfaction <= 0) this.finishRun("failure");
    else if (this.elapsed > 45) this.finishRun("timeout");
  }

  private makeCafeFrames() {
    const t = this.textures.get("cafe");
    t.add("teaBar", 0, 16, 26, 105, 55);
    t.add("storeFront", 0, 190, 8, 164, 89);
    t.add("shelves", 0, 180, 96, 77, 30);
    t.add("tables", 0, 164, 129, 89, 43);
    t.add("brick", 0, 295, 135, 83, 49);
    t.add("floor", 0, 8, 145, 90, 44);
  }

  private drawRoom() {
    const g = this.add.graphics();
    g.fillStyle(0x22202a).fillRect(0, 0, W, H);
    g.fillStyle(0x3b2830).fillRect(0, 0, W, PORTRAIT ? 370 : 190);
    const floorTop = PORTRAIT ? 370 : 190;
    const floorH = PLAY_BOTTOM - floorTop;
    g.fillStyle(0x604338).fillRect(0, floorTop, W, floorH);
    this.add.tileSprite(W / 2, floorTop + floorH / 2, W, floorH, "cafe", "floor").setDepth(1).setAlpha(0.16).setTileScale(PORTRAIT ? 2.2 : 1.65);
    this.drawCafeFloorDetails(floorTop, floorH);
    this.heatOverlay = this.add.rectangle(W / 2, PLAY_BOTTOM / 2, W, PLAY_BOTTOM, 0xff3322, 0).setDepth(68);
    if (PORTRAIT) {
      g.fillStyle(0x2c1d20).fillRoundedRect(32, 74, 836, 92, 18);
      g.fillStyle(0x50272b).fillRoundedRect(40, 500, 820, 48, 14);
      this.add.image(150, 505, "cafe", "teaBar").setScale(2.2).setDepth(2);
      this.add.image(700, 500, "cafe", "storeFront").setScale(1.35).setDepth(2);
      this.add.image(184, 705, "cafe", "tables").setScale(3.2).setDepth(3);
      this.add.image(710, 705, "cafe", "tables").setScale(3.2).setDepth(3);
      this.add.image(450, 455, "cafe", "shelves").setScale(2.8).setDepth(3);
      this.add.image(450, PLAY_BOTTOM - 74, "cafe", "brick").setScale(4).setDepth(3);
    } else {
      g.fillStyle(0x2c1d20).fillRoundedRect(60, 70, 1780, 86, 18);
      g.fillStyle(0x50272b).fillRoundedRect(110, 275, 1700, 40, 12);
      this.add.image(250, 245, "cafe", "teaBar").setScale(1.9).setDepth(2);
      this.add.image(1650, 245, "cafe", "storeFront").setScale(1.65).setDepth(2);
      this.add.image(280, 470, "cafe", "tables").setScale(3.2).setDepth(3);
      this.add.image(1625, 460, "cafe", "tables").setScale(3.2).setDepth(3);
      this.add.image(960, 238, "cafe", "shelves").setScale(2.6).setDepth(3);
      this.add.image(960, 875, "cafe", "brick").setScale(3.8).setDepth(3);
    }

    this.drawPickupCounter();
    this.drawServiceProps();
    this.add.text(PORTRAIT ? 46 : 100, PORTRAIT ? 28 : 38, "Cafe Ops", { fontFamily: UI_FONT, fontSize: PORTRAIT ? "58px" : "54px", color: "#f8ead1", fontStyle: "bold" });
    this.add.text(PORTRAIT ? 48 : 100, PORTRAIT ? 105 : 105, PORTRAIT ? "Morning rush: tickets live, counter hot" : "Morning rush: counter hot", {
      fontFamily: UI_FONT,
      fontSize: PORTRAIT ? "24px" : "28px",
      color: "#e7cfae",
    });
    const timeX = PORTRAIT ? 48 : 100;
    const timeY = PORTRAIT ? 174 : 160;
    const timeW = PORTRAIT ? 804 : 330;
    this.add.rectangle(timeX, timeY, timeW, PORTRAIT ? 18 : 16, 0x1b1418, 0.9).setOrigin(0, 0.5).setDepth(5);
    this.timeBar = this.add.rectangle(timeX, timeY, timeW, PORTRAIT ? 18 : 16, 0x73e3a2, 1).setOrigin(0, 0.5).setDepth(6);
    this.lastCallText = this.add.text(PORTRAIT ? 600 : 1460, PORTRAIT ? 34 : 96, "LAST CALL", {
      fontFamily: UI_FONT,
      fontSize: PORTRAIT ? "34px" : "42px",
      color: "#ffdf6e",
      fontStyle: "bold",
      stroke: "#321015",
      strokeThickness: 8,
    }).setDepth(80).setVisible(false);
    this.drawPauseButton();
    this.drawMenuBoard();
    this.drawOrderRailSlots();
  }

  private drawCafeFloorDetails(floorTop: number, floorH: number) {
    const g = this.add.graphics().setDepth(2);
    const serviceLane = PORTRAIT
      ? { x: 66, y: PLAY_BOTTOM - 146, w: 768, h: 76, r: 18 }
      : { x: 160, y: PLAY_BOTTOM - 104, w: 1600, h: 68, r: 20 };
    g.fillStyle(0x271b1e, 0.28).fillRoundedRect(serviceLane.x + 14, serviceLane.y + 14, serviceLane.w, serviceLane.h, serviceLane.r);
    g.fillStyle(0x733b34, 0.5).fillRoundedRect(serviceLane.x, serviceLane.y, serviceLane.w, serviceLane.h, serviceLane.r);
    g.lineStyle(4, 0xb7683f, 0.7).strokeRoundedRect(serviceLane.x + 12, serviceLane.y + 10, serviceLane.w - 24, serviceLane.h - 20, serviceLane.r - 6);

    const tileStep = PORTRAIT ? 86 : 92;
    const tileTop = floorTop + (PORTRAIT ? 86 : 70);
    const tileBottom = PLAY_BOTTOM - (PORTRAIT ? 210 : 150);
    g.lineStyle(2, 0x7c5647, 0.18);
    for (let y = tileTop; y < tileBottom; y += tileStep) g.strokeLineShape(new Phaser.Geom.Line(0, y, W, y - 28));
    for (let x = -W; x < W * 1.6; x += tileStep) g.strokeLineShape(new Phaser.Geom.Line(x, tileTop, x + floorH, tileBottom));

    const hub = { x: PORTRAIT ? 450 : 960, y: PORTRAIT ? PLAY_BOTTOM - 230 : PLAY_BOTTOM - 142 };
    this.drawAmbientSpotlights(hub);
    stations.forEach((s, i) => {
      const lane = new Phaser.Geom.Line(hub.x, hub.y, s.x, s.y + (PORTRAIT ? 112 : 78));
      g.lineStyle(PORTRAIT ? 18 : 14, s.color, 0.06).strokeLineShape(lane);
      g.lineStyle(PORTRAIT ? 4 : 3, 0xffe2a3, 0.1).strokeLineShape(lane);
      const t = (i + 1) / 4;
      g.fillStyle(s.color, 0.18).fillCircle(
        Phaser.Math.Linear(hub.x, s.x, t),
        Phaser.Math.Linear(hub.y, s.y + (PORTRAIT ? 112 : 78), t),
        PORTRAIT ? 9 : 7,
      );
    });

    const tables = PORTRAIT
      ? [
          [155, 650, 1.15, 0xd85a3c], [746, 646, 1.15, 0x48b8d9], [150, 975, 1.05, 0xf0ad3d],
          [744, 980, 1.05, 0x73e3a2], [450, 690, 0.95, 0xe6bf76],
        ]
      : [
          [292, 405, 1, 0xd85a3c], [1605, 398, 1, 0x48b8d9], [520, 780, 0.96, 0xf0ad3d],
          [1400, 780, 0.96, 0x73e3a2], [960, 380, 0.92, 0xe6bf76],
        ];
    tables.forEach(([x, y, scale, color]) => this.drawTableCluster(g, x as number, y as number, scale as number, color as number));
  }

  private drawAmbientSpotlights(hub: { x: number; y: number }) {
    const g = this.add.graphics().setDepth(2);
    g.fillStyle(0xffd27a, 0.08).fillEllipse(hub.x, hub.y - (PORTRAIT ? 26 : 18), PORTRAIT ? 520 : 720, PORTRAIT ? 190 : 120);
    stations.forEach((s) => {
      g.fillStyle(s.color, 0.08).fillEllipse(s.x, s.y + (PORTRAIT ? 70 : 48), PORTRAIT ? 380 : 430, PORTRAIT ? 170 : 120);
      g.fillStyle(0xfff0c0, 0.06).fillEllipse(s.x, s.y - (PORTRAIT ? 10 : 18), PORTRAIT ? 270 : 300, PORTRAIT ? 120 : 90);
    });
  }

  private drawTableCluster(g: Phaser.GameObjects.Graphics, x: number, y: number, scale: number, color: number) {
    const rx = (PORTRAIT ? 62 : 54) * scale;
    const ry = (PORTRAIT ? 30 : 25) * scale;
    g.fillStyle(0x1d1416, 0.32).fillEllipse(x, y + ry + 18 * scale, rx * 2.25, ry * 0.95);
    g.fillStyle(0x2b1d20, 0.75).fillEllipse(x - rx * 0.92, y + ry * 0.18, rx * 0.52, ry * 0.92);
    g.fillStyle(0x2b1d20, 0.75).fillEllipse(x + rx * 0.92, y + ry * 0.18, rx * 0.52, ry * 0.92);
    g.fillStyle(0x8a5238, 0.95).fillEllipse(x, y, rx * 1.55, ry * 1.18);
    g.lineStyle(Math.max(2, 4 * scale), 0xe6bf76, 0.74).strokeEllipse(x, y, rx * 1.55, ry * 1.18);
    g.fillStyle(color, 0.42).fillRoundedRect(x - rx * 0.42, y - ry * 0.28, rx * 0.84, ry * 0.56, 8 * scale);
    const ix = Math.abs(Math.round(x + y)) % tableDecorIcons.length;
    const foodScale = (PORTRAIT ? 0.64 : 0.5) * scale;
    this.add.image(x - rx * 0.18, y - ry * 0.02, `menu-${tableDecorIcons[ix]}`).setScale(foodScale).setDepth(4);
    this.add.image(x + rx * 0.22, y - ry * 0.04, `menu-${tableDecorIcons[(ix + 3) % tableDecorIcons.length]}`).setScale(foodScale * 0.82).setDepth(4);
  }

  private drawPickupCounter() {
    this.servicePips = [];
    const g = this.add.graphics().setDepth(5);
    const c = PORTRAIT
      ? { x: 74, y: PLAY_BOTTOM - 150, w: 752, h: 112, slotGap: 108, labelX: 332 }
      : { x: 180, y: PLAY_BOTTOM - 96, w: 1560, h: 86, slotGap: 124, labelX: 812 };
    g.fillStyle(0x211417, 0.38).fillRoundedRect(c.x + 18, c.y + 14, c.w, c.h, 18);
    g.fillStyle(0x7b3b2f, 1).fillRoundedRect(c.x, c.y, c.w, c.h, 18);
    g.fillStyle(0xb7683f, 1).fillRoundedRect(c.x + 18, c.y + 12, c.w - 36, 28, 10);
    g.fillStyle(0x3f201c, 0.64).fillRoundedRect(c.x + 22, c.y + 48, c.w - 44, c.h - 62, 12);
    this.add.text(c.labelX, c.y + (PORTRAIT ? 48 : 34), "PICKUP", { fontFamily: "Arial", fontSize: PORTRAIT ? "36px" : "32px", color: "#ffe2a3", fontStyle: "bold" }).setDepth(7);
    this.add.rectangle(c.x + c.w - (PORTRAIT ? 96 : 90), c.y + (PORTRAIT ? 48 : 34), PORTRAIT ? 98 : 88, PORTRAIT ? 44 : 38, 0x321015, 0.78)
      .setStrokeStyle(2, 0xe6bf76, 0.55)
      .setDepth(8);
    this.serviceGoalText = this.add.text(c.x + c.w - (PORTRAIT ? 128 : 122), c.y + (PORTRAIT ? 46 : 32), "0/12", {
      fontFamily: "Arial",
      fontSize: PORTRAIT ? "32px" : "28px",
      color: "#ffe2a3",
      fontStyle: "bold",
      stroke: "#321015",
      strokeThickness: 5,
    }).setDepth(9);
    for (let i = 0; i < 4; i++) {
      const x = c.x + c.w / 2 - c.slotGap * 1.5 + i * c.slotGap;
      g.fillStyle(0xf7efe0, 0.92).fillEllipse(x, c.y + (PORTRAIT ? 44 : 34), PORTRAIT ? 72 : 62, PORTRAIT ? 30 : 24);
      g.lineStyle(3, 0xe6bf76, 0.95).strokeEllipse(x, c.y + (PORTRAIT ? 44 : 34), PORTRAIT ? 72 : 62, PORTRAIT ? 30 : 24);
    }
    const pipGap = PORTRAIT ? 52 : 42;
    const pipW = PORTRAIT ? 34 : 28;
    const pipY = c.y + c.h - (PORTRAIT ? 20 : 14);
    for (let i = 0; i < 12; i++) {
      const x = c.x + c.w / 2 - pipGap * 5.5 + i * pipGap;
      const pip = this.add.rectangle(x, pipY, pipW, PORTRAIT ? 13 : 10, 0x3f201c, 0.95)
        .setStrokeStyle(2, 0xe6bf76, 0.55)
        .setDepth(8);
      this.servicePips.push(pip);
    }
  }

  private drawServiceProps() {
    const props = PORTRAIT
      ? [
          ["prop-cup", 96, 508, 3.6], ["prop-glass", 178, 504, 3.4], ["prop-pot", 420, 456, 3.2], ["prop-shaker", 504, 456, 3.3],
          ["prop-burger", 718, 508, 1.55], ["prop-stew", 770, 508, 1.5], ["prop-cup", 248, 705, 3.4], ["prop-glass", 794, 705, 3.3],
        ]
      : [
          ["prop-cup", 180, 252, 3.1], ["prop-glass", 248, 248, 3.0], ["prop-pot", 888, 240, 2.9], ["prop-shaker", 1030, 240, 3.0],
          ["prop-burger", 1548, 250, 1.35], ["prop-stew", 1718, 252, 1.3], ["prop-cup", 340, 470, 3.0], ["prop-glass", 1685, 460, 3.0],
        ];
    props.forEach(([key, x, y, scale]) => this.add.image(x as number, y as number, key as string).setScale(scale as number).setDepth(6));
  }

  private drawOrderRailSlots() {
    const g = this.add.graphics().setDepth(4);
    const w = PORTRAIT ? 128 : 104;
    const h = PORTRAIT ? 106 : 90;
    for (let i = 0; i < 8; i++) {
      const slot = this.orderSlot(i);
      g.fillStyle(0x1b1418, 0.04).fillRoundedRect(slot.x - w / 2, slot.y - h / 2, w, h, 12);
      g.lineStyle(2, 0x8b3f33, 0.07).strokeRoundedRect(slot.x - w / 2, slot.y - h / 2, w, h, 12);
    }
  }

  private drawMenuBoard() {
    const g = this.add.graphics().setDepth(7);
    const board = PORTRAIT
      ? { x: 52, y: 183, w: 796, h: 176, cols: 7, gapX: 104, gapY: 37, itemW: 82, font: "15px" }
      : { x: 620, y: 30, w: 1010, h: 138, cols: 10, gapX: 94, gapY: 40, itemW: 66, font: "16px" };
    g.fillStyle(0x120c0e, 0.28).fillRoundedRect(board.x + 8, board.y + 10, board.w, board.h, 16);
    g.fillStyle(0x4a2c22, 0.94).fillRoundedRect(board.x, board.y, board.w, board.h, 16);
    g.fillStyle(0x17151b, 0.68).fillRoundedRect(board.x + 14, board.y + 14, board.w - 28, board.h - 28, 12);
    g.lineStyle(5, 0xd8894a, 0.92).strokeRoundedRect(board.x, board.y, board.w, board.h, 16);
    g.lineStyle(2, 0xffe2a3, 0.55).strokeRoundedRect(board.x + 13, board.y + 13, board.w - 26, board.h - 26, 12);
    this.add.text(board.x + 25, board.y + 16, "TODAY'S MENU", { fontFamily: UI_FONT, fontSize: PORTRAIT ? "26px" : "24px", color: "#ffe2a3" }).setDepth(8);
    menu.forEach((m, i) => {
      const x = board.x + 56 + (i % board.cols) * board.gapX;
      const y = board.y + 72 + Math.floor(i / board.cols) * board.gapY;
      const color = stations.find((s) => s.id === m[1])!.color;
      this.add.rectangle(x, y, board.itemW, PORTRAIT ? 28 : 25, color, 0.9).setStrokeStyle(2, 0xfff1c0, 0.38).setDepth(8);
      this.add.image(x - (PORTRAIT ? 27 : 22), y, `menu-${m[2]}`).setScale(PORTRAIT ? 0.58 : 0.48).setDepth(9);
      this.add.text(x + (PORTRAIT ? 2 : 0), y - (PORTRAIT ? 10 : 10), m[0], { fontFamily: UI_FONT, fontSize: board.font, color: "#101217", fontStyle: "bold" }).setDepth(9);
    });
  }

  private drawCustomers() {
    this.customers = [];
    for (let i = 0; i < 8; i++) {
      const key = i % 4 === 0 ? "customerJulia" : i % 4 === 1 ? "customerDrink" : "customer";
      const tint = key === "customer" ? [0xffe6c2, 0xf8cf7a, 0x9fe3ff, 0xd6ff99][i % 4] : 0xffffff;
      const frame = key === "customer" ? [0, 4, 8, 12, 24, 28, 32, 36][i] : i % 3;
      const seat = this.customerSeat(i);
      const door = this.customerDoor(i, seat.y);
      const shadow = this.add.ellipse(door.x, door.y + (PORTRAIT ? 42 : 34), PORTRAIT ? 82 : 66, PORTRAIT ? 26 : 22, 0x120c0e, 0.08).setDepth(19);
      const s = this.add.sprite(door.x, door.y, key, frame).setScale((PORTRAIT ? 3.2 : 2.7) * 0.72).setDepth(20).setAlpha(0.28);
      s.setTint(tint).setData("baseTint", tint);
      s.setData("baseScale", PORTRAIT ? 3.2 : 2.7);
      s.setData("seatX", seat.x);
      s.setData("seatY", seat.y);
      s.setData("shadow", shadow);
      this.animateCustomer(s, key, frame, i);
      this.customers.push(s);
      const item = menu[i % menu.length][2];
      s.setData("favorite", item);
      this.enterCustomer(s, 160 + i * 85);
    }
  }

  private customerSeat(i: number) {
    return {
      x: PORTRAIT ? 125 + (i % 4) * 215 : 330 + i * 175,
      y: PORTRAIT ? 620 + Math.floor(i / 4) * 120 : 355 + (i % 2) * 44,
    };
  }

  private customerDoor(i: number, y: number) {
    const left = i % 2 === 0;
    return { x: left ? -70 : W + 70, y: y + (PORTRAIT ? 46 : 34) };
  }

  private enterCustomer(customer: Phaser.GameObjects.Sprite, delay = 0) {
    const baseScale = customer.getData("baseScale") as number;
    const seatX = customer.getData("seatX") as number;
    const seatY = customer.getData("seatY") as number;
    const shadow = customer.getData("shadow") as Phaser.GameObjects.Ellipse | undefined;
    if (shadow) this.tweens.add({ targets: shadow, x: seatX, y: seatY + (PORTRAIT ? 42 : 34), alpha: 0.26, delay, duration: 520, ease: "Back.easeOut" });
    this.tweens.add({
      targets: customer,
      x: seatX,
      y: seatY,
      alpha: 1,
      scale: baseScale,
      delay,
      duration: 520,
      ease: "Back.easeOut",
      onComplete: () => {
        customer.setData("away", false);
        this.startCustomerIdleMotion(customer);
      },
    });
  }

  private startCustomerIdleMotion(customer: Phaser.GameObjects.Sprite) {
    this.stopCustomerIdleMotion(customer);
    const seatY = customer.getData("seatY") as number;
    const tween = this.tweens.add({
      targets: customer,
      y: seatY - (PORTRAIT ? 7 : 5),
      duration: Phaser.Math.Between(900, 1300),
      delay: Phaser.Math.Between(0, 350),
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
    customer.setData("idleTween", tween);
  }

  private stopCustomerIdleMotion(customer: Phaser.GameObjects.Sprite) {
    const tween = customer.getData("idleTween") as Phaser.Tweens.Tween | undefined;
    tween?.stop();
    customer.setData("idleTween", undefined);
  }

  private animateCustomer(s: Phaser.GameObjects.Sprite, key: string, frame: number, i: number) {
    const start = key === "customer" ? frame : 0;
    const end = key === "customerDrink" ? 2 : start + 3;
    const animKey = `${key}-idle-${start}`;
    if (!this.anims.exists(animKey)) {
      this.anims.create({
        key: animKey,
        frames: this.anims.generateFrameNumbers(key, { start, end }),
        frameRate: key === "customer" ? 3 : 4,
        repeat: -1,
      });
    }
    this.time.delayedCall(i * 85, () => s.play(animKey));
  }

  private addOperatorAnimation(key: string, sheet: string) {
    this.anims.create({
      key,
      frames: this.anims.generateFrameNumbers(sheet, { start: 0, end: 3 }),
      frameRate: 7,
      repeat: -1,
    });
  }

  private playOperatorWalk(angle: number) {
    const key = Math.abs(Math.cos(angle)) > Math.abs(Math.sin(angle))
      ? Math.cos(angle) > 0 ? "op-right" : "op-left"
      : Math.sin(angle) > 0 ? "op-down" : "op-up";
    if (this.player.anims.currentAnim?.key !== key) this.player.play(key);
  }

  private drawStations() {
    this.stationStatus.clear();
    stations.forEach((s) => {
      const g = this.add.graphics().setDepth(8);
      const w = PORTRAIT ? 330 : 300;
      const h = PORTRAIT ? 190 : 165;
      g.fillStyle(0x1a1113, 0.32).fillEllipse(s.x, s.y + h / 2 + 18, w + 55, 42);
      g.fillStyle(0x3f2a23, 1).fillRoundedRect(s.x - w / 2 + 12, s.y + 22, w - 24, 58, 12);
      g.fillStyle(0x8a5a3c, 1).fillRoundedRect(s.x - w / 2 - 4, s.y + 6, w + 8, 36, 10);
      g.fillStyle(0x1d2028, 0.96).fillRoundedRect(s.x - w / 2 + 28, s.y - h / 2, w - 56, h - 52, 18);
      g.lineStyle(6, s.color, 1).strokeRoundedRect(s.x - w / 2 + 28, s.y - h / 2, w - 56, h - 52, 18);
      g.fillStyle(s.color, 0.22).fillRoundedRect(s.x - w / 2 + 56, s.y - 40, w - 112, 76, 14);
      g.fillStyle(0x101217, 0.65).fillRoundedRect(s.x - w / 2 + 76, s.y - 20, w - 152, 30, 8);
      const labelY = s.y - h / 2 - (PORTRAIT ? 28 : 24);
      this.add.rectangle(s.x, labelY, PORTRAIT ? 188 : 164, PORTRAIT ? 46 : 40, 0x17151b, 0.92)
        .setStrokeStyle(3, s.color, 1)
        .setDepth(16);
      this.add.text(s.x, labelY, s.name, { fontFamily: "Arial", fontSize: PORTRAIT ? "31px" : "26px", color: "#fff6dd", fontStyle: "bold" })
        .setOrigin(0.5)
        .setDepth(17);
      this.add.rectangle(s.x, s.y + 24, PORTRAIT ? 185 : 165, 24, s.color, 1).setDepth(9);
      const stationIcons = stationMenuIcons[s.id];
      stationIcons.forEach((icon, i) => {
        const ix = s.x + (i - (stationIcons.length - 1) / 2) * (PORTRAIT ? 61 : 53);
        this.add.image(ix, s.y + 60, `menu-${icon}`).setScale(PORTRAIT ? 0.95 : 0.8).setDepth(10);
      });
      if (s.id === "espresso") {
        g.lineStyle(5, 0xe7e1d6, 0.75);
        g.strokeLineShape(new Phaser.Geom.Line(s.x - 35, s.y - 33, s.x - 35, s.y - 62));
        g.strokeLineShape(new Phaser.Geom.Line(s.x + 35, s.y - 33, s.x + 35, s.y - 62));
      } else if (s.id === "cold") {
        g.fillStyle(0x8ed7ee, 0.75).fillRoundedRect(s.x - 64, s.y - 25, 34, 54, 8);
        g.fillStyle(0x8ed7ee, 0.75).fillRoundedRect(s.x + 30, s.y - 25, 34, 54, 8);
      } else {
        g.fillStyle(0xf5c46b, 0.8).fillRoundedRect(s.x - 68, s.y - 10, 136, 38, 8);
      }
      const propKey = s.id === "espresso" ? "prop-espresso" : s.id === "cold" ? "prop-blender" : "prop-coffee-pot";
      this.add.image(s.x, s.y - (PORTRAIT ? 13 : 10), propKey).setScale(PORTRAIT ? 4.9 : 4.1).setDepth(13);
      this.startStationIdleFx(s);
      const statusX = s.x + w / 2 - (PORTRAIT ? 62 : 52);
      const statusY = s.y - h / 2 + (PORTRAIT ? 20 : 18);
      const maxH = PORTRAIT ? 74 : 58;
      this.add.rectangle(statusX, statusY + maxH / 2, PORTRAIT ? 22 : 18, maxH, 0x101217, 0.82).setStrokeStyle(3, 0xffffff, 0.38).setDepth(14);
      const fill = this.add.rectangle(statusX, statusY + maxH, PORTRAIT ? 14 : 12, maxH * 0.35, 0x73e3a2, 1).setOrigin(0.5, 1).setDepth(15);
      const glow = this.add.ellipse(statusX, statusY - (PORTRAIT ? 16 : 13), PORTRAIT ? 48 : 40, PORTRAIT ? 30 : 24, 0x73e3a2, 0.14).setDepth(14);
      const light = this.add.circle(statusX, statusY - (PORTRAIT ? 16 : 13), PORTRAIT ? 14 : 11, 0x73e3a2, 1).setStrokeStyle(3, 0x101217, 0.7).setDepth(15);
      const demandBadge = this.add.circle(s.x - w / 2 + (PORTRAIT ? 46 : 40), s.y - h / 2 + (PORTRAIT ? 26 : 22), PORTRAIT ? 25 : 20, s.color, 0.96)
        .setStrokeStyle(4, 0xfff1c0, 0.9)
        .setDepth(18)
        .setVisible(false);
      const demandText = this.add.text(demandBadge.x, demandBadge.y, "0", { fontFamily: "Arial", fontSize: PORTRAIT ? "28px" : "22px", color: "#111217", fontStyle: "bold" })
        .setOrigin(0.5)
        .setDepth(19)
        .setVisible(false);
      this.stationStatus.set(s.id, { fill, light, glow, maxH, demandBadge, demandText });
      const z = this.add.zone(s.x, s.y, w + 30, h + 45).setInteractive({ useHandCursor: true });
      z.on("pointerdown", (_pointer: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
        event.stopPropagation();
        if (this.isPaused) return;
        this.sound.play("sndTap", { volume: 0.28 });
        this.playerTarget.set(s.x, s.y + (PORTRAIT ? 112 : 76));
        this.pendingStation = s.id;
        this.showRouteGuide(this.playerTarget.x, this.playerTarget.y);
        this.showStationTarget(s.x, s.y);
        this.say(`${s.name} ticket`);
      });
    });
  }

  private startStationIdleFx(station: { id: StationId; x: number; y: number; color: number }) {
    const fx = this.add.container(station.x, station.y).setDepth(12);
    if (station.id === "espresso") {
      for (let i = 0; i < 4; i++) {
        const puff = this.add.circle(-34 + i * 22, -48, PORTRAIT ? 10 : 8, 0xe7e1d6, 0.24);
        fx.add(puff);
        this.tweens.add({ targets: puff, y: -92, alpha: 0.02, scale: 1.7, duration: 1450, repeat: -1, delay: i * 320 });
      }
      return;
    }
    if (station.id === "cold") {
      for (let i = 0; i < 5; i++) {
        const bubble = this.add.circle(-68 + i * 34, -12 + (i % 2) * 18, PORTRAIT ? 8 : 6, 0x8ed7ee, 0.28);
        fx.add(bubble);
        this.tweens.add({ targets: bubble, y: bubble.y - 36, alpha: 0.05, scale: 1.55, duration: 1200, yoyo: true, repeat: -1, delay: i * 210 });
      }
      return;
    }
    const glow = this.add.rectangle(0, -6, PORTRAIT ? 138 : 118, PORTRAIT ? 30 : 24, 0xffb33f, 0.22);
    fx.add(glow);
    this.tweens.add({ targets: glow, alpha: 0.42, scaleX: 1.08, duration: 820, yoyo: true, repeat: -1 });
  }

  private startAmbientServiceFlow() {
    this.time.addEvent({
      delay: 620,
      loop: true,
      callback: () => {
        if (this.isPaused || this.runEnded) return;
        const station = stations[Phaser.Math.Between(0, stations.length - 1)];
        const pickup = this.pickupPoint();
        const dot = this.add.circle(station.x, station.y + (PORTRAIT ? 104 : 78), PORTRAIT ? 7 : 5, station.color, 0.48).setDepth(39);
        this.tweens.add({
          targets: dot,
          x: Phaser.Math.Linear(station.x, pickup.x, 0.82),
          y: Phaser.Math.Linear(station.y, pickup.y, 0.82),
          alpha: 0,
          scale: 0.22,
          duration: Phaser.Math.Between(900, 1350),
          ease: "Sine.easeInOut",
          onComplete: () => dot.destroy(),
        });
      },
    });
  }

  private drawHud() {
    const y = H - HUD_H;
    const g = this.add.graphics().setDepth(100);
    g.fillStyle(0x1d1115, 0.98).fillRect(0, y, W, HUD_H);
    g.fillStyle(0x8b3f33, 1).fillRect(0, y, W, 36);
    g.fillStyle(0x4a2c22, 1).fillRect(0, y + HUD_H - 38, W, 38);
    g.lineStyle(4, 0xb7683f, 0.72).strokeLineShape(new Phaser.Geom.Line(0, y + 36, W, y + 36));
    const statusPanel = PORTRAIT ? { x: 24, w: 430, h: 124 } : { x: 24, w: 500, h: 120 };
    g.fillStyle(0x120c0e, 0.24).fillRoundedRect(statusPanel.x + 8, y + 40, statusPanel.w, statusPanel.h, 14);
    g.fillStyle(0x2c1d20, 0.92).fillRoundedRect(statusPanel.x, y + 32, statusPanel.w, statusPanel.h, 14);
    g.lineStyle(3, 0xd8894a, 0.55).strokeRoundedRect(statusPanel.x, y + 32, statusPanel.w, statusPanel.h, 14);
    if (PORTRAIT) {
      g.fillStyle(0x2c1d20, 0.82).fillRoundedRect(24, y + 150, 430, 122, 14);
      g.lineStyle(3, 0xd8894a, 0.38).strokeRoundedRect(24, y + 150, 430, 122, 14);
      g.fillStyle(0x2c1d20, 0.82).fillRoundedRect(466, y + 126, 404, 162, 18);
      g.lineStyle(3, 0xd8894a, 0.42).strokeRoundedRect(466, y + 126, 404, 162, 18);
    } else {
      g.fillStyle(0x2c1d20, 0.82).fillRoundedRect(540, y + 32, 610, 120, 14);
      g.lineStyle(3, 0xd8894a, 0.38).strokeRoundedRect(540, y + 32, 610, 120, 14);
      g.fillStyle(0x2c1d20, 0.82).fillRoundedRect(1188, y + 18, 560, 136, 18);
      g.lineStyle(3, 0xd8894a, 0.42).strokeRoundedRect(1188, y + 18, 560, 136, 18);
    }

    const barX = PORTRAIT ? 180 : 185;
    const barW = PORTRAIT ? 260 : 330;
    const labelSize = PORTRAIT ? "26px" : "22px";
    this.add.text(40, y + 46, "Mood", { fontFamily: "Arial", fontSize: labelSize, color: "#ffe2a3", fontStyle: "bold" }).setDepth(102);
    this.add.text(40, y + 106, "Heat", { fontFamily: "Arial", fontSize: labelSize, color: "#ffe2a3", fontStyle: "bold" }).setDepth(102);
    this.add.rectangle(barX, y + 62, barW, 24, 0x3a2830).setOrigin(0, 0.5).setDepth(101);
    this.add.rectangle(barX, y + 122, barW, 24, 0x3a2830).setOrigin(0, 0.5).setDepth(101);
    this.satBar = this.add.rectangle(barX, y + 62, barW, 24, 0x73e3a2).setOrigin(0, 0.5).setDepth(102);
    this.loadBar = this.add.rectangle(barX, y + 122, 160, 24, 0xf0ad3d).setOrigin(0, 0.5).setDepth(102);
    this.statText = this.add.text(PORTRAIT ? 40 : 560, y + (PORTRAIT ? 160 : 52), "", { fontFamily: "Arial", fontSize: PORTRAIT ? "28px" : "25px", color: "#fff6dd", fontStyle: "bold" }).setDepth(102);
    this.queueText = this.add.text(PORTRAIT ? 40 : 560, y + (PORTRAIT ? 202 : 94), "", { fontFamily: "Arial", fontSize: PORTRAIT ? "25px" : "22px", color: "#e7cfae" }).setDepth(102);
    this.toast = this.add.text(PORTRAIT ? 40 : 880, y + (PORTRAIT ? 252 : 50), "Serve 12 tickets", {
      fontFamily: "Arial",
      fontSize: PORTRAIT ? "28px" : "26px",
      color: "#ffe2a3",
      fontStyle: "bold",
    }).setDepth(101);

    const actionY = y + (PORTRAIT ? 214 : 82);
    const routeX = PORTRAIT ? 495 : 1280;
    const repairX = PORTRAIT ? 620 : 1450;
    this.routeGlow = this.add.ellipse(routeX, actionY, PORTRAIT ? 114 : 134, PORTRAIT ? 114 : 134, 0xffdf6e, 0.22).setDepth(100).setVisible(false);
    this.routeButton = this.addAction(routeX, actionY, "btnBlue", "SERVE", "route", () => this.routeBest());
    this.repairGlow = this.add.ellipse(repairX, actionY, PORTRAIT ? 114 : 134, PORTRAIT ? 114 : 134, 0x73e3a2, 0.28).setDepth(100).setVisible(false);
    this.repairButton = this.addAction(repairX, actionY, "btnGreen", "FIX", "repair", () => this.repair());
    this.repairCallout = this.add.text(repairX, actionY - (PORTRAIT ? 66 : 62), "FIX!", {
      fontFamily: "Arial",
      fontSize: PORTRAIT ? "34px" : "32px",
      color: "#ffdf6e",
      fontStyle: "bold",
      stroke: "#321015",
      strokeThickness: 7,
    }).setOrigin(0.5).setDepth(103).setVisible(false);
    const turboX = PORTRAIT ? 745 : 1620;
    this.turboButton = this.addAction(turboX, actionY, "btnYellow", "RUSH", "turbo", () => this.risk());
    this.turboUsedCallout = this.add.text(turboX, actionY - (PORTRAIT ? 66 : 62), "USED", {
      fontFamily: "Arial",
      fontSize: PORTRAIT ? "31px" : "29px",
      color: "#d8c8aa",
      fontStyle: "bold",
      stroke: "#321015",
      strokeThickness: 7,
    }).setOrigin(0.5).setDepth(103).setVisible(false);
    this.updateCounters();
  }

  private drawPauseButton() {
    const x = PORTRAIT ? 830 : 1810;
    const y = PORTRAIT ? 64 : 64;
    const btn = this.add.rectangle(x, y, PORTRAIT ? 72 : 64, PORTRAIT ? 62 : 54, 0x17151b, 0.92)
      .setStrokeStyle(4, 0xffdf6e, 0.9)
      .setDepth(110)
      .setInteractive({ useHandCursor: true });
    this.add.text(x, y - (PORTRAIT ? 20 : 18), "II", {
      fontFamily: "Arial",
      fontSize: PORTRAIT ? "38px" : "32px",
      color: "#fff6dd",
      fontStyle: "bold",
    }).setOrigin(0.5).setDepth(111);
    btn.on("pointerdown", (_pointer: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
      event.stopPropagation();
      this.setPaused(true);
    });
  }

  private setPaused(paused: boolean) {
    this.isPaused = paused;
    if (!paused) {
      this.time.paused = false;
      this.tweens.resumeAll();
      this.pauseOverlay?.destroy();
      this.pauseOverlay = undefined;
      this.say("Counter open");
      return;
    }
    if (this.pauseOverlay) return;
    this.time.paused = true;
    this.tweens.pauseAll();
    const overlay = this.add.container(0, 0).setDepth(140);
    overlay.add(this.add.rectangle(W / 2, PLAY_BOTTOM / 2, W, PLAY_BOTTOM, 0x120c0e, 0.68));
    overlay.add(this.add.rectangle(W / 2, PORTRAIT ? 840 : 440, PORTRAIT ? 560 : 520, PORTRAIT ? 280 : 220, 0x17151b, 0.96)
      .setStrokeStyle(6, 0xffdf6e, 0.96));
    overlay.add(this.add.text(W / 2, PORTRAIT ? 765 : 390, "BREAK TIME", {
      fontFamily: "Arial",
      fontSize: PORTRAIT ? "58px" : "48px",
      color: "#fff6dd",
      fontStyle: "bold",
      stroke: "#321015",
      strokeThickness: 7,
    }).setOrigin(0.5));
    const resume = this.add.rectangle(W / 2, PORTRAIT ? 900 : 490, PORTRAIT ? 300 : 250, PORTRAIT ? 78 : 62, 0xd8894a, 1)
      .setStrokeStyle(4, 0xffe2a3, 0.88)
      .setInteractive({ useHandCursor: true });
    overlay.add(resume);
    overlay.add(this.add.text(W / 2, PORTRAIT ? 878 : 472, "RESUME", {
      fontFamily: "Arial",
      fontSize: PORTRAIT ? "38px" : "30px",
      color: "#17151b",
      fontStyle: "bold",
    }).setOrigin(0.5, 0));
    resume.on("pointerdown", (_pointer: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
      event.stopPropagation();
      this.setPaused(false);
    });
    this.pauseOverlay = overlay;
    this.say("Break time");
  }

  private addAction(x: number, y: number, key: string, label: string, icon: "route" | "repair" | "turbo", cb: () => void) {
    const baseScale = PORTRAIT ? 1.36 : 1.65;
    const b = this.add.image(x, y, key).setScale(baseScale).setDepth(101).setInteractive({ useHandCursor: true });
    this.drawActionIcon(x, y, icon);
    this.add.text(x, y + (PORTRAIT ? 42 : 46), label, { fontFamily: "Arial", fontSize: PORTRAIT ? "20px" : "21px", color: "#ffffff", fontStyle: "bold" }).setOrigin(0.5, 0).setDepth(102);
    b.on("pointerdown", () => {
      b.setScale(baseScale * 0.9);
      cb();
    });
    b.on("pointerup", () => b.setScale(baseScale));
    b.on("pointerout", () => b.setScale(baseScale));
    return b;
  }

  private drawActionIcon(x: number, y: number, icon: "route" | "repair" | "turbo") {
    const g = this.add.graphics().setDepth(102);
    if (icon === "route") {
      g.lineStyle(7, 0xffffff, 0.95);
      g.lineBetween(x - 26, y + 20, x - 4, y - 2);
      g.lineBetween(x - 4, y - 2, x + 28, y - 20);
      g.fillStyle(0xffffff, 1).fillCircle(x - 28, y + 22, 7).fillCircle(x - 4, y - 2, 6).fillTriangle(x + 28, y - 31, x + 41, y - 17, x + 21, y - 13);
      return;
    }
    if (icon === "repair") {
      g.fillStyle(0xffffff, 0.96).fillRoundedRect(x - 9, y - 30, 18, 60, 5).fillRoundedRect(x - 30, y - 9, 60, 18, 5);
      return;
    }
    g.fillStyle(0xffffff, 0.96).fillPoints([
      new Phaser.Geom.Point(x - 4, y - 34),
      new Phaser.Geom.Point(x + 21, y - 34),
      new Phaser.Geom.Point(x + 7, y - 6),
      new Phaser.Geom.Point(x + 29, y - 6),
      new Phaser.Geom.Point(x - 12, y + 36),
      new Phaser.Geom.Point(x - 1, y + 5),
      new Phaser.Geom.Point(x - 23, y + 5),
    ], true);
  }

  private spawnOrder() {
    const customer = this.nextOrderCustomer();
    if (!customer) {
      this.nextOrder = 0.8;
      return;
    }
    const picked = menu[Phaser.Math.Between(0, menu.length - 1)];
    const target = picked[1] as StationId;
    const color = stations.find((s) => s.id === target)!.color;
    const ticketW = PORTRAIT ? 92 : 78;
    const ticketH = PORTRAIT ? 70 : 56;
    const shadow = this.add.ellipse(0, 10, ticketW * 0.92, ticketH * 0.42, 0x120c0e, 0.42);
    const bg = this.add.rectangle(0, 0, ticketW, ticketH, 0x24191a, 0.93).setStrokeStyle(PORTRAIT ? 5 : 4, color);
    const plate = this.add.circle(0, -6, PORTRAIT ? 26 : 21, 0xf7efe0).setStrokeStyle(3, color);
    const icon = this.add.image(0, -5, `menu-${picked[2]}`).setScale(PORTRAIT ? 1.08 : 0.86);
    const label = this.add.text(PORTRAIT ? -17 : -14, PORTRAIT ? 17 : 14, picked[0], {
      fontFamily: "Arial",
      fontSize: PORTRAIT ? "18px" : "15px",
      color: "#fff6dd",
      fontStyle: "bold",
      stroke: "#120c0e",
      strokeThickness: 3,
    });
    const patienceWidth = ticketW - 22;
    const patience = this.add.rectangle(-patienceWidth / 2, ticketH / 2 - 7, patienceWidth, 6, 0x73e3a2).setOrigin(0, 0.5);
    const selectFrame = this.add.rectangle(0, 0, ticketW + 10, ticketH + 10, 0x000000, 0).setStrokeStyle(6, 0xffdf6e).setVisible(false);
    const slot = this.orderSlot(this.orders.length);
    const customerBubble = this.makeOrderBubble(customer, picked[2]);
    const customerLine = customer ? this.add.graphics().setDepth(23) : undefined;
    const startX = customer.x + (PORTRAIT ? 38 : 30);
    const startY = customer.y - (PORTRAIT ? 92 : 72);
    const box = this.add.container(startX, startY, [shadow, bg, plate, icon, label, patience, selectFrame]).setDepth(30).setAlpha(0.16).setScale(0.38);
    this.tweens.add({ targets: box, x: slot.x, y: slot.y, alpha: 0.22, scale: 0.56, duration: 460, ease: "Back.easeOut" });
    const order: Order = {
      box,
      target,
      itemKey: picked[2],
      age: 0,
      done: false,
      bg,
      patience,
      patienceWidth,
      selectFrame,
      customer,
      customerBubble: customerBubble?.bubble,
      bubbleMeter: customerBubble?.meter,
      bubbleMeterWidth: customerBubble?.meterWidth,
      bubbleAlertBg: customerBubble?.alertBg,
      bubbleAlert: customerBubble?.alert,
      customerLine,
    };
    box.setSize(ticketW + 24, ticketH + 24).setInteractive({ useHandCursor: true });
    box.on("pointerdown", (_pointer: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
      event.stopPropagation();
      this.routeOrder(order);
    });
    if (order.customerBubble) {
      order.customerBubble.setSize(PORTRAIT ? 100 : 82, PORTRAIT ? 100 : 82).setInteractive({ useHandCursor: true });
      order.customerBubble.on("pointerdown", (_pointer: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
        event.stopPropagation();
        this.routeOrder(order);
      });
    }
    this.orders.push(order);
    this.nextOrder = Phaser.Math.FloatBetween(1.8, 3.2);
    if (this.queueText) this.updateCounters();
  }

  private nextOrderCustomer() {
    return this.customers.find((customer) => !customer.getData("away") && !this.orders.some((o) => !o.done && o.customer === customer));
  }

  private orderSlot(i: number) {
    return {
      x: PORTRAIT ? 120 + (i % 4) * 210 : 155 + (i % 8) * 112,
      y: PORTRAIT ? 445 + Math.floor(i / 4) * 86 : 202,
    };
  }

  private routeBest() {
    if (this.isPaused) return;
    const open = this.orders.filter((o) => !o.done && !o.serving);
    const unjammed = this.jam ? open.filter((o) => o.target !== "espresso") : open;
    const ready = unjammed.filter((o) => !this.busyStations.has(o.target));
    const next = (ready.length ? ready : unjammed).sort((a, b) => b.age - a.age)[0];
    if (!next) return this.say(open.length && this.jam ? "Fix espresso" : open.length ? "Stations busy" : "Counter clear");
    this.routeOrder(next);
  }

  private routeOrder(order: Order) {
    if (this.isPaused) return;
    if (order.done || order.serving) return;
    this.sound.play("sndTap", { volume: 0.32 });
    if (this.selectedOrder && this.selectedOrder !== order) this.clearCustomerTarget(this.selectedOrder);
    this.selectedOrder = order;
    this.orders.forEach((o) => o.selectFrame.setVisible(o === order));
    const s = stations.find((station) => station.id === order.target)!;
    this.playerTarget.set(s.x, s.y + (PORTRAIT ? 112 : 76));
    this.pendingStation = s.id;
    this.showRouteGuide(this.playerTarget.x, this.playerTarget.y);
    this.showStationTarget(s.x, s.y);
    this.showCustomerTarget(order);
    this.sparkRoute(this.player.x, this.player.y, this.playerTarget.x, this.playerTarget.y, s.color);
    this.say(`${s.name} ticket`);
  }

  private tryStation(id: StationId) {
    if (this.isPaused) return;
    this.pendingStation = undefined;
    this.clearRouteGuide();
    const station = stations.find((s) => s.id === id)!;
    if (this.busyStations.has(id)) {
      this.sound.play("sndBad", { volume: 0.28 });
      this.heat = Math.min(100, this.heat + 2);
      this.floatText("Busy", station.x - 38, station.y - (PORTRAIT ? 142 : 126), "#ffdf6e");
      return this.say(`${station.name} is busy`);
    }
    if (this.jam && id === "espresso") {
      if (this.repairing) return this.say("Repairing machine");
      this.sound.play("sndBad", { volume: 0.35 });
      this.satisfaction -= 8;
      this.heat += 10;
      this.streak = 0;
      this.flash(this.player.x, this.player.y - 90, false);
      this.showPenaltyCue("-8 Mood +10 Heat", this.player.x, this.player.y - (PORTRAIT ? 118 : 96), 0xff6a4b);
      this.reactCustomer(false, this.player.x, this.player.y);
      this.cameras.main.shake(140, 0.006);
      return this.say("Espresso jam: repair first");
    }
    const selected = this.selectedOrder && !this.selectedOrder.done && !this.selectedOrder.serving ? this.selectedOrder : undefined;
    const order = selected ? selected.target === id ? selected : undefined : this.orders.find((o) => !o.done && !o.serving && o.target === id);
    if (!order) {
      this.sound.play("sndBad", { volume: 0.35 });
      this.satisfaction -= 7;
      this.heat += 5;
      this.streak = 0;
      this.flash(this.player.x, this.player.y - 90, false);
      this.showPenaltyCue("-7 Mood +5 Heat", this.player.x, this.player.y - (PORTRAIT ? 118 : 96), 0xff6a4b);
      this.reactCustomer(false, this.player.x, this.player.y);
      this.cameras.main.shake(120, 0.004);
      return this.say("Wrong station");
    }
    order.serving = true;
    order.customerLine?.setVisible(false);
    order.box.disableInteractive();
    order.box.setVisible(false);
    this.busyStations.add(id);
    if (this.selectedOrder === order) this.selectedOrder = undefined;
    order.selectFrame.setVisible(false);
    const prepW = PORTRAIT ? 170 : 145;
    const prepY = station.y - (PORTRAIT ? 96 : 112);
    order.box.setDepth(86);
    this.tweens.add({
      targets: order.box,
      x: station.x - (PORTRAIT ? 114 : 140),
      y: prepY - (PORTRAIT ? 76 : 80),
      scale: PORTRAIT ? 0.82 : 0.78,
      angle: 0,
      duration: 280,
      ease: "Back.easeOut",
    });
    const prepBg = this.add.rectangle(station.x, prepY, prepW, 18, 0x101217, 0.9).setStrokeStyle(3, 0xffffff, 0.5).setDepth(84);
    const prepFill = this.add.rectangle(station.x - prepW / 2 + 4, prepY, 0, 10, station.color, 1).setOrigin(0, 0.5).setDepth(85);
    const prepText = this.add.text(station.x, prepY - 1, "PREP", { fontFamily: "Arial", fontSize: PORTRAIT ? "18px" : "16px", color: "#fff6dd", fontStyle: "bold" }).setOrigin(0.5).setDepth(86);
    const prepFx = this.startPrepFx(station);
    const workCue = this.startWorkCue(station, order.itemKey);
        this.say(`${station.name} prepping`);

    this.tweens.add({
      targets: prepFill,
      width: prepW - 8,
      duration: this.riskUsed ? 600 : 1200,
      ease: "Sine.easeInOut",
      onComplete: () => {
        this.busyStations.delete(id);
        prepBg.destroy();
        prepFill.destroy();
        prepText.destroy();
        prepFx.destroy();
        workCue.destroy();
        const gained = 80 + this.streak * 10;
        this.score += gained;
        this.satisfaction = Math.min(100, this.satisfaction + 6);
        this.heat = Math.max(0, this.heat - 3);
        this.streak += 1;
        this.served += 1;
        this.sound.play("sndGood", { volume: 0.42 });
        this.bestCombo = Math.max(this.bestCombo, this.streak);
        this.scoreBadgeAnchor.set(order.customer?.x ?? station.x, (order.customer?.y ?? station.y) - (PORTRAIT ? 112 : 88));
        this.showScoreBadge(gained, this.streak);
        const pickup = this.pickupPoint();
        const servedDish = this.add.image(station.x, station.y + (PORTRAIT ? 48 : 42), `menu-${order.itemKey}`).setScale(PORTRAIT ? 1.25 : 1.05).setDepth(90);
        const dishTrail = this.trailDish(servedDish, station.color);
        this.tweens.add({
          targets: order.box,
          alpha: 0,
          scale: 0.75,
          duration: 220,
          ease: "Sine.easeIn",
        });
        this.tweens.add({
          targets: servedDish,
          x: pickup.x,
          y: pickup.y,
          scale: PORTRAIT ? 0.78 : 0.66,
          duration: 1100,
          ease: "Sine.easeInOut",
          onComplete: () => {
            dishTrail.remove(false);
            servedDish.destroy();
            const pickupDish = this.addPickupStack(order.itemKey);
            this.flash(pickup.x, pickup.y, true);
            this.burst(pickup.x, pickup.y, true);
            this.deliverToCustomer(order, pickupDish);
          },
        });
        this.updateCounters();
        if (this.streak > 1) this.floatText(`Combo x${this.streak}`, this.player.x - 70, this.player.y - 150, "#ffdf6e");
        this.say(`${station.name} served`);
      },
    });
  }

  private startPrepFx(station: { id: StationId; x: number; y: number; color: number }) {
    const fx = this.add.container(station.x, station.y).setDepth(89);
    const pulse = this.add.rectangle(0, 8, PORTRAIT ? 260 : 230, PORTRAIT ? 150 : 125, 0x000000, 0).setStrokeStyle(7, station.color, 0.9);
    fx.add(pulse);
    this.tweens.add({ targets: pulse, alpha: 0.25, scaleX: 1.08, scaleY: 1.12, duration: 360, yoyo: true, repeat: -1 });
    if (station.id === "espresso") {
      for (let i = 0; i < 5; i++) {
        const puff = this.add.circle(Phaser.Math.Between(-50, 50), -50, Phaser.Math.Between(12, 20), 0xe7e1d6, 0.62);
        fx.add(puff);
        this.tweens.add({ targets: puff, y: -115, alpha: 0.05, duration: 700, repeat: -1, delay: i * 110 });
      }
    } else if (station.id === "cold") {
      for (let i = 0; i < 6; i++) {
        const bubble = this.add.circle(Phaser.Math.Between(-70, 70), Phaser.Math.Between(-35, 30), Phaser.Math.Between(9, 15), 0x8ed7ee, 0.68);
        fx.add(bubble);
        this.tweens.add({ targets: bubble, y: bubble.y - 42, alpha: 0.16, scale: 1.7, duration: 560, yoyo: true, repeat: -1, delay: i * 80 });
      }
    } else {
      const glow = this.add.rectangle(0, -4, PORTRAIT ? 230 : 200, 56, 0xffb33f, 0.34);
      fx.add(glow);
      this.tweens.add({ targets: glow, alpha: 0.55, scaleX: 1.08, duration: 260, yoyo: true, repeat: -1 });
    }
    return fx;
  }

  private startWorkCue(station: { x: number; y: number; color: number }, itemKey: string) {
    const cue = this.add.container(station.x, station.y - (PORTRAIT ? 104 : 90)).setDepth(92);
    const ring = this.add.circle(0, 0, PORTRAIT ? 38 : 30, station.color, 0.32).setStrokeStyle(5, 0xfff1c0, 0.82);
    const icon = this.add.image(0, 0, `menu-${itemKey}`).setScale(PORTRAIT ? 1.05 : 0.86);
    cue.add([ring, icon]);
    this.tweens.add({ targets: cue, y: cue.y - (PORTRAIT ? 18 : 14), scale: 1.12, duration: 280, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    this.tweens.add({ targets: this.player, angle: this.player.x < station.x ? -7 : 7, duration: 90, yoyo: true, repeat: 5, onComplete: () => {
      this.player.angle = 0;
    } });
    return cue;
  }

  private sparkRoute(fromX: number, fromY: number, toX: number, toY: number, color: number) {
    for (let i = 0; i < 7; i++) {
      const dot = this.add.circle(fromX, fromY - (PORTRAIT ? 54 : 42), PORTRAIT ? 8 : 6, color, 0.9).setDepth(45);
      const t = (i + 1) / 8;
      this.tweens.add({
        targets: dot,
        x: Phaser.Math.Linear(fromX, toX, t),
        y: Phaser.Math.Linear(fromY, toY, t) - (PORTRAIT ? 46 : 34),
        alpha: 0,
        scale: 0.18,
        delay: i * 28,
        duration: 420,
        ease: "Sine.easeOut",
        onComplete: () => dot.destroy(),
      });
    }
  }

  private makeOrderBubble(customer: Phaser.GameObjects.Sprite | undefined, itemKey: string) {
    if (!customer) return undefined;
    const r = PORTRAIT ? 38 : 31;
    const bubble = this.add.container(0, 0).setDepth(28);
    bubble.add(this.add.circle(4, 5, r, 0x120c0e, 0.22));
    bubble.add(this.add.circle(0, 0, r, 0xfff4d8, 0.98).setStrokeStyle(PORTRAIT ? 5 : 4, 0xe6bf76, 1));
    bubble.add(this.add.circle(0, 0, r - (PORTRAIT ? 8 : 7), 0xffffff, 0.58));
    bubble.add(this.add.image(0, 0, `menu-${itemKey}`).setScale(PORTRAIT ? 1.34 : 1.04));
    const meterWidth = PORTRAIT ? 70 : 56;
    bubble.add(this.add.rectangle(-meterWidth / 2, r + (PORTRAIT ? 13 : 11), meterWidth, PORTRAIT ? 9 : 7, 0x3a2830, 0.94).setOrigin(0, 0.5));
    const meter = this.add.rectangle(-meterWidth / 2, r + (PORTRAIT ? 13 : 11), meterWidth, PORTRAIT ? 9 : 7, 0x73e3a2, 1).setOrigin(0, 0.5);
    bubble.add(meter);
    const alertBg = this.add.circle(r - (PORTRAIT ? 2 : 1), -r + (PORTRAIT ? 4 : 3), PORTRAIT ? 16 : 13, 0xff6a4b, 1)
      .setStrokeStyle(3, 0x321015, 1)
      .setVisible(false);
    const alert = this.add.text(r - (PORTRAIT ? 2 : 1), -r + (PORTRAIT ? 4 : 3), "!", {
      fontFamily: "Arial",
      fontSize: PORTRAIT ? "30px" : "24px",
      color: "#fff6dd",
      fontStyle: "bold",
      stroke: "#321015",
      strokeThickness: 3,
    }).setOrigin(0.5).setVisible(false);
    bubble.add(alertBg);
    bubble.add(alert);
    this.updateOrderBubble({ customer, customerBubble: bubble, bubbleMeter: meter, bubbleMeterWidth: meterWidth, bubbleAlertBg: alertBg, bubbleAlert: alert, age: 0 } as Order, false);
    return { bubble, meter, meterWidth, alertBg, alert };
  }

  private updateOrderBubble(order: Order, urgent: boolean) {
    if (!order.customer || !order.customerBubble) return;
    const active = urgent || order === this.selectedOrder;
    order.customerBubble.setPosition(order.customer.x + (PORTRAIT ? 38 : 31), order.customer.y - (PORTRAIT ? 72 : 60));
    order.customerBubble.setAlpha(active ? 1 : 0.82);
    order.customerBubble.setScale(active ? 1.08 + Math.sin(this.elapsed * 14) * 0.08 : 0.86);
    order.customerBubble.setDepth(active ? 36 : 28);
    if (order.customerLine) {
      const station = stations.find((item) => item.id === order.target);
      const color = station?.color ?? 0xffdf6e;
      order.customerLine.clear();
      order.customerLine.setVisible(active && order !== this.selectedOrder);
      if (order !== this.selectedOrder) {
        order.customerLine.lineStyle(urgent ? 5 : 4, color, urgent ? 0.55 : 0.44);
        order.customerLine.lineBetween(order.box.x, order.box.y + (PORTRAIT ? 34 : 28), order.customer.x + (PORTRAIT ? 18 : 14), order.customer.y - (PORTRAIT ? 38 : 30));
      }
      order.customerLine.setAlpha(active ? urgent ? 0.78 + Math.sin(this.elapsed * 16) * 0.18 : 0.74 : 0);
    }
    const patienceLeft = Phaser.Math.Clamp(1 - order.age / ORDER_PATIENCE_SECONDS, 0, 1);
    if (order.bubbleMeter && order.bubbleMeterWidth) {
      order.bubbleMeter.width = order.bubbleMeterWidth * patienceLeft;
      order.bubbleMeter.setFillStyle(order.age > ORDER_URGENT_SECONDS ? 0xff6a4b : order.age > ORDER_WARN_SECONDS ? 0xffdf6e : 0x73e3a2, 1);
    }
    const alertAlpha = 0.72 + Math.sin(this.elapsed * 16) * 0.28;
    order.bubbleAlertBg?.setVisible(urgent).setAlpha(alertAlpha);
    order.bubbleAlert?.setVisible(urgent).setAlpha(alertAlpha);
    if (order.customerTarget) order.customerTarget.setPosition(order.customer.x, order.customer.y + (PORTRAIT ? 8 : 6));
  }

  private deliverToCustomer(order: Order, dish: Phaser.GameObjects.Image) {
    const customer = order.customer;
    if (!customer) {
      this.pickupStack = this.pickupStack.filter((item) => item !== dish);
      dish.destroy();
      order.done = true;
      return;
    }
    this.clearCustomerTarget(order);
    const ring = this.add.ellipse(customer.x, customer.y - (PORTRAIT ? 32 : 24), PORTRAIT ? 88 : 66, PORTRAIT ? 42 : 34, 0x73e3a2, 0.12)
      .setStrokeStyle(5, 0x73e3a2, 0.82)
      .setDepth(27);
    this.tweens.add({ targets: ring, alpha: 0.42, scaleX: 1.16, scaleY: 1.16, duration: 300, yoyo: true, repeat: 2 });
    this.time.delayedCall(220, () => {
      const color = stations.find((station) => station.id === order.target)?.color ?? 0xffdf6e;
      const dishTrail = this.trailDish(dish, color);
      this.tweens.add({
        targets: dish,
        x: customer.x,
        y: customer.y - (PORTRAIT ? 36 : 28),
        scale: PORTRAIT ? 0.58 : 0.46,
        duration: 940,
        ease: "Sine.easeInOut",
        onComplete: () => {
          dishTrail.remove(false);
          this.pickupStack = this.pickupStack.filter((item) => item !== dish);
          ring.destroy();
          this.settleServedDish(dish, customer);
          this.reactCustomer(true, customer.x, customer.y, customer);
          this.tipTrail(customer.x, customer.y);
          this.time.delayedCall(220, () => this.turnoverCustomer(customer));
          order.customerBubble?.destroy();
          order.customerBubble = undefined;
          order.done = true;
        },
      });
    });
  }

  private settleServedDish(dish: Phaser.GameObjects.Image, customer: Phaser.GameObjects.Sprite) {
    dish.setDepth(91);
    this.tweens.add({
      targets: dish,
      x: customer.x + (PORTRAIT ? 26 : 20),
      y: customer.y - (PORTRAIT ? 68 : 54),
      scale: PORTRAIT ? 0.86 : 0.68,
      alpha: 0,
      duration: 780,
      ease: "Sine.easeOut",
      onComplete: () => dish.destroy(),
    });
  }

  private trailDish(dish: Phaser.GameObjects.Image, color: number) {
    return this.time.addEvent({
      delay: 45,
      loop: true,
      callback: () => {
        if (!dish.active) return;
        for (let i = 0; i < 2; i++) {
          const dot = this.add.circle(
            dish.x + Phaser.Math.Between(-12, 12),
            dish.y + Phaser.Math.Between(-9, 9),
            PORTRAIT ? 8 : 6,
            color,
            0.58,
          ).setStrokeStyle(2, 0xfff1c0, 0.38).setDepth(89);
          this.tweens.add({
            targets: dot,
            y: dot.y + (PORTRAIT ? 20 : 14),
            scale: 0.15,
            alpha: 0,
            duration: 360,
            ease: "Sine.easeOut",
            onComplete: () => dot.destroy(),
          });
        }
      },
    });
  }

  private reactCustomer(ok: boolean, x: number, y: number, picked?: Phaser.GameObjects.Sprite) {
    if (!this.customers.length) return;
    const customer = picked ?? this.customers[this.customerCursor++ % this.customers.length];
    customer.setTint(ok ? 0x73e3a2 : 0xff8b76);
    this.tweens.add({
      targets: customer,
      x: ok ? customer.x : customer.x + 18,
      angle: ok ? -8 : 8,
      scale: PORTRAIT ? 3.55 : 3,
      duration: 120,
      yoyo: true,
      repeat: ok ? 0 : 2,
      onComplete: () => {
        customer.angle = 0;
        customer.setScale(customer.getData("baseScale") as number);
        customer.setTint(customer.getData("baseTint") as number);
      },
    });
    const pop = this.add.container(x, y - (PORTRAIT ? 96 : 76)).setDepth(92).setName(ok ? "Happy" : "Upset");
    pop.add([
      this.add.circle(0, 0, PORTRAIT ? 30 : 24, ok ? 0x73e3a2 : 0xff6a4b, 0.94).setStrokeStyle(4, 0xfff1c0, 0.9),
      this.add.image(0, 0, ok ? "ok" : "bad").setScale(PORTRAIT ? 2.1 : 1.7),
    ]);
    this.tweens.add({ targets: pop, scale: 1.12, y: pop.y - (PORTRAIT ? 38 : 30), alpha: 0, delay: 180, duration: 980, ease: "Back.easeOut", onComplete: () => pop.destroy() });
    for (let i = 0; i < 4; i++) {
      const dot = this.add.circle(x, y - (PORTRAIT ? 74 : 58), PORTRAIT ? 7 : 5, ok ? 0x73e3a2 : 0xff6a4b, 0.9).setDepth(91);
      this.tweens.add({
        targets: dot,
        x: x + Phaser.Math.Between(-34, 34),
        y: y - (PORTRAIT ? 120 : 94) + Phaser.Math.Between(-16, 16),
        alpha: 0,
        scale: 0.2,
        duration: 620,
        ease: "Sine.easeOut",
        onComplete: () => dot.destroy(),
      });
    }
  }

  private turnoverCustomer(customer: Phaser.GameObjects.Sprite) {
    const baseScale = customer.getData("baseScale") as number;
    const baseY = customer.getData("seatY") as number;
    const shadow = customer.getData("shadow") as Phaser.GameObjects.Ellipse | undefined;
    const left = customer.x < W / 2;
    const exitX = left ? -80 : W + 80;
    const entryX = left ? W + 80 : -80;
    this.stopCustomerIdleMotion(customer);
    customer.setData("away", true);
    if (shadow) this.tweens.add({
      targets: shadow,
      alpha: 0.06,
      x: exitX,
      y: baseY + (PORTRAIT ? 96 : 74),
      duration: 380,
      ease: "Sine.easeIn",
      onComplete: () => shadow.setPosition(entryX, baseY + (PORTRAIT ? 88 : 68)).setAlpha(0.08),
    });
    this.tweens.add({
      targets: customer,
      alpha: 0.18,
      x: exitX,
      y: baseY + (PORTRAIT ? 54 : 40),
      scale: baseScale * 0.72,
      duration: 380,
      ease: "Sine.easeIn",
      onComplete: () => {
        customer.setPosition(entryX, baseY + (PORTRAIT ? 46 : 34));
        customer.setData("favorite", menu[Phaser.Math.Between(0, menu.length - 1)][2]);
        this.time.delayedCall(420, () => {
          this.enterCustomer(customer);
        });
      },
    });
  }

  private startJam() {
    this.jam = true;
    this.jamAt = this.elapsed + Phaser.Math.FloatBetween(10, 16);
    this.heat += 18;
    this.say("Espresso steam leak");
    this.showIncidentCue("STEAM LEAK", "REPAIR ESPRESSO");
    const s = stations.find((station) => station.id === "espresso")!;
    this.smoke = this.add.container(s.x, s.y - (PORTRAIT ? 155 : 140)).setDepth(40);
    const badge = this.add.text(-13, -42, "!", { fontFamily: "Arial", fontSize: "64px", color: "#ffdf6e", fontStyle: "bold" });
    this.smoke.add(badge);
    for (let i = 0; i < 8; i++) {
      const puff = this.add.circle(Phaser.Math.Between(-50, 50), Phaser.Math.Between(-20, 40), Phaser.Math.Between(16, 32), 0xd9d0c4, 0.45);
      this.smoke.add(puff);
      this.tweens.add({ targets: puff, y: puff.y - 80, alpha: 0.05, duration: 950, yoyo: true, repeat: -1, delay: i * 100 });
    }
  }

  private updateRushWaves() {
    const nextWaveAt = [16, 30][this.rushWave];
    if (!nextWaveAt || this.elapsed < nextWaveAt) return;
    this.rushWave += 1;
    const before = this.orders.length;
    for (let i = 0; i < 3 && this.orders.length < 8; i++) this.spawnOrder();
    const added = this.orders.length - before;
    if (added <= 0) return;
    this.heat = Math.min(100, this.heat + 6);
    this.showIncidentCue("ORDER WAVE", `+${added} TICKETS LIVE`);
    this.sound.play("sndSwitch", { volume: 0.42 });
    this.say("Order wave incoming");
  }

  private showIncidentCue(titleText: string, subText: string) {
    const y = PORTRAIT ? 382 : 360;
    const banner = this.add.rectangle(W / 2, y, PORTRAIT ? 500 : 500, PORTRAIT ? 58 : 66, 0x321015, 0.96)
      .setStrokeStyle(4, 0xff6a4b, 0.9)
      .setDepth(122)
      .setScale(0.9);
    const title = this.add.text(W / 2, y - (PORTRAIT ? 12 : 12), titleText, {
      fontFamily: "Arial",
      fontSize: PORTRAIT ? "28px" : "30px",
      color: "#fff6dd",
      fontStyle: "bold",
      stroke: "#1a090b",
      strokeThickness: 5,
    }).setOrigin(0.5).setDepth(123).setScale(0.9);
    const sub = this.add.text(W / 2, y + (PORTRAIT ? 17 : 19), subText, {
      fontFamily: "Arial",
      fontSize: PORTRAIT ? "16px" : "17px",
      color: "#ffdf6e",
      fontStyle: "bold",
    }).setOrigin(0.5).setDepth(123).setScale(0.9);
    this.cameras.main.shake(180, 0.004);
    this.tweens.add({ targets: [banner, title, sub], scale: 1, duration: 180, ease: "Back.easeOut" });
    this.tweens.add({ targets: [banner, title, sub], alpha: 0, y: y - 36, delay: 900, duration: 320, ease: "Sine.easeIn", onComplete: () => {
      banner.destroy();
      title.destroy();
      sub.destroy();
    } });
  }

  private repair() {
    if (this.isPaused) return;
    if (!this.jam) return this.say("No repair needed");
    if (this.repairing) return this.say("Repairing machine");
    this.repairing = true;
    this.sound.play("sndSwitch", { volume: 0.45 });
    const s = stations.find((station) => station.id === "espresso")!;
    const y = s.y - (PORTRAIT ? 152 : 132);
    const w = PORTRAIT ? 180 : 150;
    const bg = this.add.rectangle(s.x, y, w, 20, 0x101217, 0.9).setStrokeStyle(3, 0xffdf6e, 0.9).setDepth(87);
    const fill = this.add.rectangle(s.x - w / 2 + 4, y, 0, 12, 0x73e3a2, 1).setOrigin(0, 0.5).setDepth(88);
    const label = this.add.text(s.x - w / 2, y - 36, "REPAIR", { fontFamily: "Arial", fontSize: PORTRAIT ? "24px" : "20px", color: "#ffdf6e", fontStyle: "bold" }).setDepth(88);
    this.say("Repairing machine");
    this.tweens.add({
      targets: fill,
      width: w - 8,
      duration: 720,
      ease: "Sine.easeInOut",
      onComplete: () => {
        this.repairing = false;
        this.jam = false;
        this.smoke?.setDepth(92);
        this.tweens.add({ targets: this.smoke, alpha: 0, scale: 0.45, y: this.smoke.y - (PORTRAIT ? 50 : 38), duration: 420, ease: "Sine.easeIn", onComplete: () => this.smoke.destroy() });
        bg.destroy();
        fill.destroy();
        label.destroy();
        this.heat = Math.max(0, this.heat - 22);
        this.satisfaction = Math.min(100, this.satisfaction + 4);
        this.jamAt = this.elapsed + Phaser.Math.FloatBetween(8, 14);
        this.flash(s.x, s.y - (PORTRAIT ? 155 : 140), true);
        this.showRepairRecovered(s.x, s.y - (PORTRAIT ? 88 : 74));
        this.say("Machine recovered");
        this.updateCounters();
      },
    });
  }

  private showRepairRecovered(x: number, y: number) {
    const ring = this.add.ellipse(x, y, PORTRAIT ? 260 : 210, PORTRAIT ? 132 : 104, 0x73e3a2, 0.12)
      .setStrokeStyle(PORTRAIT ? 8 : 6, 0x73e3a2, 0.95)
      .setDepth(91);
    const icon = this.add.image(x, y - (PORTRAIT ? 58 : 46), "ok").setScale(PORTRAIT ? 2.8 : 2.2).setDepth(92);
    this.tweens.add({ targets: ring, alpha: 0, scaleX: 1.22, scaleY: 1.22, duration: 680, ease: "Sine.easeOut", onComplete: () => ring.destroy() });
    this.tweens.add({ targets: icon, y: icon.y - (PORTRAIT ? 38 : 30), alpha: 0, duration: 760, ease: "Back.easeOut", onComplete: () => icon.destroy() });
  }

  private risk() {
    if (this.isPaused) return;
    if (this.riskUsed) return this.say("Turbo already running");
    this.sound.play("sndSwitch", { volume: 0.45 });
    this.riskUsed = true;
    this.heat += 18;
    this.satisfaction -= 6;
    this.showPenaltyCue("Turbo +18 Heat", this.player.x, this.player.y - (PORTRAIT ? 118 : 96), 0xffdf6e);
    this.say("Turbo shift: faster, hotter");
  }

  private showPenaltyCue(name: string, x: number, y: number, color: number) {
    const ring = this.add.ellipse(x, y, PORTRAIT ? 136 : 108, PORTRAIT ? 78 : 62, color, 0.16)
      .setStrokeStyle(PORTRAIT ? 8 : 6, color, 0.92)
      .setDepth(92)
      .setName(name);
    const icon = this.add.image(x, y, "bad").setScale(PORTRAIT ? 2.4 : 1.9).setDepth(93);
    this.tweens.add({ targets: ring, alpha: 0, scaleX: 1.35, scaleY: 1.25, duration: 560, ease: "Sine.easeOut", onComplete: () => ring.destroy() });
    this.tweens.add({ targets: icon, y: y - (PORTRAIT ? 34 : 26), alpha: 0, duration: 620, ease: "Back.easeOut", onComplete: () => icon.destroy() });
    for (let i = 0; i < 5; i++) {
      const dot = this.add.circle(x, y, PORTRAIT ? 7 : 5, color, 0.82).setDepth(91);
      this.tweens.add({
        targets: dot,
        x: x + Phaser.Math.Between(-48, 48),
        y: y + Phaser.Math.Between(-34, 20),
        alpha: 0,
        scale: 0.18,
        duration: 560,
        ease: "Sine.easeOut",
        onComplete: () => dot.destroy(),
      });
    }
  }

  private dropTurboTrail() {
    this.turboTrailCooldown = 0.09;
    const trail = this.add.ellipse(this.player.x, this.player.y + (PORTRAIT ? 18 : 14), PORTRAIT ? 72 : 58, PORTRAIT ? 42 : 34, 0xffdf6e, 0.28)
      .setStrokeStyle(3, 0xfff1c0, 0.45)
      .setDepth(48);
    this.tweens.add({
      targets: trail,
      alpha: 0,
      scaleX: 1.6,
      scaleY: 1.25,
      duration: 420,
      ease: "Sine.easeOut",
      onComplete: () => trail.destroy(),
    });
  }

  private flash(x: number, y: number, ok: boolean) {
    const img = this.add.image(x, y, ok ? "ok" : "bad").setScale(3).setDepth(80);
    this.tweens.add({ targets: img, y: y - 70, alpha: 0, duration: 720, onComplete: () => img.destroy() });
    if (!ok) this.burst(x, y, false);
  }

  private floatText(text: string, x: number, y: number, color: string) {
    const t = this.add.text(x, y, text, { fontFamily: "Arial", fontSize: PORTRAIT ? "34px" : "30px", color, fontStyle: "bold" }).setDepth(90);
    this.tweens.add({ targets: t, y: y - 70, alpha: 0, duration: 760, onComplete: () => t.destroy() });
  }

  private showScoreBadge(points: number, combo: number) {
    const width = combo > 1 ? (PORTRAIT ? 220 : 184) : (PORTRAIT ? 152 : 126);
    const height = PORTRAIT ? 62 : 50;
    const x = Phaser.Math.Clamp(this.scoreBadgeAnchor.x, width / 2 + 14, W - width / 2 - 14);
    const y = Phaser.Math.Clamp(this.scoreBadgeAnchor.y, PORTRAIT ? 390 : 180, PLAY_BOTTOM - (PORTRAIT ? 210 : 130));
    const badge = this.add.container(x, y).setDepth(122).setScale(0.72);
    const bg = this.add.rectangle(0, 0, width, height, 0x17151b, 0.94)
      .setStrokeStyle(4, 0x73e3a2, 0.95)
      .setDepth(121);
    const coin = this.add.circle(-width / 2 + height * 0.48, 0, height * 0.27, 0xffcf4a, 1)
      .setStrokeStyle(3, 0x8b4d1d, 1);
    const text = this.add.text(height * 0.03, 0, combo > 1 ? `+${points}  x${combo}` : `+${points}`, {
      fontFamily: "Arial",
      fontSize: PORTRAIT ? "28px" : "23px",
      color: "#fff6dd",
      fontStyle: "bold",
    }).setOrigin(0.5);
    badge.add([bg, coin, text]);
    this.tweens.add({ targets: badge, scale: 1, y: y - 10, duration: 180, ease: "Back.easeOut" });
    this.tweens.add({ targets: badge, alpha: 0, y: y - 64, delay: 1250, duration: 360, ease: "Sine.easeIn", onComplete: () => {
      badge.destroy();
    } });
  }

  private tipTrail(x: number, y: number) {
    for (let i = 0; i < 5; i++) {
      const coin = this.add.circle(x + Phaser.Math.Between(-18, 18), y - 54 + Phaser.Math.Between(-12, 12), PORTRAIT ? 13 : 10, 0xffcf4a, 1)
        .setStrokeStyle(3, 0x8b4d1d, 1)
        .setDepth(112);
      this.tweens.add({
        targets: coin,
        x: this.statText.x + 62 + i * (PORTRAIT ? 22 : 18),
        y: this.statText.y + 12,
        scale: 0.4,
        alpha: 0,
        duration: 620 + i * 70,
        ease: "Sine.easeInOut",
        onComplete: () => coin.destroy(),
      });
    }
  }

  private burst(x: number, y: number, ok: boolean) {
    const color = ok ? 0xffdf6e : 0xff6a4b;
    for (let i = 0; i < 8; i++) {
      const dot = this.add.circle(x, y, ok ? 7 : 9, color, 0.95).setDepth(91);
      const a = (Math.PI * 2 * i) / 8;
      this.tweens.add({
        targets: dot,
        x: x + Math.cos(a) * (ok ? 78 : 54),
        y: y + Math.sin(a) * (ok ? 42 : 32),
        alpha: 0,
        scale: 0.15,
        duration: ok ? 1200 : 760,
        ease: "Sine.easeOut",
        onComplete: () => dot.destroy(),
      });
    }
  }

  private pickupPoint() {
    return { x: PORTRAIT ? 450 : 960, y: PORTRAIT ? PLAY_BOTTOM - 106 : PLAY_BOTTOM - 62 };
  }

  private addPickupStack(itemKey: string) {
    const pickup = this.pickupPoint();
    const index = this.pickupStack.length;
    const cols = 4;
    const gap = PORTRAIT ? 108 : 124;
    const x = pickup.x - gap * 1.5 + (index % cols) * gap;
    const y = pickup.y - Math.floor(index / cols) * (PORTRAIT ? 46 : 38);
    const glow = this.add.ellipse(x, y, PORTRAIT ? 76 : 64, PORTRAIT ? 34 : 28, 0xffdf6e, 0.32).setDepth(91);
    const icon = this.add.image(x, y, `menu-${itemKey}`).setScale(0.1).setDepth(92);
    this.pickupStack.push(icon);
    this.tweens.add({ targets: icon, scale: PORTRAIT ? 0.68 : 0.56, duration: 180, ease: "Back.easeOut" });
    this.tweens.add({ targets: glow, alpha: 0, scaleX: 1.55, scaleY: 1.55, duration: 1800, ease: "Sine.easeOut", onComplete: () => glow.destroy() });
    return icon;
  }

  private showRouteGuide(x: number, y: number) {
    this.routeGuide ??= this.add.graphics().setDepth(43);
    this.routeTarget?.destroy();
    this.routeTarget = this.add.ellipse(x, y, PORTRAIT ? 112 : 96, PORTRAIT ? 58 : 48, 0xffdf6e, 0.14).setStrokeStyle(6, 0xffdf6e, 0.9).setDepth(44);
    this.tweens.add({ targets: this.routeTarget, alpha: 0.35, scaleX: 1.12, scaleY: 1.12, duration: 420, yoyo: true, repeat: -1 });
    this.updateRouteGuide();
  }

  private showStationTarget(x: number, y: number) {
    this.stationTargetTween?.stop();
    this.stationTarget?.destroy();
    this.stationTarget = this.add.ellipse(x, y + (PORTRAIT ? 26 : 20), PORTRAIT ? 360 : 320, PORTRAIT ? 218 : 178, 0xffdf6e, 0.08)
      .setStrokeStyle(PORTRAIT ? 10 : 8, 0xffdf6e, 0.92)
      .setDepth(42);
    this.stationTargetTween = this.tweens.add({
      targets: this.stationTarget,
      alpha: 0.42,
      scaleX: 1.08,
      scaleY: 1.08,
      duration: 360,
      yoyo: true,
      repeat: -1,
    });
  }

  private showCustomerTarget(order: Order) {
    if (!order.customer) return;
    this.clearCustomerTarget(order);
    order.customerTarget = this.add.ellipse(order.customer.x, order.customer.y + (PORTRAIT ? 8 : 6), PORTRAIT ? 116 : 92, PORTRAIT ? 70 : 54, 0xffdf6e, 0.1)
      .setStrokeStyle(PORTRAIT ? 7 : 5, 0xffdf6e, 0.9)
      .setDepth(24);
    order.customerTargetTween = this.tweens.add({
      targets: order.customerTarget,
      alpha: 0.38,
      scaleX: 1.12,
      scaleY: 1.12,
      duration: 380,
      yoyo: true,
      repeat: -1,
    });
  }

  private clearCustomerTarget(order?: Order) {
    if (!order) return;
    order.customerTargetTween?.stop();
    order.customerTarget?.destroy();
    order.customerTarget = undefined;
    order.customerTargetTween = undefined;
  }

  private updateRouteGuide() {
    if (!this.routeGuide || !this.routeTarget) return;
    this.routeGuide.clear();
    this.routeGuide.lineStyle(PORTRAIT ? 14 : 10, 0x211417, 0.55);
    this.routeGuide.lineBetween(this.player.x, this.player.y - (PORTRAIT ? 54 : 40), this.routeTarget.x, this.routeTarget.y);
    this.routeGuide.lineStyle(PORTRAIT ? 8 : 6, 0xffdf6e, 0.88);
    this.routeGuide.lineBetween(this.player.x, this.player.y - (PORTRAIT ? 54 : 40), this.routeTarget.x, this.routeTarget.y);
    this.routeGuide.fillStyle(0xffdf6e, 0.95);
    for (let i = 1; i <= 3; i++) {
      const t = i / 4;
      this.routeGuide.fillCircle(
        Phaser.Math.Linear(this.player.x, this.routeTarget.x, t),
        Phaser.Math.Linear(this.player.y - (PORTRAIT ? 54 : 40), this.routeTarget.y, t),
        PORTRAIT ? 12 : 9,
      );
    }
  }

  private updateRouteCue() {
    if (!this.routeButton || !this.routeGlow) return;
    const base = PORTRAIT ? 1.36 : 1.65;
    const selected = Boolean(this.selectedOrder && !this.selectedOrder.done && !this.selectedOrder.serving);
    const waiting = this.orders.some((o) => !o.done && !o.serving);
    if (waiting) {
      const pulse = selected ? 1.08 + Math.sin(this.elapsed * 9) * 0.06 : 1.02 + Math.sin(this.elapsed * 7) * 0.04;
      this.routeButton.clearTint().setScale(base * pulse);
      this.routeGlow
        .setVisible(true)
        .setAlpha(selected ? 0.32 + Math.sin(this.elapsed * 9) * 0.12 : 0.24 + Math.sin(this.elapsed * 7) * 0.1)
        .setScale(selected ? 1.16 + Math.sin(this.elapsed * 9) * 0.06 : 1.08 + Math.sin(this.elapsed * 7) * 0.04);
    } else {
      this.routeButton.clearTint().setScale(base);
      this.routeGlow.setVisible(false).setScale(1);
    }
  }

  private updateRepairCue() {
    if (!this.repairButton || !this.repairGlow) return;
    const base = PORTRAIT ? 1.36 : 1.65;
    if (this.jam) {
      const pulse = 1.05 + Math.sin(this.elapsed * 8) * 0.06;
      this.repairButton.clearTint().setScale(base * pulse);
      this.repairGlow.setVisible(true).setAlpha(0.22 + Math.sin(this.elapsed * 8) * 0.1);
      this.repairCallout?.setVisible(true).setAlpha(0.72 + Math.sin(this.elapsed * 8) * 0.2).setScale(1 + Math.sin(this.elapsed * 8) * 0.04);
    } else {
      this.repairButton.setTint(0x9a9a9a).setScale(base * 0.95);
      this.repairGlow.setVisible(false);
      this.repairCallout?.setVisible(false);
    }
  }

  private updateTurboCue() {
    if (!this.turboButton) return;
    const base = PORTRAIT ? 1.36 : 1.65;
    if (this.riskUsed) {
      this.turboButton.setTint(0x777777).setScale(base * 0.92);
      this.turboUsedCallout?.setVisible(true);
      this.turboAura?.setVisible(true)
        .setPosition(this.player.x, this.player.y + (PORTRAIT ? 10 : 8))
        .setAlpha(0.18 + Math.sin(this.elapsed * 10) * 0.08)
        .setScale(1 + Math.sin(this.elapsed * 12) * 0.08);
    } else {
      this.turboButton.clearTint();
      this.turboUsedCallout?.setVisible(false);
      this.turboAura?.setVisible(false);
    }
  }

  private updateStationStatus() {
    this.stationStatus.forEach((meter, id) => {
      const jammed = this.jam && id === "espresso";
      const busy = this.busyStations.has(id);
      const color = jammed ? 0xff6a4b : busy ? 0xffdf6e : 0x73e3a2;
      const ratio = Phaser.Math.Clamp(jammed ? 1 : busy ? 0.72 + Math.sin(this.elapsed * 12) * 0.18 : 0.34 + Math.sin(this.elapsed * 3) * 0.06, 0.2, 1);
      meter.fill.height = meter.maxH * ratio;
      meter.fill.setFillStyle(color, 1);
      meter.light.setFillStyle(color, 1).setScale(jammed ? 1.2 + Math.sin(this.elapsed * 14) * 0.12 : busy ? 1.08 + Math.sin(this.elapsed * 8) * 0.06 : 1);
      meter.glow.setFillStyle(color, jammed ? 0.34 : busy ? 0.24 : 0.12);
      const waiting = this.orders.filter((o) => !o.done && !o.serving && o.target === id);
      const urgent = waiting.some((o) => o.age > ORDER_URGENT_SECONDS);
      meter.demandBadge.setVisible(waiting.length > 0).setScale(urgent ? 1.08 + Math.sin(this.elapsed * 12) * 0.08 : 1);
      meter.demandText.setVisible(waiting.length > 0).setText(`${waiting.length}`).setScale(meter.demandBadge.scaleX);
      meter.demandBadge.setFillStyle(urgent ? 0xff6a4b : color, 0.96);
    });
  }

  private updateHeatOverlay() {
    const heatAlpha = Phaser.Math.Clamp((this.heat - 45) / 150 + (this.jam ? 0.06 : 0), 0, 0.22);
    this.heatOverlay.setAlpha(heatAlpha * (0.86 + Math.sin(this.elapsed * 5) * 0.14));
  }

  private clearRouteGuide() {
    this.routeGuide?.clear();
    this.routeTarget?.destroy();
    this.routeTarget = undefined;
    this.stationTargetTween?.stop();
    this.stationTarget?.destroy();
    this.stationTarget = undefined;
    this.stationTargetTween = undefined;
  }

  private say(text: string) {
    this.toast.setText(text);
  }

  private updateCounters() {
    if (this.isPaused || this.runEnded) return;
    this.satisfaction = Phaser.Math.Clamp(this.satisfaction - this.orders.length * 0.14, 0, 100);
    this.heat = Phaser.Math.Clamp(this.heat + (this.jam ? 1.8 : -0.8), 0, 100);
    const barW = PORTRAIT ? 260 : 330;
    this.satBar.width = barW * (this.satisfaction / 100);
    this.loadBar.width = barW * (this.heat / 100);
    const remaining = Phaser.Math.Clamp((45 - this.elapsed) / 45, 0, 1);
    this.timeBar.width = (PORTRAIT ? 804 : 330) * remaining;
    this.timeBar.setFillStyle(remaining < 0.25 ? 0xff6a4b : remaining < 0.5 ? 0xffdf6e : 0x73e3a2, 1);
    const lastCall = this.elapsed >= 24 || this.missed >= 4 || this.satisfaction < 35;
    this.lastCallText.setVisible(lastCall);
    if (lastCall) {
      this.lastCallText.setAlpha(0.68 + Math.sin(this.elapsed * 10) * 0.28).setScale(1 + Math.sin(this.elapsed * 9) * 0.05);
    }
    this.timeBar.y = (PORTRAIT ? 174 : 160) + (lastCall ? Math.sin(this.elapsed * 30) * 1.2 : 0);
    this.serviceGoalText.setText(`${this.served}/12`).setColor(this.served >= 12 ? "#73e3a2" : "#ffe2a3");
    this.servicePips.forEach((pip, i) => {
      const done = i < this.served;
      const fresh = i === this.served - 1;
      pip.setFillStyle(done ? 0x73e3a2 : 0x3f201c, done ? 1 : 0.95)
        .setAlpha(done ? 1 : 0.82)
        .setScale(fresh ? 1.12 + Math.sin(this.elapsed * 10) * 0.08 : 1);
    });
    this.statText.setText(`Score ${this.score}  Combo ${this.streak}  ${Math.max(0, Math.ceil(45 - this.elapsed))}s`);
    const queueLine = `${this.orders.length} tickets  Served ${this.served}/12  Missed ${this.missed}/6`;
    this.queueText.setText(PORTRAIT ? queueLine : `${queueLine}  ${this.jam ? "Espresso steam leak" : "Stations stable"}`);
  }

  private finishRun(outcome: Outcome) {
    if (this.runEnded) return;
    this.runEnded = true;
    const resultLoad = Math.max(this.heat, this.riskUsed ? 18 : 0);
    this.scene.start("result", {
      score: this.score,
      satisfaction: Math.max(0, Math.round(this.satisfaction)),
      load: Math.round(Phaser.Math.Clamp(resultLoad, 0, 100)),
      riskUsed: this.riskUsed,
      served: this.served,
      missed: this.missed,
      bestCombo: this.bestCombo,
      elapsed: Math.round(this.elapsed),
      outcome,
    } satisfies ResultData);
  }
}

class ResultScene extends Phaser.Scene {
  constructor() {
    super("result");
  }

  create(data: ResultData) {
    (window as unknown as { __CAFE_OPS_RESULT__?: ResultData }).__CAFE_OPS_RESULT__ = data;
    const cleared = data.outcome === "success";
    const stars = data.served >= 12 && data.satisfaction >= 65 ? 3 : data.served >= 8 && data.missed < 6 ? 2 : data.served > 0 || data.satisfaction >= 25 ? 1 : 0;
    const title = cleared && stars >= 3 ? "Rush Cleared" : cleared ? "Shift Complete" : data.outcome === "failure" ? "Cafe Closed Early" : "Partial Service";
    const stampLabel = cleared && stars >= 3 ? "SERVED" : cleared ? "COMPLETE" : "SHIFT END";
    const stampGood = cleared && stars >= 3;
    this.add.rectangle(W / 2, H / 2, W, H, 0x3b2830);
    this.add.tileSprite(W / 2, H / 2, W, H, "cafe", "floor").setAlpha(0.12).setTileScale(PORTRAIT ? 2.2 : 1.65);
    this.add.rectangle(W / 2, H * 0.2, W, PORTRAIT ? 360 : 230, 0x604338, 0.92);

    const receipt = PORTRAIT
      ? { x: 72, y: 120, w: 756, h: 1580 }
      : { x: 430, y: 72, w: 1060, h: 900 };
    this.add.rectangle(receipt.x + receipt.w / 2 + 16, receipt.y + receipt.h / 2 + 18, receipt.w, receipt.h, 0x21171a, 0.45);
    this.add.rectangle(receipt.x + receipt.w / 2, receipt.y + receipt.h / 2, receipt.w, receipt.h, 0xf6ecd4);
    this.add.rectangle(receipt.x + receipt.w / 2, receipt.y + 80, receipt.w, 130, 0xd8894a);
    this.drawReceiptCuts(receipt.x, receipt.y, receipt.w, receipt.h);
    for (let i = 0; i < stars * 14 + 10; i++) {
      const x = receipt.x + Phaser.Math.Between(42, receipt.w - 42);
      const y = receipt.y + Phaser.Math.Between(PORTRAIT ? 185 : 150, PORTRAIT ? 292 : 215);
      const color = [0xffdf6e, 0x73e3a2, 0x48b8d9, 0xff8b76][i % 4];
      this.add.circle(x, y, PORTRAIT ? 7 : 5, color, 0.48);
    }

    this.add.text(receipt.x + 46, receipt.y + 34, "Cafe Ops Receipt", { fontFamily: UI_FONT, fontSize: PORTRAIT ? "40px" : "38px", color: "#2b1b17", fontStyle: "bold" });
    this.add.text(receipt.x + 46, receipt.y + (PORTRAIT ? 158 : 154), title, { fontFamily: UI_FONT, fontSize: PORTRAIT ? "52px" : "48px", color: "#2b1b17", fontStyle: "bold" });
    const stampX = receipt.x + receipt.w - (PORTRAIT ? 170 : 178);
    const stampY = receipt.y + (PORTRAIT ? 270 : 205);
    this.add.rectangle(stampX, stampY, PORTRAIT ? 220 : 210, PORTRAIT ? 68 : 58, stampGood ? 0x73e3a2 : 0xffdf6e, 0.2)
      .setStrokeStyle(5, stampGood ? 0x2d8f5c : 0x8b4d1d)
      .setAngle(-8);
    this.add.text(stampX - (PORTRAIT ? 82 : 78), stampY - (PORTRAIT ? 20 : 18), stampLabel, {
      fontFamily: UI_FONT,
      fontSize: PORTRAIT ? "31px" : "28px",
      color: stampGood ? "#1c5a3d" : "#8b4d1d",
      fontStyle: "bold",
    }).setAngle(-8);
    for (let i = 0; i < 3; i++) {
      this.drawResultStar(receipt.x + 82 + i * 72, receipt.y + (PORTRAIT ? 268 : 250), i < stars);
    }

    const rowY = receipt.y + (PORTRAIT ? 330 : 300);
    const rows = [
      ["Score", `${data.score}`],
      ["Tickets served", `${data.served}/12`],
      ["Missed tickets", `${data.missed}/6`],
      ["Best combo", `${data.bestCombo}`],
      ["Guest mood", `${data.satisfaction}%`],
      ["Machine heat", `${data.load}%`],
      ["Turbo shift", data.riskUsed ? "used" : "unused"],
    ];
    rows.forEach(([label, value], i) => {
      const y = rowY + i * (PORTRAIT ? 72 : 56);
      const valueX = PORTRAIT ? receipt.x + receipt.w - 250 : receipt.x + 420;
      this.add.text(receipt.x + 58, y, label, { fontFamily: UI_FONT, fontSize: PORTRAIT ? "31px" : "27px", color: "#2b1b17", fontStyle: "bold" });
      this.add.text(valueX, y, value, { fontFamily: "Arial", fontSize: PORTRAIT ? "31px" : "27px", color: "#2b1b17", fontStyle: "bold" });
    });
    this.drawResultBar(receipt.x + 58, rowY + (PORTRAIT ? 545 : 422), PORTRAIT ? 520 : 360, "Mood", data.satisfaction, 0x73e3a2);
    this.drawResultBar(receipt.x + 58, rowY + (PORTRAIT ? 610 : 478), PORTRAIT ? 520 : 360, "Heat", data.load, 0xff8b76);

    const icons = ["latte", "croissant", "donut", "tea"];
    icons.forEach((icon, i) => {
      const x = receipt.x + receipt.w - (PORTRAIT ? 255 : 260) + i * (PORTRAIT ? 62 : 58);
      const y = receipt.y + (PORTRAIT ? 90 : 88);
      this.drawResultMenuBadge(x, y, icon);
    });

    const mapX = PORTRAIT ? receipt.x + 48 : receipt.x + 520;
    const mapY = receipt.y + (PORTRAIT ? 1000 : 300);
    const mapW = PORTRAIT ? receipt.w - 96 : 480;
    const mapH = PORTRAIT ? 360 : 390;
    this.add.rectangle(mapX + mapW / 2, mapY + mapH / 2 + 34, mapW, mapH, 0x24191a, 0.94)
      .setStrokeStyle(5, 0xe6bf76, 0.9);
    this.add.text(mapX + 22, mapY + 48, "OCP decoder", { fontFamily: UI_FONT, fontSize: PORTRAIT ? "35px" : "30px", color: "#ffe2a3", fontStyle: "bold" });
    const lines = [
      "Zone -> Namespace",
      "Ticket -> Pod",
      "Menu line -> Service",
      "Pickup rail -> Route",
      "Mood/Heat -> Metrics",
      "Wave/leak -> Event",
      "Turbo shift -> Risk",
    ];
    lines.forEach((line, i) => {
      this.add.text(mapX + 30, mapY + 116 + i * (PORTRAIT ? 40 : 42), line, { fontFamily: UI_FONT, fontSize: PORTRAIT ? "24px" : "21px", color: "#fff6dd" });
    });

    const btnX = PORTRAIT ? receipt.x + receipt.w / 2 : receipt.x + receipt.w - 230;
    const btnY = PORTRAIT ? receipt.y + receipt.h - 128 : receipt.y + receipt.h - 122;
    const replayButton = this.add.image(btnX, btnY, "uiResultButton")
      .setDisplaySize(PORTRAIT ? 420 : 320, 72)
      .setInteractive({ useHandCursor: true });
    this.add.image(btnX - (PORTRAIT ? 144 : 108), btnY, "uiRepeat").setDisplaySize(PORTRAIT ? 46 : 42, PORTRAIT ? 46 : 42);
    this.add.text(btnX - (PORTRAIT ? 88 : 70), btnY - 20, "Run again", { fontFamily: UI_FONT, fontSize: PORTRAIT ? "31px" : "28px", color: "#2b1b17", fontStyle: "bold" });
    this.add.text(receipt.x + 46, receipt.y + receipt.h - 46, "Cafe art: Hyperspace Games (CC-BY 3.0). Other assets: CC0 Kenney/Karsiori.", {
      fontFamily: "Arial",
      fontSize: PORTRAIT ? "15px" : "16px",
      color: "#6d5b46",
      wordWrap: { width: receipt.w - 92 },
    });
    replayButton.on("pointerdown", () => replayButton.setScale(0.96));
    replayButton.on("pointerup", () => replayButton.setScale(1));
    replayButton.on("pointerout", () => replayButton.setScale(1));
    replayButton.on("pointerdown", () => {
      window.history.replaceState(null, "", window.location.pathname);
      this.scene.start("cafe");
    });
  }

  private drawResultStar(x: number, y: number, lit: boolean) {
    this.add.image(x, y, lit ? "uiStarLit" : "uiStarDim").setScale(PORTRAIT ? 0.72 : 0.62);
  }

  private drawReceiptCuts(x: number, y: number, w: number, h: number) {
    const g = this.add.graphics();
    const step = PORTRAIT ? 34 : 42;
    const r = PORTRAIT ? 5 : 7;
    g.fillStyle(0x3b2830, 0.82);
    for (let cx = x + step / 2; cx < x + w; cx += step) {
      g.fillCircle(cx, y, r);
      g.fillCircle(cx, y + h, r);
    }
    g.lineStyle(3, 0xd8c8aa, 0.72);
    g.strokeLineShape(new Phaser.Geom.Line(x + 26, y + h - (PORTRAIT ? 82 : 72), x + w - 26, y + h - (PORTRAIT ? 82 : 72)));
  }

  private drawResultBar(x: number, y: number, w: number, label: string, value: number, color: number) {
    const clamped = Phaser.Math.Clamp(value, 0, 100);
    this.add.text(x, y - 34, label, { fontFamily: UI_FONT, fontSize: PORTRAIT ? "25px" : "22px", color: "#2b1b17", fontStyle: "bold" });
    this.add.rectangle(x, y, w, 24, 0xd8c8aa).setOrigin(0, 0.5);
    this.add.rectangle(x, y, w * (clamped / 100), 24, color).setOrigin(0, 0.5);
    this.add.text(x + w + 22, y - 17, `${clamped}%`, { fontFamily: "Arial", fontSize: PORTRAIT ? "23px" : "21px", color: "#2b1b17", fontStyle: "bold" });
  }

  private drawResultMenuBadge(x: number, y: number, icon: string) {
    this.add.circle(x, y, PORTRAIT ? 29 : 26, 0xf6ecd4, 0.96).setStrokeStyle(4, 0x8b4d1d, 1);
    this.add.image(x, y, `menu-${icon}`).setScale(PORTRAIT ? 0.95 : 0.8);
  }
}

const startGame = () => {
  new Phaser.Game({
    type: Phaser.CANVAS,
    parent: "app",
    width: W,
    height: H,
    backgroundColor: "#101217",
    pixelArt: true,
    roundPixels: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [
      CafeScene,
      ResultScene,
    ],
  });
};

if (document.fonts) {
  void document.fonts.load(`16px ${UI_FONT}`).catch(() => undefined).finally(startGame);
} else {
  startGame();
}
