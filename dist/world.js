import { V2ON, v2Terrain, v2Room, v2Seabed, setSeabedLayout, v2GrassOver } from './v2.js';
import { v2Actor } from './v2-draw.js';
import { v2Layout } from './v2-layout.js';
import { ZONES, EXTRA_NPCS, getSpecies, keeperName } from './data.js';
import { drawMonsterField, facing } from './sprites.js';
import { seabedLayout } from './seabed.js';
setSeabedLayout(seabedLayout); // v2.01 바닷속 자리(바위·바다숲)는 그대로, 그림은 v2 팩
import { parseMap, getMapDef, MAP_W, MAP_H } from './maps.js';
import { legendSpots } from './legends.js';

export const TILE = 32, W = MAP_W, H = MAP_H;
export const PROP_KINDS = ['sign', 'landmark', 'box', 'trash', 'observe', 'stone', 'legend'];
const SURFACE_BIRDS = new Set([79, 80, 81]); // 가마우지·아비: 물 위에 떠 있어요

// A tile grid (rows of tile codes) carrying the parsed map: buildings, decor, exits, spawns.
// v0.84 문 자리: 건물 아랫줄의 어느 칸이 문인지(들어가기·나오기·문 앞 발판·간판이 모두 여기서 읽어요).
// 기본은 가운데(짝수 폭이면 가운데 두 칸). 도동 골목 집 그림 3종은 문이 오른쪽에 그려져 있어서 오른쪽 칸(+2)이 문이에요.
export function doorColumns(b) {
  if (b.portalCol !== undefined) return [b.portalCol]; // v2.00 문 칸 = portal_rect 가운데
  if (b.kind === 'house' && b.w === 3) return [b.x + 2];
  return b.w % 2 ? [b.x + Math.floor(b.w / 2)] : [b.x + b.w / 2 - 1, b.x + b.w / 2];
}
export function createMap(ref = 0) {
  const parsed = parseMap(ref), def = parsed.def;
  const grid = parsed.grid.map(row => row.slice());
  for (const d of parsed.decor || []) { const hull = d.kind === 'boat' ? [[0, 0], [0, 1]] : d.kind === 'ferry' ? [-3, -2, -1, 0, 1, 2, 3].flatMap(i => [[i, 3], [i, 4]]) : []; for (const [i, j] of hull) if (parsed.grid[d.y + j]?.[d.x + i] === 0) (parsed.hull ||= new Set()).add(`${d.x + i},${d.y + j}`); } // v0.87 배는 물 위에서 막혀요(헤엄쳐 배 위를 지나가지 않게, 잠수하면 배 밑으로)
  for (const o of parsed.objects || []) if (o.rock) for (let y = o.rock[1]; y <= o.rock[3]; y++) for (let x = o.rock[0]; x <= o.rock[2]; x++) parsed.solid.add(`${x},${y}`); // v0.86 바다의 바위(지명 고증 자리)
  const keepClear = new Set([...parsed.exits.keys(), ...Object.values(parsed.spawns).map(p => `${p.x},${p.y}`)]);
  for (const b of parsed.buildings) keepClear.add(`${b.x + Math.floor(b.w / 2)},${b.y + b.h}`);
  const map = Object.assign(grid, {
    id: def.id, def, zone: def.zone, kind: def.kind, name: def.name,
    solid: parsed.solid, exits: parsed.exits, spawns: parsed.spawns,
    hull: parsed.hull || new Set(), buildings: parsed.buildings, structures: parsed.structures || [], decor: parsed.decor, ground: parsed.ground || [], rockTiles: parsed.rockTiles, keepClear, parsed,
    doors: parsed.doors || [], stairs: parsed.stairs || [], focus: parsed.focus || null,
    level: parsed.level || null, cliff: parsed.cliff || null // v0.70 높낮이(언덕·절벽·계단·사다리)
  });
  // v0.71 얕은 물: 걸을 수 있는 땅(풀·길·풀숲·모래·부두)에 맞닿은 물 칸
  map.shallow = new Set(); if (map.kind !== 'room') for (let y = 0; y < grid.length; y++) for (let x = 0; x < grid[0].length; x++) if (map[y][x] === 0 && !map.solid.has(`${x},${y}`) && !map.hull.has(`${x},${y}`) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => [1, 2, 3, 4, 6].includes(map[y + b]?.[x + a]) && !map.solid.has(`${x + a},${y + b}`))) map.shallow.add(`${x},${y}`);
  map.uwSolid = map.kind === 'room' ? null : seabedLayout(map).solid; // v0.87 바닷속 바위 지형 칸
  if (map.kind !== 'room') for (let y = 1; y < map.length - 1; y++) for (let x = 1; x < map[0].length - 1; x++) // v2.02 길 한가운데 외톨이 풀 한 칸(옛 배치 자국)은 길로
    if (map[y][x] === 1 && [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => map[y + b][x + a] === 2).length >= 3) map[y][x] = 2;
  if (V2ON) v2Layout(map); // v2.00 건물·계단(v2-layout.js)
  map.decor = [...map.decor, ...flowerTiles(map).filter(([x, y]) => (Math.imul(x, 2654435761) ^ Math.imul(y, 40503)) >>> 0 & 1).map(([x, y, common]) => ({ kind: 'flower', x, y, common }))]; // v0.98 들꽃은 절반만(어수선하지 않게) // v0.68: 세워 그리는 들꽃(3D에서도 서 있어요)
  return map;
}
// Buildings of the first town (kept for older code and tests).
export const BUILDINGS = parseMap('town0').buildings;

