// ─────────────────────────────────────────────────────────────────────────────
// v0.47: 나리분지 초원(kind 'meadow')에서는 김박사가 데려다 놓은 순한 우산몬(setFriends로 받은 목록)이
// 한 마리씩 걸어 다녀요. 검은 기운이 없고, 부딪혀도 결투하지 않고, 말을 걸면 동료로 고를 수 있어요.
// 길 위를 걸어 다니는 야생 우산몬 (v0.43)
//
// 마을에는 야생 우산몬이 나오지 않아요. 마을과 마을 사이의 길(route)에서만, 잔디와 풀숲 위를
// 사나워진 우산몬이 눈에 보이게 걸어 다녀요. 부딪히거나 눌러서 다가가면 결투가 시작돼요.
// 결투가 끝나면(정화·동료·물러나기) 그 우산몬은 사라지고, 잠시 뒤 다른 자리에 새로 나타나요(리젠).
//
//   ROAMER_COUNT  한 길에 동시에 걸어 다니는 수
//   RESPAWN_MS    사라진 뒤 새로 나타나기까지 걸리는 시간(무작위 범위)
//   STEP_MS       한 칸 걷는 시간 · WAIT_MS 한 걸음 쉬는 시간(무작위 범위)
// v0.59: 한 길에 10마리가 걸어 다녀요(전에는 4마리). 리젠 시간은 ‘멈춰 있던 시간(결투·대화·메뉴)’을 뺀 시계로 재요.
//        전에는 결투가 길수록 다음 우산몬이 그만큼 늦게 나와서, 거의 다시 나타나지 않는 것처럼 보였어요.
// ─────────────────────────────────────────────────────────────────────────────
import { MONSTERS, isUnique } from './data.js';
import { blocked } from './world.js';
import { V2_ASSETS as V2A } from './v2.js';

export const ROAMER_COUNT = 10, RESPAWN_MS = [3000, 6000], STEP_MS = 420, WAIT_MS = [700, 2200];
export const FIELD_TILES = new Set([1, 3]); // 1 잔디(평야) · 3 풀숲(들판)
// v0.70 사는 곳: 물고기·바다 생물은 물가 가까운 바다(물속), 갯바위 생물(홍합·바위게·거북손)은 물가 땅, 나머지는 풀밭
// v0.72: 가마우지·아비(79~81)는 물 위에 떠 있는 새(surface) — 물속에는 없어요
const SEA = new Set(Array.from({ length: 33 }, (_, i) => 34 + i)), SHORE = new Set([54, 55, 56]), SURFACE = new Set([79, 80, 81]);
export const habitat = id => SHORE.has(Number(id)) ? 'shore' : SURFACE.has(Number(id)) ? 'surface' : SEA.has(Number(id)) ? 'sea' : 'land';
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], N8 = [...N4, [1, 1], [1, -1], [-1, 1], [-1, -1]];
// 그 사는 곳에 맞는 칸인지(막힘·사람은 따로 봐요)
export function habitatTile(map, x, y, hab) {
  const t = map[y]?.[x]; if (t === undefined) return false;
  if (map.solid?.has(`${x},${y}`)) return false; // v0.74 소파블록·물 위 바위 칸에는 살지 않아요
  if (map.hull?.has(`${x},${y}`)) return false; // v0.87 배 밑 칸에도 살지 않아요(물 위에선 배가 막아요)
  if (map.uwSolid?.has(`${x},${y}`)) return false; // v0.92 바닷속 바위 지형·쉬는 우산몬 칸에도 들어가지 않아요(잠수하면 겹쳐 보여요)
  if (hab === 'deep') return t === 0 && !!map.shallow && !map.shallow.has(`${x},${y}`); // v0.93 바닷속 우산몬: 깊은 물(잠수해야 만나요)
  if ((hab === 'sea' || hab === 'surface') && map.shallow) return t === 0; // v0.71: 얕은 물(걸어서)과 깊은 물(잠수해서) 모두 — 나도 들어가서 만날 수 있어요
  if (hab === 'sea' || hab === 'surface') return t === 0 && N4.some(([a, b]) => { const n = map[y + b]?.[x + a]; return n !== undefined && n !== 0 && !map.solid?.has(`${x + a},${y + b}`); }); // 물가에서 한 칸 안쪽 물(부딪혀 만날 수 있게)
  if (hab === 'shore') return (t === 4 || t === 1 || t === 3) && N8.some(([a, b]) => map[y + b]?.[x + a] === 0);
  return FIELD_TILES.has(t);
}
const DIRS = [[0, -1, 'up'], [0, 1, 'down'], [-1, 0, 'left'], [1, 0, 'right']];

