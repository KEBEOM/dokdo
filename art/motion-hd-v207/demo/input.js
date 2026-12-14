const $=id=>document.getElementById(id),map=$('map'),g=map.getContext('2d'),menu=$('roster'),images={},keys=new Set()
let world,zoom=2,stick=null,axis=[0,0],prev=0
function size(){map.width=innerWidth<=660?768:1280;map.height=innerWidth<=660?Math.min(950,Math.max(576,Math.round(768*(innerHeight-235)/Math.max(310,innerWidth-26)))):720}
size();addEventListener('resize',size)
function face(c,id){let a=c.getContext('2d');a.clearRect(0,0,c.width,c.height);a.imageSmoothingEnabled=false;a.drawImage(images['c'+id],0,0,192,192,0,0,c.width,c.height)}
function select(i){i=(i+32)%32;world.select(i);face($('icon'),i);$('who').textContent=DATA.names[i];[...$('list').children].forEach((b,k)=>b.className=k==i?'on':'');if(menu.open)menu.close()}
function reset(){world=promenade(DATA,images);clear();select(0);zoom=2;$('zoom').textContent='확대 ＋'}
function clear(){keys.clear();axis=[0,0];stick=null;$('stick').style.display='none'}
function setup(){
 DATA.names.forEach((txt,i)=>{let b=document.createElement('button'),v=document.createElement('canvas');v.width=v.height=192;face(v,i);b.append(v,txt);b.onclick=()=>select(i);$('list').append(b)})
 reset()
 $('choose').onclick=()=>{clear();menu.showModal();$('list').children[world.me.id].focus()}
 $('close').onclick=()=>menu.close()
 $('zoom').onclick=()=>{zoom=zoom==2?3:zoom==3?1:2;$('zoom').textContent=zoom==2?'확대 ＋':zoom==3?'전체 보기':'기본 배율'}
 $('reset').onclick=reset
 addEventListener('blur',clear)
 addEventListener('keydown',e=>{if(menu.open||e.metaKey||e.ctrlKey||e.altKey)return
 if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ShiftLeft','ShiftRight'].includes(e.code)){e.preventDefault();keys.add(e.code);if(!e.repeat&&['KeyQ','KeyE'].includes(e.code))select(world.me.id+(e.code==='KeyE'?1:-1))}})
 addEventListener('keyup',e=>keys.delete(e.code))
 map.onpointerdown=e=>{clear();map.setPointerCapture(e.pointerId);let r=map.getBoundingClientRect();stick=[e.clientX,e.clientY];Object.assign($('stick').style,{display:'block',left:(stick[0]-r.left)+'px',top:(stick[1]-r.top)+'px'})}
 map.onpointermove=e=>{if(!stick)return;let dx=e.clientX-stick[0],dy=e.clientY-stick[1],a=Math.hypot(dx,dy);axis=a<6?[0,0]:[dx,dy].map(n=>Math.abs(n/a)>.4?Math.sign(n):0)}
 map.onpointerup=map.onpointercancel=map.onlostpointercapture=clear
 ;[...$('pad').children].forEach((b,i)=>{b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);axis=[[-1,0],[0,-1],[0,1],[1,0]][i]};b.onpointerup=b.onlostpointercapture=b.onpointercancel=clear})
 $('busy').style.display='none';requestAnimationFrame(frame)
}
function frame(t){
 let dt=Math.min(.045,(t-prev)/1000);prev=t
 let has=(a,b)=>Number(keys.has(a)||keys.has(b)),x=has('ArrowRight','KeyD')-has('ArrowLeft','KeyA')||axis[0],y=has('ArrowDown','KeyS')-has('ArrowUp','KeyW')||axis[1]
 if(!menu.open){world.tick(dt,x,y,has('ShiftLeft','ShiftRight'));world.draw(g,zoom)}
 requestAnimationFrame(frame)
}
Promise.all(Object.entries(DATA.assets).map(([k,s])=>new Promise((ok,fail)=>{let a=images[k]=new Image();a.onload=ok;a.onerror=fail;a.src=s}))).then(setup).catch(e=>{$('busy').textContent='그림을 불러오지 못했어요. 최신 브라우저에서 다시 열어 주세요.';console.error(e)})
