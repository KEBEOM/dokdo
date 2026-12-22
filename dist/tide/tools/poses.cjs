const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs')
const frame=new Function('document',fs.readFileSync('game.js','utf8')+';return sideFrame')({createElement:()=>createCanvas(192,192)})
;(async()=>{
 let c=createCanvas(1280,600),g=c.getContext('2d')
 g.fillStyle='#e3e6cf';g.fillRect(0,0,c.width,c.height);g.imageSmoothingEnabled=false
 let count=0
 for(let i=0;i<32;i++){
 const p=await loadImage('media/actors/'+i+'.webp')
 for(let d of [1,2])for(let k=0;k<8;k++){
 let s
 if(i<2){
  s=createCanvas(192,192)
  const col=[0,1,0,2][k%4]
  s.getContext('2d').drawImage(p,col*192,d*192,192,192,0,0,192,192)
 }else s=frame(p,i,d,k)
 let row=[1,0,25,3].indexOf(i)
 if(row>=0&&d===(row%2?2:1))g.drawImage(s,160*k,150*row,150,150)
 if(!s.getContext('2d').getImageData(0,183,192,1).data.some(x=>x))throw Error('foot anchor')
 count++
 }}
 fs.writeFileSync('checks/poses.png',c.toBuffer('image/png'));console.log(count)
})()
