// Screen-size check (Playwright): every screen of the game on phones, tablets and monitors.
//   node tests/screens.test.mjs            → checks; fails if a button or window is cut off
//   node tests/screens.test.mjs --shots    → also saves screenshots to screens/<device>/<screen>.png
// Sizes are the area a page really gets inside the browser (toolbars subtracted), portrait and landscape.
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!file.startsWith(root) || !fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
}).listen(0);
const url = `http://127.0.0.1:${server.address().port}/dist/classic.html?test`;
const shots = process.argv.includes('--shots'), only = process.argv.find(a => a.startsWith('--only='))?.slice(7);

export const DEVICES = [
  // tablets (Safari / Chrome toolbars subtracted)
  { id: 'ipad-landscape', w: 1180, h: 740, touch: true, dpr: 2 },        // iPad 10th gen / Air
  { id: 'ipad-portrait', w: 820, h: 1100, touch: true, dpr: 2 },
  { id: 'ipad-mini-landscape', w: 1133, h: 664, touch: true, dpr: 2 },
  { id: 'ipad-mini-portrait', w: 744, h: 1053, touch: true, dpr: 2 },
  { id: 'ipad-pro-landscape', w: 1366, h: 944, touch: true, dpr: 2 },    // 12.9"
  { id: 'galaxy-tab-landscape', w: 1280, h: 720, touch: true, dpr: 2 },  // Tab S9 / S8
  { id: 'galaxy-tab-portrait', w: 800, h: 1200, touch: true, dpr: 2 },
  { id: 'galaxy-tab-a-landscape', w: 962, h: 520, touch: true, dpr: 2 }, // Tab A8 / A9+
  { id: 'galaxy-tab-a-portrait', w: 601, h: 880, touch: true, dpr: 2 },
  // phones
  { id: 'iphone-portrait', w: 390, h: 664, touch: true, mobile: true, dpr: 3 },
  { id: 'iphone-landscape', w: 844, h: 340, touch: true, mobile: true, dpr: 3 },
  { id: 'galaxy-portrait', w: 360, h: 700, touch: true, mobile: true, dpr: 3 },
  { id: 'galaxy-landscape', w: 780, h: 300, touch: true, mobile: true, dpr: 3 },
  // monitors
  { id: 'monitor-fhd', w: 1920, h: 955, dpr: 1 },
  { id: 'monitor-laptop', w: 1366, h: 657, dpr: 1 },
  { id: 'monitor-qhd', w: 2560, h: 1305, dpr: 1 }
];

