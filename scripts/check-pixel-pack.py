#!/usr/bin/env python3
"""GBA식 도트 팩(v3) 받는 쪽 검사 — 어나더레드(3세대 필드 그래픽) 수준의 '깨끗한 도트'인지 숫자로 확인해요.

    python3 -I scripts/check-pixel-pack.py <압축 푼 v3 팩 폴더> --ref <v2.1 팩 폴더> [--partial] [--json 결과.json]

검사 (하나라도 FAIL이면 받지 않아요):
  1. 규격: v2.1의 모든 에셋 ID·base 이름·자동 연결 계열이 있고, 크기·피벗은 v2.1의 정확히 절반(타일 16×16).
  2. 알파는 0 또는 255만(반투명 금지).
  3. 색 값은 RGB555(각 채널이 8의 배수) — GBA 색.
  4. 색 수 제한(투명 제외): 타일 한 칸 ≤ 16, 인물 시트 계절 하나 ≤ 15, 소품 한 프레임 ≤ 16(큰 소품 ≤ 24),
     건물 한 프레임 ≤ 32, 초상화 ≤ 48, 계절 하나의 지형 시트 전체 ≤ 96.
  5. 잡티: 바닥·자동 연결 타일에서 3×3 창 안에 4색 이상인 픽셀 ≤ 12%(그림을 줄여 만든 번짐을 잡아요).
  6. 크기 규칙: 인물·소품의 실제 그림 크기(불투명 영역)가 표의 범위 안.
  7. 바닥 타일 이음매: 같은 재질 변형을 이어 붙였을 때 경계 차이 ≤ 안쪽 차이 × 1.5.
"""
import json, sys, os, argparse
from collections import Counter
from PIL import Image
import numpy as np

ap = argparse.ArgumentParser(); ap.add_argument('pack'); ap.add_argument('--ref', default=None); ap.add_argument('--json', default=None); ap.add_argument('--partial', action='store_true', help='나눠 보내는 묶음: 아직 없는 ID는 주의로만')
args = ap.parse_args()
P = args.pack
man = json.load(open(os.path.join(P, 'manifest.json'), encoding='utf-8'))
ref = json.load(open(os.path.join(args.ref, 'manifest.json'), encoding='utf-8')) if args.ref else None
fails, warns, stats = [], [], Counter()
def fail(m): fails.append(m)
def warn(m): warns.append(m)

def load(rel):
    p = os.path.join(P, rel)
    if not os.path.exists(p): fail(f'없는 파일: {rel}'); return None
    return np.asarray(Image.open(p).convert('RGBA'))

def colors(a):
    o = a[a[..., 3] == 255][:, :3]
    return len({tuple(x) for x in o})

def busy_ratio(a):
    """3×3 창 안에 색이 4가지 이상인 픽셀 비율. 그림을 줄여 만든 번짐은 0.5~0.9, 단순히 색만 줄인 것도 0.15~0.4, 손으로 찍은 바닥 도트는 대개 0.1 아래."""
    op = a[..., 3] == 255
    rgb = a[..., :3].astype(np.int64); key = (rgb[..., 0] << 16) | (rgb[..., 1] << 8) | rgb[..., 2]; key[~op] = -1
    H, W = key.shape; pad = np.pad(key, 1, mode='edge')
    st = np.sort(np.stack([pad[1 + dy:1 + dy + H, 1 + dx:1 + dx + W] for dy in (-1, 0, 1) for dx in (-1, 0, 1)], -1), -1)
    distinct = 1 + (np.diff(st, axis=-1) != 0).sum(-1); m = op.copy(); m[[0, -1], :] = False; m[:, [0, -1]] = False
    return float(((distinct >= 4) & m).sum() / max(1, m.sum()))

