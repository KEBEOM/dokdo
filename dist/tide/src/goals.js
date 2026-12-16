// 독도 탐험대 v3.03 · 탐험 목표, 경치 보기, 처음부터 다시 하기
// ── 탐험 목표: 학생이 다음에 무엇을 할지 알 수 있게, 지금 할 일 하나를 왼쪽 위에 보여 주고 전체 목록은 G로 연다.
const GOALS=[
 {t:'김 박사님과 이야기하기',hint:'도동항의 ‘김 박사의 연구소’에 들어가 김 박사님을 눌러 이야기를 들어요.',where:'lab',done:()=>!!record.talked?.[2],go:()=>goTo('lab',()=>walkPerson(2))},
 {t:'첫 우산몬 사진 찍기',hint:'도동항 부두의 괭이갈매기를 누르고 ‘사진 찍기’를 눌러요.',where:'dodong',done:()=>count(record.album)>=1,go:()=>goTo('dodong',()=>walkAnimal(67))},
 {t:'우산몬과 인사하고 함께 걷기',hint:'사진을 찍은 뒤 ‘인사하기’ → ‘같이 갈래?’ → ‘함께 출발’.',where:'dodong',done:()=>!!record.buddy||Object.keys(record.friends||{}).length>0,go:()=>goTo('dodong',()=>walkAnimal(67))},
 {t:'동행 친구와 교감하기',hint:'동행 친구를 누르거나 R키 → 말 걸기·쓰다듬기·먹이 주기.',done:()=>Object.values(record.care||{}).some(c=>(c.talk||0)+(c.pet||0)+(c.feed||0)>0),go:()=>{closePanel();if(record.buddy&&state.follow)meetBuddy();else goTo('dodong',()=>walkAnimal(67))}},
 {t:'독도행 여객선 타기',hint:'도동항의 ‘(이동) 독도행 승선’ 금빛 포탈로 걸어가요.',where:'dodong',done:()=>visits.has('dokdo'),go:()=>goTo('dodong',()=>walkPoint(p=>p[4]==='dokdo'))},
 {t:'동도 부두 조사하기',hint:'동도 부두의 ‘(조사)’ 표시를 하나 살펴봐요.',where:'dokdo',done:()=>[...found].some(k=>k.startsWith('dokdo:')),go:()=>goTo('dokdo',()=>walkPoint((p,i)=>!p[4]&&!found.has('dokdo:'+i)))},
 {t:'독도등대까지 가상 탐사',hint:'동도 부두에서 ‘(이동) 동도 독도등대’ 포탈로 올라가요.',where:'dokdo',done:()=>visits.has('light'),go:()=>state.id==='light'?closePanel():goTo('dokdo',()=>walkPoint(p=>p[4]==='light'))},
 {t:'경치 보기',hint:'(조사) 지점을 살핀 뒤 ‘경치 보기’를 눌러 풍경을 감상해요.',done:()=>Object.keys(record.views||{}).length>0,go:()=>{const i=fieldScene()?state.f.points.findIndex((p,k)=>scenic(k)):-1;if(i>=0)walkTo(i,()=>viewpoint(i));else goTo('bongnae',()=>walkTo(1,()=>viewpoint(1)))}},
 {t:'하늘이에게 답장 보내기',hint:'독도에서 우산몬을 찍은 뒤 편지(L)에서 답장을 써요.',done:()=>!!story.sent,go:()=>storyBook()},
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
 if(Math.hypot(x-state.me.x,y-state.me.y)<40)return then()
 if(!(state.go(x,y,then)>0))then()
}
function walkPoint(pred){const i=state.f.points.findIndex(pred);if(i>=0)visit(i,true);else note('이곳에서는 다 살펴봤어요.')}
function walkPerson(actorIx){
 const p=state.people.find(p=>p.actor===actorIx);if(!p)return note('사람을 찾지 못했어요.')
 const [x,y]=state.grid.nearby(p.x+(p.x>state.me.x?-55:55),p.y+8)
 if(!(state.go(x,y,()=>talk(p))>0))talk(p)
}
function walkAnimal(n){
 const a=state.animals.find(a=>a.n===n)
 if(!a){note(facts(n).name+' · 지금은 안 보여요. 조금 기다리거나 다른 시간에 와 봐요.');return}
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
function updateGoal(first=false){
 if(typeof state==='undefined'||!state)return
 const i=GOALS.findIndex(g=>!goalDone(g)),g=GOALS[i],chip=$('goalChip')
 if(!g){chip.textContent='🎯 모든 목표 완료!';chip.title='탐험 목표 (O)';goalNow=GOALS.length;return}
 const p=g.prog?.()
 const text='🎯 '+g.t+(p?'  '+Math.min(p[0],p[1])+'/'+p[1]:'')
 if(chip.textContent!==text){chip.textContent=text;chip.title='탐험 목표 (O) · '+goalText(g)}
 if(!first&&goalNow>=0&&i>goalNow){note('✓ 목표 완료: '+GOALS[goalNow].t+'   ·   다음 목표: '+g.t);if(sound)score.jingle('stamp')}
 goalNow=i
}
function goalBook(){
 const i=GOALS.findIndex(g=>!goalDone(g))
 show('탐험 목표   '+(i<0?GOALS.length:i)+' / '+GOALS.length,'compact')
 add('p','목표를 누르면 그곳까지 데려다줘요. 위에서부터 차례로 해 보면 탐험이 자연스럽게 이어져요.','fact')
 const box=add('div','','stations goals')
 GOALS.forEach((g,k)=>{
  const ok=goalDone(g),p=g.prog?.(),b=el('button',(ok?'✓ ':k===i?'▶ ':'')+g.t+(p?'  ('+Math.min(p[0],p[1])+'/'+p[1]+')':''),k===i?'chosen':'')
  b.append(el('b',ok?'완료':k===i?'지금 할 일':'다음'))
  b.onclick=()=>{if(!ok&&g.go){note('🎯 '+g.t+'  ·  '+goalText(g));g.go()}else{show(g.t,'compact');add('p',goalText(g),'fact');button('목표 목록',goalBook,'plain')}}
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
