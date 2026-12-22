// 독도 탐험대 v3.03 · 탐험 목표, 경치 보기, 처음부터 다시 하기
// ── 탐험 목표: 학생이 다음에 무엇을 할지 알 수 있게, 지금 할 일 하나를 왼쪽 위에 보여 주고 전체 목록은 G로 연다.
const GOALS=[
 // v3.13 본편 「사라진 바위 위의 손님」 순서, 그다음은 자유 탐험
 {short:'편지를 열어 읽어요',t:'하늘이의 편지 읽기',hint:'도동항에서 하늘이의 편지를 읽어요. 지워진 그림 속 큰 동물의 비밀을 풀어요.',where:'dodong',done:()=>!!story.read,go:()=>goTo('dodong',()=>storyBook())},
 {animal:67,click:['사진 찍기'],short:'괭이갈매기를 누르고 ‘사진 찍기’',t:'첫 우산몬 사진 찍기',hint:'도동항 부두의 괭이갈매기를 누르고 ‘사진 찍기’를 눌러요.',where:'dodong',done:()=>count(record.album)>=1,go:()=>goTo('dodong',()=>walkAnimal(67))},
 {animal:67,click:['인사하기','@greet'],short:'갈매기를 눌러 ‘인사하기’',t:'우산몬과 인사하고 함께 걷기',hint:'사진을 찍은 뒤 ‘인사하기’ → ‘같이 갈래?’ → ‘함께 출발’.',where:'dodong',done:()=>!!record.buddy||Object.keys(record.friends||{}).length>0,go:()=>goTo('dodong',()=>walkAnimal(67))},
 {who:2,short:'연구소의 김 박사님을 눌러요',t:'김 박사님과 이야기하기',hint:'도동항의 ‘김 박사의 연구소’에 들어가 김 박사님을 눌러 이야기를 들어요.',where:'lab',done:()=>!!record.talked?.[2],go:()=>goTo('lab',()=>walkPerson(2))},
 {short:'독도박물관 전시실로 가요',t:'단서: 박물관의 옛 사진',hint:'도동 약수공원 → 독도박물관 앞뜰 → 전시실에서 옛 사진을 찾아요.',where:'gallery',done:()=>!!story.clues?.museum,go:()=>goTo('gallery')},
 {short:'저동항으로 가요',t:'단서: 저동항 어부의 이야기',hint:'저동항에 가면 어부가 옛날 이야기를 들려줘요.',where:'jeodong',done:()=>!!story.clues?.fisher,go:()=>goTo('jeodong')},
 {short:'선착장에서 독도행 배를 타요',t:'독도행 배 타고 동도 부두로',hint:'도동항 선착장에서 독도행 배를 타요. 동도 부두의 바위를 살펴봐요.',where:'dodong',done:()=>!!story.clues?.empty,go:()=>goTo('dodong',()=>walkPoint(p=>p[4]==='dokdo'))},
 {short:'서도 북쪽 가제바위로 가요',t:'단서: 가제바위의 이름',hint:'서도 북쪽의 가제바위를 살펴봐요. 서도 지형도나 대한봉에서 갈 수 있어요.',where:'gaje',done:()=>!!story.clues?.gaje,go:()=>goTo('gaje')},
 {short:'동도 독도등대로 가요',t:'밤의 독도등대에서 이야기 듣기',hint:'단서 다섯 개를 모으면 동도 독도등대에서 밤의 이야기가 시작돼요.',where:'light',done:()=>!!story.truth,go:()=>allClues()?goTo('light'):(closePanel(),note('단서 '+clueCount()+' / 5  ·  '+nextClueHint()))},
 {short:'괭이갈매기 쉼터로 가요',t:'괭이갈매기 둥지의 그물 치우기',hint:'괭이갈매기 쉼터에서 둥지가 놀라지 않게 그물을 걷어 내요.',where:'gullcliff',done:()=>!!story.netDone,go:()=>goTo('gullcliff')},
 {click:'답장',short:'아래 ‘편지’에서 답장을 써요',t:'하늘이에게 답장 보내기',hint:'독도에서 찍은 우산몬 사진으로 편지(L)에서 답장을 써요. 한가운데는 강치 자리로 남겨 둬요.',done:()=>!!story.sent,go:()=>storyBook()},
 {t:'동행 친구와 교감하기',hint:'동행 친구를 누르거나 R키 → 말 걸기·쓰다듬기·먹이 주기.',done:()=>Object.values(record.care||{}).some(c=>(c.talk||0)+(c.pet||0)+(c.feed||0)>0),go:()=>{closePanel();if(record.buddy&&state.follow)meetBuddy();else goTo('dodong',()=>walkAnimal(67))}},
 {t:'경치 보기',hint:'(조사) 지점을 살핀 뒤 ‘경치 보기’를 눌러 풍경을 감상해요.',done:()=>Object.keys(record.views||{}).length>0,go:()=>{const i=fieldScene()?state.f.points.findIndex((p,k)=>scenic(k)):-1;if(i>=0)walkTo(i,()=>viewpoint(i));else goTo('bongnae',()=>walkTo(1,()=>viewpoint(1)))}},
 {t:'공부 수첩 읽고 확인 문제 풀기',hint:'아래 ‘공부’(K)에서 한 쪽을 읽고 확인 문제를 풀어요.',done:()=>studyCount()>0&&Object.keys(record.learning.quiz).length>0,go:()=>studyBook()},
 {t:'도장 6개 모으기',hint:'도장(J)에서 남은 도장의 조건을 확인해요.',prog:()=>[record.stamps.length,6],go:()=>passport()},
 {t:'도감 사진 20종 모으기',hint:'장소마다 사는 우산몬이 달라요. 아래 ‘우산몬’(C)으로 이곳의 우산몬을 찾아요.',prog:()=>[count(record.album),20],go:()=>goNewSpecies()},
 {t:'전설의 우산몬 만나기',hint:()=>legendHint()||'소식이 들린 곳에서 금빛 기운의 우산몬을 찾아 사진을 찍어요.',done:()=>LEGEND_LADDER.some(([n])=>record.album[n]),go:()=>{const L=LEGEND_LADDER.find(([n])=>legendOpen(n)&&!record.album[n]);if(!L){closePanel();return note(legendHint())}const id=locations(L[0])[0];if(id)goTo(id,()=>walkAnimal(L[0]))}},
 {t:'전설의 우산몬과 친해지기',hint:'전설의 우산몬과 함께 걸으며 교감해 하트 4개를 모으면 사람 모습으로 바뀔 수 있어요.',done:()=>Object.keys(record.forms||{}).length>0,go:()=>{closePanel();if(record.buddy&&isLegend(record.buddy)&&state.follow)meetBuddy();else creatureList()}},
 {t:'새 장소 35곳에서 별 모으기',hint:'장소 이동(M) → 새 장소(N) 탭에서 가 보지 않은 곳을 찾아요.',prog:()=>[Object.keys(FIELDS).filter(id=>FIELDS[id].expansion===2&&discoveries(id)).length,35],go:()=>atlas(4)},
 {t:'우산몬 도감 100종 완성',hint:'모든 장소와 바닷속을 둘러봐요.',prog:()=>[count(record.album),100],go:()=>goNewSpecies()}
]
const goalDone=g=>{if(g.prog){const [a,b]=g.prog();return a>=b}return !!g.done()}
const goalText=g=>typeof g.hint==='function'?g.hint():g.hint

