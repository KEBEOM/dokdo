const fs=require('fs'),{createCanvas,loadImage}=require('@napi-rs/canvas'),assert=require('assert')
const html=fs.readFileSync(process.argv[2]||'index.html','utf8'),src=html.split('<script>')[1].split('</script>')[0]
const small=process.argv[3]==='phone',W=small?390:1914,H=small?820:898
const fake=()=>({value:'',children:[],style:{},dataset:{},classList:{add(){},remove(){},toggle(){},contains(){return false}},replaceChildren(){this.children=[]},append(...a){this.children.push(...a)},showModal(){this.open=true},close(){this.open=false},focus(){document.activeElement=this},setAttribute(k,v){this[k]=v},setPointerCapture(){},remove(){},click(){}})
let els=Object.fromEntries([...html.split('<script>')[0].matchAll(/ id="(\w+)"/g)].map(m=>[m[1],fake()]))
els.splash=createCanvas(1,1);els.map=createCanvas(1536,1024);els.map.setPointerCapture=()=>{};els.map.getBoundingClientRect=()=>({left:0,top:0,width:els.map.width,height:els.map.height});els.icon=createCanvas(96,96)
const document={body:fake(),addEventListener(){},getElementById:id=>els[id],createElement:n=>n=='canvas'?createCanvas(192,192):fake()}
let ev={},next,ready,when=new Promise(r=>ready=r)
const unpack=s=>s.startsWith('data:')?Buffer.from(s.split(',')[1],'base64'):s
const NativeImage=require('@napi-rs/canvas').Image
class Image extends NativeImage{
 set src(s){super.src=s.startsWith('data:')?unpack(s):fs.readFileSync(s)}
 get src(){return super.src}
}
class Audio{play(){return Promise.resolve()}pause(){}}
const store={},storage={setItem(k,v){store[k]=v},getItem(k){return store[k]}}
const resumeTest=process.argv[4]==='resume'
if(resumeTest)store['usan-journey-01']=JSON.stringify({album:{67:'dodong'},buddy:67,seen:{67:true},started:true,story:{read:true,arrived:true,photos:{}},location:['dokdo',768,545]})
// v3.20 시험에서는 글자가 한 번에 보이게(움직임 줄이기). typing 인자를 주면 한 자씩 나오는 대화도 시험한다.
global.matchMedia=q=>({matches:/reduce/.test(q)&&!process.argv.includes("typing")})
let app=new Function('document','Image','Audio','addEventListener','requestAnimationFrame','innerWidth','innerHeight','localStorage',src+';return {visitFriend,companion:()=>companion,meet,greeting:()=>greeting,openMoment,memoryHub,snippets,sideScript,trackBuddy,movie:()=>movie,story,previewReply,storyBook,storyPhoto,pos:(x,y)=>unproject.toScreen(x,y),state:()=>state,talk,select,atlas,chart,journal,visit,closePanel,setScene,inspect,goBack,images,render,world,FIELDS,observe,record,SITES,DATA,book,detail,passport,realPhoto,MONSTER_DOTS,nearby,download,saveLog,mergeLog}')(document,Image,Audio,(k,v)=>ev[k]=v,f=>{next=f;ready()},W,H,storage)
let time=0,step=(n=4)=>{for(let i=0;i<n;i++){next(time+=25);if(time%400===0)global.gc?.()}}
let emit=k=>ev.keydown({code:k,preventDefault(){}})
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function arrived(id){
 const start=Date.now()
 while(app.state().id!==id&&Date.now()-start<7000)await wait(40)
 assert.equal(app.state().id,id)
}
function snap(c,id){if(app.movie()&&app.movie().cv===c)step(12);fs.writeFileSync('checks/'+(small?'mobile-':'')+id+'.jpg',c.toBuffer('image/jpeg',94))}
let checks={layout:small?'mobile':'desktop',maps:0,npc:0,points:0,animals:0,photos:0}
;(async()=>{
 await when
 if(resumeTest){
  els.start.onclick();assert.equal(app.state().id,'dokdo');assert(!app.movie())
  assert.equal(app.state().me.x,app.state().grid.nearby(768,545)[0]);assert.equal(app.record.buddy,67);assert(app.record.friends[67])
  app.storyBook()
  els.content.children.find(b=>b.textContent?.includes('지워진 그림의 비밀')).onclick()
  assert.equal(app.movie().lines[0][0],'port');step(8);emit('Escape');app.closePanel()
  assert.equal(app.state().id,'dokdo');console.log('prior save, buddy and port replay OK');return
 }
 assert(els.main.hidden);snap(els.splash,'title');step(4);snap(els.splash,'title-2')
 els.change.onclick();els.change.onclick();els.help.onclick();app.closePanel()
 els.team.onclick();assert.equal(els.content.children[0].children.length,2);app.select(9);assert.equal(app.state().me.actor,0);app.select(1);assert.equal(app.state().me.actor,1);app.select(0);checks.playable=2;els.start.onclick();assert(els.panel.open)
 assert.equal(app.movie().ch,0);assert.equal(app.movie().lines[0][0],'port');assert.equal(app.state().id,'dodong');snap(app.movie().cv,'intro');emit('Space')
 snap(app.movie().cv,'letter');emit('Space');snap(app.movie().cv,'paper');emit('ArrowLeft');emit('ArrowLeft');assert.equal(app.movie().i,0)
 while(app.movie())emit('Space')
 assert(app.story.read);emit('KeyL');assert(els.panel.open);app.closePanel()
 checks.intro=true
 assert(!els.panel.open);step()
 assert.equal(app.state().id,'dodong');snap(els.map,'port')
 els.snap.onclick();assert(els.content.children[0].ready);snap(els.content.children[0],'travel');app.closePanel()
 if(!small){
 const a=app.state().animals[0],[clientX,clientY]=app.pos(a.x,a.y-30),e={clientX,clientY}
 els.map.onpointerdown(e);els.map.onpointerup(e)
 assert(els.panel.open,els.heading.textContent);assert(els.heading.textContent.includes('괭이갈매기'))
 }else{els.around.onclick();els.content.children[1].children[0].onclick()}
 snap(els.content.children[0],'gull')
 els.content.children[1].children[0].onclick()
 assert.equal(app.movie()?.key,'shutter')
 snap(app.movie().cv,'first');emit('Space');emit('Space');snap(app.movie().cv,'first-card')
 while(app.movie())emit('Space')
 assert(els.content.children[2].textContent.includes('촬영했다'))
 const original={...app.state().animals.find(a=>a.n===67)}
 assert(app.record.album[67]);els.content.children[1].children[1].onclick()
 assert.equal(app.record.buddy,0);assert.equal(app.greeting().step,0)
 const act=(i=0)=>els.content.children[2].children[i].onclick()
 act(1);assert(!app.greeting());assert(!app.record.buddy)
 app.meet(67)
 for(let j=0;j<3;j++){
  assert.equal(app.greeting().step,j);assert(!app.record.buddy)
  step(6);app.greeting().age=1.97;step(4);snap(app.greeting().cv,'hello-'+j);act()
 }
 assert.equal(app.record.buddy,67);assert(app.record.friends[67]);checks.greeting=true
 app.observe(55);els.content.children[1].children[0].onclick();els.content.children[1].children[1].onclick()
 assert(app.greeting());act();act();act(1);assert.equal(app.record.buddy,67);checks.declinedSwap=true
 app.meet(100);assert(!app.greeting())
 assert(!app.state().animals.some(a=>a.n===67))
 assert.equal(app.state().follow.x,original.x);assert.equal(app.state().follow.y,original.y)
 assert.equal(app.state().follow.size,original.size);checks.sameBuddy=true
 const follower=app.state().follow
 const [cx,cy]=app.pos(follower.x,follower.y-follower.size*.4)
 const click={clientX:cx,clientY:cy}
 els.map.onpointerdown(click);els.map.onpointerup(click)
 assert(app.companion());step(5)
 const ep=app.companion(),pad=ep.cv
 snap(pad,'friend-close')
 pad.getBoundingClientRect=()=>({top:11,left:4,width:384,height:216})
 const point=(x,y)=>({clientX:x+4,clientY:y+11,pointerId:2})
 pad.onpointerdown(point(181,106));pad.onpointermove(point(196,105));step(6)
 snap(pad,'friend-pet');pad.onpointerup(point(196,105));assert.equal(ep.b.pet,1)
 step(45)
 pad.onpointerdown(point(308,148));pad.onpointermove(point(247,130));snap(pad,'friend-treat')
 pad.onpointerup(point(194,122));assert.equal(ep.b.feed,1)
 step(58);ep.do('feed');assert.equal(ep.b.feed,1);ep.do('talk');assert.equal(ep.b.talk,1)
 assert.equal(JSON.parse(store['usan-journey-01']).care[67].feed,1)
 els.content.children[2].children[3].onclick()
 assert(!app.companion());assert.equal(app.state().follow,follower)
 emit('KeyR');assert.equal(app.companion().n,67);app.closePanel()
 checks.friendInteraction=true
 // v3.20 1.8 칸 이동: G 이동 칸 보기, 짧게 누르면 정확히 한 칸, X 탐험 메뉴
 if(app.state().f.walk){
  const orig=app.state().me.x,s=app.state().f.tile
  emit('KeyG');step();assert(app.state().guide);emit('KeyG');step();assert(!app.state().guide)
  const right=app.state().grid.ok(orig+s,app.state().me.y),k=right?'ArrowRight':'ArrowLeft',back=right?'ArrowLeft':'ArrowRight'
  emit(k);ev.keyup({code:k});step(13)
  assert.equal(app.state().me.x,orig+(right?s:-s))
  emit(back);ev.keyup({code:back});step(13)
  assert.equal(app.state().me.x,orig);checks.shortTap=true;checks.walkOverlay=true
  emit('KeyX');assert(els.heading.textContent.endsWith('탐험 메뉴'));app.closePanel()
 }
 const prevX=app.state().me.x,oldPin=app.state().mini.player[0]
 emit('ArrowRight');step(18);ev.keyup({code:'ArrowRight'});assert(app.state().me.x>prevX);step()
 assert(app.state().mini.player[0]>oldPin)
 assert(app.state().follow.x!==original.x&&!app.state().animals.some(a=>a.n===67))
 app.state().walkedTogether=4.1
 for(let i=0;i<3&&!app.movie();i++){let k=i%2?'ArrowRight':'ArrowLeft';emit(k);step(22);ev.keyup({code:k})}
 for(let i=0;i<120&&!app.movie();i++)step() // v3.04 멈춰 선 뒤 열려요
 assert.equal(app.movie()?.key,'friend');emit('Space');snap(app.movie().cv,'together');emit('Escape')
 assert.equal(app.record.moments.friend.n,67);assert(!els.panel.open)
 els.localMap.onclick();assert(els.panel.open);assert(els.heading.textContent.includes('도동항'));app.closePanel()
 checks.miniMap=true
 els.dex.onclick();app.detail(67);app.realPhoto(67,()=>{});app.closePanel()
 els.sound.onclick();assert.equal(els.heading.textContent,'소리 설정')
 const volume=els.content.children[2].children[1];volume.value='37';volume.oninput()
 assert.equal(JSON.parse(store['usan-trip-music']).music,.37)
 els.content.children[1].onclick();assert(!app.record.sound);els.content.children[1].onclick();assert(app.record.sound);app.closePanel();checks.mixer=true
 app.inspect(0);els.content.children.at(-1).onclick();await arrived('dokdo');step()
 assert(!app.state().animals.some(a=>a.n===67));assert.equal(app.state().follow.n,67)
 assert.equal(app.movie().ch,1);snap(app.movie().cv,'voyage');emit('Escape');assert(app.story.arrived)
 checks.sailing=true;snap(els.map,'dokdo')
 app.detail(67);els.content.children[2].children[1].onclick();step()
 assert(!app.state().follow);assert.equal(app.record.buddy,0)
 app.meet(67);assert(els.heading.textContent.includes('다시 만났어'));app.closePanel()
 assert(!app.storyPhoto(100,'gaje'));assert(!app.storyPhoto(67,'dodong'))
 app.observe(67);els.content.children[1].children[0].onclick()
 assert.equal(app.record.album[67],'dodong');assert.equal(app.story.photos[67],'dokdo')
 assert.equal(app.movie()?.key,'two');snap(app.movie().cv,'two');emit('Escape')
 assert.equal(app.record.moments.two.ul,'dodong');assert.equal(app.record.moments.two.dk,'dokdo')
 const compose=els.content.children[1].children.find(b=>b.textContent==='답장 쓰기')
 await compose.onclick();assert.equal(els.content.children[3].children.length,2)
 els.content.children[3].children[1].onclick();assert.equal(app.movie().ch,2)
 snap(app.movie().cv,'reply')
 emit('Space');emit('Space');snap(app.movie().cv,'kids')
 while(app.movie())emit('Enter')
 assert.equal(app.story.sent.n,67);assert.equal(app.story.sent.id,'dokdo')
 assert.equal(els.content.children[0].ready,true);snap(els.content.children[0],'letter-card')
 els.content.children[2].children[0].onclick()
 assert(document.body.children.at(-1).download.includes('엽서'))
 app.closePanel();await app.previewReply(67,'dokdo',true);assert.equal(app.movie().i,0);emit('Escape');app.closePanel()
 assert.equal(JSON.parse(store['usan-journey-01']).story.sent.n,67);checks.ending=true;checks.postcard=true
 app.inspect(1,true);await els.content.children.at(-1).onclick();assert.equal(app.state().id,'seodo')
 app.goBack();await arrived('dokdo')
 app.chart();for(let i=0;i<5;i++)app.atlas(i);app.journal();app.closePanel()
 els.zoom.onclick();assert(!els.distance.hidden)
 const zs=[]
 for(let v of [0,25,50,75,100]){
 els.viewRange.value=v;els.viewRange.oninput();step(1);zs.push(app.state().camera.z);assert.equal(store['usan-view-v2'],''+v)
 }
 assert(zs.every((x,i)=>!i||x>=zs[i-1])&&zs[4]>zs[0])
 els.resetView.onclick();assert.equal(app.state().camera.z,zs[2]);els.hideView.onclick();assert(els.distance.hidden)
 checks.slider=true
 app.inspect(0);els.content.children.at(-1).onclick();await arrived('dodong')
 assert.equal(app.movie()?.key,'homeward');assert(app.movie().mem.sent);emit('Escape')
 emit('KeyV');assert(app.state().dark);emit('KeyV');assert(!app.state().dark);emit('KeyY');assert.equal(els.heading.textContent,'추억 앨범');els.content.children[1].onclick();assert(app.record.quiet);app.closePanel()
 await app.setScene('market');step()
 emit('KeyT');step();assert.equal(app.state().labels.length,0)
 emit('KeyT');step()
 const tag=app.state().labels.find(p=>p.i===3||p.i===4)
 assert(tag,JSON.stringify(app.state().labels))
 const evTag={clientX:tag.a+tag.wi/2,clientY:tag.b+tag.h/2}
 els.map.onpointerdown(evTag);els.map.onpointerup(evTag)
 for(let n=0;n<600&&!els.panel.open;n++)app.state().tick(1/90)
 assert(els.panel.open);assert.equal(els.heading.textContent,tag.title);assert(tag.name.startsWith('(이동) ')||tag.name.startsWith('(조사'))
 assert.equal(els.heading.textContent,app.FIELDS.market.points[tag.i][2]);checks.shopDoor=true
 const [a,b]=app.FIELDS.market.points[tag.i]
 assert(Math.hypot(app.state().me.x-a,app.state().me.y-b)<5)
 checks.followedLabel=tag.name;checks.toggleHUD=true
 await els.content.children.at(-1).onclick()
 assert.equal(app.state().id,app.FIELDS.market.points[tag.i][4])
 assert(els.toast.textContent.includes('도착했다'))
 await app.setScene('market');app.inspect(7);els.content.children.at(-1).onclick()
 assert(els.toast.textContent.includes('조사했다'));checks.feedback=true
 app.story.truth=true // v3.13 전설은 밤의 이야기 뒤에 열려요
 for(let id in app.FIELDS){
  await app.setScene(id);step(1);checks.maps++;global.gc?.();if(!(checks.maps%20))console.log(checks.maps,Math.round(process.memoryUsage().rss/1e6))
  assert(app.state().id===id);app.journal();app.closePanel()
  if(['dsea','nari','lab','gaje','garden','market','stalls','lane'].includes(id))snap(els.map,id)
  
  for(let p of app.state().people){app.talk(p);emit('Space');emit('Space');assert(!els.panel.open);checks.npc++}
  for(let i=0;i<app.FIELDS[id].points.length;i++){app.inspect(i);assert(els.panel.open);app.closePanel();checks.points++}
  for(let p of app.state().animals){
   assert(app.MONSTER_DOTS.frames[String(p.n).padStart(3,'0')]);app.observe(p.n)
   const [cv,actions]=els.content.children;for(let k=0;k<100&&!cv.ready;k++)await new Promise(r=>setTimeout(r,20));assert(cv.ready);actions.children[0].onclick()
   assert(app.record.album[p.n]);checks.animals++
   if(p.n===66&&id==='dsea'||p.n===28&&id==='nari'||p.n===100)snap(cv,'card-'+p.n)
   app.closePanel()
  }
 }
 assert(!app.movie())
 assert.equal(Object.keys(app.story.photos).length,50)
 const candidates=Object.entries(app.story.photos)
 for(const [n,id]of [candidates[0],candidates.at(-1)]){
  await app.previewReply(+n,id,true);assert.equal(app.movie().ch,2);assert(app.movie().lines[0][2].includes(app.DATA.species[n-1].name));emit('Escape');app.closePanel()
 }
 checks.letterChoices=candidates.length
 for(let [id,i] of [['bongnae',1],['post',2]]){
  await app.setScene(id);app.inspect(i);els.content.children.at(-1).onclick();assert(!app.movie())
 }
 assert.equal(Object.keys(app.record.moments).length,14,JSON.stringify(Object.keys(app.record.moments)))
 checks.memories=0;checks.dialogue=0
 for(const [key] of app.snippets){
  app.openMoment(key,true);assert.equal(app.movie().key,key)
  const ep=app.movie()
  for(let j=0;j<ep.lines.length;j++){
   assert.equal(app.movie().i,j)
   if(!j)snap(ep.cv,'cut-'+key);global.gc?.()
   step(6);emit('Space');checks.dialogue++
  }
  assert.equal(els.heading.textContent,'추억 앨범')
  assert(app.record.moments[key].watched);checks.memories++
 }
 app.closePanel();app.record.quiet=false
 await app.setScene('naesu');assert(!app.movie())
 await app.setScene('dodong');app.observe(67);els.content.children[1].children[0].onclick();assert(!app.movie());app.closePanel()
 assert.notEqual(app.sideScript('mail',{sent:true})[2][2],app.sideScript('mail',{sent:false})[2][2])
 assert.notEqual(app.sideScript('homeward',{sent:true})[3][2],app.sideScript('homeward',{sent:false})[3][2])
 app.saveLog()
 app.record.moments={};app.record.coasts={};app.record.friends={}
 app.mergeLog(JSON.parse(decodeURIComponent(document.body.children.at(-1).href.split(',')[1])))
 assert(app.record.friends[67]);assert.equal(Object.keys(app.record.moments).length,14);assert.equal(app.record.moments.two.ul,'dodong');assert(app.record.moments.friend.watched)
 assert.equal(app.record.stamps.length,6)
 if(!small){
  assert.equal(Object.keys(app.record.album).length,100)
  assert.equal(app.record.stamps.length,6)
  assert.equal(app.record.found.length,433) // v3.12 서도 계단 길 두 곳 추가
  assert.equal(app.record.visits.length,100)
  app.passport();snap(els.content.children[0],'finish');app.closePanel()
  for(const m of app.DATA.species){
   assert(m.credit.by);assert((await loadImage(unpack(app.DATA.photos[m.id]))).width)
   assert(app.MONSTER_DOTS.frames[String(m.id).padStart(3,'0')])
   checks.photos++
  }
  assert.equal(Object.keys(JSON.parse(store['usan-journey-01']).album).length,100)
 }
 checks.stamps=app.record.stamps.length;checks.distinct=Object.keys(app.record.album).length
 console.log(checks);fs.writeFileSync('checks/'+checks.layout+'.json',JSON.stringify(checks,null,2))
})().catch(e=>{console.error(e);process.exitCode=1})
