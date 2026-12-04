// v2.00 맵 에셋 인계 팩 v2 연결(dokdo-assets/2.0)
//  · 땅: 통합 규칙 4계열 × 47변형(N1 E2 S4 W8 NE16 SE32 SW64 NW128, 대각선은 두 직교가 이어질 때만 — raw_mask_to_index)
//        순서: 바다 바닥 → 해안(모래) → 바위 → 풀 → 길 → 절벽 벽 → 계단·오르막 모듈 (모두 투명 오버레이로 겹쳐요)
//  · 절벽: 그림(벽 타일·모서리 모듈)과 논리 높이(heights.js)를 따로 둬요. 절벽 칸은 막고, 계단·오르막 모듈로만 층을 오가요.
//  · 계단·오르막: 방향 이름 = 높은 쪽. 가로·세로는 따로 그린 그림(돌려 쓰지 않아요). 낮은 착지 → 높은 착지를 low_to_high_path로 걸어요.
//  · 사람 48×48(발 [24,46]) 보행 [1,0,2,0] 140ms · 건물은 계절별 4장면 문 열기 [0,1,2,3] 110ms
//  · 계절: 네 계절 그림을 다 불러 둔 뒤 한 프레임에서 바꿔요(섞이지 않게). 흰 필터로 겨울을 흉내 내지 않아요.
//  · 그림은 모두 원래 크기(1배) — 화면 확대는 game.js가 정수 배율로 해요. 임의 축척 없음.
import { assetImage } from './assets.js';
import { V2 } from './v2-data.js';
import { TILE_CODES as TC } from './maps.js';

const T = 32;
export const V2ON = true; // v2.01 그림은 받은 맵 에셋 팩(v2)만 — 옛 그림 보기(?old·?ds)는 지웠어요
const A = V2.assets, SEASONS = V2.seasons;
const DIRS = ['down', 'left', 'right', 'up'];

// ── 계절: 다 불러 둔 계절만 보여 줘요 ──
const seasonKeys = s => {
  const out = [V2.base.files[s], V2.cliffWall.files[s], V2.world.files[s], V2.underwater.files[s]];
  for (const f of Object.values(V2.autotiles)) out.push(f.overlay[s]);
  for (const a of Object.values(A)) { if (a.files?.[s]) out.push(a.files[s]); if (a.closed?.[s]) out.push(a.closed[s]); }
  return out;
};
const KEYS = Object.fromEntries(SEASONS.map(s => [s, seasonKeys(s)]));
let shown = null;
export function v2Preload(first) { for (const s of [first, ...SEASONS.filter(x => x !== first)]) if (SEASONS.includes(s)) for (const k of KEYS[s]) assetImage(k); }
export const v2Loaded = s => KEYS[s].every(k => assetImage(k));
export function v2Season(want) {
  if (!V2ON || !SEASONS.includes(want)) return shown;
  if (shown !== want) { if (v2Loaded(want)) { shown = want; terrainCache.clear(); } else for (const k of KEYS[want]) assetImage(k); }
  return shown;
}
export const v2Ready = () => V2ON && shown !== null;
export const v2Shown = () => shown;
const img = key => assetImage(key);
const fileOf = (id, s = shown) => A[id]?.files?.[s];

// ── 그리기 도구: 원래 크기, 정수 자리 ──
function blit(ctx, image, sx, sy, w, h, dx, dy) { if (image) ctx.drawImage(image, sx, sy, w, h, Math.round(dx), Math.round(dy), w, h); }
// 한 장짜리(소품·초상화): 발 기준점(pivot)을 (x, y)에
export function v2Draw(ctx, id, x, y, { frame = 0, season = shown } = {}) {
  const a = A[id]; if (!a) return false; const im = img(a.files[season]); if (!im) return false;
  const [fw, fh] = a.frame_size, cols = a.layout?.columns || Math.max(1, Math.floor(im.width / fw));
  blit(ctx, im, (frame % cols) * fw, Math.floor(frame / cols) * fh, fw, fh, x - a.pivot[0], y - a.pivot[1]); return true;
}

