# DESIGN.md

## Target

`OCP Scenario Arcade v2`는 세 개의 아케이드 게임으로 AIOps/OCP 장애 대응 흐름을 숨겨서 플레이하게 만든다.
플레이어는 기술 용어를 몰라도 게임을 이해해야 하고, 결과 화면에서만 실제 OCP/AIOps 의미를 본다.

## Games

### Immune Ops

- World: 밝은 인체 내부
- Player: 백혈구/면역 드론
- Traffic: 적혈구와 산소 패킷
- Incidents: 폐 감염, 독소, 혈류 막힘, 염증, 위험 입력
- Objects: 심장, 폐, 간, 위, 장, 신장, 림프절, 골수, 혈관

### Park Rescue

- World: 테마파크 운영 현장
- Player: 정비 드론/운영 요원
- Traffic: 손님 흐름과 놀이기구 운행
- Incidents: 경보등, 정비 기록 누락, 대기열 폭주, 안전 게이트 문제
- Objects: 롤러코스터, 제어실, 테스트 트랙, 안내소, 입장 동선

### Kitchen Rush

- World: 바쁜 주방과 출하 라인
- Player: 주방 구조 드론/셰프 보조
- Traffic: 주문, 재료, 조리 라인
- Incidents: 주문 경고, 소스키 문제, 조리 과열, 검수 실패
- Objects: 주문 벨, 레시피 규칙, 소스키, 재료 제작대, 검수 게이트

## Scenario Contract

| Step | Meaning | Immune Ops | Park Rescue | Kitchen Rush |
| --- | --- | --- | --- | --- |
| 1 | Events/Alerts | 폐 감염 경보 | 코스터 경보등 | 주문 경고 벨 |
| 2 | Logs | 림프 흔적 | 정비 기록 | 주문 흔적 |
| 3 | Metrics | 심박/산소 | 대기열/전력 | 열/대기 |
| 4 | ConfigMap | 간 대사 규칙 | 제어실 운행 규칙 | 레시피 규칙 |
| 5 | Secret/Certificate | 신장 여과 키 | 마스터 키/인증표 | 소스키/위생키 |
| 6 | Source/Build/Image | 골수 면역 재료 | 정비 부품 제작 | 새 조리 재료 |
| 7 | Deployment/Rollout | 혈류 단계 교체 | 테스트 트랙 단계 교체 | 조리 라인 단계 교체 |
| 8 | Vector DB/RAG | 면역 기억 | 안내 기억 보관소 | 레시피 기억 창고 |
| 9 | Model Serving | 흉선 판정 테스트 | 예측 안내소 | 추천/응답 창구 |
| 10 | Guardrails/Policy | 기관지 위험 입력 차단 | 안전 게이트 | 검수 게이트 |
| 11 | Route/Service Verification | 정상 박동 카나리 | 입장 동선 카나리 | 출하 레인 카나리 |

## Art Direction

- 밝은 모바일 액션 게임 톤.
- 2.5D hand-painted/cel-shaded hybrid.
- 장기와 오브젝트는 단순화하되 위치와 기능은 즉시 읽힌다.
- 플레이어 캐릭터는 실루엣만 봐도 조작 대상임을 알아야 한다.
- 위험 요소는 무섭거나 혐오스럽지 않게 표현한다.
- UI는 게임 HUD다. 발표자료, 콘솔, 대시보드처럼 보이면 실패다.

## Asset-First Contract

```text
apps/aiops-arcade-v2/public/assets/
  immune/
    backgrounds/
    atlases/
    ui/
    audio/
  park/
    backgrounds/
    atlases/
    ui/
    audio/
  kitchen/
    backgrounds/
    atlases/
    ui/
    audio/
```

코딩 전 `immune`에 최소한 아래가 있어야 한다.

- 1920x1080 gameplay target
- 390x844 gameplay target
- player idle/move/action/hit
- traffic loops
- enemy idle/attack/hit/death
- organ/object set
- objective markers
- success/failure/damage/recover FX
- result screen mock

## Definition Of Done

- `Immune Ops`는 90초 이하 한 판으로 11단계를 완주한다.
- 실패 조건과 성공 조건이 모두 있다.
- 잘못된 조작은 막지 않고 손해를 만든다.
- 위험 기술은 즉효와 대가를 동시에 가진다.
- 결과 화면은 11단계 OCP/AIOps 매핑을 한국어/영어로 보여준다.
- `npm run build`가 통과한다.
- `npm run check` 또는 문서화된 수동 검증이 남는다.
- 390x844, 1280x720, 1920x1080 스크린샷이 남는다.
