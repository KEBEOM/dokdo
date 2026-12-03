// v1.00 DS 포켓몬풍 화면: GPT로 만든 한 벌의 도트 에셋(assets/scenery/ds)으로 땅·물가·절벽·나무·건물·명소·사람을 그려요.
// 원래 도트 16×16 한 칸을 게임 칸 32×32로 2배 그려요(번짐 없이). 그림이 아직 안 왔으면 false를 돌려줘서 예전 그리기가 대신해요.
// ?old 를 붙이면 예전 그림으로 볼 수 있어요.
import { assetImage } from './assets.js';
import { DS_ATLAS } from './ds-atlas.js';
import { TILE_CODES as TC } from './maps.js';

const T = 32, K = 2;
export const DS = { on: typeof location === 'undefined' || !/[?&]old\b/.test(location.search) };

const hash = (x, y, s = 0) => { let v = Math.imul(x * 374761393 + y * 668265263 + s * 2246822519, 3266489917) >>> 0; v ^= v >>> 13; v = Math.imul(v, 1274126177) >>> 0; return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
const pick = (list, x, y, s = 0) => list[Math.floor(hash(x, y, s) * list.length)];
const vnoise = (x, y, f, s) => { const X = x / f, Y = y / f, i = Math.floor(X), j = Math.floor(Y), a = X - i, b = Y - j, u = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b);
  return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - w) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * w; };

function sheet(id) { const a = DS_ATLAS[id]; if (!a) return null; const img = assetImage(a.key); return img ? { img, a } : null; }
export function dsReady() { return DS.on && ['09-ground', '10-water-shore', '11-cliffs', '12-stairs-misc'].every(id => sheet(id)); }
// 한 그림을 2배로: (cx, by) = 아래 가운데
export function dsDraw(ctx, id, name, cx, by, { flip = false, alpha = 1, scale = K } = {}) {
  const s = sheet(id); const f = s?.a.frames[name]; if (!f) return false;
  const [x, y, w, h] = f, dw = w * scale, dh = h * scale, dx = Math.round(cx - dw / 2), dy = Math.round(by - dh);
  ctx.save(); ctx.imageSmoothingEnabled = false; if (alpha !== 1) ctx.globalAlpha *= alpha;
  if (flip) { ctx.translate(dx + dw, dy); ctx.scale(-1, 1); ctx.drawImage(s.img, x, y, w, h, 0, 0, dw, dh); } else ctx.drawImage(s.img, x, y, w, h, dx, dy, dw, dh);
  ctx.restore(); return true;
}
function tile(ctx, id, name, tx, ty) { const s = sheet(id), f = s?.a.frames[name]; if (!f) return; ctx.drawImage(s.img, f[0], f[1], 16, 16, tx * T, ty * T, T, T); }

