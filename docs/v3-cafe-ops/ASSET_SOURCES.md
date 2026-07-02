# Cafe Ops v3 Asset Sources

This project uses a free-first asset path. Do not push the user toward paid packs.

## Decision

Default production path:

1. Use locally downloaded free/open assets with recorded licenses.
2. Compose one coherent pixel-art cafe scene from those assets.
3. Paint over or recolor only where style matching is needed.
4. Reject any asset that cannot pass commercial-use review.

Paid packs are not part of the plan unless the user explicitly asks for them later.

## Acquired Local Sources

The current free-vetted assets are stored under:

- `assets/source/free-vetted/archives/`
- `assets/source/free-vetted/extracted/`
- `assets/source/free-vetted/raw/`

Primary usable sources:

- Kenney Food Kit: 200 CC0 food/kitchen models, useful for menu/order icons and rendered props.
- Kenney UI Pack: 430+ CC0 UI sprites, fonts, and UI sounds.
- OpenGameArt Cafe and Tea Shop Pixel Art: CC-BY 3.0 cafe/interior pieces for cafe composition.
- Puny Characters: CC0 8-direction pixel characters for staff/customer bases.
- Hero character sprite sheet: CC0 top-down walk/idle sprite sheet.
- Julia sprite sheets: CC0 top-down character with coffee-drinking animation.
- RGS square characters: CC0 separated 8-direction animated top-down character frames.
- Karsiori Free Pixel Art Bar and Cafe Items Pack: CC0 cafe props, espresso machines, cups, drinks, and blender sprites.
- Karsiori Free Pixel Art Food Pack: CC0 cafe food and drink menu sprites.
- KayKit Restaurant Bits: CC0 low-poly restaurant prop source for later 2D render-downs or a future 3D branch.

## Web Sources To Continue Searching

Use these only after checking each individual asset page license:

- https://itch.io/game-assets/assets-cc0/tag-top-down
- https://itch.io/game-assets/free/tag-cafe
- https://itch.io/game-assets/free/tag-food/tag-pixel-art
- https://opengameart.org/

## Use Rules

- CC0 assets can ship without attribution, but keep optional credit records anyway.
- CC-BY assets can ship only with attribution in `docs/v3-cafe-ops/FREE_ASSET_LEDGER.md`.
- "Free download" is not enough. The asset must allow commercial game use.
- Do not mix styles blindly. Pixel art runtime should use pixel art characters, cafe pieces, and UI at consistent scale.
- 3D food models must be rendered or converted into 2D icons before Phaser runtime use.

## Rejected Shortcut

Do not generate circles, rectangles, card rows, dashboard panels, or abstract placeholders and call them final game assets.
