# GPT로 만든 DS 포켓몬풍 시트를 게임용 도트 그림으로 바꿔요.
#
#   python3 scripts/import-ds-assets.py 04-plants ~/Downloads/plants.png
#   python3 scripts/import-ds-assets.py 01-player-boy boy.png --no-palette   (색 맞추기 끄기)
#
# 하는 일
#  1) 자홍(#FF00FF) 바탕을 지우고, 떨어져 있는 그림 덩어리를 찾아요(목록 개수에 맞게 붙임 정도를 조절).
#  2) 읽는 순서(위→아래, 왼→오)로 manifest.json의 이름을 붙여요.
#  3) 흐릿하고 크기가 제각각인 'AI 도트'를 정해진 도트 크기로 줄여요(칸마다 가운데 값 → 또렷한 도트).
#  4) 그림마다 12색 이하로 줄이고, 공용 64색 팔레트의 가장 가까운 색으로 맞춰요(그림체 통일).
#  5) dist/assets/ds/<시트>/<이름>.png(1배)와 asset-prompts/previews/<시트>.png(4배 미리보기)를 써요.
# 개수가 안 맞으면 번호를 매긴 확인용 그림(previews/<시트>-debug.png)을 남기고 멈춰요.
import sys, json, os, argparse
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ap = argparse.ArgumentParser()
ap.add_argument('sheet'); ap.add_argument('image')
ap.add_argument('--no-palette', action='store_true', help='공용 팔레트에 맞추지 않기')
ap.add_argument('--colors', type=int, default=12, help='그림 하나의 최대 색 수')
ap.add_argument('--force', action='store_true', help='개수가 달라도 앞에서부터 이름 붙여 저장')
a = ap.parse_args()

