// v3.26 1.9.3 걸음 시험(우리 판): 인물 시트만 불러 쓴다
const fs=require('fs'),assert=require('node:assert/strict'),{createCanvas,loadImage}=require('@napi-rs/canvas'),F=require('../data/fields.json')
const images={}
async function init(){for(let i=0;i<32;i++)images['c'+i]=await loadImage('media/actors/'+i+'.webp')}
const {world,studentFrame,studentWidth}=new Function(fs.readFileSync('game.js','utf8')+';return {world,studentFrame,studentWidth}')()
const report={sheets:0,frames:0,routes:0,shortTaps:0,sizes:[],steps:0}
function measure(i,d,col,s){
 const w=studentWidth(i,s),h=Math.round(w*184/192),c=createCanvas(w,h),g=c.getContext('2d')
 g.imageSmoothingEnabled=false
 g.drawImage(images['c'+i],col*192,d*192,192,184,0,0,w,h)
 const a=g.getImageData(0,0,w,h).data
 let top=h,last=0,left=w,right=0
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const p=4*(y*w+x)
  if(!a[p+3])continue
  assert(a[p+3]===255)
  assert(!(a[p]>170&&a[p+1]<56&&a[p+2]>170))
  top=Math.min(top,y);last=Math.max(last,y)
  if(y>h*.87){left=Math.min(left,x);right=Math.max(right,x)}
 }
 assert(last>=h-2)
 return {height:last-top+1,feet:right-left+1}
}
;(async()=>{
 await init([])
 for(let i=0;i<32;i++){
  for(let size of [128,192]){
   const set=[]
   for(let d=0;d<4;d++){
    const frames=[0,1,2].map(k=>measure(i,d,k,size))
    assert(Math.max(...frames.map(x=>x.height))-Math.min(...frames.map(x=>x.height))<=3)
    if(d===1||d===2)assert(frames.every(p=>p.feet<=size*.32),JSON.stringify({i,d,size,frames}))
    set.push(frames)
   }
   report.sizes.push({actor:i,size,standing:set[0][0].height,side:set[1]})
  }
  report.sheets++;report.frames+=12
  for(const id of ['home','dodong','classroom','dokdo'])for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]])for(let fast of [false,true]){
   const f=F[id],w=world(id,f,i),s=f.tile,me=w.me
   const [x,y]=w.grid.cells.map(k=>w.grid.center(k)).find(([x,y])=>[1,2,3,4].every(j=>w.grid.ok(x+dx*j*s,y+dy*j*s)))
   Object.assign(me,{x,y})
   const frames=[0]
   function tick(){
    w.tick(1/90,0,0,fast)
    const k=studentFrame(me)
    if(k!==frames.at(-1))frames.push(k)
    assert(w.grid.ok(me.x,me.y))
   }
   for(let j=1;j<=2;j++){
    w.steer(dx,dy)
    for(let k=0;k<35;k++)tick()
    assert.equal(me.x,x+dx*j*s);assert.equal(me.y,y+dy*j*s)
    assert(!me.moving);assert.equal(studentFrame(me),0);report.shortTaps++
   }
   w.go(x+dx*4*s,y+dy*4*s)
   for(let k=0;k<75;k++)tick()
   assert.equal(me.x,x+dx*4*s);assert.equal(me.y,y+dy*4*s)
   assert.deepEqual(frames,[0,1,0,2,0,1,0,2,0])
   report.steps+=4;report.routes++
  }
 }
 fs.writeFileSync('checks/stride.json',JSON.stringify(report,null,2))
 console.log('Cast walk',report.routes,'routes',report.steps,'steps')
})()
