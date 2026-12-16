// Stereo listening examples. Same instrument samples, distance function and clips as the game.
// Fixed event times in the preview make A/B listening and regression checks repeatable.
const fs=require('fs'),{execFileSync}=require('child_process'),assert=require('assert')
const D=require('../data/fields.json')
const read=p=>fs.readFileSync('src/'+p+'.js','utf8').replace(/^export /gm,'')
const {voiceSamples,voicePan,fieldRate:R,levels,naturePCM,TRACKS,compileTrack,freq,habitat,parseNotes}=new Function(['music-data','new-music','soundscape','habitat'].map(read).join('\n')+';return {voiceSamples,voicePan,fieldRate,levels,naturePCM,TRACKS,compileTrack,freq,habitat,parseNotes}')()
const dest='soundtrack'
fs.mkdirSync(dest,{recursive:true})
const samples={}
for(let [tag,name]of Object.entries({horn:'ferry-horn-short',wave:'seaside-ambience-loop',gull:'gull-call-a'})){
 let b=execFileSync('ffmpeg',['-v','error','-i','audio/'+name+'.ogg','-ac','1','-ar',''+R,'-f','f32le','-'],{maxBuffer:8e6})
 samples[tag]=new Float32Array(b.buffer,b.byteOffset,b.byteLength/4)
}
const at=(id,[x,y])=>habitat(id,D[id]||{type:'cover'},{x:x*(D[id]?.span||1),y:y*(D[id]?.span||1)})
const report={}
function out(file,B,title){
 const N=B.length/2
 let peak=0,sum=0
 for(let i=0;i<B.length;i++){B[i]*=Math.min(1,i/(R*.4),(2*N-i)/(R*1.5));sum+=B[i]**2;peak=Math.max(peak,Math.abs(B[i]))}
 const rms=Math.sqrt(sum/B.length)
 assert(Number.isFinite(rms)&&rms>.001)
 const gain=Math.min(.89/peak,.107/rms)
 for(let i=0;i<B.length;i++)B[i]*=gain
 report[file]={seconds:N/R,peak:+(peak*gain).toFixed(3),rms:+(rms*gain).toFixed(3)}
 execFileSync('ffmpeg',['-v','error','-y','-ar',''+R,'-ac','2','-f','f32le','-i','-','-ar','44100','-metadata','title='+title,'-metadata','album=독도 탐험대 · 바람을 따라','-b:a','160k',file],{input:Buffer.from(B.buffer)})
}
const bank={}
function music(id,B,offset=0,seconds=999){
 const t=compileTrack(TRACKS[id]),bars=parseNotes(TRACKS[id].lead.notes).bars
 assert(bars.every(n=>n===TRACKS[id].bar)&&bars.length===TRACKS[id].chords.length)
 const duration=t.length/t.speed
 const N=B.length/2;for(let part of t.parts)for(let e of part.events){
  let k=part.inst+'_'+e.note+'_'+(e.len/t.speed)
  const buf=bank[k]??=voiceSamples(part.inst,freq(e.note),e.len/t.speed)
  let l=.46*.4*part.gain*t.vol,pan=voicePan[part.inst],g=l*Math.sqrt((1-pan)/2),h=l*Math.sqrt((1+pan)/2)
  let j=Math.round(R*(offset+e.at/t.speed))
  for(let i=0;i<buf.length&&j+i<N&&j+i<(offset+seconds)*R;i++){
   const f=buf[i]*Math.min(1,((j+i)/R-offset)*2.5,(seconds+offset-(j+i)/R)*1.5)
   B[2*(j+i)]+=g*f;B[2*(j+i)+1]+=h*f
  }
 }
 return duration
}
function bed(B,duration,route,events){
 const beds={wave:['sea','seaPan'],surf:['sea','seaPan'],air:['air'],leaf:['leaf','treePan'],stream:['stream'],under:['under']}
 const memory={}
 for(const tag in beds)samples[tag]??=naturePCM(tag)
 const moving=events.map(([tag,t,bus,side],j)=>[tag,Math.floor(t*R),bus,side,samples[tag]||naturePCM(tag,31+j%4)])
 for(let i=0;i<duration*R;i+=128){
  const a=route(i/R)
  function mix(b,v,pan,j=0,cycle=false){
   const l=v*.74*Math.sqrt((1-pan)/2),r=v*.74*Math.sqrt((1+pan)/2)
   for(let z=0;z<128&&i+z<B.length/2;z++){
    const k=j+z;if(k<0||(!cycle&&k>=b.length))continue
    const q=b[k%b.length];B[2*(i+z)]+=q*l;B[2*(i+z)+1]+=q*r
   }
  }
  for(const [tag,[bus,side]]of Object.entries(beds)){
   let v=memory[tag]??a[bus];v+=(a[bus]-v)*.0111;memory[tag]=v
   if(v>.0001)mix(samples[tag],v*levels[tag],(a[side]||0)*.68,i,true)
  }
  for(const [tag,start,bus,side,b]of moving)if(i>start-128&&i<start+b.length)mix(b,a[bus]*levels[tag],a[side]||0,i-start)
 }
}
const B=n=>new Float32Array(Math.ceil(n*R)*2)
for(const [i,k]of ['sail','quay','fern'].entries()){
 const spec=TRACKS[k],A=B(spec.bar*spec.chords.length/spec.speed+1)
 music(k,A)
 out(dest+'/0'+(i+1)+'-'+k+'.mp3',A,spec.name)
}
let A=B(12);music('sail',A,0,12)
bed(A,12,()=>at('cover',[0,0]),[['gull',3.4,'sea','seaPan'],['horn',6.5,'horn','hornPan']])
out(dest+'/title.mp3',A,'타이틀 · 바람이 부르는 섬')
const coastEvents=[['gull',4,'sea','seaPan'],['horn',9,'horn','hornPan'],['gull',12,'sea','seaPan']]
const forestEvents=[['chirp',.4,'birds','birdPan'],['bugs',3.2,'bugs','bugPan'],['trill',5.2,'birds','birdPan'],['bugs',7.2,'bugs','bugPan'],['chirp',9.8,'birds','birdPan'],['bugs',11.2,'bugs','bugPan'],['trill',14,'birds','birdPan']]
const smooth=x=>x<0?0:x>1?1:x*x*(3-2*x)
function travel(id,from,to,u){return at(id,from.map((a,i)=>a+(to[i]-a)*u))}
function route(t){
 if(t<7)return travel('dodong',[770,112],[770,522],smooth(t/7))
 if(t<16)return travel('dodong',[770,522],[1145,591],smooth((t-7)/3)-smooth((t-12)/4))
 if(t<23)return travel('albong',[763,973],[568,620],smooth((t-16)/7))
 return travel('albong',[568,620],[1147,553],smooth((t-23)/6))
}
const events=coastEvents.concat(forestEvents.map(([k,t,b,s])=>[k,t+16,b,s]))
A=B(32);bed(A,32,route,events)
out(dest+'/04-walk.mp3',A.slice(),'항구에서 숲까지 · 환경음')
music('quay',A,0,16);music('fern',A,16,16)
out('soundtrack/example.mp3',A,'도동항에서 알봉까지 · 음악과 환경음')
console.log(report)
fs.writeFileSync('checks/soundwalk.json',JSON.stringify(report,null,2))