// ── 땅 그리기(지도 한 장 × 계절 하나를 미리 그려 둬요) ──
const terrainCache = new Map();
const BITS = [[0, -1, 1], [1, 0, 2], [0, 1, 4], [-1, 0, 8], [1, -1, 16], [1, 1, 32], [-1, 1, 64], [-1, -1, 128]];
function maskOf(x, y, same) { let m = 0; for (const [dx, dy, b] of BITS) if (same(x + dx, y + dy)) m |= b; return m; }
function paintTerrain(map, s) {
  const H = map.length, W = map[0].length, c = document.createElement('canvas'); c.width = W * T; c.height = H * T;
  const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false;
  const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H, code = (x, y) => inb(x, y) ? map[y][x] : TC.WATER, k = (x, y) => `${x},${y}`;
  const cl = map.cliff, lv = (x, y) => cl?.base.get(k(x, y)) || 0, face = (x, y) => !!cl?.face.has(k(x, y));
  const rock = (x, y) => map.rockTiles?.has(k(x, y));
  const land = (x, y) => { const v = code(x, y); return v !== TC.WATER && v !== TC.DOCK; };
  const isGrass = (x, y) => { const v = code(x, y); return inb(x, y) && (v === TC.GRASS || v === TC.TALL || v === TC.BUILDING) && !face(x, y) && !rock(x, y); };
  const isPath = (x, y) => inb(x, y) && code(x, y) === TC.PATH && !face(x, y);
  const isRock = (x, y) => inb(x, y) && land(x, y) && (rock(x, y) || face(x, y) || !!cl?.rim.has(k(x, y)));
  const base = img(V2.base.files[s]), names = V2.base.names, baseTile = (name, x, y) => { const i = names.indexOf(name); blit(ctx, base, i * T, 0, T, T, x * T, y * T); };
  const over = (fam, x, y, same) => { const f = V2.autotiles[fam], im = img(f.overlay[s]), i = f.raw[maskOf(x, y, same)]; blit(ctx, im, (i % f.columns) * T, Math.floor(i / f.columns) * T, T, T, x * T, y * T); };
  const town = map.def?.island === '울릉도' && map.kind === 'town', linkAt = (x, y) => map.links?.some(l => l.tiles.has(k(x, y)));
  // 1. 바다
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) baseTile('water', x, y);
  // 2. 해안(땅 전체가 모래 바닥, 물가 모양은 47변형)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (land(x, y)) over('shore-water', x, y, (a, b) => !inb(a, b) ? true : land(a, b));
  // 3. 바위(맨바위·절벽 칸·높은 땅 가장자리)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (isRock(x, y)) over('rock-grass', x, y, (a, b) => !inb(a, b) || land(a, b)); // 바위는 땅 끝까지 꽉(풀 테두리 밑에 드러나요)
  // 4. 풀 — 같은 높이끼리만 이어져서 높은 땅 가장자리에 바위 테두리가 드러나요
  // 낮은 쪽 풀은 높은 쪽까지 꽉 채우고(틈 없음), 높은 쪽 풀만 가장자리가 물러나 밑의 바위가 테두리로 보여요
  const up = (a, b, x, y) => lv(a, b) >= lv(x, y) || face(a, b);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (isGrass(x, y)) over('grass-dirt', x, y, (a, b) => !inb(a, b) || ((isGrass(a, b) || isPath(a, b) || code(a, b) === TC.TALL || face(a, b)) && up(a, b, x, y)));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (code(x, y) === TC.TALL && isGrass(x, y)) baseTile('tall-grass', x, y);
  // 5. 길(울릉도 마을은 돌 포장, 그 밖은 흙길 47변형)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (isPath(x, y)) { if (town) baseTile('stone', x, y); else over('path-grass', x, y, (a, b) => !inb(a, b) || ((isPath(a, b) || face(a, b) || map.links?.some(l => l.tiles.has(k(a, b)))) && up(a, b, x, y))); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = code(x, y); if (v === TC.MONUMENT) baseTile('stone', x, y); else if (v === TC.DOCK) baseTile('wood', x, y); }
  for (const g of map.ground || []) if (g.kind === 'pebbles' || g.kind === 'helipad') { const r = g.kind === 'helipad' ? 1 : 0; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) baseTile(g.kind === 'helipad' ? 'stone' : 'gravel', g.x + i, g.y + j); }
  // 6. 절벽 벽: 팩의 cliff_wall_tiles(위·가운데·아래)는 그림이 평평한 판이라 벽으로 읽히지 않아요(보고서에 적음).
  //    그래서 같은 팩의 벽 모듈(cliff-wall-low, 64×64 = 두 칸: 위 풀 턱 + 바위 면)을 줄을 따라 이어 붙이고, 양 끝은 바깥 모서리 모듈.
  //    한 칸짜리 면은 모듈의 한쪽 절반만(잘라서) 써요. 겹친 높이(계단식)는 층마다 풀 턱이 보여요.
  if (cl) for (const key of cl.face) {
    const [x, y] = key.split(',').map(Number); if (face(x - 1, y) && !linkAt(x - 1, y)) continue; if (linkAt(x, y)) continue;
    let len = 0; while (face(x + len, y) && !linkAt(x + len, y)) len++;
    const bottom = (y + 1) * T - 2, mod = (i, last) => len >= 2 && i === 0 && land(x - 1, y) ? 'cliff-outer-left' : len >= 2 && last && land(x + len, y) ? 'cliff-outer-right' : 'cliff-wall-low';
    if (len === 1) { ctx.save(); ctx.beginPath(); ctx.rect(x * T, y * T - T, T, 2 * T); ctx.clip(); v2Draw(ctx, 'cliff-wall-low', (x + 1) * T, bottom, { season: s }); ctx.restore(); continue; }
    for (let i = 0; i < len; i += 2) { const cx = Math.min(i, len - 2); v2Draw(ctx, mod(cx, cx + 2 >= len), (x + cx + 1) * T, bottom, { season: s }); }
  }
  // 7. 계단·오르막(높은 쪽 이름의 독립 원화)
  for (const l of map.links || []) v2Draw(ctx, l.module, l.ox + A[l.module].pivot[0], l.oy + A[l.module].pivot[1], { season: s });
  return c;
}
export function v2Terrain(ctx, map, view) {
  if (!v2Ready()) return false;
  const key = `${map.id}|${shown}`; let c = terrainCache.get(key);
  if (!c || c.map !== map) { c = { map, canvas: paintTerrain(map, shown) }; terrainCache.set(key, c); if (terrainCache.size > 8) terrainCache.delete(terrainCache.keys().next().value); }
  const im = c.canvas, sx = Math.max(0, Math.floor(view.x)), sy = Math.max(0, Math.floor(view.y));
  const w = Math.min(im.width - sx, Math.ceil(view.width) + 2), h = Math.min(im.height - sy, Math.ceil(view.height) + 2);
  if (w > 0 && h > 0) ctx.drawImage(im, sx, sy, w, h, sx, sy, w, h);
  return true;
}