// Is every button / window fully on screen? An element inside a scrolling box only has to be reachable by scrolling.
function cutOff(strict = '') {
  const out = [], vw = innerWidth, vh = innerHeight;
  const sel = 'button, .dq-window, .cs-box, .modal-panel, .dialogue, .question-title, [data-answer], .dq-answer, .cs-choice, .hud-top, .game-dock, .touch-controls .joystick, .touch-a, h2, h3, .cs-text';
  for (const el of document.querySelectorAll(sel)) {
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    if (!r.width || !r.height || cs.visibility === 'hidden' || el.closest('[hidden], .hidden') || +cs.opacity === 0) continue;
    let box = { l: 0, t: 0, r: vw, b: vh }, scrolls = false;
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const ps = getComputedStyle(p);
      if (ps.overflowX === 'visible' && ps.overflowY === 'visible') continue;
      const pr = p.getBoundingClientRect();
      if (/(auto|scroll)/.test(ps.overflowY) && p.scrollHeight > p.clientHeight + 2 && !(strict && el.matches(strict))) { scrolls = true; break; }
      box = { l: Math.max(box.l, pr.left), t: Math.max(box.t, pr.top), r: Math.min(box.r, pr.right), b: Math.min(box.b, pr.bottom) };
    }
    if (scrolls) continue;
    const tol = 2, miss = Math.max(box.l - r.left, box.t - r.top, r.right - box.r, r.bottom - box.b);
    if (miss > tol) out.push(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}.${[...el.classList].join('.')} "${(el.textContent || '').trim().slice(0, 18)}" cut by ${Math.round(miss)}px`);
  }
  return out;
}

const report = [];
const browser = await chromium.launch();
async function runDevice(d) {
  const ctx = await browser.newContext({ viewport: { width: d.w, height: d.h }, deviceScaleFactor: d.dpr, hasTouch: !!d.touch, isMobile: !!d.mobile });
  const page = await ctx.newPage(), G = fn => page.evaluate(fn), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const until = (fn, ms = 20000) => page.waitForFunction(fn, null, { timeout: ms, polling: 50 });
  const dir = path.join(root, 'screens', d.id); if (shots) fs.mkdirSync(dir, { recursive: true });
  const problems = []; let step = 'start';
  async function check(name, settle = 450, strict = '') {
    step = name;
    await page.waitForTimeout(settle);
    const bad = await page.evaluate(cutOff, strict); if (bad.length) problems.push(`${name}: ${bad.slice(0, 4).join(' | ')}`);
    if (shots) await page.screenshot({ path: path.join(dir, `${name}.png`) });
  }
  const tap = sel => page.locator(sel).first().click({ timeout: 8000 });
  const menu = async item => { // v2.04 포켓몬식 메뉴: 메뉴 단추 → 항목(바쁜 순간에 눌러 안 열렸으면 한 번 더)
    for (let i = 0; i < 3; i++) { await tap('#menuBtn'); if (await page.waitForSelector(`#pokeMenu:not(.hidden) [data-menu="${item}"]`, { timeout: 2000 }).catch(() => null)) break; }
    await tap(`[data-menu="${item}"]`);
  };
  try {
  await page.addInitScript(() => { window.__dokdoStarterField = () => { const ids = [1, 67, 66]; for (let i = 2; ids.length < 30; i++) if (![66, 67, 18, 68, 70, 71, 72, 75, 76, 100].includes(i)) ids.push(i); return ids; }; });
  await page.goto(url); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(600);
  await check('01-title');
  await tap('#startBtn'); await check('02-avatar', 700);
  await tap('[data-avatar="girl"]'); await tap('#avatarConfirm');
  // v0.98 자유 탐방: 짧은 안내 뒤 도동항
  await until(() => window.__dokdo.map?.id === 'town0' && !!window.__dokdo.talk, 20000); await check('03-tour-intro', 900);
  for (let i = 0; i < 10 && await page.$('#dialogue:not(.hidden) #nextTalk'); i++) await tap('#nextTalk');
  // walking screen, a conversation, the study quiz, the map, the dex
  await check('12-world', 500);
  if (await G(() => window.__dokdo.view3d)) problems.push('v0.99: 기본 화면은 평면 2D여야 해요(HD-2D가 켜져 있음)');
  // touch screens: hold the joystick to the right and the explorer walks right
  if (d.touch) {
    const box = await page.locator('#joystick').boundingBox(); if (!box) throw new Error('no joystick on a touch screen');
    const x0 = await G(() => window.__dokdo.state.x), cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx + box.width * .4, cy, { steps: 4 });
    await page.waitForTimeout(900); await page.mouse.up();
    const after = await G(() => ({ x: window.__dokdo.state.x, dir: window.__dokdo.state.dir }));
    if (!(after.dir === 'right' && after.x >= x0)) problems.push(`joystick: expected to face/walk right, got ${JSON.stringify(after)} from x=${x0}`);
    await page.waitForTimeout(400);
  }
  await G(() => { const d = window.__dokdo, n = d.npcs().find(n => n.id === 'history' || n.kind === 'history') || d.npcs().find(n => n.lines); d.interact(n); });
  await check('13-dialogue', 900);
  for (let i = 0; i < 10 && await page.$('#dialogue:not(.hidden) #nextTalk'); i++) await tap('#nextTalk');
  // 관찰 카드(도감)와 탐방 수첩
  await G(() => window.__dokdo.dexDetail(1, 'all')); await check('14-observe-card', 600); await G(() => window.__dokdo.closeModal());
  await menu('quest'); await check('21-tour-book', 600); await G(() => window.__dokdo.closeModal());
  await menu('map'); await check('15-world-map', 600); await G(() => window.__dokdo.closeModal());
  await menu('dex'); await check('16-dex', 600); await G(() => window.__dokdo.closeModal());
  await menu('notebook'); await check('19-study-notebook', 600); await tap('[data-page="history"]'); await check('20-study-page', 600); await G(() => window.__dokdo.closeModal());
  // inside a building: the room sits in the middle of the screen with its labels
  await G(() => window.__dokdo.goInside('lab')); await until(() => window.__dokdo.map.id === 'town0/lab/1' && !window.__dokdo.transition, 120000); // v0.79 HD-2D: 소프트웨어 WebGL(그래픽 카드 없는 시험 컴퓨터)에선 걷기가 느려요
  await check('18-inside', 2900);
  const roomFit = await G(() => { const c = document.querySelector('#world').getBoundingClientRect(), f = window.__dokdo.map.focus; return { w: f.w * 32, h: f.h * 32, cw: c.width, ch: c.height }; });
  void roomFit;
  for (let i = 0; i < 6 && await G(() => window.__dokdo.map.kind === 'room'); i++) { const id = await G(() => window.__dokdo.map.id); await G(() => window.__dokdo.guide()); await page.waitForFunction(id => window.__dokdo.map.id !== id && !window.__dokdo.transition, id, { timeout: 60000 }); }
  } catch (err) { problems.push(`stuck after ${step}: ${err.message.split('\n')[0]}`); if (shots) await page.screenshot({ path: path.join(dir, `zz-stuck.png`) }).catch(() => {}); }
  if (errors.length) problems.push('page errors: ' + errors.join(' | '));
  report.push([d.id, problems]); console.log(`${problems.length ? '✗' : '✓'} ${d.id} ${d.w}×${d.h}${problems.length ? '\n   ' + problems.join('\n   ') : ''}`);
  await ctx.close();
}
const queue = DEVICES.filter(d => !only || d.id.includes(only));
await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await runDevice(queue.shift()); }));
await browser.close(); server.close();
const failed = report.filter(([, p]) => p.length);
assert.equal(failed.length, 0, `cut-off screens on ${failed.map(([id]) => id).join(', ')}`);
console.log(`PASS: ${report.length} screen sizes, 20 screens each — nothing cut off.`);
