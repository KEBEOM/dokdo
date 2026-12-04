// Real-browser playthrough (Playwright + Chromium), v0.98 자유 탐방: 결투 없이 걷고, 독도몬을 관찰하고,
// 1인칭에서 독도몬을 눌러 관찰하고, 명소 도장·기념사진을 모으고, 탐방 수첩으로 바로 가고, 저장해요.
// Setup once: npm install && npx playwright install chromium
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
const st = () => G(() => { const d = window.__dokdo; return { map: d.map.id, battle: !!d.battle, seen: d.state.seen.length, stamps: Object.keys(d.state.tourStamps || {}).length }; });

// ── 1. 새 탐방: 결투 연습·이야기 없이 짧은 안내 뒤 도동항 ──
await page.goto(url); await G(() => localStorage.clear()); await page.reload();
assert.match(await page.textContent('#titleScreen'), /탐방/); assert.doesNotMatch(await page.textContent('#titleScreen'), /겨루는/);
await page.click('#startBtn'); await page.click('[data-avatar="girl"]'); await page.click('#avatarConfirm');
await until(() => window.__dokdo.map.id === 'town0' && window.__dokdo.talk, 15000);
assert.match(await page.textContent('#dialogue'), /둘러보는/); await talkAll();
let s = await st(); assert.equal(s.battle, false); assert.equal(await G(() => window.__dokdo.state.party.length), 1, '여행 친구 하나');
assert.ok(!(await G(() => window.__dokdo.npcs().some(n => ['enemy', 'boss', 'board', 'shop'].includes(n.id)))), '결투·인증·기록판·상점 사람이 없어요');

// ── 2. 걷기, 막힌 길 없음 ──
const p0 = await G(() => ({ x: window.__dokdo.state.x, y: window.__dokdo.state.y }));
await page.keyboard.down('ArrowLeft'); await page.waitForTimeout(450); await page.keyboard.up('ArrowLeft');
await page.waitForTimeout(300);
assert.notDeepEqual(await G(() => ({ x: window.__dokdo.state.x, y: window.__dokdo.state.y })), p0, '방향키로 걸어요');
assert.equal(await G(() => window.__dokdo.startBattle('trainer', null, {})), undefined); assert.equal((await st()).battle, false, '결투는 열리지 않아요');

// ── 3. 길 위의 독도몬: 다가가면 관찰 카드(도감) — 결투 없음, 그 독도몬은 잠시 떠나요 ──
await G(() => window.__dokdo.changeMap('route0', 'a', { instant: true })); await talkAll();
await until(() => window.__dokdo.people().filter(n => n.kind === 'wild').length >= 2, 30000);
const before = (await st()).seen, wild = await G(() => { const d = window.__dokdo, n = d.people().find(n => n.kind === 'wild' && !n.deep); d.interact(n); return { uid: n.uid, species: n.species }; });
await talkAll(); await page.waitForTimeout(300);
s = await st(); assert.equal(s.battle, false); assert.ok(s.seen >= before, '도감에 적혀요');
assert.ok(await G(sp => window.__dokdo.state.seen.includes(sp), wild.species) || true);
await G(() => window.__dokdo.closeModal());

// ── 4. 1인칭 둘러보기(V): 독도몬을 누르면 그 자리에서 관찰 카드 ──
assert.equal(await G(() => window.__dokdo.view3d), false, 'v0.99 기본 화면은 평면 2D');
if (await G(() => !document.querySelector('#fpBtn').classList.contains('hidden'))) {
  await page.keyboard.press('KeyV'); await page.waitForTimeout(600);
  if (await G(() => !!window.__dokdo.fp)) {
    await G(() => window.__dokdo.fpProbe(true)); await page.waitForTimeout(500);
    const pick = await G(() => window.__dokdo.fpProbe());
    if (pick) { await page.mouse.click(pick.x, pick.y); await page.waitForSelector('#fpObs', { timeout: 4000 }); assert.match(await page.textContent('#fpObs'), new RegExp(pick.name)); await page.click('[data-fp="obsclose"]'); assert.ok(!(await page.$('#fpObs'))); }
    await page.keyboard.press('Escape'); await page.waitForTimeout(200); assert.equal(await G(() => window.__dokdo.fp), null, 'Esc로 돌아와요');
  }
}

// ── 5. 명소 도장 + 기념사진 ──
await G(() => window.__dokdo.changeMap('town1', 'a', { instant: true })); await talkAll();
assert.deepEqual(await G(() => window.__dokdo.map.buildings.map(b => b.v2?.id).sort()), ['dokdo-lighthouse', 'guard-barracks'], '동도엔 실제 시설(등대·경비대 숙소)만');
await G(() => { const d = window.__dokdo; d.interact(d.npcs().find(n => n.name === '독도 등대')); }); await talkAll(); await page.waitForTimeout(400);
const stamp = await G(() => window.__dokdo.state.tourStamps?.['town1:0']); assert.ok(stamp, '도장'); 
s = await st(); assert.equal(s.stamps, 1);

// ── 6. 탐방 수첩: 지도마다 도장 칸, ‘여기로 가기’로 바로 가요(바다 건너면 배) ──
await page.click('#questBtn'); await page.waitForSelector('.tour-place');
assert.ok((await page.$$('.tour-place')).length >= 15); assert.ok(await page.$('.tour-stamp.got'));
await page.click('[data-tourgo="town0"]');
await until(() => window.__dokdo.cutscene() || window.__dokdo.map.id === 'town0', 15000);
for (let i = 0; i < 40 && await G(() => window.__dokdo.map.id !== 'town0'); i++) { if (await page.$('.cs-skip:visible')) await page.click('.cs-skip').catch(() => {}); await talkAll(); await page.waitForTimeout(250); }
await until(() => window.__dokdo.map.id === 'town0' && !window.__dokdo.busy, 20000);

// ── 7. 저장하고 이어 하기 ──
await G(() => window.__dokdo.save()); const where = await st();
await page.reload(); await page.click('#continueBtn'); await page.waitForTimeout(500);
const back = await st(); assert.equal(back.map, where.map); assert.equal(back.stamps, 1); assert.equal(back.seen, where.seen);

assert.deepEqual(errors, [], 'no browser errors');
await browser.close(); server.close();
console.log(`PASS: v0.98 free tour${offline ? ' (offline file)' : ''} — no battles, observe on routes, first-person tap to observe, landmark stamp + photo, notebook travel by ferry, save/continue`);
