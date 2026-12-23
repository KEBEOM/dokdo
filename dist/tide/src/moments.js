// 미리보기, 실시간 재생, 다시 보기가 같은 대본과 첫 발견 데이터를 사용한다.
const snippets=[
 ['shutter','사진 밖의 소리','강치의 옛 기록 외에 우산몬 한 종 촬영하기','focus'],
 ['friend','한 걸음 뒤에서','우산몬과 함께 걷기','friend'],
 ['loupe','박사님의 커다란 눈','연구소에서 김 박사와 대화 마치기','loupe'],
 ['spray','손등에 떨어진 비','봉래폭포에서 세 단의 폭포 조사하기','spray'],
 ['rise','해가 뜨기 직전','내수전 일출전망대에 가기','rise'],
 ['depth','물속에 눈이 온다','가상 잠수 장면에 처음 들어가기','depth'],
 ['echo','두 번 울리는 파도','행남 해식동굴 안쪽의 바다 관찰 화면 열기','echo'],
 ['two','같은 이름, 다른 바다','울릉도와 독도 양쪽에서 같은 우산몬 찍기','compare'],
 ['seal','남겨 둔 한 칸','가제바위에서 강치의 옛 기록 촬영하기','seal'],
 ['mail','소인이 찍히면','마을 우체국에서 풍경 엽서 조사하기','mail'],
 ['homeward','창문에 비친 얼굴','동도 부두에서 울릉도행 배 타기','homeward'],
 ['desk','책상 두 개의 비밀','하늘이에게 답장한 뒤 섬마을 교실 방문하기','desk'],
 ['award','모서리가 닳은 수첩','탐험 도장 여섯 개 모두 받기','award'],
 ['century','백한 번째 사진','우산몬 도감 100종 촬영하기','collection']
]
const momentBy=Object.fromEntries(snippets.map(([key,title,hint,art],i)=>[key,{key,title,hint,art,index:i+1}]))
function momentLead(key,{place,name,sent,reconstructed}){
 const jong=w=>{const c=w.charCodeAt(w.length-1)-44032;return c>=0&&c<11172&&c%28>0},eul=w=>w+(jong(w)?'을':'를'),gwa=w=>w+(jong(w)?'과':'와')
 const leads={
  shutter:[place,reconstructed?'수첩을 넘기다 첫 장에서 손이 멈췄다. 처음 셔터를 누르던 그날이 떠올랐다.':'처음으로 카메라를 들어 '+eul(name)+' 화면에 담았다. 옆에서 동료 대원이 숨을 꾹 참고 있었다.'],
  friend:[place,gwa(name)+' 함께 걷기 시작한 지 얼마 안 되어, 뒤에서 들리는 발소리가 하나 늘어난 걸 알아챘다.'],
  loupe:['김 박사의 연구소','이야기를 마치자 박사님이 서랍에서 커다란 돋보기를 꺼내 건넸다.'],
  spray:['봉래폭포','세 단의 폭포를 수첩에 옮겨 그리고 있을 때였다. 손등에 차가운 것이 톡 떨어졌다.'],
  rise:['내수전 일출전망대','새벽 다섯 시. 아직 하늘이 어두울 때 전망대 난간에 먼저 도착했다.'],
  depth:['가상 잠수','수중 카메라를 바닷속으로 내려보내자 화면이 온통 파랗게 바뀌었다.'],
  echo:['행남 해식동굴','동굴 안쪽에서 바다를 들여다보는데, 파도 소리가 조금 이상하게 들렸다.'],
  two:['관찰 수첩','오늘 찍은 사진을 정리하다가 같은 우산몬 사진 두 장이 나란히 놓였다.'],
  seal:['가제바위','바위 위에는 아무도 없었다. 김 박사님이 가방에서 오래된 자료를 꺼내 펼쳤다.'],
  mail:['마을 우체국','풍경 엽서를 살펴보고 있는데, 우편 배달원이 동그란 도장을 하나 꺼냈다.'],
  homeward:['울릉도행 배 안','배가 독도를 떠나자 창밖의 두 섬이 점점 작아졌다.'],
  desk:['섬마을 교실',sent?'하늘이에게 답장을 보내고 며칠 뒤, 섬마을 교실에 들렀다.':'섬마을 교실에 들렀다.'],
  award:['김 박사의 연구소','여섯 번째 도장을 받던 날, 김 박사님이 수첩을 천천히 넘겨 보았다.'],
  century:[place,'도감의 마지막 칸이 채워졌다. 카메라를 내리려는데 동료 대원이 고개를 갸웃했다.']
 }
 return leads[key]||[place,'그때였다.']
}
function sideScript(key,mem){
 const {n=67,id='dodong',sent=false}=mem,name=facts(n).name
 const other='동료 대원',me='나',prof='김 박사'
 const scripts={
 shutter:[
  [other,'잠깐, 숨도 쉬면 안 돼?'],
  [me,'쉿, 지금이야! …찰칵.'],
  [other,'첫 사진의 주인공은 '+name+'! 그런데 방금 네 배에서 꼬르륵 소리 났지?','print'],
  [me,'사진에 소리가 안 찍혀서 정말 다행이다.','print']],
 friend:[
  [me,'내가 멈추면 멈추고, 한 발 가면 한 발 따라오고…'],
  [other,'뒤에 봐. '+name+'! 아까 인사할 땐 수줍어하더니, 지금은 우리랑 발을 맞추고 있네!','pair'],
  [me,'그럼 이번엔 네가 앞장서 볼래? …어라, 우리 셋 다 멈춰 버렸네.','pair']],
 loupe:[
  [prof,'이 돋보기로 아주 작은 차이까지 볼 수 있단다. 한번 보렴.'],
  [me,'우와! 눈동자에 제 얼굴이 보여요!'],
  [prof,'허허, 반대쪽으로 들었구나. 그래도 네가 먼저 발견했네. 나는 네가 보이는 줄도 몰랐거든.']],
 spray:[
  [me,'어? 비 오나 봐. 손등이 젖었어.'],
  [other,'하늘은 멀쩡한데? 저기 폭포가 바위에 부딪힐 때마다 바람이 이쪽으로 불어.'],
  [me,'와, 물방울이 옆으로 날아오네. 수첩에 한 방울 찍어 두자. 마르기 전에 동그라미 쳐 줘!']],
 rise:[
  [other,'졸려… 해가 나오면 깨워 줘.'],
  [me,'눈 감지 마! 아까까지 바다랑 하늘이 같은 색이었는데, 방금 그 사이에 선이 생겼어.'],
  [other,'잠깐만. 사진은 이따 찍자. 지금은 눈으로 끝까지 보고 싶어.']],
 depth:[
  [me,'박사님, 수중 카메라에 눈이 내려요!'],
  [prof,'화면 구석에 있는 반짝이는 점 하나를 골라 봐. 어느 쪽으로 가니?'],
  [me,'위로 올라가잖아? 아, 공기 방울이구나. 물속에선 위쪽이 하늘처럼 환해요.']],
 echo:[
  [other,'파도가 한 번 들어왔는데 소리는 두 번 들렸어.'],
  [me,'철썩… 철썩. 진짜다. 한 번은 바로 앞에서, 한 번은 등 뒤에서!'],
  [other,'동굴 안쪽에서 소리가 되돌아오나 봐. 이번엔 눈 감고 몇 번 들리는지 세어 보자.']],
 two:[
  [me,'잠깐, 이 사진은 울릉도에서 찍었나? 독도에서 찍었나?'],
  [other,'두 장 모두 '+name+' 사진이잖아. 뒤쪽 풍경을 봐. 왼쪽은 울릉도, 오른쪽은 독도야.'],
  [me,'같은 종류라도 같은 친구인지는 모르겠지? 앞으로 찍을 때마다 장소도 꼭 적어 둬야겠다.']],
 seal:[
  ['오래된 기록','빛바랜 자료 한쪽에 검은 바위에 몸을 기댄 강치 그림이 남아 있었다.'],
  [me,'가제바위의 가제가 강치라는 뜻이래. 그런데 아무리 기다려도 지금은 만날 수 없대.'],
  [prof,'그래서 이 그림에는 언제의 모습인지 꼭 적어 두자. 옛날 이 바다에 살던 강치라고.'],
  [me,'응. 오늘 찍은 사진 옆에 한 칸을 남겨 두고, 거기에 이 기록을 붙일래.']],
 mail:[
  ['우편 배달원','이 동그란 도장을 소인이라고 해. 편지가 언제 어디서 출발했는지 남겨 주지.'],
  [me,sent?'그럼 하늘이도 우리가 보낸 엽서에서 여행이 시작된 곳을 찾았겠네요.':'그러면 하늘이는 봉투를 뜯기도 전에 우리가 어디 있었는지 알겠네요!'],
  [other,'다음엔 우리한테도 한 장 보내자. 집에 돌아간 우리가 여행 중인 우리한테서 편지를 받는 거야.']],
 homeward:[
  [other,'갈 때는 창밖만 보더니, 올 때는 왜 내 얼굴만 봐?'],
  [me,'유리에 비친 네 얼굴 좀 봐. 눈을 감고도 웃고 있어.'],
  [other,sent?'하늘이가 답장을 읽는 상상을 했어. 우리도 그림을 그려 볼까?':'독도에서 봤던 풍경을 생각하는 중이야. 눈 감으면 오히려 더 잘 보이거든.']],
 desk:[
  ['하늘이의 교실','쉬는 시간. 창가의 책상 두 개가 빈틈없이 붙어 있다. 그 위에는 아주 긴 그림이 놓여 있다.'],
  [me,'어, 우리가 보내 준 '+name+'! 그런데 이 긴 파란 줄은 뭐야?'],
  ['하늘이','수평선이요! 바다 밑도 그리고 싶어서 책상을 하나 더 빌렸어요.'],
  [other,'그럼 다음 사진은 바닷속에서 찾아볼까? 옆 반 책상도 빌려야 할지 몰라.']],
 award:[
  [prof,'도장 여섯 개를 다 모았구나. 그런데 나는 이 수첩에서 여기가 제일 좋아.'],
  [me,'어디요? 거긴 손때 묻고 귀퉁이가 다 접혔는데요.'],
  [prof,'그만큼 여러 번 펼쳐 봤다는 거잖니. 돌아가서도 자꾸 들춰 보고 싶은 장면이 생겼나 보구나.']],
 century:[
  [other,'백 번째 칸까지 다 찼어. 그럼 카메라는 이제 가방에 넣어도 되겠네?'],
  [me,'아직 한 장 남았어. 맨 처음부터 같이 다닌 친구가 도감에 없잖아.'],
  [other,'누구? …아, 나? 잠깐만, 바람에 머리가 다 헝클어졌어!','focus'],
  [me,'그대로가 좋아. 하나, 둘, 셋!','focus']]
 }
 if(key==='shutter'&&mem.reconstructed)scripts.shutter[2][1]='수첩에서 다시 만난 '+name+'! 그런데 방금 네 배에서 꼬르륵 소리 났지?'
 // v3.04 장면마다 첫 줄은 ‘어디서, 무엇을 하다가’를 알려 주는 해설(갑자기 시작하지 않게)
 const place=FIELDS[id]?.title||'울릉도',lead=momentLead(key,{place,name,sent,reconstructed:mem.reconstructed})
 return [[momentBy[key].art,lead[0],lead[1]],...scripts[key].map(([say,s,art])=>[art||momentBy[key].art,say,s])]
}
function drawMoment(c,A,ep,art,t){
 const mem=ep.mem,n=mem.n||67,id=mem.id||'dodong'
 if(['print','pair','compare','collection'].includes(art)){
  c.fillStyle='#123e52';c.fillRect(0,0,1280,616)
  for(let j=0;j<7;j++)waves(c,-20,18+84*j,1350,'#195067')
  if(art==='print'||art==='compare'){
   const cards=art==='print'?[id]:[mem.ul,mem.dk]
   for(let j=0;j<cards.length;j++){
    const k=cards[j],w=cards.length===1?682:536,h=w*.59,x=cards.length===1?299:75+j*594,y=cards.length===1?84:136
    tileBox(c,x+5,y+6,w,h+48,6,ink);tileBox(c,x,y,w,h+48,6,cream)
    const img=A['memory_'+k]||A[k]||A['mini_'+k]
    if(img){
      const crop=img.height*.6
      c.drawImage(img,0,(img.height-crop)*.47,img.width,crop,x+12,y+12,w-24,h-14)
    }
    c.fillStyle='#10203d5e';c.beginPath();c.ellipse(x+w/2,y+h*.83,w*.15,12,0,0,7);c.fill()
    dot(c,A.wild,n,x+w/2,y+h*.83,h*.58,j===0)
    c.fillStyle='#ffde90c9';c.fillRect(x+w*.397,y-12,w*.206,33)
    const label=cards.length===1?FIELDS[k].title+'  ·  '+facts(n).name:FIELDS[k].region+'   /   '+FIELDS[k].title
    taleText(c,label,x+w/2,y+h+20,26,ink,'center',w-40)
   }
  }else if(art==='pair'){
   for(let j=0;j<5;j++){tileBox(c,187,141+j*65,906,63,6,j%2?'#fff3ce':'#fae7be')}
   c.imageSmoothingEnabled=false
   const phase=[1,0,2,0][Math.floor(t*6)%4]
   c.drawImage(A['c'+(mem.actor||0)],phase*192,0,192,192,228,151,286,286)
   c.drawImage(A['c'+(1-(mem.actor||0))],phase*192,0,192,192,764,151,286,286)
   dot(c,A.wild,n,640,415-8*Math.abs(Math.sin(5*t)),192,true)
   taleText(c,facts(n).name+'  ·  첫 동행',640,507,32,cream,'center')
  }else{
   tileBox(c,110,92,1060,452,8,cream)
   for(let j=0;j<100;j++)dot(c,A.wild,j+1,150+(j%20)*51,178+Math.floor(j/20)*86,45,false)
  }
 }else{
  const img=A['cs_'+art],ratio=1280/616,w=Math.min(img.width,img.height*ratio),h=w/ratio
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
  c.drawImage(img,(img.width-w)/2,(img.height-h)/2,w,h,0,0,1280,616)
  if(art==='depth')for(let i=0;i<19;i++){
   const z=(i*123+t*(35+i%6*7))%740
   c.strokeStyle='#d3fffdaa';c.lineWidth=2;c.beginPath();c.arc(40+i*65+Math.sin(i+z*.02)*11,675-z,4+i%8,0,Math.PI*2);c.stroke()
  }
  if(art==='award')for(let j=0;j<18;j++){
   c.fillStyle=['#ffcb46','#fff091','#98feec'][j%3];c.fillRect(50+j*68+20*Math.sin(t+j),((j*457+85*t)%680)-30,10,6)
  }
  if(art==='spray')for(let j=0;j<30;j++){
   const a=(t*.65+j*.618)%1
   c.fillStyle='rgba(225,251,255,'+Math.sin(a*Math.PI)*.62+')';c.fillRect(j*43+96*a,260+289*a+90*Math.cos(j),4,6)
  }
  if(art==='focus'&&ep.i===ep.lines.length-1&&t<.29){
   c.fillStyle='rgba(255,255,245,'+(.65*(1-t/.29))+')';c.fillRect(0,0,1280,616)
  }
 }
}

