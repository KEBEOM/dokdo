// 하늘이의 편지. 실제 우편 또는 외부 서비스로 보내지는 내용은 없다.
const taleTitles=['지워진 그림의 비밀','텅 빈 바위','남겨 둔 한 칸',null,'폭풍 속의 이야기']
// 본편 순서(기·승·전·결)와 장 번호: 장 번호 4는 ‘전’(v3.13에서 추가)
const taleOrder={0:'01',1:'02',4:'03',2:'04'},taleAction={0:'단서 찾으러 가기',1:'단서 찾으러 가기',2:'엽서 보기',4:'그물 살피러 가기'}
function storyLines(ch,n=67,id='dokdo'){
 const m=facts(n),detail=storyDetail(n),truth=!!story.truth
 return [
 [
  ['port','나','드디어 울릉도 도동항이다! 저기 흰 배 보여? 우리가 독도까지 타고 갈 배야.'],
  ['skyLetter','김 박사','배가 뜨기 전에 이 편지부터 읽어 보자. 너희 학교 2학년 하늘이가 탐험대에 보낸 거야.'],
  ['paper','하늘이의 편지','할머니가 어릴 때 독도 바위 위에서 아주 큰 바다 동물을 봤대요. 미끈하고 까만 몸으로 바위에 누워 있었대요.'],
  ['paper','하늘이의 편지','그려 봤는데 친구들이 그런 동물은 없다고 해서 지웠어요. 정말 있었는지 알려 주세요.'],
  ['skyLetter','나','여기 봐요. 지우개로 문지른 자리에 바위 위에 누운 커다란 윤곽이 남아 있어요.'],
  ['skyLetter','김 박사','좋아, 이게 우리 탐험의 수수께끼다. 증거를 모아 하늘이에게 답해 주자. 찾은 단서는 수첩에 적어 두렴.'],
  ['skyLetter','김 박사','그리고 이걸 받으렴. 우산 관찰 카메라야. 생물의 울음소리와 몸짓을 읽어서 우리말로 바꿔 준단다.'],
  ['skyLetter','김 박사','이 카메라로 보면 생물들이 ‘우산몬’으로 보여. 울릉도는 옛날 우산국이었고, 『세종실록』 「지리지」는 독도를 우산이라고 적었지. 우산 땅에 사는 생명이라서 우산몬이야.'],
  ['skyLetter','나','잡지 않고, 가까이 다가가지 않고도 친구가 될 수 있겠네요! 진짜 생물은 멀리서 지켜보기, 약속할게요.'],
  ['port','마을 할머니','독도 바위의 큰 동물? 가제바위에 가 보거라. 이름에 답이 있지. 박물관 옛 사진도 보고, 저동항 어부한테도 물어보고.'],
  ['port','나','단서는 박물관, 저동항, 가제바위! 배가 뜨기 전에 울릉도에서 먼저 찾아보자. 가는 길에 만나는 우산몬도 사진에 담고.']
 ],
 [
  ['dokdo','두 시간쯤 뒤 · 독도 동도 부두','배가 속도를 늦추고 동도 부두에 천천히 닿았다. 하늘이의 편지를 다시 꺼내 들었다.'],
  ['gaje','나','하늘이 편지 속 바위랑 똑같아! 그런데… 바위 위가 텅 비었어.'],
  ['uiMain','동료 대원','괭이갈매기는 이렇게 많은데, 큰 동물은 한 마리도 안 보여.'],
  ['gaje','김 박사','바위는 그대로인데 손님이 없구나. 서도 북쪽의 가제바위까지 살펴보자. 서도 지형도에서 찾을 수 있단다.'],
  ['uiMain','나','하늘이의 수수께끼, 꼭 풀어 줄게. 그동안 만나는 우산몬도 사진에 담아 두자.']
 ],
 [
  truth?['cs_story-14','울릉도행 배 · 노을','돌아가는 배 안에서 우리는 큰 엽서를 꾸몄다. 맨 위에는 ‘'+m.name+'’ 사진, 둘레에는 독도에서 만난 친구들, 한가운데 한 칸은 비워 두었다.']:null,
  ['reply','나','하늘아, 네 그림에 넣을 친구들을 찾았어. 첫 번째는 ‘'+m.name+'’!'],
  ['reply','관찰 수첩 · '+m.name,detail],
  truth?['reply','나','그리고 그림 한가운데는 비워 뒀어. 강치 자리야. 바위 위에서 쉬던 강치를 기억하는 칸이야.']:['reply','나','네가 찾던 바위 위의 큰 동물 비밀도 꼭 알아내서 알려 줄게.'],
  [truth?'cs_story-15':'skySchool','며칠 뒤 · 2학년 교실','엽서가 도착한 날, 하늘이는 지웠던 자리 위에 연필을 다시 댔다.'],
  truth?['cs_story-15','하늘이','바위 위에 강치를 다시 그렸어요. 그 옆에는 지금 독도에 사는 친구들을 그렸고요.']:['skySchool','하늘이','여기 봐! 내가 그린 '+m.name+'! 가만, 다른 친구들은 어디에 그려 주지?'],
  truth?['cs_story-16','학교 전시회 날','교실 벽에 커다란 독도 생태 지도가 걸렸다. 섬 둘레에는 우리가 만난 친구들, 한가운데에는 강치.']:null,
  truth?['cs_story-17','전시회장 입구','그때 지팡이를 짚은 할머니 한 분이 들어오다 김 박사님을 보고 걸음을 멈췄다. 도동항에서 가제바위를 알려 주신 그 할머니였다.']:null,
  truth?['cs_story-17','마을 할머니','하늘이가 우리 손녀란다. 그런데 이 안경… 혹시 바닷가 바위 뒤에 같이 숨어 있던 그 아이니?']:null,
  truth?['cs_story-18','김 박사','맞아. 어릴 적 우리 둘이 바위 위의 강치를 처음 본 날이었지. 그 소리를 잊지 못해서 평생 섬의 소리를 녹음하게 됐단다.']:null,
  truth?['cs_story-16','하늘이','그럼 할머니가 본 큰 동물은 진짜였네! 이제 친구들도 다 믿겠다!']:null,
  ['skySchool','하늘이의 답장',truth?'다시 만날 수 있게, 지금 있는 친구들을 지킬게요. 탐험대 여러분, 고마워요!':'탐험대 여러분, 오늘은 지우개를 한 번도 안 썼어요. 대신 종이를 한 장 더 붙였어요!']
 ].filter(Boolean),
 null,
 [
  ['cs_story-07','동도 · 해 질 무렵','갑자기 바람이 거세졌다. 부두에 닿으려던 배가 뱃머리를 돌려 울릉도로 돌아갔다.'],
  ['cs_story-07','등대지기','오늘은 배가 못 뜨겠구나. 걱정 마라, 등대에서 하룻밤 묵으면 된다.'],
  ['cs_story-08','등대 숙소','젖은 비옷을 걸어 두자 등대지기님이 김이 나는 차를 건넸다. 창밖에서는 아직 파도가 으르렁거렸다.'],
  ['cs_story-09','나','밤이 깊었는데 잠이 안 와요. 저기… 등대 불빛 아래에 누가 서 있어요!'],
  ['cs_story-09','소쩍새 · 사람 모습','놀라지 마. 우리는 이 섬을 오래 지켜 온 전설의 우산몬이야. 너희가 찾는 손님 이야기를 해 줄게.'],
  ['cs_story-10','매 · 사람 모습','옛날엔 바위마다 강치가 가득했어. 울릉도와 독도는 강치가 새끼를 낳아 기르던 가장 큰 보금자리였지.'],
  ['cs_story-11','뿔쇠오리 · 사람 모습','그런데 1900년대 초부터 사람들이 너무 많이 잡아갔어. 하나둘 사라지더니 끝내 돌아오지 않았어.'],
  ['cs_story-11','김 박사','우산 관찰 카메라로 아무리 찾아도 강치의 소리는 잡히지 않았어. 국제자연보전연맹은 1990년대 중반에 강치를 절멸종으로 분류했단다. 이제는 옛 사진과 기록으로만 만날 수 있지.'],
  ['cs_story-12','하늘이의 추신','편지 봉투 안쪽에 접힌 쪽지가 있었다. “사실은 알아요. 이제 없다는 걸 알게 돼서… 슬퍼서 지웠어요.”'],
  ['cs_story-09','나','그래서 지웠구나… 그럼 지금 여기 사는 친구들은 우리가 지켜야겠어.'],
  ['cs_story-09','고니 · 사람 모습','그렇다면 부탁 하나만 하자. 폭풍에 밀려온 그물이 괭이갈매기 둥지 옆에 엉켜 있어. 둥지가 놀라지 않게 도와줄래?']
 ]
 ][ch]
}
function storyDetail(n){
 const details={67:'꼬리 끝의 검은 띠를 찾아봐. 고양이처럼 ‘야옹’ 하고 우는 갈매기야.',55:'네모난 등딱지 아래로 다리가 쏙! 옆으로 재빨리 걸어가니까 그림에 자리를 넉넉히 남겨 줘.',1:'바닷바람에 끄떡없는 두꺼운 잎을 봐. 가을에는 연보라색 꽃도 피어.',34:'어린 돌돔은 검은 줄무늬가 또렷해. 물결 사이에 줄무늬가 몇 개나 보일까?',69:'낮에는 먼바다를 날고, 밤이면 땅에 판 굴 속 둥지로 돌아오는 새야.',70:'머리 위를 잘 봐. 번식기에는 뿔처럼 까만 깃이 솟는 작은 바다오리야.'}
 return details[n]||facts(n).look
}
function taleText(c,s,x,y,size,col,align='left',limit=1450){
 c.font=size+'px Galmuri,"Noto Sans CJK KR","Malgun Gothic",sans-serif'
 c.fillStyle=col;c.textAlign=align;c.textBaseline='middle'
 if(s)c.fillText(s,x,y,limit)
}
function taleLines(c,text,x,y,width,size,step,limit,col=ink,shown=Infinity){
 let lines
 do{taleText(c,'',0,0,size,col);lines=textRows(c,text,width);if(lines.length<=limit)break;size--}while(size>16)
 for(let i=0;i<lines.length;i++){taleText(c,lines[i].slice(0,Math.max(0,shown)),x,y+i*step,size,col,'left',width);shown-=lines[i].length}
 return lines.length
}
function airmail(c,x,y,w,h){
 tileBox(c,x+3,y+9,w,h,10,'#01182977');tileBox(c,x,y,w,h,9,'#fff6da')
 c.save();c.translate(x,y)
 for(let i=12;i<w-32;i+=44){
 c.fillStyle=((i-12)/44)%2?'#356b9a':'#e45544'
 for(let j=0;j<9;j++){
  c.fillRect(i+9-j,j,22,1);c.fillRect(i+9-j,h-10+j,22,1)
 }}
 c.restore()
}
// 하늘이가 편지에 넣은 그림과 게임에서 촬영한 사진을 같은 자리에 놓는다.
function letterArt(c,A,n,id,photo){
 const reply=!!photo, m=facts(n)
 c.save();c.fillStyle='#102e47';c.fillRect(0,0,1280,616)
 for(let i=0;i<8;i++)waves(c,-48+(i%2)*36,24+80*i,1380,'#16405b')
 airmail(c,66,54,1148,500)
 c.fillStyle='#e5d6b6';c.fillRect(712,102,3,399)
 tileBox(c,111,122,551,358,4,'#d9c9a8')
 tileBox(c,105,116,551,358,4,'#fffcf0')
 if(reply){
  c.drawImage(photo,0,0,960,480,118,130,525,263)
  taleText(c,'독도  ·  '+FIELDS[id].title,380,432,25,teal,'center',500)
 }else{
  c.drawImage(A.skySchool,312,390,224,66,122,155,510,190)
  taleText(c,'내가 그린 독도',380,381,32,ink,'center')
  taleText(c,'2학년  하늘',380,427,23,teal,'center')
 }
 c.fillStyle='#efd480cb';c.fillRect(310,101,148,37)
 taleText(c,reply?'하늘이에게':'독도 탐험대에게',759,154,39,ink)
 for(let i=0;i<4;i++){c.fillStyle='#d6d0be';c.fillRect(760,245+i*60,394,2)}
 if(reply){
  taleText(c,'내가 만난 우산몬',760,222,26,teal)
  taleText(c,m.name,760,280,36,ink,'left',394)
  dot(c,A.wild,n,961,468,150,false)
 }else{
  taleText(c,'바위 위의 큰 동물,',760,222,30,ink)
  taleText(c,'정말 있었나요?',760,282,30,ink)
  glint(c,776,397,13,'#f2b93b')
  taleText(c,'답장을 기다릴게요!',810,399,26,teal)
 }
 c.restore()
}
function renderTale(c,A,ep,i,age=2,tall=false){
 const W=tall?760:1280,H=tall?1010:780
 if(c.canvas.width!==W)c.canvas.width=W
 if(c.canvas.height!==H)c.canvas.height=H
 const {ch,n,id,photo,lines}=ep,[art,say,line]=lines[i],last=i===lines.length-1
 c.save();c.fillStyle='#06233c';c.fillRect(0,0,W,H)
 const top=tall?106:0,artH=tall?372:616
 c.save();c.translate(0,top);c.scale(W/1280,artH/616)
 if(ep.key)drawMoment(c,A,ep,art,age)
 else if(art==='port')openingPort(c,A,age)
 else if(art==='night'||art==='storm')nightArt(c,A,art==='storm',age)
 else if(art==='paper'||art==='reply')letterArt(c,A,n,id,art==='reply'?photo:null)
 else{
  const img=A[sceneArt(art)]
  // v3.14 본편 컷씬 그림(ui/cuts/story-*)은 장면 직전에 불러온다. 아직이면 남색 바탕으로 잠깐 기다린다.
  if(!img){storyArt(art);c.fillStyle='#0a2a44';c.fillRect(0,0,1280,616)}
  else{const h=img.width*616/1280
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
  c.drawImage(img,0,Math.max(0,(img.height-h)*(art==='uiMain'?.85:String(art).startsWith('cs_story')?.45:.27)),img.width,Math.min(img.height,h),0,0,1280,616)}
  if(art==='uiMain'||art==='uiAlt')for(let k=0;k<14;k++){
   let r=Math.round(5*Math.sin(age*3.5+k*5))
   if(r>2)glint(c,491+(k*79)%435,432+(k*53)%90,r,'#fffceb')
  }
 }
 c.restore()
 if(age<.24&&(i===0||art!==lines[i-1][0])){
  c.fillStyle='rgba(3,27,45,'+(.55*(1-age/.24))+')';c.fillRect(0,top,W,artH)
 }
 if(tall){for(let j=0;j<6;j++)waves(c,0,490+j*92,W,'#123b55')}
 let headerTop=tall?23:18
 tileBox(c,20,headerTop,370,56,9,'#252a4ce8')
 taleText(c,ep.key?String(momentBy[ep.key].index).padStart(2,'0'):taleOrder[ch]||'0'+(ch+1),40,headerTop+27,24,gold)
 taleText(c,ep.key?momentBy[ep.key].title:taleTitles[ch],98,headerTop+27,25,cream,'left',277)
 const skip=[W-185,headerTop,164,56]
 tileBox(c,...skip,9,'#252a4ce8')
 taleText(c,'건너뛰기  ›',W-104,headerTop+27,23,cream,'center')
 const y=tall?544:576,left=tall?22:42,width=W-left*2,bottom=H-24
 seaPanel(c,left,y,width,bottom-y)
 const tab=Math.min(width-62,Math.max(180,say.length*29+77))
 tileBox(c,left+30,y-30,tab,60,10,ink)
 tileBox(c,left+35,y-25,tab-10,50,8,'#157e78')
 glint(c,left+58,y,8,gold);taleText(c,say,left+80,y-1,26,cream,'left',tab-62)
 // v3.28 1.10: 컷씬 대사도 한 자씩(처음 누르면 끝까지)
 taleLines(c,line,left+37,y+(tall?85:62),width-74,tall?36:30,tall?55:42,tall?5:2,ink,quietText||ep.reveal?Infinity:1+Math.floor(age*34))
 const prev=[left+26,bottom-(tall?85:58),tall?135:110,tall?64:45]
 if(i)taleText(c,'‹ 이전',prev[0]+12,prev[1]+prev[3]/2,tall?29:22,teal)
 for(let j=0;j<lines.length;j++)tileBox(c,W/2+(j-(lines.length-1)*.5)*24-7,prev[1]+prev[3]/2-6,14,12,3,j===i?teal:'#c6d7cf')
 const action=last?ep.key?(ep.replay?'앨범으로':'계속하기'):taleAction[ch]:'다음'
 const next=[W-left-(tall?260:237),prev[1],tall?225:208,prev[3]]
 taleText(c,action,next[0]+next[2]-34,next[1]+next[3]/2,tall?29:23,ink,'right',next[2]-38)
 const bx=next[0]+next[2]-19+Math.round(2*Math.sin(age*4)),by=next[1]+next[3]/2
 c.fillStyle=teal;for(let k=0;k<5;k++)c.fillRect(bx+k*3,by-12+k*3,3,26-k*6)
 c.restore()
 return {skip,prev,next,W,H,action}
}
function storyPhoto(n,id){return Number.isInteger(+n)&&+n>=1&&+n<100&&FIELDS[id]?.region==='독도'&&wasHere(n,id)}
function loadStory(src){
 const s=record.story??={read:false,arrived:false,photos:{},sent:null}
 s.photos??={}
 for(const [n,id] of Object.entries(src?.photos||{}))if(storyPhoto(n,id))s.photos[n]=id
 if(src?.read)s.read=true
 if(src?.arrived)s.arrived=true
 if(!s.sent&&src?.sent&&storyPhoto(src.sent.n,src.sent.id))s.sent={n:+src.sent.n,id:src.sent.id}
 return s
}
const story=loadStory(record.story)
for(const [n,id] of Object.entries(record.album))if(!story.photos[n]&&storyPhoto(n,id))story.photos[n]=id
let movie=null,storyToken=0
function updateLetter(){
 const hint=story.sent?'답장 다시 보기':Object.keys(story.photos).length?'답장 쓰기':story.arrived?'독도에서 우산몬 찍기':'독도로 가는 배 타기'
 $('letterBtn').title='하늘이의 편지 · '+hint+' (L)'
 $('letterBtn').textContent=Object.keys(story.photos).length&&!story.sent?'답장':'편지'
}
const storyLoading={}
function storyArt(k){k=sceneArt(k);if(images[k]||storyLoading[k]||!DATA.imgs[k])return;storyLoading[k]=loadFree(DATA.imgs[k]).then(img=>{images[k]=img;if(movie)filmPaint()}).catch(()=>{})}
function playPage(ch,n=67,id='dokdo',photo=null,replay=false,extra=null){
 for(const [k] of (extra?[]:storyLines(ch,n,id)))if(!images[sceneArt(k)]&&DATA.imgs[sceneArt(k)])storyArt(k)
 show(extra?momentBy[extra.key].title:taleTitles[ch],'cinema')
 const cv=add('canvas','','film'),next=button('다음',()=>nextBeat(1)),previousBtn=button('이전',()=>nextBeat(-1)),skip=button('건너뛰기',()=>endMovie())
 movie={ch,n,id,photo,replay,cv,next,previousBtn,skip,...extra,lines:extra?sideScript(extra.key,extra.mem):storyLines(ch,n,id),i:0,age:0,tick:0}
 cv.onclick=()=>nextBeat(1)
 filmPaint(true);next.focus({preventScroll:true})
 if(sound){if(ch===0)play('ferry-horn-short');else if(ch===1)play('gull-call-a');else score.sfx('talk')}
}
function filmPaint(layout=false){
 if(!movie)return
 const ep=movie,cv=ep.cv,tall=innerWidth<innerHeight*.99
 const r=renderTale(cv.getContext('2d'),images,ep,ep.i,ep.age,tall)
 if(!layout)return
 panel.style.width=Math.floor(Math.min(innerWidth,innerHeight*r.W/r.H))+'px'
 locate(ep.next,r.next,r.W,r.H);locate(ep.previousBtn,r.prev,r.W,r.H);locate(ep.skip,r.skip,r.W,r.H)
 ep.previousBtn.hidden=!ep.i
 const [,speaker,line]=ep.lines[ep.i]
 ep.next.setAttribute('aria-label',speaker+' · '+line+' · '+r.action)
 cv.setAttribute?.('aria-label',speaker+' · '+line)
}
function nextBeat(delta){
 if(!movie)return
 if(delta>0&&!quietText&&!movie.reveal&&1+Math.floor(movie.age*34)<movie.lines[movie.i][2].length){movie.reveal=true;movie.age=Math.max(.28,movie.age);filmPaint();return}
 movie.reveal=false
 if(movie.i+delta>=movie.lines.length)return endMovie()
 movie.i=Math.max(0,movie.i+delta);movie.age=0;filmPaint(true)
 if(sound){if(movie.ch===2&&movie.i===3)score.jingle('join');else score.sfx('talk')}
}
function endMovie(){
 if(!movie)return
 if(movie.key)return finishMoment(movie)
 const {ch,replay,n,id,photo}=movie
 movie=null;closePanel()
 if(!replay){
  if(ch===0)story.read=true
  if(ch===1)story.arrived=true
  if(ch===2)story.sent={n,id}
  if(ch===4){story.truth=true;story.storm=!story.netDone}
  remember();updateLetter()
 }
 if(ch===2)return showPostcard(n,id,photo)
 if(replay)return storyBook()
 // v3.13 본편: 기가 끝나면 할머니의 귀띔(단서 1), 승이 끝나면 텅 빈 바위(단서 4), 전이 끝나면 그물 치우기
 if(ch===0)addClue('granny',false)
 if(ch===1)return addClue('empty',true,()=>{if(Object.keys(story.photos).length&&!story.sent)note('독도 사진이 있어요. 답장 버튼으로 엽서를 만들 수 있어요.')})
 if(ch===4){updateGoal();return note('괭이갈매기 쉼터로 가서 엉킨 그물을 살펴봐요. 등대에서 이어지는 길이 있어요.')}
 if(ch===0&&state.f.region==='독도'&&!story.arrived)return playPage(1)
 if(Object.keys(story.photos).length&&!story.sent)return note('독도 사진이 있어요. 답장 버튼을 눌러 엽서를 만들어 보세요.')
 note(ch===0?'단서 1 / 5  ·  박물관 옛 사진, 저동항 어부, 가제바위를 찾아봐요. 왼쪽 위 ‘지금 할 일’을 누르면 데려다줘요.':'독도에서 우산몬을 찍고 ‘답장 쓰기’를 눌러 보자!')
}
function storyBook(){
 show('하늘이의 편지','observation')
 button(memoryLabel(),memoryHub,'plain')
 const ready=Object.keys(story.photos)
 add('p','“제 그림에는 아무도 안 살아요. 제가 뭘 그려 넣으면 좋을까요?”','fact')
 add('p',story.sent?'하늘이가 답장을 받았어요. 다른 사진으로도 엽서를 만들어 볼까요?':ready.length?'하늘이에게 보낼 독도 사진을 한 장 골라요.':state.f.region==='독도'?'이곳에서 만난 우산몬을 촬영해요. 강치의 옛 기록은 엽서에 넣을 수 없어요.':'도동항에서 배를 타고 독도에 가요. 하늘이가 그릴 친구를 찾아 사진을 찍어 주세요.','reward')
 if(!ready.length){
  if(state.id==='dodong')button('선착장까지 걸어가기',()=>visit(0))
  else if(state.f.region==='독도'&&SITES[state.id]?.length)button('주변의 우산몬 찾기',creatureList)
  else if(state.f.region==='독도')button('동도 부두로 이동',()=>move('dokdo'))
  else button('도동항으로 이동',()=>move('dodong'))
 }else{
  const grid=add('div','','creatures')
  for(let k of ready){const n=+k,id=story.photos[n],btn=el('button')
   btn.append(thumbnail(n),el('b',facts(n).name),el('small',FIELDS[id].title))
   btn.onclick=()=>previewReply(n,id);grid.append(btn)
  }
 }
 add('small','이야기 다시 보기','source')
 button('01　'+taleTitles[0],()=>playPage(0,67,'dokdo',null,true),'plain')
 if(story.arrived)button('02　'+taleTitles[1],()=>playPage(1,67,'dokdo',null,true),'plain')
 if(story.truth)button('03　'+taleTitles[4],()=>playPage(4,67,'dokdo',null,true),'plain')
 if(story.sent)button('04　'+taleTitles[2],()=>previewReply(story.sent.n,story.sent.id,true),'plain')
}
async function previewReply(n,id,replay=false){
 if(!storyPhoto(n,id))return
 show('하늘이에게 보낼 엽서','observation')
 const token=++storyToken,cv=add('canvas','','photoCard')
 try{await makePost(cv,n,id)}catch{if(token===storyToken)add('p','사진을 불러오지 못했어요. 편지에서 다시 선택해 주세요.');return}
 if(token!==storyToken||!panel.open)return
 const play=()=>playPage(2,n,id,cv,replay)
 if(replay)return play()
 add('p','“하늘아, 네 그림에 초대하고 싶은 친구를 찾았어. 이름은 ‘'+facts(n).name+'’!”','fact')
 add('p',storyDetail(n),'reward')
 const row=add('div','','actions')
 addAct(row,'다른 사진 고르기',storyBook);addAct(row,'이 사진으로 답장하기',play,true)
 add('small','게임 속 하늘이에게만 전달돼요.','source')
}
function drawReply(c,A,n,id,photo){
 c.canvas.width=1280;c.canvas.height=780
 letterArt(c,A,n,id,photo)
 c.fillStyle='#102e47';c.fillRect(0,593,1280,187)
 taleText(c,'하늘아, 네 그림에 이 친구도 그려 줄래?',71,607,35,'#ffda79')
 taleLines(c,storyDetail(n),71,667,1134,27,37,2,cream)
 taleText(c,'독도 탐험대  ·  우산몬 관찰 엽서',1207,741,21,'#93e6d8','right')
}
function showPostcard(n,id,photo){
 show('하늘이에게 답장을 보냈어요!','observation')
 const cv=add('canvas','','photoCard')
 drawReply(cv.getContext('2d'),images,n,id,photo)
 cv.ready=true
 add('p','하늘이가 그림을 완성했어요. 편지에서 이야기를 다시 보거나 다른 친구를 소개할 수 있어요.','reward')
 const row=add('div','','actions')
 addAct(row,'엽서 저장',()=>download(cv,'letter'));addAct(row,'계속 탐험',closePanel,true)
}

