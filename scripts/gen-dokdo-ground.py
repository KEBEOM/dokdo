# 사용: python3 scripts/gen-dokdo-ground.py dist   (땅 재질 그림 5장의 11·12번 칸을 다시 그려요)
# 독도 땅 재질 두 장(128×128, 이어 붙여도 이음매 없음): 11 = 응회암 바위 바닥, 12 = 바위 사이 풀
import sys, math, random
import numpy as np
from PIL import Image
N = 128
def periodic_noise(period, seed, octaves=3):
    rng = np.random.default_rng(seed); out = np.zeros((N, N)); amp = 1; tot = 0
    for o in range(octaves):
        p = period * 2 ** o; g = rng.random((p, p))
        ys, xs = np.mgrid[0:N, 0:N] / N * p
        x0 = np.floor(xs).astype(int); y0 = np.floor(ys).astype(int); fx = xs - x0; fy = ys - y0
        fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy)
        a = g[y0 % p, x0 % p]; b = g[y0 % p, (x0 + 1) % p]; c = g[(y0 + 1) % p, x0 % p]; d = g[(y0 + 1) % p, (x0 + 1) % p]
        out += amp * ((a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy); tot += amp; amp *= .5
    return out / tot
def voronoi(cells, seed):
    rng = random.Random(seed); pts = []
    for j in range(cells):
        for i in range(cells):
            pts.append(((i + .15 + .7 * rng.random()) * N / cells, (j + .15 + .7 * rng.random()) * N / cells))
    P = np.array(pts); ys, xs = np.mgrid[0:N, 0:N] + .5
    best = np.full((N, N), 1e9); second = np.full((N, N), 1e9); idx = np.zeros((N, N), int)
    for k, (px, py) in enumerate(P):
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                d = np.hypot(xs - px - ox, ys - py - oy)
                m = d < best; second = np.where(m, best, np.minimum(second, d)); idx = np.where(m, k, idx); best = np.where(m, d, best)
    return idx, second - best
# 독도 응회암: 회갈색 바탕에 붉은 기, 잿빛 판 · 틈은 짙게 · 이끼(황록)·지의류(주황) 조금
PAL = np.array([[112, 98, 86], [126, 110, 95], [140, 122, 104], [151, 133, 113], [104, 92, 84], [133, 112, 98], [118, 104, 96], [146, 128, 116]], float)
def tuff(seed):
    # 높이 무늬(울퉁불퉁) → 빛(왼쪽 위에서) · 큰 덩어리 몇 개의 틈만 끊어지게
    idx, edge = voronoi(5, seed)
    rng = np.random.default_rng(seed)
    h = periodic_noise(4, seed + 1, 4) * 1.0 + periodic_noise(16, seed + 2, 2) * .35
    h = h + rng.random(idx.max() + 1)[idx] * .35 - np.clip(1.6 - edge, 0, 1.6) * .25   # 덩어리마다 높이 조금 다르게, 틈은 낮게
    gx = np.roll(h, -1, 1) - np.roll(h, 1, 1); gy = np.roll(h, -1, 0) - np.roll(h, 1, 0)
    light = np.clip(.5 - (gx * 3.2 + gy * 3.2), 0, 1)                                  # 왼쪽 위에서 비치는 빛
    tone = periodic_noise(4, seed + 5, 2)
    warm = np.array([148, 124, 104.]); cool = np.array([118, 112, 108.]); dark = np.array([78, 66, 60.]); hi = np.array([182, 162, 138.])
    base = warm * tone[..., None] + cool * (1 - tone[..., None])
    img = np.where(light[..., None] < .5, dark + (base - dark) * (light[..., None] / .5), base + (hi - base) * ((light[..., None] - .5) / .5) * .8)
    crack = (edge < 1.1) & (periodic_noise(8, seed + 6, 2) > .56)
    img = np.where(crack[..., None], np.array([60, 50, 46.]), img)
    moss = (periodic_noise(8, seed + 3, 3) > .64) & (light < .55)
    img = np.where(moss[..., None], img * .5 + np.array([96, 110, 54.]) * .5, img)
    lich = (periodic_noise(16, seed + 4, 1) > .82) & (light > .5)
    img = np.where(lich[..., None], img * .55 + np.array([200, 150, 80.]) * .45, img)
    q = np.floor(img / 8) * 8 + 4
    return np.clip(q, 0, 255).astype(np.uint8)
def rock_grass(seed, grass):
    r = tuff(seed + 10).astype(float)
    m = periodic_noise(4, seed + 20, 3) + (periodic_noise(32, seed + 21, 1) - .5) * .25
    mask = m > .52
    edge = mask & ~(np.roll(mask, 1, 0) & np.roll(mask, -1, 0) & np.roll(mask, 1, 1) & np.roll(mask, -1, 1))
    g = grass[..., :3].astype(float)
    out = np.where(mask[..., None], g, r)
    below = np.roll(mask, -2, 0) & ~mask                                              # 풀 아래 그늘
    out = np.where(below[..., None], out * .72, out)
    out = np.where(edge[..., None], g * .7, out)
    return np.clip(out, 0, 255).astype(np.uint8)
dist = sys.argv[1]
for name in ['hd2d-ground', 'hd2d-ground-spring', 'hd2d-ground-summer', 'hd2d-ground-autumn', 'hd2d-ground-winter']:
    path = f'{dist}/assets/scenery/{name}.png'; im = Image.open(path).convert('RGBA'); a = np.array(im)
    grass = a[0:128, 128:256] if False else a[0:128, 0:128]
    t = tuff(7); rg = rock_grass(7, grass)
    if 'winter' in name:  # 겨울: 바위 위에 눈이 조금
        sn = periodic_noise(8, 99) > .6; t = np.where(sn[..., None], np.array([226, 230, 236], np.uint8), t); rg = np.where(sn[..., None], np.array([226, 230, 236], np.uint8), rg)
    for slot, tex in [(11, t), (12, rg)]:
        i = slot - 1; x, y = (i % 4) * 128, (i // 4) * 128
        a[y:y + 128, x:x + 128, :3] = tex; a[y:y + 128, x:x + 128, 3] = 255
    Image.fromarray(a).save(path, optimize=True)
    print('wrote', name)