// v0.69 때를 타는 우산몬: 실제 생물이 활동하는 때를 따라 밤에만·낮에만·한 계절에만 길에 나와요.
//   time 'night' | 'day' · season: 그 계절에만 · why: 도감에 보이는 까닭(실제 생물 이야기)
export const WHEN = {
  37: { time: 'night', why: '볼락은 낮에는 바위 그늘에 머물다가 밤에 먹이를 찾아 나와요.' },
  39: { time: 'night', why: '개볼락은 밤에 더 활발하게 움직여요.' },
  52: { time: 'night', why: '참문어는 낮에는 바위 틈에 숨고 밤에 사냥해요.' },
  57: { time: 'night', why: '돌기해삼은 밤에 바닥을 기어 다니며 먹이를 먹어요.' },
  69: { time: 'night', why: '슴새는 낮에는 먼바다에 있다가 밤에 섬의 둥지(굴)로 돌아와요.' },
  97: { time: 'night', why: '호랑지빠귀는 밤에 ‘휘-’ 하고 가늘게 우는 새예요.' },
  27: { time: 'day', why: '무당벌레는 햇볕이 드는 낮에 날아다녀요.' },
  28: { time: 'day', why: '노랑나비는 낮에 꽃을 찾아 날아다녀요.' },
  30: { time: 'day', why: '꽃등에는 낮에 꽃가루와 꿀을 찾아다녀요.' },
  31: { time: 'day', why: '꽃등에는 낮에 꽃가루와 꿀을 찾아다녀요.' },
  33: { time: 'day', why: '무당벌레는 햇볕이 드는 낮에 날아다녀요.' },
  12: { season: 'spring', why: '섬괴불나무는 봄(5월쯤)에 흰 꽃이 펴요.' },
  89: { season: 'spring', time: 'day', why: '후투티는 봄에 찾아오는 여름 철새예요.' },
  10: { season: 'summer', why: '술패랭이꽃은 여름에 분홍 꽃이 펴요.' },
  13: { season: 'summer', why: '참나리는 여름(7~8월)에 주황 꽃이 펴요.' },
  24: { season: 'summer', time: 'day', why: '된장잠자리는 여름에 바다를 건너 날아와요.' },
  1: { season: 'autumn', why: '해국은 가을에 바닷가 바위틈에서 연보라 꽃을 피워요.' },
  99: { season: 'autumn', why: '되새는 가을에 무리 지어 찾아오는 겨울 철새예요.' },
  19: { season: 'winter', why: '동백나무는 추운 겨울에 붉은 꽃을 피워요.' },
  50: { season: 'winter', why: '방어는 겨울에 살이 올라 동해를 따라 내려와요.' },
  98: { season: 'winter', why: '개똥지빠귀는 겨울을 나러 오는 겨울 철새예요.' }
};
const SEASON_KO = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' };
export function whenNote(id) {
  const w = WHEN[id]; if (!w) return '';
  const t = [w.season && `${SEASON_KO[w.season]}에만`, w.time === 'night' ? '밤에만' : w.time === 'day' ? '낮에만' : ''].filter(Boolean).join(' · ');
  return `${t} 길에 나와요. ${w.why}`;
}
export const fitsNow = (id, now) => { const w = WHEN[id]; if (!w || !now) return true; return (!w.season || w.season === now.season) && (!w.time || (w.time === 'night') === !!now.night); };

