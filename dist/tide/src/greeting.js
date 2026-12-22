// 만남은 필드에 이미 있는 개체만 시작한다. 마지막 선택 전에는 동행 상태를 바꾸지 않는다.
let greeting=null
record.friends??={}
if(record.buddy>0&&record.buddy<100)record.friends[record.buddy]=true
function helloLabel(n){return record.buddy===n?'동행 쉬기':record.friends[n]?'다시 인사하기':'인사하기'}
function helloLines(n){
 const m=facts(n)
 const byKind={
  '조류':['고개를 갸웃하더니 한쪽 눈으로 카메라를 살핀다.','카메라 내려놓기','카메라를 내리자 날개를 한 번 털고, 종종걸음으로 옆에 와 섰다.'],
  '식물':['바람에 잎이 흔들린다. 잎 사이로 작은 눈이 빼꼼 나타났다.','눈높이 낮추기','쪼그려 앉아 손을 흔들었다. 작은 잎도 손처럼 살랑살랑 움직였다.'],
  '곤충':['다가가자 움직임이 뚝 멎었다. 내 그림자가 너무 컸나 봐.','그늘 비켜 주기','한 발 옆으로 비켰다. 햇살이 닿자 빙글 돌아서 나를 바라본다.'],
  '물고기':['물결 너머로 꼬리만 살짝 보인다. 뭘 보고 있는 걸까?','조용히 지켜보기','작은 물거품이 뽀글뽀글 올라온다. 한 바퀴 돌더니 다시 내 쪽으로 왔다!'],
  '갑각류':['움직일 때마다 한 걸음씩 물러난다. 너무 가까이 갔나?','한 발 물러서기','거리를 두고 앉았더니 작은 발을 꼼지락거리며 먼저 다가왔다.'],
  '연체동물':['바위 그림자 속에 웅크리고 있다. 잠깐 여기서 기다려 볼까?','가만히 기다리기','천천히 몸을 펴더니 수첩에 그린 제 모습을 한참 들여다본다.'],
  '극피동물':['바위 곁에서 꼼짝도 하지 않는다. 수첩에 모습을 그려 볼까?','모양 그리기','그림을 다 그리고 고개를 들었더니 어느새 조금 더 가까이 와 있었다.'],
  '해조류':['물결에 맞춰 몸을 살랑인다. 나도 따라 해 볼까?','살짝 손 흔들기','내 손이 왼쪽으로 가면 왼쪽으로, 오른쪽으로 가면 오른쪽으로. 둘이 박자가 딱 맞았다!'],
  '자포동물':['물결에 몸을 맡기고 둥실둥실 떠 있다.','멀리서 손 흔들기','손을 움직일 때마다 물속에서 작은 춤으로 답해 준다.']
 }
 if(record.friends[n])return ['이쪽을 보더니 먼저 반가운 몸짓을 한다. 지난번 산책을 기억하나 봐!','마주 인사하기','서로 눈을 맞추자 내 옆의 익숙한 자리로 다가왔다.']
 if(n===67)return ['조금 긴장했나 봐. 괭이갈매기가 날개를 살짝 펴고 나를 살핀다.','카메라 내려놓기','두 손을 무릎에 얹고 기다렸다. “끼룩!” 먼저 다가와 내 노란 수첩을 콕 찍는다.']
 return byKind[m.kind]||['멀리서 이쪽을 물끄러미 바라본다.','조용히 기다리기','살짝 고개를 끄덕이자 한 걸음 다가왔다.']
}
function meet(n){
 if(!record.album[n]||n===100)return
 if(record.buddy===n)return toggleBuddy(n)
 if(!state.animals.some(a=>a.n===n))return
 show(facts(n).name+' · '+(record.friends[n]?'다시 만났어!':'첫인사'),'observation hello')
 const cv=add('canvas','','encounter'),line=add('p','','fact'),bar=add('div','','actions')
 cv.width=900;cv.height=374
 const [watch,gesture,response]=helloLines(n)
 const old=record.buddy
 const conf=old?'지금 동행 중인 '+facts(old).name+'에게 작별 인사를 하고 새 친구와 함께 갈까요?':''
 const tip=add('small',conf||'우산 관찰 카메라가 몸짓과 소리를 말로 바꿔 줬어요. 실제 생물은 멀리서 눈으로 관찰해요.','source')
 const ep=greeting={n,cv,step:0,age:0,tick:0,id:state.id,actor}
 function leave(){closePanel();note(old?'지금 친구와 계속 걷기로 했다.':'조용히 인사를 나눴다!')}
 function page(step){
  if(greeting!==ep)return
  ep.step=step;ep.age=ep.tick=0
  line.textContent=[watch,response,'“같이 갈래?”  한 발 걸어 보니 나란히 따라온다. 내가 멈추자 옆에서 기다려 준다.'][step]
  if(step===2&&old)tip.textContent=conf
  bar.replaceChildren()
  const yes=addAct(bar,[gesture,'같이 갈래?',old?'동행 바꾸기':'함께 출발'][step],()=>step<2?page(step+1):toggleBuddy(n),true)
  addAct(bar,step===2?'다음에 만나':'여기서 작별',leave)
  yes.dataset.guide='greet';yes.focus({preventScroll:true});paintGreeting(ep,images)
  if(sound&&step===1&&n===67)play('gull-call-a')
  else if(sound)score.sfx(step?'select':'talk')
 }
 page(0)
}
function paintGreeting(e,A){
 const {cv,id,n,step,age:t,actor}=e,c=cv.getContext('2d'),bg=A[id]
 const m=facts(n),sea=FIELDS[id].type==='dive',float=sea||['물고기','자포동물','해조류'].includes(m.kind)
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
 const time=typeof calmMode!=='undefined'&&calmMode?2.4:t,progress=smooth((time-.12)/1.48)
 const [_,a,b]=SITES[id].find(s=>s[0]===n)
 const w=Math.min(bg.width*.56,bg.height*1.9),h=w*374/900
 c.imageSmoothingEnabled=true;c.drawImage(bg,Math.max(0,Math.min(bg.width-w,bg.width*a/288-w*.68)),Math.max(0,Math.min(bg.height-h,bg.height*b/192-h*.72)),w,h,0,0,900,374)
 const shade=c.createLinearGradient(0,0,0,374);shade.addColorStop(0,'#062e4655');shade.addColorStop(.46,'#08264510');shade.addColorStop(1,'#07223da6')
 c.fillStyle=shade;c.fillRect(0,0,900,374)
 const hero=step===2?273-105*progress:273,animal=step===0?687:step===1?687-progress*172:515-128*smooth((time-.32)/1.6)
 const walking=step===2&&progress<1
 const walk=step&&progress<1?Math.abs(Math.sin(time*7.1))*13:0
 const by=302-(float?22+Math.sin(time*3)*10:walk)
 function shadow(x,y,r){c.fillStyle='#14233461';c.beginPath();c.ellipse(x,y,r,11,0,0,Math.PI*2);c.fill()}
 const extent=n<=20?83:n<=33?56:n<=66?83:n>=89?76:109
 shadow(hero,303,72);shadow(animal,301,extent*.38);c.imageSmoothingEnabled=false
 if(walking)c.drawImage(sideFrame(A['c'+actor],actor,1,Math.floor(time*9)%8),Math.round(hero-135),Math.round(49-walk*.36),270,270)
 else c.drawImage(A['c'+actor],0,(step===2?1:2)*192,192,192,Math.round(hero-135),49,270,270)
 dot(c,A.wild,n,animal,by,extent,[7,16,21,22,23,31,32,33].includes(n))
 const cue=step===0?'?':step===1?'…':'♥'
 const y=by-extent-43+Math.sin(time*4)*4
 tileBox(c,animal-27,y-26,54,49,11,ink);tileBox(c,animal-24,y-23,48,43,8,cream)
 lettering(c,cue,animal,y-3,28,step===2?'#e25445':teal,'center')
 if(step===1&&progress>.75||step===2){glint(c,animal+103,130,8,gold);glint(c,animal-95,160,5,cream)}
 tileBox(c,16,16,184,42,8,'#092944ee');lettering(c,['눈 맞추기','마음 열기','발맞추기'][step],108,36,23,cream,'center')
 for(let i=0;i<3;i++)tileBox(c,415+i*28,339,19,10,3,i===step?gold:'#f8fbfacc')
}