// ── 땅: 지도 한 장을 미리 그려 두고(물결 두 장면) 화면에 옮겨요 ──
const cache = new Map();
const isDokdo = map => map.def?.island !== '울릉도';
function groundName(map, x, y, v) {
  const dok = isDokdo(map), town = map.kind === 'town';
  switch (v) {
    case TC.GRASS: case TC.BUILDING:
      if (dok && vnoise(x, y, 5, 7) > .76) return pick(['rock_floor_a', 'rock_floor_b', 'rock_floor_moss'], x, y, 1); // 독도: 바위가 군데군데 드러난 풀밭
      return hash(x, y, 2) < .05 ? 'grass_flowers' : pick(['grass_a', 'grass_a', 'grass_b'], x, y, 3);
    case TC.PATH: return dok || town ? 'path_stone' : pick(['path_dirt_a', 'path_dirt_b'], x, y, 4);
    case TC.TALL: return pick(['tall_grass_a', 'tall_grass_b'], x, y, 5);
    case TC.SAND: return pick(['sand_a', 'sand_a', 'sand_b'], x, y, 6); // 물가 타일이 모래라 맞춰요
    case TC.MONUMENT: return 'path_stone';
    default: return 'grass_a';
  }
}
function paintMap(map, phase) {
  const H = map.length, W = map[0].length, c = document.createElement('canvas'); c.width = W * T; c.height = H * T;
  const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false;
  const code = (x, y) => (y < 0 || y >= H || x < 0 || x >= W) ? 0 : map[y][x];
  const land = (x, y) => { const v = code(x, y); return v !== TC.WATER && v !== TC.DOCK; };
  // 물에서 가장 가까운 땅까지 거리(깊은 바다 색)
  const near = (x, y, r) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (land(x + i, y + j)) return true; return false; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = code(x, y);
    if (v === TC.WATER || v === TC.DOCK) {
      const n = land(x, y - 1), s = land(x, y + 1), w = land(x - 1, y), e = land(x + 1, y);
      let t = n && w ? 'shore_nw' : n && e ? 'shore_ne' : s && w ? 'shore_sw' : s && e ? 'shore_se' : n ? 'shore_n' : s ? 'shore_s' : w ? 'shore_w' : e ? 'shore_e'
        : land(x - 1, y - 1) ? 'shore_inner_nw' : land(x + 1, y - 1) ? 'shore_inner_ne' : land(x - 1, y + 1) ? 'shore_inner_sw' : land(x + 1, y + 1) ? 'shore_inner_se' : null;
      if (!t) t = (hash(x, y, 9) < .5) === !!phase ? 'water_a' : 'water_b'; // 물결 두 장면이 칸마다 엇갈려요
      if (v === TC.DOCK) t = 'water_a';
      tile(ctx, '10-water-shore', t, x, y);
      if (v === TC.DOCK) tile(ctx, '12-stairs-misc', code(x, y + 1) === TC.WATER ? 'dock_edge' : 'dock_planks', x, y);
      continue;
    }
    tile(ctx, '09-ground', groundName(map, x, y, v), x, y);
  }
  for (const g of map.ground || []) {
    if (g.kind === 'steps') tile(ctx, '12-stairs-misc', 'stairs_stone', g.x, g.y);
    else if (g.kind === 'pebbles') tile(ctx, '09-ground', 'pebbles', g.x, g.y);
    else if (g.kind === 'helipad') { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) tile(ctx, '12-stairs-misc', 'concrete', g.x + i, g.y + j); helipadMark(ctx, g.x, g.y); }
  }
  // 맨바위(지나갈 수 없는 바위 덩이): 위는 바위 바닥, 맨 아래 줄은 절벽 면
  const rock = (x, y) => map.rockTiles?.has(`${x},${y}`);
  for (const k of map.rockTiles || []) { const [x, y] = k.split(',').map(Number); if (rock(x, y + 1)) tile(ctx, '09-ground', pick(['rock_floor_a', 'rock_floor_b'], x, y, 8), x, y); else tile(ctx, '11-cliffs', !rock(x - 1, y) ? 'cliff_face_sw' : !rock(x + 1, y) ? 'cliff_face_se' : 'cliff_face_s', x, y); }
  // 절벽: 높은 땅 가장자리(턱)·바로 아래 바위 면·안쪽 모서리
  const c3 = map.cliff;
  if (c3) {
    const lv = (x, y) => c3.base.get(`${x},${y}`) || 0;
    for (const [k, sides] of c3.rim) {
      if (c3.stairs.has(k) || c3.face.has(k) || map.rockTiles?.has(k)) continue; const [x, y] = k.split(',').map(Number);
      const n = sides.includes('n'), w = sides.includes('w'), e = sides.includes('e');
      tile(ctx, '11-cliffs', n && w && !e ? 'cliff_top_nw' : n && e && !w ? 'cliff_top_ne' : n ? 'cliff_top_n' : w && !e ? 'cliff_w' : e && !w ? 'cliff_e' : 'cliff_center', x, y);
    }
    for (const k of c3.region) {
      if (c3.rim.has(k) || c3.face.has(k) || map.rockTiles?.has(k)) continue; const [x, y] = k.split(',').map(Number), v = lv(x, y);
      if (code(x, y) !== TC.GRASS && code(x, y) !== TC.TALL) continue;
      const d = [['nw', -1, -1], ['ne', 1, -1], ['sw', -1, 1], ['se', 1, 1]].find(([, i, j]) => lv(x + i, y + j) < v && lv(x + i, y) >= v && lv(x, y + j) >= v);
      if (d) tile(ctx, '11-cliffs', 'cliff_inner_' + d[0], x, y);
    }
    for (const k of c3.face) {
      const [x, y] = k.split(',').map(Number);
      if (c3.stairs.has(k)) { tile(ctx, '12-stairs-misc', 'stairs_stone', x, y); continue; }
      if (c3.ladders?.has(k)) { tile(ctx, '12-stairs-misc', 'stairs_wood', x, y); continue; }
      const l = c3.face.has(`${x - 1},${y}`) && !c3.stairs.has(`${x - 1},${y}`), r = c3.face.has(`${x + 1},${y}`) && !c3.stairs.has(`${x + 1},${y}`);
      tile(ctx, '11-cliffs', !l && r ? 'cliff_face_sw' : l && !r ? 'cliff_face_se' : 'cliff_face_s', x, y);
    }
    for (const k of c3.stairs) if (!c3.face.has(k)) { const [x, y] = k.split(',').map(Number); tile(ctx, '12-stairs-misc', 'stairs_stone', x, y); }
  }
  return c;
}
function helipadMark(ctx, x, y) { // 헬기장: 노란 동그라미 안 ‘H’(도트)
  const cx = x * T + 16, cy = y * T + 16; ctx.fillStyle = '#f0d040';
  for (let a = 0; a < 64; a++) { const t = a / 64 * Math.PI * 2; ctx.fillRect(Math.round(cx + Math.cos(t) * 38) - 2, Math.round(cy + Math.sin(t) * 38) - 2, 4, 4); }
  ctx.fillStyle = '#f8f8f0'; ctx.fillRect(cx - 14, cy - 16, 6, 32); ctx.fillRect(cx + 8, cy - 16, 6, 32); ctx.fillRect(cx - 8, cy - 3, 16, 6);
}
export function dsTerrain(ctx, map, time, view) {
  if (!dsReady()) return false;
  const key = map.id; let e = cache.get(key);
  if (!e || e.map !== map) { e = { map, frames: [paintMap(map, 0), paintMap(map, 1)] }; cache.set(key, e); if (cache.size > 6) cache.delete(cache.keys().next().value); }
  const img = e.frames[Math.floor(time / 700) % 2], sx = Math.max(0, Math.floor(view.x)), sy = Math.max(0, Math.floor(view.y));
  const w = Math.min(img.width - sx, Math.ceil(view.width) + 1), h = Math.min(img.height - sy, Math.ceil(view.height) + 1);
  if (w > 0 && h > 0) ctx.drawImage(img, sx, sy, w, h, sx, sy, w, h);
  return true;
}