// ── 목표 누르기 → 그곳으로 이동하고, 도착하면 대상까지 걸어가요
function goTo(id,then){
 closePanel()
 if(state.id===id)return then?.()
 const t0=Date.now();move(id)
 const poll=()=>{if(state.id===id&&!busy&&!movie&&!panel.open)return setTimeout(()=>{if(state.id===id&&!panel.open)then?.()},350);if(Date.now()-t0<90000)setTimeout(poll,250)}
 setTimeout(poll,300)
}
function walkTo(i,then){
 const [x,y]=state.f.points[i]
 spotTarget(()=>({x,y}))
 if(Math.hypot(x-state.me.x,y-state.me.y)<40)return then()
 if(!(state.go(x,y,then)>0))then()
}
function walkPoint(pred){const i=state.f.points.findIndex(pred);if(i>=0){const p=state.f.points[i];spotTarget(()=>({x:p[0],y:p[1]}));visit(i,true)}else note('이곳에서는 다 살펴봤어요.')}
function walkPerson(actorIx){
 const p=state.people.find(p=>p.actor===actorIx);if(!p)return note('사람을 찾지 못했어요.')
 spotTarget(()=>p)
 const [x,y]=state.grid.nearby(p.x+(p.x>state.me.x?-55:55),p.y+8)
 if(!(state.go(x,y,()=>talk(p))>0))talk(p)
}
function walkAnimal(n){
 const a=state.animals.find(a=>a.n===n)
 if(!a){note(facts(n).name+' · 지금은 안 보여요. 조금 기다리거나 다른 시간에 와 봐요.');return}
 spotTarget(()=>state.animals.find(a=>a.n===n))
 const [x,y]=meetSpot(a)
 if(!(state.go(x,y,()=>observe(n))>0))observe(n)
}
function goNewSpecies(){
 const here=(SITES[state.id]||[]).map(p=>p[0]).find(n=>!record.album[n]&&legendOpen(n)&&state.animals.some(a=>a.n===n))
 if(here)return walkAnimal(here)
 for(const [id,list] of Object.entries(SITES)){const n=list.map(p=>p[0]).find(n=>n<100&&!record.album[n]&&legendOpen(n));if(n&&FIELDS[id]&&['land','pier','room'].includes(FIELDS[id].type))return goTo(id,()=>walkAnimal(n))}
 creatureList()
}
let goalClock=0,goalNow=-1
// v3.15 화면 위 가운데 ‘지금 할 일’ 막대: 할 일 · 한 줄 도움말 · ‘데려다줘’. 처음에는 단추를 줄이고, 갈 곳은 늘 노란 화살표로.
let goalIdle=0,goalNudged=false,lastGoalI=-1
function updateGoal(first=false){
 if(typeof state==='undefined'||!state)return
 const i=GOALS.findIndex(g=>!goalDone(g)),g=GOALS[i],chip=$('goalChip')
 easyHud()
 if(!g){chip.textContent='🎯 모든 목표 완료!';chip.title='탐험 목표 (O)';goalNow=GOALS.length;return}
 const p=g.prog?.(),tip=g.short||(typeof g.hint==='function'?g.hint():g.hint||'')
 const key=g.t+'|'+(p?p[0]:'')
 if(chip.dataset.key!==key){
  chip.dataset.key=key;chip.textContent=''
  const box=el('span','','gText');box.append(el('b',g.t+(p?'  '+Math.min(p[0],p[1])+'/'+p[1]:''),'gTitle'),el('small',tip,'gTip'))
  chip.append(el('span','🎯 지금 할 일','gTag'),box,el('span','▶ 데려다줘','gGo'))
  chip.title=goalText(g)
 }
 if(!first&&goalNow>=0&&i>goalNow){note('✓ 해냈어요! '+GOALS[goalNow].t+'   ·   다음: '+g.t);if(sound)score.jingle('stamp');chip.classList.remove('nudge');void chip.offsetWidth;chip.classList.add('done')}
 if(i!==lastGoalI){lastGoalI=i;goalIdle=0;goalNudged=false}
 goalNow=i
 goalAim(g)
 goalHint(g)
 goalDock(g)
 // 20초 동안 진행이 없으면 막대를 반짝이며 한 번 알려 준다
 if(!panel.open&&!movie&&!busy){goalIdle+=.5;if(goalIdle>=20&&!goalNudged){goalNudged=true;chip.classList.add('nudge');note('어디로 갈지 모르겠으면 위의 ‘▶ 데려다줘’를 눌러요.')}}
}
// 지금 장면에서 가야 할 곳(사람·우산몬·출입구)을 늘 노란 고리와 화살표로
function goalAim(g){
 if(guiding||!fieldScene()){if(!guiding&&state)state.spotTarget=null;return}
 let fn=null
 if(g.who!=null&&state.people.some(p=>p.actor===g.who))fn=()=>state.people.find(p=>p.actor===g.who)
 else if(g.animal&&state.animals.some(a=>a.n===g.animal))fn=()=>state.animals.find(a=>a.n===g.animal)
 else{
  const where=g.where
  if(where&&where!==state.id){const pt=state.f.points.find(p=>p[4]===where);if(pt)fn=()=>({x:pt[0],y:pt[1]})}
 }
 state.spotTarget=fn
}
// 처음에는 꼭 필요한 단추만: 첫 사진 전에는 도장·도감·공부·편지·시야·숨김·사진 단추를 감춘다
function easyHud(){
 const m=$('main');if(!m?.classList)return
 const easy=count(record.album)<1&&!record.stamps.length
 if(m.classList.contains('easy')&&!easy&&!m._easyNoted){m._easyNoted=true;setTimeout(()=>note('새 단추가 생겼어요!  도감 · 도장 · 편지 · 공부'),1800)}
 m.classList.toggle('easy',easy)
}
function goalBook(){
 const i=GOALS.findIndex(g=>!goalDone(g))
 show('탐험 목표   '+(i<0?GOALS.length:i)+' / '+GOALS.length,'compact')
 add('p','목표를 누르면 그곳까지 데려다줘요. 위에서부터 차례로 해 보면 탐험이 자연스럽게 이어져요.','fact')
 const box=add('div','','stations goals')
 GOALS.forEach((g,k)=>{
  const ok=goalDone(g),p=g.prog?.(),b=el('button',(ok?'✓ ':k===i?'▶ ':'')+g.t+(p?'  ('+Math.min(p[0],p[1])+'/'+p[1]+')':''),k===i?'chosen':'')
  b.append(el('b',ok?'완료':k===i?'지금 할 일':'다음'))
  b.onclick=()=>{if(!ok&&g.go){guide(g)}else{show(g.t,'compact');add('p',goalText(g),'fact');button('목표 목록',goalBook,'plain')}}
  box.append(b)
 })
}
// ── 경치 보기: 조사 지점에서 풍경을 천천히 둘러본다(안내 표시를 숨기고 카메라가 지점에서 장면 전체로 물러난다)
let viewing=null
const scenic=i=>['land','pier'].includes(state.f.type)&&!state.f.points[i][4]
function viewpoint(i){
 const [x,y,name,desc]=state.f.points[i]
 closePanel();halt();state.cancel()
 viewing={i,t:0,dur:9,x,y}
 record.views??={};record.views[state.id+':'+i]=true;remember()
 state.noCursor=true;$('main').classList.add('viewing')
 $('viewTitle').textContent=state.f.title+'  ·  '+name;$('viewText').textContent=desc;$('viewCap').hidden=false
 if(sound)score.sfx('select')
}
function viewStep(dt){
 viewing.t=Math.min(viewing.dur,viewing.t+dt)
 const k=viewing.t/viewing.dur,e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2
 state.pan={e,x:viewing.x,y:viewing.y}
}
function endView(){
 if(!viewing)return
 viewing=null;state.pan=null;state.noCursor=false;state.snapCamera=true
 $('main').classList.remove('viewing');$('viewCap').hidden=true
}
// ── 처음부터 다시 하기: 이 기기의 기록을 지우고 도동항에서 새로 시작한다(소리 설정은 남긴다)
function restartAsk(){
 show('처음부터 다시 할까요?','compact')
 add('p','도감 사진, 도장, 편지, 교감 기록, 공부 기록이 모두 지워지고 도동항에서 새로 시작해요. 되돌릴 수 없어요.','warn')
 add('small','지금 기록을 남겨 두고 싶으면 먼저 ‘기록 내보내기’로 파일을 저장해요. 나중에 ‘기록 합치기’로 다시 넣을 수 있어요.','source')
 const row=add('div','','actions')
 addAct(row,'기록 내보내기',saveLog)
 addAct(row,'처음부터 다시 하기',()=>{
  resetting=true
  try{localStorage.setItem('dokdo-migrated','1');localStorage.removeItem(SAVE_KEY)}catch{}
  location.reload()
 },true)
 addAct(row,'취소',closePanel)
}

// v3.23 지금 할 일 접기: 새 목표는 먼저 크게 뜨고, ‘나중에 할래’를 누르면 왼쪽 미니맵 아래 작은 표로 접힌다.
// 접힌 표를 누르면 다시 펼쳐진다. 접어 둔 목표가 끝나고 다음 목표가 생기면 다시 크게 뜬다.
let goalHome=null
function goalDock(g){
 const bar=$('goalBar'),stack=$('sideStack');if(!bar||!stack||typeof stack.prepend!=='function')return
 if(!goalHome)goalHome=bar.parentNode
 const docked=!!g&&record.goalDock===g.t
 bar.classList.toggle('docked',docked)
 const host=docked?stack:goalHome
 if(bar.parentNode!==host)docked?stack.prepend(bar):goalHome.insertBefore(bar,$('sideStack'))
 $('goalLater').hidden=docked||!g
}
function goalLater(){
 const g=GOALS[goalNow];if(!g)return
 record.goalDock=g.t;remember();goalDock(g)
 note('지금 할 일은 왼쪽 지도 아래에 접어 뒀어요. 누르면 다시 펼쳐져요.')
}
function goalUndock(){record.goalDock='';remember();goalDock(GOALS[goalNow])}