// ── 건물 안(v2.01): 바닥 = 나무(돌바닥 칸은 자갈), 깔개 = 모래색 바닥, 벽 = 돌, 문간 = 흙, 층계 칸 = 돌. 가구는 v2-draw.js(실내 소품)
const ROOM_TILE = { 9: 'stone', 10: 'wood', 11: 'gravel', 12: 'sand', 13: 'dirt', 14: 'stone', 15: 'stone' };
function paintRoom(map, s) {
  const H = map.length, W = map[0].length, c = document.createElement('canvas'); c.width = W * T; c.height = H * T;
  const ctx = c.getContext('2d'), base = img(V2.base.files[s]), names = V2.base.names;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const n = ROOM_TILE[map[y][x]]; if (!n) continue; const i = names.indexOf(n); blit(ctx, base, i * T, 0, T, T, x * T, y * T); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (map[y][x] === 9 && map[y + 1]?.[x] !== 9 && map[y + 1]?.[x] !== 8 && map[y + 1]?.[x] !== undefined) { ctx.fillStyle = 'rgba(20,16,12,.28)'; ctx.fillRect(x * T, (y + 1) * T, T, 4); } // 벽 밑 그늘 한 줄
  return c;
}
export function v2Room(ctx, map, view) { return v2Cached(ctx, map, view, 'room', paintRoom); }
// ── 바닷속(v2.01): 바닥은 깊이에 따라 모래·자갈·바위 + 물빛, 섬 밑동은 underwater_edge_tiles(손으로 놓는 조각), 바위·바다숲·조개는 underwater 소품 ──
function paintSeabed(map, s, layout) {
  const H = map.length, W = map[0].length, c = document.createElement('canvas'); c.width = W * T; c.height = H * T;
  const ctx = c.getContext('2d'), base = img(V2.base.files[s]), names = V2.base.names, uw = img(V2.underwater.files[s]);
  const depth = (x, y) => { let d = 9; for (let r = 1; r <= 6 && d === 9; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (map[y + j]?.[x + i] !== undefined && map[y + j][x + i] !== 0) d = Math.min(d, r); return d; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (map[y][x] !== 0) continue; const d = depth(x, y), n = d <= 1 ? 'sand' : d <= 3 ? 'gravel' : 'rock'; blit(ctx, base, names.indexOf(n) * T, 0, T, T, x * T, y * T); }
  ctx.fillStyle = 'rgba(16,96,118,.42)'; ctx.fillRect(0, 0, c.width, c.height); // 물빛
  const hash = (x, y) => (Math.imul(x * 73 + y * 151, 2654435761) >>> 0) % V2.underwater.count;
  for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) if (map[y][x] === 0 && map[y - 1][x] !== 0) blit(ctx, uw, hash(x, y) * T, 0, T, T, x * T, y * T); // 섬 밑동
  const sorted = [...layout.items].sort((a, b) => a.y - b.y);
  for (const it of sorted) { const id = UW_FOR(it.id); if (id) v2Draw(ctx, id, (it.x + (it.w || 1) / 2) * T, it.y * T + 30, { season: s }); }
  return c;
}
const UW_FOR = id => /cliff_edge/.test(id) ? null : /kelp_tall/.test(id) ? 'underwater-kelp-tall' : /kelp_medium/.test(id) ? 'underwater-kelp-medium' : /kelp_short/.test(id) ? 'underwater-kelp-short' : /algae/.test(id) ? 'underwater-rock-algae'
  : /whelk|snail/.test(id) ? 'underwater-snail-shell' : /pebble/.test(id) ? 'underwater-rock-round' : /arch/.test(id) ? 'underwater-rock-arch' : /cave/.test(id) ? 'underwater-rock-cave' : /pillar|column/.test(id) ? 'underwater-rock-pillar'
  : /reef/.test(id) ? 'underwater-reef-tall' : /platform|slab|flat/.test(id) ? 'underwater-rock-platform' : /rock|basalt|boulder/.test(id) ? 'underwater-rock-low' : /coral/.test(id) ? 'underwater-coral-pair' : /urchin/.test(id) ? 'underwater-urchin-shell' : 'underwater-seagrass';
