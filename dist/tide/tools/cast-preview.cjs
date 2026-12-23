const {createCanvas,GlobalFonts}=require('@napi-rs/canvas'),{init,paint,field,F,images}=require('./maps.cjs'),fs=require('node:fs'),{spawn}=require('node:child_process'),{once}=require('node:events')
const {world,studentFrame}=new Function(fs.readFileSync('game.js','utf8')+';return {world,studentFrame}')()
const A=require('../data/actors.json').actors
GlobalFonts.registerFromPath('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc','KR')
const ink='#18304a',mint='#99efcf',sand='#fff3d8'
function text(g,t,x,y,size,color=ink,align='left'){
 g.fillStyle=color;g.textAlign=align;g.font='bold '+size+'px KR,"Noto Sans CJK KR",sans-serif';g.fillText(t,x,y)
}
function box(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
function sprite(g,i,x,y,size,d=0,k=0){
 g.fillStyle='#3a313433';g.beginPath();g.ellipse(x+1,y-1,size*.226,size*.045,0,0,7);g.fill()
 g.imageSmoothingEnabled=false
 g.drawImage(images['c'+i],k*192,d*192,192,192,Math.round(x-size/2),Math.round(y-size*184/192),size,size)
}
function chart(){
 let c=createCanvas(1440,1272),g=c.getContext('2d')
 box(g,0,0,c.width,c.height,ink)
 text(g,'독도 탐험대',44,72,42,sand)
 text(g,'섬에서 만나는 사람들',303,72,27,mint)
 text(g,'NPC  30   /   1.9.3',1395,68,22,sand,'right')
 for(let i=0;i<30;i++){
  const x=i%6*240,y=112+Math.floor(i/6)*232,n=i+2
  box(g,x,y,240,232,i>=24?'#eee8ed':'#fff5df')
  box(g,x,y,240,2,i>=24?'#d7c9d5':'#e2d5bb')
  text(g,String(i+1).padStart(2,'0'),x+17,y+31,15,i>=24?'#896283':'#4b897e')
  sprite(g,n,x+120,y+171,n===3?144:n>=17&&n<=19?162:174)
  text(g,A[n].label,x+120,y+211,22,ink,'center')
 }
 fs.writeFileSync('../Dokdo-Cast-Preview.png',c.toBuffer('image/png'))
}
async function run(){
 const scenes=[['dodong','도동항',0,800,480,416,480,1.35],['library','도서관',1,544,608,928,608,1.22],['lab','연구소',0,480,544,864,544,1.22]]
 await init(scenes.map(s=>s[0]));chart()
 const c=createCanvas(1280,720),g=c.getContext('2d'),proc=spawn('ffmpeg',['-y','-v','error','-f','rawvideo','-pixel_format','rgba','-video_size','1280x720','-framerate','30','-i','pipe:0','-c:v','libx264','-threads','3','-crf','15','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart','../Dokdo-Cast-Walk.mp4'],{stdio:['pipe','ignore','inherit']})
 const end=once(proc,'close')
 async function emit(){if(!proc.stdin.write(Buffer.from(c.data())))await once(proc.stdin,'drain')}
 for(let page=0;page<3;page++){
  const actors=Array.from({length:10},(_,j)=>{
   let n=2+page*10+j
   let w=world('dodong',{...F.dodong,npcs:[[n,928,480,672,480]]},0)
   w.me.x=224;w.people[0].wait=.46
   return w
  })
  for(let k=0;k<180;k++){
   box(g,0,0,1280,720,ink)
   text(g,'독도 탐험대',32,47,27,sand)
   text(g,'옆걸음 미리보기',215,46,21,mint)
   text(g,'0'+(page+1)+'   /   03',1244,46,20,sand,'right')
   for(let j=0;j<10;j++){
    const x=j%2*640,y=70+Math.floor(j/2)*130,w=actors[j],p=w.people[0],n=p.actor
    if(p.target===1&&p.wait>.35)p.wait=.35
    for(let a=0;a<3;a++)w.tick(1/90)
    const bg=(Math.floor(j/2)+j)%2?'#e2f5ed':sand
    box(g,x,y,640,130,bg);box(g,x+638,y,2,130,'#c8d6c7')
    text(g,A[n].label,x+26,y+73,21)
    sprite(g,n,x+240+Math.round((p.x-672)*1.21),y+116,n===3?98:112,p.d,studentFrame(p))
   }
   await emit()
  }
 }
 for(const [id,label,actor,x,y,X,Y,z]of scenes){
  let w=field(id,false,actor)
  Object.assign(w.me,{x,y});w.people.forEach(p=>{if(p.ends)p.wait=.38})
  for(let k=0;k<103;k++){
   if(k===17)w.go(X,Y)
   if(k===70)w.go(x,y)
   for(let j=0;j<3;j++)w.tick(1/90)
   paint(c,w,k/30,z)
   box(g,22,20,156,48,ink);text(g,label,100,53,22,sand,'center')
   if(k===38)fs.writeFileSync('/tmp/visit-'+id+'.png',c.toBuffer('image/png'))
   await emit()
  }
 }
 proc.stdin.end();if((await end)[0])throw Error('encoding')
}
run()
