# Monster Battle 그림·엔진 출처와 라이선스

이 폴더(`apps/assets/`)에 있는 파일의 출처와 라이선스예요. 모두 학교 수업은 물론 상업적으로도 쓸 수 있어요.

## 1. 그림 (몬스터 · 용사 · 배경) — 직접 만든 SVG, CC0 1.0

| 폴더 | 파일 | 내용 |
|---|---|---|
| `monster-battle/monsters/` | `goblin.svg` `wolf.svg` `golem.svg` `skeleton.svg` `spider.svg` `wraith.svg` | 일반 몬스터 6종 |
| `monster-battle/monsters/` | `drake.svg` `giant.svg` `lich.svg` `darklord.svg` | 스테이지 보스 4종 |
| `monster-battle/monsters/` | `raid-dragon.svg` | 반 레이드 보스 「고대 용 아즈라크」 (drake.svg 색 바꿈) |
| `monster-battle/hero/` | `hero-body.svg` `hero-arm.svg` | 용사 (몸 / 칼 든 팔 — 팔은 어깨를 중심으로 돌아가요) |
| `monster-battle/backgrounds/` | `stage1.svg` … `stage8.svg` | 스테이지 배경 8장 (검은 숲 · 달빛 폐허 · 용암 동굴 · 얼어붙은 봉우리 · 저주받은 묘지 · 독안개 늪 · 무너진 성당 · 흑기사의 성채) |

- 만든 곳: 이 저장소의 Monster Battle을 위해 새로 그린 벡터 그림 (다른 게임·캐릭터를 따라 그리지 않았어요)
- 라이선스: **CC0 1.0 Universal (퍼블릭 도메인)** — https://creativecommons.org/publicdomain/zero/1.0/deed.ko
  - 출처 표시 없이 복사·수정·배포·상업적 이용 모두 가능해요.

## 2. 게임 엔진 — Phaser 3.90.0, MIT License

- 파일: `vendor/phaser-3.90.0.min.js` (npm 패키지 `phaser@3.90.0`의 `dist/phaser.min.js` 그대로)
- 만든 곳: Richard Davey, Phaser Studio Inc. — https://phaser.io · https://github.com/phaserjs/phaser
- 라이선스: **MIT License** — 원문은 `vendor/LICENSE-phaser.md` (파일을 함께 배포할 때 이 라이선스 문구를 같이 두면 돼요)
- 쓰는 곳: `monster-battle/stage.js` (전투 무대 배경 · 떠다니는 빛 · 몬스터/용사 애니메이션)

## 3. 소리

- 효과음과 배경음악은 파일 없이 브라우저의 Web Audio로 그 자리에서 만들어요 (`monster-battle.html`의 `Sound`). 따로 라이선스가 필요 없어요.

## 그림 바꾸는 법

- 같은 이름의 SVG 파일로 바꾸면 돼요. 몬스터는 가로·세로가 같은 그림(정사각형)이 잘 맞아요.
- 새 몬스터를 넣으려면 `monsters/`에 SVG를 넣고, `monster-battle.html` 위쪽 설정의 `MONSTERS`/`BOSSES`에 `art: "파일이름"`을 추가하세요.
- 그림을 바꾼 뒤 휴대폰에 옛 그림이 보이면 `sw.js`의 `VERSION` 숫자를 올려 주세요.
