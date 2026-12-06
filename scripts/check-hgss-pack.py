#!/usr/bin/env python3
"""HGSS풍 도트 팩(v4) 받는 쪽 검사 — 크기는 지금 게임(v2.1)과 똑같고, 그림만 하트골드·소울실버처럼 깔끔한 도트인지 숫자로 확인해요.

    python3 -I check-hgss-pack.py <v4 팩 폴더> --ref <v2.1 팩 폴더> [--partial] [--pilot] [--json 결과.json]

  --partial  나눠 보내는 묶음: 아직 없는 ID는 주의로만
  --pilot    시범 묶음(요청서 2장의 18종): 그 18종이 다 있는지만 확인하고 나머지는 보지 않아요

검사 (하나라도 FAIL이면 받지 않아요):
  1. 규격: v2.1과 같은 ID·크기·피벗·프레임 배치(tile_size 32, 인물 48×48 피벗 [24,46]).
  2. 알파는 0 또는 255만.
  3. 색 수 상한(투명 제외): 타일 한 칸 ≤ 24, 인물 시트 계절 하나 ≤ 20, 소품 한 프레임 ≤ 24(큰 것 ≤ 32), 건물 한 프레임 ≤ 48, 초상화 ≤ 64.
  4. 번짐: 바닥·자동 연결 타일에서 3×3 창 안에 4색 이상인 픽셀 ≤ 18%.
     (v2.1은 51~86%라 떨어져요. 큰 그림을 줄이거나 흐리게 하면 떨어져요)
  5. 밋밋함 금지(지난번 v3처럼 코드로 찍은 납작한 도형을 걸러요):
     - 타일: 색 4가지 이상, 한 색이 칸의 72% 이하, 물·바닥에도 무늬.
     - 인물 시트: 색 10가지 이상. 소품 프레임(불투명 120픽셀 이상): 색 6가지 이상. 건물 프레임: 색 14가지 이상.
     - 인물·소품·건물 그림의 가장 큰 단색 덩어리가 불투명 영역의 45% 이하.
  6. 외곽선: 인물·소품·건물 가장자리 픽셀(투명과 닿은 칸) 중 70% 이상이 어두운 색(밝기 ≤ 110).
  7. 크기 비율: 사람·소품의 실제 그림 크기가 표의 범위 안(쓰레기통·난간이 사람보다 크지 않게).
  8. 바닥 이음매: 같은 재질 변형 a–d를 이어 붙였을 때 경계 차이 ≤ 안쪽 차이 × 1.5.
"""
import json, os, sys, argparse
from collections import Counter
import numpy as np
from PIL import Image

ap = argparse.ArgumentParser(); ap.add_argument('pack'); ap.add_argument('--ref', required=True); ap.add_argument('--json'); ap.add_argument('--partial', action='store_true'); ap.add_argument('--pilot', action='store_true')
args = ap.parse_args(); P = args.pack
man = json.load(open(os.path.join(P, 'manifest.json'), encoding='utf-8')); ref = json.load(open(os.path.join(args.ref, 'manifest.json'), encoding='utf-8'))
fails, warns, stats = [], [], {}
fail, warn = fails.append, warns.append
def stat(k, v, f=max): stats[k] = round(f(stats.get(k, v), v), 3)

PILOT_ASSETS = ['explorer-girl', 'explorer-boy', 'professor', 'shop', 'house-red', 'plants-broadleaf-tree', 'plants-flowers-yellow', 'plants-shrub-small',
                'coastal-props-bin', 'coastal-props-bench', 'coastal-props-information-board', 'plants-boulder', 'cliff-wall-low', 'stairs-north']
PILOT_BASE = ['grass', 'tall-grass', 'dirt', 'stone', 'sand', 'water', 'water-deep', 'rock']
PILOT_AUTOTILES = ['grass-dirt', 'shore-water']

def load(rel):
    p = os.path.join(P, rel)
    if not os.path.exists(p): fail(f'없는 파일: {rel}'); return None
    return np.asarray(Image.open(p).convert('RGBA'))
def keyof(a):
    rgb = a[..., :3].astype(np.int64); k = (rgb[..., 0] << 16) | (rgb[..., 1] << 8) | rgb[..., 2]; k[a[..., 3] != 255] = -1; return k
