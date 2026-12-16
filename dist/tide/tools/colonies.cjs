const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs'),F=require('../data/fields.json')
const code=['src/sites.js','src/wild.js','game.js','src/monster-dots.js'].map(p=>fs.readFileSync(p,'utf8').replace(/^export /gm,'')).join('\n')
const {SITES,wildAt,dot}=new Function('FIELDS',code+';return {SITES,wildAt,dot}')(F)
;(async()=>{
const icons=await loadImage('media/monsters/dots.png')
for(let ground of [0,1]){
 let ids=Object.keys(SITES).filter(k=>['land','pier','room'].includes(F[k].type)==ground)
 const c=createCanvas(5*288,Math.ceil(ids.length/5)*208),g=c.getContext('2d')
 for(let [j,id] of ids.entries()){
  const f=F[id],x=j%5*288,y=Math.floor(j/5)*208+16
  g.save();g.translate(x,y);g.fillStyle='#082740';g.fillRect(0,-16,288,16)
  g.drawImage(await loadImage('media/map/'+id+'.webp'),0,0,288,192)
  g.font='bold 14px sans-serif';g.fillStyle='#fff';g.fillText(id,4,-3)
  if(process.argv[2]==='clean'){
   g.strokeStyle='#ffffff55';g.lineWidth=.7
   for(let i=0;i<288;i+=48){g.beginPath();g.moveTo(i,0);g.lineTo(i,192);g.stroke()}
   for(let i=0;i<192;i+=48){g.beginPath();g.moveTo(0,i);g.lineTo(288,i);g.stroke()}
  }else for(const p of wildAt(id,1)){
   const u=p.x*3/16/f.span,v=p.y*3/16/f.span,s=p.size*3/16/f.span
   dot(g,icons,p.n,u,v,s,p.flip)
   g.font='bold 12px sans-serif';g.fillStyle='#05243c';g.fillRect(u-8,v+1,18,14);g.fillStyle='#ffe490';g.fillText(''+p.n,u-7,v+13)
  }
  g.restore()
 }
 fs.writeFileSync('/tmp/site'+ground+'.jpg',c.toBuffer('image/jpeg',89));console.log(ids.length)
}
})()
