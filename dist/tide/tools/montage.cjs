// Capture the optional memories in the actual game's renderer.
const fs=require('fs'),{createCanvas,loadImage}=require('@napi-rs/canvas'),{once}=require('events'),{spawn}=require('child_process')
const F=require('../data/fields.json'),D={species:require('../data/species.json')}
const read=f=>fs.readFileSync(f,'utf8')
const script=read('src/monster-dots.js').replace('export ','')+'\n'+read('src/sites.js')+'\n'+read('src/wild.js')+'\n'+read('ui/kit.js')+'\n'+read('src/story.js')+'\n'+read('src/moments.js')
const {sideScript,renderTale}=new Function('FIELDS','DATA','record',script+';return {sideScript,renderTale}')(F,D,{album:{}})
async function run(){
 const art={}
 for(const file of fs.readdirSync('ui/cuts'))art['cs_'+file.split('.')[0]]=await loadImage('ui/cuts/'+file)
 for(const [k,file] of Object.entries({c0:'actors/0.webp',c1:'actors/1.webp',wild:'monsters/dots.png',dodong:'map/dodong.webp',dokdo:'map/dokdo.webp'}))art[k]=await loadImage('media/'+file)
 const c=createCanvas(1280,780),g=c.getContext('2d')
 const mem={n:67,id:'dodong',ul:'dodong',dk:'dokdo',sent:false,actor:1}
 const clips=[['shutter',0,2.6],['shutter',1,2],['shutter',2,4],['friend',0,3.1],['friend',1,3.6],['spray',0,2.8],['depth',0,3.1],['echo',0,3.3],['rise',0,3]]
 const times=clips.map(x=>x[2]),fps=20
 const ff=spawn('ffmpeg',['-y','-v','error','-f','rawvideo','-pix_fmt','rgba','-s','1280x780','-r','20','-i','pipe:0','-stream_loop','-1','-i','audio/seaside-ambience-loop.ogg','-i','audio/gull-call-a.ogg','-i','audio/ferry-horn-short.ogg','-filter_complex','[1:a]volume=0.5,atrim=0:27.5[w];[2:a]adelay=800:all=1,volume=0.32[g];[3:a]adelay=11600:all=1,volume=0.36[h];[w][g][h]amix=inputs=3:duration=first:normalize=0,afade=t=out:st=26:d=1.5[a]','-map','0:v','-map','[a]','-c:v','libx264','-threads','3','-preset','veryfast','-crf','15','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart','../dokdo-moments.mp4'],{stdio:['pipe','ignore','inherit']})
 const end=once(ff,'close')
 for(let i=0;i<times.length;i++)for(let j=0;j<times[i]*fps;j++){
  const [key,line]=clips[i],ep={ch:3,mem,key,i:line,lines:sideScript(key,mem)}
  renderTale(g,art,ep,line,j/fps,false)
  if(j>times[i]*fps-5){g.fillStyle='rgba(3,27,45,'+(.14*(5+j-times[i]*fps))+')';g.fillRect(0,0,1280,780)}
  if(i===5&&j===20)fs.writeFileSync('../dokdo-moments.jpg',c.toBuffer('image/jpeg',95))
  if(!ff.stdin.write(Buffer.from(c.data())))await once(ff.stdin,'drain')
 }
 ff.stdin.end();if((await end)[0])throw Error('encoding')
}
run().catch(e=>{console.error(e);process.exit(1)})