def colors(a): k = keyof(a); return len(np.unique(k[k >= 0]))
def busy(a):
    k = keyof(a); H, W = k.shape; pad = np.pad(k, 1, mode='edge')
    st = np.sort(np.stack([pad[1 + dy:1 + dy + H, 1 + dx:1 + dx + W] for dy in (-1, 0, 1) for dx in (-1, 0, 1)], -1), -1)
    d = 1 + (np.diff(st, axis=-1) != 0).sum(-1); m = k >= 0; m[[0, -1], :] = False; m[:, [0, -1]] = False
    return float(((d >= 4) & m).sum() / max(1, m.sum()))
def top_share(a):
    k = keyof(a); v = k[k >= 0]
    return 0.0 if not v.size else float(Counter(v.tolist()).most_common(1)[0][1] / v.size)
def biggest_blob(a):  # 가장 큰 4방향 연결 단색 덩어리 / 불투명 픽셀
    k = keyof(a); H, W = k.shape; seen = np.zeros_like(k, bool); best = 0; total = int((k >= 0).sum())
    if total == 0: return 0.0
    for y in range(H):
        for x in range(W):
            if seen[y, x] or k[y, x] < 0: continue
            c, stack, n = k[y, x], [(y, x)], 0; seen[y, x] = True
            while stack:
                cy, cx = stack.pop(); n += 1
                for ny, nx in ((cy + 1, cx), (cy - 1, cx), (cy, cx + 1), (cy, cx - 1)):
                    if 0 <= ny < H and 0 <= nx < W and not seen[ny, nx] and k[ny, nx] == c: seen[ny, nx] = True; stack.append((ny, nx))
            best = max(best, n)
    return best / total
def outline_dark(a):
    op = a[..., 3] == 255; pad = np.pad(op, 1, constant_values=False)
    edge = op & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:])
    if edge.sum() < 8: return 1.0
    rgb = a[..., :3].astype(float); luma = .299 * rgb[..., 0] + .587 * rgb[..., 1] + .114 * rgb[..., 2]
    return float((luma[edge] <= 110).mean())
def frames(a, fw, fh):
    for y in range(0, a.shape[0] - fh + 1, fh):
        for x in range(0, a.shape[1] - fw + 1, fw): yield a[y:y + fh, x:x + fw]
def bbox(a):
    ys, xs = np.nonzero(a[..., 3] == 255)
    return (0, 0) if not len(xs) else (int(xs.max() - xs.min() + 1), int(ys.max() - ys.min() + 1))
def alpha_ok(a, name):
    bad = ~np.isin(a[..., 3], (0, 255))
    if bad.any(): fail(f'{name}: 반투명 픽셀 {int(bad.sum())}개')

# 실제 그림 크기(가로 최대, 세로 최소~최대, 픽셀, 타일 = 32)
SIZE = {'person': (30, 36, 46), 'plants-broadleaf-tree': (64, 56, 96), 'plants-pine': (64, 56, 96), 'plants-camellia': (64, 56, 96), 'plants-wind-tree': (64, 56, 96),
        'plants-shrub': (48, 20, 40), 'plants-grass': (32, 12, 28), 'plants-silvergrass': (32, 20, 40), 'plants-flowers': (32, 10, 24), 'plants-stone-small': (24, 8, 20),
        'plants-moss-rock': (40, 16, 32), 'plants-moss-boulder': (56, 24, 48), 'plants-boulder': (56, 24, 48), 'plants-driftwood': (56, 8, 24),
        'coastal-props-bin': (24, 24, 32), 'coastal-props-bench': (56, 20, 32), 'coastal-props-information-board': (56, 32, 52), 'coastal-props-rail': (64, 16, 28),
        'coastal-props-telescope': (28, 28, 44), 'coastal-props-lifering': (28, 20, 36), 'coastal-props-weather-mast': (32, 48, 64)}
def size_rule(aid, cat, fw):
    if cat == 'character': return SIZE['person']
    for k in sorted(SIZE, key=len, reverse=True):
        if aid.startswith(k): return SIZE[k]
    if aid.startswith('interior-props-') and aid not in ('interior-props-window', 'interior-props-doormat'): return (32, 16, 60) if fw <= 32 else (64, 20, 60)
    return None

