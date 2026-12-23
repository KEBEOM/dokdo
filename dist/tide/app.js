const $=id=>document.getElementById(id),canvas=$('map'),g=canvas.getContext('2d'),panel=$('panel'),content=$('content'),images={},keys=new Set(),found=new Set()
let state,actor=record.actor===1?1:0,unproject,prev=0,clock=0,zoom=1,toastTimer,transit=null,touch=null,axis=[0,0],sound=record.sound,markers=1
score.syncSwitch(sound)
const arrows={ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0],ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1]}
let guideTiles=false
function toggleLanes(){
 guideTiles=!guideTiles
 $('lanes').textContent=guideTiles?'이동 칸 숨기기':'이동 칸 보기'
 paint()
}
let deckIndex=0,titleOpen=true,hasStarted=record.started,altArt=false,activeCard=null
// v3.04 타이틀 그림은 하나(카메라를 든 대원들)로 고정
function locate(e,[x,y,w,h],W,H){Object.assign(e.style,{left:x*100/W+'%',top:y*100/H+'%',width:w*100/W+'%',height:h*100/H+'%'})}
let seaTime=0,lastSea=-99
const calmMode=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
function coverPaint(tick=false){
 if(!titleOpen||!images.uiMain||!images.uiLogo||!images.uiAlt)return
 // v3.28 1.10 타이틀: 낮·노을 두 풍경, 물결·반짝임이 움직이는 표지(첫째~셋째 단추 + 풍경 바꾸기 + 기록이 있으면 새로 시작)
 const cv=$('splash'),tall=innerWidth/innerHeight<1.14
 const buttons=drawCover(cv.getContext('2d'),images[altArt?'uiAlt':'uiMain'],images.uiLogo,{tall,time:seaTime,aspect:innerHeight/innerWidth,resume:hasStarted,alt:altArt})
 if(tick)return
 $('coverBox').style.width=Math.floor(Math.min(innerWidth,innerHeight*cv.width/cv.height))+'px'
 $('start').textContent=hasStarted?'탐험 계속하기':'탐험 시작'
 buttons.forEach((r,i)=>locate($(['start','team','help','change','fresh'][i]),r,cv.width,cv.height))
 $('change').textContent=altArt?'낮 풍경':'노을 풍경';$('change').setAttribute('aria-label',altArt?'낮 풍경으로 바꾸기':'노을 풍경으로 바꾸기')
 $('fresh').hidden=!hasStarted;$('fresh').textContent='새로 시작';$('fresh').setAttribute('aria-label','처음부터 새로 시작')
}
function coverShow(){
 if(busy)return;remember()
 halt();titleOpen=true;$('main').hidden=true;$('cover').hidden=false;audio();coverPaint()
}
function begin(){
 closePanel();$('cover').hidden=true;$('main').hidden=false;titleOpen=false
 resize();paint();audio()
 record.started=true;hasStarted=true;remember();updateLetter()
 if(migratedNote){note(migratedNote);migratedNote=''}
 if(!story.read)playPage(0)
 else if(!story.arrived&&state.f.region==='독도')playPage(1)

}
function setupCover(){
 $('wait').hidden=true;$('home').onclick=coverShow;$('start').onclick=begin;$('team').onclick=roster
 $('help').onclick=()=>{
  show('탐험 길잡이','compact')
  add('p','하늘이의 그림을 완성할 독도 사진을 찍어 주세요. 편지(L)에서 목표를 확인하고 이야기를 다시 볼 수 있어요. 탐험 메뉴(X)의 추억 앨범에서 번외 이야기와 여는 방법을 확인해요.')
  add('p','우산몬을 누르면 관찰할 수 있어요. 사진을 찍고 인사하기를 눌러 보세요. 친구가 다가오면 동행을 제안할 수 있어요. 도장을 여섯 개 모으면 기념 엽서가 열려요.')
  add('p','X 탐험 메뉴  ·  U 소리 설정  ·  C 주변 우산몬  ·  F 도감  ·  J 도장  ·  K 공부 수첩  ·  P 여행 사진  ·  M 지도  ·  G 이동 칸 보기  ·  V 낮과 밤  ·  Esc 닫기')
  add('p','왼쪽 위 ‘목표’(O)를 누르면 지금 할 일과 다음 할 일이 보이고, 목표를 누르면 그곳까지 데려다줘요. 미니맵을 누르면 길 찾기 지도가 열려요. (조사) 지점을 살핀 뒤 ‘경치 보기’로 풍경을 감상할 수 있어요.')
  add('p','이동 지점은 바닥의 금빛 고리(포탈)예요. 걸어 들어가면 이동 안내가 열려요. 전망·지형도·잠수 같은 관찰 화면에서는 왼쪽 위 ‘나가기’나 Esc로 걷던 곳에 돌아가요.')
  add('p','공부 수첩(K)에는 독도 공부 8쪽, 확인 문제, 지명 사전, 배움의 기록이 있어요. 탐험 도중 언제든 펼쳐 봐요.')
  add('small','우산몬은 김 박사님의 ‘우산 관찰 카메라’로 본 울릉도·독도(옛 이름 우산)의 실제 생물이에요. 말과 표정은 게임 속 상상이고, 게임에 나오는 위치는 실제 서식 기록과 다를 수 있어요.')
  add('p','도동항에서 출발해요. 방향키를 짧게 누르면 한 칸씩, 길게 누르면 계속 걸어요. 길을 누르면 모퉁이를 돌아 그곳까지 가요. G를 누르면 걸을 수 있는 칸이 보여요. 사람을 누르면 이야기를 들을 수 있어요.')
  add('p','화살표나 배가 그려진 지명표를 누르면 그곳으로 걸어가요. 돋보기 표시는 관찰할 곳이에요. 가까이 가서 스페이스 키를 눌러도 돼요.')
  add('p','장소 이동에서 100곳을 찾아보세요. 독도에서는 동도 부두를 걷고, 다른 지형은 관찰 화면에서 살펴봐요.')
  add('p','왼쪽 위 미니맵의 빨간 점이 내 위치예요. 시야 조절을 열고 왼쪽으로 밀면 넓게, 오른쪽으로 밀면 가깝게 보여요.')
  add('small','메뉴에서 타이틀을 누르면 이 화면으로 돌아와요. 도장 메뉴에서는 탐험 기록을 내보낼 수 있어요.')
  button(hasStarted?'탐험 계속하기':'탐험 시작',begin)
  button('공부 수첩 펼치기',()=>studyBook(),'plain')
  button('처음부터 다시 하기',restartAsk,'plain')
 }
 $('change').onclick=()=>{altArt=!altArt;if(sound)score.sfx('toggle');coverPaint()}
 $('fresh').onclick=()=>{if(hasStarted)restartAsk()}
 coverShow()
}
function cardPaint(){
 if(!activeCard)return
 const {cv,options}=activeCard
 const r=drawCard(cv.getContext('2d'),{...options,shown:activeCard.shown,bob:activeCard.bob,tall:innerWidth<720&&innerHeight>innerWidth})
 panel.style.width=Math.floor(Math.min(innerWidth*.96,1080,innerHeight*.86*r.width/r.height))+'px'
 locate($('close'),r.close,r.width,r.height);activeCard.box=r
}
function card(options,fn){
 show(options.name,'conversation')
 const cv=add('canvas'),go=button(options.action,fn,'')
 go.id='next';go.setAttribute('aria-label',[options.name,options.meta,options.text,options.action].join('. '))
 // v3.20 1.8 아래 대화 상자: 글자가 한 자씩 나오고, 처음 누르면 끝까지 보이고 다시 누르면 넘어간다
 const length=options.text.length
 function advance(){
  if(activeCard?.cv!==cv)return
  if(activeCard.shown<length){activeCard.shown=length;cardPaint();return}
  if(sound)score.sfx('next');return fn()
 }
 go.onclick=advance
 activeCard={cv,options,age:0,shown:quietText?length:1,bob:0,fn:advance,go};cardPaint();go.focus({preventScroll:true})
}
function talk(p,i=0){
 if(!i){p.d=faceDir(state.me.x-p.x,state.me.y-p.y);state.me.d=faceDir(p.x-state.me.x,p.y-state.me.y);p.moving=state.me.moving=false;p.step=state.me.step=0}
 if(sound&&!i)score.sfx('talk');const script=DATA.lines[p.actor];if(!script)return
 if(!i){record.talked??={};if(!record.talked[p.actor]){record.talked[p.actor]=true;remember()}}
 const more=i+1<script.length
 card({name:DATA.names[p.actor],meta:state.f.title+'   ·   '+(i+1)+' / '+script.length,portrait:images['c'+p.actor],text:script[i],action:more?'다음':'대화 마치기'},more?()=>talk(p,i+1):()=>{closePanel();note(DATA.names[p.actor]+' · 대화를 마쳤다!');if(state.id==='lab'&&p.actor===2)unlockMoments(['loupe'])})
}
function npcAt(x,y){
 const r=1.5*state.f.height/state.f.width
 return state.people.filter(p=>{
  const s=actorHeight(state.f,p.y)
  return p.actor!==actor&&Math.abs(x-p.x)<s*.30*r&&y<=p.y&&y>=p.y-s*.93
 }).sort((a,b)=>b.y-a.y)[0]
}
// v3.20 칸 이동 장면은 칸 크기에 맞춰 ‘가까이’의 기준을 넓힌다(64칸 73, 128칸 102)
// v3.24 컷씬·풍경 사진·도착 카드·동행 배경에는 예전 고화질 풍경 그림(scene_<id>)을 쓴다
// 건물 내부(실내·여객선 26곳)는 1.9 실내 그림을 그대로 쓴다
function sceneArt(k){return FIELDS[k]&&FIELDS[k].type!=='room'&&DATA.imgs['scene_'+k]?'scene_'+k:k}
function reach(){return state?.tile?Math.max(73,state.tile*.8):73}
// v3.21 1.9.1: 건물·가구 그림 영역(fields hits)을 누르면 그 지점으로 간다
function roomSpot(x,y){
 const box=state.f.hits?.find(([i,a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h)
 return box?box[0]:-1
}
function nearby(){
 const [i,d]=state.nearest()
 let person,limit=Math.min(state.tile?Math.max(99,state.tile*1.15):99,d)
 for(const p of state.people){
  const dist=Math.hypot(p.x-state.me.x,p.y-state.me.y)
  if(p.actor!==actor&&dist<limit){person=p;limit=dist}
 }
 let animal
 for(const a of state.animals||[]){
  let dist=Math.hypot(a.x-state.me.x,a.y-state.me.y)
  if(walkField()){const [u,v]=meetSpot(a);dist=Math.min(dist,Math.hypot(u-state.me.x,v-state.me.y)+12)}
  if(dist<limit){limit=dist;animal=a}
 }
 return [i,d,person,animal]
}

let fieldMix=null,fieldClock=0,footDistance=0,footLast=null
function play(name){if(sound)score.localEffect(name)}
function updateEnvironment(force=false){
 if(!state||document.hidden)return
 let a=titleOpen?habitat('cover',{type:'cover'},{x:0,y:0}):habitat(state.id,state.f,state.me)
 if(!fieldMix||fieldMix.song!==a.song||force)score.music(sound?a.song:null)
 fieldMix=a
 if(sound)score.followField(a)
}
function audio(){
 if(sound)score.unlock()
 updateEnvironment(true)
 $('sound').textContent=sound?'소리 ♫':'소리 끔'
 $('sound').title='소리 설정 (U)'
 $('sound').setAttribute('aria-label','소리 설정 · '+(sound?'켜짐':'꺼짐'))
 $('listen').textContent=sound?(score.currentMusic()?'♫ 소리 설정':'♫ 음악 듣기'):'♫ 소리 켜기'
}
function walkSound(){
 if(!state)return
 const p=state.me
 if(sound&&fieldMix&&!['chart','lens','dive'].includes(state.f.type)&&footLast?.id===state.id){
  const step=Math.hypot(footLast.x-p.x,footLast.y-p.y)
  if(step<46&&step>0)footDistance+=step
  if(footDistance>=Math.max(42,actorHeight(state.f,p.y)*.59)){footDistance=0;score.footstep(fieldMix.surface)}
 }else footDistance=0
 footLast={id:state.id,x:p.x,y:p.y}
}
function mixer(){
 show('소리 설정','observation mixer')
 const top=add('div','','listening')
 top.append(el('small',titleOpen?'타이틀':state.f.region+'  ·  '+state.f.title),el('b','♫  '+score.trackName(fieldMix.song)))
 const mode=button('',()=>{sound=!sound;score.setOn(sound);audio();remember();refresh()},'plain')
 const channels=[]
 for(const [bus,label] of [['music','배경음악'],['amb','자연과 발소리'],['sfx','대화와 효과음']]){
  const row=add('label','','volume'),text=el('b',label),range=el('input'),value=el('span')
  range.type='range';range.min=0;range.max=100;range.step=1;range.setAttribute('aria-label',label)
  row.append(text,range,value);channels.push({bus,range,value})
  range.oninput=()=>{score.setVolume(bus,+range.value/100);value.textContent=range.value+'%'}
 }
 function refresh(){
  mode.textContent=sound?'전체 소리 켜짐　·　음소거':'전체 소리 꺼짐　·　소리 켜기'
  mode.setAttribute('aria-pressed',String(sound))
  for(const {bus,range,value} of channels){range.disabled=!sound;range.value=Math.round(score.audioPrefs()[bus]*100);value.textContent=range.value+'%'}
 }
 refresh()
 add('p','물가나 숲에 다가갈수록 주변 소리가 커져요. 자연의 소리에 집중하려면 배경음악을 0%로 내려 보세요.','fact')
 const act=add('div','','actions')
 addAct(act,'기본 음량',()=>{for(const [k,v] of Object.entries({music:.46,amb:.74,sfx:.48}))score.setVolume(k,v);refresh()})
 addAct(act,'완료',()=>{closePanel();audio()},true)
}
function el(tag,txt='',cls=''){let e=document.createElement(tag);e.className=cls;e.textContent=txt;return e}
function add(tag,txt,cls){let e=el(tag,txt,cls);content.append(e);return e}
function button(txt,fn,cls='action'){let b=add('button',txt,cls);b.onclick=fn;return b}
function halt(){keys.clear();axis=[0,0];touch=null}
function resetCard(){companion=null;greeting=null;activeCard=null;panel.style.width='';for(let k of ['left','top','width','height'])$('close').style[k]=''}
function show(title,cls=''){storyToken++;movie=null;viewPanel(false);halt();resetCard();state.cancel();panel.className=cls;$('heading').textContent=title;content.replaceChildren();if(!panel.open)panel.showModal();panel.scrollTop=0}
function closePanel(){storyToken++;movie=null;resetCard();if(transit){pinned=0;clearTimeout(transit);transit=null}panel.close();halt()}
$('close').onclick=closePanel
panel.oncancel=e=>{e.preventDefault();if(movie)endMovie();else closePanel()}
function obj(s){const k=s.charCodeAt(s.length-1)-44032;return k>=0&&k<11172&&k%28?'을':'를'}
function note(txt){clearTimeout(toastTimer);$('toast').textContent=txt;toastTimer=setTimeout(()=>$('toast').textContent='',2900)}
function face(c,i){const a=c.getContext('2d');a.clearRect(0,0,c.width,c.height);a.imageSmoothingEnabled=false;a.drawImage(images['c'+i],0,0,192,192,0,0,c.width,c.height)}
function select(i){actor=i===1?1:0;state.me.actor=actor;$('who').textContent=DATA.names[actor];face($('icon'),actor);closePanel();remember();if(!titleOpen)note(DATA.names[actor]+' 선택 완료!')}
function roster(){show('탐험대원 선택','pickScreen');let box=add('div','','cast');DATA.names.slice(0,2).forEach((s,i)=>{let btn=el('button','',i===actor?'chosen':''),c=el('canvas');c.width=c.height=192;face(c,i);btn.append(c,s,el('small',i===actor?'지금 활동 중':'선택하기'));btn.onclick=()=>select(i);box.append(btn)})}
const total=Object.values(FIELDS).reduce((s,f)=>s+f.points.length,0),visits=new Set(),previous=[]
const modes={land:'울릉도',pier:'독도',room:'실내·선박',dive:'가상 잠수',lens:'가상 관찰',chart:'지형도'}
const group=f=>f.type==='room'?2:f.type==='dive'?3:f.region==='울릉도'?0:1
record.found.forEach(k=>found.add(k));record.visits.forEach(k=>visits.add(k))
const save=remember
let seq=0,busy=false
function load(id){
 if(images[id])return Promise.resolve(images[id])
 return new Promise((ok,fail)=>{let a=new Image();a.onload=()=>{images[id]=a;ok(a)};a.onerror=fail;a.src=DATA.imgs[id]})
}
// v3.10 장소에 들어서면 화면 가운데에 장소 이름이 천천히 나타났다가 사라진다
let placeTimer=null
function placeCard(){
 const box=$('placeCard');if(!box?.classList||titleOpen||!state)return
 // v3.28 넓은 화면에서는 1.10의 위쪽 지명 표지판이 뜨므로 가운데 글씨는 좁은 화면에서만
 if(!quietText&&innerWidth>660&&innerHeight>360)return
 const f=state.f,kind=f.virtual?'가상 탐사':{lens:'원경 관찰',chart:'지형도',dive:'바닷속 관찰',room:'실내'}[f.type]||''
 $('placeRegion').textContent=f.region+(kind?'  ·  '+kind:'');$('placeTitle').textContent=f.title
 box.hidden=false;box.classList.remove('show');void box.offsetWidth;box.classList.add('show')
 clearTimeout(placeTimer);placeTimer=setTimeout(()=>{box.classList.remove('show');box.hidden=true},3400)
}
// v3.25 장면 전환(포켓몬처럼): 화면이 검게 닫혔다 열린다. 건물에 들어갈 때는 문이 열리고 안으로 걸어 들어가며,
// 건물에서 나오면 문이 열린 채로 한 칸 걸어 나온 뒤 문이 닫힌다. 움직임 줄이기 설정이면 바로 바뀐다.
function fader(on,ms){
 const d=$('fader');if(!d||!d.classList||quietText)return Promise.resolve()
 d.style.transitionDuration=ms+'ms';d.classList.toggle('on',on)
 return new Promise(r=>setTimeout(r,ms))
}
function animate(ms,fn){
 if(quietText||typeof performance==='undefined'){fn(1);return Promise.resolve()}
 return new Promise(res=>{const t0=performance.now()
  const step=()=>{const k=Math.min(1,(performance.now()-t0)/ms);fn(k);try{paint()}catch{};k<1?requestAnimationFrame(step):res()}
  requestAnimationFrame(step)})
}
function doorRect(f,i){const h=f.hits?.find(b=>b[0]===i);if(h)return h.slice(1);const p=f.points[i];return [p[0]-40,p[1]-170,80,132]}
const outdoorWalk=f=>f?.walk&&f.type!=='room'
async function doorIn(i){
 const f=state.f,me=state.me,p=f.points[i]
 if(Math.abs(me.x-p[0])+Math.abs(me.y-p[1])>f.tile*1.6)return false
 state.doorFx={rect:doorRect(f,i),open:0,fade:1};me.d=3;me.moving=false
 if(sound)score.doorSound(true)
 await animate(240,k=>state.doorFx.open=k)
 const y0=me.y;me.moving=true
 await animate(320,k=>{me.y=y0-k*f.tile*.75;state.doorFx.fade=1-k})
 me.moving=false;return true
}
function doorOutPrepare(i){
 const f=state.f,me=state.me
 state.doorFx={rect:doorRect(f,i),open:1,fade:0,y1:me.y};me.y-=f.tile*.75;me.d=0
}
async function doorOut(){
 const fx=state.doorFx,me=state.me,f=state.f;if(!fx)return
 me.moving=true;const y0=me.y
 await animate(320,k=>{me.y=y0+(fx.y1-y0)*k;fx.fade=k})
 me.y=fx.y1;me.moving=false
 if(sound)score.doorSound(false)
 await animate(220,k=>fx.open=1-k)
 state.doorFx=null
}
async function setScene(id,from='',back=false){
 const ticket=++seq
 closePanel();busy=true
 const before=state?.id,enterAt=state&&!back&&outdoorWalk(state.f)&&FIELDS[id]?.type==='room'?state.f.points.findIndex(p=>p[4]===id):-1
 if(enterAt>=0)await doorIn(enterAt)
 const cover=!!state&&!titleOpen&&!wantsCard(id,state?.id,back)
 if(cover)await fader(true,200)
 if(ticket!==seq){busy=false;return}
 // v3.24 사진·동행 배경용 고화질 풍경을 미리 받아 둔다(관찰 카드가 바로 그 그림으로 뜨게)
 {const sk=sceneArt(id);if(sk!==id&&!images[sk])loadFree(DATA.imgs[sk]).then(a=>images[sk]=a).catch(()=>{})}
 // v3.11 명소 22곳은 도착 카드(풀샷·틈새 지식)를 보여 주며 지도를 준비한다. 카드가 끝나거나 ‘바로 가기’ 뒤, 지도가 준비되면 한 번만 들어간다.
 const card=wantsCard(id,state?.id,back),shown=card?openArrival(id):null
 try{await load(id);arrivalReady();if(shown)await shown}catch(e){closeArrival();fader(false,0);if(state)state.doorFx=null;if(ticket===seq){busy=false;note('장면을 불러오지 못했어요. 다시 시도해 주세요.')}return}
 closeArrival()
 if(ticket!==seq)return
 if(state&&!back){previous.push([state.id,state.me.x,state.me.y]);if(previous.length>100)previous.shift()}
 for(const k in images)if(k!=='dodong'&&FIELDS[k]&&k!==id&&k!==state?.id)delete images[k]
 state=world(id,FIELDS[id],actor)
 const entry=state.gates.owner[state.f.points.findIndex(p=>p[4]===from)]
 let p=back||(!['lens','chart','dive'].includes(state.f.type)&&entry&&[entry.x,entry.y])
 if(p&&Number.isFinite(p[0])&&Number.isFinite(p[1])){let [x,y]=state.grid.nearby(p[0],p[1]);Object.assign(state.me,{x,y})}
 state.entry=clock
 // v3.28 1.10: 실내 아래쪽 출구(928)로 들어오면 매트 한 칸 위에서 위를 보고 선다
 if(!back&&state.f.type==='room'&&p&&p[1]===928)Object.assign(state.me,{x:736,y:800,d:3})
 const exitAt=!back&&FIELDS[before]?.type==='room'&&outdoorWalk(state.f)?state.f.points.findIndex(p=>p[4]===before):-1
 if(exitAt>=0&&entry)doorOutPrepare(exitAt)
 visits.add(id);let reward=awardBadges()
 $('localMap').setAttribute('aria-label',state.f.region+' '+state.f.title+' · 길 찾기 (G)')
 $('back').disabled=!previous.length;updateExit();updateObsZoom()
 if(previous.length||Array.isArray(back)&&!titleOpen)note(state.f.title+'에 도착했다!'+(state.f.virtual?'  ·  가상 탐사: 실제로는 일반인이 들어갈 수 없는 곳이에요':'')+(reward?'  '+reward:''))
 else note(reward||(id==='dokdo'?'부두를 걸어 보고, 수첩에서 동도와 서도의 지형도를 열어 보세요.':id==='dodong'?'왼쪽 위 미니맵을 누르고 승선장을 고르면 독도행 배까지 걸어가요.':state.f.type==='chart'?'지명을 누르면 관찰할 수 있어요. 북쪽이 위예요.':['lens','dive'].includes(state.f.type)?'관찰용 화면이에요. 원을 움직여 표시를 살펴보세요.':state.f.desc.split('. ')[0].replace(/\.$/,'')+'.'))
 resize();paint()
 if(cover)await fader(false,260)
 if(state.doorFx&&ticket===seq)await doorOut()
 if(ticket!==seq)return
 busy=false;audio();paint();if(!card)placeCard()
 if(pinned&&SITES[id]?.some(x=>x[0]===pinned))note(facts(pinned).name+' · 노란 원을 찾아보세요. 메뉴의 주변 관찰로도 만날 수 있어요.')
 else pinned=0
 if(!titleOpen&&story.read&&!story.arrived&&state.f.region==='독도')playPage(1)
 if(!titleOpen)arrivalMoments(id,from,back)
 if(!titleOpen)sagaArrive(id)
}
function goBack(){if(!busy&&previous.length){let [id,x,y]=previous.pop();setScene(id,'',[x,y])}}
// v3.02 관찰 화면(원경 관찰·지형도·가상 잠수)에서 걷는 장면으로 나가기: 지나온 걷는 장면이 있으면 그 자리로, 없으면 이 장면에서 이어지는 걷는 장면으로
const walkable=id=>['land','room','pier'].includes(FIELDS[id]?.type)
function exitTarget(){
 const k=previous.map(p=>p[0]).findLastIndex(walkable)
 if(k>=0)return {id:previous[k][0],k}
 const p=state.f.points.find(p=>p[4]&&walkable(p[4]))
 return p?{id:p[4],k:-1}:null
}
function exitView(){
 if(busy||walkable(state.id))return
 const t=exitTarget();if(!t)return goBack()
 if(t.k>=0){previous.length=t.k+1;goBack()}else move(t.id,true)
}
function updateExit(){
 const show=!walkable(state.id)&&!!exitTarget(),b=$('exitView')
 b.hidden=!show
 if(show)b.textContent='← 나가기 · '+FIELDS[exitTarget().id].title
}
function move(id,link=false){
 if(id===state.id)return closePanel()
 if(['dodong','cabin','deck'].includes(state.id)&&id==='dokdo'||state.id==='dokdo'&&id==='dodong')return ferry(id)
 return setScene(id,link?state.id:'')
}
function ferry(dest){
 if(stormBlocks(dest))return
 let out=dest==='dokdo'
 show(out?'독도로 출항':'울릉도로 귀항','compact')
 add('small',out?'울릉도에서 동남쪽으로':'독도에서 북서쪽으로')
 let r=add('div','','route')
 r.innerHTML='<b>도동항</b><svg class="ship '+(out?'':'rev')+'" width="42" height="35" viewBox="0 0 42 35"><path fill="#ffc15b" d="M13 5h9v8h-9z"/><path fill="white" d="M6 12h26v7h9l-9 10H7L1 19h5z"/><path fill="#33709a" d="M10 14h4v4h-4zm7 0h4v4h-4zm7 0h4v4h-4z"/></svg><b>동도 부두</b>'
 add('p','울릉도와 독도 사이의 거리는 87.4km예요.');play('ferry-horn-short')
 transit=setTimeout(()=>{transit=null;setScene(dest,state.id)},2000)
}
const fieldScene=()=>['land','room','pier'].includes(state.f.type)
// v3.11 관찰 화면 확대: 처음은 전체 모습, 누른 곳을 중심으로 확대, ＋/－, 전체 보기로 복귀
const obsScene=()=>['lens','chart','dive'].includes(state.f.type)
function updateObsZoom(){const b=$('obsZoom');if(!b)return;b.hidden=!obsScene();const z=state.obsZoom||1;$('ozAll').disabled=z<=1;$('ozOut').disabled=z<=1;$('ozIn').disabled=z>=3.5}
function obsZoomTo(z,at){
 state.obsZoom=Math.max(1,Math.min(3.5,z))
 if(at){const [x,y]=state.grid.nearby(at[0],at[1]);Object.assign(state.me,{x,y})}
 updateObsZoom()
}
function inspect(i){
 let [x,y,name,desc,dest,verb]=state.f.points[i],key=state.id+":"+i
 const earned=state.f.expansion===2&&!dest&&!discoveries(state.id);found.add(key);save();let meta=state.f.title+'  ·  기록 '+found.size+' / '+total
 if(earned){
 const ids=Object.keys(FIELDS).filter(id=>FIELDS[id].expansion===2)
 const section=ids.filter(id=>FIELDS[id].topic===state.f.topic)
 const n=section.filter(discoveries).length
 meta='★ '+(ids.every(discoveries)?'새 장소 35곳 관찰 완료!':topics[state.f.topic]+'　'+n+' / '+section.length+(n===section.length?'　관찰 완료!':'　별을 받았어요.'))
 }
 card({name,meta:dest?meta:'✓ 조사 완료  ·  '+meta,text:desc,action:dest?verb:'조사 마치기'},dest?()=>move(dest,true):()=>{closePanel();note(name+obj(name)+' 조사했다!');unlockMoments([key==='post:2'&&'mail',key==='bongnae:1'&&'spray'])})
 if(!dest&&scenic(i)){const row=el('div','','actions extra');addAct(row,'🔭 경치 보기',()=>viewpoint(i),true);$('content').append(row,activeCard.go)}
}
// v3.10 출입구(독도 탐험대 1.7): 같은 입구를 쓰는 곳은 도착한 뒤 한 번만 목록으로 보여 준다
function enterGate(i){
 const g=state.gates.owner[i]
 if(g.choices.length===1)return inspect(i)
 show(g.name,'compact gateMenu')
 add('small',state.f.title+'에서 어디로 갈까요?')
 const box=add('div','','gateList')
 for(const j of g.choices){
  const [, ,name,,dest]=state.f.points[j],b=el('button')
  b.append(el('span',name),el('small',visits.has(dest)?'다시 가기  ›':'이동  ›'))
  b.onclick=()=>inspect(j);box.append(b)
 }
 button('여기 머물기',closePanel,'plain')
}
function visit(i,direct=false){
 closePanel()
 const {x,y}=state.gates.owner[i]
 const arrive=()=>direct?inspect(i):enterGate(i)
 if(Math.hypot(x-state.me.x,y-state.me.y)<61)return arrive()
 state.go(x,y,arrive)
}
// v3.03 우산몬이 물 위·바위처럼 걸을 수 없는 곳에 있으면 가장 가까운 길 위 자리(만남 자리)까지 가서 관찰해요
const walkField=()=>['land','pier','room'].includes(state.f.type)
const meetCache=new Map()
function meetSpot(a){
 const k=state.id+':'+a.n,c=meetCache.get(k)
 if(c&&Math.hypot(c.x-a.x,c.y-a.y)<40)return c.at
 const at=state.grid.ok(a.x,a.y)?[a.x,a.y]:state.grid.nearby(a.x,a.y)
 meetCache.set(k,{x:a.x,y:a.y,at});return at
}
function use(){if(panel.open)return;let [i,d,p,a]=nearby();if(a)observe(a.n);else if(p)talk(p);else if(d<reach())enterGate(i);else if(record.buddy&&state.follow)meetBuddy();else if(SITES[state.id])creatureList();else journal()}
function switchMarkers(){
 markers=(markers+1)%3
 note(['표시 숨김','가까운 지점 위주로 표시','주변 안내 넓게 보기'][markers])
}
function journal(){
 const f=state.f;show(f.title+' 탐험 수첩','compact')
 button(memoryLabel(),memoryHub,'plain')
 add('small','전체 기록　'+found.size+' / '+total);add('div','','stamp').innerHTML='<i style="width:'+found.size/total*100+'%"></i>'
 add('p',f.desc);add('small','항목을 누르면 해당 지점까지 자동으로 이동해요.')
 let box=add('div','','stations');f.points.forEach((p,i)=>{let b=el('button',p[2]);b.append(el('b',p[4]?'이동하기':found.has(state.id+":"+i)?'✓ 조사 완료':'조사하기'));b.onclick=()=>visit(i,true);box.append(b)})
 if(f.expansion===2)button(topics[f.topic]+' 관찰 목록',()=>atlas(4,f.topic))
 button('독도 전도 열기',chart)
 button('공부 수첩 · 독도 공부와 확인 문제',()=>studyBook(),'plain')
 button(['가까운 지점 표시','주변 안내 넓게 보기','표시 숨기기'][markers],()=>{switchMarkers();closePanel()},'plain')
}
function chart(){
 show('독도 전도')
 let polys=Object.values(COAST.polygons).map(p=>'<polygon points="'+p.join(' ')+'"/>').join('')
 let sites=[['daehanbong','대한봉',800,1515],['tanggeon','탕건봉',640,1030],['mul-gol','물골',485,1175],['residents','어업인 숙소',715,1880],['usanbong','우산봉',1880,1270],['lighthouse','독도등대',1890,2060],['dongdo-dock','동도 부두',1095,2145],['dongnimmun','독립문바위',1995,1670],['cheonjang','천장굴',1920,1963]]
 let lab=sites.map(([k,label,x,y])=>{let [a,b]=COAST.sites[k];return '<path d="M'+a+' '+b+'L'+x+' '+(y-14)+'" fill="none" stroke="#334853" stroke-width="4"/><circle cx="'+a+'" cy="'+b+'" r="13" fill="#66f3d9" stroke="#163741" stroke-width="4"/><text x="'+x+'" y="'+y+'">'+label+'</text>'}).join('')
 let s=add('div');s.innerHTML='<svg viewBox="270 260 2020 2010" class="ocean" role="img" aria-label="북쪽이 위인 독도 지명 약도"><g fill="#5ea9ac" stroke="#7ed7ce" stroke-width="44" stroke-linejoin="round">'+polys+'</g><g stroke="#776945" stroke-width="5" fill="#a7bc71" stroke-linejoin="round">'+polys+'</g><g stroke="#fff8da" stroke-width="11" paint-order="stroke" font-size="57" text-anchor="middle" fill="#193848" font-weight="bold">'+lab+'<text x="984" y="865" font-size="85">서도</text><text x="1690" y="1095" font-size="85">동도</text><text x="1950" y="490">↑ 북</text><text x="1380" y="458">큰가제바위</text><text x="1450" y="595">작은가제바위</text><text x="1440" y="1180">삼형제굴바위</text><text x="1350" y="1465" font-size="46">촛대바위</text></g><path d="M850 420H1200M945 510L1260 575M1350 1528V1485M1366 1270L1420 1200" stroke="#25434c" stroke-width="4"/></svg>'
 add('p','서도의 대한봉은 168.5m, 동도의 우산봉은 98.6m예요. 두 섬의 해안 사이 가장 가까운 거리는 151m예요.')
 add('small','동북아역사재단 지형도에서 주요 해안선을 따서 단순화했어요. 작은 부속 도서와 시설 일부는 생략했어요.');button('장소 목록',atlas)
}
const topics=['마을과 항구','섬마을 학교','상점가','해안 관찰','바닷속']
const discoveries=id=>FIELDS[id].points.some((p,i)=>!p[4]&&found.has(id+':'+i))
function atlas(tab=group(state.f),topic=-1){
 if(typeof tab!=='number')tab=group(state.f)
 const entries=Object.entries(FIELDS)
 const inTab=(f,i)=>i===4?f.expansion===2:group(f)===i
 show('탐험 지도　'+visits.size+' / '+entries.length,'atlasScreen')
 let tabs=add('div','','tabs')
 ;['울릉도','독도','실내·선박','바닷속','새 장소'].forEach((label,i)=>{
 const n=entries.filter(([,f])=>inTab(f,i)).length
 let b=el('button',label+' '+n,tab===i?'chosen':'');b.onclick=()=>atlas(i);tabs.append(b)
 })
 let link=el('button','독도 전도 ↗');link.onclick=chart;tabs.append(link)
 const finder=add('div','','finder'),query=el('input'),left=el('button','미방문만')
 query.type='search';query.placeholder='장소 또는 우산몬 이름 검색';query.autocomplete='off'
 finder.append(query,left)
 const selectors=add('div','','selectors')
 const hint=add('small','','hint')
 const box=add('div','','cards')
 let unseen=false
 if(tab===4){
 ;['전체',...topics].forEach((label,k)=>{
 const members=entries.filter(([,f])=>inTab(f,4)&&(k===0||f.topic===k-1))
 const done=members.filter(([id])=>discoveries(id)).length
 let b=el('button',label+' '+done+'/'+members.length,topic===k-1?'active':'')
 b.onclick=()=>{topic=k-1;query.value='';draw()};selectors.append(b)
 })
 }
 function draw(){
  const norm=t=>t.normalize('NFC').replace(/\s|·/g,'')
  const needle=norm(query.value)
  box.replaceChildren()
  selectors.style.display=tab===4&&!needle?'flex':'none'
  Array.from(selectors.children).forEach((b,i)=>b.className=i===topic+1?'active':'')
  left.className=unseen?'active':''
  left.textContent=unseen?'✓ 미방문만':'미방문만'
  const matches=entries.filter(([id,f])=>(!unseen||!visits.has(id))&&(needle?norm(f.title+f.region+(SITES[id]||[]).map(([n])=>facts(n).name).join(' ')).includes(needle):inTab(f,tab)&&(tab!==4||topic<0||f.topic===topic)))
  hint.textContent=needle?'전체 검색 결과 '+matches.length+'곳':tab===4?'각 장소에서 민트색 표시를 하나 이상 조사하면 별을 받아요.':'✓ 방문한 곳　 ★ 관찰한 곳　 ·　 그림을 누르면 이동해요.'
  if(!matches.length)box.append(el('p',needle?'조건에 맞는 곳이 없어요. 검색어를 바꿔 보세요.':'이 목록의 모든 곳을 방문했어요!'))
  for(let [id,f] of matches){
   let b=el('button','',id===state.id?'chosen':''),img=el('img')
   img.src=DATA.thumbs[id];img.alt='';img.loading='lazy'
   let n=f.points.filter((_,i)=>found.has(id+':'+i)).length
   b.append(img,el('b',(discoveries(id)?'★ ':visits.has(id)?'✓ ':'')+f.title),el('small',(id===state.id?'현재 위치':f.virtual?'가상 탐사':modes[f.type])+'　·　기록 '+n+' / '+f.points.length))
   b.onclick=()=>move(id)
   box.append(b)
  }
 }
 query.oninput=draw;left.onclick=()=>{unseen=!unseen;draw()};draw()
 add('p','섬의 특징을 살리고 장소 사이 거리를 줄였어요. 학교와 상점은 상상으로 꾸민 곳이에요. 실제 출입과 이동 경로는 현장 안내를 따라 주세요.')
}
let folded=false
function fieldMenu(){
 if(folded){foldScreen();return}
 if(sound)score.sfx('toggle')
 show(state.f.title+'  ·  탐험 메뉴','deckMenu')
 const box=add('div','','deckGrid')
 const keys=[['guide','장소 수첩'],['atlas','전체 지도'],['dex','우산몬 도감'],['quest','탐험 도장'],['pick','대원 선택'],['letterBtn','편지'],['around','주변 관찰'],['snap','사진 찍기'],['zoom','시야 조절'],['night',record.night?'낮으로':'밤으로'],['sound','소리 설정'],['full','전체 화면'],['back','이전 장소'],['home','타이틀']]
 for(const [id,label] of keys){
  // v3.28 1.10: 톱니 아이콘 단추와 진행도 표시
  const idx=keys.findIndex(x=>x[0]===id)
  const btn=el('button','','gearButton');btn.setAttribute('aria-label',label)
  let ico=el('span','','gear g'+idx);ico.setAttribute('aria-hidden','true')
  const name=el('span',label)
  btn.append(ico,name)
  const hint=[found.size+' / '+total,visits.size+' / 100',count(record.album)+' / 100',record.stamps.length+' / 6',DATA.names[actor],story.read?'다시 보기':'첫 이야기',(SITES[state.id]||[]).length+'종','기념사진'][idx]
  if(hint)name.append(el('small',hint))
  btn.disabled=!!$(id).disabled
  btn.onclick=()=>{if(sound)score.sfx('select');deckIndex=idx;closePanel();$(id).onclick()}
  box.append(btn)
 }
 // v3.20 우리 기능(목표·길 찾기·공부 수첩·추억 앨범·이동 칸)도 같은 메뉴에서
 const more=add('div','','deckGrid more')
 for(const [label,fn] of [['지금 할 일 목록',goalBook],['길 찾기 지도',localMap],['공부 수첩',()=>studyBook()],['추억 앨범  ·  Y',memoryHub],['이동 칸 '+(guideTiles?'숨기기':'보기')+'  ·  G',toggleLanes],['화면 숨기기  ·  T',foldScreen]]){
  const btn=el('button',label);btn.onclick=()=>{closePanel();fn()};more.append(btn)
 }
 if(box.children[deckIndex]?.disabled)deckIndex=0
 box.children[deckIndex]?.focus?.({preventScroll:true})
}
function foldScreen(){
 viewPanel(false);folded=!folded
 $('main').className=folded?'quiet':''
 $('hud').textContent='메뉴'
 $('hud').title=folded?'화면 메뉴 보기 (T)':'탐험 메뉴 (X)'
 $('hud').setAttribute('aria-label',$('hud').title)
 if(!busy)paint()
}
async function immersive(){
 const root=document.documentElement
 try{
  if(document.fullscreenElement||document.webkitFullscreenElement){
   await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
  }else if(root.requestFullscreen||root.webkitRequestFullscreen){
   await (root.requestFullscreen||root.webkitRequestFullscreen).call(root)
  }else note('이 기기에서는 화면 숨기기를 사용해 주세요.')
 }catch{note('브라우저에서 전체 화면을 허용해 주세요. PC에서는 F11도 사용할 수 있어요.')}
}
function resize(){
 coverPaint();cardPaint();filmPaint(true)
 if(!state)return
 const w=innerWidth,h=innerHeight
 const d=Math.min(typeof devicePixelRatio==='number'?devicePixelRatio:1,2,Math.sqrt(2950000/(w*h)))
 const cw=Math.max(1,Math.round(w*d)),ch=Math.max(1,Math.round(h*d))
 if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
 state.density=d
 state.snapCamera=true
 if(!busy&&images[state.id])paint()
}
function hitMonster(x,y){
 const reach=Math.max(35,22*(state.density||1)/(state.camera?.z||1))
 if(state.follow&&state.buddy&&Math.hypot((x-state.follow.x)*state.f.width/(state.f.height*1.5),y-state.follow.y+state.follow.size*.45)<reach)return {n:state.buddy,partner:true}
 let r=state.f.height/state.f.width*1.5
 return (state.animals||[]).map(p=>[p,Math.hypot((x-p.x)/r,y-p.y+p.size*.43)]).filter(([p,d])=>d<Math.max(reach,p.size*.65)).sort((a,b)=>a[1]-b[1])[0]?.[0]
}
function viewPanel(open){
 $('distance').hidden=!open;$('zoom').setAttribute('aria-expanded',String(open))
}
function setView(value,persist=true){
 const n=Math.round(Math.min(100,Math.max(0,Number.isFinite(+value)?+value:50)))
 zoom=n<=50?n/50:1+(n-50)/80
 $('viewRange').value=String(n)
 $('viewRange').setAttribute('aria-valuetext',n===50?'기본 시야':n<50?'넓게 '+(50-n):'가깝게 '+(n-50))
 if(persist)try{localStorage.setItem('usan-view-v2',String(n))}catch{}
 if(state&&!busy&&images[state.id])paint()
}
function guidePins(w,W,H){
 const {f,me}=w
 const used=[[me.x*W/f.worldW,me.y*H/f.worldH]]
 return [...w.gates.visible].sort((p,q)=>Number(!!q.dest)-Number(!!p.dest)).map((g,i)=>{
  const sx=g.x*W/f.worldW,sy=g.y*H/f.worldH
  let x,y,ok=false
  for(let r=0;r<Math.max(W,H)&&!ok;r+=12){
   for(let j=0;j<28;j++){
    let angle=j*Math.PI/14-Math.PI/2
    x=Math.min(W-43,Math.max(43,sx+Math.cos(angle)*r))
    y=Math.min(H-43,Math.max(43,sy+Math.sin(angle)*r))
    if(used.every(([a,b],k)=>Math.hypot(x-a,y-b)>(k?84:64))){ok=true;break}
   }
  }
  used.push([x,y])
  return {g,x,y,sx,sy,n:i+1}
 })
}
function localMap(){
 const w=state,{f,view}=w
 show(f.region+' · '+f.title,'walkmap')
 const scope=['dive','chart','lens'].includes(f.type)
 add('p',scope?'번호를 누르면 그곳까지 관찰 시점이 이동해요.':'번호를 누르면 그곳까지 걸어가요. 길 위를 직접 눌러도 돼요.','maphelp')
 const wrap=add('div','','walkLayout'),c=el('canvas','','hereMap')
 c.width=960;c.height=Math.round(960*f.height/f.width)
 const W=c.width,H=c.height,ctx=c.getContext('2d'),pins=guidePins(w,W,H)
 const left=el('div','','walkLeft'),right=el('div','','wayList')
 wrap.append(left,right);left.append(c)
 c.setAttribute?.('aria-label','현재 위치와 주변 지점. 목록에서 같은 번호를 고를 수 있어요.')
 const legend=el('div','','placeKey')
 for(const [label,k] of [['내 위치','here'],['이동','door'],['조사','look']])legend.append(el('span',label,k))
 left.append(legend)
 const hint=el('small','','mapmsg');left.append(hint)
 function draw(active){
  ctx.save();miniSurface(ctx,w,images[w.id],view,W,H,17);ctx.restore()
  for(let {x,y,sx,sy} of pins){
   // v3.10 번호와 지점을 선으로 잇지 않는다. 번호가 비켜 앉은 경우에만 실제 자리에 작은 점을 찍는다
   if(Math.hypot(x-sx,y-sy)>40){ctx.fillStyle='#092944';ctx.fillRect(sx-7,sy-7,14,14);ctx.fillStyle='#fff7cd';ctx.fillRect(sx-4,sy-4,8,8)}
  }
  for(let {g,x,y,n}of pins){
   ctx.save();ctx.translate(Math.round(x),Math.round(y))
   for(let [r,col]of [[39,'#092944'],[33,g.dest?'#ffcc54':'#68f5d1']]){
    ctx.fillStyle=col;ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fill()
   }
   if(n===active){ctx.lineWidth=6;ctx.strokeStyle='#fff';ctx.stroke()}
   lettering(ctx,''+n,0,-1,39,'#08253a','center');ctx.restore()
  }
 }
 const open=p=>{if(panel.open&&state===w)visit(p.g.i)}
 for(const p of pins){
  let g=p.g,b=el('button','',g.dest?'door':'look')
  b.append(el('b',''+p.n),el('span',g.name),el('small',g.dest?(g.choices.length>1?g.choices.length+'곳':'이동'):found.has(w.id+':'+g.i)?'완료':'조사'))
  b.onclick=()=>open(p);b.onfocus=()=>draw(p.n);b.onpointerenter=()=>draw(p.n);b.onpointerleave=()=>draw(0);right.append(b)
 }
 c.onclick=ev=>{
  const r=c.getBoundingClientRect(),a=(ev.clientX-r.left)*W/r.width,b=(ev.clientY-r.top)*H/r.height
  const hit=pins.map(p=>[p,Math.hypot(a-p.x,b-p.y)]).sort((p,q)=>p[1]-q[1])[0]
  if(hit&&hit[1]<Math.max(42,18*W/r.width))return open(hit[0])
  let x=w.f.worldW*a/W,y=w.f.worldH*b/H,point=w.grid.nearby(x,y)
  if(Math.hypot(x-point[0],y-point[1])>78){hint.textContent='걸을 수 있는 길이나 번호를 눌러 주세요.';return}
  closePanel();w.go(...point,()=>note(scope?'선택한 곳을 보고 있어요.':'목적지에 도착했다!'))
 }
 draw(0)
 const row=add('div','','actions')
 addAct(row,'수첩',journal);addAct(row,'전체 지도',()=>atlas());addAct(row,'돌아가기',closePanel,true)
}
function paint(){
 const chartView=state.f.type==='chart'
 state.guide=guideTiles;state.dark=!!record.night
 state.animals=chartView?[]:wildAt(state.id,clock).filter(a=>legendOpen(a.n));state.seen=record.seen;state.buddy=chartView?0:record.buddy;state.focus=pinned
 state.legends=LEGEND_LADDER.map(([n])=>n);state.humanForm=humanForm(state.buddy)
 updateTravel(state,clock);state.showMap=!folded
 unproject=render(g,state,images,zoom,clock,folded?0:markers,found)
 if(state.mini){
  const m=state.mini,key=[m.x,m.y,m.width,m.h].join()
  if(key!==state.miniKey){state.miniKey=key;Object.assign($('localMap').style,{left:m.x+'px',top:m.y+'px',width:m.width+'px',height:m.h+'px'});Object.assign($('sideStack').style,{left:m.x+'px',top:(m.y+m.h+10)+'px'})}
 }
 let [i,d,p,a]=nearby(),s=a?facts(a.n).name+' 관찰':p?DATA.names[p.actor]+' · 대화':d<reach()?pointTag(state.f.points[i][4],found.has(state.id+':'+i))+state.gates.owner[i].name:record.buddy&&state.follow?facts(record.buddy).name+' · 말 걸기':SITES[state.id]?'주변 살피기':'장소 수첩'
 if($('use').textContent!==s)$('use').textContent=s
 // v3.20 1.8: 행동 단추는 가까이 무엇이 있을 때만
 $('use').hidden=!a&&!p&&d>=reach()&&!(record.buddy&&state.follow)
}
function settleUI(){
 $('wait').style.display='none'
 document.addEventListener('visibilitychange',()=>{if(document.hidden){halt();remember()}else audio()})
}
function frame(t){
 let dt=Math.min(.05,(t-prev)/1000);prev=t
 fieldClock+=dt
 if(fieldClock>=.12){fieldClock=0;if(sound)updateEnvironment()
  if(titleOpen&&sound&&score.currentMusic()&&$('listen').textContent!=='♫ 소리 설정')$('listen').textContent='♫ 소리 설정'
 }
 if(titleOpen&&!document.hidden&&!panel.open&&!calmMode){
  seaTime+=dt
  if(t-lastSea>=100){coverPaint(true);lastSea=t}
 }
 if(companion&&panel.open){
  companion.t+=dt;companion.tick+=dt
  if(companion.tick>=(calmMode?.12:.04)){paintFriend(companion);companion.tick=0}
 }
 if(greeting&&panel.open){greeting.age+=dt;greeting.tick+=dt;if(greeting.tick>=.05&&!calmMode){paintGreeting(greeting,images);greeting.tick=0}}
 if(activeCard&&panel.open&&!quietText){
  let v=activeCard;v.age+=dt
  let count=Math.min(v.options.text.length,Math.max(v.shown,1+Math.floor(v.age*34))),bob=(Math.floor(v.age*2.7)%2)*4
  if(count!==v.shown||bob!==v.bob){v.shown=count;v.bob=bob;cardPaint()}
 }
 if(movie){movie.age+=dt;movie.tick+=dt;if(movie.tick>=.1){filmPaint();movie.tick=0}}
 if(viewing&&!panel.open){viewStep(dt);paint();requestAnimationFrame(frame);return}
 goalClock+=dt;if(goalClock>.5&&!titleOpen){goalClock=0;updateGoal()}
 if(!titleOpen&&!panel.open&&!busy){
 if(state.me.moving&&Math.floor(clock/3)!==Math.floor((clock+dt)/3))remember()
 const elapsed=dt;clock+=dt
 const has=(a,b)=>+(keys.has(a)||keys.has(b))
 let x=has('ArrowRight','KeyD')-has('ArrowLeft','KeyA')||axis[0],y=has('ArrowDown','KeyS')-has('ArrowUp','KeyW')||axis[1]
 if(state.f.walk){let dir=[...keys].reverse().find(k=>arrows[k]);if(dir)[x,y]=arrows[dir]}
 while(dt>0&&!panel.open&&!busy){let u=Math.min(dt,1/90);state.tick(u,x,y,has('ShiftLeft','ShiftRight'));dt-=u}
 paint();walkSound();trackBuddy(elapsed);momentIdle(elapsed)
 }
 requestAnimationFrame(frame)
}
function sunMode(){
 record.night=!record.night
 $('night').textContent=record.night?'낮으로':'밤으로'
 remember();paint();note(record.night?'밤 풍경으로 바뀌었다.':'낮 풍경으로 바뀌었다.')
}
async function setup(){
 $('night').textContent=record.night?'낮으로':'밤으로'
 $('night').onclick=sunMode;$('lanes').onclick=toggleLanes
 let [id,x,y]=record.started&&story.read&&Array.isArray(record.location)&&Object.hasOwn(FIELDS,record.location[0])?record.location:['dodong']
 await setScene(id,'',Number.isFinite(x)?[x*FIELDS[id].span,y*FIELDS[id].span]:false);select(record.actor);restoreMoments(record)
 $('letterBtn').onclick=storyBook;updateLetter();$('studyBtn').onclick=()=>studyBook()
 $('ozIn').onclick=()=>obsZoomTo((state.obsZoom||1)*1.5);$('ozOut').onclick=()=>obsZoomTo((state.obsZoom||1)/1.5);$('ozAll').onclick=()=>obsZoomTo(1);canvas.addEventListener?.('wheel',e=>{if(!obsScene()||panel.open)return;e.preventDefault();obsZoomTo((state.obsZoom||1)*(e.deltaY<0?1.2:1/1.2))},{passive:false});
 $('acSkip').onclick=arrivalSkip;$('acPause').onclick=arrivalPause;$('goalChip').onclick=()=>$('goalBar').classList.contains('docked')?goalUndock():guide(GOALS.find(g=>!goalDone(g)));$('goalLater').onclick=goalLater;$('goalList').onclick=goalBook;$('viewPhoto').onclick=()=>{const keep=viewing;scenery();viewing=keep};$('viewDone').onclick=endView;updateGoal(true)
 $('snap').onclick=scenery;$('dex').onclick=()=>book(true);$('around').onclick=creatureList;$('quest').onclick=passport
 addEventListener('pagehide',remember);addEventListener('blur',remember)
 $('back').onclick=goBack;$('exitView').onclick=exitView
 $('pick').onclick=roster;$('close').onclick=closePanel;$('guide').onclick=journal;$('use').onclick=use;$('atlas').onclick=atlas
 $('sound').onclick=mixer
 $('listen').onclick=()=>{
  if(!sound){sound=true;score.setOn(true);remember()}
  score.unlock();audio();mixer()
 }
 $('zoom').onclick=()=>viewPanel($('distance').hidden)
 $('hideView').onclick=()=>viewPanel(false);$('localMap').onclick=localMap
 $('viewRange').oninput=()=>setView($('viewRange').value)
 $('resetView').onclick=()=>setView(50)
 let pref=50;try{pref=localStorage.getItem('usan-view-v2')??50}catch{}
 setView(pref,false);viewPanel(false)
 $('full').onclick=immersive;$('hud').onclick=fieldMenu
 const syncFull=()=>{const text=document.fullscreenElement||document.webkitFullscreenElement?'전체 화면 종료':'전체 화면';$('full').title=text;$('full').setAttribute('aria-label',text);resize()}
 document.addEventListener('fullscreenchange',syncFull)
 document.addEventListener('webkitfullscreenchange',syncFull)
 addEventListener('resize',resize);addEventListener('blur',halt)
 addEventListener('keydown',e=>{
  if(arrival){if(['Space','Enter'].includes(e.code)){e.preventDefault();arrivalSkip()}else if(e.code==='KeyP'){e.preventDefault();if(!e.repeat)arrivalPause()}return}
  if(busy||e.ctrlKey||e.metaKey||e.altKey)return
  if(movie){
   if(['Enter','Space','ArrowRight','ArrowLeft','Escape'].includes(e.code)){
    e.preventDefault();if(e.repeat)return
    if(e.code==='Escape'||e.code==='Enter'&&document.activeElement===movie.skip)endMovie()
    else nextBeat(e.code==='ArrowLeft'||e.code==='Enter'&&document.activeElement===movie.previousBtn?-1:1)
   }
   return
  }
  if(panel.open){
   // v3.28 1.10 탐험 메뉴: 방향키로 두 줄 격자를 움직이고 Enter로 고른다. B 또는 X로 닫기
   if(panel.className==='deckMenu'){
    if(e.code==='KeyX'||e.code==='KeyB'){e.preventDefault();if(!e.repeat)closePanel();return}
    if(e.code.startsWith('Arrow')){
     e.preventDefault()
     const b=[...content.querySelectorAll('.deckGrid button')],index=Math.max(0,b.indexOf(document.activeElement))
     const step=({ArrowDown:2,ArrowUp:-2,ArrowRight:1,ArrowLeft:-1})[e.code]
     if(!step||!b.length)return
     let n=index
     do{n=(n+step+b.length)%b.length}while(b[n].disabled&&n!==index)
     if(sound)score.sfx('tap');b[n].focus();return
    }
   }
   if(greeting&&['Space','Enter'].includes(e.code)&&e.repeat){e.preventDefault();return}
   if(activeCard&&['Enter','Space'].includes(e.code)&&document.activeElement!==$('close')){e.preventDefault();if(!e.repeat)activeCard.fn()}
   return
  }
  if(e.code==='KeyU'){e.preventDefault();if(!e.repeat)mixer();return}
  if(titleOpen){
   if(['Space','Enter'].includes(e.code)&&document.activeElement?.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)begin()}
   return
  }
  if(e.code==='Escape'&&!$('distance').hidden){viewPanel(false);return}
  if(e.target===$('viewRange')&&e.code.startsWith('Arrow'))return
  if(viewing&&['Escape','Space','Enter'].includes(e.code)){e.preventDefault();endView();return}
  if(e.code==='Escape'&&state.target()){state.cancel();note('자동 이동을 멈췄다.');return}
  if(e.code==='Escape'&&obsScene()&&(state.obsZoom||1)>1){obsZoomTo(1);return}
  if(e.code==='Escape'){if(folded)foldScreen();else if(!walkable(state.id)&&exitTarget())exitView();else coverShow();return}
  if(e.code==='KeyX'){e.preventDefault();if(!e.repeat)fieldMenu();return}
  if(e.code==='KeyG'){e.preventDefault();if(!e.repeat)toggleLanes();return}
  if(e.code==='KeyR'&&record.buddy){e.preventDefault();if(!e.repeat)meetBuddy();return}
  if(e.code==='KeyV'){e.preventDefault();if(!e.repeat)sunMode();return}
  if(e.code==='KeyY'){e.preventDefault();if(!e.repeat)memoryHub();return}
  if(e.code==='KeyL'){e.preventDefault();if(!e.repeat)storyBook();return}
  if(e.code==='KeyK'){e.preventDefault();if(!e.repeat)studyBook();return}
  if(e.code==='KeyO'){e.preventDefault();if(!e.repeat)goalBook();return}
  if(e.code==='KeyT'){e.preventDefault();if(!e.repeat)foldScreen();return}
  if(['KeyC','KeyF','KeyJ','KeyP'].includes(e.code)){e.preventDefault();if(!e.repeat)({KeyC:creatureList,KeyF:()=>book(true),KeyJ:passport,KeyP:scenery})[e.code]();return}
  if(['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','KeyW','KeyA','KeyS','KeyD','Space','ShiftLeft','ShiftRight','KeyE','KeyQ','KeyN','KeyM','KeyH','KeyB'].includes(e.code)){
  e.preventDefault();keys.add(e.code);if(e.repeat)return
  if(arrows[e.code]&&state.steer)state.steer(...arrows[e.code])
  if(e.code==='Space'||e.code==='KeyE')use()
  if(e.code==='KeyN')atlas(4);if(e.code==='KeyM')atlas();if(e.code==='KeyB')goBack()
  if(e.code==='KeyH')switchMarkers()
  if(e.code==='KeyQ')roster()
  }
 })
 addEventListener('keyup',e=>keys.delete(e.code))
 canvas.onpointerdown=e=>{if(busy)return;if(!$("distance").hidden){viewPanel(false);return}canvas.setPointerCapture(e.pointerId);const b=canvas.getBoundingClientRect();touch=[e.clientX,e.clientY,false,routeHit(state,e.clientX-b.left,e.clientY-b.top)?.i]}
 canvas.onpointermove=e=>{if(!touch){
 if(!unproject||busy)return
 let b=canvas.getBoundingClientRect(),[x,y]=unproject((e.clientX-b.left)/b.width*canvas.width,(e.clientY-b.top)/b.height*canvas.height)
 const label=routeHit(state,e.clientX-b.left,e.clientY-b.top)
 if(label){canvas.title=label.name+(state.f.points[label.i][4]?' · 이동하기':' · 조사하기');canvas.style.cursor='pointer';return}
 canvas.style.cursor='crosshair'
 let p=state.gates.visible.find(p=>Math.hypot(x-p.x,y-p.y+13)<30)||(roomSpot(x,y)>=0?{name:state.f.points[roomSpot(x,y)][2]}:null);const npc=npcAt(x,y),animal=hitMonster(x,y);canvas.title=animal?facts(animal.n).name+(animal.partner?' · 말 걸기':' 관찰'):npc?DATA.names[npc.actor]+' · 대화':p?p.name:''
 return
 }let dx=e.clientX-touch[0],dy=e.clientY-touch[1],r=Math.hypot(dx,dy)
 if(r<8){axis=[0,0];return}touch[2]=true;axis=[dx/r,dy/r]}
 canvas.onpointerup=e=>{
  if(touch&&!touch[2]&&!busy){
   let b=canvas.getBoundingClientRect(),[x,y]=unproject((e.clientX-b.left)/b.width*canvas.width,(e.clientY-b.top)/b.height*canvas.height)
   let a=state.gates.visible.map(({x:u,y:v,i})=>[i,Math.hypot((u-x)*state.f.width/state.f.height/1.5,v-y-12)]).sort((p,q)=>p[1]-q[1])[0]
   const npc=npcAt(x,y),animal=hitMonster(x,y);if(animal?.partner)meetBuddy();else if(animal)observe(animal.n);else if(npc&&(a[1]>20||touch[3]==null))talk(npc);else if(touch[3]!=null)visit(touch[3]);else if(a[1]<30)visit(a[0]);else if(roomSpot(x,y)>=0)visit(roomSpot(x,y));else if(obsScene()&&(state.obsZoom||1)<=1)obsZoomTo(2.2,[x,y]);else {let p=state.grid.nearby(x,y);if(Math.hypot(x-p[0],y-p[1])<85)state.go(...p);else note(state.id==='dokdo'?'관람 구역은 동도 부두예요. 수첩에서 다른 곳도 관찰할 수 있어요.':'걸을 수 있는 길이나 표시를 눌러 주세요.')}
  }halt()
 }
 canvas.onpointercancel=halt;canvas.onlostpointercapture=halt
 // 독도 탐험대 v3.01: 터치로 우산몬·사람·지명표를 눌러 창이 열리면, 같은 손가락의 뒤따르는 click이 창 단추(사진 찍기 등)를 누르지 않게 막는다.
 canvas.ontouchend=e=>{if(panel.open&&e.cancelable)e.preventDefault()}
 settleUI();$('loading').style.display='none';setupCover();requestAnimationFrame(frame)
}
Promise.all([document.fonts?.load('20px Galmuri').catch(()=>{}),...['skyLetter','skySchool','wild','uiMain','uiAlt','uiLogo','dodong',...Object.keys(DATA.imgs).filter(k=>k.startsWith('cs_')&&!k.startsWith('cs_story')),...DATA.names.map((_,i)=>'c'+i)].map(load)]).then(setup).catch(e=>{console.error(e);$('wait').textContent=$('loading').textContent='그림을 열 수 없어요. 최신 브라우저에서 다시 열어 주세요.'})
