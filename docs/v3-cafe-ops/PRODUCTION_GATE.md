# Cafe Ops v3 Production Gate

## Goal

Create one mobile game that looks like a real casual management game and maps cleanly to OCP operations.

## Gate 0: Theme

The game is a busy cafe operations simulator.

Approved visual surface:

- warm, polished cafe interior
- many visual menu items
- moving baristas, cups, customers, machines
- clear counter lanes and pickup flow
- lively incidents such as queue spike, machine jam, wrong recipe, rush hour

Rejected visual surface:

- medical anatomy
- generic dashboards
- card-list gameplay
- placeholder geometric characters
- prototype art described as final

## Gate 1: Key Art

Implementation may start only after one approved 16:9 gameplay key frame exists.

The key frame must show:

- at least 3 cafe zones
- at least 12 visible menu items
- at least 8 simultaneous order/cup/customer instances
- one visible incident
- mobile HUD placement with no dashboard feel

## Gate 2: Runtime Assets

Required before gameplay implementation:

- cafe background, 1920x1080
- cafe background, 390x844 crop
- barista/player sprite sheet: idle, move, prepare, repair, serve, hit
- customer sprite set
- cup/order sprite set, at least 12 menu variants
- machine sprite set: espresso, cold bar, bakery, pickup
- incident FX: smoke, spill, queue surge, sparkle, repair
- HUD kit: health/load bars, pause, abilities, order queue

## Gate 3: Runtime Slice

The first playable build is a complete short cafe shift, not a 20-second demo:

1. Phaser boots straight into the cafe scene.
2. The run can complete 12 served tickets.
3. Espresso, cold bar, bakery, and pickup are visible physical stations.
4. Player routing sends orders to stations with visible prep and delivery motion.
5. Wrong actions apply visible mood/load loss without blocking input.
6. RUSH gives immediate speed benefit and leaves a visible result heat cost.
7. Espresso jam requires repair and shows smoke, cue, progress, and recovery.
8. Pause freezes timers and tweens; replay starts a clean run.
9. Success, failure, and RUSH-used success result paths are browser verified.
10. Result maps actions to OCP terms; live play stays in cafe language.

If the first 3 seconds do not look like a mobile game, stop and fix art.

## Gate 4: Expansion Hold

Do not add Park, Kitchen, more scenarios, or new systems until the current Cafe Ops shift passes:

- `npm run check`
- `npm run build`
- screenshot review at 390x844, 1280x720, and 1920x1080
- no OCP/OpenShift/AIOps terms during live play
