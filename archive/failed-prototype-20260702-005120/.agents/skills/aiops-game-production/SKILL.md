---
name: aiops-game-production
description: Use for OCP Scenario Arcade v2 production work: designing, asset-planning, implementing, or verifying the three-game mobile arcade project with Immune Ops, Park Rescue, and Kitchen Rush. Trigger when Codex works on game quality, art direction, asset packs, Phaser implementation, Figma boards, scenario mapping, or release-readiness for this repository.
---

# AIOps Game Production

Follow this skill before changing game code, assets, Figma boards, or production docs for OCP Scenario Arcade v2.

## Read First

1. `AGENTS.md`
2. `DESIGN.md`
3. `versions/v2-rtx4070ti-reboot/production-brief.md`
4. `versions/v2-rtx4070ti-reboot/asset-pipeline.md`
5. `versions/v2-rtx4070ti-reboot/quality-gates.md`

## Workflow

1. Identify the active mode: `Immune Ops`, `Park Rescue`, or `Kitchen Rush`.
2. If the task is broad or quality-related, default to `Immune Ops` first.
3. Use browser research for current game, engine, platform, and store-quality references when quality decisions depend on current standards.
4. Use the Figma board for visual targets and review checkpoints: https://www.figma.com/design/rlWbKMn92rsAnBaDpGarHJ
5. Produce or confirm representative 1920x1080 and 390x844 targets before implementing gameplay.
6. Create runtime assets under `apps/aiops-arcade-v2/public/assets/<mode>/`.
7. Implement with Phaser 3 + TypeScript + Vite under `apps/aiops-arcade-v2`.
8. Verify with `npm run build`, then `npm run check` or documented manual screenshots if browser automation is unavailable.

## Non-Negotiables

- Do not continue the v1 primitive Canvas visual style.
- Do not ship abstract node graphs, circuit boards, dashboard screens, cards, or slide-like layouts as gameplay.
- Do not expose OCP/OpenShift/AIOps terms during live play.
- Do not create engine scaffolding before the visual target passes.
- Do not add speculative systems for future modes before `Immune Ops` works.

## Lazy Production Rule

Use the smallest thing that reaches the quality gate.

- Reuse existing scenario contracts.
- Reuse Phaser engine features instead of writing a custom engine.
- Reuse atlas workflows instead of many loose image loads.
- Add dependencies only when they replace meaningful custom code or unlock visible quality.

## Blocker Rule

When Figma, browser, image generation, engine setup, or permissions block the work, state the exact blocker and the exact user action needed. Do not silently switch to a weaker path.
