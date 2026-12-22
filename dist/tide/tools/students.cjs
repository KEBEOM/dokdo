// Bake the approved 4 x 4 concept sheet into the game's 3 x 4 format.
const fs=require('node:fs'),sharp=require('sharp'),{createCanvas,loadImage}=require('@napi-rs/canvas')
const canvas=()=>createCanvas(96,96)
const draw=(g,im,flip=false,y=0,start=0,end=96)=>{
 g.save();g.imageSmoothingEnabled=false
 if(flip){g.translate(96,0);g.scale(-1,1)}
 g.drawImage(im,0,start,96,end-start,0,start+y,96,end-start)
 g.restore()
}
async function parse(){
 const {data,info}=await sharp('art/steps-original.png').ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const cells=[]
 for(let j=0;j<16;j++){
  let r=Math.floor(j/4),c=j%4,L=Math.round(c*info.width/4),T=Math.round(r*info.height/4),w=Math.floor(info.width/4),h=Math.floor(info.height/4)
  const pixels=Buffer.alloc(w*h*4)
  let left=w,top=h,right=0,bottom=0
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const a=((y+T)*info.width+x+L)*4
    let R=data[a],G=data[a+1],B=data[a+2]
    if(R>102&&B>99&&R>G*2&&B>G*2)continue
    if(B>G*1.7&&R>G*1.65&&G<38){R=35;G=21;B=41}
    left=Math.min(x,left);top=Math.min(y,top);right=Math.max(x,right);bottom=Math.max(y,bottom)
    pixels.set([R,G,B,255],4*(x+w*y))
  }
  const height=j<8?84:87
  const width=(j<8?[60,60,60,60,54,54,54,54]:[56,56,56,56,55,55,55,55])[j%8]
  const {data:d}=await sharp(pixels,{raw:{width:w,height:h,channels:4}}).extract({left,top,width:right-left+1,height:bottom-top+1}).resize(width,height,{fit:'fill',kernel:'mitchell'}).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  for(let p=0;p<d.length;p+=4){
   if(d[p+3]<128){d.fill(0,p,p+4);continue}
   d[p+3]=255
   for(let ch=0;ch<3;ch++)d[p+ch]=Math.min(255,Math.round((d[p+ch]*.96+[7,5,6][ch])/5)*5)
  }
  const im=await loadImage(await sharp(d,{raw:{width,height,channels:4}}).png({palette:true,colours:56,dither:0}).toBuffer())
  const v=canvas(),g=v.getContext('2d');g.drawImage(im,Math.floor((96-width)/2),92-height)
  cells.push(v)
 }
 return cells
}
;(async()=>{
 const C=await parse()
 const grid=createCanvas(1536,384),g=grid.getContext('2d')
 g.fillStyle='#f5efcd';g.fillRect(0,0,1536,384);g.imageSmoothingEnabled=false
 C.forEach((c,i)=>g.drawImage(c,(i%8)*192,Math.floor(i/8)*192,192,192))
 if(process.argv.includes('--check'))fs.writeFileSync('/tmp/raw.png',grid.toBuffer('image/png'))
 const root='art/field-steps'
 fs.mkdirSync(root,{recursive:true})
 const guide=createCanvas(8*152,4*152),ctx=guide.getContext('2d')
 ctx.imageSmoothingEnabled=false
 const meta={frame:[192,192],pivot:[96,184],directions:['down','left','right','up'],walk:[0,1,0,2],columns:4,rows:4,gameColumns:['idle','step-a','step-b'],artistsNote:'The reference strip duplicates idle. The game sheet stores it once.'}
 for(let i=0;i<2;i++){
  let parts=C.slice(i*8,i*8+8),name=i?'boy':'girl'
  const file=createCanvas(576,768),out=file.getContext('2d')
  const strip=createCanvas(768,768),row=strip.getContext('2d')
  out.imageSmoothingEnabled=row.imageSmoothingEnabled=false
  for(let dir=0;dir<4;dir++){
   const side=dir===1||dir===2,flip=dir===2
   const still=parts[[0,4,7,2][dir]]
   const frames=[]
   for(let pos=0;pos<3;pos++){
    const c=canvas(),g=c.getContext('2d');g.imageSmoothingEnabled=false
    if(pos===0)draw(g,still)
    else if(side){
     const temp=canvas(),q=temp.getContext('2d')
     draw(q,parts[4+pos])
     if(i===0){
      // Keep the cross-body pouch visible beneath the swinging wrist.
      q.drawImage(parts[4],29,64,11,15,29,63,11,15)
      if(pos===1)q.drawImage(parts[5],27,58,19,12,27,58,19,12)
     }
     const shoes=q.getImageData(0,79,96,13),p=shoes.data
     for(let a=0;a<p.length;a+=4){
      const x=(a/4)%96
      const m=pos===1?(x<48?.72:1.31):1
      if(p[a+3]&&p[a]+p[a+1]+p[a+2]>135)
       for(let ch=0;ch<3;ch++)p[a+ch]=Math.min(255,Math.round(p[a+ch]*m))
     }
     q.putImageData(shoes,0,79)
     draw(g,temp,flip,0,53)
     draw(g,still,false,-1,0,54)
    }else{
     const walking=parts[dir===0?1:3]
     draw(g,still,false,-1,0,57)
     draw(g,walking,false,0,56,80)
     if(pos===2&&dir===0){
      g.clearRect(0,58,37,19);g.clearRect(59,58,37,19)
      g.drawImage(still,0,58,37,19,0,58,37,19)
      g.save();g.translate(96,0);g.scale(-1,1);g.drawImage(walking,0,58,37,19,0,58,37,19);g.restore()
     }
     draw(g,walking,pos===2,0,80)
    }
    const raw=g.getImageData(0,0,96,96),a=raw.data
    for(let p=0;p<a.length;p+=4){
     if(a[p+3]===0)continue
     if(a[p]>120&&a[p+2]>120&&a[p+1]<60){a[p]=37;a[p+1]=21;a[p+2]=44}
    }
    g.putImageData(raw,0,0);frames.push(c)
    out.drawImage(c,pos*192,dir*192,192,192)
   }
   meta.walk.forEach((p,k)=>{
    row.drawImage(frames[p],k*192,dir*192,192,192)
    const x=(i*4+k)*152,y=dir*152
    ctx.fillStyle=i?'#f9eed2':'#d9f4ec';ctx.fillRect(x,y,152,152)
    ctx.drawImage(frames[p],x,y,152,152)
   })
  }
  const bytes=file.toBuffer('image/png')
  fs.writeFileSync(root+'/'+name+'-3x4.png',bytes)
  fs.writeFileSync(root+'/'+name+'-4x4.png',strip.toBuffer('image/png'))
  await sharp(bytes).webp({lossless:true}).toFile('media/actors/'+i+'.webp')
 }
 fs.writeFileSync(root+'/layout.json',JSON.stringify(meta,null,2))
 fs.writeFileSync(root+'/sheet.png',guide.toBuffer('image/png'))
})()