let seabedLayoutFn = null;
export const setSeabedLayout = f => { seabedLayoutFn = f; };
export function v2Seabed(ctx, map, view) { return v2Cached(ctx, map, view, 'sea', (m, s) => paintSeabed(m, s, seabedLayoutFn ? seabedLayoutFn(m) : { items: [] })); }
function v2Cached(ctx, map, view, tag, paint) {
  if (!v2Ready()) return false;
  const key = `${tag}|${map.id}|${shown}`; let c = terrainCache.get(key);
  if (!c || c.map !== map) { c = { map, canvas: paint(map, shown) }; terrainCache.set(key, c); if (terrainCache.size > 8) terrainCache.delete(terrainCache.keys().next().value); }
  const im = c.canvas, sx = Math.max(0, Math.floor(view.x)), sy = Math.max(0, Math.floor(view.y));
  const w = Math.min(im.width - sx, Math.ceil(view.width) + 2), h = Math.min(im.height - sy, Math.ceil(view.height) + 2);
  if (w > 0 && h > 0) ctx.drawImage(im, sx, sy, w, h, sx, sy, w, h);
  return true;
}

// ── 계단·오르막 잇기(지도를 만들 때 한 번) ──
// heights.js의 계단 칸(절벽 면 F · 높은 땅 가장자리 Rn/Rw/Re)을 줄 단위로 묶고, 줄 가운데에 모듈 하나를 놓아요.
// 모듈 자리 = 낮은 착지 칸 가운데에 low 끝점이 오게. 높은 착지 = high 끝점이 닿는 칸(막혔으면 가까운 같은 높이 빈칸).
// 계단 줄의 칸은 모두 막고(절벽처럼), 착지에서 계단 쪽으로 걸으면 모듈 경로를 따라 올라가요.
const HIGH_FOR = { F: 'north', n: 'south', w: 'east', e: 'west' };
export function v2Links(map, pickModule) {
  const cl = map.cliff; if (!cl?.stairs?.size) return [];
  const k = (x, y) => `${x},${y}`, kind = key => cl.face.has(key) ? 'F' : (cl.rim.get(key) || '').match(/[nwe]/)?.[0] || null;
  const seen = new Set(), runs = [];
  for (const key of cl.stairs) {
    if (seen.has(key)) continue; const t = kind(key); if (!t) continue;
    const [x, y] = key.split(',').map(Number), horiz = t === 'F' || t === 'n', run = [];
    let a = horiz ? x : y; while (cl.stairs.has(horiz ? k(a - 1, y) : k(x, a - 1)) && kind(horiz ? k(a - 1, y) : k(x, a - 1)) === t) a--;
    for (let b = a; cl.stairs.has(horiz ? k(b, y) : k(x, b)) && kind(horiz ? k(b, y) : k(x, b)) === t; b++) { const kk = horiz ? k(b, y) : k(x, b); run.push(kk); seen.add(kk); }
    runs.push({ t, run });
  }
  const lv = (x, y) => cl.base.get(k(x, y)) || 0, open = (x, y) => y >= 0 && x >= 0 && y < map.length && x < map[0].length && map[y][x] !== TC.WATER && map[y][x] !== 5 && !map.solid.has(k(x, y)) && !cl.stairs.has(k(x, y));
  const things = new Set([...(map.parsed?.objects || []).map(o => k(o.x, o.y)), ...map.exits.keys(), ...Object.values(map.spawns || {}).map(p => k(p.x, p.y))]);
  const bodyHits = (low, hi, ox, oy) => { const vert = low[0] === hi[0] || Math.abs(low[0] - hi[0]) <= 1 && Math.abs(low[1] - hi[1]) >= 2;
    for (const key of things) { const [x, y] = key.split(',').map(Number); if (x * T + 16 < ox || y * T + 16 < oy) continue;
      if (vert ? (y > Math.min(low[1], hi[1]) && y < Math.max(low[1], hi[1]) && Math.abs(x - low[0]) <= 1) : (x > Math.min(low[0], hi[0]) && x < Math.max(low[0], hi[0]) && y >= Math.min(low[1], hi[1]) && y <= Math.max(low[1], hi[1]))) return true; }
    return false; };
  const links = [];
  for (const { t, run } of runs) {
    const [mx, my] = run[Math.floor((run.length - 1) / 2)].split(',').map(Number), high = HIGH_FOR[t];
    const module = pickModule(high, map, run), a = A[module], [p0, p1] = a.low_to_high_path, want = t === 'F' ? lv(mx, my - 1) : lv(mx, my); // 높은 쪽 높이
    // 낮은 착지 후보: 세로 모듈은 계단 바로 앞, 가로 모듈은 화면 y가 오르는 만큼 한두 줄 아래까지 찾아요(높은 끝이 실제 높은 땅에 닿게)
    const side = t === 'w' ? -1 : t === 'e' ? 1 : 0, cands = t === 'F' ? [[mx, my + 1]] : t === 'n' ? [[mx, my - 1]] : [0, 1, 2, -1].flatMap(d => [[mx + side, my + d], [mx + 2 * side, my + d]]);
    let pick = null;
    for (const low of cands) {
      if (!open(...low) || lv(...low) >= want) continue;
      const ox = low[0] * T + 16 - p0[0], oy = low[1] * T + 16 - p0[1], hx = ox + p1[0], hy = oy + p1[1];
      let hi = null, bd = 1e9; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const x = Math.floor(hx / T) + i, y = Math.floor(hy / T) + j; if (!open(x, y) || lv(x, y) < want || (x === low[0] && y === low[1])) continue; const d = Math.hypot(x * T + 16 - hx, y * T + 16 - hy); if (d < bd) { bd = d; hi = [x, y]; } }
      if (!hi) continue; if (side && bd > 28) continue; // 가로 모듈: 높은 끝 가까이에 실제 착지가 있어야
      if (bodyHits(low, hi, ox, oy)) continue; // 안내판·비석 같은 물건이 계단 몸통에 들어가면 다른 자리
      pick = { low, ox, oy, hx, hy, hi }; break;
    }
    if (!pick) continue; const { low, ox, oy, hx, hy, hi } = pick;
    // 계단 몸통(두 착지 사이) 칸은 막아요 — 그림 위를 아무렇게나 걷지 않고 모듈 길로만. 착지와 그 너머 평지는 열어 둬요.
    const tiles = new Set(run), [fw, fh] = a.frame_size, vert = !side;
    for (let y = Math.floor(oy / T); y * T + 16 < oy + fh; y++) for (let x = Math.floor(ox / T); x * T + 16 < ox + fw; x++) {
      if (x * T + 16 < ox || y * T + 16 < oy || y < 0 || x < 0 || y >= map.length || x >= map[0].length || map[y][x] === TC.WATER) continue;
      const between = vert ? y > Math.min(low[1], hi[1]) && y < Math.max(low[1], hi[1]) : x > Math.min(low[0], hi[0]) && x < Math.max(low[0], hi[0]) && y >= Math.min(low[1], hi[1]) && y <= Math.max(low[1], hi[1]);
      if (between) tiles.add(k(x, y));
    }
    links.push({ id: links.length, module, high, low: { x: low[0], y: low[1] }, hi: { x: hi[0], y: hi[1] }, ox, oy, tiles,
      pts: [[low[0] * T + 16, low[1] * T + 28], [ox + p0[0], oy + p0[1]], [hx, hy], [hi[0] * T + 16, hi[1] * T + 28]] });
  }
  return links;
}
// 착지 칸에서 (dx, dy)로 걸으려 할 때 오를(내릴) 계단
export function linkFrom(map, x, y, dx, dy) {
  for (const l of map.links || []) {
    const dirIn = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] }[l.high];
    if (l.low.x === x && l.low.y === y && dx === dirIn[0] && dy === dirIn[1]) return { link: l, up: true };
    if (l.hi.x === x && l.hi.y === y && ((dirIn[0] && dx === -dirIn[0]) || (dirIn[1] && dy === -dirIn[1]) || (!dirIn[0] && dy === -dirIn[1]))) return { link: l, up: false };
  }
  return null;
}
// 오르내리는 동안의 자리(월드 픽셀, 발 기준)
export function linkPoint(l, up, t) {
  const pts = up ? l.pts : [...l.pts].reverse(), seg = []; let total = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); total += d; }
  let r = Math.max(0, Math.min(1, t)) * total;
  for (let i = 0; i < seg.length; i++) { if (r <= seg[i] || i === seg.length - 1) { const u = seg[i] ? r / seg[i] : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u]; } r -= seg[i]; }
  return pts.at(-1);
}
export const linkLength = l => { let s = 0; for (let i = 1; i < l.pts.length; i++) s += Math.hypot(l.pts[i][0] - l.pts[i - 1][0], l.pts[i][1] - l.pts[i - 1][1]); return s; };
export const linkFacing = (l, up) => ({ north: up ? 'up' : 'down', south: up ? 'down' : 'up', east: up ? 'right' : 'left', west: up ? 'left' : 'right' })[l.high];

