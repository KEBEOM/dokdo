// 측면 보행. 두 발은 반 주기 차이로 움직이고 지지하는 발은 바닥에 닿는다.
// v3.26 1.9.3: 주인공과 NPC 30명 모두 발밑을 기준으로 한 칸에 한 걸음씩 전신 포즈를 바꾼다.
function studentFrame(p){
 if(!p.moving)return 0
 if(p.leg===undefined)return [0,1,0,2][Math.floor(p.step||0)%4]
 if(!p.leg)return 0
 const progress=p.progress||0
 return progress>=.25&&progress<.75?1+(p.foot&1):0
}
function studentWidth(n,size){return Math.round(size*(n===1?.835:.86))}
// v3.22 1.9.2: 학생 둘은 전신 한 장(아래·왼·오른·위 × 정지·걸음 A·걸음 B). 도착 카드·첫인사처럼
// 걷는 그림을 따로 쓰는 곳에는 같은 시트의 걸음 칸을 그대로 잘라 준다(다리를 새로 그리지 않음).
const studentCells=new WeakMap()
function studentCell(sheet,d,col){
 let m=studentCells.get(sheet);if(!m)studentCells.set(sheet,m=new Map())
 const key=d*3+col;if(m.has(key))return m.get(key)
 const c=document.createElement('canvas');c.width=c.height=192
 c.getContext('2d').drawImage(sheet,col*192,d*192,192,192,0,0,192,192);m.set(key,c);return c
}
function sideFrame(sprite,i,d,phase){return studentCell(sprite,d,[1,0,2,0][((Math.floor(phase/2)%4)+4)%4])}
// 줌과 추적을 하나의 변환으로 관리한다. 좌표는 발밑 기준이다.
function depthScale(f,y){
 if(f.walk)return 1
 if(!f.depth)return .92+.12*y/f.worldH
 const [top,bottom,far,near]=f.depth
 return far+(near-far)*Math.min(1,Math.max(0,(y-top)/(bottom-top)))
}
// v3.21 1.9.1: 실내·여객선 26곳은 인물 기준 192(정면 키 145), 야외는 128(정면 키 97)
// v3.25 문이 열리는 모습: 문 그림 자리에 가운데부터 어두운 틈이 벌어지고, 밤에는 안쪽 불빛이 새어 나온다
function drawDoor(c,fx,dark){
 const [x,y,w,h]=fx.rect,o=Math.max(0,Math.min(1,fx.open))
 if(o<=0)return
 const gw=Math.round(w*.78*o),gx=Math.round(x+w/2-gw/2),gy=Math.round(y+h*.12),gh=Math.round(h*.86)
 c.save()
 const g=c.createLinearGradient(0,gy,0,gy+gh)
 g.addColorStop(0,'#140d18');g.addColorStop(.7,dark?'#5a3a22':'#2a1c26');g.addColorStop(1,dark?'#f2b55c':'#5b3d34')
 c.fillStyle=g;c.fillRect(gx,gy,gw,gh)
 c.fillStyle='#261d2e';c.fillRect(gx-3,gy,3,gh);c.fillRect(gx+gw,gy,3,gh)
 if(dark){c.globalAlpha=.35*o;c.fillStyle='#ffd98a';c.beginPath();c.ellipse(x+w/2,y+h+6,w*.6*o,10,0,0,7);c.fill()}
 c.restore()
}
// v3.25 밤 창문 불빛 정리: 색으로 고른 유리 픽셀은 점점이 흩어져 노이즈처럼 보이므로
// 틈을 메우고(닫힘 연산) 작은 점을 지워 한 덩어리 창으로 만든 뒤 한 가지 색으로 칠한다.
function tidyGlow(im,color){
 const W=im.width,H=im.height,p=im.data,N=W*H
 let m=new Uint8Array(N);for(let i=0;i<N;i++)m[i]=p[i*4+3]>0?1:0
 const pass=(src,horiz,grow,r)=>{const o=new Uint8Array(N)
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){let v=grow?0:1
   for(let k=-r;k<=r;k++){const xx=horiz?x+k:x,yy=horiz?y:y+k,q=xx<0||yy<0||xx>=W||yy>=H?0:src[yy*W+xx];if(grow?q:!q){v=grow?1:0;break}}
   o[y*W+x]=v}
  return o}
 m=pass(pass(m,1,1,2),0,1,2);m=pass(pass(m,1,0,2),0,0,2)
 const seen=new Uint8Array(N),stack=[]
 for(let i=0;i<N;i++)if(m[i]&&!seen[i]){
  const comp=[];stack.push(i);seen[i]=1
  while(stack.length){const j=stack.pop();comp.push(j);const x=j%W,y=(j-x)/W
   for(const k of [x>0?j-1:-1,x<W-1?j+1:-1,y>0?j-W:-1,y<H-1?j+W:-1])if(k>=0&&m[k]&&!seen[k]){seen[k]=1;stack.push(k)}}
  if(comp.length<14)for(const j of comp)m[j]=0
 }
 for(let i=0;i<N;i++){const k=i*4;if(m[i]){p[k]=color[0];p[k+1]=color[1];p[k+2]=color[2];p[k+3]=color[3]}else p[k+3]=0}
 return im
}
// Open only the doors linked to real interior entrances. Keep actor and hit boxes fixed.
function threshold(c,w,img,t){
 const {me,f,id}=w
 if(!['dodong','market','nari'].includes(id)||!f.hits)return
 const last=w.doorTime??t;w.doorTime=t
 const dt=Math.max(0,Math.min(.07,t-last))
 const doors=w.doors??(w.doors={})
 for(const [i,l,v,d,h]of f.hits){
  const target=f.points[i]
  if(!target||!target[4])continue
  const open=Math.abs(me.x-target[0])<43&&Math.abs(me.y-target[1])<61
  const part=doors[i]=Math.min(1,Math.max(0,(doors[i]||0)+(open?1:-1)*dt*5.5))
  if(!part)continue
  const x=l+19,y=v+25,b=d-38,a=h-38
  const slide=Math.round(b*part*.46)
  c.save();c.imageSmoothingEnabled=false
  c.fillStyle='#282138';c.fillRect(x,y,b,a)
  c.fillStyle='#4e3442';c.fillRect(x,y+a-14,b,14)
  c.fillStyle='#ba8062';c.fillRect(x,y+a-6,b,6)
  let ww=b/2-slide
  for(let [u,width] of [[x,ww],[x+b-ww,ww]])c.drawImage(img,u===x?x:x+b/2,y,b/2,a,u,y,width,a)
  c.restore()
 }
}
function nightFilter(f){return f.type==='room'?'brightness(.82) saturate(.9)':f.type==='dive'?'brightness(.7) saturate(.85)':'brightness(.6) saturate(.8)'}
function actorHeight(f,y){return f.type==='room'?192:Math.round(f.size*depthScale(f,y))}
function figureScale(f,n){return n===3?.88:n===0||n===1||n>=17&&n<=19?1:1.045}
function followCamera(w,ww,hh,scale,t){
 const {f,me}=w,r=1.5*f.height/f.width
 const fit=Math.max(ww*r/f.worldW,hh/f.worldH)
 // v3.02 독도 가상 탐사(멀리서 본 그림 위를 작은 인물이 걷는 장면)는 원경 관찰처럼 그림 축척 그대로 보여 준다(크게 확대하지 않음)
 const field=['land','pier','room'].includes(f.type)&&!f.virtual
 // v3.03 경치 보기: 지점 가까이(조금 확대)에서 장면 전체(맞춤 배율)로 천천히 물러나며 둘러본다
 if(w.pan){const e=w.pan.e,z=fit*(1.32-.32*e),Z=z/r,mx=w.pan.x+(f.worldW/2-w.pan.x)*e,my=w.pan.y+(f.worldH/2-w.pan.y)*e
  const cx=Math.min(f.worldW*Z-ww,Math.max(0,mx*Z-ww/2)),cy=Math.min(f.worldH*z-hh,Math.max(0,my*z-hh/2))
  w.camera={cx,cy,z,Z,ww,hh,t};w.snapCamera=false
  return {x:Math.round(cx),y:Math.round(cy),z,Z,r}}
 // v3.10 관찰 화면(원경·지형도·잠수)은 기본으로 그림 전체가 다 보이는 풀샷. v3.11 확대는 관찰 전용 배율(w.obsZoom: 누른 곳 확대·＋/－·전체 보기). 보행 시야값과 따로.
 if(['lens','chart','dive'].includes(f.type)){
  const full=Math.min(ww*r/f.worldW,hh/f.worldH),z=full*Math.max(1,w.obsZoom||1),Z=z/r,W=f.worldW*Z,H=f.worldH*z
  const tx=W<=ww?-(ww-W)/2:Math.min(W-ww,Math.max(0,me.x*Z-ww*.5)),ty=H<=hh?-(hh-H)/2:Math.min(H-hh,Math.max(0,me.y*z-hh*.5))
  const prev=w.camera;let cx=tx,cy=ty
  if(prev&&prev.z===z&&prev.ww===ww&&prev.hh===hh&&!w.snapCamera){const ease=1-Math.exp(-Math.max(0,t-prev.t)*12);cx=prev.cx+(tx-prev.cx)*ease;cy=prev.cy+(ty-prev.cy)*ease}
  w.camera={cx,cy,z,Z,ww,hh,t};w.snapCamera=false
  const fx=W<=ww?Math.round(cx):Math.min(W-ww,Math.max(0,Math.round(cx))),fy=H<=hh?Math.round(cy):Math.min(H-hh,Math.max(0,Math.round(cy)))
  return {x:fx,y:fy,z,Z,r}
 }
 const street=w.id==="market"||w.id==="stalls"
 const close=field?Math.max(fit*1.08,Math.min(hh*(street?.20:.222),ww*.243)/f.size,ww/(street?984:862))*Math.pow(f.span,-.51):fit*(f.type==='chart'?1.18:1.42)
 // v3.25 시점 일관성: 실내는 인물 기준이 192(야외 128)라서 배율을 128/192로 맞춰, 화면 속 인물·칸 크기가 바깥과 같다.
 // 방이 화면보다 작으면 가운데 두고 둘레는 검게(포켓몬 실내처럼).
 const outdoor=Math.max(fit*1.10,Math.min(hh/705,ww/670))
 const normal=f.walk&&f.type==='room'?outdoor*128/192:f.walk&&field?outdoor:field?Math.max(fit*1.035,close*.85):close
 const z=scale<1?fit+(normal-fit)*Math.max(0,scale):normal*scale,Z=z/r
 const targetX=f.worldW*Z<=ww?(f.worldW*Z-ww)/2:Math.min(f.worldW*Z-ww,Math.max(0,me.x*Z-ww*.5))
 const targetY=f.worldH*z<=hh?(f.worldH*z-hh)/2:Math.min(f.worldH*z-hh,Math.max(0,me.y*z-hh*(street&&ww>hh?.595:.51)-(field?actorHeight(f,me.y)*z*.43:0)))
 const prev=w.camera
 let cx=targetX,cy=targetY
 if(prev&&prev.z===z&&prev.ww===ww&&prev.hh===hh&&!w.snapCamera){
  const ease=1-Math.exp(-Math.max(0,t-prev.t)*12)
  const chase=(a,b,limit)=>Math.abs(a-b)<.45?b:b+Math.max(-limit,Math.min(limit,(a-b)*(1-ease)))
  cx=chase(prev.cx,targetX,ww*.14);cy=chase(prev.cy,targetY,hh*.14)
 }
 w.camera={cx,cy,z,Z,ww,hh,t}
 w.snapCamera=false
 const x=f.worldW*Z<=ww?Math.round(cx):Math.min(f.worldW*Z-ww,Math.max(0,Math.round(cx))),y=f.worldH*z<=hh?Math.round(cy):Math.min(f.worldH*z-hh,Math.max(0,Math.round(cy)))
 return {x,y,z,Z,r}
}
// 미니맵은 월드 좌표를 쓴다. 세로 화면에서도 실제로 보이는 구역만 밝힌다.
function positionMap(c,w,img,cam){
 const {ww,hh}=w.camera,px=w.density||1,W=ww/px,H=hh/px,small=W<=740||H<=530
 const {me,f}=w,edge=small?10:Math.max(12,Math.min(22,Math.floor(W*.0135)))
 let x=edge,y=small?54:edge
 const width=small?(H<440?127:146):Math.round(Math.max(184,Math.min(226,W*.156)))
 const bar=small?27:32,pad=5,iw=width-pad*2
 const ih=Math.min(Math.round(iw*f.height/f.width),Math.round(H*(small?.19:.225)),small?108:160)
 const h=bar+ih+pad,aw=Math.min(iw,Math.round(ih*f.width/f.height)),ah=Math.min(ih,Math.round(aw*f.height/f.width))
 const ox=Math.round((width-aw)/2),oy=bar+Math.floor((ih-ah)/2)
 const u=(me.x*cam.Z-cam.x)/px,v=(me.y*cam.z-cam.y)/px
 if(u<width+edge+34&&v<y+h+(actorHeight(f,f.at?.[1]||0)||100)*cam.z/px*.85&&v<H*.54)y=H-h-72
 c.save();c.scale(px,px);c.translate(x,y)
 tileBox(c,-2,-2,width+4,h+6,9,ink)
 tileBox(c,0,0,width,h,8,'#87e2db');tileBox(c,2,2,width-4,h-4,7,'#092e46')
 const showRegion=!small&&f.title.length<9,sz=small?12:15
 c.font='bold '+sz+'px Galmuri,"Noto Sans CJK KR",sans-serif'
 c.textAlign='left';c.textBaseline='middle';c.fillStyle='#7bf6df'
 if(showRegion)c.fillText(f.region,10,bar/2,45)
 const tx=showRegion?59:9
 c.fillStyle='#fff9dc';c.fillText(f.title,tx,bar/2,width-tx-26)
 c.fillStyle='#ffda78'
 for(let m of [0,1]){let a=m?width-12:width-20,b=m?bar/2-6:bar/2+4;c.fillRect(a,b,6,2);c.fillRect(a+(m?4:0),b+(m?0:-4),2,6)}
 if(!w.overview||w.overview.width!==aw*2||w.overview.height!==ah*2){
  const cv=document.createElement('canvas');cv.width=aw*2;cv.height=ah*2
  const gc=cv.getContext('2d');gc.imageSmoothingEnabled=true;gc.imageSmoothingQuality='high';gc.drawImage(img,0,0,cv.width,cv.height)
  w.overview=cv
 }
 c.translate(ox,oy);miniSurface(c,w,w.overview,cam,aw,ah,small?5:6)
 c.restore()
 w.mini={x,y,width,h,player:[x+ox+me.x/f.worldW*aw,y+oy+me.y/f.worldH*ah]}
}
function miniSurface(c,w,img,cam,aw,ah,radius){
 const {ww,hh}=w.camera,ix=aw/w.f.worldW,iy=ah/w.f.worldH
 const x=cam.x/cam.Z*ix,y=cam.y/cam.z*iy,dx=ww/cam.Z*ix,dy=hh/cam.z*iy
 c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='low'
 c.drawImage(img,0,0,aw,ah)
 c.fillStyle='rgba(1,25,54,.53)'
 c.fillRect(0,0,aw,y);c.fillRect(0,y+dy,aw,ah-y-dy);c.fillRect(0,y,x,dy);c.fillRect(x+dx,y,aw-x-dx,dy)
 c.strokeStyle='#06243db3';c.lineWidth=3;c.strokeRect(x+1,y+1,dx-2,dy-2)
 c.strokeStyle='#fffde0';c.lineWidth=1.6;c.strokeRect(x+1,y+1,dx-2,dy-2)
 if(w.target()&&!w.noCursor){
  c.beginPath();c.moveTo(w.me.x*ix,w.me.y*iy)
  for(const [x,y] of w.routePath())c.lineTo(x*ix,y*iy)
  c.strokeStyle='#073049';c.lineWidth=4;c.stroke()
  c.strokeStyle='#fff399';c.lineWidth=2;c.stroke()
 }
 const a=w.me.x*ix,b=w.me.y*iy
 c.translate(a,b)
 for(let [r,col] of [[radius+2,ink],[radius+.5,'#ffffff'],[radius-1.6,'#f93846']]){
 c.fillStyle=col;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill()}
 c.rotate([0,Math.PI/2,-Math.PI/2,Math.PI][w.me.d])
 for(let n of [1,0]){
 c.fillStyle=n?ink:'#fff2b0';c.beginPath();c.moveTo(-3-n*2,radius+3-n);c.lineTo(3+n*2,radius+3-n);c.lineTo(0,radius+7+n*2);c.fill()}
 c.restore()
}