function memoryLabel(){
 const items=Object.values(record.moments),fresh=items.filter(o=>!o.watched).length
 return '추억 앨범　'+items.length+' / '+snippets.length+(fresh?'　·　새로 열린 장면 '+fresh:'')
}
function memoryHub(){
 show('추억 앨범','observation memories')
 const items=Object.keys(record.moments)
 add('small','번외 이야기　'+items.length+' / '+snippets.length+'　·　열린 장면을 눌러 다시 봐요.')
 const label=()=>record.quiet?'새 장면 자동 재생 끔　·　앨범에만 모으기':'새 장면 자동 재생 켬　·　처음 한 번만'
 const toggle=button(label(),()=>{record.quiet=!record.quiet;remember();toggle.textContent=label()},'plain')
 const row=add('div','','reels')
 for(const [key,title,hint,art] of snippets){
  const mem=record.moments[key],b=el('button','','reel'+(mem?'':' secret'))
  const num=String(momentBy[key].index).padStart(2,'0')
  if(mem){
   const pic=el('img');pic.alt='';pic.src=DATA.imgs['cs_'+({compare:'focus',collection:'award'}[art]||art)]
   b.append(pic,el('b',num+'　'+title),el('small',mem.watched?'▶ 다시 보기':'✦ 새로 열림'))
   b.onclick=()=>openMoment(key,true)
  }else{
   b.disabled=true;b.append(el('b',num+'　·　아직 빈자리'),el('small',hint))
  }
  row.append(b)
 }
 button('하늘이의 편지 보기',storyBook,'plain')
}
function openMoment(key,replay=false,resume=null){
 const mem=record.moments[key]
 if(!mem)return
 for(const k of key==='two'?[mem.ul,mem.dk]:key==='shutter'?[mem.id]:[]){
  const tag='memory_'+k
  if(!images[tag]){
   if(images[sceneArt(k)])images[tag]=images[sceneArt(k)]
   else {loadFree(DATA.thumbs[k]).then(img=>images['mini_'+k]=img).catch(()=>{});loadFree(DATA.imgs[sceneArt(k)]).then(img=>images[tag]=img).catch(()=>{})}
  }
 }
 playPage(3,mem.n,mem.id,null,replay,{key,mem,resume})
 if(sound){
  if(['award','century'].includes(key))score.jingle('legend')
  if(key==='rise')play('gull-call-a')
 }
}
function finishMoment(ep){
 ep.mem.watched=true;remember();closePanel()
 if(ep.replay)return memoryHub()
 if(ep.resume)return ep.resume()
 note('추억 앨범에 담았다!　'+momentBy[ep.key].title)
}
function unlockMoments(keys,extra={},resume=null,silent=false){
 const pending=keys.filter(k=>k&&momentBy[k]&&!record.moments[k])
 if(!pending.length)return false
 for(const k of pending)record.moments[k]={id:state.id,actor,sent:!!story.sent,...extra,watched:false}
 if(silent)return false
 remember()
 if(!story.read||record.quiet||movie||(panel.open&&!resume)){
  if(!movie&&!resume)note('추억 앨범에 담았다!　'+momentBy[pending[0]].title)
  return false
 }
 // v3.04 걷는 중이면 바로 끊지 않고, 멈춰 선 뒤 잠깐 있다가 장면이 열려요
 if(!resume&&(state.me.moving||state.target())){momentWait={key:pending[0],still:0};note('✦ 추억 장면이 기다리고 있어요. 잠깐 멈춰 서 보세요.');return false}
 openMoment(pending[0],false,resume)
 return true
}
let momentWait=null
function momentIdle(dt){
 if(!momentWait)return
 if(movie||panel.open||busy||titleOpen||state.me.moving||state.target()){momentWait.still=0;return}
 momentWait.still+=dt
 if(momentWait.still>.9){const k=momentWait.key;momentWait=null;if(record.moments[k]&&!record.moments[k].watched)openMoment(k)}
}
function crossSea(n){
 const ul=record.coasts.울릉도[n],dk=record.coasts.독도[n]
 return ul&&dk?{ul,dk}:null
}
function shotMoments(n,id,resume){
 const area=record.coasts[FIELDS[id].region]
 if(n<100&&area)area[n]??=id
 const pair=crossSea(n)
 remember()
 return unlockMoments([n===100&&'seal',pair&&'two',n<100&&'shutter',count(record.album)===100&&'century',record.stamps.length===6&&'award'],{n,id,...pair},resume)
}
function arrivalMoments(id,from,back){
 unlockMoments([id==='dodong'&&from==='dokdo'&&!back&&'homeward',id==='naesu'&&'rise',id==='archview'&&'echo',state.f.type==='dive'&&'depth',id==='classroom'&&story.sent&&'desk',record.stamps.length===6&&'award'],{n:story.sent?.n||67})
}
function trackBuddy(seconds){
 if(!record.buddy||record.moments.friend||panel.open||busy)return
 if(state.me.moving&&!['dive','lens','chart'].includes(state.f.type))state.walkedTogether=(state.walkedTogether||0)+seconds
 if(state.walkedTogether>=4.5&&!state.target())unlockMoments(['friend'],{n:record.buddy})
}
function restoreMoments(r){
 record.moments??={}
 record.coasts??={울릉도:{},독도:{}}
 if(typeof r.quiet==='boolean')record.quiet=r.quiet
 for(const region of ['울릉도','독도']){
  const bank=record.coasts[region]??={}
  for(let n=1;n<100;n++)for(const id of [r.coasts?.[region]?.[n],record.album[n],story.photos[n]]){
   if(FIELDS[id]?.region===region&&wasHere(n,id))bank[n]??=id
  }
 }
 for(const [k] of snippets){
  const src=r.moments?.[k]
  if(!src||record.moments[k]||!Object.hasOwn(FIELDS,src.id))continue
  const n=Number.isInteger(src.n)&&src.n>0&&src.n<=100?src.n:67
  if(k==='two'&&!crossSea(n))continue
  record.moments[k]={id:src.id,actor:src.actor===1?1:0,n,sent:!!src.sent,reconstructed:!!src.reconstructed,watched:!!src.watched,...crossSea(n)}
 }
 const first=Object.keys(record.album).map(Number).find(n=>n<100)
 const same=Object.keys(record.coasts.울릉도).map(Number).find(crossSea)
 if(first)unlockMoments(['shutter'],{n:first,id:record.album[first],reconstructed:true},null,true)
 if(same)unlockMoments(['two'],{n:same,...crossSea(same)},null,true)
 unlockMoments([record.album[100]&&'seal',record.stamps.length===6&&'award',count(record.album)===100&&'century',found.has('post:2')&&'mail',found.has('bongnae:1')&&'spray',visits.has('archview')&&'echo',visits.has('naesu')&&'rise',[...visits].some(id=>FIELDS[id]?.type==='dive')&&'depth'],{},null,true)
 remember()
}
