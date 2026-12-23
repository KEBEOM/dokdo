const SAVE_KEY='usan-journey-01'
let record={album:{},seen:{},buddy:0,actor:0,sound:true,started:false,stamps:[],visits:[],found:[]}
try{const r=JSON.parse(localStorage.getItem(SAVE_KEY));if(r?.album&&r.seen)Object.assign(record,r)}catch{}
// v3.00 공부 수첩 기록: 읽은 쪽(read)과 개념별 확인 문제(quiz)
record.learning??={};record.learning.read??={};record.learning.quiz??={}
// v3.00 예전 판 기록 이어받기: 이 판의 기록이 없을 때 한 번만 읽는다.
// dokdomon-save-v1(타일 지도판): 관찰한 우산몬·대원·공부 기록 · dokdo100/65/47-v1(장면 100판): 조사 지점·방문지.
// 사진(도감 촬영지)은 장소가 남아 있지 않아 옮기지 않는다. 다시 찍으면 된다.
let migratedNote=''
try{
 if(!localStorage.getItem(SAVE_KEY)&&!localStorage.getItem('dokdo-migrated')){
  try{localStorage.setItem('dokdo-migrated','1')}catch{}
  const old=JSON.parse(localStorage.getItem('dokdomon-save-v1')||'null'),rec=JSON.parse(localStorage.getItem('dokdo100-v1')||localStorage.getItem('dokdo65-v1')||localStorage.getItem('dokdo47-v1')||'null')
  const valid=k=>typeof k==='string'&&(([id,i])=>FIELDS[id]?.points[+i]!==undefined)(k.split(':'))
  if(old?.started||rec){
   let seen=0
   for(const n of [...(Array.isArray(old?.seen)?old.seen:[]),...(Array.isArray(old?.caught)?old.caught:[])])if(Number.isInteger(n)&&n>=1&&n<=100&&!record.seen[n]){record.seen[n]=true;seen++}
   if(old?.avatar==='boy')record.actor=1
   for(const k of Object.keys(old?.flags||{}))if(k.startsWith('study:'))record.learning.read[k.slice(6)]=true
   for(const [c,r] of Object.entries(old?.learning||{}))if(r&&Number.isFinite(r.attempts)&&r.attempts>0)record.learning.quiz[c]={tries:r.attempts,right:Number(r.correct)||0,last:Number(r.last)||0}
   if(rec){
    record.found=[...new Set([...record.found,...(Array.isArray(rec.found)?rec.found:[]).filter(valid)])]
    record.visits=[...new Set([...record.visits,...(Array.isArray(rec.visits)?rec.visits:[]).filter(k=>Object.hasOwn(FIELDS,k))])]
   }
   record.migratedFrom=[old?.started&&'dokdomon-save-v1',rec&&'dokdo100-v1'].filter(Boolean)
   migratedNote='예전 판 기록을 이어받았어요  ·  관찰 '+seen+'종  ·  조사 '+record.found.length+'곳'
  }
 }
}catch{}
let saving=true,resetting=false,filterBook='전체',bookWord='',pinned=0
const count=o=>Object.keys(o).length
function updateCounter(){
 $('albumCount').textContent=count(record.album)+' / 100'
 $('nearCount').textContent=(SITES[state.id]||[]).filter(([n])=>!record.album[n]&&legendOpen(n)).length
 $('mission').textContent=record.stamps.length+' / 6'
}
function remember(){
 if(resetting)return
 record.found=[...found];record.visits=[...visits];record.actor=actor;record.sound=sound
 if(state&&record.started)record.location=[state.id,Math.round(state.me.x/state.f.span),Math.round(state.me.y/state.f.span)]
 try{localStorage.setItem(SAVE_KEY,JSON.stringify(record));saving=true}catch{saving=false}
 if(state)updateCounter()
}
const badges=[
 ['첫 셔터','우산몬 사진을 한 장 찍어요.',()=>count(record.album),1,'dodong'],
 ['바람의 길','조류 우산몬 세 종류를 찍어요.',()=>howMany(m=>m.kind==='조류'),3,'dokdo'],
 ['숲의 친구들','식물이나 곤충 네 종류를 찍어요.',()=>howMany(m=>m.id<=33),4,'nari'],
 ['푸른 바다','수중 관찰 화면에서 다섯 종류를 찍어요.',()=>count(record.under),5,'dsea'],
 ['두 섬 사이','동도 부두와 서도 관찰 화면을 방문해요.',()=>['dokdo','seodo'].filter(id=>visits.has(id)).length,2,'dokdo'],
 ['기억의 바위','가제바위에서 강치의 옛 기록을 남겨요.',()=>Number(!!record.album[100]),1,'gaje']
]
record.under??={}
function howMany(test){return DATA.species.filter(m=>record.album[m.id]&&test(m)).length}
function awardBadges(){
 const unlocked=[]
 badges.forEach(([label,task,calc,target],i)=>{
  if(calc()>=target&&!record.stamps.includes(i)){record.stamps.push(i);unlocked.push(label)}
 })
 remember()
 if(unlocked.length){if(sound)score.jingle(record.stamps.length===6?'legend':'stamp');return record.stamps.length===6?'도장 6개 완성! 여행 엽서가 열렸어요.':'새 도장  ✦  '+unlocked.join(' · ')}
 return ''
}
function thumbnail(n,cls=''){
 const e=el('canvas','',cls);e.width=e.height=256;e.setAttribute?.('aria-label',facts(n).name)
 const key=String(n).padStart(3,'0'),[u,v,w,h]=MONSTER_DOTS.frames[key]
 const z=232/Math.max(w,h);dot(e.getContext('2d'),images.wild,n,128,Math.round(128+h*z/2),232,false);return e
}
function routeTo(id,n=0){
 pinned=n
 if(state.id===id){closePanel();if(n)note(facts(n).name+" · 노란 원을 찾아보세요.");else note('지금 있는 곳이에요.');return}
 return move(id)
}
function focusSpecies(n){
 pinned=n
 if(!(SITES[state.id]||[]).some(p=>p[0]===n)){pinned=0;return}
 observe(n)
}
function creatureList(){
 show(state.f.title+' · 우산몬')
 if(record.buddy)button(facts(record.buddy).name+(humanForm(record.buddy)?'(사람 모습)':'')+'에게 말 걸기  ·  R',meetBuddy,'action sun')
 const list=(SITES[state.id]||[]).filter(([n])=>legendOpen(n))
 const hidden=(SITES[state.id]||[]).some(([n])=>!legendOpen(n))
 if(hidden)add('small','✦ 이곳 어딘가에 전설의 우산몬 기운이 있어요. '+legendHint(),'reward')
 add('small',list.length?'이름을 누르면 관찰할 수 있어요. 첫 사진은 도감에 남아요.':'이곳은 우산몬이 쉬는 곳과 떨어져 있어요. 가까운 바닷가나 숲을 찾아볼까요?')
 let box=add('div','','creatures')
 for(const [n]of list)box.append(animalButton(n,()=>focusSpecies(n)))
 if(!list.length)for(const id of ['dodong','nari','dokdo','usea'])button(FIELDS[id].title,()=>routeTo(id),'action')
 button('우산몬 도감 열기',()=>book())
}
function animalButton(n,fn,hide=false){
 let m=facts(n),btn=el('button','',hide?'mystery':'')
 btn.append(el('span',String(n).padStart(3,'0'),'dexNumber'),thumbnail(n),el('b',m.name),el('small',record.buddy===n?'동행 중':record.album[n]?'✓ 촬영 완료':record.seen[n]?'관찰함':n===100?'옛 기록':'미관찰'))
 btn.onclick=fn;return btn
}
function book(reset=false){
 if(reset){filterBook='전체';bookWord=''}
 show('우산몬 도감  '+count(record.album)+' / 100','fieldBook')
 const tabs=add('div','','selectors'),bar=add('div','','finder'),input=el('input')
 input.type='search';input.placeholder='이름이나 만나는 장소 찾기';input.value=bookWord;bar.append(input)
 const info=add('small'),box=add('div','','creatures')
 const categories=['전체','미촬영','사진첩','식물','곤충','조류','바다','옛 기록']
 const accept=m=>filterBook==='전체'||filterBook==='미촬영'&&!record.album[m.id]||filterBook==='사진첩'&&record.album[m.id]||filterBook===m.kind||filterBook==='바다'&&m.id>=34&&m.id<=66||filterBook==='옛 기록'&&m.id===100
 function fill(){
  box.replaceChildren()
  for(const b of tabs.children)b.className=b.textContent===filterBook?'active':''
  const query=bookWord.trim().replace(/\s/g,'')
  const list=DATA.species.filter(m=>accept(m)&&(!query||(m.name+locations(m.id).map(id=>FIELDS[id].title).join('')).replace(/\s/g,'').includes(query)))
  info.textContent=list.length?'관찰 '+count(record.seen)+'종   ·   목록 '+list.length+'종   ·   이름을 누르면 만날 곳을 알려 줘요.':'해당하는 우산몬이 없어요.'
  for(const m of list)box.append(animalButton(m.id,()=>detail(m.id),!record.seen[m.id]))
 }
 for(const title of categories){
  let b=el('button',title);b.onclick=()=>{filterBook=title;fill()};tabs.append(b)
 }
 input.oninput=()=>{bookWord=input.value;fill()};fill()
}
function factBlock(m){
 if([75,76,84].includes(m.id))add('small','이동 중인 새를 상상한 장면이에요. 이곳에서 번식하거나 늘 산다는 뜻은 아니에요.','warn')
 add('p',m.look,'fact')
 add('small','사는 곳   ·   '+m.home)
 if(m.dokdo)add('p',m.dokdo,'fact')
 if(m.check)add('small',m.check,'warn')
 if(m.protect)add('small',m.protect,'warn')
 if(m.src?.length)add('small','자료   '+m.src.join(' · '),'source')
}
function realPhoto(n,back){
 const m=facts(n)
 show(m.name+' · 실제 생물')
 const img=add('img','','photograph');img.src=DATA.photos[n];img.alt=m.credit.name
 add('small','사진   '+m.credit.by+'   ·   '+m.credit.license+'   ·   '+m.credit.name+(m.credit.note?' · '+m.credit.note:''),'source')
 add('p',m.group+(m.sci?'  ·  '+m.sci:''),'fact')
 factBlock(m)
 button('돌아가기',back)
}
function detail(n){
 const m=facts(n),id=record.album[n]
 show(m.name+'   ·   '+String(n).padStart(3,'0'),'entryScreen')
 const top=add('div','','speciesHead');top.append(thumbnail(n),el('b',n===100?'강치의 기억  ·  현재는 절멸한 종이에요.':m.kind+'   ·   '+(id?'첫 촬영지  '+FIELDS[id].title:m.home)))
 if(id){
  const cv=add('canvas','','photoCard')
  makePost(cv,n,id)
  const row=add('div','','actions')
  addAct(row,'사진 저장',()=>download(cv,n),true)
  if(n!==100){if(record.buddy===n||state.animals?.some(p=>p.n===n))addAct(row,helloLabel(n),()=>meet(n));else addAct(row,'만나러 가기',()=>routeTo(locations(n).includes(id)?id:locations(n)[0],n))}
 }
 if(record.buddy===n)button('말 걸기 · 쓰다듬기 · 간식',visitFriend,'action sun')
 if(record.seen[n]){button('실제 생물 사진과 설명',()=>realPhoto(n,()=>detail(n)),'plain')}
 else add('p',n===100?'옛 기록 속 우산몬을 만나 보세요.':'아직 만나지 못했어요. 아래 장소에서 찾아보세요.')
 add('small','게임에서 만나는 곳   ·   실제 서식 위치와 다를 수 있어요.','source')
 const links=add('div','','selectors')
 for(const place of locations(n))addAct(links,FIELDS[place].title+' ›',()=>routeTo(place,n))
 button('도감 목록으로',()=>book(),'plain')
}
function addAct(row,txt,fn,primary=false){
 const btn=el('button',txt,primary?'sun':'');btn.onclick=fn;row.append(btn);return btn
}
function toggleBuddy(n){
 if(!record.album[n]||n===100)return
 const prev=record.buddy,origin=state.animals.find(p=>p.n===n)
 if(prev!==n&&!origin)return
 if(n!==prev&&(!greeting||greeting.step!==2||greeting.n!==n))return
 state.returning??={}
 if(prev&&state.follow)state.returning[prev]={...state.follow}
 record.buddy=prev===n?0:n
 if(record.buddy)record.friends[n]=true
 state.follow=record.buddy?{...origin}:null
 delete state.returning[record.buddy]
 state.traces=[];state.anchor=null;state.lastFollow=clock
 state.buddy=record.buddy;state.walkedTogether=0
 remember();closePanel();paint()
 if(sound&&record.buddy)score.jingle('join')
 note(facts(n).name+(record.buddy?' · 함께 걷기 시작! 친구를 누르거나 R로 말 걸기':' · 동행을 마쳤다!'))
}
async function makePost(cv,n,id){
 const img=images[sceneArt(id)]||await loadFree(DATA.imgs[sceneArt(id)]).then(a=>images[sceneArt(id)]=a)
 snapshot(cv.getContext('2d'),img,images.wild,n,id);cv.ready=true
}
function loadFree(src){return new Promise((ok,bad)=>{const a=new Image();a.onload=()=>ok(a);a.onerror=bad;a.src=src})}
function download(cv,n){
 if(!cv.ready)return
 const a=el('a');a.download='독도탐험대-'+(n==='letter'?'하늘이에게-보낸-엽서':n===null?state.f.title:n?facts(n).name:'여행엽서')+'.png'
 try{a.href=cv.toDataURL("image/png")}catch{add("p","이 브라우저에서 로컬 그림 저장을 제한했어요. 한 파일 실행판으로 열어 주세요.","warn");return}document.body.append(a);a.click();a.remove();add('small','✓ 파일 다운로드를 요청했어요.','reward')
}
function observe(n,afterShot=null){
 const m=facts(n),id=state.id
 if(!m||!SITES[id]?.some(x=>x[0]===n)||!legendOpen(n))return
 pinned=0;record.seen[n]=true;remember()
 show(n===100?'강치 · 옛 기록':m.name+'  ·  관찰 완료','observation')
 const cv=add('canvas','','photoCard');makePost(cv,n,id)
 const bar=add('div','','actions')
 const message=add('small',record.album[n]?'도감에 사진이 있어요. 이곳에서도 찍어 볼까요?':'셔터를 눌러 첫 사진을 도감에 남겨요.','reward')
 add('p',[75,76,84].includes(n)?'이동 중인 새예요. 주로 사는 곳은 '+m.home+'이에요. '+m.look:n===100?'강치는 지금은 볼 수 없는 동물이에요. 옛 모습을 상상해 만든 우산몬이랍니다.':m.look,'fact')
 function shot(){
  let stamp=afterShot?.stamp
  if(!afterShot){
  if(storyPhoto(n,id)){story.photos[n]=id;updateLetter()}
  if(!record.album[n])record.album[n]=id
  if(state.f.type==='dive')record.under[n]=true
  if(sound)score.sfx('select')
  stamp=awardBadges();const news=legendNews();if(news)stamp=(stamp?stamp+'  ·  ':'')+news
  if(shotMoments(n,id,()=>observe(n,{stamp})))return
  }
  message.textContent='✓ '+m.name+obj(m.name)+' 촬영했다!  '+(stamp||'도감에 '+count(record.album)+'종을 담았어요.')
  const fresh=Object.values(record.moments).filter(o=>!o.watched).length
  if(fresh)message.textContent+='　·　추억 앨범에 새 장면 '+fresh+'개'
  cv.className='photoCard flash';bar.replaceChildren()
  addAct(bar,'사진 저장',()=>download(cv,n))
  if(n!==100)addAct(bar,helloLabel(n),()=>meet(n))
  if(storyPhoto(n,id))addAct(bar,'답장 쓰기',()=>previewReply(n,id),true)
  addAct(bar,'계속 탐험',()=>{closePanel();note(m.name+obj(m.name)+' 촬영했다!')},true)
  if(stamp)button(record.stamps.length===6?'여행 엽서 보기':'탐험 도장 보기',passport,'plain')
 }
 if(afterShot){shot();return}
 const shutter=addAct(bar,'사진 찍기',shot,true)
 if(record.album[n]&&n!==100)addAct(bar,helloLabel(n),()=>meet(n))
 addAct(bar,'실제 사진',()=>realPhoto(n,()=>observe(n)))
 addAct(bar,'돌아가기',()=>{closePanel();note(m.name+obj(m.name)+' 관찰했다!')})
 button('도감에서 보기',()=>detail(n),'plain')
 shutter.focus({preventScroll:true})
}
function passport(){
 show('탐험 도장   '+record.stamps.length+' / 6','badgesScreen')
 if(record.stamps.length===6){
  const cv=add('canvas','','photoCard');postcard(cv);button('여행 엽서 저장',()=>download(cv,0))
 }else add('p','순서는 자유예요. 도장을 모두 모으면 내 여행 엽서를 만들 수 있어요.','fact')
 const box=add('div','','stamps')
 badges.forEach(([label,task,calc,target,id],i)=>{
  const done=record.stamps.includes(i),b=el('button','',done?'done':'')
  b.append(el('b',(done?'★ ':'◇ ')+label),el('span',task),el('small',done?'완료':Math.min(calc(),target)+' / '+target+'   ·   '+FIELDS[id].title+' ›'))
  b.onclick=()=>routeTo(i===4&&visits.has('dokdo')?'seodo':id);box.append(b)
 })
 add('small',saving?'자동 저장 중   ·   방문 '+visits.size+'곳   ·   관찰 '+count(record.seen)+'종':'지금은 이 창에서만 기록돼요. 브라우저 저장 권한을 확인하세요.','source')
 button('현재 장소 수첩',journal)
 const actions=add('div','','actions')
 addAct(actions,'기록 내보내기',saveLog);addAct(actions,'기록 합치기',restoreLog)
 add('small','다른 기기에서 계속할 땐 기록 파일을 옮겨 합쳐요. 지금까지 찍은 사진과 도장은 유지돼요.','source')
}
function postcard(cv){
 const c=cv.getContext('2d');cv.width=960;cv.height=600
 c.drawImage(images.uiMain,0,0,960,540);c.drawImage(images.uiLogo,240,9,480,160)
 tileBox(c,293,344,374,92,13,ink)
 lettering(c,'여섯 도장  ★  탐험 완료',480,374,27,gold,'center')
 lettering(c,visits.size+'곳 방문   ·   우산몬 '+count(record.album)+'종 촬영',480,410,22,cream,'center')
 c.fillStyle=cream;c.fillRect(0,522,960,78)
 const chosen=Object.keys(record.album).slice(-10)
 chosen.forEach((n,i)=>dot(c,images.wild,n,480+(i-(chosen.length-1)/2)*85,591,61))
 cv.ready=true
}
function scenery(){
 const clean=el('canvas')
 clean.width=canvas.width;clean.height=canvas.height
 render(clean.getContext('2d'),{...state,seen:Object.fromEntries(state.animals.map(a=>[a.n,true])),focus:0,target:()=>null,noCursor:true},images,zoom,clock,false,found)
 show('여행 사진 · '+state.f.title,'observation')
 const cv=add('canvas','','photoCard')
 cv.width=clean.width;cv.height=clean.height+105
 const c=cv.getContext('2d');c.drawImage(clean,0,0)
 c.fillStyle=ink;c.fillRect(0,clean.height,cv.width,105)
 c.fillStyle='#66dec5';c.fillRect(0,clean.height,cv.width,6)
 lettering(c,state.f.title,32,clean.height+55,38,cream,'left',cv.width*.54)
 lettering(c,'독도 탐험대',cv.width-32,clean.height+55,31,gold,'right',cv.width*.34)
 cv.ready=true
 add('small','현재 장면에서 안내 표시를 뺀 사진이에요. 확대하거나 이동해서 다른 구도로 찍어 보세요.')
 button('사진 저장',()=>download(cv,null))
 button('다시 둘러보기',closePanel,'plain')
}
function saveLog(){
 remember()
 const a=el('a')
 a.download='독도-탐험기록.json'
 a.href='data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify({format:SAVE_KEY,record},null,1))
 document.body.append(a);a.click();a.remove();add('small','✓ 파일 다운로드를 요청했어요.','reward')
}
function mergeLog(input){
 const {format,record:r}=input
 if(format!==SAVE_KEY||!r?.album||!r?.seen||!Array.isArray(r.visits)||!Array.isArray(r.found))throw Error('format')
 for(const {id:n} of DATA.species){
  if(r.seen[n])record.seen[n]=true
  if(wasHere(n,r.album[n])){
   if(!record.album[n])record.album[n]=r.album[n]
   record.seen[n]=true
   if(n<100&&(r.friends?.[n]===true||r.buddy===n))record.friends[n]=true
   if(n<100&&r.care?.[n]){
    const current=pastCare(record,n),incoming=pastCare(r,n)
    for(let k of Object.keys(current))current[k]=Math.max(current[k],incoming[k])
    record.care[n]=current
   }
   if(r.under?.[n]&&locations(n).some(k=>FIELDS[k].type==='dive'))record.under[n]=true
  }
 }
 for(const [k,f] of Object.entries(FIELDS)){
  if(r.visits.includes(k))visits.add(k)
  f.points.forEach((p,i)=>{if(r.found.includes(k+':'+i))found.add(k+':'+i)})
 }
 mergeLearning(r.learning)
 loadStory({photos:r.album});loadStory(r.story);updateLetter();awardBadges();restoreMoments(r)
}
function restoreLog(){
 const input=el('input');input.type='file';input.accept='.json,application/json'
 input.onchange=async()=>{
  const file=input.files[0];if(!file)return
  try{
   if(file.size>300000)throw Error('size')
   mergeLog(JSON.parse(await file.text()));passport();add('p','기존 기록에 불러온 탐험 기록을 더했어요.','reward')
  }catch{add('p','이 게임에서 저장한 탐험기록 JSON 파일을 선택해 주세요.','warn')}
 }
 input.click()
}
