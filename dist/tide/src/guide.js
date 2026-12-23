// 독도 탐험대 v3.13 · ‘지금 할 일’ 길잡이
// 왼쪽 ‘지금 할 일’을 누르면 그 목표를 바로 실행하고, 다음에 눌러야 할 것을 노란 형광펜으로 알려 준다.
//  - 창이 열리면: 그 창에서 눌러야 할 단추(카드의 행동 단추, 목록의 해당 항목 등)를 노란 테두리와 말풍선으로
//  - 창이 닫혀 있으면: 걸어갈 대상(사람·우산몬·지점)을 필드에서 노란 고리와 화살표로(game.js render의 w.spotTarget)
let spotEl=null,spotUntil=0,guiding=null,guideSeen=''
function spotOn(el,tip='여기를 눌러요'){
 if(!el||el===spotEl)return
 spotEl=el;spotUntil=performance.now()+15000;if(guiding)guiding.shown=true
 const box=$('spot'),t=$('spotTip');if(!box)return
 box.hidden=false;t.hidden=false;t.textContent='👆 '+tip
 el.addEventListener('click',()=>spotOff(),{once:true})
 if(!panel._guideTap){panel._guideTap=true;panel.addEventListener('pointerdown',()=>{if(spotEl&&panel.contains(spotEl))spotOff()},true)}
 requestAnimationFrame(placeSpot)
}
function placeSpot(){
 const el=spotEl,box=$('spot'),t=$('spotTip')
 if(!el||!box)return
 // 창(dialog)은 브라우저 최상위 층이라, 창이 열려 있으면 표시를 창 안에 넣어야 위에 보인다(창의 위치만큼 좌표를 뺀다)
 const host=panel.open&&panel.contains(el)?panel:$('main')||document.body
 if(box.parentNode!==host)host.append(box,t)
 const inP=host===panel,hb=inP?panel.getBoundingClientRect():{left:0,top:0},pos=inP?'absolute':'fixed'
 if(inP){hb.left+=panel.clientLeft-panel.scrollLeft;hb.top+=panel.clientTop-panel.scrollTop}
 box.style.position=t.style.position=pos
 if(!el.isConnected||performance.now()>spotUntil||!el.offsetParent&&getComputedStyle(el).position!=='fixed'){spotOff();return}
 let r=el.getBoundingClientRect()
 // 대화 카드의 행동 단추는 그림 속에 그려져 있어서(투명 단추가 카드 전체를 덮음) 그려진 자리를 계산한다
 if(el===activeCard?.go&&activeCard.box?.action){const q=activeCard.cv.getBoundingClientRect(),[ax,ay,aw,ah]=activeCard.box.action,k=q.width/activeCard.box.width;r={left:q.left+ax*k,top:q.top+ay*k,width:aw*k,height:ah*k,bottom:q.top+(ay+ah)*k}}
 if(r.width<2){spotOff();return}
 Object.assign(box.style,{left:r.left-hb.left-7+'px',top:r.top-hb.top-7+'px',width:r.width+14+'px',height:r.height+14+'px'})
 const tw=t.offsetWidth,th=t.offsetHeight,above=r.top-th-16>8
 Object.assign(t.style,{left:Math.max(8,Math.min(innerWidth-tw-8,r.left+r.width/2-tw/2))-hb.left+'px',top:(above?r.top-th-16:r.bottom+16)-hb.top+'px'})
 t.classList.toggle('below',!above)
 requestAnimationFrame(placeSpot)
}
function spotOff(){spotEl=null;const b=$('spot'),t=$('spotTip');if(b)b.hidden=true;if(t)t.hidden=true}
// 목표 하나를 길잡이와 함께 실행
function guide(g){
 if(!g)return goalBook()
 spotOff();guideSeen=''
 guiding={g,until:performance.now()+45000,shown:false}
 note('🎯 '+g.t+'  ·  노란 표시를 따라가요')
 if(sound)score.sfx('select')
 g.go?.()
 requestAnimationFrame(guideTick)
}
// 창 안에서 눌러야 할 단추 고르기: 목표의 단서 글자 → 카드 행동 단추 → 첫 번째 주요 단추
function guideButton(){
 const g=guiding?.g,c=$('content');if(!c)return null
 const all=[...c.querySelectorAll('button')].filter(b=>!b.disabled&&b.offsetParent&&b.id!=='closePanel')
 const want=hintButton(g,all)
 if(want)return [want,'눌러서 '+want.textContent.trim().replace(/\s+/g,' ')]
 const go=activeCard?.go;if(go&&go.isConnected&&go.offsetParent)return [go,'여기를 눌러요']
 const main=all.find(b=>!b.classList.contains('plain'))||all[0]
 return main?[main,'여기를 눌러요']:null
}
function guideEnd(){guiding=null;if(state)state.spotTarget=null;spotOff();updateGoal()}
function guideTick(){
 if(!guiding)return
 const now=performance.now()
 // 목표를 이루면 바로 끝(사진 저장처럼 창이 열린 채로 끝나도 더는 가리키지 않는다)
 const done=goalDone(guiding.g)
 if(now>guiding.until||done&&(guiding.shown&&!spotEl||!panel.open&&!movie)){guideEnd();return}
 if(panel.open&&!movie&&!arrival){
  state.spotTarget=null
  // 창 내용이 바뀌었을 때만 한 번 가리킨다. 한 번 누른 화면은 다시 가리키지 않는다.
  const key=$('heading')?.textContent+'|'+$('content')?.childElementCount+'|'+(activeCard?.options?.text||'')
 if(key!==guideSeen&&!(done&&guiding.shown)){guideSeen=key;spotOff();const pick=guideButton();if(pick)spotOn(...pick)}
 }else if(!panel.open&&spotEl)spotOff()
 requestAnimationFrame(guideTick)
}
// 필드의 대상(사람·우산몬·지점)을 노란 고리로
function spotTarget(fn){if(state)state.spotTarget=fn}
// v3.23 자동 형광펜: ‘데려다줘’를 누르지 않았어도, 지금 할 일에 필요한 단추가 창에 보이면 노란 표시로 알려 준다
// (예: 사진을 찍은 관찰 카드에서 ‘인사하기’, 첫인사 창에서 다음 단추). 같은 화면에서는 한 번만 가리킨다.
let hintSeen=''
function hintButton(g,all){
 const words=[].concat(g?.click||[])
 if(!words.length)return null
 return all.find(b=>words.includes('@'+b.dataset.guide))||all.find(b=>words.some(w=>w[0]!=='@'&&b.textContent.includes(w)))
}
function goalHint(g){
 if(guiding||!panel.open||movie||arrival||panel.classList?.contains('deckMenu'))return
 const c=$('content');if(!c||typeof c.querySelectorAll!=='function')return
 const all=[...c.querySelectorAll('button')].filter(b=>!b.disabled&&b.offsetParent&&b.id!=='closePanel')
 const el=hintButton(g,all)
 if(!el)return
 const key=$('heading')?.textContent+'|'+el.textContent+'|'+c.childElementCount
 if(key===hintSeen||el===spotEl)return
 hintSeen=key;spotOn(el,'눌러서 '+el.textContent.trim().replace(/\s+/g,' '))
}
