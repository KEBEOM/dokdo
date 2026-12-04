// v2.00 지도에 v2 건물·계단 놓기(createMap 끝에서 한 번)
// 고증(docs/v2-고증.md):
//  · 독도에는 실제 시설만: 동도 우산봉 = 독도 등대 + 독도경비대 숙소(동도 정상부), 서도 = 주민숙소. 관계자 시설이라 문은 열리지 않아요.
//  · shop·house-red·house-blue·haengnam-lighthouse·observatory·ferry-terminal은 독도에 놓지 않아요.
//  · 울릉도 도동항: 도동항 여객선터미널(실제), 행남 등대(도동등대, 실제), 도동 시가지의 집·가게(특정 건물이 아닌 일반 시가지 양식화).
//    돔 건물(observatory)은 실제 시설로 단정하지 않아 쓰지 않아요(독도전망대는 망향봉 전망대 — 망원경·데크로).
//  · 원래 크기 그대로라 옛 3×3 집 자리에 다 들어가지 않아요 → 겹치지 않는 것만 남기고 나머지 자리는 빈 땅으로.
import { V2, } from './v2-data.js';
import { v2Links } from './v2.js';
import { TILE_CODES as TC } from './maps.js';

const T = 32, A = V2.assets;
const k = (x, y) => `${x},${y}`;
// 프레임 자리(아래 가운데 = 발 기준점)에서 충돌 띠·문 칸·문 앞 칸
function place(id, px, py) {
  const a = A[id], ox = Math.round(px - a.pivot[0]), oy = Math.round(py - a.pivot[1]), [cx, cy, cw, ch] = a.collider.rect;
  const tiles = []; for (let y = Math.floor((oy + cy) / T); y * T + 16 < oy + cy + ch; y++) for (let x = Math.floor((ox + cx) / T); x * T + 16 < ox + cx + cw; x++) if ((x * T + 16) > ox + cx && (y * T + 16) > oy + cy) tiles.push([x, y]);
  const rows = [...new Set(tiles.map(t => t[1]))], row = Math.max(...rows), cols = tiles.filter(t => t[1] === row).map(t => t[0]);
  const portalCol = Math.floor((ox + a.portal_rect[0] + a.portal_rect[2] / 2) / T);
  return { id, ox, oy, rect: [ox, oy, a.frame_size[0], a.frame_size[1]], tiles, row, x0: Math.min(...cols), x1: Math.max(...cols), portalCol };
}
const overlap = (a, b, m = 2) => a[0] < b[0] + b[2] + m && b[0] < a[0] + a[2] + m && a[1] < b[1] + b[3] + m && b[1] < a[1] + a[3] + m;
function fits(map, p, kept) {
  if (!Number.isFinite(p.row) || !p.tiles.length) return false;
  if (kept.some(q => overlap(p.rect, q.rect))) return false;
  const W = map[0].length, H = map.length, cl = map.cliff;
  if (p.rect[0] < 0 || p.rect[1] < -T || p.rect[0] + p.rect[2] > W * T) return false;
  for (const [x, y] of p.tiles) { if (x < 0 || y < 0 || x >= W || y >= H) return false; const v = map[y][x]; if (v === TC.WATER || v === TC.DOCK || cl?.face.has(k(x, y)) || cl?.stairs.has(k(x, y))) return false; }
  const fx = p.portalCol, fy = p.row + 1; if (fy >= H || [TC.WATER, TC.BUILDING].includes(map[fy][fx]) || map.solid.has(k(fx, fy)) || cl?.face.has(k(fx, fy))) return false;
  if ((cl?.base.get(k(fx, fy)) || 0) !== (cl?.base.get(k(fx, p.row)) || 0)) return false;
  return true;
}
function apply(map, p, src, extra = {}) {
  for (const [x, y] of p.tiles) map[y][x] = TC.BUILDING;
  return { ...src, ...extra, x: p.x0, y: p.row, w: p.x1 - p.x0 + 1, h: 1, portalCol: p.portalCol, v2: { id: p.id, ox: p.ox, oy: p.oy, door: null }, solidTiles: p.tiles };
}
function clearFootprint(map, b) { for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) if (map[y]?.[x] === TC.BUILDING) map[y][x] = TC.GRASS; }