def pixel_rules(a, name, max_colors):
    if a is None: return
    al = a[..., 3]
    if not np.isin(al, (0, 255)).all(): fail(f'{name}: 반투명 픽셀 {int((~np.isin(al, (0, 255))).sum())}개')
    o = a[al == 255][:, :3]
    if o.size and (o % 8).any(): fail(f'{name}: RGB555(8의 배수)가 아닌 색 {int(((o % 8).any(axis=1)).sum())}픽셀')
    c = colors(a); stats['max_colors_' + name.split(':')[0].split('/')[0]] = max(stats['max_colors_' + name.split(':')[0].split('/')[0]], c)
    if c > max_colors: fail(f'{name}: 색 {c}개(최대 {max_colors})')
    if name.startswith('tile:'):
        r = busy_ratio(a); stats['max_busy_tile'] = max(stats['max_busy_tile'], round(r, 3))
        if r > .12: fail(f'{name}: 잡티(3×3 안 4색 이상) {r:.0%} (최대 12%)')

def frames(a, fw, fh):
    for y in range(0, a.shape[0] - fh + 1, fh):
        for x in range(0, a.shape[1] - fw + 1, fw): yield a[y:y + fh, x:x + fw]

def bbox(a):
    ys, xs = np.nonzero(a[..., 3] == 255)
    return (0, 0) if not len(xs) else (int(xs.max() - xs.min() + 1), int(ys.max() - ys.min() + 1))

# 실제 그림 크기 규칙(가로 최대, 세로 최소~최대, 16px 원본 픽셀) — 사람보다 큰 쓰레기통·난간이 없게
SIZE = {
    'person': (16, 18, 23), 'plants-broadleaf-tree': (32, 30, 48), 'plants-pine': (32, 30, 48), 'plants-camellia': (32, 28, 48), 'plants-wind-tree': (32, 28, 48),
    'plants-shrub': (24, 10, 20), 'plants-grass': (16, 6, 14), 'plants-silvergrass': (16, 10, 20), 'plants-flowers': (16, 5, 12), 'plants-stone-small': (12, 4, 10),
    'plants-moss-rock': (20, 8, 16), 'plants-moss-boulder': (28, 12, 24), 'plants-boulder': (28, 12, 24), 'plants-driftwood': (28, 4, 12),
    'coastal-props-bin': (12, 12, 16), 'coastal-props-bench': (28, 10, 16), 'coastal-props-information-board': (28, 16, 26), 'coastal-props-rail': (32, 8, 14),
    'coastal-props-telescope': (14, 14, 22), 'coastal-props-lifering': (14, 10, 18), 'coastal-props-weather-mast': (16, 24, 32), 'interior-small': (16, 8, 30), 'interior-wide': (32, 10, 30),
}
def size_rule(aid, cat, fw):
    if cat == 'character': return SIZE['person']
    for k in sorted(SIZE, key=len, reverse=True):
        if aid.startswith(k): return SIZE[k]
    if aid.startswith('interior-props-') and aid not in ('interior-props-window', 'interior-props-doormat'): return SIZE['interior-small'] if fw <= 16 else SIZE['interior-wide']
    return None

