let F=require('../data/fields.json'),G=require('../data/fields-original.json'),{world,buildGrid}=Function(require('fs').readFileSync("game.js","utf8")+';return {world,buildGrid}')()
let check={},min=Infinity,near=Infinity
for(let [k,f] of Object.entries(F)){
 let w=world(k,f),g=w.grid
 const bad=[f.at,...f.points,...f.npcs.map(p=>p.slice(1))].map(([x,y],i)=>{
 if(!g.ok(x,y))return [i-1,'snap',Math.floor(Math.hypot(...g.nearby(x,y).map((t,j)=>t-[x,y][j])))].join('/')
 if(!g.route(f.at,[x,y]).length)return [i-1,'isolated'].join('/')
 }).filter(Boolean)
 let mm=1e6,mix=1e6,n=[],m=[]
 for(let p of w.gates.visible)for(let q of w.gates.visible)if(p!==q){
 const d=Math.round(Math.hypot((p.x-q.x)*f.width/f.height/1.5,p.y-q.y))
 if(d<mm&&p.dest&&q.dest){mm=d;n=[p.i,q.i]}
 if(d<mix){mix=d;m=[p.i,q.i]}
 }
 let cells=g.bits.reduce((a,b)=>a+b),before=buildGrid(G[k].paths).bits.reduce((a,b)=>a+b)
 if(!f.virtual&&cells<1.5*before)throw Error(k+" expansion too small")
 if(bad.length)console.log("BAD",k,bad.join(" "))
 check[k]={width:f.worldW,height:f.worldH,cells,before,ratio:+(cells/before).toFixed(2),minDoor:mm<1e6?mm:null,minPoint:mix}
 if(f.type!=='chart'){min=Math.min(min,mm);near=Math.min(near,mix)}
}
console.log(min,near,Math.min(...Object.values(check).map(p=>p.ratio)))
require('fs').writeFileSync('checks/area.json',JSON.stringify(check,null,2))
