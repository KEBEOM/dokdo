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
  let lw = 360, lh = 260, running = null, scene = null, vars = {}, raf = 0, waiter = null, skipped = false;
  function resize() { const r = root.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, k = Math.max(1, Math.round(Math.min(r.width / 360, r.height / 260) * dpr)) / dpr; lw = Math.ceil(r.width / k); lh = Math.ceil(r.height / k); const dk = Math.max(1, Math.round(k * dpr)); cv.width = lw * dk; cv.height = lh * dk; g.setTransform(dk, 0, 0, dk, 0, 0); /* v2.05 기기 픽셀 해상도 */ cv.style.width = lw * k + 'px'; cv.style.height = lh * k + 'px'; g.imageSmoothingEnabled = false; }
  function draw(t) {
    // v2.05(v6 확정 화풍): 배·하늘 원화가 없어서 바다(또는 풀밭) 타일만 — 다른 그림체를 섞지 않아요. 배 원화가 오면 여기에 놓아요
    const s = v2Shown(), base = s && assetImage(V2.base.files[s]); if (!base) return;
    const W = lw, H = lh, names = V2.base.names, R = V2.res || 1, sea = scene?.bg !== 'grass', off = sea ? Math.floor(t / 90) % T : 0;
    for (let y = 0; y < H; y += T) for (let x = -T; x < W + T; x += T) { const i = names.indexOf(sea ? (y < H * .4 ? 'water-deep' : 'water') : 'grass'); g.drawImage(base, i * T * R, 0, T * R, T * R, x + off, y, T, T); }
    const boat = V2.assets[scene?.boat || 'boat-ferry'];
    if (sea && boat) { const by = Math.round(H * .66) + Math.round(Math.sin(t / 420) * 2); v2Draw(g, scene?.boat || 'boat-ferry', Math.round(W / 2), by); }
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
