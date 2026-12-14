#!/usr/bin/env python3
"""v6 확정 화풍 원화(칸별로 자른 것) → 게임이 읽는 팩 폴더(manifest.json + 그림).

    python3 -I scripts/v6/cut_cells.py <원화 팩> <칸 폴더>
    python3 -I scripts/v6/build_pack.py <칸 폴더> <v2.1 팩(연결 규칙표만 씀)> <만들 폴더>
    node scripts/import-v2-assets.mjs <만들 폴더>

규칙
- 게임 좌표(월드)는 그대로: 타일 32, 인물 프레임 48(발 [24,46]). 그림은 그 2배 해상도(타일 64px, 인물 96px)로 — manifest "res": 2.
  1080p 화면(배율 2)에서 그림 한 점 = 화면 한 점.
- 원화를 32px로 줄였다가 키우지 않아요. 원화 → 목표 크기로 한 번만 줄이고(Lanczos), 투명도는 0/255로 또렷하게.
- 크기: 인물 키 약 88px(박사가 조금 큼), 문 높이 약 104px로 건물 축척을 정해 문·사람 비율을 맞춰요(건물마다 가로세로 비율 그대로).
- 원화에 없는 것은 만들지 않아요: 배, 독도 시설(등대·경비대·주민숙소), 이름 있는 바위, 남향 계단·서향 오르막(가까운 원화를 회전 없이 다시 씀).
- 원화에 없는 연결(풀-흙, 해안-물, 얕은-깊은 물, 수중 암반-모래, 방 벽 테두리·깔개)은 원화 재질을 47가지 모양으로 오려서 만들어요.
- 주민 5명(안내원·경비대원·어부·할머니·아이)은 새 그림이 올 때까지 탐험대원·박사 그림의 옷 색만 바꾼 임시본.
"""
import json, os, sys, math, colorsys, shutil
import numpy as np
from PIL import Image

CELLS, REF, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
# v2.06 Claude 작업용 보완팩(dokdo-claude.zip, 읽기 전용 원본): 인물 시트·겨울옷, 계절 땅·길 오버레이, 접합 보정 언덕·계단·오르막, 계절 소품
PATCH = sys.argv[4] if len(sys.argv) > 4 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'art', 'claude-patch-v206')
def patch(rel): return Image.open(os.path.join(PATCH, rel)).convert('RGBA')
R, T = 2, 32                      # 그림 해상도 배수, 월드 타일
TA = T * R                        # 그림 타일 64
SEASONS = ['spring', 'summer', 'autumn', 'winter']
ref = json.load(open(os.path.join(REF, 'manifest.json'), encoding='utf-8'))
os.makedirs(OUT, exist_ok=True)
manifest = {'schema': 'dokdo-assets/2.0', 'release': 'v6-approved-style', 'tile_size': T, 'res': R, 'seasons': SEASONS,
            'source': 'dokdo-approved-style-assets (원화 20장) — scripts/v6', 'assets': {}, 'autotiles': {}}
A = manifest['assets']

def cell(sheet, r, c): return Image.open(os.path.join(CELLS, sheet, f'r{r}c{c}.png')).convert('RGBA')
def save(img, rel):
    p = os.path.join(OUT, rel); os.makedirs(os.path.dirname(p), exist_ok=True); img.save(p); return rel
def harden(im):
    a = np.asarray(im).copy(); a[..., 3] = np.where(a[..., 3] >= 128, 255, 0); return Image.fromarray(a)
def scale(im, s, w=None, h=None):
    """미리 곱한 알파로 Lanczos 축소 → 알파 0/255."""
    W, H = (w, h) if w else (max(1, round(im.width * s)), max(1, round(im.height * s)))
    a = np.asarray(im).astype(np.float32); al = a[..., 3:4] / 255; pre = np.concatenate([a[..., :3] * al, a[..., 3:4]], -1)
    big = Image.fromarray(np.clip(pre, 0, 255).astype(np.uint8)).resize((W, H), Image.LANCZOS)
    b = np.asarray(big).astype(np.float32); al2 = b[..., 3:4] / 255
    rgb = np.where(al2 > 0, b[..., :3] / np.maximum(al2, 1e-3), 0)
    out = np.concatenate([np.clip(rgb, 0, 255), np.where(b[..., 3:4] >= 128, 255, 0)], -1).astype(np.uint8)
    return Image.fromarray(out)
def seasons_of(rel): return {s: rel for s in SEASONS}
def bbox(im): return Image.fromarray(np.asarray(im)).getbbox()

# ── 바닥 타일 ────────────────────────────────────────────────────────────────
def tile(im, inset=0.0):
    w, h = im.size; x0, y0 = round(w * inset), round(h * inset)
    t = im.crop((x0, y0, w - x0, h - y0)).resize((TA, TA), Image.LANCZOS)
    a = np.asarray(t).copy(); a[..., 3] = 255; return Image.fromarray(a)
def seamless(t, band=6):
    """가장자리 band 픽셀을 반대쪽과 섞어 이어 붙임 자국을 줄여요."""
    a = np.asarray(t).astype(np.float32); out = a.copy(); n = a.shape[0]
    for i in range(band):
        w = .5 * (1 - i / band)
        out[:, i] = a[:, i] * (1 - w) + a[:, n - 1 - i] * w; out[:, n - 1 - i] = a[:, n - 1 - i] * (1 - w) + a[:, i] * w
    a = out.copy()
    for i in range(band):
        w = .5 * (1 - i / band)
        out[i] = a[i] * (1 - w) + a[n - 1 - i] * w; out[n - 1 - i] = a[n - 1 - i] * (1 - w) + a[i] * w
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))
def flip(t): return t.transpose(Image.FLIP_LEFT_RIGHT)
def tint(t, mul):
    a = np.asarray(t).astype(np.float32); a[..., :3] *= np.array(mul, np.float32); return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
