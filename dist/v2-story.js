// v2.01 이야기 장면(배 타고 건너기 등): 그림은 받은 맵 에셋 팩(v2)만 — 바다 바닥 타일, 배, 탐험대원·박사 스프라이트.
// 옛 cutscene.js(손그림 하늘·섬 카드)와 같은 쓰임새: play(script, { vars }) · active() · current · handleKey(e)
import { V2, } from './v2-data.js';
import { assetImage } from './assets.js';
import { v2Draw, v2Person, v2Shown } from './v2.js';

const T = 32;
export function createStoryPlayer(root, { onBlip } = {}) {
  root.innerHTML = `<canvas class="cs-canvas v2-story" aria-hidden="true"></canvas>
    <div class="cs-overlay" aria-hidden="true"><div class="cs-caption"></div></div>
    <button class="cs-skip" type="button" aria-label="이야기 건너뛰기">건너뛰기 ▸▸</button>
    <div class="cs-box"><div class="cs-name"></div><p class="cs-text"></p><button class="cs-next" type="button" aria-label="다음 대사">▼</button></div>`;
  const cv = root.querySelector('canvas'), g = cv.getContext('2d'), nameEl = root.querySelector('.cs-name'), textEl = root.querySelector('.cs-text'), capEl = root.querySelector('.cs-caption');
  let running = null, scene = null, vars = {}, raf = 0, waiter = null, skipped = false;
  function resize() { const r = root.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, k = Math.max(1, Math.round(Math.min(r.width / 360, r.height / 260) * dpr)) / dpr; cv.width = Math.ceil(r.width / k); cv.height = Math.ceil(r.height / k); cv.style.width = cv.width * k + 'px'; cv.style.height = cv.height * k + 'px'; g.imageSmoothingEnabled = false; }
  function draw(t) {
    const s = v2Shown(), base = s && assetImage(V2.base.files[s]); if (!base) return;
    const W = cv.width, H = cv.height, names = V2.base.names, sea = scene?.bg !== 'grass', bd = V2.assets['story-sea-horizon'], sky = sea && bd && assetImage(bd.files[s]);
    if (sky) { // v2.02(팩 v2.1): 하늘·수평선 배경 — 아래쪽 바다는 water-deep 타일과 같은 무늬라 그 밑으로 타일을 이어 깔아요
      const top = Math.min(0, Math.round(H * .4) - 184); // 수평선(배경 y≈184)을 화면 40% 높이에
      if (top > 0) { g.drawImage(sky, 0, 0, 512, 1, 0, 0, W, top); }
      for (let x = 0, i = 0; x < W; x += 512, i++) { if (i % 2) { g.save(); g.translate(x + 512, top); g.scale(-1, 1); g.drawImage(sky, 0, 0); g.restore(); } else g.drawImage(sky, x, top); } // 넓은 화면은 거울로 이어서 구름이 잘리지 않게
      const wi = names.indexOf('water-deep');
      for (let y = top + 288; y < H; y += T) for (let x = 0; x < W; x += T) g.drawImage(base, wi * T, 0, T, T, x, y, T, T);
    } else for (let y = 0; y < H; y += T) for (let x = 0; x < W; x += T) { const i = names.indexOf(sea ? 'water-deep' : 'grass'); g.drawImage(base, i * T, 0, T, T, x, y, T, T); }
    const boat = scene?.boat || (scene?.caption?.includes('작은 배') ? 'boat-fishing-blue' : 'boat-ferry'), bob = Math.round(Math.sin(t / 420) * 2), cx = Math.round(W / 2), by = Math.round(H * .66) + bob;
    if (sea) v2Draw(g, boat, cx, by);
    const cast = scene?.cast || [];
    cast.forEach((c, i) => { const id = c.who === 'player' ? (vars.avatar === 'boy' ? 'explorer-boy' : 'explorer-girl') : /professor/.test(c.who || '') ? 'professor' : 'guide';
      v2Person(g, id, c.dir === 'left' ? 'left' : c.dir === 'up' ? 'up' : c.dir === 'down' ? 'down' : 'right', false, t, cx + (i - (cast.length - 1) / 2) * 30 + (boat === 'boat-ferry' ? 18 : 4), by - (boat === 'boat-ferry' ? 34 : 14)); });
  }
  function loop(t) { draw(t); raf = requestAnimationFrame(loop); }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  function press() { if (waiter) { const w = waiter; waiter = null; onBlip?.(); w(); } }
  function skip() { skipped = true; press(); }
  async function play(script, opts = {}) {
    if (running) return { skipped: true };
    running = script.id || 'scene'; skipped = false; vars = opts.vars || {};
    root.classList.remove('hidden'); root.classList.toggle('no-skip', opts.skippable === false); resize(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    try {
      for (const def of script.scenes) {
        if (skipped) break; scene = def; capEl.textContent = def.caption || ''; capEl.classList.toggle('show', !!def.caption);
        for (const line of def.lines || []) {
          if (skipped) break;
          const text = String(line.text || '').replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
          nameEl.textContent = line.who || ''; nameEl.hidden = !line.who; textEl.textContent = text;
          await new Promise(r => { waiter = r; });
        }
      }
    } finally { cancelAnimationFrame(raf); root.classList.add('hidden'); running = null; scene = null; await wait(10); }
    return { skipped, choices: {} };
  }
  function handleKey(e) { if (!running) return false; if (['Enter', ' ', 'e', 'E'].includes(e.key)) { press(); e.preventDefault(); return true; } if (e.key === 'Escape') { skip(); return true; } return false; }
  root.addEventListener('click', e => { if (e.target.closest('.cs-skip')) { skip(); return; } press(); });
  window.addEventListener('resize', () => { if (running) resize(); });
  return { play, skip, press, handleKey, active: () => !!running, get current() { return running; } };
}
