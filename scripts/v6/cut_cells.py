#!/usr/bin/env python3
"""v6 확정 화풍 원화 → 칸별 물체(원본 해상도, 투명 배경, 실제 물체 영역만).

    python3 -I scripts/v6/cut_cells.py <팩 폴더> <출력 폴더>

- 분홍(#FF00FF) 배경: 분홍에 가까운 색은 배경, 배경과 닿은 분홍 기운 가장자리(번짐)도 배경.
  물체 안쪽의 보라·자홍(해국 꽃, 붉은 해조류)은 배경과 닿지 않으면 지우지 않아요.
- 02·05는 원래 알파 PNG: 알파 128 기준으로 또렷하게.
- 칸 나누기는 논리 순서일 뿐이라, 칸마다 그 안의 실제 물체 덩어리(작은 티끌 제외)를 찾아 감싸는 상자로 잘라요.
원화 폴더는 읽기만 해요.
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

pack, out = sys.argv[1], sys.argv[2]
inv = json.load(open(os.path.join(pack, 'source-inventory.json'), encoding='utf-8'))
os.makedirs(out, exist_ok=True)
meta = {}

def key_alpha(rgb):
    r, g, b = [rgb[..., i].astype(np.int32) for i in range(3)]
    bg = (r > 170) & (b > 170) & (g < 110) & (np.abs(r - b) < 70)           # 분홍 바탕
    tint = (r - g > 70) & (b - g > 70) & (np.abs(r - b) < 90)               # 분홍 기운(섞인 가장자리)
    lab, n = ndimage.label(bg | tint)
    # 바탕에 이어진 분홍 기운만 배경: 순수 분홍을 포함한 덩어리
    keep = np.zeros(n + 1, bool); keep[np.unique(lab[bg])] = True; keep[0] = False
    back = keep[lab]
    # 한 겹 더: 배경과 맞닿은 약한 분홍 기운(r,b가 g보다 40 이상 큼)
    weak = (r - g > 40) & (b - g > 40) & ndimage.binary_dilation(back, iterations=2)
    return ~(back | weak)

for sh in inv['sheets']:
    sid = sh['id']; im = Image.open(os.path.join(pack, sh['file']))
    if im.mode == 'RGBA':
        a = np.asarray(im); alpha = a[..., 3] >= 128; rgb = a[..., :3]
    else:
        rgb = np.asarray(im.convert('RGB')); alpha = key_alpha(rgb)
    H, W = alpha.shape; R, C = sh['grid_rows'], sh['grid_columns']
    os.makedirs(os.path.join(out, sid), exist_ok=True)
    # 시트 전체에서 물체 찾기: 가까운 조각(18px 안)은 한 물체로 묶고, 작은 티끌은 버려요
    merged, n = ndimage.label(ndimage.binary_dilation(alpha, iterations=9))
    sizes = ndimage.sum(alpha, merged, range(1, n + 1)); objs = []
    for i, sz in enumerate(sizes):
        if sz < max(400, sizes.max() * .01): continue
        m = (merged == i + 1) & alpha; ys, xs = np.nonzero(m)
        objs.append({'m': m, 'box': (ys.min(), ys.max() + 1, xs.min(), xs.max() + 1), 'cy': (ys.min() + ys.max()) / 2, 'cx': (xs.min() + xs.max()) / 2})
    if len(objs) != R * C:
        print(f'!! {sid}: 물체 {len(objs)}개 (기대 {R * C}) — 칸 나누기로 대신'); 
        for o in objs: o['r'], o['c'] = min(R - 1, int(o['cy'] / H * R)), min(C - 1, int(o['cx'] / W * C))
    else:
        objs.sort(key=lambda o: o['cy'])
        for r in range(R):
            row = sorted(objs[r * C:(r + 1) * C], key=lambda o: o['cx'])
            for c, o in enumerate(row): o['r'], o['c'] = r, c
    for o in objs:
        by0, by1, bx0, bx1 = o['box']; m = o['m'][by0:by1, bx0:bx1]
        crop = np.zeros((by1 - by0, bx1 - bx0, 4), np.uint8); crop[..., :3] = rgb[by0:by1, bx0:bx1]; crop[..., 3] = m * 255
        name = f"r{o['r'] + 1}c{o['c'] + 1}"
        Image.fromarray(crop).save(os.path.join(out, sid, name + '.png'))
        meta[f'{sid}/{name}'] = {'sheet_box': [int(bx0), int(by0), int(bx1 - bx0), int(by1 - by0)]}
json.dump(meta, open(os.path.join(out, 'cells.json'), 'w'), indent=1)
print(len(meta), '칸')