export function villageResidents(zone) {
  // v2.00 자유 탐방: 옛 결투·문제 이야기 대신 짧은 안내. 독도에는 마을 주민 대신 실제로 일하는 사람(경비대원·독도관리사무소 직원)만.
  // 출처(docs/v2-고증.md): 독도 근무자 = 경북경찰청 울릉경비대 경찰관·포항지방해양수산청 등대관리원·울릉군청 독도관리사무소 직원(동북아역사재단 독도 안내서),
  //  독도 천연기념물(1982 지정, 한국민족문화대백과), 독도전망대 맑은 날 독도 관측·오징어잡이배 어화(한국관광공사 대한민국 구석구석).
  if (zone > 0) return [
    { key: '1', actor: 'man', role: 'guard', name: '독도경비대원', lines: ['독도경비대는 경상북도경찰청 울릉경비대 소속 경찰관들이에요.', '정해진 길로만 다니고, 절벽 끝이나 바위 가장자리엔 가까이 가지 않아요.'] },
    { key: '2', actor: 'woman', role: 'guide', name: '독도관리사무소 직원', lines: ['독도에는 경비대원, 등대관리원, 그리고 저 같은 독도관리사무소 직원이 일해요.', '독도는 천연기념물이에요. 풀과 꽃은 꺾지 말고 눈으로만 봐요.'] },
  ];
  return [
    { key: '1', actor: 'child-boy', name: '남자아이 준', lines: ['맑은 날엔 망향봉 독도전망대에서 독도가 눈으로 보인대!', '케이블카를 타고 올라간대. 나도 꼭 가 볼 거야.'] },
    { key: '2', actor: 'child-girl', name: '여자아이 솔', lines: ['도동항에서 배를 타면 독도까지 간대.', '바다가 거칠면 배가 못 뜨는 날도 있으니까 날씨를 꼭 봐야 해.'] },
    { key: '3', actor: 'child-girl-ribbon', name: '여자아이 봄', lines: ['울릉도랑 독도는 사는 풀꽃이 조금씩 달라.', '탐방 수첩에 본 걸 적어 두면 나중에 비교해 볼 수 있어.'] },
    { key: '4', actor: 'man', role: 'fisher', name: '도윤 아저씨', lines: ['밤바다에 반짝이는 불빛은 오징어잡이 배의 불빛, ‘어화’란다.', '울릉도의 여덟 가지 좋은 경치 가운데 하나로 꼽히지.'] },
    { key: '5', actor: 'woman', name: '미소 아줌마', lines: ['울릉도에 온 걸 환영해!', '행남 등대 쪽 바닷가 산책길로 가면 바위 절벽이 멋지단다.'] }
  ];
}

