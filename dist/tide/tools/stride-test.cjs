// v3.21 1.9.1 옆걸음 시험(우리 판): 대원 시트만 불러 쓴다
const fs=require('fs'),assert=require('node:assert/strict'),{createCanvas,loadImage}=require('@napi-rs/canvas'),F=require('../data/fields.json')
const images={}
async function init(){for(const i of [0,1])images['c'+i]=await loadImage('media/actors/'+i+'.webp')}
const {world,sideFrame,actorHeight,figureScale}=new Function('document',fs.readFileSync('game.js','utf8')+';return {world,sideFrame,actorHeight,figureScale}')({createElement:()=>createCanvas(192,192)})
const report={rooms:0,sidePoses:0,routes:0,standing:[],mirrors:0}
function height(n,s){
 const c=createCanvas(256,256),g=c.getContext('2d'),w=Math.round(s*1.045),boot=Math.round(s*.32),top=Math.round(s*.515),cut=n<2?103:111
 const im=images['c'+n];g.drawImage(im,0,0,192,cut,0,240-boot-top,w,top);g.drawImage(im,0,cut,192,184-cut,0,240-boot,w,boot)
 let v=g.getImageData(0,0,256,256).data,first=256,last=0
 for(let j=3;j<v.length;j+=4)if(v[j]>120){first=Math.min(first,j>>10);last=Math.max(last,j>>10)}
 return last-first+1
}
;(async()=>{
 await init([])
 for(let f of Object.values(F))if(f.walk){
  assert.equal(actorHeight(f),f.type==='room'?192:128)
  if(f.type==='room')report.rooms++
 }
 for(let i=0;i<2;i++){
  let im=images['c'+i]
  report.standing.push({actor:i,field:height(i,128),room:height(i,192)})
  for(let fast of [false,true])for(let k=0;k<24;k++){
   let pair=[]
   for(let d of [1,2]){
    let p=sideFrame(im,i,d,k/3,fast).getContext('2d').getImageData(0,0,192,192).data
    const sole=[];for(let x=0;x<192;x++)if(p[4*(183*192+x)+3]>127)sole.push(x)
    assert(sole.length>=14);assert(sole[0]>25&&sole.at(-1)<166)
    pair.push(sole);report.sidePoses++
   }
   assert(Math.abs(pair[0][0]+pair[1].at(-1)-191)<=1);report.mirrors++
  }
  for(const [id,y,a,b] of [['home',7,5,18],['dodong',7,4,19],['classroom',12,5,18]])for(let d of [-1,1])for(let fast of [false,true]){
   const w=world(id,F[id],i)
   Object.assign(w.me,{x:(d===1?a:b)*64+32,y:y*64+32})
   const end=(d===1?b:a)*64+32
   w.go(end,w.me.y)
   for(let j=0;j<600;j++){
    const x=w.me.x;w.tick(1/90,0,0,fast)
    assert((w.me.x-x)*d>=0);assert.equal(w.me.y,y*64+32)
    assert(w.grid.ok(w.me.x,w.me.y))
   }
   assert.equal(w.me.x,end);assert(!w.me.moving&&!w.me.settle)
   report.routes++
  }
 }
 console.log(report);fs.writeFileSync('checks/stride.json',JSON.stringify(report,null,2))
})()