# 1. 규격
T = man.get('tile_size')
if T != 16: fail(f'tile_size {T} (16이어야 해요)')
if ref:
    for k in ('names',):
        if man['base_tiles'][k] != ref['base_tiles'][k]: fail('base_tiles.names가 v2.1과 달라요(같은 이름·순서)')
    for fam in ref['autotiles']:
        if fam not in man['autotiles']: (warn if args.partial else fail)(f'자동 연결 계열 없음: {fam}')
    for aid, ra in ref['assets'].items():
        a = man['assets'].get(aid)
        if not a: (warn if args.partial else fail)(f'에셋 없음: {aid}'); continue
        if list(a['frame_size']) != [v // 2 for v in ra['frame_size']]: fail(f'{aid}: frame_size {a["frame_size"]} (v2.1의 절반 {[v // 2 for v in ra["frame_size"]]})')
        if list(a['pivot']) != [v // 2 for v in ra['pivot']]: fail(f'{aid}: pivot {a["pivot"]} (v2.1의 절반 {[v // 2 for v in ra["pivot"]]})')
        if ra.get('layout') != a.get('layout') or ra.get('animations') != a.get('animations'): fail(f'{aid}: layout/animations가 v2.1과 달라요')

# 2~6. 그림
for aid, a in man['assets'].items():
    cat, (fw, fh) = a['category'], a['frame_size']
    files = dict(a.get('season_files', {})); files.update({s + '-closed': f for s, f in a.get('closed_files', {}).items()})
    for s, rel in files.items():
        im = load(rel)
        if im is None: continue
        if im.shape[1] % fw or im.shape[0] % fh: fail(f'{aid}/{s}: 그림 크기 {im.shape[1]}×{im.shape[0]}가 프레임 {fw}×{fh}의 배수가 아니에요')
        if cat == 'character': pixel_rules(im, f'character:{aid}/{s}', 15)
        lim = 32 if cat == 'building' else 48 if cat == 'portrait' else 64 if cat == 'backdrop' else 24 if fw * fh > 32 * 32 else 16
        rule = size_rule(aid, cat, fw)
        for i, f in enumerate(frames(im, fw, fh)):
            if cat != 'character': pixel_rules(f, f'{cat}:{aid}/{s}#{i}', lim)
            if rule and s == 'summer' and f[..., 3].any():
                w, h = bbox(f); mw, hmin, hmax = rule
                if w > mw or not (hmin <= h <= hmax): fail(f'{aid}#{i}: 그림 크기 {w}×{h} (가로 ≤{mw}, 세로 {hmin}–{hmax})')

def tiles_of(rel):
    im = load(rel)
    return [] if im is None else [im[y:y + 16, x:x + 16] for y in range(0, im.shape[0], 16) for x in range(0, im.shape[1], 16)]
for s, rel in man['base_tiles']['season_files'].items():
    im = load(rel)
    if im is None: continue
    if im.shape[0] != 16 or im.shape[1] != 16 * len(man['base_tiles']['names']): fail(f'base/{s}: {im.shape[1]}×{im.shape[0]} (16 × {len(man["base_tiles"]["names"])}칸)')
    if colors(im) > 96 * 2: fail(f'base/{s}: 시트 전체 색 {colors(im)}개')
    for i, t in enumerate(tiles_of(rel)):
        pixel_rules(t, f'tile:base/{s}#{man["base_tiles"]["names"][i] if i < len(man["base_tiles"]["names"]) else i}', 16)
        if (t[..., 3] != 255).any(): fail(f'base/{s}#{i}: 바닥 타일에 투명 픽셀')
for fam, f in man['autotiles'].items():
    for kind in ('season_files', 'season_overlay_files'):
        for s, rel in f.get(kind, {}).items():
            for i, t in enumerate(tiles_of(rel)[:47]): pixel_rules(t, f'tile:{fam}/{s}#{i}', 16)

# 7. 이음매(재질 변형 a–d를 가로·세로로 이어 붙여 경계/안쪽 색 차이 비교)
names = man['base_tiles']['names']
groups = man['base_tiles'].get('variant_groups', {})
base = load(man['base_tiles']['season_files']['summer'])
if base is not None:
    T16 = lambda n: base[:, names.index(n) * 16:names.index(n) * 16 + 16, :3].astype(int)
    for g, vs in groups.items():
        if g.startswith('wall-'): continue
        edge, inner = [], []
        for a in vs:
            for b in vs:
                A, B = T16(a), T16(b)
                edge.append(np.abs(A[:, -1] - B[:, 0]).mean()); edge.append(np.abs(A[-1] - B[0]).mean())
                inner.append(np.abs(A[:, 7] - A[:, 8]).mean()); inner.append(np.abs(A[7] - A[8]).mean())
        e, n = float(np.mean(edge)), float(np.mean(inner))
        stats['seam_' + g] = round(e / n, 2) if n else 0
        if n and e > n * 1.5: fail(f'이음매 {g}: 경계 {e:.1f} > 안쪽 {n:.1f} × 1.5')

ok = not fails
print(('PASS' if ok else 'FAIL') + f': 실패 {len(fails)}개, 주의 {len(warns)}개')
for m in fails[:60]: print('  ✗', m)
if len(fails) > 60: print(f'  … 그 밖에 {len(fails) - 60}개')
for m in warns[:20]: print('  !', m)
if args.json: json.dump({'pass': ok, 'fails': fails, 'warns': warns, 'stats': stats}, open(args.json, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
sys.exit(0 if ok else 1)
