// v2.00 맵 에셋 인계 팩 v2 연결(dokdo-assets/2.0)
//  · 땅: 통합 규칙 4계열 × 47변형(N1 E2 S4 W8 NE16 SE32 SW64 NW128, 대각선은 두 직교가 이어질 때만 — raw_mask_to_index)
//        순서: 바다 바닥 → 해안(모래) → 바위 → 풀 → 길 → 절벽 벽 → 계단·오르막 모듈 (모두 투명 오버레이로 겹쳐요)
//  · 절벽: 그림(벽 타일·모서리 모듈)과 논리 높이(heights.js)를 따로 둬요. 절벽 칸은 막고, 계단·오르막 모듈로만 층을 오가요.
//  · 계단·오르막: 방향 이름 = 높은 쪽. 가로·세로는 따로 그린 그림(돌려 쓰지 않아요). 낮은 착지 → 높은 착지를 low_to_high_path로 걸어요.
//  · 사람 48×48(발 [24,46]) 보행 [1,0,2,0] 140ms · 건물은 계절별 4장면 문 열기 [0,1,2,3] 110ms
//  · 계절: 네 계절 그림을 다 불러 둔 뒤 한 프레임에서 바꿔요(섞이지 않게). 흰 필터로 겨울을 흉내 내지 않아요.
//  · 그림은 모두 원래 크기(1배) — 화면 확대는 game.js가 정수 배율로 해요. 임의 축척 없음.
import { assetImage, devSnap } from './assets.js';
import { V2 } from './v2-data.js';
import { TILE_CODES as TC } from './maps.js';

const T = 32;
export const V2ON = true; // v2.01 그림은 받은 맵 에셋 팩(v2)만 — 옛 그림 보기(?old·?ds)는 지웠어요
const A = V2.assets, SEASONS = V2.seasons, RES = V2.res || 1; // v6: 그림은 월드 좌표의 RES배 해상도(타일 64px = 월드 32)
const DIRS = ['down', 'left', 'right', 'up'];

