const fs=require('fs'),assert=require('node:assert/strict'),F=require('../data/fields.json'),B=require('../data/fronts.json')
const pairs={dodong:{24:'home',20:'shop',4:'inn',14:'lab',23:'cafe',18:'terminal'},market:{20:'bakery',21:'books',22:'studio',23:'craft'},nari:{4:'hut'}}
let checked=0,doorways=[]
for(let [id,parts] of Object.entries(B)){
 const f=F[id],s=f.tile
 for(let {sprite,box:[x,y,w,h],door:[l,t,dw,dh],foot:[cx,cy]} of parts){
  assert(y>=0&&x>=0&&y+h<=1024&&x+w<=1536,id+' '+sprite)
  assert(dh>=120&&dw>=74&&h>=2*f.size,id+' '+sprite)
  f.walk.forEach((row,j)=>[...row].forEach((v,i)=>{
    if(v==='1')assert(!((i+.5)*s>x&&(i+.5)*s<x+w&&(j+.5)*s>y&&(j+.5)*s<y+h),id+' '+sprite+' '+i+','+j)
  }))
  const dest=pairs[id]?.[sprite]
  if(dest){
   const [u,v]=f.points.find(p=>p[4]===dest)
   assert(u>=l&&u<=l+dw&&v===cy+s/2&&f.walk[Math.floor(v/s)][Math.floor(u/s)]==='1',dest)
   doorways.push({id,dest,point:[u,v],offCenter:Math.abs(u-cx),dw,dh})
  }
  checked++
 }
}
assert.equal(doorways.length,11)
console.log('Building boxes',checked,'enterable doors',doorways.length)
fs.writeFileSync('checks/doors.json',JSON.stringify({checked,doorways},null,2))
