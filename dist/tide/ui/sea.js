// 960 × 540 stage. The camera rides the ship. Roll, heave and wave phases
// use a shared 12 second period. The horizon and the interface stay independent.
const titleTide=(()=>{
 const tau=Math.PI*2,cache=new WeakMap()
 const clamp=x=>Math.max(0,Math.min(1,x))
 const poly=(c,P)=>{c.beginPath();for(let i=0;i<P.length;i+=2)c.lineTo(P[i],P[i+1]);c.closePath()}
 function layer(c,w,h){
  const b=typeof document==='undefined'?new c.canvas.constructor(w,h):document.createElement('canvas')
  b.width=w;b.height=h;return b
 }
 function prepare(c,img,alt){
  if(cache.has(img))return cache.get(img)
  const w=img.width,h=img.height,sea=layer(c,w,h),ctx=sea.getContext('2d')
  ctx.scale(w/960,h/540);ctx.drawImage(img,0,0,960,540)
  // Clear air for the flight paths. Feather neighboring sky behind the animated flock.
  function patch(x,y,W,H,dx,dy=0){
   const pad=6
   for(let j=pad;j>=0;j--){
    const l=x-j,t=y-j,ww=W+2*j,hh=H+2*j
    ctx.globalAlpha=1/(j+1)
    ctx.drawImage(img,(l+dx)*w/960,(t+dy)*h/540,ww*w/960,hh*h/540,l,t,ww,hh)
   }
  }
  if(!alt){
   patch(113,24,55,33,63);patch(171,82,24,16,44)
   patch(850,22,61,37,-75);patch(813,78,31,16,-49)
  }else{
   const blue=ctx.createLinearGradient(0,0,0,89);['#085cbd','#095ebc','#0d66c7','#166fc9','#1b7bd4'].forEach((col,i)=>blue.addColorStop(i/4,col));ctx.fillStyle=blue;ctx.fillRect(864,1,80,55);patch(810,56,32,14,-59);patch(836,69,24,14,-50)
  }
  // Feather the narrow revealed strip along the two foreground silhouettes.
  function pad(P,dx,dy,base=0){
   ctx.save();poly(ctx,P);ctx.clip()
   ctx.drawImage(img,dx,dy,960,540);ctx.restore()
  }
  if(!alt){
   pad([0,73,30,92,30,112,90,133,96,162,51,170,0,172],-108,0)
   pad([0,156,78,155,87,167,82,202,43,227,42,304,0,304],-78,0)
   // The open horizon to the left of the main island.
   ctx.drawImage(img,49*w/960,297*h/540,29*w/960,23*h/540,58,297,91,23)
   patch(39,321,109,100,310,3)
   patch(181,325,143,94,163,12)
   patch(213,312,56,12,132,19)
   patch(61,417,259,42,304,0);patch(165,346,41,71,305,4);patch(48,326,79,23,300,0)
   patch(811,357,57,53,-153,0);patch(796,370,42,15,-123,0)
   patch(812,399,76,78,-154,0);patch(862,409,52,51,-184,0)
   patch(885,443,70,42,-225,0);patch(815,469,144,35,-202,-26)
   patch(326,472,200,33,0,-42);patch(518,482,296,34,0,-37)
  }else{
   patch(725,218,43,55,-44,14);patch(727,210,38,16,-64,15)
   patch(713,273,73,70,-148,-28);patch(817,234,48,50,-290,1)
   patch(810,281,60,53,-269,3);patch(757,248,36,35,-260,0);patch(804,250,76,40,-265,0)
  }
  const a={sea};cache.set(img,a);return a
 }
 // A gull has a gliding phase, a shoulder and a hinged outer wing with dark primaries.
 function fly(c,x,y,s,a,dir){
  c.save();c.translate(x,y);c.scale(s*dir,s);c.rotate(.13*Math.sin(a*.5))
  const lift=Math.sin(a)*(.58+.42*Math.cos(a*.5)),tip=Math.sin(a-.75)
  function wing(k){
   const ex=13*k,ey=-9-10*lift,tx=31*k,ty=-11-16*lift-8*tip+3*k
   c.fillStyle=k>0?'#e0eaf6':'#fffff7'
   c.beginPath();c.moveTo(-3,1);c.quadraticCurveTo(ex*.53,ey-2,ex,ey-2)
   c.quadraticCurveTo(22*k,ey+(ty-ey)*.38-4,tx,ty)
   c.quadraticCurveTo(20*k,ey+(ty-ey)*.54,ex,ey+4)
   c.lineTo(k*2,4);c.closePath();c.fill()
   c.fillStyle='#34456c';poly(c,[tx,ty,23*k,ey+(ty-ey)*.62-2,20*k,ey+(ty-ey)*.5+1,26*k,ty+1]);c.fill()
  }
  wing(-1)
  poly(c,[-13,4,-7,0,3,-2,8,0,7,3,-1,5,-7,4]);c.fillStyle='#f7faff';c.fill()
  wing(1)
  c.fillStyle='#fffef2';c.beginPath();c.arc(6,-1,3.7,0,tau);c.fill()
  c.fillStyle='#f9af37';poly(c,[8,-1,15,1,8,2]);c.fill();c.fillStyle='#19293d';c.fillRect(6,-2.5,1.6,1.6)
  c.restore()
 }
 function flock(c,p,alt){
  const u=p/tau,entries=alt?[[.28,138,.91,1],[.63,74,.57,-1],[.56,85,.32,-1],[.07,93,.45,1]]:
  [[.165,83,1,1],[.117,104,.43,1],[.22,97,.33,1],[.13,157,.81,-1],[.198,168,.48,-1]]
  entries.forEach(([o,y,s,d],i)=>{
   let x=((u+o)%1)*1110-75
   if(d<0)x=960-x
   fly(c,x,y+Math.sin(p*2+i*4.3)*19+Math.cos(p*4+i)*3,s*(1+.14*Math.sin(p+i)),p*(i%2?20:16)+i*2,d)
  })
 }
 function glitter(c,p,alt){
  const line=alt?224:326,depth=alt?214:164
  // Short wave crests get broader near the viewer. Phase speed increases with depth.
  c.save()
  for(let j=0;j<151;j++){
   let f=((j*47)%151)/151
   const z=.12+f*f*.88,v=(p*(2+j%4)+j*17.19)
   const a=clamp((Math.cos(v)+.66)*.66),x=((j*391.71)%1015)-30+Math.sin(v)*z*13
   const y=line+z*depth+Math.sin(p*3+x*.023+z*16)*z*3
   if(!alt&&y>464+x*.033||alt&&y>510-x*.205)continue
   const l=(2+z*19)*(.4+.6*a)
   c.globalAlpha=a*.68;c.strokeStyle=j%4?'#b1faff':'#ffffff';c.lineWidth=.5+z*1.25
   c.beginPath();c.moveTo(x-l,y+z);c.quadraticCurveTo(x-l*.28,y+z,x,y-z*1.4);c.lineTo(x+l*.49,y);c.lineTo(x+l,y);c.stroke()
   if(j%4===0&&a>.35){
    const r=(1+z*4)*a
    c.globalAlpha=Math.pow(a,3);c.fillStyle='#fffde4';poly(c,[x,y-r*2,x+r*.29,y-r*.34,x+r*1.7,y,x+r*.29,y+r*.32,x,y+r*2,x-r*.3,y+r*.34,x-r*1.6,y,x-r*.24,y-r*.32]);c.fill()
   }
  }
  c.restore()
 }
 function spray(c,p,alt){
  c.save()
  for(let i=0;i<116;i++){
   const age=(p/tau*(7+i%4)+i*.38196)%1,bead=(i*79%117)/117
   const x=(alt?290+bead*409:298+bead*557)-age*30
   const y=(alt?539-x*.275:475+(x-367)*.057)+Math.sin(x*.035+p*3)*7
   const strength=clamp(.53+.43*Math.sin(p*4+x*.028)+.24*Math.sin(p*7))
   const h=(17+((i*27)%31))*strength
   c.fillStyle=i%2?'#edffff':'#8ce5ff';c.globalAlpha=(1-age**3)*.9
   c.beginPath();c.arc(x,y-age*(1-age)*4*h,1.1+i%5*.35,0,tau);c.fill()
  }
  c.restore()
 }
 function breeze(c,p,alt){
  // Roots stay on the crown. Bending travels along each lock from root to tip.
  // Project a tapered ribbon from the strand tangent, with a shaded underside.
  const sets=alt?[
   [849,250,1,35,25,3,7,.8],[845,263,1,34,18,4,7,1.8],[853,253,1,37,22,6,5,2.6],
   [847,244,1,39,15,1,2,.2],[846,260,1,49,26,5,2,2.45],
   [745,222,1,24,4,-5,4,2.2],[751,228,1,24,11,-4,5,1.6],[740,220,1,19,-1,-6,1.5,.15]
  ]:[
   [84,341,-1,61,30,16,12,.45],[75,354,-1,57,33,12,13,1.3],
   [67,368,-1,49,29,9,12,1.9],[68,380,-1,40,27,5,9,2.7],
   [82,333,-1,67,21,12,4,1.1],[68,358,-1,56,19,7,3,.4],
   [76,374,-1,62,29,8,2,1.5],[101,320,-1,56,17,-5,2.2,2.5],
   [227,342,-1,41,-9,6,10,1.1],[215,354,-1,48,-1,7,10,1.9],
   [214,367,-1,46,5,10,8,2.5],[211,382,-1,41,9,3,8,3.3],
   [247,323,-1,39,-8,-10,6,.6],[242,321,-1,36,-10,-8,2,1.3],
   [218,353,-1,58,-4,8,2,.3]
  ]
  c.save();c.lineCap='round';c.lineJoin='round'
  for(const [x,y,d,L,drop,bend,width,k] of sets){
   const girl=alt?x>800:x<150
   const strength=(alt?(girl?.71:.48):.94)*(girl?1:.62)
   const H=[],N=16
   for(let j=0;j<=N;j++){
    const u=j/N,q=p-.21*u-.026*k,sw=Math.sin(q*4-.24)+.51*Math.sin(q*7-1.1)+.24*Math.sin(q*13+k*.6)
    const gust=clamp(.38+sw*.42),wave=Math.sin(8*p-u*4.95+.77*k)+.41*Math.cos(13*p-u*6.5+k)
    const lift=strength*(gust*(girl?28:20)+wave*6.6+Math.sin(3*p-u*3+k)*3.8)
    const X=x+d*u*(L+(gust-.5)*strength*10*u+wave*2*u)
    const Y=y+drop*u+bend*Math.sin(Math.PI*u)-lift*u**1.45
    H.push([X,Y])
   }
   function edge(j,z){
    const a=H[Math.max(j-1,0)],b=H[Math.min(j+1,N)],dx=b[0]-a[0],dy=b[1]-a[1],u=j/N
    const r=width*(.15+.85*Math.min(1,u*4))*(.75+.34*Math.sin(u*3.8))*(1-u**1.67)*z*d/Math.hypot(dx,dy)
    return [H[j][0]-dy*r,H[j][1]+dx*r]
   }
   function shape(a,b,from,to,col){
    c.fillStyle=col;c.beginPath()
    for(let j=from;j<=to;j++)c.lineTo(...edge(j,a))
    for(let j=to;j>=from;j--)c.lineTo(...edge(j,b))
    c.closePath();c.fill()
   }
   shape(-.57,.57,0,N,alt?'#201c24':'#19172c')
   if(width>=4){
    shape(-.42,.31,0,14,alt?'#37303a':girl?'#40304f':'#3c374f')
    shape(-.37,-.08,2,11,alt?'#493c43':girl?'#694760':'#575069')
    if(width>7)shape(-.33,-.17,5,8,alt?'#745450':girl?'#976073':'#786375')
   }
  }
  c.restore()
 }
 // The deck, two students, railing and perched gull share one rigid frame.
 function boat(c,img,p,alt){
  c.save()
  c.translate(480,388+2.5*Math.sin(3*p+.6));c.rotate(.0038*Math.sin(2*p-.5));c.translate(-480,-388)
  c.save();c.beginPath()
  if(!alt){
   c.moveTo(-2,72);c.lineTo(85,121);c.lineTo(96,154);c.lineTo(94,186);c.lineTo(54,220);c.lineTo(53,215)
   c.bezierCurveTo(72,211,76,263,38,262);c.lineTo(38,447)
   c.lineTo(56,448);c.lineTo(83,414);c.bezierCurveTo(43,428,28,405,31,380);c.lineTo(19,394);c.lineTo(17,363);c.lineTo(45,347);c.lineTo(51,328);c.lineTo(83,320)
   c.bezierCurveTo(94,288,151,307,162,354);c.lineTo(161,396);c.lineTo(151,404)
   c.lineTo(158,426);c.lineTo(181,455);c.lineTo(193,422);c.lineTo(212,410)
   c.lineTo(187,409);c.lineTo(175,352);c.lineTo(191,341);c.lineTo(192,324);c.lineTo(214,324)
   c.bezierCurveTo(235,292,296,325,295,373);c.lineTo(320,373);c.lineTo(323,420)
   c.bezierCurveTo(341,434,333,462,329,469);c.lineTo(821,493)
   c.lineTo(826,474);c.bezierCurveTo(803,461,802,409,824,397);c.lineTo(819,383)
   c.lineTo(793,383);c.lineTo(793,373);c.lineTo(819,369)
   c.bezierCurveTo(827,349,868,357,863,392);c.bezierCurveTo(914,404,916,447,960,482)
   c.lineTo(959,493);c.lineTo(902,479);c.lineTo(902,495);c.lineTo(964,500)
  }else{
   c.moveTo(0,548);c.lineTo(57,537);c.lineTo(680,349);c.lineTo(700,330);c.lineTo(702,308)
   c.lineTo(714,277);c.lineTo(733,258);c.lineTo(721,228);c.lineTo(731,213);c.lineTo(760,211)
   c.lineTo(772,231);c.lineTo(762,255);c.lineTo(793,282);c.lineTo(800,333);c.lineTo(808,289)
   c.lineTo(821,282);c.bezierCurveTo(787,287,814,233,834,233)
   c.bezierCurveTo(863,231,895,281,853,281);c.lineTo(881,330);c.lineTo(962,318)
  }
  c.lineTo(964,544);c.lineTo(-4,544);c.closePath();c.clip()
  c.drawImage(img,0,0,960,540);c.restore()
  breeze(c,p,alt)
  if(!alt&&Math.cos(3*p)>.994){
   c.strokeStyle='#76665a';c.lineWidth=1.8;c.beginPath();c.moveTo(825,373);c.lineTo(832,373);c.stroke()
  }
  c.restore()
 }
 function scene(c,img,x,y,w,h,alt,time){
  const p=tau*(time%12)/12,{sea}=prepare(c,img,alt)
  c.save();c.translate(x,y);c.scale(w/960,h/540);c.beginPath();c.rect(0,0,960,540);c.clip()
  c.scale(1.025,1.025);c.translate(-12,-6.75)
  c.save()
  const horizon=alt?221:326
  c.translate(480,295+5*Math.sin(3*p)+1.2*Math.sin(5*p+.23));c.rotate(-.008*Math.sin(2*p-.55));c.translate(-480,-295)
  c.drawImage(sea,0,0,960,540)
  // Integrate wave slope along the view direction. A receding surface has small
  // amplitudes at the horizon, long near crests and a phase-delayed reflected swell.
  const bottom=alt?520:499
  let start=horizon
  for(let i=horizon;i<bottom;i+=3){
   const z=(i-horizon)/(bottom-horizon),b=z*z
   const end=i+3+z*(2.6*Math.sin(.097*i-5*p)+1.4*Math.sin(.175*i+3*p))
   const drift=z*4*Math.sin(i*.034-p*3)+b*4*Math.cos(i*.074+p*4)
   c.drawImage(sea,0,i*img.height/540,img.width,3.7*img.height/540,drift,start,960,end-start+.75);start=end
  }
  glitter(c,p,alt);flock(c,p,alt);spray(c,p,alt);c.restore()
  boat(c,img,p,alt);c.restore()
 }
 return scene
})()