man = json.load(open(f'{ROOT}/asset-prompts/manifest.json'))
sheet = next((s for s in man['sheets'] if s['id'] == a.sheet), None)
if not sheet: sys.exit(f'모르는 시트: {a.sheet} (manifest.json의 id 중 하나)')
pal = np.array([[int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in json.load(open(f'{ROOT}/asset-prompts/palette.json'))['colors']], float)
if sheet['kind'] == 'frames': items = [{'name': n, 'w': sheet['frame'][0], 'h': sheet['frame'][1]} for n in sheet['names']]
else: items = sheet['objects']
N = len(items)

img = np.array(Image.open(a.image).convert('RGBA')).astype(float)
rgb, alpha_in = img[..., :3], img[..., 3]
H, W = rgb.shape[:2]
# ── 1. 바탕 지우기: 자홍 계열 + 가장자리에서 가장 흔한 색(바탕이 살짝 다른 색으로 나와도) ──
r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
magenta = (r > 140) & (b > 140) & (g < np.minimum(r, b) * .62)
border = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
bgc = np.median(border, axis=0)
near_bg = np.linalg.norm(rgb - bgc, axis=-1) < 48
bg = magenta | near_bg | (alpha_in < 128)
fg = ndimage.binary_opening(~bg, iterations=1)
# 가장자리 번짐: 바탕 자홍과 섞인 분홍 띠는 테두리 3도트 안에서만 지워요(안쪽의 보라·분홍 꽃 색은 그대로)
pinkish = ((r - g) > 40) & ((b - g) > 40) & (np.abs(r - b) < 90)
rim = fg & ~ndimage.binary_erosion(fg, iterations=3)
fg = fg & ~(rim & pinkish); bg = bg | (rim & pinkish)

# ── 2. 덩어리 찾기: 목록 개수에 가장 가깝게 붙임 정도 고르기 ──
def comps(d):
    lab, n = ndimage.label(ndimage.binary_dilation(fg, iterations=d) if d else fg)
    objs = ndimage.find_objects(lab); sizes = ndimage.sum(fg, lab, range(1, n + 1))
    keep = [i for i in range(n) if sizes[i] > max(40, np.median(sizes) * .12)]
    return [(objs[i], i + 1, lab) for i in keep]
best = None
for d in [1, 2, 3, 4, 6, 8, 10, 13, 16, 20, 25, 30, 38]:
    c = comps(d); score = abs(len(c) - N)
    if best is None or score < best[0] or (score == best[0] and d < best[1]): best = (score, d, c)
    if len(c) < N: break
_, dil, found = best
boxes = [(sl[0].start, sl[0].stop, sl[1].start, sl[1].stop, lid, lab) for sl, lid, lab in found]

# ── 3. 읽는 순서: 줄(가로줄) 나누고 줄마다 왼→오 ──
boxes.sort(key=lambda t: (t[0] + t[1]) / 2)
rows, cur = [], []
med_h = np.median([t[1] - t[0] for t in boxes]) if boxes else 1
for t in boxes:
    cy = (t[0] + t[1]) / 2
    if cur and cy - np.mean([(u[0] + u[1]) / 2 for u in cur]) > med_h * .55: rows.append(cur); cur = []
    cur.append(t)
if cur: rows.append(cur)
ordered = [t for row in rows for t in sorted(row, key=lambda u: u[2])]

os.makedirs(f'{ROOT}/asset-prompts/previews', exist_ok=True)
def debug():
    im = Image.fromarray(img.astype(np.uint8)).convert('RGB'); d = ImageDraw.Draw(im)
    for i, t in enumerate(ordered):
        d.rectangle([t[2], t[0], t[3], t[1]], outline=(0, 255, 0), width=3); d.text((t[2] + 4, t[0] + 2), str(i + 1), fill=(0, 0, 0))
    p = f'{ROOT}/asset-prompts/previews/{a.sheet}-debug.png'; im.save(p); return p
if len(ordered) != N and not a.force:
    sys.exit(f'그림 {len(ordered)}개를 찾았는데 목록은 {N}개예요. 확인 그림: {debug()}\n'
             '그림끼리 붙어 있거나 조각이 떨어져 있으면 GPT에 "objects must not touch, more magenta space" 로 다시 만들거나 --force 로 앞에서부터 저장해요.')

# ── 4. 도트로 줄이기 ──
def to_pixels(t, tw, th, scale=None):
    y0, y1, x0, x1, lid, lab = t
    m = (lab[y0:y1, x0:x1] == lid) & fg[y0:y1, x0:x1]
    m = ndimage.binary_dilation(m, iterations=1) & ~bg[y0:y1, x0:x1]
    src = rgb[y0:y1, x0:x1]
    bh, bw = y1 - y0, x1 - x0
    s = scale or max(bw / tw, bh / th)                 # 정해진 크기 안에 들어가게(가로세로 비율 그대로)
    ow, oh = max(1, round(bw / s)), max(1, round(bh / s))
    out = np.zeros((oh, ow, 4))
    for j in range(oh):
        for i in range(ow):
            ys, ye = int(j * bh / oh), max(int(j * bh / oh) + 1, int((j + 1) * bh / oh))
            xs, xe = int(i * bw / ow), max(int(i * bw / ow) + 1, int((i + 1) * bw / ow))
            cm = m[ys:ye, xs:xe]
            if cm.mean() < .5: continue
            # 칸 가운데쪽 값(가장자리 번짐 빼고)
            cy0, cy1 = ys + (ye - ys) // 4, ye - (ye - ys) // 4; cx0, cx1 = xs + (xe - xs) // 4, xe - (xe - xs) // 4
            core = src[cy0:max(cy1, cy0 + 1), cx0:max(cx1, cx0 + 1)][m[cy0:max(cy1, cy0 + 1), cx0:max(cx1, cx0 + 1)]]
            px = core if len(core) else src[ys:ye, xs:xe][cm]
            out[j, i, :3] = np.median(px, axis=0); out[j, i, 3] = 255
    return out
def reduce_colors(o):
    op = o[..., 3] > 0; cols = o[op][:, :3]
    if not len(cols): return o
    from sklearn.cluster import KMeans
    k = min(a.colors, len(np.unique(cols.astype(int), axis=0)))
    km = KMeans(n_clusters=k, n_init=4, random_state=0).fit(cols)
    cent = km.cluster_centers_
    if not a.no_palette:   # 공용 팔레트로(사람 눈에 가까운 무게)
        w = np.array([.3, .59, .11]) * 3
        cent = np.array([pal[np.argmin((((pal - c) ** 2) * w).sum(1))] for c in cent])
    o2 = o.copy(); o2[op, :3] = cent[km.labels_]; return o2
def place(o, tw, th):
    canvas = np.zeros((th, tw, 4)); oh, ow = o.shape[:2]
    if ow > tw or oh > th: o = o[max(0, oh - th):, max(0, (ow - tw) // 2):max(0, (ow - tw) // 2) + tw]; oh, ow = o.shape[:2]
    x = (tw - ow) // 2; canvas[th - oh:th, x:x + ow] = o            # 아래 가운데에 세워요
    return canvas

frame_scale = None
if sheet['kind'] == 'frames':   # 걷기 그림은 모두 같은 배율(키 약 24도트)
    frame_scale = np.median([t[1] - t[0] for t in ordered]) / 24.0
outdir = f'{ROOT}/dist/assets/ds/{a.sheet}'; os.makedirs(outdir, exist_ok=True)
results = []
for t, it in zip(ordered, items):
    if it.get('fill'):  # 바닥 타일: 정확히 w×h로 꽉 채워요(가로세로 비율 무시)
        y0, y1, x0, x1 = t[:4]; bw, bh = x1 - x0, y1 - y0; o = to_pixels(t, it['w'], it['h'], None)
        if o.shape[:2] != (it['h'], it['w']): o = np.array(Image.fromarray(o.astype(np.uint8), 'RGBA').resize((it['w'], it['h']), Image.NEAREST)).astype(float)
        o[..., 3] = 255
    else: o = to_pixels(t, it['w'], it['h'], frame_scale)
    o = place(reduce_colors(o), it['w'], it['h'])
    Image.fromarray(o.astype(np.uint8), 'RGBA').save(f"{outdir}/{it['name']}.png"); results.append((it['name'], o))

# ── 5. 미리보기(4배, 이름표) + 목록 ──
S = 4; pad = 10; cw = max(o.shape[1] for _, o in results) * S + pad * 2; ch = max(o.shape[0] for _, o in results) * S + pad * 2 + 14
cols = 4 if sheet['kind'] == 'objects' else sheet['cols']
prev = Image.new('RGB', (cw * cols, ch * ((len(results) + cols - 1) // cols)), (236, 242, 228)); d = ImageDraw.Draw(prev)
for i, (n, o) in enumerate(results):
    im = Image.fromarray(o.astype(np.uint8), 'RGBA').resize((o.shape[1] * S, o.shape[0] * S), Image.NEAREST)
    x, y = (i % cols) * cw + pad, (i // cols) * ch + pad
    prev.paste(im, (x, y), im); d.text((x, y + o.shape[0] * S + 2), n, fill=(40, 40, 40))
prev.save(f'{ROOT}/asset-prompts/previews/{a.sheet}.png')
idx_p = f'{ROOT}/dist/assets/ds/index.json'
idx = json.load(open(idx_p)) if os.path.exists(idx_p) else {}
idx[a.sheet] = {n: [int(o.shape[1]), int(o.shape[0])] for n, o in results}
json.dump(idx, open(idx_p, 'w'), ensure_ascii=False, indent=1)
print(f'{a.sheet}: {len(results)}개 저장 → dist/assets/ds/{a.sheet}/  미리보기 → asset-prompts/previews/{a.sheet}.png  (붙임 {dil})')