// 몽땅랜드: 수집원·조사원·기록 관리자는 대원, 먹선·쇄도·무음은 팀장, 마지막은 백무 사장.
export const VILLAIN_BY_ZONE = ['villain-grunt-m', 'villain-grunt-f', 'villain-grunt-m', 'villain-exec-ink', 'villain-exec-crimson', 'villain-grunt-f', 'villain-exec-indigo', 'villain-leader'];
export const ROLE_ACTOR = zone => ({
  history: zone === 0 ? 'professor' : zone === 4 || zone === 7 ? 'child-girl' : 'man',
  guide: 'child-boy', enemy: VILLAIN_BY_ZONE[zone],
  boss: zone % 2 ? 'woman' : 'man', shop: 'woman', prof: 'woman', extra: 'man'
});

// Everyone and everything you can talk to on a map. `flags` records one-time objects.
export function npcs(ref = 0, progress = {}, flags = {}) {
  const map = Array.isArray(ref) && ref.def ? ref : createMap(ref);
  const parsed = map.parsed, zone = map.zone, z = ZONES[zone], actors = ROLE_ACTOR(zone), list = [];
  const at = role => parsed.roles[role];
  if (map.kind === 'town') {
    const roles = [
      ['history', { name: z.npc, kind: zone === 0 ? 'normal' : 'history' }],
      ['guide', { name: '나루' }],
      ['board', { name: '탐험 기록판', kind: 'board' }],
      ['enemy', { name: z.enemy, kind: 'enemy', hidden: !!progress.enemy }],
      ['boss', { name: keeperName(z) }],
      ['shop', { name: '쉼터지기' }],
      ['prof', { name: '연구 안내원' }]
    ];
    const dokdo = map.def.island !== '울릉도', keep = dokdo ? ['history', 'wild0', 'wild1'] : ['history', 'guide', 'prof', 'wild0', 'wild1']; // v0.98 자유 탐방: 결투·악당·기록판·인증·상점 사람은 없어요
    roles.forEach(([id, info], i) => { if (!keep.includes(id)) return; const p = at(id); if (p) list.push({ id, x: p.x, y: p.y, sprite: `npc/${String(zone + 1).padStart(2, '0')}/${String(i + 1).padStart(2, '0')}`, ...info }); });
    EXTRA_NPCS.filter(n => n.zone === zone).forEach((n, i) => { const p = at(`extra${i}`); if (p) list.push({ ...n, id: 'extra', kind: 'history', x: p.x, y: p.y }); });
    // 풀숲 위에 서 있는 야생 우산몬은 두지 않아요. 사나워진 우산몬은 풀숲을 걸을 때 갑자기 나타나요.
    for (const r of villageResidents(zone).slice(0, dokdo ? 2 : 99)) { const p = parsed.residents[r.key]; if (p) list.push({ ...r, id: 'resident', kind: 'resident', x: p.x, y: p.y }); }
  }
  // 전설의 우산몬(천연기념물): 조건을 채우면 정해진 칸에 금빛 기운이 나타나요 (legends.js)
  for (const o of [...parsed.objects, ...legendSpots(map.id, flags)]) {
    const flag = `${map.id}:${o.key}`, used = !!flags[flag];
    if (o.type === 'trash' && used) continue;
    list.push({ ...o, id: o.type, kind: o.type, flag, used, objectKey: o.key });
  }
  for (const n of list) { // v2.00 실제 시설(등대·주민숙소) 명소는 건물 문 칸에서 살펴봐요(문 앞 한 칸은 비워 둬요)
    const b = n.type === 'landmark' && map.buildings.find(b => b.v2 && b.name === n.name); if (b) { n.x = b.portalCol; n.y = b.y; }
  }
  if (map.links?.length) for (const n of list) { // v2.00 계단 몸통에 서 있던 사람은 가까운 빈칸으로
    if (!n.actor || !map.links.some(l => l.tiles.has(`${n.x},${n.y}`))) continue;
    let best = null; for (let r = 1; r <= 4 && !best; r++) for (let j = -r; j <= r && !best; j++) for (let i = -r; i <= r; i++) { const x = n.x + i, y = n.y + j; if (Math.abs(i) + Math.abs(j) !== r || blocked(map, x, y, [], true) || map[y]?.[x] === 0 || list.some(o => o !== n && o.x === x && o.y === y)) continue; best = { x, y }; break; }
    if (best && map[best.y]?.[best.x] !== 0) Object.assign(n, best);
  }
  return list.filter(n => !n.hidden && !String(n.actor || '').startsWith('villain')).map(n => ({
    ...n,
    uid: `${map.id}:${n.objectKey ? 'obj' + n.objectKey : n.id}:${n.actor || n.name}`,
    actor: n.actor || actors[n.id] || null
  }));
}