// ── 계절: 다 불러 둔 계절만 보여 줘요 ──
const seasonKeys = s => {
  const out = [V2.base.files[s], V2.cliffWall?.files[s], V2.underwater?.files[s]].filter(Boolean);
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
// 원본 사각형은 월드 단위로 받아 그림 해상도(r)를 곱하고, 놓는 자리는 월드 단위(1/r 격자에 맞춤)
function blit(ctx, image, sx, sy, w, h, dx, dy, r = RES) { if (!image) return; const [px, py] = devSnap(ctx, dx, dy); ctx.drawImage(image, sx * r, sy * r, w * r, h * r, px, py, w, h); } // v2.06 놓는 자리 = 기기 픽셀(미리 그리는 판은 그림 픽셀)
// 미리 그려 두는 큰 판(땅·방·바닷속)도 그림 해상도로 — 줄였다 키우지 않아요
function sheetCanvas(W, H) { const c = document.createElement('canvas'); c.width = W * T * RES; c.height = H * T * RES; const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.scale(RES, RES); return { c, ctx }; }
// 한 장짜리(소품·초상화): 발 기준점(pivot)을 (x, y)에
export function v2Draw(ctx, id, x, y, { frame = 0, season = shown } = {}) {
  const a = A[id]; if (!a) return false; const im = img(a.files[season]); if (!im) return false;
  const [fw, fh] = a.frame_size, cols = a.layout?.columns || Math.max(1, Math.floor(im.width / (fw * (a.res || RES))));
  const r = a.res || RES; blit(ctx, im, (frame % cols) * fw, Math.floor(frame / cols) * fh, fw, fh, x - a.pivot[0], y - a.pivot[1], r); return true;
}

// ── 땅 그리기(지도 한 장 × 계절 하나를 미리 그려 둬요) ──
const terrainCache = new Map();
const BITS = [[0, -1, 1], [1, 0, 2], [0, 1, 4], [-1, 0, 8], [1, -1, 16], [1, 1, 32], [-1, 1, 64], [-1, -1, 128]];
function maskOf(x, y, same) { let m = 0; for (const [dx, dy, b] of BITS) if (same(x + dx, y + dy)) m |= b; return m; }
function paintTerrain(map, s, layer = 'land') { // v2.02 layer: 'water'(바다 바닥만, 살랑이게 따로) · 'land'(나머지, 물 칸은 투명)
  const H = map.length, W = map[0].length, { c, ctx } = sheetCanvas(W, H);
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
  if (layer === 'water') {
  // 1. 바다
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) baseTile('water', x, y);
    { // v2.02(팩 v2.1 deep-water): 땅에서 4칸 넘게 떨어진 바다는 깊은 물, 경계는 47변형
      const dist = Array.from({ length: H }, () => new Array(W).fill(1e9)), q = [];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (land(x, y)) { dist[y][x] = 0; q.push([x, y]); }
      for (let h = 0; h < q.length; h++) { const [x, y] = q[h]; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = x + i, b = y + j; if (inb(a, b) && dist[b][a] > dist[y][x] + 1) { dist[b][a] = dist[y][x] + 1; q.push([a, b]); } } }
      const deep = (x, y) => !town && (!inb(x, y) || dist[y][x] >= 4); // v2.05 마을 항구 안은 얕은 물만(깊은 물 네모가 항구 안에 생기지 않게)
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (deep(x, y)) over('deep-water', x, y, deep);
    }
    return c;
  }
  // 2. 해안(땅 전체가 모래 바닥, 물가 모양은 47변형)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (land(x, y)) over('shore-water', x, y, (a, b) => !inb(a, b) ? true : land(a, b));
  // 3. 바위(맨바위·절벽 칸·높은 땅 가장자리)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (isRock(x, y)) over('rock-grass', x, y, (a, b) => !inb(a, b) || land(a, b)); // 바위는 땅 끝까지 꽉(풀 테두리 밑에 드러나요)
  // 4. 풀 — 같은 높이끼리만 이어져서 높은 땅 가장자리에 바위 테두리가 드러나요
  // 낮은 쪽 풀은 높은 쪽까지 꽉 채우고(틈 없음), 높은 쪽 풀만 가장자리가 물러나 밑의 바위가 테두리로 보여요
  const up = (a, b, x, y) => lv(a, b) >= lv(x, y) || face(a, b);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (isGrass(x, y)) over('grass-dirt', x, y, (a, b) => !inb(a, b) || ((isGrass(a, b) || isPath(a, b) || code(a, b) === TC.TALL || face(a, b)) && up(a, b, x, y))); // v2.05 마을: 풀밭이 돌 포장과 만나는 곳에 풀 테두리
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (code(x, y) === TC.TALL && isGrass(x, y)) { // v2.06 키 큰 풀 무더기: 가장자리를 점점이 흐트러(네모 칸이 보이지 않게)
    const m = (code(x, y - 1) === TC.TALL ? 1 : 0) | (code(x + 1, y) === TC.TALL ? 2 : 0) | (code(x, y + 1) === TC.TALL ? 4 : 0) | (code(x - 1, y) === TC.TALL ? 8 : 0), v = tallTile(s, m);
    if (v) ctx.drawImage(v, x * T, y * T, T, T); else baseTile('tall-grass', x, y); }
  // v2.06 내륙 길(바다·부두에 닿지 않은 길) 밑에는 잔디를 이어 깔아요 — 길 오버레이의 투명한 가장자리로 모래가 비치지 않게
  const inland = (x, y) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (inb(x + i, y + j) && !land(x + i, y + j)) return false; return true; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (isPath(x, y) && inland(x, y)) over('grass-dirt', x, y, () => true);
  // 5. 길(울릉도 마을은 돌 포장, 그 밖은 흙길 47변형)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (isPath(x, y)) { if (false) baseTile('stone', x, y); else over('path-grass', /* v2.05 마을 길도 흙길(시안처럼) */ x, y, (a, b) => !inb(a, b) || ((isPath(a, b) || face(a, b) || map.links?.some(l => l.tiles.has(k(a, b)))) && up(a, b, x, y))); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = code(x, y); if (v === TC.MONUMENT) baseTile('stone', x, y); else if (v === TC.DOCK) { if (V2.autotiles['dock-quay']) over('dock-quay', x, y, (a, b) => code(a, b) === TC.DOCK || (inb(a, b) && land(a, b))); else baseTile('wood', x, y); } } // v2.07 부두 = 콘크리트 판 + 물 쪽 턱
  for (const g of map.ground || []) if (g.kind === 'pebbles' || g.kind === 'helipad') { const r = g.kind === 'helipad' ? 1 : 0; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) baseTile(g.kind === 'helipad' ? 'stone' : 'gravel', g.x + i, g.y + j); }
  // 6. 절벽 벽(v6 확정 화풍): 울릉도 = 풀 턱, 독도 = 회갈색 화산암 낮은 벽. 원화의 왼쪽 끝·가운데(반복)·오른쪽 끝을 줄 길이만큼 이어요.
  //    벽 면 = 그 칸(한 칸 높이), 위쪽 풀·암반 턱은 윗칸에 걸쳐요. 가운데 조각으로 채운 뒤 양 끝 조각의 바깥쪽 절반을 덮어요.
  if (cl && A['ul-ledge-mid'] && map.def?.island === '울릉도') {
    // v2.06 울릉도 풀 턱: 보완팩 접합 규격(128 그림 = 월드 64×64, 아래 기준 y=62). 가운데·계단·오르막 조각은 양옆 8px이 같아서 64 간격으로 이으면 이음매가 없어요.
    //  줄마다 계단 모듈 자리(ox)를 기준으로 64 간격을 맞추고, 모듈 칸도 끊지 않고 이어 그려요(모듈이 위에 덮여요 — 옆에 초록 홈이 생기지 않게).
    const P = A['ul-ledge-mid'], im = img(P.files[s]);
    for (const key of cl.face) {
      const [x, y] = key.split(',').map(Number); if (face(x - 1, y)) continue;
      let len = 0; while (face(x + len, y)) len++;
      const x0 = x * T, x1 = (x + len) * T, top = (y + 1) * T - P.pivot[1];
      const mod = (map.links || []).find(l => l.high === 'north' && A[l.module]?.joins && l.oy === top && l.ox + 32 > x0 && l.ox + 32 < x1);
      const phase = mod ? mod.ox : x0; let px = phase - Math.ceil((phase - x0) / 64) * 64;
      ctx.save(); ctx.beginPath(); ctx.rect(x0, top - 8, x1 - x0, 80); ctx.clip();
      for (; px < x1; px += 64) if (im) ctx.drawImage(im, 0, 0, 128, 128, px, top, 64, 64);
      ctx.restore();
    }
  } else if (cl) {
    const pre = map.def?.island === '울릉도' ? 'ledge' : 'rockwall';
    const piece = n => { const a = A[`${pre}-${n}`]; return a && { a, im: img(a.files[s]) }; };
    const L = piece('left'), M = piece('mid'), Rt = piece('right');
    for (const key of cl.face) {
      const [x, y] = key.split(',').map(Number); if (face(x - 1, y)) continue; // v2.06 계단 칸에서 벽을 끊지 않아요(모듈 옆 알파 여백 뒤로 벽이 이어져요)
      let len = 0; while (face(x + len, y)) len++;
      if (!M?.im) continue;
      const x0 = x * T, x1 = (x + len) * T, bottom = (y + 1) * T;
      ctx.save(); ctx.beginPath(); ctx.rect(x0, bottom - 3 * T, x1 - x0, 3 * T); ctx.clip();
      const [mw, mh] = M.a.frame_size, trim = Math.round(mw * .1), iw = mw - 2 * trim; // 가운데 조각은 양옆 외곽선을 빼고 안쪽만 이어요
      for (let px = x0; px < x1; px += iw) ctx.drawImage(M.im, trim * RES, 0, iw * RES, mh * RES, px, bottom - mh, iw, mh);
      const cap = (P, left) => { if (!P?.im) return; const [w, h] = P.a.frame_size, cw = Math.min(Math.round(w * .45), Math.ceil((x1 - x0) / 2));
        if (left) ctx.drawImage(P.im, 0, 0, cw * RES, h * RES, x0, bottom - h, cw, h); else ctx.drawImage(P.im, (w - cw) * RES, 0, cw * RES, h * RES, x1 - cw, bottom - h, cw, h); };
      cap(L, true); cap(Rt, false); ctx.restore();
    }
  }
  // 7. 계단·오르막(높은 쪽 이름의 독립 원화)
  for (const l of map.links || []) v2Draw(ctx, l.module, l.ox + A[l.module].pivot[0], l.oy + A[l.module].pivot[1], { season: s });
  return c;
}
const tallCache = new Map();
function tallTile(s, m) {
  const key = `${s}|${m}`; if (tallCache.has(key)) return tallCache.get(key);
  const b = img(V2.base.files[s]), i = V2.base.names.indexOf('tall-grass'); if (!b || i < 0 || typeof document === 'undefined') return null;
  const n = T * RES, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.drawImage(b, i * n, 0, n, n, 0, 0, n, n);
  let d; try { d = g.getImageData(0, 0, n, n); } catch { tallCache.set(key, null); return null; }
  const hh = (x, y) => { let k = Math.imul(x + 88464, 19349663) ^ Math.imul(y - 44, 73856093); k = Math.imul(k ^ k >>> 15, 0x85ebca6b); return (k ^ k >>> 13) >>> 0; };
  for (let y = 0; y < n; y += 2) for (let x = 0; x < n; x += 2) { // 보완팩 scene.cjs와 같은 가장자리 규칙(2px 단위, 이웃이 풀숲이면 가장자리 없음)
    let e = Math.min(m & 8 ? 90 : x, m & 2 ? 90 : n - 2 - x, m & 1 ? 90 : y, m & 4 ? 90 : n - 2 - y);
    // v2.07 바깥 모서리는 크게 둥글게(반지름 24px) — 큰 풀숲이 네모 판처럼 보이지 않게
    const R = 24, cx = !(m & 8) ? R : !(m & 2) ? n - 2 - R : -1, cy = !(m & 1) ? R : !(m & 4) ? n - 2 - R : -1;
    if (cx >= 0 && cy >= 0 && ((cx === R ? x < R : x > cx) && (cy === R ? y < R : y > cy))) e = Math.min(e, R - Math.hypot(x - cx, y - cy));
    if (e <= hh(x >> 2, y >> 2) % 16) for (let j = 0; j < 2; j++) for (let q = 0; q < 2; q++) d.data[((y + j) * n + x + q) * 4 + 3] = 0;
  }
  g.putImageData(d, 0, 0); tallCache.set(key, c); return c;
}
export function v2Terrain(ctx, map, view) {
  if (!v2Ready()) return false;
  const key = `${map.id}|${shown}`; let c = terrainCache.get(key);
  if (!c || c.map !== map) { c = { map, water: paintTerrain(map, shown, 'water'), canvas: paintTerrain(map, shown) }; terrainCache.set(key, c); if (terrainCache.size > 8) terrainCache.delete(terrainCache.keys().next().value); }
  const im = c.canvas, sx = Math.max(0, Math.floor(view.x)), sy = Math.max(0, Math.floor(view.y));
  const w = Math.min(im.width / RES - sx, Math.ceil(view.width) + 2), h = Math.min(im.height / RES - sy, Math.ceil(view.height) + 2);
  if (w > 0 && h > 0) {
    // v2.02 물결: 바다 바닥 층을 2px 안쪽에서 천천히 좌우로(GBA 물 타일이 일렁이듯). 땅 층은 그 위에 그대로
    const t = typeof performance !== 'undefined' ? performance.now() : 0, dx = Math.round(Math.sin(t / 900) * 2), dy = Math.round(Math.sin(t / 1300 + 1) * 1);
    const put = (src, ox, oy) => ctx.drawImage(src, sx * RES, sy * RES, w * RES, h * RES, sx + ox, sy + oy, w, h);
    put(c.water, dx - Math.sign(dx || 1) * T, dy); put(c.water, dx, dy); put(im, 0, 0);
  }
  return true;
}

