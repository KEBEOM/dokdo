// 독도 탐험대 v3.11 · 명소 22곳 도착 카드
// 22개 명소로 이동할 때만 도착지 풀샷과 틈새 지식을 보여 준다. 그림은 지도와 같은 원본(media/map/<id>.webp)을 재사용한다.
// 생략: 뒤로 가기, 같은 장소 재진입, 새 게임·저장 복원(첫 장면), 실내에서 바로 앞 명소로 나올 때. 독도행 배는 항해 연출 뒤 한 번.
const ARRIVAL_FACTS={
 dodong:['도동항은 두 산비탈 사이에 쏙 들어앉은 항구예요. 배가 드나드는 입구를 찾아볼까요?','울릉도에서 독도까지 직선거리는 87.4km예요. 마라톤을 두 번 뛰는 거리보다 조금 더 멀어요.'],
 jeodong:['방파제는 항구로 밀려오는 파도의 힘을 줄여 줘요. 안팎의 물결이 어떻게 다른지 살펴봐요.'],
 nari:['산꼭대기 근처에 웬 넓은 들판일까요? 화산이 분출한 뒤 땅이 움푹 내려앉아 생긴 분지예요.','나리분지 안에도 작은 화산 봉우리가 있어요. 나중에 다시 솟아난 알봉이에요.'],
 haengnam:['파도는 바위의 약한 틈부터 파고들어요. 작은 틈이 오랜 세월 뒤 동굴이 되기도 해요.'],
 bongnae:['봉래폭포의 물은 계단처럼 세 번에 걸쳐 떨어져요. 울릉도 사람들이 쓰는 물도 이곳에서 얻어요.'],
 seongin:['성인봉은 울릉도에서 가장 높은 봉우리예요. 나리분지는 이 봉우리의 북쪽에 있어요.'],
 gwaneum:['관음도는 다리를 건너 갈 수 있는 섬이에요. 다리 아래로 바닷물이 흐르는 좁은 길이 보여요.'],
 samseon:['삼선암은 세 바위인데 멀리서는 두 개처럼 보일 때가 있어요. 한 바위가 다른 바위를 가려요.'],
 elephant:['코끼리 코처럼 휜 바위 아래를 봐요. 바닷물이 드나드는 커다란 구멍이 있어요.'],
 cheonbu:['천부 해중전망대에서는 옷을 갈아입지 않고도 바닷속을 볼 수 있어요. 물속에 창문이 있거든요.'],
 museum:['독도박물관을 찾아가려면 어느 섬에 내려야 할까요? 정답은 울릉도예요. 도동에 있답니다.'],
 jukdo:['대나무는 이름에 나무가 들어가지만 벼와 같은 집안의 풀이에요. 줄기의 마디를 살펴봐요.'],
 daepung:['바다 쪽 절벽 아래에는 파도가 닿지만 위쪽에는 나무가 자라요. 두 풍경이 만나는 선을 찾아봐요.'],
 naesu:['해가 떠오르는 쪽이 동쪽이에요. 내수전에서 바라보는 울릉도 동쪽 바다에는 죽도가 있어요.'],
 dokdo:['독도의 두 큰 섬 중 여객선이 닿는 곳은 동도예요. 서도까지는 바다가 가로놓여 있어요.','동도와 서도 말고도 독도에는 작은 바위섬이 89개나 있어요.'],
 light:['등대마다 불빛이 깜빡이는 간격이 달라요. 배에서는 그 리듬으로 어느 등대인지 알아내요.'],
 usan:['동도에서 가장 높은 우산봉은 해발 98.6m예요. 100m에서 딱 1.4m가 모자라요.'],
 daehan:['서도의 대한봉은 해발 168.5m예요. 독도의 두 큰 섬을 통틀어 가장 높은 곳이죠.','대한봉과 우산봉의 높이 차이는 69.9m예요. 거의 70m나 차이가 나요.'],
 tanggeon:['옛날에 갓 아래 받쳐 쓰던 모자를 탕건이라고 해요. 서도의 이 봉우리가 그 모자를 쏙 닮았어요.','탕건봉은 한때 바위로 분류됐어요. 2012년에 봉우리로 다시 분류됐답니다.'],
 arch:['파도가 바위를 깎아 문처럼 뚫었어요. 서울의 독립문을 닮아서 독립문바위라고 불러요.'],
 peninsula:['한반도바위는 동도 절벽에 있어요. 바위의 윤곽을 따라가며 우리나라 지도 모양을 찾아봐요.'],
 candle:['독도에도, 울릉도 저동항에도 촛대바위가 있어요. 둘 다 가늘고 길게 솟은 모습이 특징이에요.']
}
let arrival=null,cardScale=1
const cardsOn=()=>{const e=$('arrivalCard');return !!(e&&e.classList&&typeof e.animate==='function')}
// 카드를 띄울지: 명소이고, 걸어서/배로 새로 들어오는 경우만
function wantsCard(id,prevId,back){
 if(!ARRIVAL_FACTS[id]||!cardsOn()||titleOpen||!prevId||back||prevId===id)return false
 if(FIELDS[prevId]?.type==='room'&&!['cabin','deck'].includes(prevId))return false // 가게·집에서 바로 앞으로 나올 때는 생략(배 객실·갑판은 제외)
 return true
}
// 카드 열기 → Promise(시간이 다 되거나 ‘바로 가기’를 누르면 끝). 지도 준비(ready)는 바깥에서 기다린다.
function openArrival(id){
 const f=FIELDS[id],lines=ARRIVAL_FACTS[id]
 record.cards??={};const n=record.cards[id]||0,text=lines[n%lines.length],key=id+':'+(n%lines.length)
 record.cardsRead??={};const fresh=!record.cardsRead[key]
 record.cards[id]=n+1;record.cardsRead[key]=true
 const need=(fresh?Math.min(7,Math.max(5,3.2+text.length/28)):3.5)*cardScale
 const box=$('arrivalCard'),img=$('acImg')
 $('acRegion').textContent=f.region;$('acTitle').textContent=f.title;$('acFact').textContent=text
 $('acState').textContent='불러오는 중…';$('acPause').textContent='잠시 멈춤 (P)'
 box.classList.remove('noart');img.onerror=()=>box.classList.add('noart');img.alt=f.title+' 전체 풍경'
 img.src=DATA.imgs[sceneArt(id)]
 box.hidden=false;box.classList.remove('out');void box.offsetWidth;box.classList.add('in')
 let done
 const finished=new Promise(r=>done=r)
 arrival={id,t:0,need,paused:false,skip:false,ready:false,done,last:performance.now(),fresh}
 const tick=now=>{
  if(!arrival)return
  const a=arrival,dt=Math.min(.1,(now-a.last)/1000);a.last=now
  if(!a.paused)a.t+=dt
  drawArrivalWalk(Math.min(1,a.t/a.need),now/1000,a.paused)
  if(a.skip||a.t>=a.need){a.done();return}
  requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick)
 return finished
}
function arrivalReady(){if(arrival){arrival.ready=true;$('acState').textContent='준비 완료'}}
function closeArrival(){
 if(!arrival)return
 arrival=null
 const box=$('arrivalCard');box.classList.remove('in');box.classList.add('out')
 setTimeout(()=>{if(!arrival)box.hidden=true},420)
}
function arrivalSkip(){if(!arrival)return;arrival.skip=true;$('acState').textContent=arrival.ready?'이동해요':'준비되면 바로 이동해요'}
function arrivalPause(){if(!arrival)return;arrival.paused=!arrival.paused;$('acPause').textContent=arrival.paused?'계속 (P)':'잠시 멈춤 (P)'}
// 그림 바깥 진행선: 주인공이 왼쪽에서 오른쪽으로 걸어간다(기존 보행 모션)
function drawArrivalWalk(k,t,paused){
 const cv=$('acWalk');if(!cv?.getContext)return
 const W=cv.width=Math.max(200,Math.round(cv.clientWidth*(devicePixelRatio||1))),H=cv.height=Math.round(56*(devicePixelRatio||1)),c=cv.getContext('2d'),s=H/56
 c.clearRect(0,0,W,H);c.imageSmoothingEnabled=false
 const y=H-12*s,x0=10*s,x1=W-10*s
 c.fillStyle='#0b3a55';c.fillRect(x0,y-2*s,x1-x0,4*s)
 c.fillStyle='#ffd25a';c.fillRect(x0,y-2*s,(x1-x0)*k,4*s)
 for(let i=0;i<=10;i++){c.fillStyle=i/10<=k?'#ffe9a0':'#2a5f7a';c.fillRect(x0+(x1-x0)*i/10-1*s,y-5*s,2*s,10*s)}
 const sheet=images['c'+actor],size=46*s,px=x0+(x1-x0)*k
 if(sheet){
  const phase=paused||k>=1?0:Math.floor(t*9)%8
  const pose=k>=1||paused?null:sideFrame(sheet,actor,2,phase) // 2 = 오른쪽을 보고 걷기
  if(pose)c.drawImage(pose,px-size/2,y-size+3*s,size,size)
  else c.drawImage(sheet,0,384,192,192,px-size/2,y-size+3*s,size,size)
 }
}
