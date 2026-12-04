// v0.97 걸을 때 지지직거림 · 예전 저화질 바위 정리 · 시야(넓게) · 주변 소리(바람·파도·비·바닷속)와 발소리(눈 저벅저벅)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const dist = new URL('../dist/', import.meta.url), read = f => readFileSync(new URL(f, dist), 'utf8');
const game = read('game.js'), audio = read('audio.js');

// 3) 시야: 가까이·보통·넓게(기본)·아주 넓게 · 3D 카메라 거리와 2D 칸 수에 같이 써요
assert.ok(/const VIEW_ZOOM = \{ near: \.8, normal: 1, wide: 1\.3, wider: 1\.6 \}/.test(game) && /let viewPick = 'normal'/.test(game));
assert.ok(/VIEW_ZOOM\[viewPick\] \|\| 1\)/.test(game) && /id="viewPick"/.test(game) && /rows: Math\.round\(11 \* vz\)/.test(game));

// 4) 주변 소리: 바람·파도(7초 물결)·비·바닷속 · 발소리(눈·풀·모래·돌·나무·물) · 주변 소리 크기 조절
for (const k of ['wind', 'sea', 'surf', 'rain', 'under']) assert.ok(new RegExp(`amb\\.${k}\\.g\\.gain`).test(audio), k);
assert.ok(/case 'snow': for \(let i = 0; i < 4; i\+\+\) hiss/.test(audio), '눈 밟는 소리');
const { STEP_SURFACES } = await import('../dist/audio.js'); for (const s of ['snow', 'grass', 'sand', 'stone', 'wood', 'water']) assert.ok(STEP_SURFACES.includes(s));
assert.ok(/currentSeason\(\) === 'winter' && \[C\.GRASS, C\.TALL, C\.PATH, C\.SAND\]\.includes\(t\)\) return 'snow'/.test(game), '겨울 땅은 눈');
assert.ok(/footstep\(stepSurface\(\)\)/.test(game) && /ambience\(battle \|\| cutscenes\.active\(\)/.test(game) && /id="ambVol"/.test(game));
console.log('PASS v0.97 시야 · 주변 소리와 발소리 (3D·옛 그림 검사는 v2.01에서 지웠어요)');