// v3.02 표시 글머리: 이동은 (이동), 조사는 (조사), 끝난 조사는 (조사 완료)
const pointTag=(dest,done)=>dest?'(이동) ':done?'(조사 완료) ':'(조사) '
// v3.10 노란 포탈 고리·갈림길 묶음 대신 독도 탐험대 1.7 출입구(실제 문·선착장·정류장 자리)를 쓴다
// Physical entrances only. Keys are stable destination IDs. The first is the anchor.
const entrancePlans={
 east:[['선착장 주변','dokdo','whet','buchae'],['등대와 주변 시설','light','guard','heli']],
 west:[['서도 서쪽 바위','gunham','neop']],
 dodong:[['선착장 · 독도행','dokdo','terminal','haengnam'],['버스 정류장','nari','jeodong','sadong','yak'],['마을 골목','home','lane','lab']],
 dokdo:[['서도 가는 작은 배','seodo','west'],['동도 관찰','light','east','strata','dsea']],
 jeodong:[['시내버스','dodong','loop','bongnae'],['내수전 방면','naesu','pebble'],['저동 바닷길','drying','breakwater']],
 nari:[['버스 정류장','dodong','cheonbu'],['산길 입구','albong','seongin','terrace']],
 cheonbu:[['해안길','elephant','samseon'],['마을 방면','nari','chusan'],['해중전망대','observatory','usea']],
 hall:[['교실과 도서실','classroom','library'],['특별실','science','artroom','music'],['운동장과 급식실','school','lunch']],
 market:[['항구 방면','lane','terminal']],
 stalls:[],
 classroom:[['교실 밖으로','hall','home','post']],
 lab:[['수중 관찰','usea','dsea']],
 light:[['동도 둘러보기','east','guard','gullcliff']],
 daehan:[['서도 바위 관찰','gaje','tanggeon']],
 naesu:[['전망대 갈림길','seokpo','jukdo','pebble']],
 usea:[['수면으로','cheonbu','observatory','lab'],['바닷속 탐사','kelp','sealedge','fishshoal']],
 dsea:[['수면으로','dokdo','lab'],['바닷속 탐사','urchin','alleyreef']]
}
function entrances(id,f){
 const all=f.points.map(([x,y,name,,dest],i)=>({x,y,name,dest,i,choices:[i]}))
 const lookup=new Map(all.filter(a=>a.dest).map(a=>[a.dest,a]))
 const hidden=new Set(),owner=all.slice()
 for(const [name,...ids] of entrancePlans[id]||[]){
  const entries=ids.map(k=>lookup.get(k)).filter(Boolean)
  if(entries.length<2)continue
  const [group,...rest]=entries
  group.name=name;group.choices=entries.map(p=>p.i)
  for(const other of rest){hidden.add(other.i);owner[other.i]=group}
 }
 return {visible:all.filter(a=>!hidden.has(a.i)),owner}
}

