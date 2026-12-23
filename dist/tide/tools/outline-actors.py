# 독도 탐험대 v3.25: 인물 시트 겉선 통일과 누끼 정리
# art/actors-src/*.webp(원본) → media/actors/*.webp
# 1) 바깥 테두리에 남은 밝은 배경 찌꺼기(어두운 겉선 바깥의 흰·회색 픽셀)를 지운다 → 밤에 노이즈처럼 보이던 점
# 2) 겉선이 없는 곳(두 학생 등)에는 같은 색 겉선을 두른다 → 인물·건물·지도의 선 두께와 색을 맞춘다
# 3) 바깥 겉선 색을 하나로 맞춘다
import sys,glob,os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
OUT=np.array([38,30,46],np.uint8)
def lum(a):return a[...,0]*.299+a[...,1]*.587+a[...,2]*.114
def cell(c,ring):
    a=c.copy();m=a[...,3]>0
    L=lum(a[...,:3].astype(float));mx=a[...,:3].max(-1).astype(float);mn=a[...,:3].min(-1).astype(float)
    sat=(mx-mn)/np.maximum(mx,1)
    dark=(L<75)&m
    near_dark=nd.binary_dilation(dark,iterations=4)
    for _ in range(4):
        edge=m&~nd.binary_erosion(m,structure=np.ones((3,3)))
        fr=edge&(L>110)&(sat<.38)&near_dark
        if not fr.any():break
        m[fr]=False
    # 분홍 원화 배경에서 남은 붉은 테두리(바깥 1~2픽셀)는 겉선 색으로 바꾼다
    r,g,b=[a[...,k].astype(int) for k in range(3)]
    pink=(r-g>28)&(b-g>4)&(r>70)
    edge1=m&~nd.binary_erosion(m,structure=np.ones((3,3)))
    edge2=m&~nd.binary_erosion(m,structure=np.ones((3,3)),iterations=2)
    fix=(edge1|(edge2&pink))&pink
    a[fix,:3]=OUT
    # 외톨이 점(1~3픽셀 섬) 제거
    lab,n=nd.label(m)
    if n:
        sizes=nd.sum(m,lab,range(1,n+1))
        for k,sz in enumerate(sizes,1):
            if sz<12:m[lab==k]=False
    a[~m]=0
    edge=m&~nd.binary_erosion(m,structure=np.ones((3,3)))
    L=lum(a[...,:3].astype(float))
    soft=edge&(L>=75)
    ring_px=nd.binary_dilation(soft,iterations=ring,structure=nd.generate_binary_structure(2,1))&~m
    # 프레임 아래(발 기준 184) 밖으로는 그리지 않는다
    ring_px[186:,:]=False
    a[ring_px,:3]=OUT;a[ring_px,3]=255
    # 기존 어두운 바깥선 색 통일
    m2=a[...,3]>0;edge2=m2&~nd.binary_erosion(m2,structure=np.ones((3,3)))
    d=edge2&(lum(a[...,:3].astype(float))<75)
    a[d,:3]=OUT
    return a
def run(src,dst):
    im=np.asarray(Image.open(src).convert('RGBA')).copy();H,W=im.shape[:2]
    ring=2
    for y in range(0,H,192):
        for x in range(0,W,192):
            im[y:y+192,x:x+192]=cell(im[y:y+192,x:x+192],ring)
    Image.fromarray(im).save(dst,'WEBP',lossless=True)
if __name__=='__main__':
    for p in sorted(glob.glob('art/actors-src/*.webp')):
        run(p,'media/actors/'+os.path.basename(p))
    print('actors',len(glob.glob('art/actors-src/*.webp')))
