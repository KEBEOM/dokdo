const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs'),sharp=require('sharp')
const actors=require('../data/actors.json').actors,root='art/npc-steps'
const cell=()=>createCanvas(96,96)
async function read(j){
 const {data,info:{width:w,height:h}}=await sharp('art/cast/'+('abc'[j])+'.png').removeAlpha().raw().toBuffer({resolveWithObject:true})
 const result=[]
 for(let i=0;i<40;i++){
  const r=Math.floor(i/8),c=i%8,box=[0,.215,.412,.605,j===1?.798:.787,1]
  const sx=Math.round(c*w/8),ex=Math.round((c+1)*w/8),sy=Math.round(h*box[r]),ey=Math.round(h*box[r+1])
  const raw=Buffer.alloc((ex-sx)*(ey-sy)*4)
  let l=9999,t=9999,b=0,f=0
  for(let y=sy;y<ey;y++)for(let x=sx;x<ex;x++){
   let p=(y*w+x)*3,R=data[p],G=data[p+1],B=data[p+2]
   if(Math.min(R,B)>110&&Math.min(R,B)>G*3.0)continue
   if(G<45&&R>G*1.9&&B>G*2.1&&Math.min(R,B)>49){R=33;B=39;G=18}
   raw.set([R,G,B,255],4*((y-sy)*(ex-sx)+x-sx))
   t=Math.min(y,t);l=Math.min(l,x);b=Math.max(b,y);f=Math.max(f,x)
  }
  if(Math.min(l-sx,t-sy,ex-f-1,ey-b-1)<1)throw Error([j,i,l,t,f,b])
  const n=2+j*10+Math.floor(i/4),side=i%4===1||i%4===2
  let width=(side?[54,53,59,54,53,55,55,58,57,54,59,58,61,54,58,59,54,59,55,55,54,54,58,55,54,59,53,59,53,54]:[61,58,61,60,61,61,62,61,61,60,64,64,66,59,61,68,60,60,62,59,62,60,61,60,59,63,60,65,60,61])[n-2]
  const height=[3,17,18,19].includes(n)?84:87
  const px=await sharp(raw,{raw:{width:ex-sx,height:ey-sy,channels:4}}).extract({left:l-sx,top:t-sy,width:f-l+1,height:b-t+1}).resize(width,height,{fit:'fill',kernel:'mitchell'}).raw().toBuffer()
  for(let p=0;p<px.length;p+=4){
   if(px[p+3]<128){px.fill(0,p,p+4);continue}
   px[p+3]=255
   if(px[p]>108&&px[p+2]>110&&px[p+1]<42)px.set([35,18,40],p)
   for(let k=0;k<3;k++)px[p+k]=Math.min(255,Math.round((px[p+k]*.955+[8,7,10][k])/5)*5)
  }
  const a=cell(),g=a.getContext('2d')
  const src=await loadImage(await sharp(px,{raw:{width,height,channels:4}}).png({palette:true,colours:56,dither:0}).toBuffer())
  g.drawImage(src,Math.floor((96-width)/2),92-height)
  result.push(a)
 }
 return result
}
// Hold the head register. Alternate weight, near sleeve and stepping shoe in the baked atlas.
function pose(n,c,d,k){
 const side=d===1||d===2,still=c[[0,1,1,3][d]],a=cell(),g=a.getContext('2d')
 g.imageSmoothingEnabled=false
 if(d===2){g.translate(96,0);g.scale(-1,1)}
 if(!k){g.drawImage(still,0,0);return a}
 const hand=n===3||n===6||n===10||n===13||n===17||n===18||n===23
 const reach=hand?k===1:k===2
 const dir=k===1?1:-1
 if(side){
  // One silhouette for both contacts. The opposite arm passes in front of the coat.
  g.drawImage(still,0,0,96,56,0,-1,96,56)
  const arm=reach?still:c[2]
  g.drawImage(arm,0,56,96,19,0,55,96,19)
  const bottom=c[2].getContext('2d').getImageData(0,74,96,18),p=bottom.data
  let min=96,max=0
  for(let i=0;i<p.length;i+=4){
   if(!p[i+3])continue
   let x=(i/4)%96,y=Math.floor(i/384)
   if(y>=5){min=Math.min(min,x);max=Math.max(max,x)}
   if(y>6&&p[i]+p[i+1]+p[i+2]>154){
    const factor=(x<48)===reach?.69:1.04
    for(let u=0;u<3;u++)p[i+u]=Math.round(p[i+u]*factor)
   }
  }
  const v=cell();v.getContext('2d').putImageData(bottom,0,74)
  let mid=Math.round((min+max)/2)
  for(let y=74;y<92;y++){
    const t=Math.min(1,(y-74)/6),w=Math.round(96*(1-t*Math.max(0,1-32/(max-min+1))))
    const x=48-Math.round(w/2)+Math.round((48-mid)*t*.64)
    g.drawImage(v,0,y,96,1,x,y,w,1)
  }
  // Plant one sole, lift the opposite heel and alternate the bearing foot.
  const contact=g.getImageData(0,77,96,15),rgba=contact.data,original=rgba.slice()
  for(let x=23;x<73;x++){
    const weight=(x<48)===reach
    let y=14
    while(y>0&&!rgba[(96*y+x)*4+3])y--
    if(y<7)continue
    const end=weight?Math.min(14,y+3):Math.max(6,y-2)
    for(let v=14;v>=0;v--){
     const ix=(v*96+x)*4
     if(v>end)rgba.fill(0,ix,ix+4)
     else {
      let old=Math.round(y*v/end)
      rgba.set(original.subarray((old*96+x)*4,(old*96+x)*4+4),ix)
     }
    }
  }
  g.putImageData(contact,0,77)
 }else{
  // Raise just the trailing shoe. Keep the coat, braid and backpack joined to the torso.
  g.drawImage(still,0,-1)
  for(let left of [true,false]){
    let x=left?0:48,up=left===(dir===1)
    g.clearRect(x,79,48,16)
    g.drawImage(still,x,80,48,12,x,79,48,up?9:13)
    let u=left?0:63
    g.clearRect(u,62,33,16)
    g.drawImage(still,u,63,33,16,u,62,33,up?17:15)
  }
 }
 return a
}
;(async()=>{
fs.mkdirSync(root,{recursive:true})
const meta={frame:[192,192],pivot:[96,184],directions:['down','left','right','up'],gameColumns:['idle','step-a','step-b'],cycle:[0,1,0,2],actors:[]}
for(let j=0;j<3;j++){
 const sprites=await read(j)
 for(let k=0;k<10;k++){
  const n=2+j*10+k,name=actors[n].id,c=sprites.slice(k*4,k*4+4)
  const sheet=createCanvas(576,768),strip=createCanvas(768,768),s=sheet.getContext('2d'),r=strip.getContext('2d')
  s.imageSmoothingEnabled=r.imageSmoothingEnabled=false
  for(let d=0;d<4;d++){
   let frames=[0,1,2].map(i=>pose(n,c,d,i))
   frames.forEach((a,col)=>s.drawImage(a,192*col,192*d,192,192))
   meta.cycle.forEach((i,col)=>r.drawImage(frames[i],192*col,192*d,192,192))
  }
  const png=sheet.toBuffer('image/png')
  fs.writeFileSync(root+'/'+name+'-3x4.png',png)
  fs.writeFileSync(root+'/'+name+'-4x4.png',strip.toBuffer('image/png'))
  await sharp(png).webp({lossless:true}).toFile(actors[n].file)
  meta.actors.push({index:n,...actors[n]})
 }
}
fs.writeFileSync(root+'/layout.json',JSON.stringify(meta,null,2))
})()
