// 독도 탐험대 v3.13 · 본편 「사라진 바위 위의 손님」(기승전결)
// 기: 하늘이의 지워진 그림(할머니가 본 바위 위의 큰 바다 동물) → 승: 단서 다섯 개(할머니·박물관·저동항 어부·텅 빈 바위·가제바위)
// 전: 폭풍으로 독도에 하룻밤, 전설의 우산몬이 들려주는 강치 이야기, 하늘이의 추신, 그물 치우기 → 결: 남겨 둔 한 칸(답장)
// 사실: 강치(독도 바다사자)는 울릉도·독도가 가장 큰 번식지였고 1900년대 초 남획으로 줄어 사라졌다. 1950년대 사진이 남아 있고,
//       국제자연보전연맹(IUCN)은 1990년대 중반 절멸종으로 분류했다(data/species.json 100번, 해양수산부 자료). 폭풍·하룻밤·추신은 게임 속 이야기다.
const CLUES=[
 ['granny','마을 할머니의 귀띔','독도 바위의 큰 동물? 가제바위에 가 보거라. 이름에 답이 있지. 박물관 옛 사진도 보고, 저동항 어부한테도 물어보고.',7],
 ['museum','박물관의 옛 사진','빛바랜 흑백 사진 속 독도 바위 위에 미끈한 바다 동물 여러 마리가 누워 있어요. 1950년대에 찍힌 사진이래요.',2],
 ['fisher','저동항 어부의 이야기','“우리 할아버지 때는 독도 바위마다 그놈들이 누워 있었다더라. 강치라고 불렀지. 요새는 한 마리도 못 봤다.”',6],
 ['empty','텅 빈 바위','독도의 바위는 하늘이 그림과 똑같은데, 그 위에 누운 큰 동물은 한 마리도 보이지 않아요.',0],
 ['gaje','가제바위의 이름','‘가제’는 강치를 이르던 말이에요. 강치가 많이 올라와 쉬던 바위라서 가제바위라는 이름이 붙었어요.',2]
]
const clueOf=k=>CLUES.find(c=>c[0]===k)
const clueCount=()=>CLUES.filter(([k])=>story.clues?.[k]).length
const allClues=()=>clueCount()===CLUES.length
// 단서 카드: 누가 알려 줬는지 얼굴과 함께, 수첩에 적으면 다음 할 일을 알려 준다
function addClue(key,show=true,then){
 story.clues??={}
 if(story.clues[key]){then?.();return false}
 story.clues[key]=true;remember()
 const [,title,text,face]=clueOf(key)
 if(!show){then?.();return true}
 if(sound)score.jingle('stamp')
 card({name:'단서 · '+title,meta:'단서 수첩  ·  '+clueCount()+' / '+CLUES.length,portrait:images['c'+face],text,action:'수첩에 적기'},()=>{
  closePanel()
  note(allClues()?'단서가 모두 모였어요! 날이 저물어요. 동도 독도등대로 가 볼까요?':'단서 '+clueCount()+' / '+CLUES.length+'  ·  '+nextClueHint())
  then?.()
 })
 return true
}
function nextClueHint(){
 const k=CLUES.find(([k])=>!story.clues?.[k])?.[0]
 return {museum:'독도박물관 전시실의 옛 사진을 찾아봐요.',fisher:'저동항 어부에게 물어봐요.',empty:'독도행 배를 타고 동도 부두로 가요.',gaje:'서도 북쪽의 가제바위를 살펴봐요.'}[k]||''
}
// 장면에 들어선 뒤(카드·컷씬이 끝난 다음) 이야기 사건을 연다
let sagaOn=true
function sagaArrive(id){
 if(!sagaOn||!cardsOn())return
 const later=()=>{if(movie||panel.open||busy||arrival||titleOpen)return setTimeout(later,350);sagaEvent(id)}
 setTimeout(later,500)
}
function sagaEvent(id){
 if(!story.read||!state||state.id!==id)return
 if(id==='gallery')return addClue('museum')
 if(id==='jeodong')return addClue('fisher')
 if(id==='gaje'&&story.clues?.empty)return addClue('gaje')
 if(id==='gaje'&&!story.clues?.empty)return note('가제바위를 찾았어요. 동도 부두에 먼저 내려서 바위를 살펴본 뒤 다시 와 봐요.')
 if(id==='light'&&allClues()&&!story.truth)return nightTale()
 if(id==='gullcliff'&&story.storm&&!story.netDone)return netTask()
}
async function nightTale(){
 try{await load('light')}catch{}
 if(sound)score.sfx('select')
 playPage(4)
}
// 전: 엉킨 그물 치우기 — 정답은 ‘둥지에서 멀리 떨어져 도구로 그물만 걷어 내기’(번식 중인 새에게 다가가지 않기)
function netTask(retry=''){
 show('괭이갈매기 둥지의 엉킨 그물','compact')
 const pic=add('img','','sagaPic');pic.src=DATA.imgs['cs_story-13'];pic.alt='괭이갈매기 둥지 옆 바위에 엉킨 그물'
 add('p','폭풍에 밀려온 그물이 둥지 옆 바위에 엉켜 있어요. 새끼를 품은 괭이갈매기들이 날카롭게 울어요. 어떻게 도울까요?','fact')
 if(retry)add('p',retry,'warn')
 const box=add('div','','stations')
 const choices=[
  ['둥지 가까이 가서 손으로 그물을 당긴다','새들이 놀라 둥지를 떠날 수 있어요. 번식 중인 새에게는 가까이 가지 않는 게 먼저예요.'],
  ['그대로 두고 사진만 찍는다','그물에 새가 걸릴 수 있어요. 둥지에서 멀리 떨어진 채로 도울 방법을 찾아봐요.'],
  ['둥지에서 멀찍이 떨어져, 등대지기님의 긴 갈고리로 그물만 걷어 낸다',null]
 ]
 choices.forEach(([t,why])=>{const b=el('button',t);b.onclick=()=>why?netTask(why):netDone();box.append(b)})
}
function netDone(){
 story.netDone=true;story.storm=false;remember()
 if(sound)score.jingle('legend')
 card({name:'고니 · 사람 모습',meta:'괭이갈매기 쉼터  ·  지킴이 행동',portrait:humanPortrait(75),text:'고마워. 둥지에 다가가지 않고도 지켜 줬구나. 바람도 잦아들었어. 이제 하늘이에게 답장을 보내 주렴.',action:'고마워요'},()=>{
  closePanel();note('바람이 잦아들었어요. 울릉도행 배가 다시 떠요. 편지(L)에서 하늘이에게 답장을 써 봐요.')
  updateLetter();updateGoal()
 })
}
// 폭풍이 그치기 전에는 울릉도행 배가 뜨지 않는다
function stormBlocks(dest){
 if(!(story.storm&&!story.netDone&&dest==='dodong'))return false
 show('오늘은 배가 뜨지 않아요','compact')
 add('p','바람이 거세서 울릉도로 가는 배가 돌아갔어요. 괭이갈매기 쉼터에 엉킨 그물부터 살펴볼까요?','fact')
 button('괭이갈매기 쉼터로',()=>{closePanel();move('gullcliff')})
 button('닫기',closePanel,'plain')
 return true
}
// 전 장면 그림: 폭풍(비)·밤(별·등대 불빛·전설의 우산몬)
function nightArt(c,A,storm,age){
 const img=A.light||A.dokdo
 c.fillStyle='#0a1830';c.fillRect(0,0,1280,616)
 if(img){const h=img.width*616/1280;c.imageSmoothingEnabled=true;c.drawImage(img,0,Math.max(0,(img.height-h)*.3),img.width,Math.min(img.height,h),0,0,1280,616)}
 c.fillStyle=storm?'rgba(12,24,44,.6)':'rgba(5,12,38,.72)';c.fillRect(0,0,1280,616)
 if(storm){
  c.strokeStyle='rgba(205,228,255,.38)';c.lineWidth=2
  for(let k=0;k<110;k++){const x=((k*97+age*900)%1440)-80,y=((k*53+age*1300)%720)-60;c.beginPath();c.moveTo(x,y);c.lineTo(x-16,y+36);c.stroke()}
  if(Math.sin(age*2.1)>.985){c.fillStyle='rgba(230,240,255,.35)';c.fillRect(0,0,1280,616)}
  return
 }
 for(let k=0;k<70;k++){const x=(k*181)%1280,y=(k*97)%260,tw=.4+.6*Math.abs(Math.sin(age*1.7+k));c.fillStyle='rgba(255,250,220,'+tw+')';c.fillRect(x,y,2,2)}
 const bx=640,by=150,ang=age*.9
 c.save();c.globalAlpha=.22;c.fillStyle='#fff3b0';c.beginPath();c.moveTo(bx,by);c.arc(bx,by,900,ang,ang+.22);c.closePath();c.fill();c.restore()
 if(A.wild){[68,71,70,75].forEach((n,i)=>{const x=330+i*205,y=560
  const g=c.createRadialGradient(x,y-60,4,x,y-60,90);g.addColorStop(0,'rgba(255,226,122,.45)');g.addColorStop(1,'rgba(255,226,122,0)');c.fillStyle=g;c.fillRect(x-90,y-150,180,180)
  dot(c,A.wild,n,x,y,150,i%2===1,true)})}
}