function routeLabels(c,w,camera,mode,found,t=0){
 const {f,id,me}=w,{x,y,Z,z}=camera
 w.labels=[]
 if(!mode||w.noCursor)return
 const px=w.density||1,W=c.canvas.width/px,H=c.canvas.height/px
 const mini=W<640||H<460
 const height=mini?30:35,fs=mini?13:16
 const screen=(a,b)=>[(a*Z-x)/px,(b*z-y)/px]
 const blocks=w.mini?[[w.mini.x-4,w.mini.y-4,w.mini.width+8,w.mini.h+8]]:[]
 blocks.push([W-125,0,125,70])
 function protect(a,b,size){
  const [u,v]=screen(a,b),h=size*z/px
  blocks.push([u-h*.29,v-h,h*.58,h+5])
 }
 if(['land','room','pier'].includes(f.type)){
  protect(me.x,me.y,actorHeight(f,me.y))
  for(let p of w.people)if(p.actor!==me.actor)protect(p.x,p.y,actorHeight(f,p.y))
 }else protect(me.x,me.y+28,65)
 if(w.follow)protect(w.follow.x,w.follow.y,w.follow.size)
 for(let p of w.animals||[])protect(p.x,p.y,p.size)
 const collides=(a,b,wi,h)=>blocks.some(([l,t,d,m])=>a<l+d+3&&a+wi>l-3&&b<t+m+3&&b+h>t-3)
 const clamp=(a,min,max)=>Math.max(min,Math.min(max,a))
 c.save();c.scale(px,px)
 // v3.10 NPC 머리 위 반투명 이름표(사람을 알아보기 쉽게). 이동·조사 이름표가 이를 피해 자리 잡는다.
 if(['land','room','pier'].includes(f.type)&&typeof DATA!=='undefined'&&DATA.names){
  c.save();c.font='bold '+(mini?11:13)+'px Galmuri,"Noto Sans CJK KR","Malgun Gothic",sans-serif';c.textAlign='center';c.textBaseline='middle'
  for(const p of w.people){
   const nm=p.actor!==me.actor&&DATA.names[p.actor];if(!nm)continue
   const [u,v0]=screen(p.x,p.y),v=Math.round(v0-actorHeight(f,p.y)*z/px-(mini?10:12))
   if(u<20||u>W-20||v<40||v>H-20)continue
   const tw=Math.ceil(c.measureText(nm).width)+14,th=mini?17:20,l=Math.round(u-tw/2),tp=Math.round(v-th/2)
   c.globalAlpha=.55;c.fillStyle='#06233c';c.fillRect(l+2,tp,tw-4,th);c.fillRect(l,tp+2,tw,th-4)
   c.globalAlpha=.9;c.fillStyle='#fff6dc';c.fillText(nm,Math.round(u),v+1)
   blocks.push([l,tp,tw,th])
  }
  c.restore()
 }
 c.font='bold '+fs+'px Galmuri,"Noto Sans CJK KR","Malgun Gothic",sans-serif'
 c.textBaseline='middle';c.textAlign='left'
 const all=w.gates.visible.map(({x:a,y:b,name:title,dest,i,choices})=>{
  const [u,v]=screen(a,b),dist=Math.hypot((a-me.x)*Z,(b-me.y)*z)/px
  const ship=(dest==='dokdo'&&['dodong','deck','cabin'].includes(id))||(dest==='dodong'&&id==='dokdo')
  return {u,v,i,title,dest,dist,ship,grouped:choices.length>1,range:Math.hypot((a-me.x)*Z/z,b-me.y)}
 }).filter(p=>p.u>=8&&p.u<=W-8&&p.v>=8&&p.v<=H-8)
 .sort((a,b)=>a.dist-b.dist)
 const shown=all.filter(p=>mode===2||p.range<=(p.dest?185:127)||p.ship)
 const count=mode===2?(mini?2:3):(mini?1:2)
 const priority=shown.slice().sort((a,b)=>(a.dist<180?-2:a.ship?-1:0)-(b.dist<180?-2:b.ship?-1:0))
 const field=['land','room','pier'].includes(f.type)
 for(const p of priority){
  const {i,title,dest,dist,ship}=p
  const u=Math.round(p.u),v=Math.round(p.v)
  const done=!dest&&found.has(id+":"+i)
  if(w.labels.length>=count)break
  if(mode===1&&w.labels.some(q=>Boolean(w.f.points[q.i][4])===Boolean(dest)))continue
  const name=pointTag(dest,done)+(p.grouped?title:ship?(dest==='dokdo'?'독도행 승선':'울릉도행 승선'):title)
  const tw=Math.max(52,Math.min(mini?130:202,Math.ceil(c.measureText(name).width)))
  const wi=tw+height+16
  const centered=clamp(Math.round(u-wi/2),7,W-wi-7)
  const lift=field&&dest?Math.round(actorHeight(f,me.y)*z/px*.18):0
  // v3.04 이름표는 선으로 잇지 않고 지점 바로 위에 떠 있어요(가리면 조금 더 위, 그래도 가리면 아래)
  const bob=Math.round(Math.sin(t*2.4+i)*1.5)
  const choices=[[centered,v-height-14-lift+bob],[centered,v-height-44-lift+bob],[centered,v+16+bob],[u-wi-26,v-height/2+bob],[u+26,v-height/2+bob],[centered,v-height-84-lift+bob],[centered,v+52+bob]]
  const eligible=([a,b])=>a>=5&&a+wi<W-4&&b>(mini?50:60)&&b+height<H-(mini?55:66)&&!(a+wi>W-63&&b<174)
  const suitable=choices.filter(eligible)
  const box=suitable.find(([a,b])=>!collides(a,b,wi,height))
  if(!box)continue
  let [a,b]=box.map(Math.round)
  const tint=dest?'#ffd66c':done?'#c5d3e3':'#84f1c3',fg='#282842'
  const above=b<v,tx=clamp(u,a+12,a+wi-12)
  const rect=(l,t,width,h,col)=>{c.fillStyle=col;c.fillRect(l+4,t,width-8,h);c.fillRect(l,t+4,width,h-8);c.fillRect(l+2,t+2,width-4,h-4)}
  rect(a-2,b-2,wi+4,height+6,'#001e36')
  rect(a,b,wi,height,tint);rect(a+2,b+2,wi-4,height-4,'#343652')
  // 말풍선 꼬리: 지점 쪽으로 짧게
  for(let k=0;k<6;k++){const yy=above?b+height+1+k:b-2-k;c.fillStyle='#001e36';c.fillRect(tx-7+k,yy,14-2*k,1);if(k<4){c.fillStyle=tint;c.fillRect(tx-5+k,yy,10-2*k,1)}}
  const ix=a+Math.round(height/2),iy=b+Math.round(height/2)
  c.fillStyle=tint
  if(ship){
   c.fillRect(ix-8,iy,16,3);c.fillRect(ix-5,iy+3,10,2);c.fillRect(ix-4,iy-6,8,5);c.fillRect(ix-1,iy-9,3,3)
   c.fillRect(ix-8,iy+7,16,1)
  }else if(dest){
   c.fillRect(ix-7,iy-2,14,4)
   for(let j=0;j<4;j++){c.fillRect(ix+j*2,iy-8+j*2,3,4);c.fillRect(ix+j*2,iy+4-j*2,3,4)}
  }else{
   c.fillRect(ix-6,iy-7,11,11);c.fillStyle=fg;c.fillRect(ix-4,iy-5,7,7)
   c.fillStyle=tint;c.fillRect(ix+3,iy+2,4,4);c.fillRect(ix+6,iy+5,3,3)
  }
  c.fillStyle='#fff8df';c.fillText(name,a+height+1,iy-1,tw+2)
  blocks.push([a-4,b-5,wi+8,height+10])
  w.labels.push({i,a,b,wi,h:height,u,v,name,title})
 }
 c.restore()
}
function routeHit(w,x,y){
 return (w.labels||[]).find(p=>x>=p.a-4&&x<=p.a+p.wi+4&&y>=p.b-5&&y<=p.b+p.h+5||Math.hypot(p.u-x,p.v-y)<12)
}

