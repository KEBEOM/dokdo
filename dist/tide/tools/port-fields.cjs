// 독도 탐험대 v3.20: 1.8 항구 마을 지도(data/fields-tile.json · 칸 이동 walk/tile/windows)를 바탕으로
// 우리 판에서 더한 지점과 이름(data/fields-original.json)을 얹어 data/fields.json을 만든다.
// 모든 장면은 1536 × 1024 세계(span 1). walk는 1 지나감 · 0 막힘, 칸 가운데 ((열+.5)×tile, (행+.5)×tile).
const fs=require('fs'),T=require('../data/fields-tile.json'),O=require('../data/fields-original.json')
// 1.8 그림에 맞춘 우리 추가 지점 자리
const EXTRA={'seodo:3':[420,390],'mulgol:3':[484,560]}
const out={}
for(const id of Object.keys(T)){
 const f=JSON.parse(JSON.stringify(T[id])),o=O[id]
 if(!o)throw Error('missing '+id)
 for(let i=f.points.length;i<o.points.length;i++){
  const p=o.points[i].slice(),at=EXTRA[id+':'+i]
  if(!at)throw Error('no spot for extra point '+id+':'+i)
  p[0]=at[0];p[1]=at[1];f.points.push(p)
 }
 f.points.forEach((p,i)=>{if(o.points[i][4]!==p[4])throw Error('point order '+id+':'+i)})
 if(id==='dokdo')f.points[1][2]=o.points[1][2]
 f.span=1;f.worldW=1536;f.worldH=1024
 out[id]=f
}
fs.writeFileSync(__dirname+'/../data/fields.json',JSON.stringify(out))
console.log('fields',Object.keys(out).length,'scenes ·',Object.values(out).filter(f=>f.walk).length,'tile walk ·',Object.values(out).reduce((n,f)=>n+f.points.length,0),'points')
