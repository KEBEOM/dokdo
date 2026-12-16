# 독도 탐험대 v3.12 · 바닥 색으로 걷는 영역 넓히기(개발용, 결과는 data/walk-grow.json으로 저장해 빌드에 쓴다)
# 지금 걷는 영역(data/fields.json)의 바닥 색을 대표 색으로 잡고, 이어진 같은 바닥 칸(8px)을 넓힌 뒤
# 가는 연결(테트라포드·물가 바위로 새는 길)은 열림 연산으로 끊고, 원래 영역과 이어진 덩어리만 남긴다.
# 사용: python3 -I tools/grow-walk.py   (Pillow, numpy, scipy 필요)
import json,sys,os,numpy as np
sys.path.insert(0,os.path.dirname(__file__));import grow_walk_lib as G
from scipy import ndimage as nd
SKIP={'craft','seodo','light','heli','guard','usan','mulgol','daehan','peninsula'}  # 새어 나가는 곳(작업대·절벽)과 손으로 맞춘 가상 탐사
F=json.load(open('data/fields.json'));out={}
for id,f in F.items():
    if f['type'] not in('land','pier','room') or id in SKIP or f.get('virtual'):continue
    s=1536/f['worldW'];base=G.poly_mask([[(x*s,y*s) for x,y in p] for p in f['paths']])
    _,grown=G.grow(id,base,11)
    op=nd.binary_opening(grown,structure=np.ones((3,3)),iterations=2)|base
    lab,_=nd.label(op);fin=(np.isin(lab,np.unique(lab[base]))&grown)&~base
    runs=[]
    for y in range(fin.shape[0]):
        row=fin[y];x=0
        while x<len(row):
            if row[x]:
                x0=x
                while x<len(row) and row[x]:x+=1
                runs.append([y,x0,x])
            else:x+=1
    # 같은 가로 구간이 아래로 이어지면 하나의 사각형으로
    rects=[];open_={}
    for y,a,b in runs:
        k=(a,b)
        if k in open_ and open_[k][1]==y:open_[k][1]=y+1
        else:
            if k in open_:rects.append([a,open_[k][0],b,open_[k][1]])
            open_[k]=[y,y+1]
    rects+=[[a,v[0],b,v[1]] for (a,b),v in open_.items()]
    out[id]=[[a*G.C,y0*G.C,b*G.C,y1*G.C] for a,y0,b,y1 in rects]
json.dump(out,open('data/walk-grow.json','w'),separators=(',',':'))
print(len(out),sum(len(v) for v in out.values()))
