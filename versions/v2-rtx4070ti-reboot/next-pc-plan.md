# Next PC Execution Plan

## 0. Setup

```bash
git clone https://github.com/souluk319/aiops_game.git
cd aiops_game
npm install
mkdir -p apps/aiops-arcade-v2
```

## 1. Asset First

목표: 구현 전 대표 스크린샷 품질을 먼저 확보한다.

- `Immune Ops` 1920x1080 key art/gameplay mock
- `Immune Ops` 390x844 mobile crop
- 백혈구, 적혈구, 감염체, 장기 sprite concept
- HUD와 목표 마커 mock

통과 기준: 이 이미지만 봐도 폰게임처럼 보여야 한다.

## 2. Engine Boot

목표: Phaser 3 + TypeScript + atlas 기반 프로젝트 생성.

- `BootScene`
- `PreloadScene`
- `ImmuneOpsScene`
- `ResultScene`
- i18n 시스템
- scenario reducer
- scoring

## 3. Immune Ops Vertical Slice

목표: 11단계 중 1-3단계가 실제 액션으로 플레이된다.

- 흐르는 적혈구/산소
- 움직이는 백혈구
- 폐 감염 경보
- 림프 흔적 추적
- 심박/산소 수치 확인
- 잘못된 조작 손해
- 위험 기술 1개

## 4. Full 11-Step Run

목표: Immune Ops 한 판 완주.

- 11단계 전부 구현
- 성공/실패 조건
- 결과 화면 OCP 매핑
- 한국어/영어 토글

## 5. Park/Kitchen Expansion

목표: 같은 엔진 구조로 두 모드를 확장.

- `ParkRescueScene`
- `KitchenRushScene`
- 각 모드 고유 에셋과 흐름
- 같은 11단계 매핑

## 6. Verification

반드시 남길 산출물:

- 빌드 로그
- 자동/수동 검증 로그
- 390x844, 1280x720, 1920x1080 스크린샷
- 성공/실패 결과 화면
- `quality-gates.md` 체크 결과

