# Cafe Ops v3 Asset Manifest

Do not implement runtime until these files exist as free-vetted, generated, or approved paintover assets with license records.

## Directory Layout

```text
assets/
  source/
    free-vetted/
      archives/
      extracted/
      raw/
    generated/
  approved/
    backgrounds/
    characters/
    stations/
    menu/
    fx/
    ui/
  atlases/
```

## Required Approved Assets

### Backgrounds

- `assets/approved/backgrounds/cafe_ops_gameplay_1920x1080.png`
- `assets/approved/backgrounds/cafe_ops_gameplay_390x844.png`

### Player

- `assets/approved/characters/barista_operator_sheet.png`
- `assets/approved/characters/barista_operator_sheet.json`

Required animations:

- `idle`
- `move`
- `prepare`
- `repair`
- `serve`
- `mistake`

### Customers

- `assets/approved/characters/customers_sheet.png`
- `assets/approved/characters/customers_sheet.json`

Required states:

- `waiting`
- `happy`
- `impatient`
- `served`

### Stations

- `assets/approved/stations/espresso_machine.png`
- `assets/approved/stations/cold_bar.png`
- `assets/approved/stations/bakery_oven.png`
- `assets/approved/stations/pickup_counter.png`
- `assets/approved/stations/recipe_board.png`
- `assets/approved/stations/ingredient_lock.png`

### Menu Items

- `assets/approved/menu/menu_items_sheet.png`
- `assets/approved/menu/menu_items_sheet.json`

Minimum variants:

- latte
- espresso
- cappuccino
- coffee
- iced coffee
- tea
- smoothie
- sundae
- croissant
- cake
- donut
- sandwich
- cookie
- waffle
- muffin
- pancake
- juice
- seasonal special
- milk and cookies

### FX

- `assets/approved/fx/cafe_ops_fx_sheet.png`
- `assets/approved/fx/cafe_ops_fx_sheet.json`

Required effects:

- steam
- sparkle
- spill
- queue surge
- warning glow
- repair burst
- order complete

### UI

- `assets/approved/ui/cafe_ops_hud_sheet.png`
- `assets/approved/ui/cafe_ops_hud_sheet.json`

Required controls:

- pause
- order queue slot
- load bar
- satisfaction bar
- ability button
- warning badge

## Acceptance Check

The first approved frame must beat this question:

Would this screenshot be believable as a casual mobile cafe operations game before any explanation?

If no, do not write gameplay code.

## Current Free Source Baseline

- `assets/source/free-vetted/raw/coffeeshopstuff.png`
- `assets/source/free-vetted/raw/hero_player.png`
- `assets/source/free-vetted/raw/hero_player_full_animation.png`
- `public/assets/cafe/menu/*.png`
- `public/assets/cafe/audio/*.ogg`
- `assets/source/free-vetted/extracted/kenney_food-kit/`
- `assets/source/free-vetted/extracted/kenney_ui-pack/`
- `assets/source/free-vetted/extracted/karsiori_bar_cafe_items/`
- `assets/source/free-vetted/extracted/karsiori_food_pack/`
- `assets/source/free-vetted/extracted/puny-characters/`
- `assets/source/free-vetted/extracted/sprite-sheets-julia/`
- `assets/source/free-vetted/extracted/square_characters_animated_8_directions_top_down_free_cc0/`