// ── 건물 안(v2.02, 팩 v2.1): 재질별 바닥 a–d 변형 · 벽면 두 칸(위·걸레받이) · 방 테두리 = wall-floor 47변형 · 깔개 = rug-floor 47변형
//    문간 = 현관 바닥 + 발판, 층계 칸 = 실내 계단(위·아래). 가구는 v2-draw.js(실내 소품)
const ROOM_STYLE = { home: ['floor-wood', 'floor-linoleum', 'home'], lab: ['floor-tile', 'floor-tile', 'office'], shop: ['floor-wood', 'floor-linoleum', 'shop'], gym: ['floor-tile', 'floor-tile', 'office'] };
const vhash = (x, y, salt = 0) => (Math.imul(x * 374761393 + y * 668265263 + salt * 2246822519, 3266489917) >>> 0) / 4294967296;
const variant = (name, x, y) => { const g = V2.base.variants?.[name]; return g ? g[Math.floor(vhash(x, y, name.length) * g.length)] : (V2.base.aliases?.[name] || name); };
function paintRoom(map, s) {
  const H = map.length, W = map[0].length, { c, ctx } = sheetCanvas(W, H), base = img(V2.base.files[s]), names = V2.base.names;
  const at = (x, y) => (y >= 0 && y < H && x >= 0 && x < W) ? map[y][x] : 8;
  const tile = (name, x, y) => { const i = names.indexOf(variant(name, x, y)); if (i >= 0) blit(ctx, base, i * T, 0, T, T, x * T, y * T); };
  const over = (fam, x, y, same) => { const f = V2.autotiles[fam], im = img(f.overlay[s]), i = f.raw[maskOf(x, y, same)]; blit(ctx, im, (i % f.columns) * T, Math.floor(i / f.columns) * T, T, T, x * T, y * T); };
  const kind = /^town\d\/([a-z]+)/.exec(map.id || '')?.[1] || 'home', st = ROOM_STYLE[kind] || ROOM_STYLE.home;
  const floorName = (map.id || '').endsWith('/1') ? st[0] : st[1], wall = st[2];
  // 방 칸(바닥·깔개·문·층계)의 테두리 상자
  let x0 = W, x1 = -1, y0 = H, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (at(x, y) !== 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) return c;
  // 윗벽: 맨 윗줄(#)은 걸레받이 칸, 그 위 한 칸은 벽 윗부분, 또 그 위는 벽 두께(cap)
  const faceLower = (x, y) => y === y0 && x > x0 && x < x1, faceUpper = (x, y) => y === y0 - 1 && x > x0 && x < x1;
  const cap = (x, y) => { if (faceLower(x, y) || faceUpper(x, y)) return false; if (y >= y0 - 2 && y <= y1 && x >= x0 && x <= x1) { const v = at(x, y); return y < y0 || v === 9 || v === 8; } return false; };
  // 1. 바닥(벽 칸 밑까지 깔아 두면 테두리 안쪽 가장자리가 바닥과 이어져요)
  for (let y = y0 - 2; y <= y1; y++) for (let x = x0; x <= x1; x++) { const v = at(x, y); tile(v === 11 || v === 13 ? 'floor-entry' : floorName, x, y); }
  // 2. 깔개
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (at(x, y) === 12) over('rug-floor', x, y, (a, b) => at(a, b) === 12);
  // 3. 벽면(위·걸레받이) — 가로로 이어 붙여요
  for (let x = x0 + 1; x < x1; x++) { tile(`wall-${wall}-upper`, x, y0 - 1); tile(`wall-${wall}-lower`, x, y0); }
  // 4. 방 테두리(벽 두께) — 바깥(빈 곳)도 같은 벽으로 보고 이어요
  const capOrOut = (a, b) => cap(a, b) || a < x0 || a > x1 || b < y0 - 2 || b > y1;
  for (let y = y0 - 2; y <= y1; y++) for (let x = x0; x <= x1; x++) if (cap(x, y)) over('wall-floor', x, y, capOrOut);
  // 5. 문간 발판 · 층계
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const v = at(x, y);
    if (v === 13) v2Draw(ctx, 'interior-props-doormat', x * T + 16, y * T + 31, { season: s });
    else if (v === 14) v2Draw(ctx, 'interior-stairs-up', x * T + 16, (y + 1) * T - 2, { season: s });
    else if (v === 15) v2Draw(ctx, 'interior-stairs-down', x * T + 16, y * T + 31, { season: s });
  }
  return c;
}
export function v2Room(ctx, map, view) { return v2Cached(ctx, map, view, 'room', paintRoom); }
// ── 바닷속(v6): 원화 13의 수중 모래·자갈·암반·해조류 암반 + 원화 14 소품. 섬 밑은 그늘진 암반 ──
function paintSeabed(map, s, layout) {
  const H = map.length, W = map[0].length, { c, ctx } = sheetCanvas(W, H), base = img(V2.base.files[s]), names = V2.base.names;
  const tile = (name, x, y) => { const i = names.indexOf(variant(name, x, y)); if (i >= 0) blit(ctx, base, i * T, 0, T, T, x * T, y * T); };
  // v2.02(팩 v2.1): 물속 바닥 타일을 그대로 — 섬 가까이(2칸)는 현무암 암반(가운데는 해조류), 그 밖은 모래(바위 옆 자갈)
  const sea = (x, y) => map[y]?.[x] === 0, near = (x, y, r) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const v = map[y + j]?.[x + i]; if (v !== undefined && v !== 0) return true; } return false; };
  const rockAt = (x, y) => x < 0 || y < 0 || x >= W || y >= H || !sea(x, y) || near(x, y, 2) || layout.solid?.has?.(`${x},${y}`);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (sea(x, y)) tile('seabed-sand', x, y); // v2.05 자갈 칸은 연결 조각이 없어 네모로 튀어서 모래만
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!sea(x, y)) { tile('seabed-rock', x, y); ctx.fillStyle = 'rgba(6,20,30,.35)'; ctx.fillRect(x * T, y * T, T, T); } // 섬 밑동(물 위 땅 아래)은 그늘진 암반
  const f = V2.autotiles['seabed-rock-sand'], im = img(f.overlay[s]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (sea(x, y) && rockAt(x, y)) { const m = maskOf(x, y, rockAt), i = f.raw[m]; blit(ctx, im, (i % f.columns) * T, Math.floor(i / f.columns) * T, T, T, x * T, y * T); if (m === 255 && vhash(x, y, 3) < .3) tile('seabed-algae', x, y); }
  const sorted = [...layout.items].sort((a, b) => a.y - b.y);
  for (const it of sorted) { const id = UW_FOR(it.id); if (id) v2Draw(ctx, id, (it.x + (it.w || 1) / 2) * T, it.y * T + 30, { season: s }); }
  return c;
}
// v6 바닷속 소품(원화 14): 갈조류·붉은 해조류·홍합·소라·성게·불가사리·조류 붙은 바위·조개껍데기
const UW_FOR = id => /cliff_edge/.test(id) ? null : /kelp_tall/.test(id) ? 'uw-kelp-tall' : /kelp_medium/.test(id) ? 'uw-kelp-medium' : /kelp_short/.test(id) ? 'uw-low-algae' : /algae/.test(id) ? 'uw-algae-rock'
  : /whelk|snail/.test(id) ? 'uw-turban' : /pebble|shell/.test(id) ? 'uw-shells' : /mussel/.test(id) ? 'uw-mussels' : /urchin/.test(id) ? 'uw-urchin' : /star/.test(id) ? 'uw-starfish' : /coral|red/.test(id) ? 'uw-red-algae'
  : /arch|cave|pillar|column|reef|platform|slab|flat|rock|basalt|boulder/.test(id) ? 'uw-algae-rock' : 'uw-low-algae';
