# Engine Plan

## Engine Choice

v2는 수작업 Canvas 엔진으로 시작하지 않는다.

권장:

- Phaser 3
- TypeScript
- Vite
- Texture atlas 기반 스프라이트
- Scene 단위 구성
- Camera, tween, particle, input, collision은 엔진 기능 사용

대안:

- PixiJS + custom state machine

Canvas 직접 draw는 디버그 오버레이나 특수 FX에만 제한한다.

## Runtime Layout

```text
apps/aiops-arcade-v2/
  src/
    main.ts
    game/
      BootScene.ts
      PreloadScene.ts
      ImmuneOpsScene.ts
      ParkRescueScene.ts
      KitchenRushScene.ts
      ResultScene.ts
      shared/
        scenario.ts
        scoring.ts
        i18n.ts
        controls.ts
        feedback.ts
    assets/
      manifest.ts
```

## Core Loop

한 판은 90초 이하로 끝난다.

1. 정상 흐름이 움직인다.
2. 장애가 특정 세계관 오브젝트에서 발생한다.
3. 플레이어가 직접 이동해 처리한다.
4. 올바른 처리 순서면 장면이 회복된다.
5. 틀린 처리나 위험 기술은 즉효는 있지만 손해를 만든다.
6. 11단계 완료 또는 붕괴 시 결과 화면으로 간다.
7. 결과 화면에서만 OCP/AIOps 매핑을 보여준다.

## Control Model

모바일 우선.

- Tap/click: 이동 또는 가까운 대상 처리
- Hold: 조사/치료 채널링
- Swipe 또는 drag: 위험 요소 밀어내기
- Bottom ability buttons: 위험 기술, 긴급 방어, 회복 스킬

마우스 십자 커서 금지. 기본은 pointer 또는 커스텀 손/드론 커서.

## Feedback Model

각 단계 완료는 반드시 세 종류의 피드백을 가진다.

- 월드 변화: 흐름이 실제로 좋아짐
- 캐릭터 액션: 플레이어가 뭔가 했다
- UI 변화: 목표/점수/콤보가 짧게 반응

숫자만 바뀌면 실패다.

