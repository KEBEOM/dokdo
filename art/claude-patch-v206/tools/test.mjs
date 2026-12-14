import fs from 'node:fs'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {plan,seeded,canOccupy,followerSpot} from '../usan/place.mjs'
const require=createRequire(import.meta.url),{PNG}=require('pngjs'),load=p=>PNG.sync.read(fs.readFileSync(p)),M=require('../manifest.json'),species=require('../usan/species.json'),atlas=require('../usan/atlas.json'),dots=load('usan/dots.png')
assert.equal(species.length,100)
for(let m of species){let [x,y,w,h]=atlas.frames[m.frame];assert(x>=0&&y>=0&&x+w<=dots.width&&y+h<=dots.height)}
let frames=0
for(let [k,a] of Object.entries(M.assets))for(let s of M.seasons){
 const hi=load(a.season_files[s]);assert.equal(hi.width,a.frame_size[0]*a.layout.columns);assert.equal(hi.height,a.frame_size[1]*a.layout.rows)
 if(!a.logical48)continue
 const lo=load(a.logical48[s]);assert.equal(lo.width,144);assert.equal(lo.height,192)
 for(let y=0;y<hi.height;y++)for(let x=0;x<hi.width;x++){
  let p=hi.data.readUInt32BE(4*(y*hi.width+x))
  assert.equal(p,lo.data.readUInt32BE(4*((y>>1)*lo.width+(x>>1))));assert([0,255].includes(p&255))
 }
 for(let d=0;d<4;d++){
  const states=new Set()
  for(let j=0;j<3;j++){
   let str=''
   for(let y=0;y<48;y++){
    let start=4*(lo.width*(d*48+y)+48*j);str+=lo.data.subarray(start,start+192).toString('hex')
   }
   states.add(str);frames++
  }
  assert.equal(states.size,3)
 }
}
const maps=[],stats={frames,roster:species.length,graphics:Object.keys(atlas.frames).length,trials:0,placed:0,habitats:{},groupSizes:[],found:new Set()},sizes=new Set()
for(let s of M.seasons){
 const dir='terrain/'+s+'/',ledge=load(dir+'grass-ledge-middle.png'),st=load(dir+'stairs-north.png'),ramp=load(dir+'ramp-north.png')
 for(let i of [st,ramp,ledge])for(let y=65;y<=119;y++)for(let x of [0,127])assert.equal(i.data[4*(128*y+x)+3],255)
 assert(!st.data.equals(ramp.data));assert.equal(load(dir+'path.png').width,512)
}
for(let zone=0;zone<7;zone++)for(let season of M.seasons)for(let night of [true,false])for(let diving of [true,false])for(let n=0;n<8;n++){
 const cells=[],player={x:13,y:12},protectedCells=[{x:10,y:8},{x:18,y:15}]
 for(let y=0;y<24;y++)for(let x=0;x<30;x++)cells.push({x,y,habitat:diving?'sea':y<4?'surface':y===4?'shore':'land',blocked:x<1||y===0,road:x===14,hidden:x===18,cover:y%2?'tall':'short'})
 const seed=stats.trials+1,opts={species,kind:'route',cells,season,night,diving,player,protectedCells,zone,rng:seeded(seed)},out=plan(opts)
 stats.trials++;const counts={},groups={}
 for(let i=0;i<out.length;i++){
  const m=out[i],v=species[m.id-1],c=cells[m.y*30+m.x]
  assert.equal(c.habitat,v.habitat);assert(!v.legendary);assert(!c.blocked&&!c.road&&!c.hidden)
  if(!diving)assert(v.zone===zone||v.zone===zone+1)
  if(v.when.season)assert.equal(season,v.when.season)
  if(v.when.time)assert.equal(night,v.when.time==='night')
  assert(Math.hypot(m.x-13,m.y-12)>=5)
  assert(!protectedCells.some(p=>Math.hypot(p.x-m.x,p.y-m.y)<=2))
  assert(!out.slice(0,i).some(p=>Math.hypot(p.x-m.x,p.y-m.y)<1.8))
  groups[m.group]=(groups[m.group]||0)+1;counts[m.id]=(counts[m.id]||0)+1;assert(counts[m.id]<=2)
  stats.found.add(v.id);stats.placed++;stats.habitats[v.habitat]=(stats.habitats[v.habitat]||0)+1
 }
 for(let v of Object.values(groups))sizes.add(v)
 assert(out.length<=(diving?8:10))
 if(zone===5&&season==='summer'&&!night&&!diving&&n<3)maps.push({seed,zone,season,night,diving,out})
}
assert.equal(plan({kind:'meadow'}).length,0);assert.equal(plan({kind:'room'}).length,0);assert.equal(plan({kind:'town'}).length,0)
assert.equal(followerSpot([{x:3,y:2},{x:3,y:3}],()=>false,{x:3,y:3}),null)
assert.deepEqual(followerSpot([{x:3,y:2},{x:3,y:1}],()=>false,{x:3,y:3}),{x:3,y:1})
stats.groupSizes=[...sizes].sort();stats.found=stats.found.size;stats.status='pass';console.log(stats)
fs.writeFileSync('qa/test.json',JSON.stringify(stats,null,2));fs.writeFileSync('qa/sampling.json',JSON.stringify(maps,null,2))
