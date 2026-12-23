const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs'),assert=require('assert/strict')
const A=require('../data/actors.json').actors
;(async()=>{
 let count=0,unique=0
 for(let i=0;i<32;i++){
 const p=await loadImage(A[i].file)
 assert.equal(p.width,576);assert.equal(p.height,768)
 const cv=createCanvas(576,768),g=cv.getContext('2d')
 g.drawImage(p,0,0)
 for(let d=0;d<4;d++){
  const seen=new Set()
  for(let col=0;col<3;col++){
   const a=g.getImageData(192*col,d*192,192,192).data
   let min=192,max=0,feet=0
   for(let j=0;j<a.length;j+=4)if(a[j+3]){
    const x=(j/4)%192,y=Math.floor(j/768)
    assert.equal(a[j+3],255)
    assert(x>0&&x<191&&y>0&&y<=183)
    assert(!(a[j]>140&&a[j+2]>140&&a[j+1]<54))
    if(y===183)feet++
    min=Math.min(min,y);max=Math.max(max,y)
   }
   assert(feet>=2&&max===183&&min>=1)
   seen.add(Buffer.from(a).toString('base64'));count++
  }
  assert.equal(seen.size,3,'duplicate '+i+' '+d)
  unique+=seen.size
 }}
 console.log('Full frames',count,unique)
})()
