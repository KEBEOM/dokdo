// 동행 중인 같은 개체를 바라보는 1인칭 교감. 대원은 소매와 손만 보인다.
let companion=null
record.care??={}
const airGarden=n=>n<=20||n>=63&&n<=65
function pastCare(r,n){
 const v=r.care?.[n]||{},out={}
 for(let k of ['pet','feed','talk','last'])out[k]=Number.isSafeInteger(v[k])&&v[k]>0?Math.min(v[k],k==='last'?Date.now():999999):0
 return out
}
const closeness=b=>Math.min(5,Math.floor((Math.min(6,b.pet)+Math.min(6,b.talk)+Math.min(4,b.feed)*2+3)/4))
function visitFriend(){
 const n=record.buddy
 if(!n||n===100||!state.follow)return
 const m=facts(n),kind=m.kind,plant=airGarden(n),treat=plant?'빛방울':'별열매'
 const under=n>=34&&n<=66,forest=!under&&(n>=10&&n<=33&&![14,15,18,20,21].includes(n)||n>=89&&n!==94||[68,74,76,77,82,87,88].includes(n))
 show(m.name+' · 둘만의 시간','bond')
 const cv=add('canvas','','closeup'),line=add('p','','response'),row=add('div','','actions')
 cv.width=1152;cv.height=648;cv.setAttribute?.('aria-label',m.name+' 몸을 누르거나 쓸어 보세요. 손 위의 '+treat+'도 건넬 수 있어요.')
 line.setAttribute('aria-live','polite')
 const b=record.care[n]=pastCare(record,n)
 const e=companion={n,m,plant,under,forest,cv,b,t:0,tick:0,act:'idle',start:-10,pos:null,drag:null,bg:images[under?'cs_depth':forest?'spring':'cs_echo']||images[sceneArt(state.id)]||images[state.id]}
 if(!under&&!forest&&!images.cs_echo&&!images[sceneArt(state.id)]&&DATA.imgs[sceneArt(state.id)])loadFree(DATA.imgs[sceneArt(state.id)]).then(pic=>{images[sceneArt(state.id)]=pic;if(companion===e){e.bg=pic;paintFriend(e)}}).catch(()=>{})
 if(forest&&!images.spring)loadFree(DATA.imgs.spring).then(pic=>{if(companion===e){e.bg=pic;paintFriend(e)}}).catch(()=>{})
 const answers={
  조류:['고개를 기울이며 대답했다.','깃털을 부풀리고 내 손에 살짝 기댔다.','별열매를 콕콕 쪼아 먹었다!'],
  식물:['두 잎을 꼭 맞대며 인사했다.','부드러운 잎사귀가 손끝을 간질였다.','빛방울을 머금자 잎이 반짝였다!'],
  곤충:['내 손 위로 살금살금 다가왔다.','손끝을 따라 꼬물꼬물 몸을 움직였다.','별열매 한 조각을 오물오물 먹었다!'],
  물고기:['작은 거품을 뽀글뽀글 내보냈다.','지느러미를 살랑이며 내 손을 따라왔다.','별열매를 쏙 삼키고 꼬리를 흔들었다!'],
  갑각류:['작은 발로 톡톡 박자를 맞췄다.','조심조심 한 발 더 다가왔다.','별열매를 꼭 쥐고 조금씩 먹었다!'],
  해조류:['물결을 따라 가볍게 춤췄다.','손끝을 따라 하늘하늘 흔들렸다.','빛방울을 받아 초록빛으로 빛났다!']
 }
 const reply=answers[kind]||['내 목소리를 듣고 살짝 움직였다.','몸을 살짝 기울여 내 손에 인사했다.','별열매를 받아 먹고 기분 좋게 들썩였다!']
 const words=n===67?['“끼룩!” 고개를 갸웃하더니 한 번 더 울었다.','“끼루룩!” 하고 길게 대답했다.','내 목소리를 따라 짧게 두 번 울었다.']:[reply[0],'나를 가만히 바라보다가 반갑게 몸을 흔들었다.','한 걸음 가까워졌다. 같이 더 걸어 볼까?']
 line.textContent=b.pet+b.talk+b.feed?'다시 눈을 맞췄다. 내 손을 기억하나 봐!':'가만히 눈이 마주쳤다. 손끝으로 살살 쓰다듬어 보자.'
 function respond(act,p){
  if(companion!==e||record.buddy!==n)return
  let age=e.t-e.start
  if(age<(e.act==='feed'?1.35:.5))return
  if(act==='feed'&&Date.now()-b.last<12000){line.textContent=plant?'빛방울을 천천히 흡수하고 있다.':'아직 배가 부른가 봐. 조금 이따 주자.';return}
  e.act=act;e.start=e.t;e.pos=p||null
  const prev=closeness(b)
  line.textContent=act==='talk'?words[b.talk%3]:reply[act==='pet'?1:2]
  b[act]++;if(act==='feed')b.last=Date.now()
  if(closeness(b)>prev)line.textContent+='  ♥ 더 친해졌다!'
  if(isLegend(n)&&prev<FORM_LEVEL&&closeness(b)>=FORM_LEVEL){line.textContent+='  ✦ 몸이 빛나며 모습이 흔들린다! 이제 사람 모습으로 바뀔 수 있어요.';const x=[...row.children].find(c=>c.textContent.startsWith('모습 바꾸기'));if(x){x.remove();legendFormButton(row,n)}}
  if(sound){if(act==='talk'&&n===67)play('gull-call-a');else score.sfx(act==='feed'?'correct':act==='talk'?'talk':'tap')}
  remember();paintFriend(e)
 }
 e.do=respond
 addAct(row,'말 걸기',()=>respond('talk'))
 addAct(row,'쓰다듬기',()=>respond('pet'))
 addAct(row,plant?'빛방울 주기':'먹이 주기',()=>respond('feed'),true)
 addAct(row,'같이 걷기',()=>{closePanel();note(m.name+' · 다시 함께 걷기 시작!')})
 legendFormButton(row,n)
 add('small','몸을 쓸거나 손 위의 '+treat+'를 끌어다 주세요. 실제 야생생물은 만지거나 먹이를 주지 않고 관찰해요.','caution')
 const point=ev=>{let r=cv.getBoundingClientRect();return [(ev.clientX-r.left)*384/r.width,(ev.clientY-r.top)*216/r.height]}
 const onBody=([x,y])=>x>=e.box[0]-6&&x<=e.box[2]+6&&y>=e.box[1]-6&&y<=e.box[3]+6
 cv.onpointerdown=ev=>{
  if(e.drag||ev.isPrimary===false||e.act==='feed'&&e.t-e.start<1.45)return
  let p=point(ev),food=Math.hypot(p[0]-308,p[1]-148)<32
  if(!food&&!onBody(p))return
  cv.setPointerCapture?.(ev.pointerId)
  e.drag={p,food,id:ev.pointerId,from:p}
  if(!food)respond('pet',p)
  paintFriend(e)
 }
 cv.onpointermove=ev=>{
  if(e.drag?.id!==ev.pointerId||!e.drag)return
  let p=point(ev);e.drag.p=p
  if(!e.drag.food&&onBody(p)){e.pos=p;if(e.t-e.start>1.25)respond('pet',p)}
  paintFriend(e)
 }
 cv.onpointerup=ev=>{
  let d=e.drag;if(!d||d.id!==ev.pointerId)return
  let p=point(ev);e.drag=null
  if(d.food&&(onBody(p)||Math.hypot(d.from[0]-p[0],d.from[1]-p[1])<9))respond('feed',onBody(p)?p:null)
  paintFriend(e)
 }
 cv.onlostpointercapture=cv.onpointercancel=()=>{e.drag=null}
 if(sound)score.sfx('talk')
 paintFriend(e)
}
const carePixels={
 fruit:['     kk  kk   ','     kgkkgk   ','   kkklggk    ','  krrrkkrrkk  ',' kryyrrrrrrok ',' kryrrrrrrrok ',' krrryyryrrrk ',' krryyyyyrrrk ','  koryyyrrrk  ','  koryryrrok  ','   kkoooo kk  ','     kkkk     '],
 drop:['      k      ','     kak     ','    kaak     ','    kwaak    ','   kwwaaak   ','  kwwaaaabk  ',' kaawaaaabbk ',' kaaaaaabbbk ','  kabbbbbb k ','   kbbbbbk   ','    kkkkk    '],
 heart:[' kk  kk ','krrkkrrk','kwrrrrrk','krrrrrrk',' krrrrk ','  kork  ','   kk   '],
 palm:['                kkkk    ','             kkkffffk   ','            kffhsffsk   ','           kffhssffsk   ',' kkkkk     kffhssffsk   ','kfffhhkkkkkffhhssffsk   ','kffffhhffhfffhssffssk   ',' kshhhfffffffhsfffssk   ','  kshhhfffffffffhhssk   ','   kkshhhhhfffhhsssk    ','     kkksssssssssssk    ','        kkkkssssskkk    ','          kkkkkkkk      '],
 finger:['     kkk   kkk      ',' kkkkfffkkkfffk     ','kfffkhfffkhfffkkk   ','kffffkhfffkhffkffk  ',' kffffkhfffkhffhfk  ','  khfffhfffffffffhk ','   khffffffffffffhk ','    khfffffffffffhk ','  kkkhfffffffffffhk ',' kffkhffffffffffhsk ',' khhffffffffffhhssk ','  ksshhffffffhhssk  ','    kkssssssssssk   ','      kkkkkkkkkk    ']
}
function paintFriend(e){
 let {cv,n,t,b,bg,act,under,plant,forest,drag}=e,c=cv.getContext('2d')
 const age=t-e.start,still=calmMode,phase=still?0:t,pi=Math.PI,pet=act==='pet'&&(age<1.16||drag&&!drag.food),feeding=act==='feed'&&age<1.48
 const pulse=age<1.6?Math.sin(Math.min(1,age/1.6)*pi):0
 const k=still?0:pulse,lean=feeding?k*22:pet?Math.sin(phase*9)*k*4:0
 const colors={k:'#251c3a',g:'#389b64',l:'#a4ef79',r:'#fc5462',o:'#b42f53',y:'#ffdb51',w:'#fffee6',a:'#7efdf8',b:'#259fda',f:'#ffdeb1',h:'#ffb782',s:'#cb765e'}
 function block(x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h)}
 function pixel(name,x,y,z=1){
  carePixels[name].forEach((row,j)=>{for(let i=0;i<row.length;i++)if(row[i]!==' ')block(x+i*z,y+j*z,z,z,colors[row[i]])})
 }
 function arm(x,y,dir){
  for(let i=0;i<102&&y+i<219;i++){
   const a=x+Math.round(dir*i*.92),r=14+Math.floor(i*.25)
   block(a-r,y+i,r*2,1,colors.k)
   const trim=i<9
   block(a-r+2,y+i,2*r-4,1,trim?'#174456':actor?'#d35724':'#d49c73')
   block(a-r+3,y+i,Math.floor(r*1.31),1,trim?'#3f9993':actor?'#ff862a':'#fff0ce')
   if(i===3||i===4)block(a-r+2,y+i,r,1,'#a3e2cf')
   if(i>=15&&i<22)block(a-r+2,y+i,r*2-4,1,actor?'#ffd06e':'#ef7a36')
   if(i===23||i===24)block(a-r+2,y+i,r*2-4,1,actor?'#b4472a':'#a65036')
   if(i>26&&i<40)block(a-r+3,y+i,(40-i)*2,1,actor?'#de5c22':'#ebcca2')
  }
 }
 c.save();c.scale(3,3);c.imageSmoothingEnabled=true
 c.drawImage(bg,0,0,bg.width,bg.height,0,0,384,216)
 block(0,0,384,216,'#0628431a')
 if(!forest&&!under){
  for(let j=0;j<31;j++){
   const dx=Math.round(Math.sin(phase*1.3+j)*3)
   block(66+j*41%260+dx,110+j*17%52,3+j%6,1,'#e7ffffb0')
  }
  for(let i=0;i<96;i++){
   const x=i*4,y=Math.floor(151+Math.abs(i-47)*.53+Math.sin(i*.4)*1.5+Math.cos(i*2.7))
   const edge=32+Math.round(Math.sin(i*.2)*6+Math.sin(i*1.81)*1.4)
   block(x,y,4,79,'#282b48');block(x,y+2,4,edge,'#847686');block(x,y+2,4,3,'#ffe0b4');block(x,y+5,4,8,'#c6ad9e')
   block(x,y+edge,4,6,'#58506a');block(x,y+edge+7,4,3,'#44435e')
   if((i*11)%23<8)block(x,y+7,4,3,'#dfc1a2')
   if(i%9===7)block(x,y+12,6,2,'#f6d7b2')
   if(i%16<3)block(x,y+edge-6,4,6,'#63596a')
   block(x,y+18+i*17%7,4,2,'#63596a');block(x,y+28+i*7%4,4,3,'#63596a')
  }
 }
 for(let i=0;i<17;i++){
  let x=9+(i*83)%368,y=192-((phase*(7+i%4)+i*33)%180)
  if(under){c.beginPath();c.arc(x,y,1+i%3,0,2*pi);c.strokeStyle='#cfffff9e';c.lineWidth=.8;c.stroke()}
  else if(forest)block(x,y,2,2,'#fff9a8bb')
 }
 const [,,w,h]=MONSTER_DOTS.frames[String(n).padStart(3,'0')]
 const size=Math.min(139,118*Math.max(w,h)/h),fw=size*w/Math.max(w,h),fh=size*h/Math.max(w,h)
 const x=189+lean,y=under?163:166,cy=y-fh*.5+Math.sin(phase*2.8)*2-(still?0:act==='talk'?Math.abs(Math.sin(age*8))*k*12:feeding?Math.sin(age*12)*k*5:0)
 e.box=[x-fw/2,cy-fh/2,x+fw/2,cy+fh/2]
 c.fillStyle=under?'#001e4559':'#1c183f75';c.beginPath();c.ellipse(x,y,fw*.48,7,0,0,pi*2);c.fill()
 c.save();c.translate(Math.round(x),Math.round(cy));c.rotate(still?0:pet?-.09*k:feeding?.08*k:Math.sin(phase*2)*.016)
 dot(c,images.wild,n,0,fh/2,size,n>=34&&n<=51||n>=67&&n!==68&&n!==74||[21,25,26,27,28,29,30,55,66].includes(n));c.restore()
 if(age<1.6)for(let i=0;i<3;i++){
  const px=x+(i===1?1:-1)*(fw*.45+9+i*3),py=cy-10-i*8-(still?12:age*24)
  if(py>8)pixel('heart',px,py,i?1:2)
 }
 let foodX=308,foodY=148
 if(drag?.food){foodX=drag.p[0];foodY=drag.p[1]}
 else if(feeding){
  let pct=still?1:Math.min(1,age/.65);pct=pct*pct*(3-2*pct)
  const leave=still?0:Math.max(0,Math.min(1,(age-1.08)/.4))
  if(e.pos){foodX=e.pos[0];foodY=e.pos[1]}
  const beak=n>=67&&n!==68&&n!==74,fish=n>=34&&n<=51
  const dx=beak?.49:fish?.48:.28,dy=beak?(n===67?-.22:-.23):fish?.08:.04
  foodX+=(x+fw*dx-foodX)*pct;foodY+=(cy+fh*dy-foodY)*pct
  foodX+=(308-foodX)*leave;foodY+=(148-foodY)*leave
 }
 if(pet){
  let [px,py]=e.pos||[x+fw*.13,cy-fh*.45]
  px=Math.max(e.box[0],Math.min(e.box[2],px));py=Math.max(e.box[1],Math.min(e.box[3],py))
  if(!e.pos&&!still)px+=Math.sin(phase*10)*12
  arm(px+20,py+23,1);pixel('finger',px-4,py-4,2)
 }else{
  arm(foodX+7,foodY+33,1);pixel('palm',foodX-24,foodY+10,2)
  if(!feeding||age<.74)pixel(plant?'drop':'fruit',foodX-13,foodY-9,2)
  else for(let i=0;i<6;i++)block(foodX+Math.sin(i)*age*17,foodY+Math.cos(i)*age*15,2,2,plant?'#9cfffb':'#ffe083')
 }
 tileBox(c,10,10,76,21,5,'#06233de6')
 for(let i=0;i<5;i++){
  if(i<closeness(b))pixel('heart',18+13*i,17)
  else {block(19+13*i,18,6,4,'#7093a7');block(20+13*i,22,4,1,'#7093a7');block(21+13*i,23,2,1,'#7093a7')}
 }
 c.restore()
}
