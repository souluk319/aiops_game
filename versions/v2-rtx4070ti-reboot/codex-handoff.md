# Codex Handoff Prompt

아래 프롬프트를 다음 PC의 Codex에게 그대로 전달한다.

```text
PLEASE IMPLEMENT OCP Scenario Arcade v2.

You are not continuing the old canvas prototype.
Create a new app under apps/aiops-arcade-v2.

Primary objective:
Build a mobile-quality arcade game, not an education dashboard.
The first shippable mode is Immune Ops. Park Rescue and Kitchen Rush remain required modes, but Immune Ops must define the art/gameplay bar first.

Non-negotiable failures from v1:
- Do not use abstract node/line diagrams as the main game.
- Do not use grid, circuit, dashboard, card, console, or slide-like visuals.
- Do not draw the world with primitive canvas circles and rectangles.
- Do not expose OCP terms during live play.
- Do not ship a skeleton first screen.

Environment:
- Assume the target PC has RTX 4070 Ti.
- Use it for asset generation, paintover, upscaling, sprite iteration, or Blender render loops.
- Prefer real sprite atlases, illustrated backgrounds, animated FX, and engine-native motion.

Engine:
- Use Phaser 3 + TypeScript + Vite unless there is a strong reason not to.
- Use texture atlases and scene objects.
- Canvas immediate-mode drawing is allowed only for debug overlays or small FX.

Game:
- The player controls a white blood cell / immune drone.
- Red blood cell and oxygen flow represents service traffic.
- Infection, blockage, toxins, and inflammation represent operational incidents.
- The body must read as a body immediately: heart, lungs, liver, stomach, intestine, kidneys, lymph nodes, bone marrow, blood vessels.
- The heart must be anatomically plausible: center-left from the body's perspective, not randomly on the right.
- The game must be understandable without knowing OCP.

Scenario:
Implement the same 11-step OCP/AIOps scenario:
1 Events/Alerts
2 Logs
3 Metrics
4 ConfigMap
5 Secret/Certificate
6 Source/Build/Image
7 Deployment/Rollout
8 Vector DB/RAG
9 Model Serving
10 Guardrails/Policy
11 Route/Service verification

During play, map these to world objects:
1 lung infection alarm
2 lymph trace
3 heartbeat/oxygen metrics
4 liver metabolic rule
5 kidney filter key
6 bone marrow production
7 blood flow rollout
8 immune memory
9 thymus response test
10 airway guard
11 clean heartbeat canary

Quality gate:
Before implementing gameplay, produce or collect a representative 1920x1080 and 390x844 visual target.
Do not proceed if the still image looks like a diagram, prototype, or presentation.
After implementation, run build/check and capture first screen, mid-run, success result, failure result.
```