def inner_square(im, frac=.62):
    """둘레가 있는 조각(몽돌·선착장 상판)에서 안쪽 정사각형만."""
    w, h = im.size; s = int(min(w, h) * frac); return im.crop(((w - s) // 2, (h - s) // 2, (w + s) // 2, (h + s) // 2))

base = {}
g = lambda r, c: cell('01-ground', r, c)
base['grass'] = seamless(tile(g(1, 1), .01)); base['grass-dark'] = flip(base['grass'])
base['tall-grass'] = seamless(tile(g(1, 2), .01)); base['dirt'] = seamless(tint(tile(g(1, 3), .01), (.93, .86, .76)))  # 원화 흙길이 모래와 같아서 조금 더 흙빛으로
base['stone'] = seamless(tile(g(1, 4), .01)); base['sand'] = seamless(tile(g(2, 1), .01))
base['water'] = seamless(tile(g(2, 2), .01)); base['water-deep'] = seamless(tile(g(2, 3), .01)); base['rock'] = seamless(tile(g(2, 4), .01))
base['gravel'] = seamless(tile(inner_square(cell('10-dokdo-rock-coast', 3, 1), .55)))   # 몽돌
base['wood'] = seamless(tile(inner_square(cell('11-dock-modules', 1, 1), .48)))          # 선착장 상판 안쪽(둘레 제외)
im18 = lambda r, c: cell('18-interior-materials', r, c)
for name, (r, c) in {'floor-wood': (1, 1), 'floor-linoleum': (1, 2), 'floor-tile': (1, 3), 'floor-entry': (1, 4),
                     'wall-home-upper': (2, 1), 'wall-home-lower': (2, 2), 'wall-office-upper': (2, 3), 'wall-office-lower': (2, 4),
                     'wall-shop-upper': (3, 1), 'wall-shop-lower': (3, 2)}.items():
    base[name] = tile(im18(r, c), .035)                                                    # 바깥 테두리 선 안쪽만
for nm in ('floor-wood', 'floor-linoleum', 'floor-tile', 'floor-entry'): base[nm] = seamless(base[nm], 4)
sb = lambda r, c: seamless(tile(cell('13-seabed', r, c), .01))
seabed = {'seabed-sand': [sb(1, 1), sb(1, 2)], 'seabed-gravel': [sb(1, 3), sb(1, 4)], 'seabed-rock': [sb(2, 1), sb(2, 2)], 'seabed-algae': [sb(2, 3), sb(2, 4)]}
names, sheet, variants = [], [], {}
def add_tile(name, t): names.append(name); sheet.append(t)
for nm in ['grass', 'grass-dark', 'tall-grass', 'dirt', 'stone', 'sand', 'gravel', 'rock', 'wood', 'water', 'water-deep']: add_tile(nm, base[nm])
for nm in ['floor-wood', 'floor-linoleum', 'floor-tile', 'floor-entry']:
    vs = [base[nm], flip(base[nm])] if nm != 'floor-tile' else [base[nm]]
    variants[nm] = []
    for i, t in enumerate(vs): add_tile(f'{nm}-{"ab"[i]}', t); variants[nm].append(f'{nm}-{"ab"[i]}')
for nm in ['wall-home-upper', 'wall-home-lower', 'wall-office-upper', 'wall-office-lower', 'wall-shop-upper', 'wall-shop-lower']: add_tile(nm, base[nm])
for nm, ts in seabed.items():
    variants[nm] = []
    for i, t in enumerate([ts[0], ts[1], flip(ts[0]), flip(ts[1])]): add_tile(f'{nm}-{"abcd"[i]}', t); variants[nm].append(f'{nm}-{"abcd"[i]}')
# v2.06 풀·짙은 풀·키 큰 풀·흙은 보완팩의 계절 타일(봄·여름·가을·겨울)로 — 나머지 칸은 네 계절 같아요
PATCH_GROUND = {'grass': 'grass-a', 'grass-dark': 'grass-b', 'tall-grass': 'tall-grass-a', 'dirt': 'dirt-a'}
season_ground = {ss: {nm: patch(f'tiles/{ss}/individual/{f}.png') for nm, f in PATCH_GROUND.items()} for ss in SEASONS}
base_files = {}
for ss in SEASONS:
    strip = Image.new('RGBA', (TA * len(sheet), TA))
    for i, t in enumerate(sheet): strip.paste(season_ground[ss].get(names[i], t), (i * TA, 0))
    base_files[ss] = save(strip, f'tiles/base-{ss}.png')
manifest['base_tiles'] = {'names': names, 'columns': len(names), 'season_files': base_files, 'variant_groups': variants, 'aliases': {}}

# ── 자동 연결 47변형(원화 재질을 모양대로 오려서) ─────────────────────────────
raw = ref['autotiles']['grass-dirt']['raw_mask_to_index']; m2i = ref['autotiles']['grass-dirt']['mask_to_index']
def reduce(m):
    o = m & 15
    for bit, a, b in ((16, 1, 2), (32, 2, 4), (64, 4, 8), (128, 8, 1)):
        if m & bit and m & a and m & b: o |= bit
    return o
canon = {}
for m in range(256):
    i = raw[str(m)] if isinstance(raw, dict) else raw[m]
    if reduce(m) == m and i not in canon: canon[i] = m
assert len(canon) == 47, len(canon)
def wob(u, seed):  # 칸마다 같은 64 주기 물결(옆 칸과 이어져요)
    return 1.6 * math.sin(2 * math.pi * (u / 64 + seed * .37)) + 1.1 * math.sin(2 * math.pi * (2 * u / 64 + seed * .71))
def shape(m, e=12, rc=11, wobble=True):
    N, E, S, W = m & 1, m & 2, m & 4, m & 8; NE, SE, SW, NW = m & 16, m & 32, m & 64, m & 128
    ss = 4; n = TA * ss; ys, xs = np.mgrid[0:n, 0:n] / ss + .5 / ss
    k = 1 if wobble else 0
    eN, eS = e + k * np.vectorize(lambda x: wob(x, 1))(xs), e + k * np.vectorize(lambda x: wob(x, 2))(xs)
    eW, eE = e + k * np.vectorize(lambda y: wob(y, 3))(ys), e + k * np.vectorize(lambda y: wob(y, 4))(ys)
    inside = np.ones_like(xs, bool)
    if not N: inside &= ys >= eN
    if not S: inside &= ys < TA - eS
    if not W: inside &= xs >= eW
    if not E: inside &= xs < TA - eE
    for c1, c2, cx, cy in ((not N, not W, e + rc, e + rc), (not N, not E, TA - e - rc, e + rc), (not S, not W, e + rc, TA - e - rc), (not S, not E, TA - e - rc, TA - e - rc)):
        if c1 and c2 and rc > 0:
            zone = (np.abs(xs - cx) <= rc + e) & (np.abs(ys - cy) <= rc + e) & (((xs < cx) if cx < TA / 2 else (xs > cx)) & ((ys < cy) if cy < TA / 2 else (ys > cy)))
            inside &= ~zone | (np.hypot(xs - cx, ys - cy) <= rc)
    for has, a, b, cx, cy in ((NW, N, W, 0, 0), (NE, N, E, TA, 0), (SW, S, W, 0, TA), (SE, S, E, TA, TA)):
        if a and b and not has and e > 0:
            dx, dy = np.abs(xs - cx), np.abs(ys - cy)
            inside &= ~((dx < e) & (dy < e) & (dx + dy < 2 * e - 3))
    return inside.reshape(TA, ss, TA, ss).mean((1, 3)) >= .5
def edge_pixels(mask, m):
    """모양 안쪽 가장자리 픽셀(같은 재질로 이어지는 타일 경계는 빼고)."""
    pad = np.pad(mask, 1, constant_values=False)
    pad[0, :] = bool(m & 1); pad[-1, :] = bool(m & 4); pad[:, 0] = bool(m & 8); pad[:, -1] = bool(m & 2)
    pad[1:-1, 1:-1] = mask
    nb = pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:]
    return mask & ~nb
def outer_ring(mask, m, d=2):
    out = np.zeros_like(mask); cur = mask.copy()
    for _ in range(d):
        p = np.pad(cur, 1, constant_values=False); grow = p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:] | cur
        out |= grow & ~cur & ~mask; cur = grow
    return out