let seabedLayoutFn = null;
export const setSeabedLayout = f => { seabedLayoutFn = f; };
export function v2Seabed(ctx, map, view) { return v2Cached(ctx, map, view, 'sea', (m, s) => paintSeabed(m, s, seabedLayoutFn ? seabedLayoutFn(m) : { items: [] })); }
function v2Cached(ctx, map, view, tag, paint) {
  if (!v2Ready()) return false;
  const key = `${tag}|${map.id}|${shown}`; let c = terrainCache.get(key);
  if (!c || c.map !== map) { c = { map, canvas: paint(map, shown) }; terrainCache.set(key, c); if (terrainCache.size > 8) terrainCache.delete(terrainCache.keys().next().value); }
  const im = c.canvas, sx = Math.max(0, Math.floor(view.x)), sy = Math.max(0, Math.floor(view.y));
  const w = Math.min(im.width / RES - sx, Math.ceil(view.width) + 2), h = Math.min(im.height / RES - sy, Math.ceil(view.height) + 2);
  if (w > 0 && h > 0) ctx.drawImage(im, sx * RES, sy * RES, w * RES, h * RES, sx, sy, w, h);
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
  // v2.05 세로 모듈은 그림 너비 전체를 봐요(크게 키운 계단이 옆 칸까지 덮어요)
  const bodyHits = (low, hi, ox, oy, fw) => { const vert = low[0] === hi[0] || Math.abs(low[0] - hi[0]) <= 1 && Math.abs(low[1] - hi[1]) >= 2;
    for (const key of things) { const [x, y] = key.split(',').map(Number); if (x * T + 16 < ox || y * T + 16 < oy) continue;
      if (vert ? (y > Math.min(low[1], hi[1]) && y < Math.max(low[1], hi[1]) && x * T + 16 < ox + fw) : (x > Math.min(low[0], hi[0]) && x < Math.max(low[0], hi[0]) && y >= Math.min(low[1], hi[1]) && y <= Math.max(low[1], hi[1]))) return true; }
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
      if (bodyHits(low, hi, ox, oy, a.frame_size[0])) continue; // 안내판·비석 같은 물건이 계단 몸통에 들어가면 다른 자리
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
    links.push({ id: links.length, module, kind: a.kind || (module.startsWith('ramp') || module.includes('-ramp-') ? 'ramp' : 'stairs'), high, low: { x: low[0], y: low[1] }, hi: { x: hi[0], y: hi[1] }, ox, oy, tiles, // v2.06 kind: 계단(stairs)·오르막(ramp)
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
  return v2Draw(ctx, id, fx, fy, { frame: row * 3 + col }); // v2.06 소수 자리 그대로 → blit이 기기 픽셀에 맞춰요(카메라와 따로 반올림해 좌우로 떨리지 않게)
}
export const V2_ASSETS = A;
// v2.06 그림의 실제 불투명 영역(월드 해상도, 1 = 보이는 점) — 동료가 머리 위에 겹치는지 잴 때
const maskCache = new Map();
export function v2Mask(id, frame = 0, season = shown) {
  const a = A[id], key = `${id}|${frame}|${season}`; if (maskCache.has(key)) return maskCache.get(key);
  const im = a && img(a.files[season]); if (!im || typeof document === 'undefined') return null;
  const [fw, fh] = a.frame_size, r = a.res || RES, cols = a.layout?.columns || 1, c = document.createElement('canvas'); c.width = fw * r; c.height = fh * r;
  const g = c.getContext('2d'); g.drawImage(im, (frame % cols) * fw * r, Math.floor(frame / cols) * fh * r, fw * r, fh * r, 0, 0, fw * r, fh * r);
  let d; try { d = g.getImageData(0, 0, fw * r, fh * r).data; } catch { return null; }
  const m = { w: fw, h: fh, pivot: a.pivot, a: new Uint8Array(fw * fh) };
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) { let on = 0; for (let j = 0; j < r; j++) for (let i = 0; i < r; i++) if (d[((y * r + j) * fw * r + x * r + i) * 4 + 3] > 0) on = 1; m.a[y * fw + x] = on; }
  maskCache.set(key, m); return m;
}
// v2.01 결투·이야기 화면에서 바닥 타일 한 칸(이름: grass, water-deep …)과 초상화 일부를 그려요
export function v2Tile(ctx, name, x, y, w = T, h = T) { const b = shown && img(V2.base.files[shown]), i = V2.base.names.indexOf(name); if (!b || i < 0) return false; ctx.drawImage(b, i * T * RES, 0, T * RES, T * RES, x, y, w, h); return true; }
export function v2Portrait(ctx, id, crop, dx, dy, dw, dh) { const a = A[id], im = a && img(a.files[shown || 'spring']); if (!im) return false; ctx.drawImage(im, ...crop, dx, dy, dw, dh); return true; }
// v2.02 팩 그림의 일부만(예: 가로 난간의 기둥 하나로 세로 난간 줄 만들기)
export function v2DrawPart(ctx, id, sx, sy, w, h, dx, dy) { const a = A[id], im = a && img(a.files[shown]); if (!im) return false; const r = a.res || RES; ctx.drawImage(im, sx * r, sy * r, w * r, h * r, Math.round(dx * r) / r, Math.round(dy * r) / r, w, h); return true; }
// v2.02 키 큰 풀 칸에 선 사람·우산몬은 발이 풀에 가려요(GBA처럼): 팩의 tall-grass 타일 아래쪽 절반을 그 위에 다시
export function v2GrassOver(ctx, x, y) { const b = shown && img(V2.base.files[shown]), i = V2.base.names.indexOf('tall-grass'); if (!b || i < 0) return false; ctx.drawImage(b, i * T * RES, 18 * RES, T * RES, (T - 18) * RES, x * T, y * T + 18, T, T - 18); return true; }
