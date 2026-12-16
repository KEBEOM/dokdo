// Run in project folder. Requires @napi-rs/canvas and ffmpeg.
const {createCanvas,loadImage}=require('@napi-rs/canvas'),F=require('../data/fields.json'),fs=require('fs')
const {once}=require('events'),{spawn}=require('child_process')
const read=p=>fs.readFileSync(p,'utf8')
const {world,render,updateTravel,wildAt}=new Function('document','FIELDS','DATA',read('src/monster-dots.js').replace('export ','')+'\n'+read('src/sites.js')+'\n'+read('src/wild.js')+'\n'+read('ui/kit.js')+'\n'+read('game.js')+';return {world,render,wildAt,updateTravel}')({createElement:()=>createCanvas(192,192)},F,{species:require('../data/species.json')})
const W=1280,H=720,rate=30,c=createCanvas(W,H),ctx=c.getContext('2d')
async function run(){
 const images={wild:await loadImage('media/monsters/dots.png')}
 const shots=[
 ['dodong',1,764,512,0,[[1.7,0,0],[2.15,1,0],[.38,0,1],[.85,0,0]]],
 ['market',1,488,516,2,[[.6,0,0],[3.81,1,0],[.58,0,1],[.65,0,0]]],
 ['stalls',0,764,832,3,[[.25,0,0],[1.97,0,-1],[1.92,1,0],[.5,0,0]]]
 ]
 const out=spawn('ffmpeg',['-y','-v','error','-f','rawvideo','-pixel_format','rgba','-video_size',W+'x'+H,'-framerate',''+rate,'-i','pipe:0','-stream_loop','-1','-i','audio/seaside-ambience-loop.ogg','-shortest','-af','volume=0.4','-c:a','aac','-b:a','128k','-c:v','libx264','-threads','3','-crf','17','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart','../dokdo-explore.mp4'],{stdio:['pipe','ignore','inherit']})
 const end=once(out,'close')
 for(const [id,actor,x,y,d,segments] of shots){
  let w=world(id,F[id],actor),j=0
  Object.assign(w.me,{x,y,d})
  if(!w.grid.ok(x,y))throw Error('start '+id)
  images[id]=await loadImage('media/map/'+id+'.webp')
  for(let p of [w.me,...w.people])images['c'+p.actor]??=await loadImage('media/actors/'+p.actor+'.webp')
  for(let [dur,dx,dy]of segments)for(let k=0;k<Math.round(dur*rate);k++,j++){
   let t=j/rate
   for(let sub=0;sub<3;sub++)w.tick(1/(3*rate),dx,dy)
   w.animals=wildAt(id,t);w.seen={};w.showMap=true
   if(id==='dodong'&&j===21){w.buddy=67;w.follow={...w.animals.find(p=>p.n===67)};w.lastFollow=t}
   if(id==='market')w.buddy=67
   updateTravel(w,t)
   const zoom=id==='market'?1-Math.min(1,Math.max(0,(t-1)*.75))*.42:1
   render(ctx,w,images,zoom,t,1,new Set())
   if(j%30===12)fs.writeFileSync('checks/tour-'+id+'-'+(j/30|0)+'.jpg',c.toBuffer('image/jpeg',95))
   if(id==='market'&&j===71)fs.writeFileSync('../dokdo-explore.jpg',c.toBuffer('image/jpeg',96))
   if(!out.stdin.write(Buffer.from(c.data())))await once(out.stdin,'drain')
  }
  console.log(id,Math.round(w.me.x),Math.round(w.me.y),j)
 }
 out.stdin.end()
 if((await end)[0]!==0)throw Error('ffmpeg')
}
run().catch(e=>{console.error(e);process.exit(1)})
