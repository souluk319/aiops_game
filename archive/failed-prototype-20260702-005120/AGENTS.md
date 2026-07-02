# AGENTS.md

## Core Rule

- 일차원적으로 생각하지 말것.
- 막히면 우회로 숨지 말고 사용자에게 정확히 무엇을 해결해야 하는지 말한다.
- 이 저장소의 v2 목표는 교육용 데모가 아니라 실제 발매 가능한 모바일급 아케이드 게임이다.

## Product

세 게임은 같은 11단계 AIOps/OCP 시나리오를 서로 다른 세계관으로 플레이한다.

- `Immune Ops`: 인체 내부, 백혈구/면역 드론, 혈류/감염/장기 회복
- `Park Rescue`: 테마파크, 놀이기구/대기열/정비/안전 게이트
- `Kitchen Rush`: 주방, 주문/재료/조리 라인/검수 게이트

우선순위는 `Immune Ops` 완성 후 `Park Rescue`, `Kitchen Rush` 확장이다.

## Work Order

1. `DESIGN.md`와 `.agents/skills/aiops-game-production/SKILL.md`를 먼저 따른다.
2. 대표 플레이 화면 2장, 1920x1080과 390x844, 이 게임처럼 보일 때까지 코드 구현을 시작하지 않는다.
3. 에셋 계약을 먼저 만든다: background, character atlas, organ/object atlas, FX atlas, UI, audio.
4. 그 다음 Phaser 3 + TypeScript + Vite로 `apps/aiops-arcade-v2`를 만든다.
5. `Immune Ops` 1-3단계 세로 슬라이스를 먼저 플레이 가능하게 만든다.
6. 11단계 완주, 성공/실패/결과 화면, 한국어/영어 전환을 끝낸 뒤 다른 두 모드로 확장한다.

## Quality Gates

- 추상 노드/선/격자/회로/대시보드/카드형 교육자료 금지.
- primitive canvas 도형으로 정식 화면을 때우지 않는다.
- 플레이 중 OCP/OpenShift/AI Ops 기술명사는 숨긴다. 결과 화면에서만 매핑한다.
- 첫 3초 안에 플레이어, 정상 흐름, 문제 지점, 첫 목표가 보여야 한다.
- HUD는 작고 선명해야 하며 화면의 20%를 넘기지 않는다.
- 모바일 390x844, 데스크톱 1280x720, 1920x1080에서 화면 겹침이 없어야 한다.
- Figma 보드: https://www.figma.com/design/rlWbKMn92rsAnBaDpGarHJ

## Commands

```bash
npm install
npm run build
npm run check
```

`npm run check`가 Chrome DevTools 문제로 실패하면 숨기지 말고 실패 원인과 수동 검증 대체를 남긴다.

## Dependency Rule

- 새 런타임 의존성은 실제 게임 품질을 직접 올릴 때만 추가한다.
- 엔진은 Phaser 3 우선이다. Unity 전환은 `Immune Ops` 세로 슬라이스 후 판단한다.
- 직접 Canvas 엔진을 새로 만들지 않는다.
