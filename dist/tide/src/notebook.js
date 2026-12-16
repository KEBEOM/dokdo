// v3.00 공부 수첩. 기존 독도 탐험대 판의 공부 8쪽, 확인 문제, 지명 사전, 배움의 기록, 자료 출처를 이 판의 창으로 옮겼다.
// 자료는 data/learning.json(scripts/tide/export-learning.mjs가 기존 판 study.js·learning.js·knowledge.js에서 만든다).
// 출처는 제목만 글자로 보여 주고 바깥 링크는 두지 않는다. 점수나 등급 없이 스스로 확인하는 용도다.
const studyCount=()=>LEARN.pages.filter(p=>record.learning.read[p.id]).length
const conceptTitle=c=>LEARN.concepts.find(x=>x.id===c)?.title||c
function mix(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function mergeLearning(src){
 if(!src||typeof src!=='object')return
 for(const [k,v] of Object.entries(src.read||{}))if(v===true&&LEARN.pages.some(p=>p.id===k))record.learning.read[k]=true
 for(const [c,r] of Object.entries(src.quiz||{})){
  if(!LEARN.concepts.some(x=>x.id===c)||!r||!Number.isFinite(r.tries))continue
  const mine=record.learning.quiz[c]
  if(!mine||r.tries>mine.tries)record.learning.quiz[c]={tries:Math.max(0,r.tries|0),right:Math.max(0,Math.min(r.tries|0,r.right|0)),last:Number(r.last)||0}
 }
}
function studyTabs(active){
 const tabs=add('div','','tabs studyTabs')
 for(const [k,label,fn] of [['study','독도 공부',()=>studyBook()],['quiz','확인 문제',quizIndex],['place','지명 사전',placeBook],['log','배움의 기록',learnLog],['src','자료 출처',sourceBook]]){
  const b=el('button',label,k===active?'chosen':'');b.onclick=fn;tabs.append(b)
 }
}
function studyBook(id=null){
 const at=LEARN.pages.findIndex(p=>p.id===id),p=LEARN.pages[at]
 if(!p){
  show('공부 수첩   '+studyCount()+' / '+LEARN.pages.length)
  studyTabs('study')
  add('p','독도에 관한 지식을 언제든 펼쳐 읽어요. 다 읽은 쪽은 확인 문제로 스스로 점검해 봐요.','fact')
  const box=add('div','','stations')
  LEARN.pages.forEach((q,i)=>{const b=el('button',q.icon+'  '+(i+1)+'. '+q.title);b.append(el('b',record.learning.read[q.id]?'✓ 읽음':'읽기'));b.onclick=()=>studyBook(q.id);box.append(b)})
  return
 }
 const first=!record.learning.read[p.id]
 if(first){record.learning.read[p.id]=true;remember()}
 show(p.title);studyTabs('study')
 add('small','독도 공부   ·   '+(at+1)+' / '+LEARN.pages.length+(first?'   ·   ✓ 읽은 쪽에 넣었어요':''),'source')
 const list=add('ul','','studyPoints');for(const t of p.points)list.append(el('li',t))
 if(p.timeline){const ol=add('ol','','studyTime');for(const [y,t] of p.timeline){const li=el('li');li.append(el('b',y),el('span',t));ol.append(li)}}
 const quizRow=add('div','','actions')
 for(const c of p.concepts)addAct(quizRow,'확인 문제  ·  '+conceptTitle(c),()=>quiz(c,()=>studyBook(p.id)),true)
 const nav=add('div','','actions')
 addAct(nav,'← 앞 쪽',()=>studyBook(LEARN.pages[at-1].id)).disabled=at===0
 addAct(nav,'목차',()=>studyBook())
 addAct(nav,'다음 쪽 →',()=>studyBook(LEARN.pages[at+1].id)).disabled=at===LEARN.pages.length-1
 add('small','근거 자료   ·   '+p.sources.join('  ·  '),'source')
 if(sound)score.sfx('talk')
}
function quiz(c,back=quizIndex,set=null,i=0,right=0){
 set??=mix(LEARN.questions.filter(q=>q.concept===c)).slice(0,3)
 const q=set[i];if(!q)return back()
 show('확인 문제  ·  '+conceptTitle(c))
 add('small',(i+1)+' / '+set.length+'   ·   답을 고르면 설명이 나와요.','source')
 add('p',q.prompt,'fact')
 const box=add('div','','quizChoices'),order=mix(q.options.map((_,k)=>k))
 for(const k of order){const b=el('button',q.options[k]);b.onclick=()=>pick(k,b);box.append(b)}
 box.children[0]?.focus({preventScroll:true})
 function pick(k,b){
  if(box.dataset.done)return
  box.dataset.done='1'
  const ok=k===q.answer
  for(const x of box.children)x.disabled=true
  b.classList.add(ok?'right':'wrong');box.children[order.indexOf(q.answer)].classList.add('right')
  const r=record.learning.quiz[c]??={tries:0,right:0,last:0};r.tries++;if(ok)r.right++;r.last=Date.now();remember()
  add('p',(ok?'✓ 맞았어요!   ':'✗ 다시 살펴봐요.   ')+q.explanation,ok?'reward':'warn')
  if(q.source)add('small','근거   ·   '+q.source,'source')
  if(sound)score.sfx(ok?'select':'talk')
  const row=add('div','','actions'),score2=right+(ok?1:0)
  if(i+1<set.length)addAct(row,'다음 문제',()=>quiz(c,back,set,i+1,score2),true).focus({preventScroll:true})
  else{add('p',set.length+'문제 중 '+score2+'문제를 맞혔어요. 틀린 문제는 공부 수첩에서 다시 읽어 봐요.','reward');addAct(row,'새 문제로 다시',()=>quiz(c,back),true).focus({preventScroll:true})}
  addAct(row,'돌아가기',back)
 }
}
function quizIndex(){
 show('확인 문제');studyTabs('quiz')
 add('p','개념마다 세 문제씩 무작위로 나와요. 틀려도 설명을 읽고 다시 풀 수 있어요.','fact')
 const box=add('div','','stations')
 for(const c of LEARN.concepts){const r=record.learning.quiz[c.id],b=el('button',c.title);b.append(el('b',r?'정답 '+r.right+' / '+r.tries:'풀어 보기'));b.onclick=()=>quiz(c.id,quizIndex);box.append(b)}
}
function placeBook(){
 show('지명 사전   '+LEARN.places.length+'곳');studyTabs('place')
 add('p','국가지명위원회가 정한 독도의 이름들이에요. 이름마다 뜻과 이야기가 담겨 있어요.','fact')
 const box=add('div','','placeList')
 for(const p of LEARN.places){const d=el('div');d.append(el('b',p.name),el('small',p.where),el('p',p.origin));box.append(d)}
}
function learnLog(){
 show('배움의 기록');studyTabs('log')
 const tried=Object.keys(record.learning.quiz).length
 add('p','읽은 쪽 '+studyCount()+' / '+LEARN.pages.length+'   ·   확인한 개념 '+tried+' / '+LEARN.concepts.length,'reward')
 add('small','점수나 등급은 없어요. 여러 번 읽고 풀어 본 기록만 남겨요.','source')
 const box=add('div','','stations')
 for(const c of LEARN.concepts){const r=record.learning.quiz[c.id],b=el('button',c.title+'   ('+c.standard+')');b.append(el('b',r?'정답 '+r.right+' / '+r.tries:'아직'));b.onclick=()=>quiz(c.id,learnLog);box.append(b)}
}
function sourceBook(){
 show('자료 출처');studyTabs('src')
 const box=add('div','','placeList')
 for(const [who,doc,use] of LEARN.kbSources){const d=el('div');d.append(el('b',who+'  '+doc),el('p',use));box.append(d)}
 add('small',LEARN.kbNote,'source')
 add('small','우산몬, 마을 가게, 학교, 인물 대사는 학습용 창작이에요. 게임 속 위치는 실제 서식지와 다를 수 있어요.','source')
 if(CLASSIC)button('예전 판(v2.07 타일 지도판) 열기',()=>{remember();location.assign(CLASSIC)},'plain')
}
