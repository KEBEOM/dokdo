const sharp=require('sharp'),fs=require('fs')
;(async()=>{
for(const [i,name]of ['camera','voyage','letter','classroom'].entries())await sharp('art/opening.png').extract({left:(i%2)*836+2,top:Math.floor(i/2)*471+2,width:832,height:466}).webp({quality:97,smartSubsample:true}).toFile('ui/'+name+'.webp')
const {data,info}=await sharp('art/gear.png').removeAlpha().raw().toBuffer({resolveWithObject:true})
const layers=[]
for(let i=0;i<16;i++){
 const X=[0,315,623,922,1254],Y=[0,345,646,945,1254],x=i%4,y=Math.floor(i/4),w=X[x+1]-X[x],h=Y[y+1]-Y[y],raw=Buffer.alloc(w*h*4)
 for(let v=0;v<h;v++)for(let u=0;u<w;u++){
  const k=3*((Y[y]+v)*info.width+X[x]+u),r=data[k],g=data[k+1],b=data[k+2]
  if(r>115&&b>99&&g<r*.46&&g<b*.46)continue
  raw.set([r,g,b,255],(v*w+u)*4)
 }
 const trimmed=await sharp(raw,{raw:{width:w,height:h,channels:4}}).trim().png().toBuffer()
 let input=await sharp(trimmed).resize(64,64,{fit:'contain',background:'#0000'}).png({palette:true,colours:64,dither:0}).toBuffer()
 layers.push({input,left:x*64,top:y*64})
}
await sharp({create:{width:256,height:256,channels:4,background:'#0000'}}).composite(layers).png().toFile('ui/gear.png')
})()