def autotile(fam, fg, bg, style, seasonal=None):
    if seasonal:  # v2.06 계절마다 재질이 다르면 네 장
        files = {}
        for ss, im in seasonal.items(): autotile(f'{fam}-{ss}', im, bg, style); files[ss] = manifest['autotiles'].pop(f'{fam}-{ss}')['season_overlay_files'][ss]
        manifest['autotiles'][fam] = {'foreground': fam, 'background': '', 'columns': 8, 'tile_count': 47, 'season_overlay_files': files, 'mask_to_index': m2i, 'raw_mask_to_index': raw}
        return
    fga = np.asarray(fg).astype(np.float32); sheet_ = np.zeros((6 * TA, 8 * TA, 4), np.uint8)
    for i in range(47):
        m = canon[i]; mask = shape(m, style.get('e', 12), style.get('rc', 11), style.get('wobble', True)); px = np.zeros((TA, TA, 4), np.float32); px[mask, :3] = fga[mask, :3]; px[mask, 3] = 255
        ed = edge_pixels(mask, m); ed2 = edge_pixels(mask & ~ed, m) if style.get('w', 1) > 1 else np.zeros_like(mask)
        if style.get('dark'): px[ed, :3] = fga[ed, :3] * style['dark']; px[ed2, :3] = fga[ed2, :3] * (style['dark'] + 1) / 2
        if style.get('light'): px[ed, :3] = np.minimum(255, fga[ed, :3] * style['light'])
        if style.get('foam'):
            ring = outer_ring(mask, m, 2); yy, xx = np.nonzero(ring); keep = ((xx // 2 + yy // 2) % 3) != 0
            px[yy[keep], xx[keep]] = (232, 246, 252, 255)
        r, c = divmod(i, 8); sheet_[r * TA:(r + 1) * TA, c * TA:(c + 1) * TA] = np.clip(px, 0, 255).astype(np.uint8)
    rel = save(Image.fromarray(sheet_), f'tiles/{fam}.png')
    manifest['autotiles'][fam] = {'foreground': style.get('fgname', fam), 'background': style.get('bgname', ''), 'columns': 8, 'tile_count': 47,
                                  'season_overlay_files': seasons_of(rel), 'mask_to_index': m2i, 'raw_mask_to_index': raw}
def solid(color, noise=6, seed=0):
    rng = np.random.default_rng(seed); a = np.zeros((TA, TA, 4), np.float32); a[..., :3] = color; a[..., 3] = 255
    a[..., :3] += rng.integers(-noise, noise + 1, (TA, TA, 1)); return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
rug = cell('18-interior-materials', 3, 3); rug_in = tile(inner_square(rug, .55))
autotile('grass-dirt', base['grass'], base['dirt'], {'dark': .62, 'w': 2}, seasonal={ss: season_ground[ss]['grass'] for ss in SEASONS})
# v2.06 길: 보완팩의 47변형 투명 오버레이(8열, raw 256 = 우리 규칙표와 같음 — 검사함). 여름본 = v2-overlay/tiles/path-grass.png
pm = json.load(open(os.path.join(PATCH, 'manifest.json'), encoding='utf-8'))['pathOverlay']
assert [pm['raw_mask_to_index'][str(i)] for i in range(256)] == [raw[str(i)] if isinstance(raw, dict) else raw[i] for i in range(256)], '길 오버레이 규칙표가 달라요'
os.makedirs(os.path.join(OUT, 'tiles'), exist_ok=True)
def clean_path(src, dst):
    # v2.07 길 안쪽 정리: 받은 길 오버레이의 가득 찬 칸에는 양옆 가장자리에 같은 자리의 진한 자갈 점이 있어서, 두 칸 이상 넓은 길에서 점선 줄무늬로 이어져요.
    #  가장자리 테두리(투명한 곳에서 7px 안)는 그대로 두고, 그 안쪽의 진한 점만 바탕색으로 바꾼 뒤 아주 옅은 점을 드문드문 다시 찍어요.
    im = np.asarray(Image.open(src).convert('RGBA')).copy(); H_, W_ = im.shape[:2]
    for ty in range(0, H_, TA):
        for tx in range(0, W_, TA):
            t = im[ty:ty + TA, tx:tx + TA]; op = t[..., 3] > 0
            if not op.any(): continue
            far = op.copy()  # 투명한 곳에서 7px 넘게 떨어진 안쪽(칸 경계는 옆 칸으로 이어진다고 보고 가장자리를 늘려서 깎아요)
            for _ in range(7):
                q = np.pad(far, 1, mode='edge'); far = far & q[:-2, 1:-1] & q[2:, 1:-1] & q[1:-1, :-2] & q[1:-1, 2:]
            cols = t[far][:, :3].astype(int)
            if not len(cols): continue
            vals, cnt = np.unique(cols, axis=0, return_counts=True); base_c = vals[cnt.argmax()]
            dark = far & (t[..., :3].astype(int).sum(-1) < base_c.sum() - 18)
            t[dark, :3] = base_c
            for y_ in range(0, TA, 2):  # 옅은 점(2px = 월드 1px)
                for x_ in range(0, TA, 2):
                    h = ((x_ * 73856093) ^ (y_ * 19349663) ^ ((ty * 13 + tx) * 83492791)) & 1023
                    if far[y_, x_] and h < 22: t[y_:y_ + 2, x_:x_ + 2, :3] = np.clip(base_c - 16, 0, 255)
    Image.fromarray(im).save(dst)
for ss in SEASONS: clean_path(os.path.join(PATCH, 'terrain', ss, 'path.png'), os.path.join(OUT, f'tiles/path-grass-{ss}.png'))  # 받은 오버레이 + 안쪽 자갈 줄무늬 정리
manifest['autotiles']['path-grass'] = {'foreground': 'path-grass', 'background': 'grass', 'columns': 8, 'tile_count': 47, 'mask_to_index': m2i, 'raw_mask_to_index': raw,
                                       'season_overlay_files': {ss: f'tiles/path-grass-{ss}.png' for ss in SEASONS}}
autotile('rock-grass', base['rock'], base['sand'], {'dark': .6, 'w': 2, 'rc': 19})  # v2.07 모서리를 크게 둥글려 계단처럼 각진 바위 둘레를 부드럽게
autotile('shore-water', base['sand'], base['water'], {'dark': .86, 'foam': True, 'rc': 19})  # v2.07 해안선 모서리도 둥글게
autotile('deep-water', base['water-deep'], base['water'], {'light': 1.18})
autotile('seabed-rock-sand', seabed['seabed-rock'][0], seabed['seabed-sand'][0], {'dark': .62, 'w': 2})
autotile('wall-floor', solid((58, 46, 64), 3, 1), base['floor-wood'], {'light': 1.5, 'e': 0, 'rc': 0, 'wobble': False})  # 방 벽 두께: 칸에 꽉, 곧은 테두리
# v2.07 부두(콘크리트 선착장): 판 안쪽은 밋밋한 콘크리트 판(16px마다 줄눈), 물에 닿는 쪽만 밝은 턱 + 진한 테두리 — 08·11 항구 원화의 밝은 회색에 맞춰요
def quay_texture():
    rng_ = np.random.default_rng(11); t = np.zeros((TA, TA, 4), np.uint8); t[..., :3] = (196, 194, 204); t[..., 3] = 255
    for y in range(0, TA, 2):
        for x in range(0, TA, 2):
            if rng_.random() < .06: t[y:y + 2, x:x + 2, :3] = (184, 182, 194)
    t[::32, :, :3] = (170, 168, 182); t[:, ::32, :3] = (176, 174, 188); t[1::32, :, :3] = (214, 212, 222)
    return Image.fromarray(t)
autotile('dock-quay', quay_texture(), base['water'], {'dark': .55, 'w': 2, 'e': 0, 'rc': 2, 'wobble': False})
autotile('rug-floor', rug_in, base['floor-wood'], {'dark': .55, 'w': 2, 'e': 4, 'rc': 3, 'wobble': False})

# ── 인물 ────────────────────────────────────────────────────────────────────
PERSON_S = 88 / 250   # 원화 인물 키 ≈ 245~252px → 약 86~89px
def person_sheet(sheet_id, s=PERSON_S, recolor=None):
    frames = []
    for r in range(1, 5):
        for c in range(1, 4):
            im = cell(sheet_id, r, c)
            if recolor: im = recolor(im)
            frames.append(scale(im, s))
    out = Image.new('RGBA', (3 * 96, 4 * 96))
    for i, f in enumerate(frames):
        a = np.asarray(f); ys, xs = np.nonzero(a[..., 3])
        head = xs[ys < ys.min() + (ys.max() - ys.min()) * .45]                 # 머리 가운데로 좌우를 맞춰 흔들림을 줄여요
        cx = (head.min() + head.max()) / 2; bottom = ys.max()
        ox, oy = round(48 - cx), 92 - bottom
        r, c = divmod(i, 3); out.alpha_composite(f, (c * 96 + ox, r * 96 + oy))
    return out
def hue_map(rules):
    def f(im):
        a = np.asarray(im).astype(np.float32) / 255; rgb = a[..., :3]
        mx, mn = rgb.max(-1), rgb.min(-1); v = mx; sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
        r, gg, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]; d = np.maximum(mx - mn, 1e-6)
        h = np.where(mx == r, ((gg - b) / d) % 6, np.where(mx == gg, (b - r) / d + 2, (r - gg) / d + 4)) * 60
        out = rgb.copy()
        for (h0, h1, smin, vmin, nh, ns, nv) in rules:
            sel = (a[..., 3] > 0) & (sat >= smin) & (v >= vmin) & (((h >= h0) & (h <= h1)) if h0 <= h1 else ((h >= h0) | (h <= h1)))
            for y, x in zip(*np.nonzero(sel)):
                out[y, x] = colorsys.hsv_to_rgb(nh / 360, min(1, sat[y, x] * ns), min(1, v[y, x] * nv))
        a[..., :3] = out; return Image.fromarray((a * 255).astype(np.uint8))
    return f
def char_asset(aid, img):
    rel = save(img, f'characters/{aid}.png')
    A[aid] = {'category': 'character', 'frame_size': [48, 48], 'pivot': [24, 46], 'layout': {'columns': 3, 'rows': 4, 'directions': ['down', 'left', 'right', 'up']},
              'animations': {'idle': [0], 'walk': [1, 0, 2, 0], 'frame_ms': 140}, 'collider': {'type': 'rect', 'rect': [18, 36, 12, 10]}, 'layer': 'actors', 'season_files': seasons_of(rel)}
# v2.07 인물 = 도감판 32명 팩(dokdo-motion-hd, art/motion-hd-v207, 읽기 전용): sheets/ 576×768(3열 × 4행, 프레임 192 = 논리 48의 4배), 발 기준 [24,46](텍스처 [96,184]).
#  받은 파일 그대로 복사하고 res 4로 등록 → 게임이 원본 텍스처의 192×192를 최종 캔버스에 바로 그려요(중간 축소·확대 없음). loop4/는 같은 그림이라 불러오지 않아요.
#  팩에 겨울옷이 없어 네 계절 같은 시트(v2.06 겨울옷은 그림체가 달라 뺐어요). 지도에 실제로 나오는 사람만 불러와요(나머지 20명은 art/에 그대로).
HD = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'art', 'motion-hd-v207')
HD_MAN = json.load(open(os.path.join(HD, 'manifest.json'), encoding='utf-8'))
assert HD_MAN['frame_size'] == [192, 192] and HD_MAN['logical_size'] == [48, 48] and HD_MAN['logical_pivot'] == [24, 46] and HD_MAN['walk'] == [1, 0, 2, 0] and HD_MAN['frame_ms'] == 140
HD_USED = ['explorer-girl', 'explorer-boy', 'professor', 'child', 'guide', 'guard', 'fisher', 'grandma', 'researcher', 'photographer', 'tourist', 'lighthouse']
for act in HD_MAN['actors']:
    aid = act['id']
    if aid not in HD_USED: continue
    os.makedirs(os.path.join(OUT, 'characters'), exist_ok=True); shutil.copyfile(os.path.join(HD, act['file']), os.path.join(OUT, f'characters/{aid}.png'))
    A[aid] = {'category': 'character', 'res': HD_MAN['scale'], 'frame_size': [48, 48], 'pivot': [24, 46], 'layout': {'columns': 3, 'rows': 4, 'directions': HD_MAN['rows']},
              'animations': {'idle': [HD_MAN['idle']], 'walk': HD_MAN['walk'], 'frame_ms': HD_MAN['frame_ms']}, 'collider': {'type': 'rect', 'rect': [18, 36, 12, 10]}, 'layer': 'actors',
              'season_files': {ss: f'characters/{aid}.png' for ss in SEASONS}, 'label': act['label'], 'source': 'dokdo-motion-hd/' + act['file']}
