const fs=require('fs'),F=require('../data/fields.json'),assert=require('assert'),[world,render]=new Function(fs.readFileSync('game.js')+';return [world,render]')()
let report={},near=new Set(['dodong']),rev=new Set(['dodong'])
for(let n=0;n<100;n++)for(let [id,f] of Object.entries(F))for(let p of f.points){
 if(p[4]&&near.has(id))near.add(p[4])
 if(p[4]&&rev.has(p[4]))rev.add(id)
}
let good=0,fail=0
for(let [id,f] of Object.entries(F)){
 let w=world(id,f),g=w.grid,paths=0,errors=[]
 for(let p of f.points)for(let q of [f.at,...f.points]){
 if(q===p)continue
 let reached=false;[w.me.x,w.me.y]=q;w.go(p[0],p[1],()=>reached=true)
 for(let t=0;t<1500&&!reached;t++){w.tick(1/90);assert(g.ok(w.me.x,w.me.y),id)}
 if(!reached){console.log('blocked',id,q[2],p[2],w.me.x,w.me.y);errors.push([q[2]||'at',p[2]]);fail++}else{good++;paths++}
 }
 report[id]={paths,points:f.points.length,errors}
}
let stats={total:Object.keys(F).length,outbound:near.size,return:rev.size,points:Object.values(F).reduce((n,f)=>n+f.points.length,0),pass:good,fail}
console.log(stats);fs.writeFileSync('checks/routes.json',JSON.stringify({stats,report},null,2))
assert.equal(near.size,stats.total);assert.equal(rev.size,stats.total);assert.equal(fail,0)
