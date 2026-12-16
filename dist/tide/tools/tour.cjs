// Run in project folder. Requires @napi-rs/canvas and ffmpeg.
const {createCanvas,loadImage}=require('@napi-rs/canvas'),F=require('../data/fields.json'),fs=require('fs')
const {once}=require('events'),{spawn}=require('child_process')
const read=p=>fs.readFileSync(p,'utf8')
const {world,render,updateTravel,wildAt}=new Function('document','FIELDS','DATA',read('src/monster-dots.js').replace('export ','')+'\n'+read('src/sites.js')+'\n'+read('src/wild.js')+'\n'+read('ui/kit.js')+'\n'+read('game.js')+';return {world,render,wildAt,updateTravel}')({createElement:()=>createCanvas(192,192)},F,{species:require('../data/species.json')})
// node tools/listen.cjs && node --expose-gc tools/tour.cjs
const W=1280,H=720,rate=24,c=createCanvas(W,H),ctx=c.getContext('2d')
async function run(){
 const images={wild:await loadImage('media/monsters/dots.png')}
 const shots=[['dodong',2,0,1],['market',2,5,0],['haengnam',0,3,1],['nari',1,6,0]]
 const out=spawn('ffmpeg',['-y','-v','error','-f','rawvideo','-pixel_format','rgba','-video_size',W+'x'+H,'-framerate',''+rate,'-i','pipe:0','-stream_loop','-1','-i','soundtrack/example.mp3','-shortest','-af','volume=0.65','-c:a','aac','-b:a','128k','-c:v','libx264','-threads','3','-crf','17','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart','../dokdo-wide.mp4'],{stdio:['pipe','ignore','inherit']})
 const end=once(out,'close')
 for(const [id,start,finish,actor] of shots){
  const w=world(id,F[id],actor),g=w.gates.visible.find(p=>p.i===start),q=w.gates.visible.find(p=>p.i===finish)
  Object.assign(w.me,{x:g.x,y:g.y})
  images[id]=await loadImage('media/map/'+id+'.webp')
  for(let p of [w.me,...w.people])images['c'+p.actor]??=await loadImage('media/actors/'+p.actor+'.webp')
  let rest=0,j=0
  for(;j<rate*14&&rest<15;j++){
   const t=j/rate
   if(j===10&&!w.go(q.x,q.y))throw Error(id)
   for(let sub=0;sub<4;sub++)w.tick(1/(rate*4))
   if(j>10&&!w.target())rest++
   w.animals=wildAt(id,t);w.seen={};w.showMap=true
   updateTravel(w,t)
   render(ctx,w,images,1,t,1,new Set())
   if(!out.stdin.write(Buffer.from(c.data())))await once(out.stdin,'drain')
   if(j%24===0)global.gc?.()
  }
  console.log(id,j,rest)
 }
 out.stdin.end()
 if((await end)[0]!==0)throw Error('ffmpeg')
}
run().catch(e=>{console.error(e);process.exit(1)})
