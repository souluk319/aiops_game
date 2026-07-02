# First Build Plan

## One Game

Build `Cafe Ops`, not three games.

## Art Gate

The current playable slice is allowed as a proof-of-motion build. Do not call it final art until one of these is true:

1. A free-vetted cafe art composition is present in `assets/approved/key-art/cafe_ops_key_1920x1080.png`.
2. The source assets used by that composition are recorded in `docs/v3-cafe-ops/FREE_ASSET_LEDGER.md`.

## Minimum Visual Bar

The first frame must show:

- 3 operating zones: espresso, cold bar, bakery.
- at least 12 menu items visible as icons or products.
- at least 8 active pods represented as workers, cups, or orders.
- one incident with visible game feedback.
- no dashboard-first screen.
- no card grid.

## Current Runtime Contract

The active playable build must keep these behaviors working while art improves:

1. Phaser app boots straight into cafe scene.
2. Player controls one moving operator.
3. Orders spawn as customer bubbles, tickets, and dishes, not cards.
4. Espresso, cold bar, bakery, and pickup are physical stations.
5. A normal run can serve 12 tickets and reach success.
6. No-input play reaches failure.
7. Wrong action causes visible customer mood/load loss.
8. RUSH speeds service and keeps heat cost visible in the result.
9. Espresso jam blocks that station until repair completes.
10. Pause freezes timers and tweens; replay starts without stale result data.
11. Result screen reveals OCP mapping after the run only.

## Free Asset Build Path

1. Build the first cafe room from `assets/source/free-vetted/raw/coffeeshopstuff.png`.
2. Use CC0 top-down character sprites for staff and customers.
3. Use Kenney Food Kit renders or extracted 2D previews for visible menu/order objects.
4. Use Kenney UI Pack for HUD bars and buttons.
5. Recolor and scale assets into one pixel-art style before implementing gameplay.

## Stop Conditions

Stop implementation and return to art if:

- first screenshot looks like a prototype.
- the player is a geometric placeholder.
- the main surface reads as dashboard or task board.
- OCP terms appear during live play.
- success, failure, RUSH, repair, pause, or replay regress.
- `npm run check` or `npm run build` fails.
