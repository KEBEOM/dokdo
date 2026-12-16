import sys,json,numpy as np
from PIL import Image, ImageDraw
from collections import deque
C=8  # 셀 크기(1536 기준)
def poly_mask(paths,W=1536,H=1024):
    m=Image.new('L',(W//C,H//C),0);d=ImageDraw.Draw(m)
    for p in paths:d.polygon([(x/C,y/C) for x,y in p],fill=1)
    return np.array(m,bool)
def cells(id):
    im=Image.open(f'/home/claude/dokdo/dist/tide/media/map/{id}.webp').convert('RGB').resize((1536,1024),Image.BILINEAR)
    a=np.asarray(im,np.float32).reshape(1024//C,C,1536//C,C,3)
    mean=a.mean(axis=(1,3));std=a.std(axis=(1,3)).mean(-1)
    return im,mean,std
def lab(rgb):
    rgb=rgb/255.;rgb=np.where(rgb>0.04045,((rgb+0.055)/1.055)**2.4,rgb/12.92)
    M=np.array([[0.4124,0.3576,0.1805],[0.2126,0.7152,0.0722],[0.0193,0.1192,0.9505]])
    xyz=rgb@M.T/np.array([0.9505,1,1.089]);f=np.where(xyz>0.008856,np.cbrt(xyz),7.787*xyz+16/116)
    return np.stack([116*f[...,1]-16,500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],-1)
def grow(id,base,thr=11,k=8,maxstd=40):
    im,mean,std=cells(id);L=lab(mean)
    seed=base.copy()
    pts=L[seed]
    # k-means 바닥 색 대표
    rng=np.random.default_rng(0);cen=pts[rng.choice(len(pts),min(k,len(pts)),replace=False)]
    for _ in range(12):
        dd=((pts[:,None]-cen[None])**2).sum(-1);lab_=dd.argmin(1)
        cen=np.array([pts[lab_==j].mean(0) if (lab_==j).any() else cen[j] for j in range(len(cen))])
    D=np.sqrt(((L[...,None,:]-cen[None,None])**2).sum(-1)).min(-1)
    ok=(D<thr)&(std<maxstd)
    out=seed.copy();q=deque(zip(*np.nonzero(seed)))
    H,W=ok.shape
    while q:
        y,x=q.popleft()
        for dy,dx in((1,0),(-1,0),(0,1),(0,-1)):
            v,u=y+dy,x+dx
            if 0<=v<H and 0<=u<W and not out[v,u] and ok[v,u]:
                out[v,u]=True;q.append((v,u))
    return im,out
def show(id,base,out,path):
    im=Image.open(f'/home/claude/dokdo/dist/tide/media/map/{id}.webp').convert('RGB').resize((1536,1024))
    o=np.zeros((1024//C,1536//C,4),np.uint8)
    o[out&~base]=(0,255,255,120);o[base]=(255,0,255,90)
    ov=Image.fromarray(o,'RGBA').resize((1536,1024),Image.NEAREST)
    Image.alpha_composite(im.convert('RGBA'),ov).convert('RGB').resize((1152,768)).save(path,quality=82)
if __name__=='__main__':
    F=json.load(open('/home/claude/dokdo/dist/tide/data/fields.json'))
    id=sys.argv[1];thr=float(sys.argv[2]) if len(sys.argv)>2 else 11
    f=F[id];s=1536/f['worldW']
    base=poly_mask([[(x*s,y*s) for x,y in p] for p in f['paths']])
    im,out=grow(id,base,thr)
    show(id,base,out,f'/tmp/grow/{id}.jpg');print(id,base.sum(),out.sum())
