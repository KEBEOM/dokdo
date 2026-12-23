const fs=require('node:fs'),assert=require('node:assert/strict'),F=require('../data/fields.json')
const {world,studentFrame}=new Function(fs.readFileSync('game.js','utf8')+';return {world,studentFrame}')()
let report={patrols:0,templates:0,placed:[],unused:[],fixed:[],roaming:[]}
const seen=new Set(),roam=new Set()
for(const [id,f]of Object.entries(F)){
 
 for(let [idx] of f.npcs.entries()){
  const w=world(id,f,0),npc=w.people[idx]
  if(npc.actor<2)continue
  seen.add(npc.actor)
  if(!npc.ends)continue
  roam.add(npc.actor)
  Object.assign(w.me,{x:-512,y:-512})
  npc.wait=0
  const seq=[0],both=new Set()
  for(let k=0;k<7200;k++){
   w.tick(1/60)
   const fr=studentFrame(npc)
   if(seq.at(-1)!==fr)seq.push(fr)
   assert(w.grid.ok(npc.x,npc.y))
   if(npc.wait>0&&!npc.leg&&npc.x===npc.ends[1-npc.target][0]&&npc.y===npc.ends[1-npc.target][1])both.add(npc.target)
   if(both.size===2)break
  }
  assert.equal(both.size,2,id+' '+npc.actor)
  seq.forEach((x,j)=>assert.equal(x,[0,1,0,2][j%4]))
  report.patrols++
 }
}
for(let i=2;i<32;i++){
 if(!seen.has(i))report.unused.push(i)
 else{report.placed.push(i);report[roam.has(i)?'roaming':'fixed'].push(i)}
 const f=F.dodong,w=world('dodong',{...f,npcs:[[i,416,480,1056,480]]},0)
 Object.assign(w.me,{x:736,y:352})
 const a=w.people[0],seq=[0],dirs=new Set()
 for(let j=0;j<1000;j++){
  w.tick(1/60);let k=studentFrame(a)
  if(k!==seq.at(-1))seq.push(k)
  if(k)dirs.add(a.d)
 }
 assert.deepEqual([...dirs],[2,1])
 seq.forEach((x,j)=>assert.equal(x,[0,1,0,2][j%4]))
 assert(seq.length>=41)
 report.templates++
}
fs.writeFileSync('checks/patrol.json',JSON.stringify(report,null,2))
console.log(report)
