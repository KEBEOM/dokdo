// v3.00·v3.01 실제 브라우저(Chromium) 검사: dist/index.html(v1.5 통합판)을 열어 사용자가 하는 순서대로 눌러 봐요.
//   node tests/tide.browser.mjs [desktop|mobile|all]   → screens/v300/*.png, screens/v300/report.json
// v1.6: 1인칭 교감(말 걸기·쓰다듬기 끌기·먹이 끌기·하트 저장·같은 개체 계속 동행), 거리별 소리·음소거 복원도 봐요.
// 1 움직이는 타이틀 · 2 도동항 시작 · 3 첫 우산몬 교감 · 4 동행·해제·재회 · 5 독도행 여객선 · 6 맵 이동과 충돌
// 7 컷씬·추억 앨범 · 8 저장과 불러오기(예전 판 기록 이어받기 포함) · 9 모바일 화면 · 10 회귀(공부 수첩·예전 판·콘솔 오류)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const root = path.resolve(new URL('..', import.meta.url).pathname);
const out = path.join(root, 'screens', 'v300');
fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]), f = path.join(root, u.endsWith('/') ? u + 'index.html' : u);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}`;
const which = process.argv[2] || 'all';
const report = {};
const wait = ms => new Promise(r => setTimeout(r, ms));

async function run(kind) {
  const mobile = kind === 'mobile';
  const browser = await chromium.launch();
  const ctx = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1920, height: 1080 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console ' + m.text()); });
  const r = report[kind] = { errors };
  const shot = async name => { await page.screenshot({ path: path.join(out, `${kind}-${name}.png`) }); };
  const ev = fn => page.evaluate(fn);
  const until = async (fn, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await page.evaluate(fn)) return true; await wait(60); } throw new Error('timeout: ' + fn); };
  const tap = async (sel) => { const b = await page.locator(sel).boundingBox(); assert(b, sel); if (mobile) await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
  const button = async text => { const l = page.locator('#content button', { hasText: text }).first(); await l.waitFor({ state: 'visible', timeout: 5000 }); if (mobile) await l.tap(); else await l.click(); };
  // 필드의 논리 좌표 → 화면 좌표(게임의 unproject.toScreen과 같은 계산)
  const screenOf = (x, y) => page.evaluate(([x, y]) => { const [u, v] = unproject.toScreen(x, y), b = canvas.getBoundingClientRect(); return [b.left + u / state.density, b.top + v / state.density]; }, [x, y]);
  const tapAt = async (x, y) => { const [cx, cy] = await screenOf(x, y); if (mobile) await page.touchscreen.tap(cx, cy); else await page.mouse.click(cx, cy); };
  const skipMovie = async () => { for (let i = 0; i < 40 && await ev(() => !!movie); i++) { await page.keyboard.press('Space'); await wait(40); } };

  await page.goto(base + '/dist/');
  await until(() => document.getElementById('wait').style.display === 'none' || document.getElementById('wait').hidden);
  await wait(400);

  // 1 움직이는 타이틀: 바다·배·갈매기는 움직이고 로고·버튼 자리는 고정
  const frameA = await ev(() => { const c = document.getElementById('splash'); return c.getContext('2d').getImageData(0, 0, c.width, c.height).data.filter((_, i) => i % 97 === 0).join(); });
  const btnA = await page.locator('#start').boundingBox();
  await shot('01-title');
  await wait(1500);
  const frameB = await ev(() => { const c = document.getElementById('splash'); return c.getContext('2d').getImageData(0, 0, c.width, c.height).data.filter((_, i) => i % 97 === 0).join(); });
  const btnB = await page.locator('#start').boundingBox();
  assert.notEqual(frameA, frameB, '타이틀이 움직이지 않아요');
  assert.deepEqual(btnA, btnB, '버튼 자리가 바뀌었어요');
  // 로고: 로고 그림이 불투명한 화소만 골라 두 시각을 비교해요(투명한 틈으로 보이는 하늘은 움직여도 돼요)
  const logoPixels = () => ev(() => {
    const c = document.getElementById('splash'), tall = innerWidth / innerHeight < 1.04, [x, y, w, h] = tall ? [45, altArt ? 20 : 70, 678, 226] : altArt ? [33, 360, 594, 198] : [383, 27, 834, 278];
    const m = document.createElement('canvas'); m.width = c.width; m.height = c.height; const mg = m.getContext('2d'); mg.drawImage(images.uiLogo, x, y, w, h);
    const a = mg.getImageData(x, y, w, h).data, b = c.getContext('2d').getImageData(x, y, w, h).data; let s = '', n = 0;
    const v = []; for (let i = 0; i < a.length; i += 4 * 7) if (a[i + 3] >= 250) { v.push(b[i], b[i + 1], b[i + 2]); n++; }
    return [n, v];
  });
  const [logoN, logo] = await logoPixels();
  await wait(900);
  const [, logo2] = await logoPixels();
  let moved = 0; for (let i = 0; i < logo.length; i += 3) if (Math.max(Math.abs(logo[i] - logo2[i]), Math.abs(logo[i + 1] - logo2[i + 1]), Math.abs(logo[i + 2] - logo2[i + 2])) > 12) moved++;
  r.title = { moving: true, buttonsFixed: true, logoFixed: moved / logoN < .002, logoSamples: logoN, logoChanged: moved };
  assert(r.title.logoFixed, '로고가 흔들려요');
  // v3.04 타이틀 그림은 하나로 고정, 처음 시작할 때는 ‘새로 시작’ 단추가 없어요
  r.title.newHidden = await ev(() => document.getElementById('change').hidden);
  // v1.6 타이틀 ‘♫ 음악 듣기’ → 소리 설정 창(배경음악·환경음·효과음 따로)
  await tap('#listen'); await wait(400);
  r.title.music = await ev(() => ({ sound, mixer: panel.classList.contains('mixer'), sliders: document.querySelectorAll('#content input[type=range]').length, song: score.currentMusic?.() || null }));
  await shot('01-title-mixer');
  await ev(() => closePanel()); await wait(100);
  assert(r.title.newHidden, '처음 시작인데 새로 시작 단추가 보여요');

  // 대원 선택: 두 명만
  await tap('#team'); await wait(200);
  r.playable = await ev(() => document.querySelectorAll('#content .cast button').length);
  assert.equal(r.playable, 2);
  await page.locator('#content .cast button').nth(1).click(); await wait(150);
  r.boy = await ev(() => actor === 1 && state.me.actor === 1);
  await tap('#team'); await wait(150); await page.locator('#content .cast button').nth(0).click(); await wait(150);

  // 2 도동항 시작: 전경 → 장소명 → 만남 → 편지 → 이유 → 자유 탐험
  await tap('#start');
  await until(() => !!movie);
  r.start = await ev(() => ({ scene: state.id, chapter: movie.ch, first: movie.lines[0][0], lines: movie.lines.map(l => l[1]) }));
  assert.equal(r.start.scene, 'dodong'); assert.equal(r.start.first, 'port');
  await wait(1200); await shot('02-intro-port');
  await page.keyboard.press('Space'); await wait(300); await shot('02-intro-letter');
  await page.keyboard.press('Space'); await page.keyboard.press('Space'); await wait(300); await shot('02-intro-paper');
  await skipMovie();
  await until(() => !movie && !panel.open);
  await wait(500); await shot('02-dodong-free');
  r.start.free = await ev(() => state.id === 'dodong' && story.read);
  await ev(() => { sagaOn = false; }); // 본편 사건은 아래 ‘v3.13 본편’에서 따로 봐요
  // v3.13 ‘지금 할 일’ 길잡이: 누르면 바로 실행(김 박사 연구소로) → 필드에서 노란 고리 → 창이 열리면 노란 형광펜
  r.guide = { goal: await ev(() => GOALS.find(g => !goalDone(g)).t) };
  await tap('#goalChip');
  r.guide.easy = await ev(() => document.getElementById('main').classList.contains('easy') && getComputedStyle(document.getElementById('dex')).display === 'none');
  await until(() => !busy, 8000); await until(() => !!(state.spotTarget && state.spotTarget()), 5000).catch(() => {});
  r.guide.target = await ev(() => !!(state.spotTarget && state.spotTarget()));
  await shot('16-guide-field');
  await until(() => panel.open && !document.getElementById('spot').hidden, 20000).catch(() => {});
  r.guide.spot = await ev(() => { const b = document.getElementById('spot'); return !b.hidden && b.getBoundingClientRect().width > 10; });
  r.guide.tip = await ev(() => document.getElementById('spotTip').textContent);
  await shot('16-guide-spot');
  await ev(() => { closePanel(); spotOff(); guiding = null; state.spotTarget = null; });
  assert(/사진/.test(r.guide.goal) && r.guide.easy && r.guide.target && r.guide.spot && /눌러/.test(r.guide.tip), JSON.stringify(r.guide));
  await ev(() => { move('dodong'); }); await until(() => state.id === 'dodong' && !busy, 8000); await ev(() => closePanel()); await wait(300);

  // v3.10 출입구(1.7): 노란 포탈 없음, 도동항은 세 갈래(선착장·버스 정류장·마을 골목), 길 찾기 지도(G)로 자동 이동 → 도착해서 목록
  await wait(300);
  r.portal = { labels: await ev(() => state.labels.map(l => l.name)), noRings: await ev(() => typeof drawPortals === 'undefined' && typeof portalStep === 'undefined') };
  assert(r.portal.noRings && r.portal.labels.every(n => /^\((이동|조사|조사 완료)\) /.test(n)), JSON.stringify(r.portal));
  r.portal.gates = await ev(() => state.gates.visible.filter(g => g.dest).map(g => g.name));
  r.portal.world = await ev(() => [state.f.worldW, state.f.worldH, state.f.span]);
  assert(r.portal.gates.length <= 6 && r.portal.gates.includes('버스 정류장') && r.portal.gates.includes('마을 골목'), JSON.stringify(r.portal.gates));
  // v3.20 1.8: G는 이동 칸 보기, 길 찾기 지도는 미니맵(또는 X 메뉴)
  if (!mobile) { await page.keyboard.press('KeyG'); await wait(300); r.lanes = await ev(() => state.guide); await shot('10-lanes'); await page.keyboard.press('KeyG'); await wait(200); assert(r.lanes, 'lanes'); }
  await ev(() => localMap()); await wait(400);
  r.portal.map = await ev(() => ({ cls: panel.className, pins: document.querySelectorAll('#content .wayList button').length }));
  await shot('09-guide-map');
  await page.locator('#content .wayList button', { hasText: '버스 정류장' }).first().click();
  await wait(300); r.portal.walking = await ev(() => !!state.target() && !panel.open);
  await shot('09-guide-walking');
  await until(() => panel.open, 20000).catch(() => {});
  r.portal.arrive = await ev(() => panel.open && document.getElementById('heading').textContent);
  r.portal.choices = await ev(() => document.querySelectorAll('#content .gateList button').length);
  await shot('09-gate-list');
  await ev(() => closePanel()); await wait(100);
  assert(r.portal.map.cls.includes('walkmap') && r.portal.map.pins >= 3 && r.portal.walking && r.portal.arrive === '버스 정류장' && r.portal.choices >= 2, JSON.stringify(r.portal));
  // 자동 이동은 Esc와 방향키로 멈춰요
  await ev(() => { const g = state.gates.visible.find(g => g.name === '마을 골목'); visit(g.i); }); await wait(250);
  await page.keyboard.press('Escape'); await wait(150);
  r.portal.escStop = await ev(() => !state.target() && !titleOpen);
  await ev(() => { const g = state.gates.visible.find(g => g.name === '마을 골목'); visit(g.i); }); await wait(250);
  await page.keyboard.down('ArrowDown'); await wait(120); await page.keyboard.up('ArrowDown');
  r.portal.keyStop = await ev(() => !state.target());
  assert(r.portal.escStop && r.portal.keyStop, JSON.stringify(r.portal));
  // v3.11 명소 도착 카드: 저동항으로(명소) → 카드·틈새 지식·잠시 멈춤(P)·바로 가기(Space). 가게→도동항·뒤로 가기는 생략
  r.card = {};
  await ev(() => { move('jeodong'); }); await until(() => !document.getElementById('arrivalCard').hidden, 4000);
  r.card.early = await ev(() => JSON.stringify({ a: arrival && { t: arrival.t, need: arrival.need, skip: arrival.skip }, busy, id: state.id, panel: panel.open, movie: !!movie }));
  await wait(700);
  r.card.open = await ev(() => ({ title: document.getElementById('acTitle').textContent, fact: document.getElementById('acFact').textContent, img: document.getElementById('acImg').naturalWidth > 0, busy }));
  await shot('13-arrival-card');
  await page.keyboard.press('KeyP'); await wait(400);
  const t1 = await ev(() => arrival && arrival.t); await wait(800); const t2 = await ev(() => arrival && arrival.t);
  r.card.paused = t1 !== null && Math.abs(t2 - t1) < .05;
  await page.keyboard.press('KeyP'); await wait(200);
  await page.keyboard.press('Space'); const tSkip = Date.now();
  await until(() => state.id === 'jeodong' && !busy && document.getElementById('arrivalCard').hidden, 8000);
  r.card.arrived = await ev(() => state.id); r.card.skipMs = Date.now() - tSkip;
  await ev(() => goBack()); await wait(250); r.card.backNoCard = await ev(() => document.getElementById('arrivalCard').hidden); await until(() => state.id === 'dodong' && !busy, 6000);
  await ev(() => move('cafe')); await until(() => state.id === 'cafe' && !busy, 6000);
  await ev(() => move('dodong')); await wait(250); r.card.roomNoCard = await ev(() => document.getElementById('arrivalCard').hidden); await until(() => state.id === 'dodong' && !busy, 6000);
  await ev(() => closePanel());
  assert(r.card.open.title === '저동항' && r.card.open.fact.length > 10 && r.card.paused && r.card.arrived === 'jeodong' && r.card.skipMs < 1500 && r.card.backNoCard && r.card.roomNoCard, JSON.stringify(r.card));
  await ev(() => { cardScale = .12; });
  // v3.11 도동항 가게 문: 마을 가게·민박·식당이 각자 문 앞 출입구
  r.card.shopDoors = await ev(() => state.gates.visible.filter(g => g.dest).map(g => g.name));
  assert(['마을 가게', '바닷마을 민박', '항구 식당'].every(n => r.card.shopDoors.includes(n)), JSON.stringify(r.card.shopDoors));
  // NPC 머리 위 반투명 이름표
  r.portal.npcNames = await ev(() => typeof DATA.names[state.people[0]?.actor] === 'string');
  // 우산몬과 이름표가 겹쳐도 우산몬이 먼저: 누른 자리에 이름표가 있는 것처럼 만들고 갈매기를 눌러 본다
  await ev(() => { const [x, y] = state.grid.nearby(FIELDS.dodong.at[0], FIELDS.dodong.at[1]); state.me.x = x; state.me.y = y; state.snapCamera = true; });
  await wait(400);
  await ev(() => { window.__routeHit = routeHit; routeHit = () => ({ i: 0, name: '(이동) 시험' }); });

  // 3 첫 우산몬 교감: 갈매기를 눌러 관찰 → 사진 → (첫 촬영 컷씬) → 인사 → 같이 갈래? → 함께 출발
  const gull = await ev(() => { const a = state.animals.find(a => a.n === 67); return a && [a.x, a.y - a.size * .4]; });
  assert(gull, '도동항 괭이갈매기');
  await tapAt(...gull); await wait(300);
  await ev(() => { routeHit = window.__routeHit; });
  r.greet = { observe: await ev(() => panel.open && document.getElementById('heading').textContent) };
  r.portal.animalFirst = /괭이갈매기/.test(r.greet.observe || '');
  assert(r.portal.animalFirst, '우산몬보다 이름표가 먼저 눌렸어요: ' + r.greet.observe);
  await shot('03-observe');
  await button('사진 찍기'); await wait(300);
  r.greet.shutterMoment = await ev(() => movie?.key || null);
  if (r.greet.shutterMoment) { await wait(900); await shot('07-cut-shutter'); await skipMovie(); }
  await until(() => panel.open && [...document.querySelectorAll('#content button')].some(b => b.textContent.includes('인사하기')));
  r.greet.album = await ev(() => record.album[67]);
  await shot('03-photo');
  await button('인사하기'); await wait(900);
  await shot('03-hello-0');
  r.greet.steps = [await ev(() => greeting?.step)];
  await button('카메라 내려놓기'); await wait(1300); await shot('03-hello-1');
  r.greet.steps.push(await ev(() => greeting?.step));
  await button('같이 갈래?'); await wait(1300); await shot('03-hello-2');
  r.greet.steps.push(await ev(() => greeting?.step));
  await button('함께 출발'); await wait(300);
  r.greet.buddy = await ev(() => record.buddy);
  assert.equal(r.greet.buddy, 67);
  // 동행 개체가 실제 필드에서 따라오고 복제되지 않는지: 오른쪽으로 걸어 본다
  await page.keyboard.down('ArrowRight'); await wait(1600); await page.keyboard.up('ArrowRight');
  await page.keyboard.down('ArrowUp'); await wait(900); await page.keyboard.up('ArrowUp'); await wait(600);
  if (await ev(() => panel.open)) await ev(() => closePanel());
  r.follow = await ev(() => ({ follow: !!state.follow, dup: state.animals.filter(a => a.n === 67).length, dist: Math.round(Math.hypot(state.follow.x - state.me.x, state.follow.y - state.me.y)), onPath: state.grid.ok(state.me.x, state.me.y) }));
  assert.equal(r.follow.dup, 0, '동행 갈매기가 둘로 보여요');
  await shot('04-follow');
  // 1인칭 교감: R → 말 걸기 버튼, 몸을 끌어 쓰다듬기, 손 위의 별열매를 몸까지 끌어 먹이기
  r.size = await ev(() => { const a = state.follow, h = actorHeight(state.f, state.me.y); return { buddy: Math.round(a.size), actor: h, ratio: +(a.size / h).toFixed(2) }; });
  const followerBefore = await ev(() => [Math.round(state.follow.x), Math.round(state.follow.y)]);
  await page.keyboard.press('KeyR'); await wait(600);
  r.care = { open: await ev(() => panel.classList.contains('bond') && !!companion) };
  await button('말 걸기'); await wait(700);
  const canvasPt = (x, y) => page.evaluate(([x, y]) => { const b = companion.cv.getBoundingClientRect(); return [b.left + x * b.width / 384, b.top + y * b.height / 216]; }, [x, y]);
  const box = await ev(() => companion.box);
  const [bx0, by0] = await canvasPt((box[0] * 3 + box[2]) / 4, (box[1] + box[3]) / 2), [bx1, by1] = await canvasPt((box[0] + box[2] * 3) / 4, (box[1] + box[3]) / 2);
  await page.mouse.move(bx0, by0); await page.mouse.down(); for (let k = 1; k <= 12; k++) { await page.mouse.move(bx0 + (bx1 - bx0) * k / 12, by0 + (by1 - by0) * k / 12); await wait(30); } await page.mouse.up();
  await wait(700); await shot('04-care-pet');
  const [fx, fy] = await canvasPt(308, 148), [tx, ty] = await canvasPt((box[0] + box[2]) / 2, (box[1] + box[3]) / 2);
  await wait(900);
  await page.mouse.move(fx, fy); await page.mouse.down(); for (let k = 1; k <= 14; k++) { await page.mouse.move(fx + (tx - fx) * k / 14, fy + (ty - fy) * k / 14); await wait(30); } await page.mouse.up();
  await wait(500); await shot('04-care-feed');
  r.care.saved = await ev(() => ({ ...record.care[67] }));
  r.care.line = await ev(() => document.querySelector('#content .response')?.textContent);
  assert(r.care.saved.talk >= 1 && r.care.saved.pet >= 1 && r.care.saved.feed >= 1, '교감 기록: ' + JSON.stringify(r.care.saved));
  await button('같이 걷기'); await wait(400);
  r.care.after = await ev(() => ({ buddy: record.buddy, follow: !!state.follow, dup: state.animals.filter(a => a.n === 67).length }));
  r.care.sameSpot = JSON.stringify(followerBefore) === JSON.stringify(await ev(() => [Math.round(state.follow.x), Math.round(state.follow.y)]));
  assert(r.care.after.follow && r.care.after.buddy === 67 && r.care.after.dup === 0);
  // 거리별 소리(대원 발 기준, 화면 확대와 무관): 도동항 안쪽 길 → 부두 → 여객선 앞, 알봉 숲길
  r.sound = await ev(() => {
    const at = (id, x, y) => { const m = habitat(id, FIELDS[id], { x, y }); return { sea: +m.sea.toFixed(2), horn: +m.horn.toFixed(2), leaf: +m.leaf.toFixed(2), birds: +m.birds.toFixed(2), bugs: +m.bugs.toFixed(2), seaPan: +m.seaPan.toFixed(2), song: m.song }; };
    const zoomA = habitat('dodong', FIELDS.dodong, { x: 700, y: 600 }); const keep = zoom; setView(10, false); const zoomB = habitat('dodong', FIELDS.dodong, { x: 700, y: 600 }); setView(Math.round(keep <= 1 ? keep * 50 : 50 + (keep - 1) * 80), false);
    return { inner: at('dodong', 760, 120), pier: at('dodong', 600, 640), ferry: at('dodong', 1190, 760), albongPath: at('albong', 760, 600), albongTrees: at('albong', 420, 420), zoomSame: JSON.stringify(zoomA) === JSON.stringify(zoomB) };
  });
  assert(r.sound.pier.sea > r.sound.inner.sea && r.sound.ferry.horn > r.sound.pier.horn && r.sound.zoomSame);

  // 4 동행 해제 → 재회(다시 인사하기) → 다시 동행
  await ev(() => detail(67)); await wait(200);
  await button('동행 쉬기'); await wait(300);
  r.release = await ev(() => ({ buddy: record.buddy, friend: !!record.friends[67] }));
  await wait(1500);
  r.release.back = await ev(() => state.animals.filter(a => a.n === 67).length);
  await ev(() => observe(67)); await wait(200);
  r.release.label = await ev(() => [...document.querySelectorAll('#content button')].map(b => b.textContent).find(t => t.includes('인사')));
  await button('다시 인사하기'); await wait(500);
  r.release.reunion = await ev(() => document.querySelector('#content .fact')?.textContent);
  await shot('04-reunion');
  await button('마주 인사하기'); await wait(200); await button('같이 갈래?'); await wait(200); await button('함께 출발'); await wait(300);
  r.release.again = await ev(() => record.buddy === 67);

  // NPC: 서 있는 사람은 대원이 다가오면 바라봐요
  r.npc = await ev(() => {
    const p = state.people.find(p => !p.ends && p.actor !== actor); if (!p) return null;
    const [x, y] = state.grid.nearby(p.x + 60, p.y + 10); state.me.x = x; state.me.y = y; state.tick(.05, 0, 0);
    return { actor: p.actor, d: p.d, faces: p.d === faceDir(state.me.x - p.x, state.me.y - p.y) };
  });
  await wait(300);
  const npc = await ev(() => { const p = state.people.find(p => !p.ends && p.actor !== actor); return [p.x, p.y - actorHeight(state.f, p.y) * .45]; });
  await tapAt(...npc); await wait(300);
  r.npc.talk = await ev(() => panel.classList.contains('conversation') && document.getElementById('heading').textContent);
  await shot('10-npc-talk');
  if (await ev(() => panel.open)) { await page.keyboard.press('Escape'); await wait(150); }

  // 5 독도행 여객선: 수첩에서 독도행 승선 → 걸어가서 안내창 → 배 타기 → 2초 항해 → 동도 부두 → 2장 컷씬
  // v3.10 선착장 출입구까지 걸어가 목록에서 ‘독도행 승선’ → 승선 안내
  await ev(() => visit(0));
  await until(() => panel.open, 20000);
  r.ferry = { gate: await ev(() => document.getElementById('heading').textContent) };
  await shot('05-gate');
  await page.locator('#content .gateList button', { hasText: '독도행 승선' }).first().click(); await wait(300);
  r.ferry.card = await ev(() => document.getElementById('heading').textContent);
  await shot('05-board');
  // v3.20 1.8 대화 상자: 글자가 한 자씩 나오고 첫 Enter는 끝까지 보이기, 다음 Enter로 넘어가기
  r.ferry.typing = await ev(() => activeCard.shown < activeCard.options.text.length);
  await page.keyboard.press('Enter'); await wait(150);
  r.ferry.revealed = await ev(() => activeCard.shown === activeCard.options.text.length && panel.open);
  await page.keyboard.press('Enter'); await wait(400);
  r.ferry.sailing = await ev(() => document.getElementById('heading').textContent);
  await shot('05-sailing');
  await until(() => state.id === 'dokdo', 6000);
  await wait(500);
  r.ferry.arrive = await ev(() => ({ scene: state.id, movie: movie?.ch ?? null, buddyFollows: !!state.follow }));
  if (r.ferry.arrive.movie === 1) { await wait(900); await shot('05-arrive-movie'); await skipMovie(); }
  await wait(300); r.ferry.clue = await ev(() => panel.open && document.getElementById('heading').textContent);
  if (r.ferry.clue) { await shot('05-clue-empty'); await ev(() => { if (activeCard) { activeCard.shown = 1e9; activeCard.fn(); } }); }
  await until(() => !panel.open); await wait(500);
  await shot('05-dokdo-pier');

  // 6 맵 이동과 충돌: 바다 쪽으로 오래 걸어도 걷는 곳(흰 영역) 밖으로 나가지 않아요
  let outside = 0;
  for (const [k, ms] of [['ArrowDown', 2500], ['ArrowLeft', 2500], ['ArrowUp', 2500], ['ArrowRight', 3500]]) {
    await page.keyboard.down(k);
    for (let t = 0; t < ms; t += 250) { await wait(250); outside += await ev(() => state.grid.ok(state.me.x, state.me.y) ? 0 : 1); }
    await page.keyboard.up(k);
  }
  r.collision = { outside, at: await ev(() => [Math.round(state.me.x), Math.round(state.me.y)]) };
  assert.equal(outside, 0);
  // v3.20 1.8 동도 부두(칸 지도): 위쪽 바위·돌계단은 막혀 있고, 부두 왼쪽 끝까지 칸을 따라 걸어가요
  r.collision.cardsWhileWalking = await ev(() => panel.open ? document.getElementById('heading').textContent : null); await ev(() => closePanel());
  await ev(() => { if (momentWait) { const k = momentWait.key; momentWait = null; record.moments[k].watched = true; } closePanel(); });
  r.collision.tile = await ev(() => state.f.tile);
  r.collision.noStairs = await ev(() => !state.grid.ok(470, 300) && !state.grid.ok(760, 200));
  const goal = await ev(() => state.grid.nearby(40, 660));
  r.collision.walkway = await page.evaluate(([x, y]) => state.go(x, y) > 0, goal);
  await page.waitForFunction(([x, y]) => (state.me.x === x && state.me.y === y) || panel.open, goal, { timeout: 15000 }).catch(() => {});
  r.collision.stoppedBy = await ev(() => panel.open ? document.getElementById('heading').textContent : null);
  r.collision.walkwayReached = await ev(() => [Math.round(state.me.x), Math.round(state.me.y)]);
  r.collision.onCenter = await ev(() => { const s = state.f.tile; return (state.me.x / s - .5) % 1 === 0 && (state.me.y / s - .5) % 1 === 0; });
  await shot('06-dokdo-walkway');
  assert(r.collision.walkway && r.collision.noStairs && r.collision.onCenter && r.collision.walkwayReached[0] === goal[0] && r.collision.walkwayReached[1] === goal[1], JSON.stringify(r.collision));
  // v3.20 독도 동도·서도 8곳은 1.8 그림의 원경 관찰 화면(관찰 원으로 살피고, 나가기로 돌아와요)
  r.virtual = {};
  for (const id of ['light', 'heli', 'guard', 'usan', 'seodo', 'mulgol', 'daehan', 'peninsula']) {
    await page.evaluate(i => move(i), id); await page.waitForFunction(i => state.id === i && !busy, id, { timeout: 8000 });
    await ev(() => closePanel()); await wait(300);
    const v = await ev(() => ({ type: state.f.type, exit: !document.getElementById('exitView').hidden, points: state.f.points.length, art: images[state.id]?.width }));
    r.virtual[id] = v;
    if (!mobile || id === 'light' || id === 'seodo') await shot('06-view-' + id);
    assert(v.type === 'lens' && v.exit && v.art === 1536, id + ' ' + JSON.stringify(v));
  }
  await ev(() => move('dokdo')); await until(() => state.id === 'dokdo' && !busy, 6000); await ev(() => closePanel()); await wait(300);
  // 원경 관찰(촛대바위) → 관찰 원, 왼쪽 위 ‘나가기’로 동도 부두
  await ev(() => move('candle')); await until(() => state.id === 'candle' && !busy); await wait(600);
  r.collision.lens = await ev(() => state.f.type);
  r.exit = { lens: await ev(() => !document.getElementById('exitView').hidden && document.getElementById('exitView').textContent) };
  await shot('06-candle-lens');
  await tap('#exitView'); await until(() => state.id === 'dokdo' && !busy, 6000);
  r.exit.back = await ev(() => state.id);
  // 지형도: 우산몬·동행 없음, Esc로 나가기
  await ev(() => move('east')); await until(() => state.id === 'east' && !busy); await wait(600);
  r.exit.chart = await ev(() => ({ animals: state.animals.length, follow: !!state.follow, buddyKept: record.buddy, exit: !document.getElementById('exitView').hidden }));
  await shot('06-east-chart');
  await page.keyboard.press('Escape'); await until(() => state.id === 'dokdo' && !busy, 6000);
  r.exit.esc = await ev(() => ({ id: state.id, follow: !!state.follow, title: titleOpen }));
  assert(r.exit.lens && r.exit.back === 'dokdo' && r.exit.chart.animals === 0 && !r.exit.chart.follow && r.exit.esc.id === 'dokdo' && !r.exit.esc.title, JSON.stringify(r.exit));
  await ev(() => move('seodo')); await until(() => state.id === 'seodo' && !busy); await wait(300);
  await ev(() => move('dsea')); await until(() => state.id === 'dsea' && !busy); await wait(800);
  r.collision.dive = await ev(() => ({ type: state.f.type, animals: state.animals.length }));
  await shot('06-dsea-dive');
  await ev(() => move('dokdo')); await until(() => state.id === 'dokdo' && !busy); await wait(300);

  // v3.03 목표 칩·탐험 목표(G)
  r.v303 = { chip: await ev(() => document.getElementById('goalChip').textContent) };
  await page.keyboard.press('KeyO'); await wait(200);
  r.v303.goals = await ev(() => ({ heading: document.getElementById('heading').textContent, items: document.querySelectorAll('#content .goals button').length, total: GOALS.length }));
  await shot('11-goals');
  await ev(() => closePanel()); await wait(100);
  assert(/^🎯/.test(r.v303.chip) && r.v303.goals.items === r.v303.goals.total, JSON.stringify(r.v303));
  // v3.03 경치 보기: 조사 지점 카드의 ‘🔭 경치 보기’ → 안내 숨김·카메라가 천천히 물러남 → Esc로 끝
  const vi = await ev(() => state.f.points.findIndex((p, i) => scenic(i)));
  await page.evaluate(i => inspect(i), vi); await wait(200);
  r.v303.viewButton = await ev(() => [...document.querySelectorAll('#content button')].some(b => b.textContent.includes('경치 보기')));
  await button('경치 보기'); await wait(2500);
  r.v303.view = await ev(() => ({ on: !!viewing, cap: !document.getElementById('viewCap').hidden, cls: document.getElementById('main').classList.contains('viewing'), pan: state.pan && +state.pan.e.toFixed(2), saved: Object.keys(record.views || {}).length }));
  await shot('11-viewpoint');
  await wait(5000); await shot('11-viewpoint-wide');
  await page.keyboard.press('Escape'); await wait(300);
  r.v303.viewEnd = await ev(() => ({ on: !!viewing, cap: document.getElementById('viewCap').hidden, pan: state.pan, id: state.id }));
  assert(r.v303.viewButton && r.v303.view.on && r.v303.view.cap && r.v303.view.cls && r.v303.view.pan > 0 && r.v303.view.saved > 0 && !r.v303.viewEnd.on && r.v303.viewEnd.cap && r.v303.viewEnd.id === 'dokdo', JSON.stringify(r.v303));
  // v3.03 전설의 우산몬: 도감 수가 모자라면 장면·관찰에 나오지 않아요
  r.v303.legend = await ev(() => {
    const albumN = count(record.album), locked = LEGEND_LADDER.filter(([n]) => !legendOpen(n)).map(([n]) => n);
    const anyLocked = Object.keys(FIELDS).some(id => wildAt(id, clock).some(a => locked.includes(a.n)));
    return { albumN, locked, lockedPlaced: anyLocked, lockedShownHere: state.animals.some(a => locked.includes(a.n)), hint: legendHint() };
  });
  assert(r.v303.legend.locked.length > 0 && !r.v303.legend.lockedShownHere, JSON.stringify(r.v303.legend));
  // v3.03 폼 체인지: 하트 4개 미만이면 잠김 → 4개 이상이면 사람 모습 → 말 걸면 대사
  const keep = await ev(() => ({ buddy: record.buddy, follow: state.follow && { ...state.follow } }));
  await ev(() => { const n = 70; record.album[n] = record.album[n] || { at: Date.now() }; record.friends[n] = true; record.care[n] = { pet: 1, talk: 0, feed: 0, last: Date.now() }; record.buddy = n; state.follow = { ...(state.follow || state.me), n, x: state.me.x + 40, y: state.me.y + 10 }; delete record.forms[n]; paint(); });
  await page.keyboard.press('KeyR'); await wait(700);
  r.v303.formLocked = await ev(() => [...document.querySelectorAll('#content button')].filter(b => b.textContent.includes('모습 바꾸기')).map(b => ({ t: b.textContent, d: b.disabled })));
  await shot('11-form-locked');
  await ev(() => closePanel()); await wait(200);
  await ev(() => { record.care[70] = { pet: 6, talk: 6, feed: 4, last: Date.now() }; });
  r.v303.ready = await ev(() => formReady(70));
  await ev(() => { setForm(70, true); paint(); }); await wait(600);
  r.v303.human = await ev(() => ({ form: humanForm(70), actor: state.humanForm }));
  await shot('11-form-human');
  await ev(() => closePanel()); await page.keyboard.press('KeyR'); await wait(400);
  r.v303.talk = await ev(() => ({ heading: document.getElementById('heading').textContent, text: activeCard?.options.text || '' }));
  await shot('11-form-talk');
  await ev(() => { setForm(70, false); closePanel(); record.buddy = 0; }); await wait(100);
  await page.evaluate(k => { record.buddy = k.buddy; state.follow = k.follow; paint(); }, keep);
  assert(r.v303.formLocked.length && r.v303.formLocked.every(b => b.d) && r.v303.ready && r.v303.human.form && r.v303.human.actor === true && /사람 모습/.test(r.v303.talk.heading) && /뿔쇠오리/.test(r.v303.talk.text), JSON.stringify(r.v303));
  // v3.03 만남 자리: 걸을 수 없는 곳의 우산몬도 길 위 가장 가까운 자리에서 만나요
  await ev(() => move('dodong')); await until(() => state.id === 'dodong' && !busy, 6000); await ev(() => closePanel()); await wait(300);
  r.v303.meet = await ev(() => state.animals.map(a => { const [x, y] = meetSpot(a); return { n: a.n, off: !state.grid.ok(a.x, a.y), ok: state.grid.ok(x, y) }; }));
  assert(r.v303.meet.every(m => m.ok), JSON.stringify(r.v303.meet));
  const off = await ev(() => { const a = state.animals.find(a => !state.grid.ok(a.x, a.y)); if (!a) return null; const [x, y] = meetSpot(a); state.me.x = x; state.me.y = y; return a.n; });
  if (off) { await wait(150); await page.keyboard.press('Space'); await wait(300); r.v303.meetSpace = await ev(() => panel.open && document.getElementById('heading').textContent); await ev(() => closePanel()); }
  // v3.20 봉래폭포(1.8 칸 지도): 가장 먼 칸까지 모퉁이를 돌아 걸어가요
  await ev(() => move('bongnae')); await until(() => state.id === 'bongnae' && !busy, 6000); await ev(() => closePanel()); await wait(300);
  const far = await ev(() => { const g = state.grid, me = [state.me.x, state.me.y]; let best = null, n = -1; for (const k of g.cells) { const c = g.center(k), r = g.route(me, c).length; if (r > n) { n = r; best = c; } } return best; });
  r.v303.stairs = await page.evaluate(([x, y]) => state.go(x, y) > 0, far);
  await page.waitForFunction(([x, y]) => state.me.x === x && state.me.y === y, far, { timeout: 30000 }).catch(() => {});
  r.v303.stairsAt = await ev(() => [Math.round(state.me.x), Math.round(state.me.y)]);
  await shot('11-bongnae-stairs');
  assert(r.v303.stairs && r.v303.stairsAt[0] === far[0] && r.v303.stairsAt[1] === far[1], JSON.stringify([far, r.v303.stairsAt]));
  await ev(() => move('dokdo')); await until(() => state.id === 'dokdo' && !busy, 6000); await ev(() => closePanel()); await wait(300);

  // v3.11 관찰 화면: 탕건봉은 전체 모습부터 → 누른 곳 확대 → 전체 보기
  await ev(() => move('tanggeon')); await until(() => state.id === 'tanggeon' && !busy, 8000); await ev(() => closePanel()); await wait(500);
  r.obs = { start: await ev(() => ({ z: state.obsZoom || 1, full: state.camera && state.camera.ww >= state.f.worldW * state.camera.Z - 1 || state.camera.hh >= state.f.worldH * state.camera.z - 1, buttons: !document.getElementById('obsZoom').hidden })) };
  await shot('14-tanggeon-full');
  const tapAtW = await ev(() => { const s = unproject.toScreen ? unproject.toScreen(state.f.worldW * .3, state.f.worldH * .35) : null; return s; });
  await ev(() => obsZoomTo(2.2, [state.f.worldW * .3, state.f.worldH * .35])); await wait(600);
  r.obs.zoomed = await ev(() => state.obsZoom);
  await shot('14-tanggeon-zoom');
  await tap('#ozAll'); await wait(400);
  r.obs.back = await ev(() => state.obsZoom);
  assert(r.obs.start.z === 1 && r.obs.start.full && r.obs.start.buttons && r.obs.zoomed > 2 && r.obs.back === 1, JSON.stringify(r.obs));
  await ev(() => move('dokdo')); await until(() => state.id === 'dokdo' && !busy, 8000); await ev(() => closePanel()); await wait(300);

  // v3.13 본편 「사라진 바위 위의 손님」: 단서 카드 → 밤의 등대(전) → 폭풍으로 배가 못 떠요 → 그물 치우기(정답만 통과)
  r.saga = {};
  await ev(() => { sagaOn = true; cardScale = .05; story.clues = { granny: true }; story.truth = false; story.storm = false; story.netDone = false; closePanel(); });
  await ev(() => { move('gallery'); }); await until(() => state.id === 'gallery' && !busy, 8000);
  await until(() => panel.open && /박물관의 옛 사진/.test(document.getElementById('heading').textContent), 6000).catch(() => {});
  r.saga.clue = await ev(() => panel.open && document.getElementById('heading').textContent);
  await shot('15-clue-card');
  await ev(() => { if (activeCard) { activeCard.shown = 1e9; activeCard.fn(); } }); await wait(200);
  r.saga.count = await ev(() => clueCount());
  await ev(() => { story.clues = { granny: true, museum: true, fisher: true, empty: true, gaje: true }; closePanel(); move('light'); });
  await until(() => !!movie && movie.ch === 4, 15000).catch(() => {});
  r.saga.night = await ev(() => movie && movie.ch);
  for (let i = 0; i < 3 && await ev(() => !!movie); i++) { await page.keyboard.press('Space'); await wait(200); }
  await wait(400); await shot('15-night-legends');
  await skipMovie(); await wait(300);
  r.saga.after = await ev(() => ({ truth: story.truth, storm: story.storm, legend: legendHint() }));
  await ev(() => { closePanel(); move('dokdo'); }); await until(() => state.id === 'dokdo' && !busy, 8000); await ev(() => closePanel());
  await ev(() => { ferry('dodong'); }); await wait(200);
  r.saga.blocked = await ev(() => document.getElementById('heading').textContent);
  await ev(() => { closePanel(); move('gullcliff'); }); await until(() => panel.open && /그물/.test(document.getElementById('heading').textContent), 8000).catch(() => {});
  await shot('15-net-task');
  await page.locator('#content .stations button').first().click(); await wait(200);
  r.saga.wrong = await ev(() => !!document.querySelector('#content .warn') && !story.netDone);
  await page.locator('#content .stations button').nth(2).click(); await wait(300);
  r.saga.done = await ev(() => ({ net: story.netDone, storm: story.storm }));
  await ev(() => closePanel());
  assert(/박물관의 옛 사진/.test(r.saga.clue) && r.saga.count === 2 && r.saga.night === 4 && r.saga.after.truth && r.saga.after.storm && /배가 뜨지 않/.test(r.saga.blocked) && r.saga.wrong && r.saga.done.net && !r.saga.done.storm, JSON.stringify(r.saga));
  await ev(() => { sagaOn = false; move('dokdo'); }); await until(() => state.id === 'dokdo' && !busy, 8000); await ev(() => closePanel()); await wait(300);

  // 7 컷씬·추억 앨범: 열린 장면 다시 보기, 자동 재생 설정
  await ev(() => memoryHub()); await wait(300);
  r.album = await ev(() => ({ open: Object.keys(record.moments || {}).length, buttons: document.querySelectorAll('#content button').length, heading: document.getElementById('heading').textContent }));
  await shot('07-album');
  r.album.auto = await ev(() => [...document.querySelectorAll('#content button')].some(b => /자동/.test(b.textContent)));
  await ev(() => closePanel()); await wait(150);

  // 10 공부 수첩: 공부 1쪽, 확인 문제 한 개
  await page.keyboard.press('KeyK'); await wait(200);
  r.study = { index: await ev(() => document.querySelectorAll('#content .stations button').length) };
  await page.locator('#content .stations button').first().click(); await wait(200);
  await shot('10-study-page');
  await page.locator('#content .actions button', { hasText: '확인 문제' }).first().click(); await wait(200);
  await page.locator('#content .quizChoices button').first().click(); await wait(200);
  r.study.answered = await ev(() => Object.values(record.learning.quiz).reduce((s, q) => s + q.tries, 0));
  r.study.read = await ev(() => Object.keys(record.learning.read).length);
  await shot('10-study-quiz');
  await ev(() => closePanel()); await wait(150);

  // 8 저장과 불러오기: 새로 고침 → ‘탐험 계속하기’ → 마지막 장소·동행 그대로
  const before = await ev(() => ({ id: state.id, x: Math.round(state.me.x), y: Math.round(state.me.y), buddy: record.buddy, album: Object.keys(record.album).length, read: Object.keys(record.learning.read).length }));
  // 음소거와 음량 저장 → 새로 고침 뒤 복원
  await ev(() => { score.setVolume('music', .2); score.setVolume('amb', .9); score.setVolume('sfx', .35); });
  await page.keyboard.press('KeyU'); await wait(300);
  await page.locator('#content button.plain').first().click(); await wait(200);
  const muted = await ev(() => ({ sound, prefs: { ...score.audioPrefs() } }));
  await ev(() => closePanel());
  await ev(() => remember());
  await page.reload();
  await until(() => typeof images !== 'undefined' && images.uiMain && document.getElementById('start').textContent.includes('계속'));
  await wait(300);
  await tap('#start'); await wait(800);
  const after = await ev(() => ({ id: state.id, x: Math.round(state.me.x), y: Math.round(state.me.y), buddy: record.buddy, album: Object.keys(record.album).length, read: Object.keys(record.learning.read).length }));
  r.save = { before, after };
  r.save.mute = { before: muted, after: await ev(() => ({ sound, prefs: { ...score.audioPrefs() } })) };
  assert.equal(r.save.mute.after.sound, muted.sound); assert.equal(r.save.mute.after.prefs.music, muted.prefs.music);
  assert.equal(after.id, before.id); assert.equal(after.buddy, before.buddy); assert.equal(after.album, before.album); assert.equal(after.read, before.read);
  await shot('08-resumed');

  // 8 예전 판 기록 이어받기: 새 브라우저 저장소에 예전 판 저장만 넣고 시작
  const ctx2 = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1920, height: 1080 } });
  const p2 = await ctx2.newPage();
  await p2.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('dokdomon-save-v1', JSON.stringify({ schema: 1, started: true, avatar: 'boy', seen: [1, 34, 67], caught: [67], flags: { 'study:where': true }, learning: { G1: { attempts: 4, correct: 3, independent: 2, last: 1, seen: [], sessions: [] } }, party: [], progress: [] }));
    localStorage.setItem('dokdo100-v1', JSON.stringify({ found: ['dodong:4', 'dokdo:3', 'nowhere:9'], visits: ['dodong', 'dokdo', 'bogus'] }));
  });
  await p2.goto(base + '/dist/');
  await p2.waitForFunction(() => typeof record !== 'undefined' && typeof images !== 'undefined' && images.uiMain);
  r.migrate = await p2.evaluate(() => ({ seen: Object.keys(record.seen).map(Number), actor: record.actor, read: record.learning.read, quiz: record.learning.quiz, found: record.found, visits: record.visits, note: migratedNote }));
  assert.deepEqual(r.migrate.seen.sort((a, b) => a - b), [1, 34, 67]); assert.equal(r.migrate.actor, 1); assert.deepEqual(r.migrate.found, ['dodong:4', 'dokdo:3']);
  await ctx2.close();

  // 10 예전 판(v2.07)도 열려요
  const p3 = await ctx.newPage(); const e3 = [];
  p3.on('pageerror', e => e3.push(e.message));
  await p3.goto(base + '/dist/classic.html'); await wait(2500);
  r.classic = { title: await p3.title(), errors: e3, start: await p3.locator('#startBtn').isVisible() };
  await p3.close();

  // v3.03 처음부터 다시 하기: 도움말 → 확인 → 새로 고침 뒤 ‘탐험 시작’, 예전 판 이어받기는 다시 하지 않아요
  await ev(() => { localStorage.setItem('dokdomon-save-v1', JSON.stringify({ schema: 1, started: true, seen: [1, 2, 3], caught: [] })); restartAsk(); }); await wait(200);
  await shot('12-restart-ask');
  await Promise.all([page.waitForEvent('load'), button('처음부터 다시 하기')]); await wait(500); await until(() => typeof images !== 'undefined' && images.uiMain && document.getElementById('start'));
  await wait(300);
  r.v303.restart = await ev(() => ({ start: document.getElementById('start').textContent, album: Object.keys(record.album).length, seen: Object.keys(record.seen).length, buddy: record.buddy, migrated: localStorage.getItem('dokdo-migrated') }));
  await shot('12-restart-title');
  assert(!/계속/.test(r.v303.restart.start) && r.v303.restart.album === 0 && r.v303.restart.seen === 0 && !r.v303.restart.buddy, JSON.stringify(r.v303.restart));

  r.errors = errors.filter(e => !/favicon/.test(e));
  await browser.close();
}

try {
  for (const k of which === 'all' ? ['desktop', 'mobile'] : [which]) { await run(k); console.log(k, 'OK'); }
} finally {
  fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 1));
  server.close();
}
console.log(JSON.stringify(report, null, 1).slice(0, 6000));
