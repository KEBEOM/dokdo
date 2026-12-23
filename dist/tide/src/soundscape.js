// Shared with the offline listening preview. All little bird and insect phrases
// and beds of sound are synthesized here. Local recordings have their own bus.
const fieldRate=22050
function naturePCM(key,seed=31){
 const R=fieldRate,pi=Math.PI
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const n=Math.round(R*({air:9.7,leaf:12.9,stream:6.7,under:7.4,surf:9.8,chirp:2.5,trill:2.2,bugs:2.7,horn:2.5,gull:1.9}[key]||1))
 let a=new Float32Array(n)
 function sweep(at,dur,f,end,v,arc=0,flutter=0,env=.012){
  let p=0,j=Math.floor(R*at)
  for(let i=0;i<dur*R&&j+i<n;i++){
   const u=i/(dur*R),t=i/R
   p+=2*pi*(f+(end-f)*u+arc*4*u*(1-u)+flutter*Math.sin(2*pi*t*20))/R
   a[j+i]+=v*Math.sin(p)*Math.min(1,t/env,(dur-t)/(env*1.8))*(.88+.12*Math.sin(6*u))
  }
 }
 if(key==='trill'||key==='chirp'){
  let f=1650+rand()*520
  if(key==='trill'){
   sweep(.01,.17,f*.94,f*1.33,.49,360,12)
   for(let j=0;j<5;j++)sweep(.31+j*.127,.107,f*1.43-j*70,f*.87,.35-j*.03,220,26)
   sweep(1.35,.26,f*.98,f*1.23,.29,360,11)
  }else{
   for(let [t,d,x,y,g,h] of [[0,.21,.82,1.14,.49,506],[.34,.145,1.15,.91,.36,317],[.54,.14,.91,1.03,.41,367],[.76,.27,.94,.69,.34,422],[1.55,.165,1.03,1.38,.155,240],[1.82,.13,1.27,1.07,.145,259]])sweep(t,d,f*x,f*y,g,h,18)
  }
  for(let i=n-1;i>2133;i--)a[i]+=.15*a[i-2133]
  return a
 }
 if(key==='bugs'){
  const f=3820+rand()*865
  for(let i=0;i<5;i++)for(let j=0;j<4;j++){
   let x=.482*i+.038*j
   sweep(x,.029,f+55*rand(),f-98,.34*(.76+.24*Math.cos(i*2)),52,15,.006)
   sweep(x+.218,.017,f*.79,f*.78,.077,23,0,.005)
  }
  return a
 }
 if(key==='horn'){for(let k=1;k<=6;k++)for(let base of [146,183.9])sweep(.014*k,1.74,base*k,base*k*.982,.39/k,base*.014*k,0,.24);return a}
 if(key==='gull'){for(let j=0;j<2;j++){sweep(j*.69,.54,1130,704,.55,427,21,.08);sweep(j*.69,.54,2260,1408,.17,854,42,.08)}return a}
 // Several timescales of filtered noise and short individual leaf transients.
 let b=0,l=0,s=0,s2=0,r=0,r2=0,f=0,c=0,d=0
 for(let i=0;i<n;i++){
  let u=i/n,q=2*pi*u,w=rand()*2-1
  b+=.013*(w-b);l+=.076*(w-l);s+=.47*(w-s);s2+=.42*(s-s2)
  r+=.0015*(w-r);r2+=.005*(w-r2);f+=.23*(w-f)
  let gust=.57+.26*Math.sin(2*q)+.14*Math.sin(5*q+.62)+.09*Math.cos(11*q)
  if(key==='air')a[i]=(b-r)*gust*1.6
  if(key==='under')a[i]=2.2*(r2-r)*(.66+.2*Math.sin(q*3))
  if(key==='leaf'){
   if(rand()<.0022)c=Math.max(c,rand())
   c*=.998;d+=.002*(c-d)
   a[i]=(s2-l+.08*(w-s))*gust*(.32+1.3*d)+.21*(l-b)
  }
  if(key==='stream')a[i]=(.44*(s-b)+.53*(l-b))*(.77+.12*Math.sin(q*3)+.09*Math.sin(q*7))
  if(key==='surf')a[i]=(.88*l+.4*(s2-l)*gust)*(.16+.84*(.5+.5*Math.sin(q*2))**2)
 }
 if(key==='leaf')for(let j=0;j<340;j++){
  const i0=~~(rand()*(n-3300)),l=160+~~(rand()*2850),v=rand()*.13
  let lp=0;for(let i=0;i<l;i++){let z=rand()*2-1;lp+=.48*(z-lp);a[i0+i]+=v*Math.sin(pi*i/l)*(z-lp)}
 }
 if(key==='under')for(let i=0;i<13;i++){let f=340+rand()*680;sweep(rand()*7,.072,f,f*1.67,.065,15,0,.007)}
 // Overlap the tail into the head for seamless playback.
 const k=Math.floor(.21*R)
 for(let i=0;i<k;i++){const phase=i/k*pi*.5;a[i]=a[i]*Math.sin(phase)+a[n-k+i]*Math.cos(phase)}
 return a.slice(0,n-k)
}
const fieldSamples=new Map(),instruments=new Map()
function mono(data){
 const b=ctx.createBuffer(1,data.length,fieldRate);b.getChannelData(0).set(data);return b
}
function fieldBuffer(k,seed=31){
 const tag=k+seed
 if(!fieldSamples.has(tag))fieldSamples.set(tag,mono(naturePCM(k,seed)))
 return fieldSamples.get(tag)
}
function panNode(to,position){
 if(!ctx.createStereoPanner)return to
 const a=ctx.createStereoPanner();a.pan.value=position;a.connect(to);return a
}
function soundNote(inst,hz,duration,t,v,dest){
 const k=inst+hz+'_'+duration.toFixed(2)
 if(!instruments.has(k))instruments.set(k,mono(voiceSamples(inst,hz,duration)))
 const src=ctx.createBufferSource(),g=ctx.createGain()
 g.gain.value=v;src.buffer=instruments.get(k);src.connect(g);g.connect(panNode(dest,voicePan[inst]));src.start(t)
}
let surroundings=null,decoded={},startedLoad=false,lastHorn=-1000,nextHorn=0,nextGull=0,nextBird=0,nextInsect=0
function decodeLocal(){
 if(startedLoad)return
 startedLoad=true
 for(const [k,name] of [['wave','seaside-ambience-loop'],['horn','ferry-horn-short'],['gull','gull-call-a']]){
  const url=DATA.audio[name]
  if(!url)continue
  fetch(url).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(b=>{decoded[k]=b}).catch(()=>{})
 }
}
function startField(k,position=0,loop=false,buf=null,parent=ambBus){
 const src=ctx.createBufferSource(),g=ctx.createGain(),pan=panNode(parent,position)
 src.buffer=buf||fieldBuffer(k);src.loop=loop
 g.gain.value=0;src.connect(g);g.connect(pan)
 src.onended=()=>{src.disconnect();g.disconnect();if(pan!==parent)pan.disconnect()}
 return {src,g,pan}
}
function pointSound(k,v,pan=0,immediate=false){
 if(!prefs.on||!woke||!ctx||!surroundings||document.hidden)return
 const t=ctx.currentTime
 if(k==='horn'){
  if(t-lastHorn<(immediate?1.5:17))return
  lastHorn=t;nextHorn=t+28+Math.random()*19
 }
 if(k==='gull')nextGull=t+10+Math.random()*14
 const buf=decoded[k]||fieldBuffer(k,31+Math.floor(Math.random()*4))
 const handle=startField(k,pan,false,buf,immediate?sfxBus:surroundings[k+'Level']||ambBus)
 handle.g.gain.value=v
 handle.src.playbackRate.value=immediate?1:.933+Math.random()*.115
 handle.src.start(t+.014)
}
function localEffect(name){
 if(!ctx||!woke||!prefs.on)return
 prepareField()
 pointSound(name==='gull-call-a'?'gull':'horn',name==='gull-call-a'?.34:.38,0,true)
}
function prepareField(){
 if(surroundings)return
 decodeLocal()
 surroundings={beds:{},previous:null}
 for(const k of ['horn','gull','trill','bugs']){
  const g=ctx.createGain();g.gain.value=0;g.connect(ambBus);surroundings[k+'Level']=g
 }
 surroundings.chirpLevel=surroundings.trillLevel
}
const levels={wave:.39,surf:.41,leaf:.61,air:.42,stream:.39,under:.63,horn:.36,gull:.196,chirp:.179,trill:.16,bugs:.1}
function followField(s){
 if(!woke||!prefs.on||!ctx||document.hidden||ctx.state==='closed')return
 prepareField()
 const t=ctx.currentTime,o=surroundings
 if(o.previous?.id!==s.id){
  nextBird=Math.max(t+1.25,nextBird>t+4?t+3:nextBird)
  nextInsect=t+.75;nextGull=t+3.5+Math.random()*2
  nextHorn=Math.max(t+5.1,lastHorn+21)
 }
 if(s.horn>.29&&(o.previous?.horn||0)<=.29)nextHorn=Math.max(t+1.35,lastHorn+21)
 o.previous=s
 const volumes={wave:s.sea,surf:s.sea,leaf:s.leaf,air:s.air,stream:s.stream,under:s.under}
 for(const [k,val] of Object.entries(volumes)){
  if(k==='wave'&&!decoded.wave)continue
  let b=o.beds[k]
  if(!b&&val>.0001){
   b=o.beds[k]=startField(k,0,true,decoded[k]);b.src.start(t)
  }
  if(!b)continue
  const side=k==='wave'||k==='surf'?s.seaPan:k==='leaf'?s.treePan:0
  const target=val*levels[k]*(k==='surf'&&!decoded.wave?1.7:1)
  b.g.gain.setTargetAtTime(target,t,.52)
  b.pan.pan?.setTargetAtTime(side*.68,t,.38)
 }
 for(const [k,val]of Object.entries({horn:s.horn,gull:s.sea,trill:s.birds,bugs:s.bugs}))o[k+'Level'].gain.setTargetAtTime(val,t,.32)
 if(s.horn>.12&&t>=nextHorn)pointSound('horn',levels.horn,s.hornPan)
 if(s.sea>.2&&t>=nextGull)pointSound('gull',levels.gull,s.seaPan*.7)
 if(s.birds>.12&&t>=nextBird){
  const k=Math.random()<.5?'chirp':'trill'
  pointSound(k,levels[k],s.birdPan);nextBird=t+3.8+Math.random()*5.8
 }
 if(s.bugs>.1&&t>=nextInsect){pointSound('bugs',levels.bugs,s.bugPan);nextInsect=t+3+Math.random()*3.5}
}

// v3.25 문 여닫는 소리(짧은 딸깍 + 낮은 쿵): 녹음 파일 없이 만든다
function doorSound(open=true){
 if(!ctx||!woke||!prefs.on)return
 const t=ctx.currentTime+.01,out=typeof sfxBus!=='undefined'?sfxBus:ctx.destination
 const n=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.06),ctx.sampleRate),d=n.getChannelData(0)
 for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3)
 const src=ctx.createBufferSource(),bp=ctx.createBiquadFilter(),g=ctx.createGain()
 src.buffer=n;bp.type='bandpass';bp.frequency.value=open?2400:1700;bp.Q.value=3;g.gain.value=.22
 src.connect(bp);bp.connect(g);g.connect(out);src.start(t)
 const o=ctx.createOscillator(),og=ctx.createGain()
 o.type='sine';o.frequency.setValueAtTime(open?140:110,t+.03);o.frequency.exponentialRampToValueAtTime(60,t+.2)
 og.gain.setValueAtTime(.0001,t+.03);og.gain.exponentialRampToValueAtTime(.18,t+.05);og.gain.exponentialRampToValueAtTime(.0001,t+.24)
 o.connect(og);og.connect(out);o.start(t+.03);o.stop(t+.26)
}