function ulleungTown(map) {
  const olds = [...map.structures.map(s => ({ ...s, src: 'structure' })), ...map.buildings.map(b => ({ ...b, src: 'building' }))];
  for (const b of olds) clearFootprint(map, b);
  const order = [...olds].sort((a, b) => (b.kind === 'terminal') - (a.kind === 'terminal') || (b.src === 'building') - (a.src === 'building'));
  const kept = [], buildings = [], structures = []; let n = 0;
  for (const b of order) {
    if (b.kind === 'gym') continue; // 옛 이야기의 수호관(가상 시설)
    const id = b.kind === 'terminal' ? 'ferry-terminal' : b.kind === 'shop' || b.kind === 'block' ? 'shop' : (n++ % 2 ? 'house-blue' : 'house-red');
    const p = place(id, (b.x + b.w / 2) * T, (b.y + b.h) * T); if (!fits(map, p, kept)) continue;
    kept.push(p); const nb = apply(map, p, b, { enterable: true }); (b.src === 'building' ? buildings : structures).push(nb);
  }
  map.buildings = buildings; map.structures = structures;
}
function landmarkAt(map, name) { const o = map.parsed.objects?.find(o => o.type === 'landmark' && o.name === name); return o ? { x: o.x, y: o.y } : null; }
// 실제 시설 한 채를 명소 자리(또는 그 근처 빈 곳)에
function facility(map, id, near, kept, name, search = 0) {
  if (!near) return null; let best = null;
  for (let r = 0; r <= search && !best; r++) for (let j = -r; j <= r && !best; j++) for (let i = -r; i <= r; i++) {
    if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
    const p = place(id, (near.x + i) * T + 16, (near.y + j + 1) * T); if (fits(map, p, kept)) { best = p; break; }
  }
  if (!best) return null; kept.push(best);
  return apply(map, best, { kind: id, name, room: null }, { enterable: false, locked: '관계자만 들어갈 수 있는 시설이에요.' });
}
function dokdoFacilities(map) {
  const kept = [], out = [];
  if (map.id === 'town1') {
    const lh = landmarkAt(map, '독도 등대'), a = facility(map, 'dokdo-lighthouse', lh && { x: lh.x, y: lh.y - 1 }, kept, '독도 등대', 3); if (a) out.push(a);
    const b = facility(map, 'guard-barracks', lh, kept, '독도경비대 숙소', 9); if (b) out.push(b);
  }
  if (map.id === 'town3') { const r = landmarkAt(map, '서도 주민숙소'), a = facility(map, 'residents-house', r && { x: r.x, y: r.y - 1 }, kept, '서도 주민숙소', 4); if (a) out.push(a); }
  for (const b of [...map.buildings, ...map.structures]) clearFootprint(map, b);
  map.buildings = out; map.structures = [];
}
// 계단: 독도 = 돌·나무 계단(stairs), 울릉도 도동 = 비탈 골목(ramps)
const pickModule = (high, map) => `${map.def.island === '울릉도' ? 'ramps' : 'stairs'}-${high}`;
export function v2Layout(map) {
  if (map.kind === 'room' || map.diving) return map;
  if (map.def.island === '울릉도') { if (map.kind === 'town') ulleungTown(map); }
  else dokdoFacilities(map);
  map.links = v2Links(map, pickModule);
  map.solid = new Set(map.solid); for (const l of map.links) for (const t of l.tiles) map.solid.add(t);
  for (const l of map.links) { map.keepClear.add(k(l.low.x, l.low.y)); map.keepClear.add(k(l.hi.x, l.hi.y)); }
  for (const b of [...map.buildings, ...map.structures]) if (b.portalCol !== undefined) map.keepClear.add(k(b.portalCol, b.y + 1));
  return map;
}