assert all(a in A for a in HD_USED)

# ── 건물(문 닫힘·열림 → 4장면) ─────────────────────────────────────────────
DOOR_ART = 104
def building(aid, sheet_id):
    closed, opened = cell(sheet_id, 1, 1), cell(sheet_id, 1, 2)
    ca, oa = np.asarray(closed).astype(np.int32), np.asarray(opened).astype(np.int32)
    best = None
    for dy in range(-12, 13, 2):
        for dx in range(-12, 13, 2):
            h = min(ca.shape[0], oa.shape[0] - dy) - max(0, -dy); w = min(ca.shape[1], oa.shape[1] - dx) - max(0, -dx)
            a = ca[max(0, -dy):max(0, -dy) + h, max(0, -dx):max(0, -dx) + w]; b = oa[max(0, dy):max(0, dy) + h, max(0, dx):max(0, dx) + w]
            if h < 100 or w < 100: continue
            sc = np.abs(a[::4, ::4, :3] - b[::4, ::4, :3]).sum(-1).mean()
            if best is None or sc < best[0]: best = (sc, dx, dy)
    _, dx, dy = best
    for ddy in range(dy - 2, dy + 3):  # 1px 단위로 다듬기
        for ddx in range(dx - 2, dx + 3):
            h = min(ca.shape[0], oa.shape[0] - ddy) - max(0, -ddy); w = min(ca.shape[1], oa.shape[1] - ddx) - max(0, -ddx)
            a = ca[max(0, -ddy):max(0, -ddy) + h, max(0, -ddx):max(0, -ddx) + w]; b = oa[max(0, ddy):max(0, ddy) + h, max(0, ddx):max(0, ddx) + w]
            sc = np.abs(a[..., :3] - b[..., :3]).sum(-1).mean()
            if sc < best[0]: best = (sc, ddx, ddy)
    _, dx, dy = best
    shifted = np.zeros_like(ca); H, W = ca.shape[:2]
    ys0, ys1, xs0, xs1 = max(0, -dy), min(H, oa.shape[0] - dy), max(0, -dx), min(W, oa.shape[1] - dx)
    shifted[ys0:ys1, xs0:xs1] = oa[ys0 + dy:ys1 + dy, xs0 + dx:xs1 + dx]
    diff = (np.abs(ca[..., :3] - shifted[..., :3]).sum(-1) > 90) & (ca[..., 3] > 0)
    from scipy import ndimage
    lab, n = ndimage.label(ndimage.binary_closing(diff, iterations=3)); sizes = ndimage.sum(diff, lab, range(1, n + 1))
    door = lab == (int(np.argmax(sizes)) + 1); ys, xs = np.nonzero(door); dbox = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    s = DOOR_ART / (dbox[3] - dbox[1])
    opened_full = ca.copy(); x0, y0, x1, y1 = dbox; opened_full[y0:y1, x0:x1] = shifted[y0:y1, x0:x1]   # 본체는 닫힌 그림 하나로 고정, 문 자리만
    c_img, o_img = scale(Image.fromarray(ca.astype(np.uint8)), s), scale(Image.fromarray(opened_full.astype(np.uint8)), s)
    fw, fh = math.ceil(c_img.width / 2) + 2, math.ceil(c_img.height / 2) + 2
    out = Image.new('RGBA', (4 * fw * 2, fh * 2)); px0 = (fw * 2 - c_img.width) // 2; py0 = fh * 2 - c_img.height - 4
    for i, im in enumerate([c_img, c_img, o_img, o_img]): out.alpha_composite(im, (i * fw * 2 + px0, py0))
    rel = save(out, f'buildings/{aid}.png')
    d = [(px0 + x0 * s) / 2, (py0 + y0 * s) / 2, (x1 - x0) * s / 2, (y1 - y0) * s / 2]; d = [round(v) for v in d]
    A[aid] = {'category': 'building', 'frame_size': [fw, fh], 'pivot': [fw // 2, fh - 2], 'door_rect': d, 'layout': {'columns': 4, 'rows': 1},
              'animations': {'open': [0, 1, 2, 3], 'close': [3, 2, 1, 0], 'frame_ms': 110, 'closed_frame': 0, 'open_frame': 3},
              'entry_anchor': [d[0] + d[2] // 2, d[1] + d[3] + 6], 'portal_rect': [d[0] - 3, d[1], d[2] + 6, fh - d[1]],
              'collider': {'type': 'rect', 'rect': [6, fh - 40, fw - 12, 34]}, 'layer': 'buildings', 'season_files': seasons_of(rel), 'placement_scope': 'ulleung-village'}
    return A[aid]
building('shop', '05-shop'); building('house-red', '06-house')

# ── 한 장짜리 물건(실제 그림 높이 = 목표, 발 기준점 = 그림 아래 가운데) ─────
def prop(aid, img, art_h=None, art_w=None, collider=None, seasons=None, category='prop', layer='props', lift=2):
    ims = {s: img for s in SEASONS} if seasons is None else seasons
    first = ims['summer']; s = (art_h / first.height) if art_h else (art_w / first.width)
    sized = {k: scale(v, s, *( (round(first.width * s), round(first.height * s)) )) for k, v in ims.items()}
    w, h = sized['summer'].size; fw, fh = math.ceil(w / 2) + 1, math.ceil(h / 2) + 1
    rels = {}
    for k, im in sized.items():
        can = Image.new('RGBA', (fw * 2, fh * 2)); can.alpha_composite(im, ((fw * 2 - w) // 2, fh * 2 - h - lift)); rels[k] = can
    paths = {}
    if all(rels[k].tobytes() == rels['summer'].tobytes() for k in rels): p = save(rels['summer'], f'props/{aid}.png'); paths = seasons_of(p)
    else: paths = {k: save(im, f'props/{aid}-{k}.png') for k, im in rels.items()}
    A[aid] = {'category': category, 'frame_size': [fw, fh], 'pivot': [fw // 2, fh - 1], 'layer': layer, 'season_files': paths}
    if collider: cw = min(fw - 4, collider); A[aid]['collider'] = {'type': 'rect', 'rect': [(fw - cw) // 2, fh - 13, cw, 12]}
    return A[aid]
nat, hb = lambda r, c: cell('07-nature', r, c), lambda r, c: cell('08-harbor-props', r, c)
seas17 = lambda r: {s: cell('17-seasonal-terrain', r, i + 1) for i, s in enumerate(SEASONS)}
prop('plants-broadleaf-tree', nat(1, 1), 150, collider=32)
prop('plants-shrub-small', nat(1, 2), 34); prop('plants-flowers-yellow', nat(2, 1), 24)
prop('plants-boulder', None or nat(2, 2), 52, collider=40, seasons=seas17(3)); prop('plants-stone-small', nat(2, 2), 22)
prop('plants-crag', nat(2, 2), 84, collider=56, seasons=seas17(3))
cp = lambda r, c: cell('12-coastal-plants', r, c)
for aid, (r, c, h) in {'coast-grass-a': (1, 1, 30), 'coast-grass-b': (1, 2, 28), 'coast-shrub': (1, 3, 30), 'coast-dry-grass': (1, 4, 30),
                       'coast-haeguk-a': (2, 1, 26), 'coast-haeguk-b': (2, 2, 26), 'coast-succulent': (2, 3, 20), 'coast-sedum': (2, 4, 22),
                       'coast-mugwort': (3, 1, 30), 'coast-foxtail': (3, 2, 40), 'coast-creeper': (3, 3, 18), 'coast-crevice': (3, 4, 30)}.items():
    prop(aid, cp(r, c), h)
prop('dokdo-shrub', cp(1, 3), 34, seasons={s: im for s, im in seas17(2).items()})
for aid, (r, c, h, col) in {'coastal-props-bin': (1, 1, 50, 22), 'coastal-props-bench': (1, 2, 52, 56), 'coastal-props-information-board': (1, 3, 74, 44),
                            'coastal-props-lifering': (1, 4, 60, 18), 'coastal-props-bollard': (2, 1, 36, 24), 'coastal-props-rope': (2, 2, 28, None),
                            'coastal-props-fender': (2, 3, 56, None), 'coastal-props-rail': (2, 4, 40, None), 'coastal-props-box': (3, 1, 44, 40),
                            'coastal-props-firstaid': (3, 2, 50, 30), 'coastal-props-telescope': (3, 3, 74, 20), 'coastal-props-lifevest': (3, 4, 40, None)}.items():
    prop(aid, hb(r, c), h, collider=col)
eq = lambda r, c: cell('20-research-equipment', r, c)
prop('equip-marker', eq(2, 3), 52, collider=44); prop('equip-lamp', eq(2, 2), 96, collider=14)
# 난간 기둥(세로 난간용): 가로 난간 원화의 왼쪽 기둥
rail = hb(2, 4); ra = np.asarray(rail); cols = np.nonzero(ra[..., 3].sum(0) > ra.shape[0] * .55)[0]
post = rail.crop((max(0, cols.min() - 2), 0, min(rail.width, cols.min() + max(14, int(rail.width * .13))), rail.height)); prop('rail-post', post, 40)
# 실내
ip = lambda r, c: cell('19-interior-props', r, c)
for aid, (r, c, h, col) in {'interior-props-computer-desk': (1, 1, 74, 56), 'interior-props-chair': (1, 2, 60, 26), 'interior-props-bookshelf': (1, 3, 92, 56),
                            'interior-props-sink': (1, 4, 70, 56), 'interior-props-bed': (2, 1, 90, 40), 'interior-props-fridge': (2, 2, 96, 40),
                            'interior-props-counter': (2, 3, 58, 60), 'interior-props-plant-pot': (2, 4, 60, 24), 'interior-stairs-up': (3, 1, 120, None),
                            'interior-stairs-down': (3, 2, 60, None), 'interior-props-doormat': (3, 3, 26, None), 'interior-props-microscope': (3, 4, 66, 40)}.items():
    prop(aid, ip(r, c), h, collider=col)
prop('interior-props-window', im18(3, 4), 50)
# 바닷속
up_ = lambda r, c: cell('14-underwater-props', r, c)
for aid, (r, c, h) in {'uw-kelp-medium': (1, 1, 64), 'uw-kelp-tall': (1, 2, 96), 'uw-red-algae': (1, 3, 52), 'uw-low-algae': (1, 4, 36),
                       'uw-mussels': (2, 1, 34), 'uw-abalone': (2, 2, 30), 'uw-turban': (2, 3, 38), 'uw-sea-cucumber': (2, 4, 26),
                       'uw-urchin': (3, 1, 34), 'uw-starfish': (3, 2, 30), 'uw-algae-rock': (3, 3, 56), 'uw-shells': (3, 4, 24)}.items():
    prop(aid, up_(r, c), h)

# ── 절벽 줄(왼쪽 끝·가운데 반복·오른쪽 끝): 벽 면 높이 = 한 칸(64px) ───────────
def face_rows(im, kind):
    a = np.asarray(im).astype(np.int32); op = a[..., 3] > 0; r, g_, b = a[..., 0], a[..., 1], a[..., 2]
    top = (g_ > r + 15) & (g_ > b + 10) if kind == 'grass' else None
    if kind == 'grass':
        frac = (top & op).sum(1) / np.maximum(1, op.sum(1)); rows = np.nonzero(frac > .35)[0]; return im.height - (rows.max() + 1)
    return None
def strip(prefix, sheet_id, row, cols, face_src_h, seasons=None):
    pieces = [cell(sheet_id, row, c) for c in cols]
    s = 64 / face_src_h
    out = {}
    for name, im in zip(['left', 'mid', 'right'], pieces):
        aid = f'{prefix}-{name}'; sm = scale(im, s); rel = save(sm, f'terrain/{aid}.png')
        A[aid] = {'category': 'cliff-strip', 'frame_size': [math.ceil(sm.width / 2), math.ceil(sm.height / 2)], 'pivot': [0, math.ceil(sm.height / 2)], 'layer': 'terrain-structures', 'season_files': seasons_of(rel)}
ledge_mid = cell('09-ledges-stairs', 1, 2); strip('ledge', '09-ledges-stairs', 1, [1, 2, 3], face_rows(ledge_mid, 'grass'))
rw = cell('10-dokdo-rock-coast', 1, 2); strip('rockwall', '10-dokdo-rock-coast', 1, [1, 2, 3], rw.height * .55)

# ── 계단·오르막(높은 쪽 이름) ─────────────────────────────────────────────────
STAIR_S = 64 / face_rows(ledge_mid, 'grass')
def module(aid, img, high, p0f, p1f, world_h=96):
    s = world_h * R / img.height  # 지도 높낮이(한 층 = 계단 몸통 두 줄 + 착지)에 맞춰 세 칸 높이로
    sm = scale(img, s); fw, fh = math.ceil(sm.width / 2), math.ceil(sm.height / 2)
    can = Image.new('RGBA', (fw * 2, fh * 2)); can.alpha_composite(sm, (0, fh * 2 - sm.height)); rel = save(can, f'terrain/{aid}.png')
    p0, p1 = [round(p0f[0] * fw), round(p0f[1] * fh)], [round(p1f[0] * fw), round(p1f[1] * fh)]
    A[aid] = {'category': 'elevation-module', 'frame_size': [fw, fh], 'pivot': [fw // 2, fh - 2], 'high_edge': high, 'low_to_high_path': [p0, p1],
              'elevation_delta': 1, 'layer': 'terrain-structures', 'season_files': seasons_of(rel)}
ls = lambda r, c: cell('09-ledges-stairs', r, c); dk = lambda r, c: cell('11-dock-modules', r, c)
# 울릉도 = 흙 오르막·풀 계단, 독도 = 해안 돌계단·콘크리트 계단
module('ramps-north', ls(2, 3), 'north', (.5, .92), (.5, .1)); module('ramps-south', ls(2, 3), 'south', (.5, .1), (.5, .92))
module('ramps-east', ls(2, 4), 'east', (.1, .9), (.88, .14)); module('ramps-west', ls(2, 1), 'west', (.9, .9), (.12, .14))
module('stairs-north', cell('10-dokdo-rock-coast', 3, 4), 'north', (.5, .94), (.5, .1)); module('stairs-south', ls(1, 4), 'south', (.5, .1), (.5, .92))
module('stairs-east', ls(2, 2), 'east', (.1, .9), (.88, .14)); module('stairs-west', ls(2, 1), 'west', (.9, .9), (.12, .14))

# ── v2.06 보완팩: 울릉도 풀밭 소품(계절 4장) · 접합 보정 언덕(128 = 두 칸) · 돌계단·오르막 모듈 ─────
PM = json.load(open(os.path.join(PATCH, 'manifest.json'), encoding='utf-8'))['assets']
def patch_prop(aid, pid, src=None, category='prop'):
    p = PM[pid]; fw, fh = p['frame_size']; files = {}
    for ss in SEASONS: files[ss] = save(patch(src.format(ss=ss) if src else p['season_files'][ss]), f'props/{aid}-{ss}.png')
    A[aid] = {'category': category, 'frame_size': [fw // 2, fh // 2], 'pivot': [p['pivot'][0] // 2, p['pivot'][1] // 2], 'layer': 'props', 'season_files': files, 'source': f'dokdo-claude/{pid}'}
    if p.get('collider'): A[aid]['collider'] = {'type': 'rect', 'rect': [v // 2 for v in p['collider']['rect']]}
    return A[aid]
for aid, pid in {'ul-tree': 'tree-broadleaf', 'ul-shrub': 'shrub', 'ul-boulder': 'boulder', 'ul-flowers': 'flowers-yellow', 'ul-aster': 'coastal-aster-a',
                 'ul-grass-a': 'coastal-grass-a', 'ul-grass-b': 'coastal-grass-b', 'ul-sedum': 'coastal-sedum-a', 'ul-clover': 'coastal-shrub', 'ul-drygrass': 'coastal-drygrass'}.items():
    patch_prop(aid, pid)
# 언덕(울릉도 풀 턱): terrain/{계절}의 128×128 접합 규격(아래 기준 y=124, 양옆 8px이 서로 이어져요) — 가운데 조각을 64(월드) 간격으로 이어요
for aid, pid, src in (('ul-ledge-mid', 'grass-ledge-middle', 'terrain/{ss}/grass-ledge-middle.png'), ('ul-ledge-left', 'grass-ledge-left', None), ('ul-ledge-right', 'grass-ledge-right', None)):
    patch_prop(aid, pid, src, 'cliff-strip')
# 계단·오르막(울릉도 언덕): 같은 128 접합 규격. 낮은 착지(면 아래 칸 가운데) → 높은 착지(면 위 칸 가운데)가 프레임 안에 들어오게 아래로 16(월드) 늘려 64×80
def ledge_module(aid, src, kind):
    files = {}
    for ss in SEASONS:
        can = Image.new('RGBA', (128, 160)); can.alpha_composite(patch(src.format(ss=ss)), (0, 0)); files[ss] = save(can, f'terrain/{aid}-{ss}.png')
    A[aid] = {'category': 'elevation-module', 'kind': kind, 'frame_size': [64, 80], 'pivot': [32, 62], 'high_edge': 'north', 'low_to_high_path': [[32, 78], [32, 14]],
              'elevation_delta': 1, 'layer': 'terrain-structures', 'season_files': files, 'joins': 'ul-ledge-mid', 'source': 'dokdo-claude/' + src.split('/')[-1]}
ledge_module('ledge-stairs-north', 'terrain/{ss}/stairs-north.png', 'stairs'); ledge_module('ledge-ramp-north', 'terrain/{ss}/ramp-north.png', 'ramp')
for aid in ('ledge-left', 'ledge-mid', 'ledge-right', 'ramps-north', 'ramps-south', 'ramps-east', 'ramps-west', 'plants-broadleaf-tree', 'plants-shrub-small', 'plants-flowers-yellow'):
    A.pop(aid, None)  # 울릉도 옛 풀 턱·흙 오르막·나무·덤불·꽃은 보완팩 것으로 바꿨어요(독도 바위벽·계단은 그대로)

# 초상화(시작·고르기 화면 UI): 새 원화에 없어서 v2.1 것을 그대로 — 지도 그림이 아니라 res 1
import shutil
for aid, a in ref['assets'].items():
    if a['category'] != 'portrait': continue
    e = {k: v for k, v in a.items() if k != 'closed_files'}; e['res'] = 1; e['legacy_ui'] = True
    for sname, f in a['season_files'].items():
        os.makedirs(os.path.dirname(os.path.join(OUT, f)), exist_ok=True); shutil.copyfile(os.path.join(REF, f), os.path.join(OUT, f))
    A[aid] = e
json.dump(manifest, open(os.path.join(OUT, 'manifest.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('assets', len(A), 'base', len(names), 'autotiles', len(manifest['autotiles']))
