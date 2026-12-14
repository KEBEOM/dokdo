// v2.06 필드 수정 검사(실제 게임, 브라우저): 보완팩 인물 시트·겨울옷 키·캐시 갱신, 도트 또렷함, 동료 따라오기, 돌계단·이름표, 우산몬 배치·재생성·잠수, v2.05 저장 파일
//   node tests/v206.test.mjs
import assert from 'node:assert/strict';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = createRequire(path.join(root, 'package.json'))('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
const reqs = [];
const server = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(root, u.replace(/\/$/, '/index.html')); if (u.endsWith('.png')) reqs.push(req.url); if (!fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }).listen(0);
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = []; page.on('pageerror', e => errors.push(e.message));
const D = (f, a) => page.evaluate(f, a), until = (fn, ms = 20000, a = null) => page.waitForFunction(fn, a, { timeout: ms, polling: 50 });
const talkAll = async () => { for (let i = 0; i < 40 && await page.$('#dialogue:not(.hidden)'); i++) { await page.keyboard.press('Space'); await page.waitForTimeout(50); } };
const save = JSON.parse(fs.readFileSync(path.join(root, 'tests/fixtures/save-v205.json'), 'utf8'));

// ── 1. v2.05에서 만든 저장 파일을 그대로 불러와요 ──
await page.goto(`http://127.0.0.1:${server.address().port}/dist/?test`);
await D(s => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); localStorage.setItem('dokdo-weather', 'clear'); }, save); await page.reload();
await until(() => !!window.__dokdo); await D(() => window.__dokdo.continueGame()); await until(() => window.__dokdo.state.started && window.__dokdo.map.id === 'town0', 15000); await talkAll();
await until(() => window.__dokdo.v2.season() != null, 30000);
const st = await D(() => ({ avatar: window.__dokdo.state.avatar, party: window.__dokdo.state.party.map(m => m.uid), x: window.__dokdo.state.x, y: window.__dokdo.state.y }));
assert.equal(st.avatar, 'boy'); assert.ok(st.party.includes('m-old-gull'), 'v2.05 저장의 동료(갈매기) 그대로'); assert.deepEqual([st.x, st.y], [36, 14], '저장한 자리');

// ── 2. 보완팩 인물 시트(288×384 = 96 프레임 3×4) · 겨울만 -winter 파일 · 주소에 판 번호(?v=2.06) ──
await D(() => window.__dokdo.v2.setSeason('summer')); await page.waitForTimeout(300);
const boy = reqs.find(u => /characters\/explorer-boy\.png/.test(u)); assert.ok(boy && /\?v=2\.06/.test(boy), `캐시 갱신 주소: ${boy}`);
const winterReq = reqs.find(u => /characters\/explorer-boy-winter\.png\?v=2\.06/.test(u)); assert.ok(winterReq, '겨울옷 시트를 따로 불러와요(키 끝 -winter)');
const sheet = fs.readFileSync(path.join(root, 'dist/assets/scenery/v2/characters/explorer-boy-winter.png')); assert.deepEqual([sheet.readUInt32BE(16), sheet.readUInt32BE(20)], [288, 384]);
for (const n of ['explorer-girl', 'explorer-boy', 'professor']) for (const w of ['', '-winter']) assert.ok(fs.readFileSync(path.join(root, `dist/assets/scenery/v2/characters/${n}${w}.png`)).equals(fs.readFileSync(path.join(root, `art/claude-patch-v206/v2-overlay/assets/scenery/v2/characters/${n}${w}.png`))), `${n}${w}: 받은 파일 그대로`);
const meta = await D(async () => { const { V2 } = await import('./v2-data.js'); const a = V2.assets['explorer-girl']; return { fs: a.frame_size, pivot: a.pivot, col: a.collider.rect, anim: a.animations, files: a.files }; });
assert.deepEqual(meta.fs, [48, 48]); assert.deepEqual(meta.pivot, [24, 46]); assert.deepEqual(meta.col, [18, 36, 12, 10]);
assert.deepEqual(meta.anim, { idle: [0], walk: [1, 0, 2, 0], frame_ms: 140 }, '정지 열 0, 걷기 [1,0,2,0] 140ms');
assert.ok(meta.files.winter.endsWith('explorer-girl-winter') && meta.files.summer.endsWith('explorer-girl') && meta.files.spring === meta.files.summer, '겨울만 다른 파일');