function buildGrid(paths,W=1536,H=1024){
 const w=W/4,h=H/4,bits=new Uint8Array(w*h)
 for(let p of paths)for(let j=0;j<h;j++){
  let y=j*4,hits=[]
  p.forEach(([x1,y1],i)=>{let [x0,y0]=p[(i+p.length-1)%p.length];if((y0>y)!=(y1>y))hits.push(x0+(x1-x0)*(y-y0)/(y1-y0))})
  hits.sort((a,b)=>a-b)
  for(let i=0;i+1<hits.length;i+=2)bits.fill(1,j*w+Math.ceil(hits[i]/4),j*w+Math.ceil(hits[i+1]/4))
 }
 let idx=(x,y)=>Math.round(x/4)+w*Math.round(y/4),pt=z=>[(z%w)*4,(z/w|0)*4],ok=(x,y)=>!!bits[idx(x,y)]&&x>=0&&x<W&&y>=0&&y<H
 function nearby(x,y){
  if(ok(x,y))return pt(idx(x,y))
  let d=Infinity,b
  for(let j=0;j<bits.length;j++)if(bits[j]){let [a,c]=pt(j),t=(x-a)**2+(y-c)**2;if(t<d){d=t;b=[a,c]}}
  return b
 }
 function line([x,y],[X,Y]){
  let n=Math.ceil(Math.hypot(X-x,Y-y)/2)
  for(let k=0;k<=n&&n>0;k++)if(!ok(x+(X-x)*k/n,y+(Y-y)*k/n))return false
  return true
 }
 function route(a,b){
  let s=idx(...a),end=idx(...b)
  if(!bits[s]||!bits[end])return []
  if(line(a,b))return [b]
  const queue=new Int32Array(w*h),prev=new Int32Array(w*h)
  let t=1;queue[0]=s;prev[s]=-1
  const dirs=[1,-1,w,-w,w+1,w-1,1-w,-1-w]
  for(let i=0;i<t&&!prev[end];i++)for(let d of dirs){
   const base=queue[i],k=base+d
   if(!bits[k]||prev[k]||Math.abs(k%w-base%w)>1)continue
   if(Math.abs(d)>1&&Math.abs(d)!==w){
    const vertical=Math.sign(d)*w
    if(!bits[base+vertical]||!bits[k-vertical])continue
   }
   prev[k]=base;queue[t++]=k
  }
  if(!prev[end])return []
  let p=[b]
  for(let j=end;j!=s;j=prev[j])p.push(pt(j))
  p.push(a);p.reverse()
  let r=[]
  for(let j=0;j<p.length-1;){let k=j+1;while(k+1<p.length&&line(p[j],p[k+1]))k++;r.push(p[k]);j=k}
  return r
 }
 return {bits,ok,nearby,route,line}
}
// v3.00 바라보는 방향(시트 줄: 0 아래 1 왼쪽 2 오른쪽 3 위). 걷기와 같은 기준이다.
function faceDir(dx,dy){return Math.abs(dx)>Math.abs(dy)?dx<0?1:2:dy<0?3:0}
// Four-connected lattice. The only legal stops are cell centers.
function tileWorld(id,f,actor){
 const s=f.tile,w=f.walk[0].length,h=f.walk.length,sz=w*h
 const legal=(u,v)=>u>=0&&v>=0&&u<w&&v<h&&f.walk[v][u]==='1'
 const ok=(x,y)=>legal(Math.floor(x/s),Math.floor(y/s))
 const center=k=>[(k%w+.5)*s,(Math.floor(k/w)+.5)*s],index=(x,y)=>Math.floor(x/s)+Math.floor(y/s)*w
 const cells=[]
 for(let k=0;k<sz;k++)if(legal(k%w,k/w|0))cells.push(k)
 function nearby(x,y){
  if(ok(x,y))return center(index(x,y))
  let d=Infinity,b
  for(let k of cells){let [u,v]=center(k),n=(x-u)**2+(y-v)**2;if(n<d){b=k;d=n}}
  return center(b)
 }
 const adj=Array.from({length:sz},()=>[])
 for(let k of cells)for(let d of [1,w,-1,-w]){
  if(d===1&&k%w===w-1||d===-1&&k%w===0)continue
  const j=k+d;if(legal(j%w,Math.floor(j/w)))adj[k].push(j)
 }
 // Use a reverse breadth first wave. Prefer continuing straight among equal paths.
 const cache=new Map()
 function route(a,b){
  let k=index(...a),end=index(...b)
  if(!ok(...a)||!ok(...b))return []
  let cost=cache.get(end)
  if(!cost){
   cost=new Int16Array(sz).fill(-1);cost[end]=0
   let queue=[end]
   for(let l=0;l<queue.length;l++){let n=queue[l];for(let j of adj[n])if(cost[j]===-1){cost[j]=cost[n]+1;queue.push(j)}}
   if(cache.size>40)cache.clear();cache.set(end,cost)
  }
  if(cost[k]<0)return []
  let path=[],dir=0
  while(k!==end){
   let next=adj[k].filter(j=>cost[j]===cost[k]-1)
   let n=next.find(j=>j-k===dir)??next[0]
   path.push(center(n));dir=n-k;k=n
  }
  return path
 }
 const player=(n,x,y)=>({actor:n,x,y,d:0,foot:0,progress:0,moving:false,leg:null,queue:[]})
 let me=player(actor,...f.at)
 let people=f.npcs.map(([n,x,y,u,v],i)=>({...player(n,x,y),ends:u?[[u,v],[x,y]]:null,target:0,wait:i*.62+1}))
 let callback=null,buffer=null,auto=false
 function cancel(){me.queue=[];auto=false;callback=null;buffer=null}
 function steer(dx,dy){cancel();buffer=[dx,dy]}
 function go(x,y,cb){
  cancel()
  let dst=nearby(x,y),a=me.leg||[me.x,me.y]
  me.queue=route(a,dst)
  if(!me.queue.length&&(a[0]!==dst[0]||a[1]!==dst[1]))return 0
  if(!me.leg&&!me.queue.length){cb?.();return 1}
  callback=cb;auto=true;return me.queue.length+Number(!!me.leg)
 }
 const face=(x,y)=>x>0?2:x<0?1:y<0?3:0
 function advance(p,dt,speed){
  let [u,v]=p.leg,dx=u-p.x,dy=v-p.y,d=Math.abs(dx)+Math.abs(dy)
  if(dx&&dy)throw Error('Diagonal step in '+id)
  let step=Math.min(d,speed*dt)
  p.d=face(dx,dy);p.moving=true;p.running=speed>(s===64?300:215)
  p.progress=Math.max(0,Math.min(1,1-(d-step)/s))
  if(step>=d){
   p.x=u;p.y=v;p.leg=null
   p.foot^=1;p.progress=0
  }
  else{p.x+=Math.sign(dx)*step;p.y+=Math.sign(dy)*step}
 }
 function tick(dt,dx=0,dy=0,fast=false){
  if((dx||dy)&&auto)cancel()
  if(!me.leg){
   if(me.queue.length)me.leg=me.queue.shift()
   else if(buffer||dx||dy){
    const [a,b]=buffer||[dx,dy];buffer=null
    let x=Math.abs(a)>=Math.abs(b)?Math.sign(a):0,y=x?0:Math.sign(b)
    me.d=face(x,y)
    if(ok(me.x+x*s,me.y+y*s))me.leg=[me.x+x*s,me.y+y*s]
   }
  }
  if(me.leg){
   advance(me,dt,(fast?1.65:1)*(s===64?288:202))
   if(!me.leg&&!me.queue.length&&auto){const fn=callback;cancel();me.moving=false;fn?.()}
  }else{me.moving=false;me.step=0}
  for(let p of people){
   if(!p.ends){p.moving=false;if(Math.abs(p.x-me.x)+Math.abs(p.y-me.y)<s*2.2)p.d=Math.abs(me.x-p.x)>=Math.abs(me.y-p.y)?(me.x<p.x?1:2):(me.y<p.y?3:0);continue}
   if(p.wait>0){p.wait-=dt;p.moving=false;continue}
   if(!p.leg){
    if(!p.queue.length)p.queue=route([p.x,p.y],p.ends[p.target])
    let next=p.queue[0]
    if(!next||Math.hypot(next[0]-me.x,next[1]-me.y)<s*.8){p.moving=false;p.wait=.55;continue}
    p.leg=p.queue.shift()
   }
   advance(p,dt,s===64?108:82)
   if(!p.leg&&!p.queue.length){p.target^=1;p.wait=1.8;p.moving=false}
  }
 }
 const gates=entrances(id,f)
 const nearest=()=>gates.visible.map(p=>[p.i,Math.hypot(me.x-p.x,me.y-p.y)]).sort((a,b)=>a[1]-b[1])[0]
 const steps=()=>[me.leg,...me.queue].filter(Boolean)
 return {id,f,me,people,grid:{ok,nearby,route,center,cells,adj},go,tick,cancel,steer,nearest,gates,tile:s,target:()=>me.queue.at(-1)||auto&&me.leg,steps,routePath:steps}
}

