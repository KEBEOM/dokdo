const sharp=require('sharp'),fs=require('fs')
const {loadImage}=require('@napi-rs/canvas')
const town=[]
async function init(){
 let {data,info:{width:W,height:H}}=await sharp('art/town.png').ensureAlpha().raw().toBuffer({resolveWithObject:true})
 for(let i=0;i<16;i++){
  const x0=Math.round(i%4*W/4),x1=Math.round((i%4+1)*W/4),y0=Math.floor(i/4)*316,y1=Math.min(y0+316,H)
  let w=x1-x0,h=y1-y0,out=Buffer.alloc(w*h*4)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let k=(x+y*w)*4,j=(x+x0+(y+y0)*W)*4,r=data[j],g=data[j+1],b=data[j+2]
   if(r>92&&b>85&&g<r*.48&&g<b*.55)continue
   if(b>g*1.85&&r>g*2&&g<50){r=43;g=37;b=59}
   out.set([r,g,b,255],k)
  }
  let raw=await sharp(out,{raw:{width:w,height:h,channels:4}}).trim({threshold:12}).png().toBuffer()
  const file='tiles/port/'+i+'.png'
  let {data:d,info}=await sharp(raw).resize({width:i<8?115:i<11?70:53,kernel:'mitchell'}).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  for(let k=0;k<d.length;k+=4){
   if(d[k+3]<134)d.fill(0,k,k+4)
   else{d[k+3]=255;for(let j=0;j<3;j++)d[k+j]=Math.min(255,Math.round((d[k+j]*.92+[11,14,15][j])/6)*6)}
  }
  await sharp(d,{raw:{width:info.width,height:info.height,channels:4}}).png({palette:true,colours:i<8?72:43,dither:0}).toFile(file)
  town.push(await loadImage(file))
 }
}
const styles={24:0,20:2,4:1,18:3,14:4,23:5,28:7,21:0,22:1}
function house(id,n){
 if(n===4)return ['nari','namyang'].includes(id)?7:id==='dodong'?6:1
 if(n===14&&id!=='dodong')return 0
 return styles[n]
}
const doorX=[.50,.5,.5,.50,.49,.5,.50,.52]
function drawHouse(g,i,n,x,y,w,h){
 const s=town[i],dx=x+w*doorX[i],dw=Math.round(Math.max(i===4||i===3?104:74,w*(i===4||i===3?.36:.244))),dh=Math.max(120,Math.round(h*.325))
 const left=Math.round(dx-dw/2),top=y+h-dh
 const sx=[0,Math.round(s.width*(doorX[i]-(i===4||i===3?.18:.11))),Math.round(s.width*(doorX[i]+(i===4||i===3?.18:.11))),s.width]
 const sy=[0,Math.round(s.height*[.683,.681,.704,.693,.715,.707,.675,.665][i]),s.height]
 const X=[x,left,left+dw,x+w],Y=[y,top,y+h]
 g.save();g.imageSmoothingEnabled=false
 g.fillStyle='#24424e50';g.fillRect(x+9,y+h*.48,w-2,h*.52+9)
 g.fillStyle='#163c4e50';g.fillRect(x+18,y+h,w-33,5)
 for(let a=0;a<3;a++)for(let b=0;b<2;b++)g.drawImage(s,sx[a],sy[b],sx[a+1]-sx[a],sy[b+1]-sy[b],X[a],Y[b],X[a+1]-X[a],Y[b+1]-Y[b])
 g.fillStyle='#656476';g.fillRect(left-10,y+h-3,dw+20,14)
 g.fillStyle='#e4e3dd';g.fillRect(left-6,y+h-4,dw+12,7)
 g.restore()
 return {sprite:n,box:[x,y,w,h],door:[left,top,dw,dh],foot:[dx,y+h]}
}
module.exports={init,town,house,drawHouse}