// ── 물건·건물·명소 ──
const LANDMARK = {
  '독립문바위': ['07-sea-rocks', 'rock_independence_gate'], '촛대바위': ['07-sea-rocks', 'rock_candle'], '삼형제굴바위': ['07-sea-rocks', 'rock_three_brothers'],
  '코끼리바위': ['07-sea-rocks', 'rock_elephant'], '군함바위': ['07-sea-rocks', 'rock_warship'], '숫돌바위': ['07-sea-rocks', 'rock_whetstone'],
  '보찰바위': ['07-sea-rocks', 'rock_barnacle'], '지네바위': ['07-sea-rocks', 'rock_centipede'], '가제바위 전망대': ['07-sea-rocks', 'rock_sealion'], '한반도바위': ['07-sea-rocks', 'rock_korea'],
  '독도 등대': ['05-dokdo-facilities', 'dokdo_lighthouse'], '서도 주민숙소': ['05-dokdo-facilities', 'residents_house'],
  '행남 등대': ['06-ulleung-town', 'haengnam_lighthouse'], '독도전망대': ['06-ulleung-town', 'observatory'],
};
const BUILDING = { home: 'house_red', shop: 'shop', lab: 'observatory', gym: 'ferry_terminal', terminal: 'ferry_terminal' };
function drawBuilding(ctx, n) {
  const b = n.building, cx = (b.x + b.w / 2) * T, by = (b.y + b.h) * T;
  let name = BUILDING[b.kind] || (b.kind === 'house' ? pick(['house_red', 'house_blue'], b.x, b.y, 11) : b.kind === 'block' ? pick(['shop', 'house_blue', 'house_red'], b.x, b.y, 12) : null);
  if (!name) return false;
  const f = DS_ATLAS['06-ulleung-town'].frames[name]; if (!f) return false;
  const scale = Math.min(K, (b.w * T + 24) / f[2]) >= 1.5 ? (f[2] * K <= b.w * T + 40 ? K : 1.5) : 1; // 땅 칸보다 너무 크면 조금 작게
  return dsDraw(ctx, '06-ulleung-town', name, cx, by, { scale });
}
export function dsActor(ctx, n, env) {
  if (!dsReady()) return false;
  const { map, time } = env, dok = isDokdo(map), bx = n.x * T + 16, by = n.y * T + 30;
  if (n.building) return drawBuilding(ctx, n);
  if (n.scenery) switch (n.scenery) {
    case 'tree': return dsDraw(ctx, '04-plants', dok ? pick(['tree_juniper', 'bush_big', 'tree_juniper'], n.x, n.y, 21) : pick(['tree_round', 'tree_round', 'tree_pine', 'tree_camellia'], n.x, n.y, 21), bx, by + 2);
    case 'flower': return dsDraw(ctx, '04-plants', dok ? pick(['flower_sedum', 'flower_sedum', 'flower_aster', 'flower_white'], n.x, n.y, 22) : pick(['flower_white', 'flower_aster', 'flower_sedum'], n.x, n.y, 22), bx, by);
    case 'rock': return dsDraw(ctx, '04-plants', pick(['rock_small', 'rock_medium'], n.x, n.y, 23), bx, by);
    case 'crag': return dsDraw(ctx, '04-plants', 'rock_big', (n.x + (n.w || 1) / 2) * T, (n.y + (n.h || 1)) * T);
    case 'tetrapods': return dsDraw(ctx, '04-plants', 'rock_small', bx, by);
    case 'planter': return dsDraw(ctx, '04-plants', 'bush', bx, by);
    case 'barrier': return dsDraw(ctx, '12-stairs-misc', 'fence_post', bx, by + 2);
    case 'beacon': return dsDraw(ctx, '08-boats', 'buoy', bx, by);
    case 'ferry': return dsDraw(ctx, '08-boats', 'ferry', n.x * T + 16, n.y * T + 150); // 세로 자리 가운데쯤에 옆모습으로
    case 'boat': return dsDraw(ctx, '08-boats', pick(['fishing_boat', 'squid_boat'], n.x, n.y, 24), bx, by + 20);
    case 'fence': case 'rail': { const name = n.scenery === 'rail' ? 'railing_h' : 'fence_h'; for (let i = 0; i < (n.w || 1); i++) { const s = sheet('12-stairs-misc'), f = s.a.frames[name]; ctx.drawImage(s.img, f[0], f[1], 16, 10, (n.x + i) * T, n.y * T + 6, T, 20); } return true; }
    case 'railv': { const s = sheet('12-stairs-misc'), f = s.a.frames.fence_v; ctx.drawImage(s.img, f[0] + 4, f[1], 8, 16, n.x * T + 8, n.y * T, 16, T); return true; }
    default: return false;
  }
  if (n.kind === 'landmark') {
    const m = LANDMARK[n.name]; if (!m) return dsDraw(ctx, '05-dokdo-facilities', 'info_board', bx, by);
    const r = n.rock; const cx = r ? (r[0] + r[2] + 1) / 2 * T : bx, bottom = r ? (r[3] + 1) * T : by;
    return dsDraw(ctx, m[0], m[1], cx, bottom);
  }
  if (n.kind === 'sign') return dsDraw(ctx, '12-stairs-misc', 'sign_post', bx, by + 2, { scale: 2 });
  if (n.kind === 'board' || n.kind === 'observe') return dsDraw(ctx, '05-dokdo-facilities', 'info_board', bx, by);
  if (n.kind === 'stone') return dsDraw(ctx, '04-plants', 'rock_medium', bx, by);
  if (n.player) return person(ctx, env.state.avatar === 'boy' ? '01-player-boy' : '02-player-girl', null, env.seen(env.state.dir), env.motion.walking, env.motion.distance || 0, n, env);
  if (n.actor || ['history', 'guide', 'prof', 'shop'].includes(n.id)) {
    const who = npcOf(n); return person(ctx, 'npc_' + who, null, env.seen(n.dir || 'down'), !!n.walking, n.walkDistance || 0, n, env);
  }
  return false;
}
function npcOf(n) {
  if (n.actor === 'professor' || n.id === 'prof' || /박사|연구/.test(n.name || '')) return 'professor';
  if (n.id === 'guide' || /안내|나루/.test(n.name || '')) return 'guide';
  if (/child/.test(n.actor || '')) return 'child';
  if (n.actor === 'woman') return hash(n.x | 0, n.y | 0, 31) < .5 ? 'grandma' : 'guide';
  if (n.actor === 'man') return hash(n.x | 0, n.y | 0, 32) < .6 ? 'fisher' : 'guard';
  return pick(['fisher', 'grandma', 'guard'], n.x | 0, n.y | 0, 33);
}
function person(ctx, id, _, dir, walking, dist, n, env) {
  const a = DS_ATLAS[id]; if (!a || !sheet(id)) return false;
  const d = ['down', 'left', 'right', 'up'].includes(dir) ? dir : 'down';
  const step = walking ? ['stand', 'step1', 'stand', 'step2'][Math.floor(dist / 9) % 4] : 'stand';
  const cx = n.x * T + 16, feet = n.y * T + 29, map = env.map;
  const tx = Math.round(n.x), ty = Math.round(n.y), wet = n.player && map?.[ty]?.[tx] === 0 && !map.diving, deep = wet && !map.shallow?.has(`${tx},${ty}`);
  const bob = deep ? Math.round(Math.sin(env.time / 380) * 1.5) : 0, sink = deep ? 10 : wet ? 4 : 0;
  ctx.save();
  if (wet) { ctx.beginPath(); ctx.rect(cx - 40, feet - 80, 80, 80 - (deep ? 18 : 10) + bob); ctx.clip(); }
  dsDraw(ctx, id, `${d}_${step}`, cx, feet + 4 + sink + bob); // 발 기준점 (16,30) → 그림 아래 2도트(4픽셀) 여유
  ctx.restore();
  if (wet) { ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, feet - (deep ? 14 : 6) + bob, 13, 4, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
  return true;
}
