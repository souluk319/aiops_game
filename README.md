# OCP Scenario Arcade

놀이동산, 키친, 인체 세 게임이 같은 11단계 운영 시나리오를 각자 세계관 오브젝트로 실행하는 웹 아케이드 프로젝트.

## v2 Production Reboot

현재 루트 앱은 v1 프로토타입이다. 다음 고품질 제작은 `versions/v2-rtx4070ti-reboot/`의 산출물을 먼저 읽고, 새 폴더 `apps/aiops-arcade-v2/`에서 시작한다.

v2 원칙:

- 기존 Canvas 도형 조립 방식 폐기
- RTX 4070 Ti 환경에서 에셋 제작 루프 우선
- Phaser 3/TypeScript/atlas 기반 엔진 권장
- `Immune Ops`를 폰게임급으로 먼저 완성한 뒤 `Park Rescue`, `Kitchen Rush` 확장
- OCP/AIOps 11단계는 유지하되 플레이 중 기술명사는 숨김

## Play

```bash
npm run dev -- --port 5174
```

- `/?game=immune`
- `/?game=kitchen`
- `/?game=park`

기본 모드는 인체다. 모드 전환은 URL 파라미터와 우상단 작은 메뉴로 처리한다.

## Runtime Rules

- 첫 화면은 전체 화면 canvas 게임이다.
- 놀이동산과 키친은 정식 모드로 유지 개조한다.
- 인체는 심장, 폐, 간, 위, 장, 신장, 혈관, 림프절, 골수를 가진 새 정식 모드다.
- 플레이 중에는 세계관 언어만 보인다.
- OpenShift AI Ops 기술명사는 결과 해설에서만 드러난다.
- 세 모드 모두 같은 11단계 순서를 완주해야 한다.

## Check

```bash
npm run check
npm run build
```
