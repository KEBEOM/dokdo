const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('node:fs')
const side=new Function('document',fs.readFileSync('game.js','utf8')+';return sideFrame')({createElement:()=>createCanvas(192,192)})
;(async()=>{
 const folder='art/side-motion'
 fs.mkdirSync(folder,{recursive:true})
 for(let i=0;i<2;i++){
  const sheet=await loadImage('media/actors/'+i+'.webp')
  for(let fast of [false,true]){
   const c=createCanvas(192*8,192*6),g=c.getContext('2d')
   for(let d of [1,2])for(let n=0;n<24;n++)g.drawImage(side(sheet,i,d,n/3,fast),192*(n%8),192*((d-1)*3+Math.floor(n/8)))
   fs.writeFileSync(folder+'/'+(i?'boy':'girl')+(fast?'-run':'-walk')+'.png',c.toBuffer('image/png'))
  }
 }
 fs.writeFileSync(folder+'/layout.json',JSON.stringify({frame:[192,192],pivot:[96,184],columns:8,rows:6,framesPerCycle:24,order:'row-major',firstFrame:{left:0,right:24},source:'game.js studentWalk',composite:{girlCut:103,boyCut:111,widthFactor:1.045,headFactor:.515,lowerFactor:.32}},null,2))
})()