# 1. 규격
if man.get('tile_size') != 32: fail(f'tile_size {man.get("tile_size")} (32여야 해요 — 지금 게임과 같은 크기)')
names = man['base_tiles']['names']
if args.pilot:
    want_assets, want_auto = PILOT_ASSETS, PILOT_AUTOTILES
    for n in PILOT_BASE:
        if n not in names and not any(v.startswith(n + '-') for v in names): fail(f'시범 바닥 타일 없음: {n}')
else:
    want_assets, want_auto = list(ref['assets']), list(ref['autotiles'])
    if names != ref['base_tiles']['names']: (warn if args.partial else fail)('base_tiles.names가 v2.1과 달라요(같은 이름·같은 순서)')
miss = warn if args.partial else fail
for fam in want_auto:
    if fam not in man['autotiles']: miss(f'자동 연결 계열 없음: {fam}')
for aid in want_assets:
    a, ra = man['assets'].get(aid), ref['assets'][aid]
    if not a: miss(f'에셋 없음: {aid}'); continue
    for k in ('frame_size', 'pivot', 'layout', 'animations'):
        if a.get(k) != ra.get(k): fail(f'{aid}: {k} {a.get(k)} (v2.1과 같아야 해요: {ra.get(k)})')

# 2~7. 인물·소품·건물
for aid in [x for x in want_assets if x in man['assets']]:
    a = man['assets'][aid]; cat, (fw, fh) = a['category'], a['frame_size']
    files = dict(a.get('season_files', {})); files.update({s + '-closed': f for s, f in (a.get('closed_files') or {}).items()})
    for s, rel in files.items():
        im = load(rel)
        if im is None: continue
        alpha_ok(im, f'{aid}/{s}')
        if im.shape[1] % fw or im.shape[0] % fh: fail(f'{aid}/{s}: {im.shape[1]}×{im.shape[0]}가 프레임 {fw}×{fh}의 배수가 아니에요')
        if cat == 'character':
            c = colors(im); stat('max_colors_character', c); stat('min_colors_character', c, min)
            if c > 20: fail(f'{aid}/{s}: 인물 시트 색 {c}개(최대 20)')
            if c < 10: fail(f'{aid}/{s}: 인물 시트 색 {c}개 — 너무 밋밋해요(최소 10)')
        lim = 48 if cat == 'building' else 64 if cat == 'portrait' else 96 if cat == 'backdrop' else 32 if fw * fh > 64 * 64 else 24
        low = 14 if cat == 'building' else 6
        rule = size_rule(aid, cat, fw)
        for i, f in enumerate(frames(im, fw, fh)):
            n_op = int((f[..., 3] == 255).sum())
            if n_op == 0: continue
            if cat != 'character':
                c = colors(f); stat(f'max_colors_{cat}', c)
                if c > lim: fail(f'{aid}/{s}#{i}: 색 {c}개(최대 {lim})')
                if n_op >= 120 and c < low: fail(f'{aid}/{s}#{i}: 색 {c}개 — 너무 밋밋해요(최소 {low})')
            if s == 'summer' and cat in ('character', 'prop', 'building', 'plant', 'decor') or (s == 'summer' and aid.startswith(('plants-', 'coastal-props-'))):
                if i < 12 and n_op >= 120:
                    bb = biggest_blob(f); stat('max_flat_blob', bb)
                    if bb > .45: fail(f'{aid}#{i}: 한 색 덩어리가 그림의 {bb:.0%} — 납작한 도형 같아요(최대 45%)')
                    od = outline_dark(f); stat('min_outline_dark', od, min)
                    if od < .7: (fail if cat == 'character' else warn)(f'{aid}#{i}: 가장자리 어두운 외곽선 {od:.0%}(70% 이상)')
                if rule:
                    w, h = bbox(f); mw, hmin, hmax = rule
                    if w > mw or not (hmin <= h <= hmax): fail(f'{aid}#{i}: 그림 크기 {w}×{h} (가로 ≤{mw}, 세로 {hmin}–{hmax})')