// 그 길에 나오는 우산몬: 이 장과 다음 장의 야생 우산몬 (전설·스타팅 제외). now({ season, night })를 주면 때가 맞는 것만
export function roamerPool(zone, now = null) {
  const hi = Math.min(6, zone + 1);
  const all = MONSTERS.filter(m => m.stage === 1 && !isUnique(m) && m.zone >= zone && m.zone <= hi).map(m => m.id), fit = all.filter(id => fitsNow(id, now));
  return fit.length ? fit : all;
}

// v0.93 바닷속(잠수)에서 만나는 야생 우산몬: 바다 생물 우산몬(물고기·문어·전복·성게·해삼·불가사리·산호·말미잘·바닷말·독도새우) 가운데
// 이 장 둘레(앞뒤 한 장)의 우산몬. 갯바위 우산몬(홍합·바위게·거북손)은 물가 땅에 살아서 빼요. 때(밤·계절)가 맞는 것만.
const SHORE_ONLY = new Set([54, 55, 56]);
export function deepPool(zone, now = null) {
  const sea = MONSTERS.filter(m => m.stage === 1 && !isUnique(m) && SEA.has(m.id) && !SHORE_ONLY.has(m.id));
  const local = sea.filter(m => Math.abs(m.zone - Math.min(6, zone)) <= 1).map(m => m.id), all = local.length >= 4 ? local : sea.map(m => m.id), fit = all.filter(id => fitsNow(id, now));
  return fit.length ? fit : all;
}
// 깊은 물이 넓을수록 많이(3~8마리)
export const deepCount = map => { if (!map.shallow || map.kind === 'room' || map.kind === 'meadow') return 0; // v0.94 첫 동료를 고르는 초원엔 사나워진 우산몬이 없어요(아직 동료가 없어요)
  let n = 0; for (let y = 0; y < map.length; y++) for (let x = 0; x < map[0].length; x++) if (habitatTile(map, x, y, 'deep')) n++; return n < 20 ? 0 : Math.min(8, Math.max(3, Math.floor(n / 40))); };

// v0.69 마을 사람의 첫인사: 밤이면 밤 이야기, 낮이면 계절 이야기(그때만 나오는 우산몬 귀띔)
const TALK = {
  night: ['벌써 밤이네! 밤에는 볼락이나 참문어처럼 밤에 움직이는 우산몬이 길에 나온대.', '깜깜하지? 밤바다 쪽에서 슴새가 둥지로 돌아오는 소리가 들려.', '밤이 깊었어. 숲길에서 ‘휘-’ 소리가 나면 호랑지빠귀일 거야.'],
  spring: ['봄이 왔어! 후투티가 날아오고, 섬괴불나무 흰 꽃이 피는 철이야.', '따뜻한 봄이야. 이맘때만 볼 수 있는 우산몬을 찾아봐!'],
  summer: ['여름이야! 참나리 주황 꽃이 피고, 된장잠자리가 바다를 건너와.', '햇볕이 뜨겁지? 낮에는 나비랑 꽃등에 우산몬이 많이 보여.'],
  autumn: ['가을이네. 해국이 바닷가 바위틈에 연보라 꽃을 피웠어.', '바람이 선선해졌지? 되새 무리가 찾아오는 철이야.'],
  winter: ['겨울이야, 춥지? 동백꽃이 피고 살 오른 방어가 내려온대.', '눈이 왔네! 개똥지빠귀가 겨울을 나러 왔대.']
};
export function timeTalk(name, season, night) {
  const list = night ? TALK.night : TALK[season] || TALK.summer, h = [...String(name)].reduce((a, c) => a + c.charCodeAt(0), 0);
  return list[h % list.length];
}

const walksHere = map => map.kind === 'route' || map.kind === 'meadow' || !!map.diving; // v0.93 잠수하면 마을 바닷속에도

