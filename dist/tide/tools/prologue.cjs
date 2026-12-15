// Capture the illustrated introduction in the actual game's renderer.
const fs=require('fs'),{createCanvas,loadImage}=require('@napi-rs/canvas'),{once}=require('events'),{spawn}=require('child_process')
const F=require('../data/fields.json'),D={species:require('../data/species.json')}
const read=f=>fs.readFileSync(f,'utf8')
const script=read('src/monster-dots.js').replace('export ','')+'\n'+read('src/sites.js')+'\n'+read('src/wild.js')+'\n'+read('ui/kit.js')+'\n'+read('src/story.js')
const {storyLines,renderTale}=new Function('FIELDS','DATA','record',script+';return {storyLines,renderTale}')(F,D,{album:{}})
async function run(){
 const art={dodong:await loadImage('media/map/dodong.webp'),wild:await loadImage('media/monsters/dots.png')}
 for(let i=0;i<3;i++)art['c'+i]=await loadImage('media/actors/'+i+'.webp')
 for(let [k,s]of Object.entries({skySchool:'classroom',skyLetter:'letter',uiMain:'camera',uiAlt:'voyage'}))art[k]=await loadImage('ui/'+s+'.webp')
 const c=createCanvas(1280,780),g=c.getContext('2d')
 const ep={ch:0,n:67,id:'dokdo',lines:storyLines(0)}
 const times=[3.5,4.5,4,3.5,3.5,4.5,4],fps=20
 const ff=spawn('ffmpeg',['-y','-v','error','-f','rawvideo','-pix_fmt','rgba','-s','1280x780','-r','20','-i','pipe:0','-stream_loop','-1','-i','audio/seaside-ambience-loop.ogg','-i','audio/gull-call-a.ogg','-i','audio/ferry-horn-short.ogg','-filter_complex','[1:a]volume=0.5,atrim=0:27.5[w];[2:a]adelay=800:all=1,volume=0.32[g];[3:a]adelay=23600:all=1,volume=0.36[h];[w][g][h]amix=inputs=3:duration=first:normalize=0,afade=t=out:st=26:d=1.5[a]','-map','0:v','-map','[a]','-c:v','libx264','-threads','3','-preset','veryfast','-crf','15','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart','../dokdo-departure.mp4'],{stdio:['pipe','ignore','inherit']})
 const end=once(ff,'close')
 for(let i=0;i<times.length;i++)for(let j=0;j<times[i]*fps;j++){
  renderTale(g,art,ep,i,j/fps,false)
  if(!i&&j===20)fs.writeFileSync('../dokdo-departure.jpg',c.toBuffer('image/jpeg',95))
  if(!ff.stdin.write(Buffer.from(c.data())))await once(ff.stdin,'drain')
 }
 ff.stdin.end();if((await end)[0])throw Error('encoding')
}
run().catch(e=>{console.error(e);process.exit(1)})
