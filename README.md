# OCP Scenario Arcade

놀이동산, 키친, 인체 세 게임이 같은 11단계 운영 시나리오를 각자 세계관 오브젝트로 실행하는 웹 아케이드 프로젝트.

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
