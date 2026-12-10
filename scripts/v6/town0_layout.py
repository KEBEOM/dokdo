#!/usr/bin/env python3
"""도동항(town0) 지도를 손으로 짠 배치로 다시 그려요 — 사용자가 승인한 마을 시안의 느낌:
흙길(가장자리는 풀), 숲은 가장자리에 겹쳐서 빽빽하게(마을 안에는 몇 그루만), 집 문 양옆 덤불, 북쪽 언덕 한 줄 + 길이 지나는 곳 돌계단,
바위·풀 무더기 조금, 아래쪽 항구(부두·난간). 인물·표지판·명소·출구·시작 자리·전설 자리는 예전 좌표 그대로 지켜요.

    python3 -I scripts/v6/town0_layout.py   → dist/maps.js 의 town0 art·levels 를 바꿔요
"""
import re, sys, os
W, H = 72, 58
g = [['.'] * W for _ in range(H)]
def put(x, y, c):
    if 0 <= x < W and 0 <= y < H: g[y][x] = c
def rect(x0, y0, x1, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1): put(x, y, c)
def forest(x0, y0, x1, y1): rect(x0, y0, x1, y1, 'T')
def path(x0, y0, x1, y1): rect(x0, y0, x1, y1, '=')
def building(ch, x0, y0, w, h):
    rect(x0, y0, x0 + w - 1, y0 + h - 1, ch)
def bushes(x0, w, y_front):  # 문 양옆 덤불(건물 앞 줄, 양쪽 모서리)
    put(x0, y_front, 'p'); put(x0 + w - 1, y_front, 'p')

# ── 숲: 북쪽 띠, 왼쪽·오른쪽 가장자리(겹쳐 빽빽하게), 아래 양 구석 ──
forest(0, 0, W - 1, 1)
forest(0, 2, 15, 9); forest(58, 2, W - 1, 9)          # 언덕 위 양옆 숲
forest(0, 11, 3, 42); forest(W - 6, 11, W - 1, 42)     # 마을 양옆 숲
forest(4, 11, 8, 13); forest(4, 31, 6, 42); forest(4, 29, 7, 30)
forest(60, 11, 65, 13); forest(62, 14, 65, 19); forest(62, 22, 65, 41); forest(58, 35, 61, 38)
forest(0, 43, 21, H - 1)                              # 왼쪽 아래 숲(항구 왼쪽)
rect(60, 42, 62, 49, '.'); forest(63, 42, W - 1, 49)   # 오른쪽 아래 곶: 풀밭 물가 + 숲(행남 등대 쪽)
# 나무 무더기(마을 빈터마다 몇 그루씩 모아서)
clumps = [(16, 2, 19, 3), (52, 2, 57, 3), (55, 4, 57, 5),                       # 언덕 위
          (30, 11, 34, 13), (40, 11, 43, 13), (55, 11, 59, 13),                # 언덕 아래
          (14, 24, 18, 26), (29, 24, 33, 26), (50, 23, 53, 24), (58, 22, 61, 25),
          (28, 33, 33, 35), (39, 32, 42, 35), (49, 33, 53, 35), (16, 31, 19, 33)]
for c in clumps: forest(*c)
for (x, y) in [(20, 4), (51, 5), (12, 23), (34, 27), (47, 25), (57, 33), (26, 35)]: put(x, y, 'T')  # 외딴 나무

# ── 북쪽 언덕(층 1): 0~9줄, 절벽 면 = 10줄 ──
for (x, y) in [(18, 5), (25, 3), (31, 3), (46, 3), (54, 7)]: put(x, y, 'r')

# ── 길(흙길) ──
path(36, 4, 37, 43)          # 남북 큰길: 언덕 위 ~ 항구(언덕 면을 지나는 칸은 오르막)
path(8, 20, 61, 21)          # 동서 길
path(22, 39, 60, 42)         # 항구 앞 마당
path(10, 39, 21, 41)         # 가게 쪽 마당
path(49, 43, 50, 51); path(49, 51, 69, 51)

# ── 건물: 문 양옆 덤불·문에서 길까지 흙길은 v2-layout 이 실제 문 자리에 맞춰 놓아요 ──
building('h', 14, 13, 5, 4)       # 집
building('L', 46, 12, 5, 4)       # 연구소
building('O', 8, 32, 5, 4)        # 쉼터·상점
building('d', 24, 14, 3, 3)       # 마을 집
building('d', 44, 27, 3, 3)
building('d', 22, 29, 3, 3)
building('D', 54, 27, 5, 4)
building('Y', 44, 3, 7, 5)   # 수호관 자리(지도 자료에만 — v6 원화에 그림이 없어 v2-layout 이 빈 풀밭으로 비워요)       # 상가

for (x, y) in [(20, 25), (43, 23), (27, 29), (59, 31), (13, 29), (33, 37)]: put(x, y, 'r')   # 바위 몇 개
# ── 왼쪽 빈터: 몽땅랜드 공사 가림막·키 큰 풀 ──
rect(5, 25, 10, 28, '"'); rect(5, 17, 11, 17, 'n')

# ── 항구: 물·난간·부두 ──
rect(22, 44, 59, H - 1, '~'); rect(60, 50, W - 1, H - 1, '~'); rect(51, 43, 59, 43, '~')
rect(22, 43, 48, 43, 'k')                     # 물가 난간
rect(51, 42, 59, 42, 'k')
rect(49, 43, 50, 50, '#'); rect(49, 51, 69, 51, '#')
rect(51, 50, 59, 50, '#')                     # 부두 끝(행남 등대 안내판)

# ── 인물·표지판·명소(예전 자리) ──
for ch, (x, y) in {'9': (20, 7), 'J': (40, 7), 'P': (51, 17), '7': (5, 18), 'E': (7, 18), '3': (28, 21), '5': (24, 22), 'V': (6, 27), '4': (41, 28),
                   'S': (13, 37), '6': (42, 39), 'G': (32, 41), 'B': (34, 41), 'H': (36, 41), '1': (38, 41), '2': (42, 41), 'a': (53, 41), 'W': (60, 41),
                   '8': (28, 42), '0': (58, 50), 'z': (70, 51), '>': (71, 51), 'F': (40, 47), 'b': (30, 53)}.items():
    put(x, y, ch)
# 전설 자리(소쩍새 28,6)는 풀밭으로 비워 둬요
assert g[6][28] == '.', '소쩍새 자리'
art = [''.join(r) for r in g]
levels = [('1' * W) if y <= 9 else ('.' * W) for y in range(H)]
for r in art: assert len(r) == W

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
p = os.path.join(root, 'dist', 'maps.js'); s = open(p, encoding='utf-8').read()
i = s.index("id: 'town0'"); j = s.index("objects:", i)
block = s[i:j]
fmt = lambda rows: '[\n' + ',\n'.join(f"   '{r}'" for r in rows) + '\n  ],\n    '
nb = re.sub(r"levels: \[.*?\],\s*art: \[.*?\],\s*", lambda m: 'levels: ' + fmt(levels) + 'art: ' + fmt(art), block, flags=re.S)
s = s[:i] + nb + s[j:]
open(p, 'w', encoding='utf-8').write(s)
print('\n'.join(art))
