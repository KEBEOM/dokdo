const fs=require('fs'),sharp=require('sharp'),assert=require('node:assert/strict'),{createCanvas,loadImage}=require('@napi-rs/canvas'),rooms=require('./inside.cjs')
const F=require('../data/fields.json'),sprites=[],T=require('../data/tiles.json')
async function slice(file,cols,xx,yy){
 const {data,info}=await sharp('art/'+file+'.png').ensureAlpha().raw().toBuffer({resolveWithObject:true})
 for(let j=0;j<cols;j++)for(let i=0;i<cols;i++){
  const w=xx[i+1]-xx[i],h=yy[j+1]-yy[j],buf=Buffer.alloc(4*w*h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let k=4*((y+yy[j])*info.width+x+xx[i]),r=data[k],g=data[k+1],b=data[k+2]
   if(r>88&&b>84&&g<r*.55&&g<b*.55)continue
   if(b>g*1.9&&r>g*1.75&&g<58){r=47;g=33;b=46}
   buf.set([r,g,b,255],4*(y*w+x))
  }
  let src=await sharp(buf,{raw:{width:w,height:h,channels:4}}).trim({threshold:6}).png().toBuffer()
  let {data:d,info:m}=await sharp(src).resize({width:78,height:78,fit:'inside',kernel:'mitchell'}).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  for(let p=0;p<d.length;p+=4)if(d[p+3]<130)d.fill(0,p,p+4);else{d[p+3]=255;for(let c=0;c<3;c++)d[p+c]=Math.min(255,Math.round((d[p+c]*.93+10)/6)*6)}
  const path='tiles/rooms/'+sprites.length+'.png'
  await sharp(d,{raw:{width:m.width,height:m.height,channels:4}}).png({palette:true,colours:54,dither:0}).toFile(path)
  sprites.push(await loadImage(path))
 }
}
const styles={
 oak:'ffe9bf f4d4a4 ae6350 814242 e5ae72 d4965b',aqua:'d5f1ee bde2dd 478d98 345776 f8cf8a e5b86e',cafe:'ffecd0 f7dbaf c96843 913d3e f3c792 e7ae73',mint:'fdf5cd f8e7ba 66b892 327475 f7e0ae eac990',gallery:'e7dbbc d3c4a9 536882 334365 d7c9b1 c4b69e',lab:'e1f5fa cce8f5 5caad7 395991 d4e6ee b3cddc',quay:'ebfaf8 d8ebf3 418eaf 245482 e0e6e3 bdced8',ship:'fff7df e7e3d7 5489b6 2c5181 9bb3ce 8ea6c2',deep:'82c7d9 6ea3bc 357494 1e476a 7a99b2 67819c',log:'d9975b b87447 98512f 683839 d4965b b77745',school:'fff0c7 f1dcab 62a698 43717c efbf86 dca971',deck:'a b c d d7a364 b48149'
}
const rugs={berry:['8b3845','ffe8ae','d96054','ef8771'],mint:['397565','e2f7bd','64b792','90d5ad'],blue:['31588b','d7f4ef','629bc5','83b6d7'],straw:['88704a','ffefb0','dda954','f5c871']}
async function build(id,s){
 const c=createCanvas(768,512),g=c.getContext('2d'),U=32,A=s.left,B=24-A,X=A*U,W=(B-A)*U,deck=id==='deck',fg='#372d43'
 const tile=Array.from({length:16},(_,y)=>Array.from({length:24},(_,x)=>y>=(deck?6:4)&&y<14&&x>=A&&x<B?'a':'#'))
 const [paper,stripe,trim,dark,base,edge]=styles[s.style].split(' ').map(x=>'#'+x)
 const wood=['oak','aqua','cafe','log','school','deck'].includes(s.style)
 let box=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
 let img=(n,x,b,w,h)=>{let u=sprites[n];g.drawImage(u,Math.round(x),Math.round(b-h),Math.round(w),Math.round(h))}
 g.imageSmoothingEnabled=false
 box(0,0,768,512,'#161932')
 if(deck){
  for(let y=0;y<512;y+=2)box(0,y,768,2,['#3066ad','#2b82bb','#249cc4','#2dabca'][Math.min(3,y>>5)])
  for(let i=0;i<400;i++){let x=(i*137+i*i*3)%768,y=(i*41+i*i)%512;box(x,y,i%17+4,2,i%4?'#a7f5ff64':'#e4fffe');box(x-4,y+2,5,2,'#d3fffe89')}
 }else{
  box(X-25,14,W+50,456,fg);box(X-20,19,W+40,444,dark);box(X-17,22,W+34,428,trim)
  box(X-13,25,W+26,424,paper);box(X-9,30,W+18,419,dark)
  box(X,35,W,94,paper)
  if(id==='hut'){
   for(let i=36;i<111;i+=16){box(X,i,W,15,stripe);box(X,i+2,W,6,paper);box(X,i+14,W,2,dark)}
  }else{
   for(let i=X;i<X+W;i+=16)box(i,37,s.style==='lab'?2:5,70,stripe)
   box(X,36,W,4,'#5b34431c');box(X,40,W,2,'#5b34430e')
  }
  box(X,101,W,27,dark);box(X,103,W,18,trim);box(X,104,W,2,'#ffffde88')
  for(let i=X;i<X+W;i+=16)box(i,107,2,14,'#36253f26')
  box(X,123,W,3,trim)
 }
 for(let y=(deck?6:4)*U;y<448;y+=32)for(let x=X;x<X+W;x+=32){
  let k=(x*13+y*29+x*y/32)/32
  box(x,y,32,32,edge)
  if(wood){
   box(x,y,32,30,base);box(x,y+1,32,2,'#ffffde3d')
   if((x/32+y/16)%4===0){box(x,y,2,32,edge);box(x+2,y+3,2,22,'#fff4d531')}
   box(x+3,y+8+(k%7),k%15+8,2,'#75315712');box(x+9,y+21,k%12+6,2,'#fff8b72e')
   if(k%4===2)box(x+6,y,26,30,'#f7ebbb17')
  }else{
   box(x+1,y+1,31,31,base);box(x+1,y+1,31,2,'#ffffff59');box(x+1,y+3,2,29,'#ffffff35')
   if((x+y)%64)box(x+1,y+1,31,31,'#fbfffb44')
   if(x%64===0&&y%64===0&&x>X&&y>128){
    box(x-3,y-1,7,3,edge);box(x-1,y-3,3,7,edge);box(x,y,2,2,'#ffffff')
   }
   if(s.style==='mint'&&x%64===0&&y%64===0){box(x-3,y-2,7,6,edge);box(x-1,y-4,3,10,edge)}
  }
 }
 if(deck){
  for(let y of [187,444]) for(let x=X;x<X+W;x+=32){
   if(y>200&&x>=320&&x<448)continue
   box(x,y-13,32,4,'#436a89');box(x,y-15,32,3,'#eff9fa')
   box(x,y-32,7,34,'#3f6687');box(x+1,y-33,4,33,'#f5fbff')
   box(x,y-32,32,6,'#527590');box(x,y-33,32,4,'#fcfff2')
  }
  img(28,98,195,42,42);img(28,627,195,42,42)
 }else{
  box(X,128,W,10,'#53456826');box(X,128,W,4,'#6042552d')
  box(X,128,6,320,'#39284321');box(X+W-6,128,6,320,'#39284321')
  for(let [n,x,w] of s.wall){
   let h=Math.min(n===6?91:78,w*U*sprites[n].height/sprites[n].width)
   img(n,(x-w/2)*U,n===6?129:73+h/2,w*U,h)
  }
  // Light shafts are clipped to the floor. The furniture is drawn on top.
  for(const [n,x,w] of s.wall)if(n===5||n===27){
    for(let k=0;k<38;k++){
     const u=Math.round((x-w*.4)*U-k*.75),v=128+k*2
     if(u<=X)continue
     box(u,v,w*12,2,k<20?'#fff9c759':'#fff9c72d');box(u+w*13,v,w*12,2,k<20?'#fff9c759':'#fff9c72d')
    }
  }
  if(id==='hall')for(let x of [6,8.5])for(let y of [7.8,9.3])box(x*32,y*32,72,41,'#fffbb954')
 }
 for(let [a,b,d,e,col] of s.rugs){
  let x=a*U,y=b*U,w=d*U,h=e*U,cc=rugs[col].map(x=>'#'+x)
  for(let k=3;k<w-4;k+=6){box(x+k,y-3,3,h+6,cc[1])}
  for(let [i,color] of [[0,cc[0]],[2,cc[2]],[5,cc[1]],[8,cc[2]],[11,cc[3]]])box(x+i,y+i,w-2*i,h-2*i,color)
  for(let p=28;p<w-24;p+=13)for(let q of [y+11,y+h-14])box(x+p,q,6,3,cc[1])
  for(let r=-2;r<=2;r++)for(let i=-2;i<=2;i++)if(Math.abs(i)+Math.abs(r)===2)box(x+w/2+i*5-2,y+h/2+r*5-2,5,5,'#fff9cd62')
  for(let u of [x+14,x+w-22])for(let v of [y+14,y+h-22]){box(u,v+2,8,4,cc[1]);box(u+2,v,4,8,cc[1])}
 }
 s.hits=[];s.glass=[]
 for(let [n,x,w]of s.wall){
   if(n===5||n===27)s.glass.push([(x-w/2)*64,68,w*64,160])
   if(n===6||n===26||n===5||n===27){
    const i=s.events.findIndex(([a,b])=>b===4&&Math.abs(a+.5-x)<w/2+.05)
    if(i>=0)s.hits.push([i,(x-w/2)*64,68,w*64,188])
   }
 }
 for(let [n,x,b,w,d=2] of [...s.furn].sort((a,b)=>a[2]-b[2])){
  const cap=[3.42,4.1,2.23,1.65,2.46,0,0,2.48,3.26,4.16,2.95,2.12,2.68,1.94,2.25,1.78,0,2.63,2.8,2.86,2,2.34,2.56,2.27,1.95,0,0,0,0,2.12,1.99,0,2.56,1.77,2.2,1.85,1.97,4.1,2.48,2.7,2.59]
  const h=Math.min(w*sprites[n].height/sprites[n].width,cap[n]||3.5,d+1.54)
  let left=x*U+2,foot=b*U-3
  if(n===15||n===38||n===3){
   let ratio=n===38?.86:.8
   const ow=w;w*=ratio;left+=(ow-w)*U*.5;w=ow
  }
  const candidates=s.events.flatMap(([a,y],i)=>y===b&&a>=x&&a<x+w?[i]:[])
  candidates.forEach((i,j)=>{
   const segment=(w*U-4-2*(left-x*U-2))*2/candidates.length
   s.hits.push([i,left*2+j*segment,(foot-h*U)*2,segment,h*U*2])
  })
  box(left+5,foot-8,w*U-9-2*(left-x*U-2),12,'#50344531');box(left+8,foot-6,w*U-16-2*(left-x*U-2),8,'#50274448')
  box(left+9,foot-10,w*U-5-2*(left-x*U-2),15,'#33224124')
  img(n,left,foot,w*U-4-2*(left-x*U-2),h*U)
  for(let y=b-d;y<b;y++)for(let a=x;a<x+Math.round(w);a++){assert(tile[y][a]==='a',id+' overlap '+a+','+y);tile[y][a]='x'}
 }
 if(!deck){
  box(X-18,448,W+36,18,fg);box(X-14,448,W+28,10,trim);box(X-14,449,W+28,3,paper)
 }
 if(id==='bed'){
  box(320,386,128,86,fg)
  for(let i=0;i<6;i++){box(325,390+i*8,118,7,i<2?'#8d5035':'#ba7143');box(325,390+i*8,118,2,'#ffda93')}
 }
 if(id==='deck')s.hits.push([1,620,220,310,165])
 if(id==='hut')s.hits.push([2,820,70,120,185])
 if(id==='hall')s.hits.push([0,470,500,128,177],[0,493,85,77,128])
 s.hits.push([s.events.findIndex(([x,y])=>y===14),640,id==='bed'?772:875,256,id==='bed'?180:80])
 box(320,438,128,36,fg);box(323,438,122,32,base);box(326,441,116,23,'#883d48')
 box(329,442,110,18,'#d85948');box(329,445,110,2,'#ffd594')
 for(let i=0;i<5;i++)box(373+i*2,451+i*2,22-i*4,2,'#fff6c9')
 for(let x=10;x<14;x++)tile[14][x]='a'
 for(let [x,y]of [s.at,...s.events,...s.npcs,...s.npcs.filter(n=>n.length===4).map(n=>n.slice(2))])assert(tile[y][x]==='a',id+' blocked '+x+','+y)
 assert.equal(new Set(s.events.map(e=>e.join())).size,s.events.length)
 assert.equal(F[id].points.length,s.events.length);assert.equal(F[id].npcs.length,s.npcs.length)
 T[id]={...s,terrain:tile.map(r=>r.join('')),interior:true}
 let raw=c.toBuffer('image/png')
 await sharp(raw).resize(1536,1024,{kernel:'nearest'}).webp({lossless:true,effort:1}).toFile('media/map/'+id+'.webp')
 await sharp(raw).resize(384,256).webp({quality:95}).toFile('media/thumb/'+id+'.webp')
}
;(async()=>{
 fs.mkdirSync('tiles/rooms',{recursive:true})
 await slice('rooms',5,[0,256,503,751,999,1254],[0,267,523,767,1004,1254])
 await slice('rooms2',4,[0,314,627,939,1254],[0,309,627,935,1254])
 for(const [id,s] of Object.entries(rooms))await build(id,s)
 fs.writeFileSync('data/tiles.json',JSON.stringify(T,null,1))
 console.log('Rooms',Object.keys(rooms).length,'Tile fields',Object.keys(T).length)
})()