// ── v2.06 우산몬 배치(보완팩 usan/place.mjs의 plan을 옮겨 왔어요) ───────────────────────────────────────────
//  · 엔진이 먼저 칸을 걸러요(cells): 갈 수 있고(reachable), 막히지 않고, 나무·건물 그림 뒤가 아니고, 길 한가운데·계단·출구가 아닌 칸만.
//  · 길(route): 육상(잔디·풀숲) · 물가 갯바위(54~56) · 수면(79~81)을 나눠요. 34~66번 바다 생물(갯바위 3종 제외)은 잠수 구역(깊은 물)에만.
//  · 길 최대 10마리, 잠수 최대 8마리(깊은 물 넓이 규칙 deepCount). 한 마리·짝·세 마리 무리를 섞고, 같은 종은 동시에 2마리까지.
//  · 아직 안 나온 종을 먼저. 칸이 모자라면 수를 줄여요. 계절·낮밤 조건은 모자라도 풀지 않아요.
//  · 처음 놓을 때 나와 5칸 이상, 문·계단 착지·부두·출입 지점에서 2칸 넘게, 다른 우산몬과 1.8칸 이상. 다시 나올 때(3~6초 뒤)도 내 눈앞·방금 사라진 자리는 피해요.
//  · plan은 이미 있는 무리에서 모자란 수만 돌려줘요(매 프레임 다시 뽑지 않아요). 결과 id = 종 번호, 엔진 uid는 따로.
export const ROUTE_MAX = 10, DIVE_MAX = 8;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function canOccupy(cell, { player, protectedCells = [], taken = [], initial = true }) {
  const { x, y } = cell;
  if (!Number.isInteger(x) || !Number.isInteger(y) || cell.blocked || cell.road || cell.hidden || cell.reachable === false) return false;
  if (player && dist(cell, player) < (initial ? 5 : 1.8)) return false;
  if (protectedCells.some(p => dist(p, cell) <= (p.radius ?? 2))) return false;
  return !taken.some(p => dist(p, cell) < (p.clearance ?? 1.8));
}
// species: [{ id, habitat, active(때를 타는 종) }] — 이미 때·장소에 맞게 거른 후보. existing: [{ id: 종 번호, x, y }]
export function plan({ species, cells, cap, existing = [], player, protectedCells = [], rng = Math.random, initial = true, seen = new Set() }) {
  const want = Math.max(0, cap - existing.length); if (!want || !species.length) return [];
  const counts = new Map(), used = [], result = [];
  for (const a of existing) counts.set(a.id, (counts.get(a.id) || 0) + 1);
  const count = m => counts.get(m.id) || 0;
  const picks = cells.filter(c => species.some(m => m.habitat === c.habitat) && canOccupy(c, { player, protectedCells, taken: existing, initial }));
  const weighted = (items, score) => { if (!items.length) return null; const ws = items.map(score); let v = rng() * ws.reduce((a, b) => a + b, 0); for (let i = 0; i < items.length; i++) { v -= ws[i]; if (v <= 0) return items[i]; } return items.at(-1); };
  let group = 0;
  while (result.length < want) {
    const free = picks.filter(c => !used.some(p => dist(c, p) < 1.8) && species.some(m => m.habitat === c.habitat && count(m) < 2));
    if (!free.length) break;
    const centers = free.filter(c => !used.some(p => dist(c, p) < 4));
    const center = weighted(centers.length ? centers : free, c => { const seenHab = used.some(p => p.habitat === c.habitat); return (seenHab ? 1 : 3) * (c.cover === 'tall' ? 1.6 : 1) * (c.edge ? 1.4 : 1) * Math.min(3, ...used.map(p => dist(c, p) / 3)); });
    const r = rng(), n = Math.min(r < .52 ? 1 : r < .87 ? 2 : 3, want - result.length); group++;
    let first = null;
    for (let j = 0; j < n; j++) {
      const spot = j === 0 ? center : weighted(free.filter(c => c.habitat === center.habitat && dist(c, center) <= 3.25 && !used.some(p => dist(c, p) < 1.8)), () => 1);
      if (!spot) break;
      const options = species.filter(m => m.habitat === spot.habitat && count(m) < 2), fresh = options.filter(m => count(m) === 0), unseen = fresh.filter(m => !seen.has(m.id));
      const mon = (j === 1 && first && count(first) === 1 && rng() < .55) ? first : weighted(unseen.length ? unseen : fresh.length ? fresh : options, m => (m.active ? 2.8 : 1) * (spot.prefer?.includes(m.id) ? 3 : 1));
      if (!mon) break;
      if (!j) first = mon;
      counts.set(mon.id, count(mon) + 1); used.push(spot);
      result.push({ id: mon.id, x: spot.x, y: spot.y, habitat: mon.habitat, group, roamRadius: mon.habitat === 'shore' ? 1 : mon.habitat === 'sea' ? 4 : 2, waitMs: 700 + Math.floor(rng() * 1501) });
    }
  }
  return result;
}
// 후보 종(때가 맞는 것만 — 모자라도 풀지 않아요). 길 = 육상·갯바위·수면, 잠수 = 바다 생물(갯바위 3종 제외)
export function spawnPool(map, now, diving) {
  const zone = map.zone ?? 0, hi = Math.min(6, zone + 1);
  const ids = diving ? MONSTERS.filter(m => m.stage === 1 && !isUnique(m) && SEA.has(m.id) && !SHORE_ONLY.has(m.id)).filter(m => Math.abs(m.zone - Math.min(6, zone)) <= 1).map(m => m.id)
    : MONSTERS.filter(m => m.stage === 1 && !isUnique(m) && m.zone >= zone && m.zone <= hi && habitat(m.id) !== 'sea').map(m => m.id);
  const local = diving && ids.length < 4 ? MONSTERS.filter(m => m.stage === 1 && !isUnique(m) && SEA.has(m.id) && !SHORE_ONLY.has(m.id)).map(m => m.id) : ids; // 잠수: 이 장 둘레에 4종이 안 되면 바다 전체(때는 그대로)
  return local.filter(id => fitsNow(id, now)).map(id => ({ id, habitat: diving ? 'sea' : habitat(id), active: !!WHEN[id] }));
}
// 엔진 쪽 칸 거르기: 갈 수 있는 칸(계단 포함 BFS), 그림 뒤(나무 수관·건물 지붕)·배 밑·벽 안·계단 위·출구는 빼요
export function spawnCells(map, others = [], player = null, diving = false) {
  const H = map.length, W = map[0].length, key = (x, y) => `${x},${y}`;
  const start = player || map.spawns?.a || { x: 0, y: 0 }, reach = new Set([key(Math.round(start.x), Math.round(start.y))]), q = [[Math.round(start.x), Math.round(start.y)]];
  const open = (x, y) => !blocked(map, x, y, [], true);
  for (let h = 0; h < q.length; h++) { const [x, y] = q[h];
    for (const l of map.links || []) { const o = l.low.x === x && l.low.y === y ? l.hi : l.hi.x === x && l.hi.y === y ? l.low : null; if (o && !reach.has(key(o.x, o.y))) { reach.add(key(o.x, o.y)); q.push([o.x, o.y]); } }
    for (const [dx, dy] of N4) { const nx = x + dx, ny = y + dy, k = key(nx, ny); if (!reach.has(k) && open(nx, ny)) { reach.add(k); q.push([nx, ny]); } } }
  const hidden = new Set();
  for (const d of map.decor || []) if (d.kind === 'tree') for (let j = 0; j <= 2; j++) for (let i = -1; i <= 1; i++) hidden.add(key(d.x + i, d.y - j)); // 나무 수관 밑
  for (const b of [...(map.buildings || []), ...(map.structures || [])]) if (b.v2) { const fw = Math.ceil((V2A[b.v2.id]?.frame_size[0] || 0) / 32), fh = Math.ceil((V2A[b.v2.id]?.frame_size[1] || 0) / 32); for (let y = b.y - fh; y <= b.y; y++) for (let x = Math.floor(b.v2.ox / 32); x < Math.floor(b.v2.ox / 32) + fw; x++) hidden.add(key(x, y)); }
  const stairs = new Set([...(map.cliff?.stairs || [])]); for (const l of map.links || []) for (const t of l.tiles) stairs.add(t);
  const occupied = new Set(others.flatMap(n => (n.occupied || [n]).map(p => key(Math.round(p.x), Math.round(p.y)))));
  const edgeOf = (x, y) => N8.some(([a, b]) => { const t = map[y + b]?.[x + a]; return t === 3 || t === 0 || map.rockTiles?.has(key(x + a, y + b)) || (map.decor || []).some(d => d.x === x + a && d.y === y + b && (d.kind === 'tree' || d.kind === 'flower' || d.kind === 'rock')); });
  const out = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = key(x, y); if (map.exits?.has(k) || stairs.has(k) || hidden.has(k) || occupied.has(k)) continue;
    const habs = diving ? (habitatTile(map, x, y, 'deep') ? ['sea'] : []) : ['land', 'shore', 'surface'].filter(h => habitatTile(map, x, y, h));
    if (!habs.length) continue;
    const water = map[y][x] === 0, blk = water ? (map.solid?.has(k) || map.hull?.has(k)) : blocked(map, x, y, [], true);
    for (const h of habs) out.push({ x, y, habitat: h, road: map[y][x] === 2, blocked: !!blk, hidden: false, reachable: diving || reach.has(k), cover: map[y][x] === 3 ? 'tall' : null, edge: edgeOf(x, y) });
  }
  return out;
}
// 지켜야 할 자리(반경 2): 출입 지점·출구·계단 착지·문 앞·부두. NPC 자리와 움직이는 곳은 1.5
export function protectedFor(map, others = []) {
  const out = [];
  for (const p of Object.values(map.spawns || {})) out.push({ x: p.x, y: p.y });
  for (const k of map.exits?.keys() || []) { const [x, y] = k.split(',').map(Number); out.push({ x, y }); }
  for (const l of map.links || []) { out.push({ x: l.low.x, y: l.low.y }); out.push({ x: l.hi.x, y: l.hi.y }); }
  for (const b of [...(map.buildings || []), ...(map.structures || [])]) if (b.portalCol !== undefined) out.push({ x: b.portalCol, y: b.y + 1 });
  for (let y = 0; y < map.length; y++) for (let x = 0; x < map[0].length; x++) if (map[y][x] === 6 && N4.some(([a, b]) => map[y + b]?.[x + a] === 0)) out.push({ x, y }); // 부두(배 대는 곳)
  for (const n of others) { out.push({ x: n.x, y: n.y, radius: 1.5 }); if (n.homeX != null) out.push({ x: n.homeX, y: n.homeY, radius: 1.5 }); }
  return out;
}

