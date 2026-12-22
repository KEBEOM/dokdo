const fs=require('fs'),assert=require('assert'),F=require('../data/fields.json'),T=require('../data/tiles.json'),world=new Function(fs.readFileSync('game.js','utf8')+'; return world')()
const qa={fields:0,native:0,cells:0,allowed:0,blocked:0,turns:0,auto:0,npc:0},dirs=[[1,0],[0,1],[-1,0],[0,-1]]
for(let [id,f]of Object.entries(F)){
 if(!f.walk)continue
 qa.fields++
 const w=world(id,f),g=w.grid,s=f.tile,me=w.me
 if(T[id]){qa.native++;assert.deepStrictEqual(f.walk,T[id].terrain.map(r=>[...r].map(t=>+'apbsr'.includes(t)).join('')))}
 for(let p of [f.at,...f.points,...f.npcs.map(x=>x.slice(1,3))])assert.deepEqual(g.nearby(p[0],p[1]),p.slice(0,2),id)
 for(let n of f.npcs){if(n.length===5){assert(g.route(n.slice(1,3),n.slice(3)).length>0);qa.npc++}}
 for(let k of g.cells){
  let [x,y]=g.center(k);assert(y>=110,id)
  assert(g.route([x,y],f.at).length||x===f.at[0]&&y===f.at[1],id+' disconnected '+x+','+y)
  qa.cells++
  for(let [dx,dy]of dirs){
   Object.assign(me,{x,y})
   w.steer(dx,dy)
   let blocked=!g.ok(x+dx*s,y+dy*s)
   for(let i=0;i<28;i++){w.tick(1/90);assert(g.ok(me.x,me.y));assert(me.x===x||me.y===y)}
   assert(!me.leg);assert.equal(me.x,blocked?x:x+dx*s);assert.equal(me.y,blocked?y:y+dy*s)
   blocked?qa.blocked++:qa.allowed++
  }
 }
 for(let p of f.points){
  let sim=world(id,f),hero=sim.me
  let end=false
  sim.go(p[0],p[1],()=>{end=true})
  for(let i=0;i<1800&&!end;i++){
   const {x,y}=hero;sim.tick(1/90)
   assert(g.ok(hero.x,hero.y));assert(hero.x===x||hero.y===y)
  }
  assert(end);assert.equal(hero.x,p[0]);assert.equal(hero.y,p[1]);qa.auto++
 }
 let sim=world(id,f)
 for(let k of g.cells){
  let [x,y]=g.center(k)
  let a=dirs.find(([dx,dy])=>g.ok(x+dx*s,y+dy*s)&&g.ok(x+(dx+dy)*s,y+(dy-dx)*s))
  if(!a)continue
  let [dx,dy]=a
  Object.assign(sim.me,{x,y})
  sim.steer(dx,dy);sim.tick(1/90);sim.steer(dy,-dx)
  for(let n=0;n<50;n++)sim.tick(1/90)
  assert.equal(sim.me.x,x+(dx+dy)*s);assert.equal(sim.me.y,y+(dy-dx)*s);qa.turns++
 }
}
console.log(qa);fs.writeFileSync('checks/steps.json',JSON.stringify(qa,null,2))