// 도동항 전경에서 두 학생, 김 박사, 여객선을 먼저 보여 준다.
function openingPort(c,A,t){
 const bg=A.dodong
 c.save()
 const amt=Math.min(1,t/5),u=amt*amt*(3-2*amt)
 c.translate(640,316);c.scale(1+.065*u,1+.065*u);c.translate(-640,-316)
 c.imageSmoothingEnabled=true;c.drawImage(bg,0,-184,1280,1280*bg.height/bg.width)
 for(let j=0;j<30;j++){
  const q=Math.sin(t*2.9+j*5.12)
  if(q>.57)glint(c,448+j*13,397+j*23%176,Math.round(5*q),'#e0fffc')
 }
 c.imageSmoothingEnabled=false
 for(const [n,x,y,d] of [[0,594,279,2],[1,663,290,2],[2,747,271,1]]){
  c.fillStyle='#172b4d55';c.beginPath();c.ellipse(x,y,30,8,0,0,7);c.fill()
  c.drawImage(A['c'+n],0,d*192,192,192,x-48,y-92,96,96)
 }
 dot(c,A.wild,67,443+Math.min(1,t/2)*28,312-Math.abs(Math.sin(t*5))*4,35,false)
 c.restore()
 tileBox(c,55,345,384,131,11,'#052943eb')
 tileBox(c,55,345,8,131,3,'#ffd063')
 taleText(c,'울릉도',94,379,24,'#89eee1')
 taleText(c,'도동항',92,430,55,cream)
 taleText(c,'독도행 여객선',261,436,22,'#ffe198')
}