// ── 3. 도트는 늘 또렷하게, 기기 픽셀 정수 배율 ──
await page.waitForTimeout(200); assert.equal(await D(() => window.__dokdo.v2.smoothing()), false, '사람 층 부드럽게 끔');
await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(400);
assert.equal(await D(() => window.__dokdo.v2.smoothing()), false, '크기를 바꾼 뒤에도 끔');
const sc = await D(() => window.__dokdo.v2.scale()); assert.ok(Number.isInteger(Math.round(sc.K * 1000) / 1000) && sc.K >= 1, `월드 1px = 정수 기기 픽셀 (K ${sc.K})`);
await page.setViewportSize({ width: 1280, height: 800 }); await page.waitForTimeout(300);

// ── 4. 동료(갈매기)가 자취를 따라 1.8~2.3칸 뒤, 머리와 겹치지 않아요 ──
await D(() => { const s = window.__dokdo.state; s.active = s.party.findIndex(m => m.uid === 'm-old-gull'); });
const sample = async (ms, out) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { out.push(await D(() => ({ me: window.__dokdo.v2.view(), f: window.__dokdo.v2.follower(), climb: window.__dokdo.v2.climb }))); await page.waitForTimeout(40); } };
const walkHold = async (key, ms, out) => { await page.keyboard.down(key); await sample(ms, out); await page.keyboard.up(key); };
// 곧은 길(남북 큰길 36열 21~38줄)
await D(() => window.__dokdo.v2.teleport(36, 22, 'down')); await page.waitForTimeout(300);
let S = []; await walkHold('ArrowDown', 2600, S);
const steady = S.slice(25).filter(s => s.f); assert.ok(steady.length > 15, '걷는 동안 보여요');
for (const s of steady) { const d = Math.hypot(s.f.x - s.me.x, s.f.y - s.me.y); assert.ok(d >= 1.75 && d <= 2.35, `곧은 길에서 ${d.toFixed(2)}칸 뒤`); assert.equal(s.f.hits, false, '머리와 안 겹쳐요'); }
// 급회전(풀밭: 오른쪽 → 위 → 왼쪽)
await D(() => window.__dokdo.v2.teleport(40, 27, 'right')); await page.waitForTimeout(300); S = [];
await walkHold('ArrowRight', 700, S); await walkHold('ArrowUp', 500, S); await walkHold('ArrowLeft', 600, S); await sample(500, S);
for (const s of S.filter(s => s.f)) { assert.equal(s.f.hits, false, '급회전에도 머리와 안 겹쳐요'); assert.ok(Math.hypot(s.f.x - s.me.x, s.f.y - s.me.y) >= .99, '내 자리와 겹치지 않아요'); }
// 돌계단 오르내리기(도동항 36열: 낮은 착지 11줄 → 높은 착지 9줄)
await D(() => window.__dokdo.v2.teleport(36, 13, 'up')); await page.waitForTimeout(300); S = [];
await walkHold('ArrowUp', 1500, S); await sample(800, S);
assert.ok(S.some(s => s.climb?.module === 'ledge-stairs-north' && s.climb.up), '돌계단으로 올라가요');
assert.deepEqual(await D(() => [window.__dokdo.state.x, window.__dokdo.state.y]), [36, 9], '높은 착지');
for (const s of S.filter(s => s.f)) assert.equal(s.f.hits, false, '계단에서도 머리와 안 겹쳐요(자리가 없으면 잠깐 숨어요)');
const label = await D(() => [...document.querySelectorAll('.climb-label')].map(e => ({ t: e.textContent, show: e.classList.contains('show') })));
assert.ok(label.length && label.every(l => !l.show), `평소엔 ‘계단’ 이름표를 숨겨요 ${JSON.stringify(label)}`); assert.ok(label.some(l => l.t === '계단'), '돌계단은 ‘계단’');
S = []; await walkHold('ArrowDown', 1500, S); await sample(600, S);
assert.ok(S.some(s => s.climb?.module === 'ledge-stairs-north' && !s.climb.up), '돌계단으로 내려와요'); for (const s of S.filter(s => s.f)) assert.equal(s.f.hits, false);
// 절벽에 막히면 이름표가 잠깐 보여요
await D(() => window.__dokdo.v2.teleport(33, 11, 'up')); await page.waitForTimeout(300); await page.keyboard.down('ArrowUp'); await page.waitForTimeout(700); await page.keyboard.up('ArrowUp'); await page.waitForTimeout(250);
assert.ok(await D(() => [...document.querySelectorAll('.climb-label')].some(e => e.classList.contains('show'))), '막혔을 때 이름표');

