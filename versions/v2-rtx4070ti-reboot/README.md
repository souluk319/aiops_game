# OCP Scenario Arcade v2: Production Reboot

이 폴더는 기존 프로토타입을 이어 칠하는 곳이 아니다.
다음 PC에서 RTX 4070 Ti와 충분한 에셋 제작 시간을 전제로, 실제 게임처럼 보이고 만져지는 버전을 만들기 위한 고정 산출물이다.

## Hard Reset

- 기존 Canvas 도형 조립 방식은 폐기한다.
- 격자, 추상 선, 노드 퍼즐, 카드형 UI, 콘솔 복제는 금지한다.
- 첫 화면은 반드시 게임 장면이어야 한다.
- 플레이어가 OCP 용어를 몰라도 조작과 목표를 이해해야 한다.
- OCP/AIOps 기술명사는 결과 해설 전까지 숨긴다.
- 11단계 시나리오 순서는 모든 모드에서 불변이다.

## Target

`OCP 교육 게임`이 아니라, 교육은 결과 해설로 숨어 있고 플레이 자체는 폰게임처럼 보이는 운영 아케이드 게임.

우선순위는 다음과 같다.

1. 실제 게임처럼 보이는 아트 디렉션
2. 움직임, 충돌, 이펙트, 사운드가 있는 플레이 감각
3. OCP/AIOps 11단계의 1:1 의미 치환
4. 한국어/영어 완성도
5. 세 모드 확장

## Version Structure

- `production-brief.md`: 실패 원인과 v2 목표
- `asset-pipeline.md`: RTX 4070 Ti 환경에서 에셋을 만드는 방식
- `engine-plan.md`: Phaser/Pixi 기반 구현 구조
- `scenario-contract.md`: 세 모드 공통 11단계 계약
- `quality-gates.md`: 다시는 허접한 화면을 통과시키지 않는 검수 기준
- `codex-handoff.md`: 다음 Codex에게 그대로 붙여 넣을 지시문

## Recommended New Working Folder

다음 PC에서는 이 저장소를 clone한 뒤, 기존 루트에 덧칠하지 말고 새 앱 폴더에서 시작한다.

```bash
git clone https://github.com/souluk319/aiops_game.git
cd aiops_game
mkdir -p apps/aiops-arcade-v2
```

기존 `src/`는 참조와 반면교사로만 사용한다. v2 런타임은 `apps/aiops-arcade-v2`에서 새로 만든다.