// ── 건물(문 4장면) ──
// b.v2 = { id, ox, oy(프레임 왼쪽 위, 월드 픽셀), door: { frame, anim, t0 } }
export function v2Building(ctx, b, time) {
  const a = A[b.v2.id], d = b.v2.door; if (!a) return false;
  let f = a.animations.closed_frame;
  if (d?.anim) { const i = Math.floor((time - d.t0) / a.animations.frame_ms), seq = a.animations[d.anim]; f = seq[Math.min(seq.length - 1, Math.max(0, i))]; }
  else if (d?.open) f = a.animations.open_frame;
  return v2Draw(ctx, b.v2.id, b.v2.ox + a.pivot[0], b.v2.oy + a.pivot[1], { frame: f });
}
export const doorDone = (b, time) => { const a = A[b.v2.id], d = b.v2.door; return !d?.anim || time - d.t0 >= a.animations[d.anim].length * a.animations.frame_ms; };

// ── 사람(48×48, 4방향 × 정지·걸음 A·걸음 B) ──
export function v2Person(ctx, id, dir, walking, time, fx, fy, phase = 0) {
  const a = A[id]; if (!a) return false; const row = Math.max(0, DIRS.indexOf(dir));
  const col = walking ? a.animations.walk[Math.floor((time + phase) / a.animations.frame_ms) % a.animations.walk.length] : a.animations.idle[0];
  return v2Draw(ctx, id, Math.round(fx), Math.round(fy), { frame: row * 3 + col });
}
export const V2_ASSETS = A;
// v2.01 결투·이야기 화면에서 바닥 타일 한 칸(이름: grass, water-deep …)과 초상화 일부를 그려요
export function v2Tile(ctx, name, x, y, w = T, h = T) { const b = shown && img(V2.base.files[shown]), i = V2.base.names.indexOf(name); if (!b || i < 0) return false; ctx.drawImage(b, i * T, 0, T, T, x, y, w, h); return true; }
export function v2Portrait(ctx, id, crop, dx, dy, dw, dh) { const a = A[id], im = a && img(a.files[shown || 'spring']); if (!im) return false; ctx.drawImage(im, ...crop, dx, dy, dw, dh); return true; }
