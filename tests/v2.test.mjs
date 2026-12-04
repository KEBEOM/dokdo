// v2.00 맵 에셋 v2 실제 게임 검사(Playwright): 계단·오르막 8종 왕복, 문 열기→실내→나오기→닫기, 독도 시설, 사계절
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.csv': 'text/csv' };
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!file.startsWith(root) || !fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
}).listen(0);
// --offline: play the one-file build (dokdo-explorers-offline.html) opened straight from disk, like a double-click
const offline = process.argv.includes('--offline');
const url = offline ? `${pathToFileURL(path.join(root, 'dokdo-explorers-offline.html')).href}?test` : `http://127.0.0.1:${server.address().port}/dist/?test`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
const G = fn => page.evaluate(fn);
const until = (fn, ms = 60000, arg = null) => page.waitForFunction(fn, arg, { timeout: ms, polling: 50 });

const talkAll = async () => { for (let i = 0; i < 20 && await page.$('#dialogue:not(.hidden) #nextTalk'); i++) { await page.click('#nextTalk'); await page.waitForTimeout(60); } };
const D = (f, a) => page.evaluate(f, a);
const shots = process.argv.includes('--shots') ? path.join(root, 'tests', 'shots-v2') : null; if (shots) fs.mkdirSync(shots, { recursive: true });
const shot = async n => { if (shots) await page.screenshot({ path: path.join(shots, n + '.png') }); };
const KEY = { north: 'ArrowUp', south: 'ArrowDown', east: 'ArrowRight', west: 'ArrowLeft' }, BACK = { north: 'ArrowDown', south: 'ArrowUp', east: 'ArrowLeft', west: 'ArrowRight' };
const hold = async (key, ms) => { await page.keyboard.down(key); await page.waitForTimeout(ms); await page.keyboard.up(key); };
const go = async id => { await D(i => window.__dokdo.changeMap(i, 'a', { instant: true }), id); await until(i => window.__dokdo.map.id === i && !window.__dokdo.busy, 15000, id); await talkAll(); };

// ── 0. 시작 → 도동항, v2 그림이 다 불려 오면 그려요 ──
await page.goto(url); await D(() => localStorage.clear()); await page.reload();
await page.click('#startBtn'); await page.click('[data-avatar="girl"]'); await page.click('#avatarConfirm');
await until(() => window.__dokdo.map.id === 'town0' && window.__dokdo.talk, 15000); await talkAll();
await D(() => window.__dokdo.v2.setSeason('summer')); await until(() => window.__dokdo.v2.season() === 'summer', 30000);
assert.equal(await D(() => window.__dokdo.view3d), false);

// ── 1. 계단·오르막 4방향 × 2종: 낮은 착지 → 모듈 길 → 높은 착지, 다시 내려오기. 계단 칸은 그냥 걸어서는 못 지나가요 ──
const tested = new Set(), yTrace = {};
for (const id of ['route0', 'route2', 'town0']) {
  await go(id);
  for (const l of await D(() => window.__dokdo.v2.links())) {
    if (tested.has(l.module)) continue;
    await D(([x, y]) => window.__dokdo.v2.teleport(x, y), [l.low.x, l.low.y]); await page.waitForTimeout(120);
    const ys = []; await page.keyboard.down(KEY[l.high]);
    for (let i = 0; i < 40 && !(await D(() => !!window.__dokdo.v2.climb)); i++) await page.waitForTimeout(30);
    const climbing = await D(() => window.__dokdo.v2.climb); await page.keyboard.up(KEY[l.high]);
    assert.ok(climbing, `${id} ${l.module}: 착지에서 계단으로 걸으면 오르기 시작`);
    while (await D(() => !!window.__dokdo.v2.climb)) { ys.push(await D(() => window.__dokdo.v2.view())); await page.waitForTimeout(40); }
    const at = await D(() => ({ x: window.__dokdo.state.x, y: window.__dokdo.state.y }));
    assert.deepEqual(at, l.hi, `${id} ${l.module}: 높은 착지에 도착`);
    if (l.high === 'east' || l.high === 'west') { const dy = ys[0].y - ys.at(-1).y; assert.ok(dy > .8, `${l.module}: 가로 모듈도 화면 y가 바뀌어요(대각선, Δy ${dy.toFixed(2)})`); yTrace[l.module] = dy; }
    await page.waitForTimeout(250); await hold(BACK[l.high], 260);
    for (let i = 0; i < 40 && (await D(() => !!window.__dokdo.v2.climb)); i++) await page.waitForTimeout(50);
    await page.waitForTimeout(100);
    assert.deepEqual(await D(() => ({ x: window.__dokdo.state.x, y: window.__dokdo.state.y })), l.low, `${id} ${l.module}: 다시 내려와요`);
    if (!tested.size || l.module.startsWith('ramps') && ![...tested].some(m => m.startsWith('ramps'))) { await D(([x, y]) => window.__dokdo.v2.teleport(x, y), [l.low.x, l.low.y]); await shot(`stairs-${l.module}`); }
    tested.add(l.module);
    for (const t of await D(([lid]) => { const l = window.__dokdo.map.links.find(q => q.id === lid); return [...l.tiles]; }, [l.id])) { const [x, y] = t.split(',').map(Number); assert.equal(await D(([a, b]) => window.__dokdo.v2.blocked(a, b), [x, y]), true, `${l.module}: 계단 칸 ${t}은 막혀요(모듈 길로만)`); }
  }
}
for (const m of ['stairs-north', 'stairs-south', 'stairs-west', 'stairs-east', 'ramps-north', 'ramps-south', 'ramps-west', 'ramps-east']) assert.ok(tested.has(m), `${m}을 실제 지도에서 확인`);

