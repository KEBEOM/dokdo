const fs=require('fs'),assert=require('assert'),F=require('../data/fields.json')
const code=names=>names.map(p=>fs.readFileSync(p+'.js','utf8').replace(/^export /gm,'').replace(/^import .+$/gm,'')).join('\n')
const {SITES,wasHere,wildAt,actorHeight,habitat}=Function('FIELDS',code(['src/sites','src/wild','game','src/habitat'])+';return {SITES,wasHere,wildAt,actorHeight,habitat}')(F)
let report={sites:0,points:0,scales:{},samples:0}
const ids=new Set()
for(let [k,entries] of Object.entries(SITES)){
 const f=F[k];report.sites++;report.points+=entries.length
 assert.equal(new Set(entries.map(e=>e[0])).size,entries.length)
 for(let i=0;i<90;i++)for(let p of wildAt(k,i*.43)){
  ids.add(p.n)
  assert(p.x>p.size/2&&p.y>p.size&&p.x<f.worldW-p.size/2&&p.y<=f.worldH,k+'/'+p.n)
  if(f.type!=='dive')assert(p.size<actorHeight(f,p.y)*.65,k+' '+p.n)
  let v=report.scales[f.type]??=[Infinity,0];v[0]=Math.min(v[0],p.size);v[1]=Math.max(v[1],p.size)
  report.samples++
 }
}
assert.equal(ids.size,100)
assert(wasHere(56,'namyang')&&!SITES.namyang.some(v=>v[0]===56))
assert(!SITES.cheonbu.some(v=>v[0]===68))
assert(!SITES.breakwater.some(v=>v[0]===50))
let starts=0,ac
function param(){
 const play=v=>{assert(Number.isFinite(v));p.value=v;return p}
 let p={value:1,cancelScheduledValues(){},setValueAtTime:play,setTargetAtTime:play,linearRampToValueAtTime:play,exponentialRampToValueAtTime:play}
 return p
}
function node(){
 let r={start(t){assert(Number.isFinite(t));starts++},stop(){},connect(d){assert(d);return d},disconnect(){},setPeriodicWave(){}}
 for(let k of 'gain pan playbackRate frequency Q detune attack release threshold knee ratio'.split(' '))r[k]=param()
 return r
}
class AudioContext{
 constructor(){this.sampleRate=44100;this.currentTime=0;this.state='running';this.destination={};ac=this}
 createBuffer(n,len,r){let c=new Float32Array(len);return {length:len,duration:len/r,getChannelData:()=>c}}
}
for(let k of ['createGain','createOscillator','createBiquadFilter','createBufferSource','createStereoPanner','createPeriodicWave','createDynamicsCompressor'])AudioContext.prototype[k]=node
const a=Function('window','document','DATA','setInterval','setTimeout',code(['src/music-data','src/new-music','src/soundscape','src/audio'])+';return {music,currentMusic,pump,unlock,followField,localEffect,footstep,sfx,setOn,TRACKS,level:()=>surroundings} ')({AudioContext},{addEventListener(){}},{audio:{}},()=>1,()=>0)
a.music('sail');a.unlock()
assert.equal(a.currentMusic(),'sail')
function mix(id,x,y){return habitat(id,F[id],{x:x*10.24*F[id].span,y:y*10.24*F[id].span})}
for(const [id,k,x,y,u,v] of [['dodong','sea',75,10,75,66],['dodong','horn',14,55,116,76],['albong','leaf',68,97,70,17],['albong','birds',68,97,88,16],['albong','bugs',75,19,28,85]]){
 let far=mix(id,x,y)[k],near=mix(id,u,v)[k]
 assert(near>far+.35,k)
 report[k]=[far,near].map(v=>+v.toFixed(3))
}
let tunes=new Set()
for(let [k,f] of Object.entries(F)){
 const e=mix(k,75,60)
 assert(a.TRACKS[e.song],k+' '+e.song)
 tunes.add(e.song)
 a.music(e.song);assert.equal(a.currentMusic(),e.song)
 for(let j=0;j<48;j++){ac.currentTime+=.125;a.pump();a.followField(e)}
 a.footstep(e.surface)
}
a.sfx('correct');a.localEffect('gull-call-a');a.setOn(false);assert.equal(a.currentMusic(),null)
report.note='Node simulation, no hardware audio device';report.tunes=[...tunes];report.scheduled=starts
fs.writeFileSync('checks/field.json',JSON.stringify(report,null,2))
console.log(report)