// v0.71 물: 땅에 맞닿은 얕은 물은 첨벙첨벙 걷고, 그보다 깊은 물에선 잠수해요(바닷속). 마을 사람들은 물에 들어가지 않아요(wade = false).
export function blocked(map, x, y, people = [], ignorePeople = false, wade = true) {
  if (x < 0 || y < 0 || y >= map.length || x >= map[0].length) return true;
  const t = map[y][x];
  if (map.solid?.has(`${x},${y}`)) return true; // v0.74 물 위에 놓인 소파블록·바위도 막혀요
  if (map.diving && map.uwSolid?.has(`${x},${y}`)) return true; // v0.87 바닷속 바위 지형(바닥 닿는 칸만)
  if (!map.diving && map.hull?.has(`${x},${y}`)) return true; // v0.87 배(물 위에서만)
  if (t === 0 && wade && map.kind !== 'room') return !ignorePeople && people.some(n => (n.occupied || [n]).some(p => p.x === x && p.y === y)); // v0.71 물속까지(얕은 물은 걷고, 깊은 물은 잠수)
  if (t === 0 || t === 5 || t === 7 || t === 8 || t === 9 || map.solid?.has(`${x},${y}`)) return true;
  return !ignorePeople && people.some(n => (n.occupied || [n]).some(p => p.x === x && p.y === y));
}

export function pathfind(map, sx, sy, tx, ty, people = []) {
  if (blocked(map, tx, ty, people)) return [];
  const key = (x, y) => `${x},${y}`, queue = [[sx, sy]], seen = new Set([key(sx, sy)]), prev = new Map(), via = new Map();
  for (let head = 0; head < queue.length; head++) {
    const [x, y] = queue[head];
    if (x === tx && y === ty) {
      const out = []; let k = key(x, y);
      while (k !== key(sx, sy)) { const p = k.split(',').map(Number); if (via.has(k)) p.push(via.get(k)); out.push(p); k = prev.get(k); if (!k) return []; }
      return out.reverse();
    }
    for (const l of map.links || []) { // v2.00 계단·오르막: 한쪽 착지에서 다른 쪽 착지로 건너가는 길(가는 중엔 [x, y, 계단 번호])
      const other = l.low.x === x && l.low.y === y ? l.hi : l.hi.x === x && l.hi.y === y ? l.low : null; if (!other) continue;
      const k = key(other.x, other.y); if (!seen.has(k) && !blocked(map, other.x, other.y, people)) { seen.add(k); prev.set(k, key(x, y)); via.set(k, l.id); queue.push([other.x, other.y]); }
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = key(nx, ny);
      const portal = map[ny]?.[nx] >= 13 && map[ny]?.[nx] <= 15 && !(nx === tx && ny === ty); // doors and stairs only as the goal
      if (!seen.has(k) && !portal && !blocked(map, nx, ny, people)) { seen.add(k); prev.set(k, key(x, y)); queue.push([nx, ny]); }
    }
  }
  return [];
}

