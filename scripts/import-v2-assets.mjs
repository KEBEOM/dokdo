// 맵 에셋 팩(v2·v2.1, v6 확정 화풍은 scripts/v6/build_pack.py로 만든 폴더) → 게임으로 가져오기 (통합 아틀라스 world.png는 게임이 안 써서 가져오지 않아요)
//   node scripts/import-v2-assets.mjs <압축 푼 dokdo-map-assets-v2 폴더>
// 실제로 쓰는 정규화 PNG(tiles·terrain·characters·buildings·props·portraits)만 dist/assets/scenery/v2/ 로 복사하고,
// manifest.json·tile-index.json의 필요한 부분을 dist/v2-data.js 로 만들어요(source-art·previews-4x·검수실은 쓰지 않아요).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pack = path.resolve(process.argv[2] || ''); if (!fs.existsSync(path.join(pack, 'manifest.json'))) { console.error('팩 폴더를 알려 주세요(manifest.json이 있는 곳)'); process.exit(1); }
const man = JSON.parse(fs.readFileSync(path.join(pack, 'manifest.json'), 'utf8'));
const tiles = fs.existsSync(path.join(pack, 'tile-index.json')) ? JSON.parse(fs.readFileSync(path.join(pack, 'tile-index.json'), 'utf8')) : [];
const OUT = path.join(root, 'dist/assets/scenery/v2'); fs.rmSync(OUT, { recursive: true, force: true });
let n = 0, bytes = 0;
const key = rel => { // 'characters/child/spring.png' → 'scenery/v2/characters/child/spring'
  const src = path.join(pack, rel), dst = path.join(OUT, rel); if (!fs.existsSync(src)) throw new Error('없는 파일: ' + rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst); n++; bytes += fs.statSync(src).size;
  return 'scenery/v2/' + rel.replace(/\.png$/, '');
};
const seasonKeys = files => Object.fromEntries(Object.entries(files).map(([s, f]) => [s, key(f)]));
const assets = {};
for (const [id, a] of Object.entries(man.assets)) {
  const e = { ...a, files: seasonKeys(a.season_files) }; delete e.season_files;
  if (a.closed_files) { e.closed = seasonKeys(a.closed_files); delete e.closed_files; }
  assets[id] = e;
}
const autotiles = Object.fromEntries(Object.entries(man.autotiles).map(([id, a]) => [id, {
  overlay: seasonKeys(a.season_overlay_files), /* v2.01 불투명판(season_files)은 게임이 안 써서 가져오지 않아요 */ columns: a.columns, foreground: a.foreground, background: a.background, raw: a.raw_mask_to_index }]));
const data = {
  schema: man.schema, tile: man.tile_size, res: man.res || 1, seasons: man.seasons, bits: man.autotile_bits, release: man.release || null, // v6: 그림은 월드의 res배 해상도
  base: { names: man.base_tiles.names, columns: man.base_tiles.columns, files: seasonKeys(man.base_tiles.season_files), aliases: man.base_tiles.aliases || {}, variants: man.base_tiles.variant_groups || {} }, // v2.1: 재질 이름 → a–d 변형
  cliffWall: man.cliff_wall_tiles ? { frames: man.cliff_wall_tiles.frames, files: seasonKeys(man.cliff_wall_tiles.season_files) } : null,
  underwater: man.underwater_edge_tiles ? { files: seasonKeys(man.underwater_edge_tiles.season_files), count: man.underwater_edge_tiles.tile_count } : null,
  families: [...new Set(tiles.map(t => t.family))].map(f => { const l = tiles.filter(t => t.family === f); return { family: f, first: l[0].id, count: l.length }; }),
  autotiles, assets,
};
// 오프라인 한 파일 만들기가 그림을 찾을 수 있게 "key": "…" 모양으로도 남겨요
const keys = [...new Set(JSON.stringify(data).match(/scenery\/v2\/[A-Za-z0-9_./-]+/g))];
const js = `// v2 맵 에셋 인계 팩(dokdo-assets/2.0, v2.1 추가분 포함)에서 만든 자료 — scripts/import-v2-assets.mjs 로 다시 만들어요. 손으로 고치지 마세요.\n` +
  `export const V2 = ${JSON.stringify(data)};\n` +
  `export const V2_KEYS = ${JSON.stringify(keys.map(k => ({ key: k })))};\n`;
fs.writeFileSync(path.join(root, 'dist/v2-data.js'), js);
console.log(`v2 에셋 ${n}장(${(bytes / 1048576).toFixed(1)} MB) → dist/assets/scenery/v2, 자료 → dist/v2-data.js (${(js.length / 1024).toFixed(0)} KB, 그림 키 ${keys.length}개)`);
