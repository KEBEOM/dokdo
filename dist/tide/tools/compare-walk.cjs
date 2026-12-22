// Run in game/ with node tools/compare-walk.cjs /path/to/1.9.1/game.js
const fs=require('fs'),{createCanvas,GlobalFonts,loadImage}=require('@napi-rs/canvas'),{init,F,images}=require('./maps.cjs')
const {spawn}=require('node:child_process'),{once}=require('node:events'),read=p=>fs.readFileSync(p,'utf8')
function engine(path){
 const src=read('src/monster-dots.js').replace('export ','')+'\n'+read('src/sites.js')+'\n'+read('src/wild.js')+'\n'+read('ui/kit.js')+'\n'+read(path)
 return new Function('document','FIELDS','DATA',src+';return {world,render,wildAt,updateTravel}')({createElement:()=>createCanvas(192,192)},F,{species:require('../data/species.json')})
}
const sides=[engine(process.argv[2]),engine('game.js')]
const w=552,h=496,c=createCanvas(1120,560),g=c.getContext('2d')
const canv=[createCanvas(w,h),createCanvas(w,h)]
GlobalFonts.registerFromPath('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc','KR')
const run=async()=>{
 await init(['home','classroom','dodong','lab'])
 const old={...images}
 for(let i=0;i<2;i++)old['c'+i]=await loadImage(require('node:path').join(require('node:path').dirname(process.argv[2]),'media/actors/'+i+'.webp'))
 const proc=spawn('ffmpeg',['-y','-v','error','-f','rawvideo','-pixel_format','rgba','-video_size','1120x560','-framerate','60','-i','pipe:0','-c:v','libx264','-threads','3','-crf','15','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart','../Dokdo-Step-Compare.mp4'],{stdio:['pipe','ignore','inherit']})
 const end=once(proc,'close')
 for(let [id,hero,left,right,row,fast,speed,title,back]of [
  ['home',0,6,17,7,false,1,'대원의 집   ·   걷기',true],
  ['classroom',1,6,17,12,false,1,'교실   ·   걷기',false],
  ['dodong',0,6,16,7,false,.5,'도동항   ·   걷기  0.5×',true],
  ['lab',1,5,18,8,true,1,'연구소   ·   달리기',false],
  ['home',1,6,17,7,false,.5,'대원의 집   ·   걷기  0.5×',false]]){
  const pair=sides.map(({world})=>{
    let v=world(id,F[id],hero)
    v.noCursor=true;v.showMap=false;v.seen={}
    Object.assign(v.me,{x:(back?right:left)*64+32,y:row*64+32,d:0})
    return v
  })
  const travel=(right-left)*64/(fast?1.65:1)/288
  const ticks=Math.ceil((travel/speed+1.15)*60)
  g.fillStyle='#122439';g.fillRect(0,0,1120,560)
  g.font='bold 19px KR,"Noto Sans CJK KR",sans-serif'
  for(let j=0;j<2;j++){
   let base=j*560
   g.fillStyle=j?'#6de7c4':'#d4e3ed';g.textAlign='left';g.fillText(j?'수정 후   1.9.2':'수정 전   1.9.1',base+17,36)
   g.fillStyle='#fff8e3';g.textAlign='right';g.fillText(title,base+538,36)
  }
  for(let k=0;k<ticks;k++){
   for(let j=0;j<2;j++){
    const v=pair[j],eng=sides[j]
    if(k===30)v.go((back?left:right)*64+32,v.me.y)
    for(let n=0;n<2;n++)v.tick(speed/120,0,0,fast)
    v.animals=eng.wildAt(id,k*speed/60);eng.updateTravel(v,k*speed/60)
    eng.render(canv[j].getContext('2d'),v,j?images:old,id==='dodong'?1.6:1.36,k*speed/60,0,new Set())
    g.drawImage(canv[j],4+560*j,56)
   }
   if(k===50&&id==='home'&&!hero)fs.writeFileSync('../Dokdo-Step-Compare.png',c.toBuffer('image/png'))
   if(!proc.stdin.write(Buffer.from(c.data())))await once(proc.stdin,'drain')
  }
  console.log(id,hero,pair.map(v=>v.me.x))
 }
 proc.stdin.end();if((await end)[0])throw Error('video')
}
run().catch(e=>{console.error(e);process.exit(1)})
