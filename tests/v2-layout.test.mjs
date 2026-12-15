// v2.00 맵 에셋 v2 배치 검사(브라우저 없이): 모든 지도에서 나가는 길·명소·들어갈 수 있는 문이 계단·오르막 잇기로 닿아요.
// 독도: v6 원화에 실제 시설 외관이 없어 건물 없음(명소 안내판만), 울릉도 건물은 독도에 없음, 계단 칸은 막혀 있음.
import assert from 'node:assert/strict';
globalThis.document = { createElement: () => ({ getContext: () => null }) }; globalThis.location = { search: '' };
const w = await import('../dist/world.js'), M = await import('../dist/maps.js'), { V2 } = await import('../dist/v2-data.js');
const ULLEUNG_ONLY = ['shop', 'house-red', 'house-blue', 'haengnam-lighthouse', 'observatory', 'ferry-terminal'];
let maps = 0, links = 0, mods = new Set();
for (const d of M.MAPS) {
  if (d.kind === 'room') continue; const m = w.createMap(d.id), s = m.spawns.a; if (!s) continue; maps++;
  const key = (x, y) => `${x},${y}`, seen = new Set([key(s.x, s.y)]), q = [[s.x, s.y]];
  while (q.length) { const [x, y] = q.shift(); const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [x + dx, y + dy]);
    for (const l of m.links) { if (l.low.x === x && l.low.y === y) nb.push([l.hi.x, l.hi.y]); if (l.hi.x === x && l.hi.y === y) nb.push([l.low.x, l.low.y]); }
    for (const [nx, ny] of nb) { const k = key(nx, ny); if (seen.has(k) || w.blocked(m, nx, ny, [], true)) continue; seen.add(k); q.push([nx, ny]); } }
  const near = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]].some(([dx, dy]) => seen.has(key(x + dx, y + dy)));
  for (const e of m.exits.keys()) assert.ok(seen.has(e), `${d.id}: 나가는 길 ${e}`);
  for (const n of w.npcs(m, {}, {})) if (!n.actor && n.kind !== 'wild' && n.kind !== 'legend') assert.ok(near(n.x, n.y), `${d.id}: ${n.name}에 다가갈 수 있어요`);
  for (const b of [...m.buildings, ...m.structures]) { assert.ok(b.v2, `${d.id}: ${b.name}은 v2 건물`); if (b.enterable !== false) assert.ok(seen.has(key(b.portalCol, b.y + 1)), `${d.id}: ${b.name} 문 앞`); }
  if (d.island !== '울릉도') {
    const ids = [...m.buildings, ...m.structures].map(b => b.v2.id); assert.ok(!ids.some(i => ULLEUNG_ONLY.includes(i)), `${d.id}: 독도에 울릉도 건물 없음`);
    assert.deepEqual(ids, [], `${d.id}: v6 — 검증된 시설 외관 그림이 없어 독도엔 건물을 두지 않아요(마을 집에 이름만 바꿔 쓰지 않음)`);
    assert.ok([...m.buildings].every(b => b.enterable === false), '독도 시설은 관계자만');
  }
  for (const l of m.links) { links++; mods.add(l.module); for (const t of l.tiles) assert.ok(w.blocked(m, ...t.split(',').map(Number), [], true), `${d.id}: 계단 몸통 ${t} 막힘`);
    const a = V2.assets[l.module]; assert.ok(a.low_to_high_path && a.high_edge === l.high, `${l.module} 방향 = 높은 쪽`);
    if (l.high === 'east' || l.high === 'west') assert.ok(l.low.y - l.hi.y >= 1, `${d.id} ${l.module}: 가로 모듈도 높은 착지가 화면 위쪽(투영)`); }
}
for (const m of ['stairs-north', 'stairs-south', 'stairs-west', 'stairs-east', 'ledge-stairs-north']) assert.ok(mods.has(m), `${m}: 계단 4방향 + 도동항 돌계단이 실제 지도에 있어요`); // v2.06 도동항 언덕 길 = 보완팩 돌계단(오르막 ledge-ramp-north는 실제 비탈에만, 지금은 그런 곳이 없어요)
{ const t0 = w.createMap('town0'); assert.deepEqual(t0.links.map(l => [l.module, l.kind]), [['ledge-stairs-north', 'stairs']], 'v2.06 도동항 언덕 길은 돌계단(종류를 연결마다 적어요)'); assert.equal(V2.assets['ledge-ramp-north'].kind, 'ramp'); for (const id of ['ul-ledge-mid', 'ledge-stairs-north', 'ledge-ramp-north']) assert.ok(V2.assets[id], id); }
// v2.05 도동항은 언덕 한 줄·오르막 하나(승인 시안)
console.log(`PASS: v2.00 layout — ${maps} maps reachable (exits, landmarks, doors), ${links} stair/ramp links (${[...mods].sort().join(', ')}), Dokdo real facilities only`);