export function createRoamers(rng = Math.random, when = () => null) {
  let list = [], mapId = null, nextSpawn = 0, nextDeep = 0, seq = 0, pausedAt = 0, pausedTotal = 0, friends = [], diving = false, deepWant = 0, seen = new Set(), gone = [];
  // 멈춘 시간을 뺀 시계: 결투·대화 중에는 흐르지 않아요
  const T = now => (pausedAt || now) - pausedTotal;
  const between = ([a, b]) => a + rng() * (b - a);
  const near = (a, b, r) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) <= r;
  const isFree = (map, x, y, others, player, self = null, hab = 'land') =>
    habitatTile(map, x, y, hab) && (hab === 'sea' || hab === 'surface' ? !others.some(n => n.x === x && n.y === y) : !blocked(map, x, y, others)) && !map.exits.has(`${x},${y}`) &&
    !list.some(r => r !== self && ((r.x === x && r.y === y) || (r.fromX === x && r.fromY === y && r.moving))) &&
    !(player && ((player.x === x && player.y === y) || (player.toX === x && player.toY === y)));

  // v2.06 plan으로 모자란 수만 놓아요(처음: initial, 다시 나올 때: 내 눈앞·방금 사라진 자리 피하기)
  function fill(map, others, player, now, deep, initial) {
    const mine = list.filter(r => !!r.deep === deep && r.kind === 'wild'), cap = deep ? Math.min(DIVE_MAX, deepWant) : ROUTE_MAX;
    if (mine.length >= cap) return [];
    const species = spawnPool(map, when(), deep); if (!species.length) return [];
    const recent = gone.filter(g => now - g.t < 20000).map(g => ({ x: g.x, y: g.y, radius: 3 }));
    const protect = [...protectedFor(map, others), ...recent];
    const cells = spawnCells(map, others, player, deep).filter(c => !list.some(r => (r.x === c.x && r.y === c.y) || (r.moving && r.fromX === c.x && r.fromY === c.y)));
    const existing = list.filter(r => !!r.deep === deep).map(r => ({ id: r.species, x: r.x, y: r.y }));
    const me = player ? { x: Math.round(player.x), y: Math.round(player.y) } : null;
    const out = plan({ species, cells, cap, existing, player: me, protectedCells: protect, rng, initial: true, seen });
    if (!initial && me) for (let i = out.length - 1; i >= 0; i--) if (dist(out[i], me) < 5) out.splice(i, 1); // 다시 나올 때도 눈앞에서 갑자기 생기지 않게
    const batch = ++seq;
    for (const p of out) {
      const m = MONSTERS.find(m => m.id === p.id); seen.add(p.id);
      list.push({ uid: `${map.id}:${deep ? 'deep' : 'wild'}-${++seq}`, id: 'wild', kind: 'wild', ...(deep ? { deep: true } : {}), species: p.id, name: m.name, x: p.x, y: p.y, fromX: p.x, fromY: p.y, dir: 'down', moving: null, nextMove: now + p.waitMs, bornAt: now, group: `${batch}:${p.group}`, home: { x: p.x, y: p.y }, roam: p.roamRadius });
    }
    return out;
  }
  // 나리분지 첫 동료 후보(김박사가 데려온 30마리): 야생 거르기로 빼지 않고, 간격만(내게서 3칸, 서로 1.8칸 — 자리가 모자라면 간격을 줄여서) 맞춰요
  function spawnFriend(map, others, player, now, id) {
    const find = hab => { const out = []; for (let y = 0; y < map.length; y++) for (let x = 0; x < map[y].length; x++) { if (!isFree(map, x, y, others, player, null, hab)) continue; if (player && near({ x, y }, player, 3)) continue; out.push({ x, y }); } return out; };
    let spots = find(habitat(id)); if (!spots.length) spots = find('land'); // 사는 곳(물가·물속)이 없으면 풀밭(예전과 같아요)
    if (!spots.length) return null;
    const spaced = [1.8, 1.2, 0].map(g => spots.filter(p => !list.some(r => dist(r, p) < g))).find(a => a.length) || spots;
    const p = spaced[Math.floor(rng() * spaced.length)], m = MONSTERS.find(m => m.id === id);
    const r = { uid: `${map.id}:friend-${++seq}`, id: 'friend', kind: 'friend', species: id, name: m.name, x: p.x, y: p.y, fromX: p.x, fromY: p.y, dir: 'down', moving: null, nextMove: now + between(WAIT_MS), bornAt: now };
    list.push(r); return r;
  }
  // 지도가 바뀌면 새로 채워요. 마을·건물 안에서는 아무도 없어요(잠수하면 바닷속만).
  function sync(map, others, player, time) {
    if (map.id === mapId) return;
    const now = T(time);
    mapId = map.id; list = []; gone = []; seen = new Set(); nextSpawn = now + between(RESPAWN_MS); nextDeep = 0; deepWant = deepCount(map);
    if (map.kind === 'route') fill(map, others, player, now, false, true);
    if (map.kind === 'meadow') for (const id of friends) spawnFriend(map, others, player, now, id);
  }

  function update(map, others, player, now, paused) {
    diving = !!map.diving;
    if (!walksHere(map)) { list = []; nextDeep = 0; return; }
    if (paused) { if (!pausedAt) pausedAt = now; return; }
    if (pausedAt) { pausedTotal += now - pausedAt; pausedAt = 0; }
    now = T(now);
    // v0.69 때가 지난 우산몬(밤이 끝난 볼락 등)은 내게서 멀리 있을 때 조용히 떠나요. 빈자리는 지금 때에 맞는 우산몬이 채워요.
    if (map.kind === 'route') { const w = when(); const old = list.filter(r => r.kind === 'wild' && !r.moving && !fitsNow(r.species, w) && !(player && near(r, player, 6))); if (old.length) list = list.filter(r => !old.includes(r)); }
    for (const r of list) {
      if (r.moving && now - r.moving.t0 >= STEP_MS) r.moving = null;
      if (r.moving || now < r.nextMove) continue;
      if (r.deep && !diving) continue; // 물 위에 있을 땐 바닷속 우산몬은 쉬어요
      const order = DIRS.slice().sort(() => rng() - .5), hab = r.deep ? 'deep' : habitat(r.species);
      // 무리 둘레(roam 반경)를 벗어나지 않고, 계단·출구 칸으로 들어가지 않아요. 움직이는 동안 떠난 칸과 갈 칸을 둘 다 차지해요(isFree가 fromX·fromY도 봐요)
      const step = order.find(([dx, dy]) => { const nx = r.x + dx, ny = r.y + dy; if (r.home && Math.hypot(nx - r.home.x, ny - r.home.y) > (r.roam || 2) + .5) return false; if (map.links?.some(l => l.tiles.has(`${nx},${ny}`))) return false; return isFree(map, nx, ny, others, player, r, hab); });
      r.nextMove = now + STEP_MS + between(WAIT_MS);
      if (!step || rng() < .25) continue;                        // 가끔은 제자리에서 두리번
      const [dx, dy, dir] = step;
      r.dir = dir; r.fromX = r.x; r.fromY = r.y; r.x += dx; r.y += dy; r.moving = { t0: now };
    }
    if (map.kind === 'route' && list.filter(r => !r.deep && r.kind === 'wild').length < ROUTE_MAX && now >= nextSpawn) { fill(map, others, player, now, false, false); nextSpawn = now + between(RESPAWN_MS); }
    if (diving && deepWant) { const have = list.filter(r => r.deep).length; // 처음 잠수하면 한꺼번에, 그 뒤엔 결투로 사라진 만큼 잠시 뒤에
      if (!nextDeep) { fill(map, others, player, now, true, true); nextDeep = now + between(RESPAWN_MS); }
      else if (have < Math.min(DIVE_MAX, deepWant) && now >= nextDeep) { fill(map, others, player, now, true, false); nextDeep = now + between(RESPAWN_MS); } }
  }

  // 그릴 위치(칸 사이를 부드럽게)와 함께
  function snapshot(time) {
    const now = T(time);
    return list.filter(r => !r.deep || diving).map(r => {
      const p = r.moving ? Math.min(1, (now - r.moving.t0) / STEP_MS) : 1;
      return { ...r, drawX: r.fromX + (r.x - r.fromX) * p, drawY: r.fromY + (r.y - r.fromY) * p, walking: p < 1 };
    });
  }
  const at = (x, y) => list.find(r => r.x === x && r.y === y && (!r.deep || diving)) || null;
  // 결투가 끝난 우산몬은 사라지고, 잠시 뒤(3~6초, 멈춘 시간 빼고) 다른 자리에 새로 나타나요 — 방금 사라진 자리 둘레는 20초 동안 피해요
  function remove(uid, time = 0) { const now = T(time), r = list.find(r => r.uid === uid); if (r) gone.push({ x: r.x, y: r.y, t: now }); list = list.filter(r => r.uid !== uid); nextSpawn = now + between(RESPAWN_MS); if (r?.deep) nextDeep = now + between(RESPAWN_MS); }
  function reset() { list = []; mapId = null; pausedAt = 0; pausedTotal = 0; gone = []; }
  // 초원의 우산몬 목록(종 번호). 바꾸면 다음 sync 때 새로 놓여요.
  function setFriends(ids) { friends = [...ids]; mapId = null; }
  return { sync, update, snapshot, at, remove, reset, setFriends, get count() { return list.length; }, get list() { return list; } };
}
