// Adapter boundary: cells are filtered by the host engine BEFORE sampling.
// A spot is one reachable, passable, unoccupied tile with a valid habitat.
// x,y in tile units; protect player, stairs, exits and both ends of active steps.
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export function seeded(seed){
 let a=seed>>>0
 return ()=>{a=(Math.imul(a,1664525)+1013904223)>>>0;return a/4294967296}
}
export function fits(mon,season,night){
 return !mon.legendary&&mon.stage===1&&(!mon.when?.season||mon.when.season===season)&&(!mon.when?.time||mon.when.time===(night?'night':'day'))
}
export function canOccupy(cell,{player,protectedCells=[],taken=[],initial=true}){
 const {x,y}=cell
 if(!Number.isInteger(x)||!Number.isInteger(y)||cell.blocked||cell.road||cell.hidden||cell.reachable===false)return false
 if(player&&dist(cell,player)<(initial?5:1.8))return false
 if(protectedCells.some(p=>dist(p,cell)<=(p.radius??2)))return false
 return !taken.some(p=>dist(p,cell)<(p.clearance??1.8))
}
export function plan({species,cells,kind,zone,season='summer',night=false,diving=false,player,protectedCells=[],existing=[],limit=10,rng=Math.random,allowedIds=null}){
 if(kind==='room'||kind==='meadow'||(!diving&&kind!=='route'))return []
 const cap=Math.max(0,Math.min(diving?8:10,limit|0)-existing.length)
 if(!cap)return []
 const eligible=species.filter(m=>fits(m,season,night)&&(diving?m.habitat==='sea':m.habitat!=='sea')&&(!allowedIds||allowedIds.includes(m.id)))
 let pool=eligible.filter(m=>diving?Math.abs(m.zone-Math.min(zone,6))<=1:m.zone>=zone&&m.zone<=Math.min(zone+1,6))
 if(diving&&pool.length<4)pool=eligible
 const counts=new Map(),used=[],result=[]
 for(const a of existing)counts.set(a.id,(counts.get(a.id)||0)+1)
 const picks=cells.filter(c=>pool.some(m=>m.habitat===c.habitat)&&canOccupy(c,{player,protectedCells,taken:existing}))
 function weighted(items,score){
  if(!items.length)return null
  const ws=items.map(score);let v=rng()*ws.reduce((a,b)=>a+b,0)
  for(let i=0;i<items.length;i++){v-=ws[i];if(v<=0)return items[i]}
  return items.at(-1)
 }
 const count=m=>counts.get(m.id)||0
 let group=0
 while(result.length<cap){
  const free=picks.filter(c=>!used.some(p=>dist(c,p)<1.8)&&pool.some(m=>m.habitat===c.habitat&&count(m)<2))
  if(!free.length)break
  const centers=free.filter(c=>!used.some(p=>dist(c,p)<4))
  const center=weighted(centers.length?centers:free,c=>{
   const seen=used.some(p=>p.habitat===c.habitat)
   return (seen?1:3)*(c.cover==='tall'?1.6:1)*(c.edge?1.4:1)*Math.min(3,...used.map(p=>dist(c,p)/3))
  })
  const r=rng(),n=Math.min(r<.52?1:r<.87?2:3,cap-result.length);group++
  let first
  for(let j=0;j<n;j++){
   const spot=j===0?center:weighted(free.filter(c=>c.habitat===center.habitat&&dist(c,center)<=3.25&&!used.some(p=>dist(c,p)<1.8)),()=>1)
   if(!spot)break
   const options=pool.filter(m=>m.habitat===spot.habitat&&count(m)<2)
   const fresh=options.filter(m=>count(m)===0)
   const mon=(j===1&&first&&count(first)===1&&rng()<.55)?first:weighted(fresh.length?fresh:options,m=>{
    const active=m.when?.season||m.when?.time
    return (active?2.8:1)*(spot.prefer?.includes(m.id)?3:1)
   })
   if(!mon)break
   if(!j)first=mon
   counts.set(mon.id,count(mon)+1);used.push(spot)
   result.push({id:mon.id,x:spot.x,y:spot.y,habitat:mon.habitat,group,roamRadius:mon.habitat==='shore'?1:mon.habitat==='sea'?4:2,waitMs:700+Math.floor(rng()*1501)})
  }
 }
 return result
}
// Decorative follower only. Never use to suppress interaction with a wild monster.
export function followerSpot(trail,blocked,player,protectedCells=[],taken=[]){
 return trail.find(c=>dist(c,player)<=4.5&&!blocked(c)&&canOccupy({...c,road:false},{player,protectedCells,taken,initial:false}))??null
}