function rect(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.floor(x), Math.floor(y), w, h); }
// 방 안 가구의 앞뒤 순서(칸 위에서 발까지 픽셀)
const FURNITURE_DEPTH = { window: 0, shelf: 30, counter: 29, table: 29, sofa: 29, bed: 29, futon: 20, desk: 29, plant: 28, crates: 29, post: 29, trophy: 29, pc: 29, tank: 29, telescope: 29, board: 29, lectern: 29, chest: 29, frame: 29 };
// 들꽃 자리(옛 terrain.js에서 옮김 — 그림이 아니라 자리만): 풀밭 빈칸의 13%, 그중 6%는 늘 피는 자리
const hashXY = (x, y, s) => { let v = Math.imul(x * 73 + y * 151 + s * 29, 2654435761) >>> 0; v ^= v >>> 15; return ((v >>> 0) % 1000) / 1000; };
export function flowerTiles(map) {
  if (map.kind === 'room') return [];
  const busy = new Set(map.keepClear || []); for (const k of map.solid || []) busy.add(k);
  for (const b of [...(map.buildings || []), ...(map.parsed?.structures || map.structures || [])]) for (let y = b.y - 1; y <= b.y + b.h; y++) for (let x = b.x - 1; x <= b.x + b.w; x++) busy.add(`${x},${y}`);
  for (const d of map.decor || []) busy.add(`${d.x},${d.y}`); for (const g of map.ground || []) busy.add(`${g.x},${g.y}`);
  const out = [], bedsOnly = map.def?.island === '울릉도' && map.kind === 'town';
  const anchor = new Set(); for (const d of map.decor || []) if (d.kind === 'tree' || d.kind === 'shrub' || d.kind === 'planter') anchor.add(`${d.x},${d.y}`);
  for (const b of [...(map.buildings || []), ...(map.parsed?.structures || map.structures || [])]) for (let x = b.x - 2; x <= b.x + b.w + 1; x++) anchor.add(`${x},${b.y}`); // 집 앞줄 양옆
  const near = (x, y) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if ((i || j) && anchor.has(`${x + i},${y + j}`)) return true; return false; };
  for (let y = 1; y < map.length - 1; y++) for (let x = 1; x < map[0].length - 1; x++) { const k = map[y]?.[x]; if ([0, 2, 3, 4, 5, 6, 7].includes(k) || map.cliff?.face.has(`${x},${y}`) || map.rockTiles?.has(`${x},${y}`) || busy.has(`${x},${y}`)) continue; const r = hashXY(x, y, 17);
    if (bedsOnly) { // v2.07 울릉도 마을: 넓은 잔디에 흩뿌리지 않고, 집·나무 무더기·덤불 옆에만 작은 꽃밭(2~4송이 덩어리)
      if (!near(x, y)) continue; if (r < .34) out.push([x, y, r < .2]); continue; }
    if (r < .13) out.push([x, y, r < .06]); }
  return out;
}

export function cameraFor(view, width = 768, height = 480, focus = null, dims = { w: W, h: H }) {
  const axis = (p, size, lo, len, total) => {
    if (!focus) return Math.max(0, Math.min(total - size, p * TILE - size / 2 + 16));
    const a = lo * TILE, span = len * TILE;
    if (span + 2 * TILE <= size) return a + span / 2 - size / 2;
    return Math.max(a - TILE, Math.min(a + span + TILE - size, p * TILE - size / 2 + 16));
  };
  return {
    x: Math.floor(axis(view.x, width, focus?.x, focus?.w, dims.w * TILE)),
    y: Math.floor(axis(view.y, height, focus?.y, focus?.h, dims.h * TILE))
  };
}

export function drawWorld(ctx, map, state, view, time, target = null, motion = { walking: false, distance: 0 }, viewport = { width: 768, height: 480, labels: true }, people = npcs(map, state.progress[state.zone], state.flags)) {
  // v2.01 그림은 받은 맵 에셋 팩(v2)과 우산몬 그림만 써요. 팩을 다 불러오기 전에는 바탕만(예전 그림 없음)
  const { width, height } = viewport, room = map.kind === 'room', cam0 = cameraFor(view, width, height, room ? map.focus : null, { w: map[0].length, h: map.length }), sn = viewport.snap || 2, camX = Math.round(cam0.x * sn) / sn, camY = Math.round(cam0.y * sn) / sn; // v2.06 카메라는 기기 픽셀(1/K) 격자에
  ctx.clearRect(0, 0, width, height); ctx.fillStyle = room ? '#1a1712' : map.diving ? '#0d3a4a' : '#1d5d6e'; ctx.fillRect(0, 0, width, height);
  ctx.save(); ctx.translate(-camX, -camY);
  const vw = { x: camX, y: camY, width, height };
  if (room) v2Room(ctx, map, vw); else if (viewport.seabed || map.diving) v2Seabed(ctx, map, vw); else v2Terrain(ctx, map, vw);
  if (target) { ctx.fillStyle = '#fff1b440'; ctx.fillRect(target.x * 32, target.y * 32, 32, 32); ctx.strokeStyle = '#f6d37d'; ctx.lineWidth = 2; ctx.strokeRect(target.x * 32 + 3, target.y * 32 + 3, 26, 26); }
  if (viewport.actors !== false) drawActors(ctx, state, view, time, motion, people, map);
  if (viewport.labels) for (const n of people) if (n.actor) drawNPCNameplate(ctx, n.name, (n.drawX ?? n.x) * 32 + 16, (n.drawY ?? n.y) * 32 + 35, camX, camY);
  ctx.restore(); return { x: camX, y: camY };
}