function world(id,f,actor=0){
 if(f.walk)return tileWorld(id,f,actor)
 let grid=buildGrid(f.paths,f.worldW,f.worldH),me={actor,x:f.at[0],y:f.at[1],d:0,step:0,moving:false},people=f.npcs.map(([actor,x,y,X,Y],i)=>({actor,x,y,ends:X?[[X,Y],[x,y]]:null,d:0,step:0,target:0,wait:i*.66+1,moving:false,look:2.5+(i*1.37)%4,home:0}))
 let trail=[],arrival=null
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),pos=p=>[p.x,p.y]
 function walk(p,dx,dy,dt,speed){
  let r=Math.hypot(dx,dy)
  p.moving=false
  if(r<.001){p.step=0;return}
  let ratio=1.5*f.height/f.width,move=speed*dt/Math.hypot(dx/ratio,dy);let u=dx*move,v=dy*move
  p.d=Math.abs(dx)>Math.abs(dy)?dx<0?1:2:dy<0?3:0
  let x=p.x,y=p.y
  if(grid.ok(x+u,y+v)){p.x+=u;p.y+=v}
  else if(grid.ok(x+u,y)&&u)p.x+=u
  else if(grid.ok(x,y+v))p.y+=v
  p.moving=p.x!==x||p.y!==y;p.step=p.moving?p.step+dt*(speed>200?10:7.14):0
 }
 function go(x,y,callback){let b=grid.nearby(x,y);trail=grid.route(pos(me),b);arrival=trail.length?callback:null;return trail.length}
 function cancel(){trail=[];arrival=null}
 function tick(dt,dx=0,dy=0,fast=false){
  if(dx||dy)cancel()
  let ratio=1.5*f.height/f.width,v=(fast?320:182)*Math.sqrt(f.span)*(f.depth?Math.min(1.12,Math.max(.76,depthScale(f,me.y))):1);if(f.type==="lens"||f.type==="chart")v*=1.45
  if(trail.length){
   v=Math.max(v,Math.min(440,226*f.span))
   let target=trail[0],l=Math.hypot((target[0]-me.x)/ratio,target[1]-me.y)
   if(l<dt*v+.1){[me.x,me.y]=trail.shift();if(!trail.length){let fn=arrival;cancel();me.moving=false;fn?.()}}
   else walk(me,target[0]-me.x,target[1]-me.y,dt,v)
  }else walk(me,dx,dy,dt,v)
  // v3.00 NPC: 서 있는 사람은 가끔 고개를 돌리고 대원이 다가오면 바라본다. 오가는 사람은 끝에서 잠깐 쉬었다가
  // 갈 쪽으로 몸을 돌린 뒤 걷고, 대원이 앞을 지나면 멈춰서 바라보다가 다시 제 길을 간다(되돌아 서지 않는다).
  for(let p of people){
   const near=Math.hypot((p.x-me.x)/ratio,p.y-me.y)
   if(!p.ends){
    p.moving=false;p.step=0
    if(near<118){p.d=faceDir(me.x-p.x,me.y-p.y);p.look=1.2;continue}
    if((p.look-=dt)<=0){p.look=2.6+Math.random()*4.2;p.d=p.d!==p.home?p.home:[1,2,0,1,2][Math.floor(Math.random()*5)]}
    continue
   }
   if(near<70){p.moving=false;p.step=0;p.d=faceDir(me.x-p.x,me.y-p.y);p.wait=Math.max(p.wait,.45);continue}
   let [X,Y]=p.ends[p.target]
   if(p.wait>0){p.wait-=dt;p.moving=false;p.step=0;if(p.wait<.55)p.d=faceDir(X-p.x,Y-p.y);continue}
   let l=Math.hypot(X-p.x,Y-p.y)
   if(l<3){p.target^=1;p.wait=1.1+Math.random()*1.5;p.moving=false;p.step=0;continue}
   walk(p,X-p.x,Y-p.y,dt,64*Math.sqrt(f.span))
  }
 }
 const gates=entrances(id,f)
 let nearest=()=>gates.visible.map(p=>[p.i,dist(pos(me),[p.x,p.y])]).sort((a,b)=>a[1]-b[1])[0]
 const target=()=>trail[trail.length-1]
 return {id,f,me,people,grid,go,tick,nearest,target,cancel,gates,routePath:()=>trail}
}
function render(ctx,w,images,scale,t,markers=true,found=new Set()){
 const {me,f,id}=w,ww=ctx.canvas.width,hh=ctx.canvas.height
 const cam=followCamera(w,ww,hh,scale,t)
 const {x,y,r,z,Z}=cam
 if(x<0||y<0){ctx.fillStyle=f.type==='room'?'#000':'#062238';ctx.fillRect(0,0,ww,hh)}
 ctx.save();ctx.imageSmoothingQuality='high';ctx.imageSmoothingEnabled=z<.98;ctx.translate(-x,-y);ctx.scale(Z,z);ctx.drawImage(images[id],0,0,f.worldW,f.worldH)
 if(!w.empty)threshold(ctx,w,images[id],t)
 if(w.dark){
   const tint=f.type==='room'&&id!=='deck'?'#33275454':f.type==='dive'?'#09225172':f.type==='chart'?'#17375133':'#12245b86'
   ctx.fillStyle=tint;ctx.fillRect(0,0,1536,1024)
   if(f.type==='room'&&f.glass?.length){
    if(!w.glow&&typeof document!=='undefined'){
     try{
      const c=document.createElement('canvas');c.width=1536;c.height=1024
      const a=c.getContext('2d')
      for(let [x,y,b,h] of f.glass){
       x=Math.round(x);b=Math.round(b);a.drawImage(images[id],x,y,b,h,x,y,b,h)
       let im=a.getImageData(x,y,b,h),p=im.data
       for(let i=0;i<p.length;i+=4){
        let r=p[i],g=p[i+1],bl=p[i+2]
        const dx=(i/4%b-b/2)/b,dy=(Math.floor(i/4/b)-78)/Math.min(152,b)
        const glass=b<=160?dx*dx+dy*dy<.112:Math.abs(dx)<.34&&Math.abs(dy)<.36
        if(glass&&(bl>134&&bl>r+24&&g>90||r>221&&g>226&&bl>221)){
          p[i]=24;p[i+1]=43+Math.floor((bl-134)*.25);p[i+2]=84+Math.floor((g-90)*.32)
        }else p[i+3]=0
       }
       a.putImageData(tidyGlow(im,[30,58,104,235]),x,y)
      }
      w.glow=c
     }catch{}
    }
    if(w.glow)ctx.drawImage(w.glow,0,0)
   }
   if(f.type!=='room'&&images[id]&&images[id].width&&(f.windows||['dodong','jeodong','lane','sadong','hyeonpo','namyang','chusan','market','school','museum','terminal','bed','hall','classroom','home','cabin','light','seodo','taehalight','guard','breakwater'].includes(id))){
    if(!w.glow&&typeof document!=='undefined'){
     let s=document.createElement('canvas');s.width=images[id].width;s.height=images[id].height
     let a=s.getContext('2d');a.drawImage(images[id],0,0,s.width,s.height)
     try{
      let im=a.getImageData(0,0,s.width,s.height),p=im.data
      for(let j=0;j<p.length;j+=4){
       let x=(j/4%s.width)*384/s.width,y=(j/(s.width*4)|0)*256/s.height,[r,g,b]=[p[j],p[j+1],p[j+2]]
       if(b>175&&g-r>29&&b-g>20&&g>101&&r>36&&(f.windows?f.windows.some(([x0,y0,x1,y1])=>x*4>=x0&&x*4<x1&&y*4>=y0&&y*4<y1):(!['light','seodo','taehalight','breakwater','guard'].includes(id)||b-g>49)&&y<(['dodong','seodo','light','taehalight','breakwater','cabin'].includes(id)?73:123))){
         p[j]=255;p[j+1]=177+g*.26;p[j+2]=85+g*.31;p[j+3]=195
       }else p[j+3]=0
      }
      a.putImageData(tidyGlow(im,[255,200,112,225]),0,0);w.glow=s
     }catch{w.glow=false}
    }
    if(w.glow){ctx.save();ctx.globalAlpha=.5;ctx.globalCompositeOperation='lighter';ctx.filter='blur(6px)';ctx.drawImage(w.glow,0,0,1536,1024);ctx.restore();ctx.drawImage(w.glow,0,0,1536,1024)}
   }
 }
 if(w.doorFx&&!(['dodong','market','nari'].includes(id)&&f.hits))drawDoor(ctx,w.doorFx,w.dark)
 if(!w.empty&&!(typeof quietText!=='undefined'&&quietText)){
  if(['seongin','albong','garden','seokpo','spring','nari','well','yak','bongnae','terrace','jukdo','school','naesu','steps'].includes(id)){
   const tick=Math.floor(t*8)
   for(let i=0;i<13;i++){
    const k=(tick+i*71)%114,u=Math.round(((i*107+k*2+9*Math.sin(i+k/6))%768))*2,v=((i*173+k*3)%512)*2
    if(k<6||k>104)continue
    ctx.fillStyle=w.dark?'#ffe697':'#678a46'
    ctx.fillRect(u,v,8,4);ctx.fillRect(u+6,v+(k%10>4?-2:2),6,4)
    ctx.fillStyle=w.dark?'#fffde6':'#cef481';ctx.fillRect(u+2,v-2,6,4)
   }
  }
  if(f.type==='dive'){
   for(let i=0;i<17;i++){
    const u=Math.floor(i*89+18*Math.sin(i+t*1.6)),b=1024-(Math.floor(t*(29+i%5*4))+i*113)%1060,z=6+i%3*3
    ctx.fillStyle='#77eaff80';ctx.fillRect(u,b,z,z)
    ctx.fillStyle='#edffffcd';ctx.fillRect(u,b,4,4);ctx.fillRect(u+2,b-2,z-3,2);ctx.fillRect(u-2,b+2,2,z-3)
   }
  }
 }

 if(!w.empty&&f.type!=='chart'&&f.type!=='room'&&images[id]&&images[id].width&&typeof document!=='undefined'){
   if(!w.surf){
    w.surf=[]
    let s=document.createElement('canvas');s.width=192;s.height=128
    let a=s.getContext('2d');a.drawImage(images[id],0,0,192,128)
    try{
     let px=a.getImageData(0,0,192,128).data
     for(let j=0;j<620;j++){
       let u=(j*157)%192,v=(j*83+Math.floor(j/11)*17)%128,i=4*(u+v*192)
       if(px[i]<66&&px[i+1]>128&&px[i+2]>153&&px[i+1]-px[i]>94&&px[i+2]-px[i+1]<62)w.surf.push([u*8,v*8])
     }
    }catch{}
   }
   w.surf.forEach(([a,b],i)=>{let q=Math.sin(i*17+t*2.1);if(q>.91){ctx.fillStyle=w.dark?'#c0dfffaa':'#fffdeed9';ctx.fillRect(a,b,12,3);if(q>.99)ctx.fillRect(a+4,b-5,3,12)}})
 }
 function ring(x,y,r,c){ctx.beginPath();ctx.ellipse(x,y,r*z/Z,r*.45,0,0,7);ctx.strokeStyle=c;ctx.lineWidth=3;ctx.stroke()}
 // v3.13 길잡이 대상(사람·우산몬·지점): 노란 형광 고리와 위아래로 움직이는 화살표
 if(w.spotTarget&&!w.noCursor){const o=w.spotTarget();if(o&&Number.isFinite(o.x)){
  const s=actorHeight(f,o.y),p=.5+.5*Math.sin(t*5),rx=s*.42*z/Z,ry=s*.15
  ctx.save();ctx.translate(Math.round(o.x),Math.round(o.y))
  ctx.fillStyle='rgba(255,220,70,'+(.22+.18*p)+')';ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,7);ctx.fill()
  ctx.lineWidth=Math.max(3,s*.03);ctx.strokeStyle='#0b2844';ctx.beginPath();ctx.ellipse(0,0,rx+2,ry+2,0,0,7);ctx.stroke()
  ctx.strokeStyle='rgba(255,216,77,'+(.75+.25*p)+')';ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,7);ctx.stroke()
  const k=Math.max(4,Math.round(s*.05)),ay=-s*1.25+Math.round(Math.sin(t*4)*s*.06)
  for(let j=0;j<5;j++){ctx.fillStyle='#0b2844';ctx.fillRect(Math.round(-(5-j)*k-k*.5),Math.round(ay+j*k-k*.5),Math.round((5-j)*2*k+k),Math.round(k*2))}
  for(let j=0;j<4;j++){ctx.fillStyle=j%2?'#ffc93a':'#ffe27a';ctx.fillRect(Math.round(-(4-j)*k),Math.round(ay+j*k),Math.round((4-j)*2*k),k)}
  ctx.restore()}}
 // v3.11 이동 출입구 표시: 땅 위의 은은한 금빛 발판과 위아래로 움직이는 화살표(밟아도 저절로 열리지 않고, 누르거나 Space로 들어간다)
 if(['land','room','pier'].includes(f.type)&&!w.noCursor&&w.gates){
  for(const g of w.gates.visible){
   if(!g.dest)continue
   const s=actorHeight(f,g.y),rx=s*.34*z/Z,ry=s*.13,pulse=.5+.5*Math.sin(t*2.6+g.i),bob=Math.round(Math.sin(t*3.2+g.i)*s*.045)
   ctx.save();ctx.translate(Math.round(g.x),Math.round(g.y))
   const glow=ctx.createRadialGradient?ctx.createRadialGradient(0,0,0,0,0,rx):null
   if(glow&&glow.addColorStop){glow.addColorStop(0,'rgba(255,224,120,'+(.6+.2*pulse)+')');glow.addColorStop(1,'rgba(255,214,92,0)');ctx.fillStyle=glow}else ctx.fillStyle='rgba(255,214,92,.3)'
   ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,7);ctx.fill()
   ctx.strokeStyle='rgba(255,240,180,'+(.6+.3*pulse)+')';ctx.lineWidth=Math.max(2,s*.018);ctx.setLineDash([s*.04,s*.03]);ctx.beginPath();ctx.ellipse(0,0,rx*.78,ry*.78,0,0,7);ctx.stroke();ctx.setLineDash([])
   const k=Math.max(3,Math.round(s*.034)),ay=-s*.34+bob
   for(let j=0;j<5;j++){ctx.fillStyle='#173445';ctx.fillRect(Math.round(-(5-j)*k-k*.5),Math.round(ay+j*k-k*.5),Math.round((5-j)*2*k+k),Math.round(k*2))}
   for(let j=0;j<4;j++){ctx.fillStyle=j%2?'#ffd25a':'#ffe48c';ctx.fillRect(Math.round(-(4-j)*k),Math.round(ay+j*k),Math.round((4-j)*2*k),k)}
   ctx.restore()
  }
 }

 if(f.walk&&w.guide&&!w.empty){
   let s=f.tile
   for(let k of w.grid.cells){let [u,v]=w.grid.center(k);ctx.fillStyle='#0c3b5499';ctx.fillRect(u-s/2,v-s/2,s,s);ctx.fillStyle='#63f7c957';ctx.fillRect(u-s/2+2,v-s/2+2,s-4,s-4);ctx.fillStyle='#afffe0';ctx.fillRect(u-2,v-2,4,4)}
  }
  if(f.walk&&w.target()&&!w.noCursor){
   for(let [u,v] of w.steps()){ctx.fillStyle='#122c49b0';ctx.fillRect(u-7,v-7,14,14);ctx.fillStyle='#fff5a3';ctx.fillRect(u-4,v-4,8,8)}
  }
 if(w.target()&&!w.noCursor&&!f.walk){
  const path=w.routePath()
  ctx.save();ctx.lineJoin='round';ctx.lineCap='round'
  ctx.beginPath();ctx.moveTo(me.x,me.y)
  for(const [x1,y1]of path)ctx.lineTo(x1,y1)
  ctx.lineWidth=5/z;ctx.strokeStyle='#0539579c';ctx.stroke()
  ctx.lineWidth=2.4/z;ctx.strokeStyle='#e4fff6';ctx.setLineDash([6/z,9/z]);ctx.lineDashOffset=-t*23/z;ctx.stroke();ctx.restore()
  ring(...w.target(),14,'#d2fff1')
 }
 if(f.walk&&w.target()&&!w.noCursor)ring(...w.target(),17,'#ffffd3')
 if(w.animals){if(w.dark){ctx.save();ctx.filter=nightFilter(f)}wildlife(ctx,w,images,r,t);if(w.dark)ctx.restore()}let scope=["lens","chart","dive"].includes(f.type);if(scope&&!w.noCursor){
 const a=me.x,b=me.y;ctx.save();ctx.translate(a,b);ctx.scale(r,1);
 if(f.type==="dive"){ctx.fillStyle="#ddfaffaa";for(let j=0;j<7;j++){let q=(j*31+t*41)%164;ctx.beginPath();ctx.arc(17+Math.sin(q*.1+j)*9,-q,1+j%3,0,7);ctx.fill()}}
 for(let [radius,color,lw] of [[29,"#002647bb",6],[29,"#fffce2",3]]){ctx.strokeStyle=color;ctx.lineWidth=lw;ctx.beginPath();ctx.arc(0,0,radius,0,7);ctx.stroke()}ctx.fillStyle="#ffce57";for(let j=0;j<4;j++){ctx.fillRect(-2,21,4,15);ctx.rotate(Math.PI/2)}ctx.fillRect(-3,-3,6,6);ctx.restore()
 }
 if(!w.empty&&!w.noCursor&&markers&&['lens','dive'].includes(f.type)){
   const x=me.x,y=me.y
   ctx.save()
   for(const sx of [-1,1])for(const sy of [-1,1]){
    ctx.save();ctx.translate(x+sx*54,y+sy*48);ctx.scale(-sx,-sy)
    ctx.fillStyle='#213047';ctx.fillRect(-3,-3,25,10);ctx.fillRect(-3,-3,10,25)
    ctx.fillStyle='#fef8cf';ctx.fillRect(0,0,20,4);ctx.fillRect(0,0,4,20)
    ctx.restore()
   }
   ctx.restore()
 }
 let group=(scope||w.empty)?[]:[...w.people.filter(p=>p.actor!==me.actor),me].sort((a,b)=>a.y-b.y)
 for(let p of group){
  let isMe=p===me
  let a=Math.round(p.x),b=Math.round(p.y),s=f.walk?Math.round(actorHeight(f,b)*figureScale(f,p.actor)):actorHeight(f,b)
  let col=studentFrame(p)
  ctx.save()
  ctx.translate(a,b);ctx.scale(r,1);ctx.translate(-a,-b);if(!isMe&&Math.abs(p.x-me.x)<(f.walk?Math.min(s*.45,56):s*.45)*r&&Math.abs(p.y-me.y)<(f.walk?s*.61:s*.68))ctx.globalAlpha=.13
  ctx.fillStyle='rgba(34,28,53,.28)';ctx.beginPath();ctx.ellipse(a+3,b-3,s*.213,s*.057,0,0,7);ctx.fill()
  // v3.25 밤에는 인물도 지도와 같은 어둠을 입는다(인물만 밝게 떠 보이지 않게)
  if(w.dark)ctx.filter=nightFilter(f)
  // v3.25 문 드나들기: 문 안으로 들어가며 사라지고, 나올 때는 문에서 나타난다
  if(isMe&&w.doorFx?.fade!=null)ctx.globalAlpha*=w.doorFx.fade
  if(f.walk){
   // v3.20 독도 탐험대 1.8: 머리·몸 비율과 발 기준점(칸 가운데에 발)
   ctx.imageSmoothingEnabled=s*z<184;ctx.imageSmoothingQuality='high'
   const sheet=images['c'+p.actor]
   // v3.26 1.9.3: 학생과 NPC 모두 전신 한 장을 그대로(칸 중간 절반에서만 발을 내밀고, 다음 칸은 반대 발). 오른쪽은 시트에 따로 있다.
   const width=studentWidth(p.actor,s),height=Math.round(width*184/192)
   ctx.imageSmoothingEnabled=width*z<96
   ctx.drawImage(sheet,col*192,p.d*192,192,184,a-Math.round(width/2),b-height,width,height)
  }else ctx.drawImage(images['c'+p.actor],col*192,p.d*192,192,192,a-s/2,b-Math.round(184*s/192),s,s)
  if(isMe&&markers&&!w.noCursor){let Y=b-s-6+Math.round(Math.sin(t*3)*2);for(let j=0;j<5;j++){ctx.fillStyle='#352936';ctx.fillRect(a-12+2*j,Y+2*j,24-4*j,5)}for(let j=0;j<4;j++){ctx.fillStyle='#77f5df';ctx.fillRect(a-8+2*j,Y+2+2*j,16-4*j,2)}}
  ctx.restore()
 }
 if(w.dark){ctx.fillStyle="#10183e1a";ctx.fillRect(0,0,1536,1024)}
 ctx.restore()
 w.view=cam;w.mini=null
 if(w.showMap&&!w.noCursor)positionMap(ctx,w,images[id],cam)
 if(w.showMap&&!w.noCursor&&w.entry!==undefined&&t>=w.entry&&t-w.entry<2&&!(typeof quietText!=='undefined'&&quietText)){
   const px=w.density||1,W=ww/px,H=hh/px,age=t-w.entry
   if(W>660&&H>360){
    const label=f.region+'   /   '+f.title
    ctx.save();ctx.scale(px,px);setFace(ctx,18)
    let d=Math.min(W-370,Math.round(ctx.measureText(label).width)+78)
    const x=Math.floor((W-d)/2),y=18-Math.floor(Math.max(0,.18-age,age-1.72)*5)*64
    tileBox(ctx,x,y,d,44,8,'#29283f');tileBox(ctx,x+3,y+3,d-6,38,6,'#fffcd9')
    tileBox(ctx,x+6,y+6,d-12,32,5,w.dark?'#495386':'#116d68')
    glint(ctx,x+22,y+22,7,gold);lettering(ctx,label,W/2,y+21,18,cream,'center',d-57);glint(ctx,x+d-22,y+22,7,gold)
    ctx.restore()
   }
 }
 routeLabels(ctx,w,cam,markers,found,t)
 const inverse=(u,v)=>[(x+u)/Z,(y+v)/z]
 inverse.toScreen=(a,b)=>[a*Z-x,b*z-y]
 return inverse
}

