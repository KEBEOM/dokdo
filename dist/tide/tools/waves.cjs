const fs=require('fs'),{createCanvas,loadImage}=require('@napi-rs/canvas'),{once}=require('events'),{spawn}=require('child_process')
const {drawCover,titleTide}=new Function(fs.readFileSync('ui/sea.js')+'\n'+fs.readFileSync('ui/kit.js')+';return {drawCover,titleTide}')()
async function run(){
 const mode=process.argv[2],video=mode==='movie',altVideo=process.argv[3]==='alt'
 const imgs=await Promise.all(['camera','voyage','title-logo'].map(s=>loadImage('ui/'+s+'.webp')))
 const cv=createCanvas(1600,900),g=cv.getContext('2d')
 if(!video){
  for(const alt of [false,true])for(const t of [.83,3.07,8.9]){
   let art=imgs[+alt];cv.width=960;cv.height=540;titleTide(g,art,0,0,960,540,alt,t)
   fs.writeFileSync('/tmp/'+(alt?'alt':'cam')+t+'.png',cv.toBuffer('image/png'))
  }
  for(const alt of [false,true])for(const tall of [false,true]){
   for(let t of [0,2,12]){
    drawCover(g,imgs[+alt],imgs[2],{alt,tall,time:t})
    if(t===0)var start=Buffer.from(cv.data())
    if(t===2){if(start.equals(cv.data()))throw Error('still');fs.writeFileSync('checks/tide-'+(+alt)+'-'+(+tall)+'.jpg',cv.toBuffer('image/jpeg',93))}
    if(t===12&&!start.equals(cv.data()))throw Error('loop')
   }
  }
  console.log('2 covers × 2 layouts, loop and movement OK');return
 }
 const fps=24
 const ff=spawn('ffmpeg',['-y','-v','error','-f','rawvideo','-pix_fmt','rgba','-s','1600x900','-r',String(fps),'-i','pipe:0','-stream_loop','-1','-i','audio/seaside-ambience-loop.ogg','-i','audio/gull-call-a.ogg','-i','audio/ferry-horn-short.ogg','-filter_complex','[1:a]volume=0.52,atrim=0:12[w];[2:a]adelay=1050:all=1,volume=0.33[g];[3:a]adelay=8080:all=1,volume=0.25[h];[w][g][h]amix=inputs=3:duration=first:normalize=0,afade=t=out:st=11:d=1[a]','-map','0:v','-map','[a]','-c:v','libx264','-threads','3','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart','../dokdo-tide'+(altVideo?'-alt':'')+'.mp4'],{stdio:['pipe','ignore','inherit']})
 const done=once(ff,'close')
 for(let i=0;i<fps*12;i++){
  drawCover(g,imgs[+altVideo],imgs[2],{alt:altVideo,tall:false,time:i/fps})
  if(!ff.stdin.write(Buffer.from(cv.data())))await once(ff.stdin,'drain')
  if(i%12===0)global.gc?.()
 }
 ff.stdin.end();if((await done)[0])throw Error('encode')
}
run().catch(e=>{console.error(e);process.exit(1)})
