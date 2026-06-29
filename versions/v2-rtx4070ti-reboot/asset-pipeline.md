# Asset Pipeline

RTX 4070 Ti 환경의 목적은 더 많은 도형을 그리는 것이 아니라, 실제 게임 에셋 제작 루프를 빠르게 돌리는 것이다.

## Toolchain

권장 도구:

- Blender: 장기/소품/맵을 저폴리 3D로 잡고 2D 스프라이트로 렌더링
- Krita 또는 Photoshop: 페인트오버와 UI/FX 정리
- Aseprite 또는 Pixel Composer: 스프라이트 시트, 간단 루프 애니메이션
- TexturePacker: Phaser/Pixi용 atlas 생성
- Tiled: 놀이동산/키친 맵 배치
- ComfyUI 또는 Stable Diffusion 계열: 컨셉/텍스처/아이콘 초안 생성
- Real-ESRGAN 계열 업스케일러: 최종 배경/스프라이트 보정

## Output Contract

v2 첫 작업은 코드가 아니라 에셋 팩이다.

```text
apps/aiops-arcade-v2/public/assets/immune/
  backgrounds/
    immune-stage-01.png
  atlases/
    immune-characters.png
    immune-characters.json
    immune-organs.png
    immune-organs.json
    immune-fx.png
    immune-fx.json
  ui/
    hud-frame.png
    objective-arrow.png
    language-toggle.png
  audio/
    click.wav
    correct.wav
    damage.wav
    recover.wav
```

## Art Direction

`Immune Ops`는 흉측한 해부도가 아니다.

- 밝은 모바일 게임 톤
- 반투명 인체 실루엣
- 장기는 귀엽게 단순화하되 위치는 정확하게
- 혈류는 길 찾기 게임처럼 읽히는 곡선 라인
- 백혈구는 조작하고 싶은 캐릭터
- 감염체는 위험하지만 과하게 징그럽지 않게
- HUD는 게임 UI처럼 작고 선명하게

## Mandatory Asset Checklist

코딩 시작 전 아래가 있어야 한다.

- 1920x1080 기준 대표 게임 화면 1장
- 390x844 모바일 대표 게임 화면 1장
- 백혈구 캐릭터 idle/move/action 스프라이트
- 적혈구/산소 packet loop
- 감염체 idle/attack/hit/death
- 심장/폐/간/위/장/신장/림프절/골수 오브젝트
- 11단계 목표 마커
- 성공/실패/위험 조작 FX
- 결과 화면 UI mock

## Rejection Rules

아래 중 하나라도 해당하면 구현으로 넘어가지 않는다.

- 장기가 동그라미/타원 몇 개처럼 보인다.
- 혈류가 그냥 선 몇 개처럼 보인다.
- 배경이 추상 네트워크처럼 보인다.
- 캐릭터가 조작하고 싶은 대상처럼 보이지 않는다.
- 정지 화면만 봤을 때 폰게임이 아니라 발표자료처럼 보인다.