# 바닥·자동 연결 타일
def tiles_of(im): return [im[y:y + 32, x:x + 32] for y in range(0, im.shape[0] - 31, 32) for x in range(0, im.shape[1] - 31, 32)]
WATERISH = ('water', 'seabed', 'floor-', 'wall-')
for s, rel in man['base_tiles']['season_files'].items():
    im = load(rel)
    if im is None: continue
    if im.shape[0] != 32 or im.shape[1] != 32 * len(names): fail(f'base/{s}: {im.shape[1]}×{im.shape[0]} (32 × {len(names)}칸)')
    for i, t in enumerate(tiles_of(im)):
        nm = names[i] if i < len(names) else str(i)
        if args.pilot and not any(nm == p or nm.startswith(p + '-') for p in PILOT_BASE): continue
        alpha_ok(t, f'base/{s}#{nm}')
        if (t[..., 3] != 255).any(): fail(f'base/{s}#{nm}: 바닥 타일에 투명 픽셀')
        c, b, sh = colors(t), busy(t), top_share(t); stat('max_colors_tile', c); stat('max_busy_tile', b); stat('max_top_share_tile', sh)
        if c > 24: fail(f'base/{s}#{nm}: 색 {c}개(최대 24)')
        if b > .18: fail(f'base/{s}#{nm}: 번짐(3×3 안 4색 이상) {b:.0%}(최대 18%)')
        if c < 4: fail(f'base/{s}#{nm}: 색 {c}개 — 무늬 없는 단색에 가까워요(최소 4)')
        if sh > .72: fail(f'base/{s}#{nm}: 한 색이 {sh:.0%} — 밋밋해요(최대 72%)')
for fam in [f for f in want_auto if f in man['autotiles']]:
    f = man['autotiles'][fam]
    for kind in ('season_files', 'season_overlay_files'):
        for s, rel in f.get(kind, {}).items():
            im = load(rel)
            if im is None: continue
            if im.shape[:2] != (192, 256): fail(f'{fam}/{s}: {im.shape[1]}×{im.shape[0]} (256×192 = 8열×6줄, 32px 47칸)')
            for i, t in enumerate(tiles_of(im)[:47]):
                alpha_ok(t, f'{fam}/{s}#{i}')
                if colors(t) > 24: fail(f'{fam}/{s}#{i}: 색 {colors(t)}개(최대 24)')
                if kind == 'season_files' and busy(t) > .18: fail(f'{fam}/{s}#{i}: 번짐 {busy(t):.0%}(최대 18%)')

# 8. 이음매
base = load(man['base_tiles']['season_files']['summer'])
if base is not None:
    groups = man['base_tiles'].get('variant_groups', {})
    for g, vs in groups.items():
        if g.startswith('wall-') or (args.pilot and g not in PILOT_BASE): continue
        T = lambda n: base[:, names.index(n) * 32:names.index(n) * 32 + 32, :3].astype(int)
        e = np.mean([np.abs(T(a)[:, -1] - T(b)[:, 0]).mean() for a in vs for b in vs] + [np.abs(T(a)[-1] - T(b)[0]).mean() for a in vs for b in vs])
        n = np.mean([np.abs(T(a)[:, 15] - T(a)[:, 16]).mean() for a in vs] + [np.abs(T(a)[15] - T(a)[16]).mean() for a in vs])
        stats['seam_' + g] = round(float(e / n), 2) if n else 0
        if n and e > n * 1.5: fail(f'이음매 {g}: 경계 {e:.1f} > 안쪽 {n:.1f} × 1.5')

ok = not fails
print(('PASS' if ok else 'FAIL') + f': 실패 {len(fails)}개, 주의 {len(warns)}개')
for m in fails[:60]: print('  ✗', m)
if len(fails) > 60: print(f'  … 그 밖에 {len(fails) - 60}개')
for m in warns[:15]: print('  !', m)
print('  수치:', json.dumps(stats, ensure_ascii=False))
if args.json: json.dump({'pass': ok, 'fails': fails, 'warns': warns, 'stats': stats}, open(args.json, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
sys.exit(0 if ok else 1)
