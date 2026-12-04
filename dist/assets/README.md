# 독도 탐험대 그림 파일 (v2.01)

게임은 아래 세 폴더의 그림만 써요. 그림을 바꾼 뒤에는 `node scripts/build-offline.mjs`로 한 파일짜리 게임을 다시 만드세요.

## 맵 에셋 팩 v2(+v2.1 추가분) — `scenery/v2/`
- 받은 `dokdo-map-assets-v2` 팩을 `node scripts/import-v2-assets.mjs <팩 폴더>`로 가져와요(그림 + `dist/v2-data.js`).
- 땅·절벽·계단·건물·문·사람·초상화·실내 소품·바닷속 소품·배, 네 계절. 이 밖의 그림(옛 HD-2D·옛 인물·옛 타일)은 v2.01에서 모두 지웠어요.

## 우산몬 — `monsters/`
- `monsters/001.png`~`100.png`: 우산몬 그림(512×512 투명 PNG). 도감·결투·지도에 모두 이 한 장을 써요. `monsters/dots.png`는 지도용 도트.
- `monsters/068-2.png` 등: 전설의 우산몬 변환폼.
- 새로 찍은 도트는 `python scripts/import-dots.py <폴더>`로 넣어요. 원본은 `art/monsters-original/`.

## 실제 사진 (도감 ‘실제 사진 보기’) — `photos/`
- `photos/001.jpg`~`100.jpg`: 실제 생물 사진(크기만 줄였어요). 출처와 이용 조건은 `dist/photo-credits.js`에 있고 도감에서 사진 아래에 보여요.
