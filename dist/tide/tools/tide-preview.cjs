const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas'),{init,images,field,F}=require('./maps.cjs')
const fs=require('fs'),{spawn}=require('node:child_process'),{once}=require('node:events')
const read=s=>fs.readFileSync(s,'utf8')
const {render,drawCover,drawCard,updateTravel,wildAt,threshold}=new Function('document','FIELDS','DATA',read('src/monster-dots.js').replace('export ','')+'\n'+read('src/sites.js')+'\n'+read('src/wild.js')+'\n'+read('ui/kit.js')+'\n'+read('game.js')+';return {render,drawCover,drawCard,updateTravel,wildAt,threshold}')({createElement:()=>createCanvas(1,1)},F,{species:require('../data/species.json')})
GlobalFonts.registerFromPath('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc','Galmuri')
const frame=createCanvas(1152,648),g=frame.getContext('2d'),panel=createCanvas(1,1),cover=createCanvas(1,1)
const prev=createCanvas(1736,980),a=prev.getContext('2d')
a.fillStyle='#212840';a.fillRect(0,0,1736,980)
const lines=require('../ui/lines.json')
async function run(){
 let args=['-y','-v','error','-f','rawvideo','-pixel_format','rgba','-video_size','1152x648','-framerate','30','-i','pipe:0','-c:v','libx264','-threads','3','-crf','15','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart','../Dokdo-Tide-Preview.mp4']
 const p=spawn('ffmpeg',args,{stdio:['pipe','ignore','inherit']}),done=once(p,'close')
 async function emit(){if(!p.stdin.write(Buffer.from(frame.data())))await once(p.stdin,'drain')}
 const art=await Promise.all(['camera','voyage','title-logo'].map(x=>loadImage('ui/'+x+'.webp')))
 const snap=n=>a.drawImage(frame,n%2*872,Math.floor(n/2)*494,864,486)
 await init(['dodong','lab','home','dokdo','nari','dsea','market'])
 async function title(alt){
  for(let k=0;k<58;k++){
   drawCover(cover.getContext('2d'),art[alt],art[2],{alt,time:k/30,aspect:9/16})
   g.drawImage(cover,0,0,1152,648);if(!alt&&k===22)snap(0)
   await emit()
  }
 }
 await title(0)
 for(let [id,h,x,y,u,v,kmax,zoom,dark]of [
  ['dodong',0,800,480,1248,480,81,1.08],
  ['dodong',1,800,480,544,352,72,1.38],
  ['home',1,736,800,736,544,59,1.1],
  ['lab',0,864,544,608,544,119,1.3],
  ['nari',1,736,672,480,672,62,1.23],
  ['market',0,736,672,1184,608,75,1.03,true],
  ['dokdo',1,752,656,1072,656,68,1.1],
  ['dsea',0,768,512,768,512,50,1.0]
 ]){
   let w=field(id,!!dark,h);w.noCursor=false;w.showMap=true;w.entry=0;Object.assign(w.me,{x,y})
   for(let k=0;k<kmax;k++){
    const t=k/30
    if(k===10&&w.f.walk)w.go(u,v)
    for(let a=0;a<3;a++)w.tick(1/90)
    w.animals=wildAt(id,t);updateTravel(w,t)
    render(g,w,images,zoom,t,1,new Set())
    if(id==='lab'&&k>=43){
     drawCard(panel.getContext('2d'),{name:'김 박사',portrait:images.c2,meta:'연구소   ·   1 / 2',action:'다음',text:lines['2'][0],shown:Math.floor((k-42)*1.5),bob:Math.floor(k/8)%2*4})
     g.drawImage(panel,70,648-18-panel.height*1012/panel.width,1012,panel.height*1012/panel.width)
    }
    if(id==='dodong'&&h===0&&k===30)snap(1)
    if(id==='lab'&&k===108)snap(2)
    if(id==='market'&&k===38)snap(3)
    await emit()
   }
 }
 await title(1)
 fs.writeFileSync('../Dokdo-Tide-Preview.png',prev.toBuffer('image/png'));p.stdin.end();if((await done)[0])throw Error('ffmpeg')
}
run()
