// Precompile field sprites from transparent art. Requires sharp + pngjs.
const fs=require('fs'),sharp=require('sharp'),{PNG}=require('pngjs')
const sheet=new PNG({width:1536,height:1536}),frames={}
const clip=x=>Math.round(Math.min(255,Math.max(0,x)))
function scaleEdge(src,w,h){
 const a=new Uint32Array(w*h*4),read=(x,y)=>x<0||y<0||x>=w||y>=h?0:src[y*w+x]
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const c=read(x,y),u=read(x,y-1),v=read(x,y+1),l=read(x-1,y),r=read(x+1,y),j=y*w*4+x*2
 a[j]=a[j+1]=a[j+w*2]=a[j+w*2+1]=c
 if(u!==v&&l!==r){if(u===l)a[j]=u;if(u===r)a[j+1]=u;if(v===l)a[j+w*2]=v;if(v===r)a[j+w*2+1]=v}
 }
 return a
}
async function monsters(){
 let sx=0,sy=0,line=0
 for(let name of fs.readdirSync('art/original').filter(s=>s.endsWith('.png')).sort()){
  let k=name.replace(/(-1)?\.png$/,''),bird=k==='067'
  let p=sharp(bird?'art/gull.png':'art/original/'+name)
  let {width,height}=await p.metadata(),w=bird?100:width/10,h=bird?90:height/10
  const raw=await p.resize(w,h,{kernel:'nearest'}).ensureAlpha().raw().toBuffer()
  let pixels=Uint32Array.from({length:w*h},(_,i)=>raw[4*i+3]>150?raw.readUInt32BE(i*4)|255:0)
  if(!bird){
   pixels=scaleEdge(pixels,w,h);w*=2;h*=2
   if(Math.max(w,h)<85){pixels=scaleEdge(pixels,w,h);w*=2;h*=2}
  }
  const out=new PNG({width:w,height:h})
  let left=w,top=h,right=0,bottom=0
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let i=y*w+x,v=pixels[i]
   if(!v)continue
   let r=v>>>24,g=v>>>16&255,b=v>>>8&255
   if(!bird){
    const light=(r+g+b)/3
    const highlight=(!pixels[i-w*3]||!pixels[i-3])&&light>67
    const shadow=(!pixels[i+w*4]||!pixels[i+4])&&light>67
    const tint=highlight?14:shadow?-13:0
    r=clip(r*1.01+4+tint);g=clip(g+2+tint*.93);b=clip(b+Math.max(0,12-light/18)+tint*.56)
   }
   out.data.writeUInt32BE(((r<<24)|(g<<16)|(b<<8)|255)>>>0,i*4)
   left=Math.min(x,left);top=Math.min(y,top);right=Math.max(x,right);bottom=Math.max(y,bottom)
  }
  w=right-left+1;h=bottom-top+1
  if(w<=0||h<=0)throw Error(name)
  if(sx+w>sheet.width){sy+=line+2;sx=0;line=0}
  if(sy+h>sheet.height)throw Error('overflow')
  const one=new PNG({width:w,height:h})
  PNG.bitblt(out,one,left,top,w,h,0,0);fs.writeFileSync('media/monsters/'+k+'.png',PNG.sync.write(one))
  PNG.bitblt(out,sheet,left,top,w,h,sx,sy);frames[k]=[sx,sy,w,h];sx+=w+2;line=Math.max(line,h)
 }
 let height=sy+line
 await sharp(PNG.sync.write(sheet)).extract({left:0,top:0,width:sheet.width,height}).png({compressionLevel:9}).toFile('media/monsters/dots.png')
 fs.writeFileSync('src/monster-dots.js','export const MONSTER_DOTS = '+JSON.stringify({width:sheet.width,height,frames})+';\n')
 console.log('frames',Object.keys(frames).length,'height',height)
}
async function clean(dir){
 let report={}
 for(let i=0;i<32;i++){if(process.argv[3]&&!process.argv.slice(3).includes(String(i)))continue
  const file=i+'.webp',data=await sharp(dir+'/'+file).ensureAlpha().raw().toBuffer(),W=576
  let removed=0
  for(let t=0;t<12;t++){
   let offset=(t%3)*192+Math.floor(t/3)*192*W
   const at=j=>4*(offset+Math.floor(j/192)*W+j%192)
   let queue=[],seen=new Uint8Array(192*192)
   for(let j=0;j<seen.length;j++)if(data[at(j)+3]<30){seen[j]=1;queue.push(j)}
   for(let m=0;m<queue.length;m++){
    let z=queue[m]
    for(let j of [z-1,z+1,z-192,z+192]){
     if(j<0||j>=seen.length||seen[j])continue
     let k=at(j),r=data[k],g=data[k+1],b=data[k+2]
     if(Math.floor(j/192)<([17,19,4,10,16,29].includes(i)?128:108)&&Math.min(r,g,b)>169&&Math.max(r,g,b)-Math.min(r,g,b)<58){
      seen[j]=1;data.fill(0,k,k+4);removed++;queue.push(j)
     }
    }
   }
  }
  if(removed){for(let n=0;n<data.length;n+=4)if(data[n+3]){for(let j=n;j<n+3;j++)data[j]=Math.min(255,Math.round(data[j]/4)*4)}await sharp(data,{raw:{width:576,height:768,channels:4}}).webp({lossless:true,effort:3}).toFile('media/actors/'+file);report[i]=removed}
 }
 fs.writeFileSync('checks/alpha.json',JSON.stringify({...process.argv[3]?JSON.parse(fs.readFileSync('checks/alpha.json')):{},...report},null,2));console.log(report)
}
;(async()=>{await monsters();if(process.argv[2])await clean(process.argv[2])})()
