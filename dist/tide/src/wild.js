// 우산몬의 위치, 움직임 및 실제 촬영 카드
const facts=n=>DATA.species[n-1], locations=n=>Object.keys(SITES).filter(k=>SITES[k].some(p=>p[0]===n))
// 기준은 발밑에 같은 거리로 서 있는 대원. 망원 관찰과 잠수는 각각 별도 축척.
function creatureSize(n,f,y){
 const base=n===100?.62:n<=20?(n>=17?.34:.26):n<=33?.17:n<=51?([45,49,50].includes(n)?.39:.28):n<=66?([52,63,64,65].includes(n)?.34:.21):[75,76,79,80,81].includes(n)?.42:n>=89||[68,82,84,85,86,88].includes(n)?.25:.36
 const scale=f.type==='lens'?.58:1
 if(f.type==='dive')return Math.round(184*base)
 return Math.max(f.type==='lens'?12:15,Math.round(Math.min(124,actorHeight(f,y))*base*scale))
}
function wildAt(id,t){
 const f=FIELDS[id],r=1.5*f.height/f.width
 return (SITES[id]||[]).map(([n,a,b],i)=>{
  const phase=t*.83+n*2.93+i*3.34
  let fish=n>=34&&n<=51, bird=n>=67&&n<100,bug=n>=21&&n<=33
  let flying=bird&&[69,71,72,73,74,75,76,94,95].includes(n)||[24,28,30,31].includes(n)
  let hop=Math.max(0,Math.sin(phase*1.5))**7,free=fish||flying
  let d=free?Math.sin(phase*.63):bird||bug||n==55?Math.sin(phase*.61)**3:0
  let x=a*16/3+d*(fish?(f.type==="dive"?41:14):flying?(bug?9:26):6)*r
  let y=b*16/3+(free?Math.sin(phase*1.39)*(fish?(f.type==="dive"?9:4):5):bird||bug?-hop*5:0)
  const size=creatureSize(n,f,y)
  return {n,x,y,size,flip:free?Math.cos(phase*.63)>0:a<147,shadow:!free&&f.type!=='dive'&&!(n===70||n===81||n===75),lift:hop}
 })
}
function dot(c,sheet,n,x,y,s,flip=false,form=false){
 const key=String(n).padStart(3,'0'),[u,v,w,h]=MONSTER_DOTS.frames[form&&MONSTER_DOTS.frames[key+'-2']?key+'-2':key]
 const k=s/Math.max(w,h),W=Math.round(w*k),H=Math.round(h*k)
 c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(x),Math.round(y))
 if(flip)c.scale(-1,1)
 c.drawImage(sheet,u,v,w,h,-Math.round(W/2),-H,W,H);c.restore()
}
function wildlife(c,w,images,r,t){
 if(!images.wild||!w.animals)return
 for(let p of w.animals){
  const {x,y,n,size}=p
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(r,1)
  if(p.shadow){c.fillStyle='#17223b59';c.beginPath();c.ellipse(0,0,size*.36,Math.min(4,size*.08),0,0,7);c.fill()}
  if(!p.shadow&&w.f.type!=='dive'&&[70,81].includes(n)){c.strokeStyle='#aff7f9bb';c.lineWidth=3;c.beginPath();c.ellipse(0,-1,size*.5,3,0,0,7);c.stroke()}
  if(n===100&&!w.noCursor){
   tileBox(c,-60,-size-47,120,39,7,'#062d4ee8')
   lettering(c,'옛 기록',0,-size-30,25,'#fff0c5','center')
  }
  if(w.focus===n){
   c.strokeStyle='#ffe05f';c.lineWidth=5;c.beginPath();c.ellipse(0,-size*.42,size*.66,size*.66,0,0,7);c.stroke()
  }
  // v3.03 전설의 우산몬: 은은한 금빛 기운
  if(w.legends?.includes(n)){c.save();c.globalAlpha=.32+.18*Math.sin(t*2.2+n);c.fillStyle='#ffe27a';c.beginPath();c.ellipse(0,-size*.45,size*.62,size*.62,0,0,7);c.fill();c.restore()}
  dot(c,images.wild,n,0,0,size,p.flip,Math.sin(t*2+n)>.5)
  if(!w.seen?.[n]&&Math.sin(t*1.8+n*3.68)>.52)glint(c,Math.round(size*.37),Math.round(-size*.86),Math.min(6,size*.2),'#fff5a1')
  c.restore()
 }
 if(w.buddy&&w.follow&&w.humanActor!=null&&images['c'+w.humanActor]){
  // v3.03 사람 모습(폼 체인지): 인물 시트로 걷고, 발밑에 금빛 고리
  const p=w.follow,s=actorHeight(w.f,p.y),moving=Math.hypot(p.x-(p.lx??p.x),p.y-(p.ly??p.y))>.15,d=p.flip?2:1,sheet=images['c'+w.humanActor],a=Math.round(p.x),b=Math.round(p.y)
  p.lx=p.x;p.ly=p.y;p.gait=(p.gait||0)+(moving?.35:0)
  c.save();c.translate(a,b);c.scale(r,1)
  c.fillStyle='rgba(34,28,53,.28)';c.beginPath();c.ellipse(3,-3,s*.213,s*.057,0,0,7);c.fill()
  c.strokeStyle='rgba(255,214,92,'+(.45+.25*Math.sin(t*3))+')';c.lineWidth=2.5;c.beginPath();c.ellipse(0,-2,s*.26,s*.08,0,0,7);c.stroke()
  if(moving){const pose=sideFrame(sheet,w.humanActor,d,Math.floor(p.gait));c.drawImage(pose,-s/2,-Math.round(184*s/192),s,s)}
  else c.drawImage(sheet,0,d*192,192,192,-s/2,-Math.round(184*s/192),s,s)
  if(Math.sin(t*2.6)>.4)glint(c,Math.round(s*.28),Math.round(-s*.9),Math.max(3,s*.05),'#fff5a1')
  c.restore()
 }else if(w.buddy&&w.follow){
  const p=w.follow,h=Math.round(p.size)
  c.save();c.translate(Math.round(p.x),Math.round(p.y));c.scale(r,1)
  if(w.f.type!=='dive'){c.fillStyle='#23304555';c.beginPath();c.ellipse(0,0,h*.33,3,0,0,7);c.fill()}
  if((w.buddy>=34&&w.buddy<=66)!==(w.f.type==='dive')){
   c.beginPath();c.arc(0,-h*.5-(p.hop||0),h*.66,0,Math.PI*2);c.fillStyle='#89f2ff55';c.fill();c.strokeStyle='#d9ffffcd';c.lineWidth=1.8;c.stroke()
  }
  dot(c,images.wild,w.buddy,0,-Math.round(p.hop||0),h,p.flip,Math.sin(t*2+w.buddy)>.5);c.restore()
 }
}
// 함께 가기를 누른 개체의 현재 좌표를 이어받는다.
function updateTravel(w,t){
 const n=w.buddy,dt=Math.min(.06,Math.max(0,t-(w.lastFollow??t))),r=1.5*w.f.height/w.f.width
 w.lastFollow=t
 const ratio=(x,y)=>Math.hypot(x/r,y)
 for(let a of w.animals){
  const p=w.returning?.[a.n]
  if(!p)continue
  const dx=a.x-p.x,dy=a.y-p.y,d=ratio(dx,dy)
  if(d<3){delete w.returning[a.n];continue}
  let f=Math.min(1,dt*290/d)
  p.x+=dx*f;p.y+=dy*f;a.x=p.x;a.y=p.y;a.flip=dx>0;a.size=Math.round(p.size+=(a.size-p.size)*Math.min(1,dt*6))
 }
 if(!n){w.follow=null;return}
 w.animals=w.animals.filter(a=>a.n!==n)
 const p=w.me,S=actorHeight(w.f,p.y),gap=S*.81
 let path=w.traces??=[]
 if(!path.length||ratio(path.at(-1).x-p.x,path.at(-1).y-p.y)>2)path.push({x:p.x,y:p.y})
 if(path.length>105)path.shift()
 if(!w.anchor){
  let dx=p.x<768?-1:1
  let [x,y]=w.grid.nearby(p.x+dx*gap*r,p.y+6)
  if(ratio(x-p.x,y-p.y)<gap*.65)[x,y]=w.grid.nearby(p.x-dx*gap*r,p.y+6)
  w.anchor={x,y}
 }
 let target=w.anchor,len=0
 for(let j=path.length-1;j>0;j--){
  let a=path[j],b=path[j-1],segment=ratio(a.x-b.x,a.y-b.y)
  if(len+segment>=gap){let f=(gap-len)/segment;target={x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f};break}
  len+=segment
 }
 if(ratio(target.x-p.x,target.y-p.y)<gap*.61){
  const sign=(w.follow?.x??p.x-1)<p.x?-1:1
  let [x,y]=w.grid.nearby(p.x+sign*gap*r,p.y+8)
  if(ratio(x-p.x,y-p.y)<gap*.6)[x,y]=w.grid.nearby(p.x-sign*gap*r,p.y+8)
  target={x,y}
 }
 const h=creatureSize(n,w.f,p.y)
 const a=w.follow??={...target,n,size:h,flip:target.x<p.x}
 const dx=target.x-a.x,dy=target.y-a.y,d=ratio(dx,dy)
 if(d>1){
  const step=Math.min(d,dt*Math.min(520,Math.max(140,d*5.8)))
  a.x+=dx*step/d;a.y+=dy*step/d
 }
 a.size+=(h-a.size)*Math.min(1,dt*5)
 if(Math.abs(dx)>5)a.flip=dx>0
 else if(d<3)a.flip=p.x>a.x
 a.hop=d>2?Math.abs(Math.sin(t*11))*5:0
}
function snapshot(c,bg,sheet,n,id){
 const W=960,H=600
 c.canvas.width=W;c.canvas.height=H
 const m=facts(n),[_,a,b]=SITES[id].concat(EARLIER[id]||[]).find(p=>p[0]===n)
 const sw=bg.width*.46,sh=Math.min(bg.height,sw*.5),left=Math.max(0,Math.min(bg.width-sw,bg.width*a/288-sw/2)),up=Math.max(0,Math.min(bg.height-sh,bg.height*b/192-sh*.72))
 c.fillStyle=ink;c.fillRect(0,0,W,H)
 c.imageSmoothingEnabled=false;c.drawImage(bg,left,up,sw,sh,0,0,W,480)
 c.fillStyle='#0520461f';c.fillRect(0,0,W,480)
 c.fillStyle='#0a284573';c.beginPath();c.ellipse(480,374,116,21,0,0,7);c.fill()
 c.fillStyle='#072e49aa';c.beginPath();c.arc(480,240,185,0,Math.PI*2);c.fill()
 c.strokeStyle='#c0fff7dc';c.lineWidth=4;c.stroke()
 dot(c,sheet,n,480,377,274,a<144)
 tileBox(c,710,59,179,51,9,'#082947ed')
 lettering(c,'확대 관찰',800,82,25,'#8cf1de','center')
 for(let [x,y,h,v]of [[32,32,1,1],[928,32,-1,1],[32,448,1,-1],[928,448,-1,-1]]){
  c.fillStyle='#fffde1';c.fillRect(x,y,h*52,6*v);c.fillRect(x,y,h*6,v*52)
 }
 tileBox(c,62,59,182,51,9,'#082947ed')
 lettering(c,n===100?'옛 기록':'우산몬  '+String(n).padStart(3,'0'),153,82,25,'#fff5c6','center')
 c.fillStyle='#70e4d1';c.fillRect(0,479,W,7)
 lettering(c,m.name,37,539,44,cream,'left',425)
 lettering(c,FIELDS[id].title,919,523,29,'#8cf1de','right',426)
 lettering(c,'독도 탐험대   ·   우산몬 관찰 수첩',919,565,21,'#ffcf62','right')
}