// ── 2. 문: 문 앞에서 위로 → 열기 4장면(110ms) → 다 열린 뒤 실내 → 나오면 문 앞 · 닫기 ──
await go('town0');
const houses = await D(() => window.__dokdo.v2.buildings()), house = houses.find(b => b.id === 'house-red' && b.enterable);
assert.ok(house, '들어갈 수 있는 집');
await D(([x, y]) => window.__dokdo.v2.teleport(x, y, 'up'), [house.door, house.y + 1]); await page.waitForTimeout(150);
await page.keyboard.down('ArrowUp'); await until(() => !!window.__dokdo.v2.door, 3000); await page.keyboard.up('ArrowUp');
const frames = new Set(); const t0 = Date.now();
while (await D(() => window.__dokdo.map.kind !== 'room') && Date.now() - t0 < 4000) { const b = (await D(() => window.__dokdo.v2.buildings())).find(q => q.x === house.x && q.y === house.y); if (b?.anim) frames.add(JSON.stringify(b.anim)); if (Date.now() - t0 > 250 && Date.now() - t0 < 330) await shot('door-opening'); await page.waitForTimeout(25); }
assert.equal(await D(() => window.__dokdo.map.kind), 'room', '다 열리면 들어가요');
assert.ok(Date.now() - t0 >= 400, '문이 다 열리기 전에는 지나가지 않아요(4×110ms)');
await until(() => !window.__dokdo.busy, 10000);
// 나오기: 실내 문으로
await D(() => { const d = window.__dokdo, m = d.map, door = m.doors[0]; d.v2.teleport(door.x, door.y - 1, 'down'); });
await hold('ArrowDown', 400); await until(() => window.__dokdo.map.id === 'town0' && !window.__dokdo.busy, 10000);
const back = await D(() => ({ x: window.__dokdo.state.x, y: window.__dokdo.state.y }));
assert.deepEqual(back, { x: house.door, y: house.y + 1 }, '같은 문 앞에 나와요');
assert.equal(await D(([x, y]) => window.__dokdo.v2.blocked(x, y), [house.door, house.y]), true, '닫힌 문 칸은 막혀요');
const closing = (await D(() => window.__dokdo.v2.buildings())).find(q => q.x === house.x && q.y === house.y).anim; assert.ok(closing?.anim === 'close' || closing === null, '나오면 문이 닫혀요');
await page.waitForTimeout(500); assert.equal((await D(() => window.__dokdo.v2.buildings())).find(q => q.x === house.x && q.y === house.y).anim, null, '닫기 끝');

// ── 3. 독도 시설: 실제 위치(동도 등대·경비대 숙소, 서도 주민숙소), 관계자 시설이라 문이 열리지 않아요 · 다른 건물 없음 ──
await go('town1');
const east = await D(() => window.__dokdo.v2.buildings()); assert.deepEqual(east.map(b => b.id).sort(), ['dokdo-lighthouse', 'guard-barracks']);
const lh = east.find(b => b.id === 'dokdo-lighthouse');
await D(([x, y]) => window.__dokdo.v2.teleport(x, y, 'up'), [lh.door, lh.y + 1]); await shot('dokdo-lighthouse'); await hold('ArrowUp', 300);
assert.equal(await D(() => window.__dokdo.map.id), 'town1', '등대는 들어가지 않아요'); assert.match(await page.textContent('#toast'), /관계자/);
await go('town3'); assert.deepEqual((await D(() => window.__dokdo.v2.buildings())).map(b => b.id), ['residents-house']);
for (const id of ['route0', 'town2', 'route3', 'town5', 'town7']) { await go(id); assert.deepEqual(await D(() => window.__dokdo.v2.buildings()), [], `${id}: 독도에 가상 건물 없음`); }

// ── 4. 사계절: 그림을 다 불러 둔 뒤 한 번에 바꾸고, 자리·진행은 그대로 ──
await go('town0'); await D(() => window.__dokdo.v2.teleport(30, 30)); const where = await D(() => ({ x: window.__dokdo.state.x, y: window.__dokdo.state.y, dir: window.__dokdo.state.dir }));
for (const s of ['spring', 'summer', 'autumn', 'winter']) {
  await D(v => window.__dokdo.v2.setSeason(v), s); await until(v => window.__dokdo.v2.season() === v, 30000, s); await page.waitForTimeout(250);
  assert.deepEqual(await D(() => ({ x: window.__dokdo.state.x, y: window.__dokdo.state.y, dir: window.__dokdo.state.dir })), where, `${s}: 자리 그대로`);
  await shot(`season-${s}`);
}

assert.deepEqual(errors, [], 'no browser errors');
await browser.close(); server.close();
console.log(`PASS: v2 map assets in the real game — stairs/ramps ×8 both ways (side modules climb diagonally: ${Object.entries(yTrace).map(([m, d]) => `${m} Δy ${d.toFixed(1)}`).join(', ')}), door open→room→back→close, Dokdo real facilities only (locked), four seasons swap in place`);