export function drawNPCNameplate(ctx, name, cx, y, camX = 0, camY = 0) {
  if (cx < camX || cx > camX + 768) return;
  ctx.save(); ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const width = Math.ceil(ctx.measureText(name)?.width || name.length * 12) + 18, height = 24;
  const x = Math.round(Math.max(camX + 3, Math.min(camX + 768 - width - 3, cx - width / 2))); y = Math.round(y);
  if (y + height < camY || y > camY + 480) { ctx.restore(); return; }
  rect(ctx, x + 2, y, width - 4, height, '#213e48'); rect(ctx, x, y + 2, width, height - 4, '#213e48');
  ctx.fillStyle = '#fff5d7'; ctx.fillText(name, x + width / 2, y + height / 2); ctx.restore();
}

// What the yellow quest marker points at in a town.
export function wantedRole(p) { return !p.met ? 'history' : p.studied < 2 ? 'board' : !p.enemy ? 'enemy' : !p.boss ? 'boss' : null; }

// v0.51 걸어 다니는 우산몬의 발밑 그림자(뛰어오르면 작고 옅어져요)
function groundShadow(ctx, cx, cy, rx, hop = 0) {
  const k = 1 - Math.min(.35, hop / 10);
  ctx.save(); ctx.globalAlpha = .26 * k; ctx.fillStyle = '#1b2a1c';
  ctx.beginPath(); ctx.ellipse(cx, cy, rx * k, rx * .32 * k, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
// 전설의 기운: 발밑의 금빛 원과 위로 떠오르는 반짝이
function legendGlow(ctx, x, y, time) {
  const cx = x * 32 + 16, cy = y * 32 + 26;
  ctx.save(); ctx.globalAlpha = .35 + .15 * Math.sin(time / 260); ctx.fillStyle = '#ffe9a0'; ctx.beginPath(); ctx.ellipse(cx, cy, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 8; i++) { const age = (time / 14 + i * 47) % 100; ctx.globalAlpha = .8 * (1 - age / 100); rect(ctx, cx - 14 + (i * 37) % 28, cy - age * .5, 2, 2, i % 2 ? '#fff6c8' : '#ffd86a'); }
  ctx.restore();
}
function marker(ctx, x, y, time, color = '#fbdf86') {
  const top = y * 32 + 28 - 46 - 22 + Math.sin(time / 250) * 2; // 사람 키(48×48 그림의 발 위 46)
  rect(ctx, x * 32 + 8, top, 16, 18, color); rect(ctx, x * 32 + 14, top + 3, 3, 7, '#5f4a2e'); rect(ctx, x * 32 + 14, top + 12, 3, 2, '#5f4a2e');
}

// 발 y 순서로 한 번에(건물·물건·사람·우산몬)
export function drawActors(ctx, state, view, time, motion = { walking: false, distance: 0 }, people = null, map = null) {
  map ||= createMap(state.map || state.zone);
  people ||= npcs(map, state.progress[state.zone], state.flags);
  const wanted = map.kind === 'town' ? wantedRole(state.progress[state.zone] || {}) : null;
  const env = { map, state, time, motion, wanted, seen: d => d };
  let order = sceneDrawOrder(people, view, map);
  if (map?.diving) order = order.filter(n => n.player || ((n.kind === 'wild' || n.kind === 'friend') && map[Math.round(n.y)]?.[Math.round(n.x)] === 0)); // 바닷속: 물속 야생 우산몬과 나만
  for (const n of order) paintActor(ctx, n, env);
}

// 하나 그리기: 우산몬은 우산몬 그림, 나머지(사람·건물·물건·가구)는 모두 v2 팩
function grassOver(ctx, n, map) { // v2.02 키 큰 풀 속이면 발이 가려요
  if (!map || map.kind === 'room' || map.diving) return; const x = Math.round(n.drawX ?? n.x), y = Math.round(n.drawY ?? n.y);
  if (map[y]?.[x] === 3 && Math.abs((n.drawX ?? n.x) - x) < .2 && Math.abs((n.drawY ?? n.y) - y) < .2) v2GrassOver(ctx, x, y);
}
export function paintActor(ctx, n, env) {
  const { map, time, wanted } = env;
  if (n.kind === 'wild' || n.kind === 'friend') { // 걸어 다니는 우산몬: 가는 쪽을 보고, 걸을 때 통통 튀어요
    const f = facing(n.species), nd = n.dir, flip = (nd === 'right' && f === 'left') || (nd === 'left' && f === 'right'), hop = n.walking ? Math.abs(Math.sin(time / 70)) * 3 : 0;
    if (map?.diving && SURFACE_BIRDS.has(Number(n.species))) return; // 물 위의 새는 잠수하면 안 보여요
    const swim = map?.[Math.round(n.y)]?.[Math.round(n.x)] === 0 && (!map.diving || SURFACE_BIRDS.has(Number(n.species)));
    if (swim) {
      const bob = Math.sin(time / 420 + n.x * 1.7) * 2, line = n.y * 32 + 20;
      ctx.save(); ctx.beginPath(); ctx.rect(n.x * 32 - 24, n.y * 32 - 60, 80, line - (n.y * 32 - 60)); ctx.clip();
      if (flip) { ctx.translate(n.x * 32 * 2 + 32, 0); ctx.scale(-1, 1); }
      drawMonsterField(ctx, n.species, n.x * 32 - 6, n.y * 32 - 8 + bob, 44, time / 1000); ctx.restore();
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.5; const w = 14 + Math.sin(time / 300 + n.x) * 2;
      ctx.beginPath(); ctx.ellipse(n.x * 32 + 16, line, w, 4, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    } else {
      groundShadow(ctx, n.x * 32 + 16, n.y * 32 + 29, 13, hop);
      ctx.save(); if (flip) { ctx.translate(n.x * 32 * 2 + 32, 0); ctx.scale(-1, 1); }
      drawMonsterField(ctx, n.species, n.x * 32 - 6, n.y * 32 - 12 - hop, 44, time / 1000); ctx.restore();
      grassOver(ctx, n, map);
    }
    return;
  }
  if (n.kind === 'legend') { legendGlow(ctx, n.x, n.y, time); drawMonsterField(ctx, n.species, n.x * 32 - 10, n.y * 32 - 22 + Math.round(Math.sin(time / 300) * 2), 52, time / 1000); if (!n.used) marker(ctx, n.x, n.y, time, '#ffe9a0'); return; }
  v2Actor(ctx, n, env); if (n.player || n.actor || n.kind === 'person' || n.role) grassOver(ctx, n, map);
  if (!n.player && wanted && n.id === wanted) marker(ctx, n.x, n.y, time);
}

// Whole objects and people share one foot-point depth order.
export function sceneDrawOrder(people, view, map = createMap(0)) {
  const items = people.map(n => ({ ...n, x: n.drawX ?? n.x, y: n.drawY ?? n.y, depth: (n.drawY ?? n.y) * TILE + 28, player: false }));
  items.push({ x: view.x, y: view.y, depth: view.y * TILE + 28, player: true });
  for (const b of map.buildings) items.push({ scenery: b.kind, building: b, depth: (b.y + b.h) * TILE });
  for (const b of map.structures || []) items.push({ scenery: b.kind, building: b, depth: (b.y + b.h) * TILE }); // v0.74 터미널·시가지 집
  for (const d of map.decor) {
    if (d.kind === 'fence' || d.kind === 'rail') { for (let i = 0; i < d.len; i += 2) items.push({ scenery: d.kind, x: d.x + i, y: d.y, w: Math.min(2, d.len - i), depth: d.y * TILE + 27 }); continue; }
    const depth = { flower: 22, bed: 22, tuft: 22, shrub: 24, tree: 24, beacon: 28, barrier: 27, planter: 29, monument: 32, boat: 70, ferry: -40, rock: 26, crag: 30, tetrapods: 26, railv: 28, ...FURNITURE_DEPTH }[d.kind] ?? 24;
    items.push({ scenery: d.kind, x: d.x, y: d.y, w: d.w, h: d.h, common: d.common, depth: d.y * TILE + depth });
  }
  return items.sort((a, b) => a.depth - b.depth);
}

export function mapLabel(id) { return getMapDef(id).name; }
