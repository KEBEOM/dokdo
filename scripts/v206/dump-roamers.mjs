// v2.06 우산몬 배치 덤프·검사: 모든 길 × 4계절 × 낮·밤(+ 잠수)의 실제 배치를 뽑아 제한 위반과 통로 막힘을 봐요.
//   node scripts/v206/dump-roamers.mjs [out.json]
import fs from 'node:fs';
import { createRoamers, protectedFor, spawnCells, habitat, habitatTile, ROUTE_MAX, DIVE_MAX, deepCount } from '../../dist/roamers.js';
import { createMap, npcs, pathfind } from '../../dist/world.js';
import { MAPS } from '../../dist/maps.js';
import { getSpecies, isUnique } from '../../dist/data.js';
const out = process.argv[2], rows = [], bad = [];
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
for (const def of MAPS.filter(m => m.kind !== 'room')) for (const season of ['spring', 'summer', 'autumn', 'winter']) for (const night of [false, true]) for (const dive of [false, true]) {
  const map = createMap(def.id), people = npcs(map), me = { ...map.spawns.a }; if (dive && !deepCount(map)) continue; if (!dive && def.kind !== 'route') { // 마을: 야생 없음 확인만
    const r = createRoamers(seeded(3), () => ({ season, night })); r.sync(map, people, me, 0); r.update(map, people, me, 100, false); if (r.count) bad.push(`${def.id}: 마을에 야생 ${r.count}`); continue; }
  const r = createRoamers(seeded(def.zone * 31 + (night ? 7 : 3) + season.length), () => ({ season, night }));
  r.sync(map, people, me, 0); if (dive) { map.diving = true; } r.update(map, people, me, 10, false);
  const L = r.list.filter(x => !!x.deep === dive && x.kind === 'wild'), prot = protectedFor(map, people), cap = dive ? Math.min(DIVE_MAX, deepCount(map)) : ROUTE_MAX;
  const tag = `${def.id} ${season} ${night ? '밤' : '낮'}${dive ? ' 잠수' : ''}`;
  if (L.length > cap) bad.push(`${tag}: ${L.length} > ${cap}`);
  const cnt = {}; for (const w of L) cnt[w.species] = (cnt[w.species] || 0) + 1; for (const [id, n] of Object.entries(cnt)) if (n > 2) bad.push(`${tag}: 종 ${id} ${n}마리`);
  for (const w of L) {
    const sp = getSpecies(w.species), hab = dive ? 'deep' : habitat(w.species), when = { season, night };
    if (isUnique(sp)) bad.push(`${tag}: 전설/스타팅 ${w.species}`);
    if (!habitatTile(map, w.x, w.y, hab)) bad.push(`${tag}: ${w.species} 사는 곳 아님 ${w.x},${w.y}`);
    if (!dive && habitat(w.species) === 'sea') bad.push(`${tag}: 바다 생물 ${w.species}이 물 위 길에`);
    if (D(w, me) < 5) bad.push(`${tag}: 나와 ${D(w, me).toFixed(1)}칸`);
    for (const p of prot) if (D(w, p) <= (p.radius ?? 2)) { bad.push(`${tag}: 보호 자리 ${p.x},${p.y} 근처 ${w.x},${w.y}`); break; }
    for (const o of L) if (o !== w && D(w, o) < 1.8) { bad.push(`${tag}: 서로 ${D(w, o).toFixed(2)}칸`); break; }
    if (map[w.y][w.x] === 2) bad.push(`${tag}: 길 한가운데`);
    if (map.links?.some(l => l.tiles.has(`${w.x},${w.y}`))) bad.push(`${tag}: 계단 위`);
  }
  // 통로 막힘: 시작 → 모든 출구가 우산몬을 사람처럼 막는다고 쳐도 이어지는지
  if (!dive) for (const [k] of map.exits) { const [x, y] = k.split(',').map(Number); if (!pathfind(map, me.x, me.y, x, y, [...people, ...L]).length) bad.push(`${tag}: 출구 ${k} 막힘`); }
  const groups = {}; for (const w of L) groups[w.group] = (groups[w.group] || 0) + 1;
  rows.push({ map: def.id, season, night, dive, count: L.length, cap, species: L.map(w => w.species), sizes: Object.values(groups).sort(), habitats: [...new Set(L.map(w => dive ? 'sea' : habitat(w.species)))], cells: L.map(w => [w.x, w.y]) });
}
const n = rows.length, total = rows.reduce((a, r) => a + r.count, 0), sizes = rows.flatMap(r => r.sizes).reduce((a, s) => (a[s] = (a[s] || 0) + 1, a), {});
if (out) fs.writeFileSync(out, JSON.stringify({ rows, bad }, null, 1));
console.log(`배치 ${n}건 · 우산몬 ${total}마리 · 무리 크기 ${JSON.stringify(sizes)} · 길 평균 ${(rows.filter(r => !r.dive).reduce((a, r) => a + r.count, 0) / rows.filter(r => !r.dive).length).toFixed(1)}마리 · 잠수 평균 ${(rows.filter(r => r.dive).reduce((a, r) => a + r.count, 0) / Math.max(1, rows.filter(r => r.dive).length)).toFixed(1)}`);
console.log(bad.length ? `위반 ${bad.length}건:\n` + bad.slice(0, 30).join('\n') : '위반 0건');
for (const r of rows.filter(r => r.count < (r.dive ? 3 : 6)).slice(0, 12)) console.log('적은 곳', r.map, r.season, r.night ? '밤' : '낮', r.dive ? '잠수' : '', r.count, '/', r.cap);
process.exit(bad.length ? 1 : 0);