// ── 5. 길: 우산몬 무리 배치 · 다가가 관찰(결투 대신) · 3~6초 뒤 다른 자리에 다시 ──
await D(() => window.__dokdo.changeMap('route1', 'a', { instant: true })); await until(() => window.__dokdo.map.id === 'route1' && !window.__dokdo.busy, 15000); await talkAll(); await page.waitForTimeout(500);
const wild = await D(() => window.__dokdo.people().filter(n => n.kind === 'wild' && !n.deep).map(n => ({ uid: n.uid, s: n.species, x: n.x, y: n.y })));
assert.ok(wild.length > 0 && wild.length <= 10, `길 ${wild.length}마리(최대 10)`);
const per = {}; for (const w of wild) per[w.s] = (per[w.s] || 0) + 1; assert.ok(Object.values(per).every(n => n <= 2), '같은 종 2마리까지');
const target = wild[0], seen0 = await D(() => window.__dokdo.state.seen.length);
const near = await D(t => { const m = window.__dokdo.map; for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if (!window.__dokdo.v2.blocked(t.x + a, t.y + b)) return { x: t.x + a, y: t.y + b, dir: a ? (a > 0 ? 'left' : 'right') : (b > 0 ? 'up' : 'down') }; return null; }, target);
assert.ok(near, '다가갈 자리'); await D(n => window.__dokdo.v2.teleport(n.x, n.y, n.dir), near); await page.waitForTimeout(150);
await page.keyboard.down({ left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' }[near.dir]); await page.waitForTimeout(400); await page.keyboard.up({ left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' }[near.dir]);
await until(t => !window.__dokdo.people().some(n => n.uid === t), 5000, target.uid); await D(() => window.__dokdo.closeModal?.()); await talkAll();
assert.ok(await D(() => window.__dokdo.state.seen.length) >= seen0, '관찰해서 도감에');
await page.waitForTimeout(7500);
const after = await D(() => window.__dokdo.people().filter(n => n.kind === 'wild' && !n.deep).map(n => ({ uid: n.uid, x: n.x, y: n.y })));
assert.ok(after.length >= wild.length, `다시 채워요(${after.length})`); const fresh = after.filter(a => !wild.some(w => w.uid === a.uid));
for (const f of fresh) assert.ok(Math.hypot(f.x - target.x, f.y - target.y) > 3, '방금 사라진 자리 둘레에는 바로 나오지 않아요');

// ── 6. 잠수하면 깊은 물에 바다 생물(최대 8), 올라오면 숨어요 ──
const wt = await D(() => { const m = window.__dokdo.map, s = window.__dokdo.state; let best = null; for (let y = 0; y < m.length; y++) for (let x = 0; x < m[0].length; x++) if (m[y][x] === 0 && !m.shallow.has(`${x},${y}`) && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => m[y + b]?.[x + a] === 0)) { const d = Math.abs(x - s.x) + Math.abs(y - s.y); if (!best || d < best.d) best = { x, y, d }; } return best; });
await D(w => window.__dokdo.v2.teleport(w.x, w.y), wt); await page.waitForTimeout(300); await page.keyboard.press('q'); await page.waitForTimeout(1500);
const deep = await D(() => window.__dokdo.people().filter(n => n.deep).map(n => n.species));
assert.ok(deep.length > 0 && deep.length <= 8, `잠수 ${deep.length}마리`); assert.ok(deep.every(id => id >= 34 && id <= 66 && ![54, 55, 56].includes(id)), '잠수 구역 = 바다 생물(갯바위 3종 제외)');
assert.equal(await D(() => window.__dokdo.v2.follower()), null, '잠수 중엔 동료가 숨어요');
await page.keyboard.press('q'); await page.waitForTimeout(800); assert.equal(await D(() => window.__dokdo.people().filter(n => n.deep).length), 0, '물 위에선 안 보여요');

assert.deepEqual(errors, [], '오류 없음');
console.log(`PASS v2.06: v2.05 저장 불러오기, 보완팩 인물 시트·겨울옷 키·?v=2.06, 도트 또렷(K ${sc.K}), 동료 1.8~2.3칸·머리 겹침 없음(곧은 길·급회전·돌계단), 이름표 숨김/막힘 때 표시, 길 ${wild.length}마리→관찰→다른 자리 재생성, 잠수 ${deep.length}마리`);
await browser.close(); server.close();
