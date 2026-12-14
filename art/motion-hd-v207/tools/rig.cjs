const fs=require('fs'),{PNG}=require('pngjs'),roster=require('./roster.cjs')
const blank=(width=192,height=192)=>new PNG({width,height})
const get=(o,x,y)=>x<0||x>=o.width||y<0||y>=o.height?0:o.data.readUInt32BE(4*(y*o.width+x))
const put=(o,x,y,v)=>{if((v&255)&&x>=0&&x<o.width&&y>=0&&y<o.height)o.data.writeUInt32BE(v>>>0,4*(y*o.width+x))}
const tone=(v,f)=>!v||f==1?v:((Math.round((v>>>24)*f)<<24)|(Math.round((v>>16&255)*f)<<16)|(Math.round((v>>8&255)*f)<<8)|255)>>>0
const flip=o=>{let a=blank();for(let y=0;y<192;y++)for(let x=0;x<192;x++)put(a,191-x,y,get(o,x,y));return a}
const fh=[148,150,166,159,159,154,158,172,157,156,157,161,164,155,172,157,170,158,158,156,170,166,154,160,155,151,153,153,151,157,152,166],
bh=[143,147,167,160,161,155,158,171,158,157,155,162,166,156,171,157,170,157,158,156,170,165,154,159,161,152,153,153,152,158,151,165],
// hip seam, sleeve center, shoulder, cuff, sleeve radius
side=[[140,103,103,142,13],[143,103,107,149,13],[166,106,116,155,12],[160,102,120,159,10],[157,102,116,155,10],[156,108,118,155,12],[156,107,118,152,11],[171,110,119,157,12],
[157,109,114,153,12],[157,107,118,154,11],[157,101,115,152,10],[161,112,127,158,12],[165,104,117,157,12],[155,104,116,153,10],[171,97,119,155,10],[156,107,118,156,12],
[169,107,115,148,9],[158,106,118,155,11],[157,101,116,154,11],[157,104,115,156,10],[170,101,117,156,11],[165,109,115,154,11],[154,108,118,152,11],[161,103,117,154,11],
[155,105,114,157,12],[152,107,114,154,11],[153,106,113,151,11],[154,107,113,151,11],[151,106,108,149,11],[157,104,114,155,11],[153,105,110,151,11],[165,108,112,153,11]]
const dark=0x24182aff
function straight(p,i,step,back){
 let o=blank(),hip=(back?bh:fh)[i],dy=-3,lead=step*(back?-1:1),root=96
 let lo=192,hi=0
 for(let y=174;y<184;y++)for(let x=0;x<192;x++)if(get(p,x,y)){lo=Math.min(lo,x);hi=Math.max(hi,x)}
 for(let k of [-1,1]){
  let f=k==lead,up=f?0:Math.min(12,Math.round((184-hip)*.50)+2)
  for(let y=hip-4;y<184;y++)for(let x=k<0?lo-8:root;x<(k<0?root:hi+9);x++){
   let prog=Math.max(0,(y-hip)/(184-hip)),dx=Math.round(k*prog*(f?2:-2))
   let v=get(p,x,Math.max(hip,y))
   put(o,x+dx,y-up,tone(v,f?1:.77))
  }
 }
 let a0=(i==0?22:i==1?19:[6,7,8,9,11,12,13,20,21,22,28,30,31].includes(i)?26:23)
 let start=back?116:114,end=Math.min(hip+1,157)
 for(let y=0;y<hip;y++)for(let x=0;x<192;x++){
  let k=x<96?-1:1,v=get(p,x,y),arm=(k!=lead)!=back,t=Math.max(0,Math.min(1,(y-start)/(end-start)))
  if(arm&&y>start&&y<end&&Math.abs(x-95.5)>a0&&![16,29].includes(i)){
   let lift=Math.round(7*t*t),off=Math.round(4*t)
   if(v&&Math.abs(x-95.5)<a0+5)put(o,x,y+dy,dark)
   put(o,x+off*k,y+dy-lift,v)
  }else put(o,x,y+dy,v)
 }
 return o
}
function profile(p,i,step,isRight){
 let o=blank(),[hip,cx,sy,ey,rad]=side[i]
 if(isRight&&i<2){cx=i==0?100:102}
 let len=184-hip,dy=2,reach=Math.min(17,Math.round(len*.32+5))
 for(let near of [false,true]){
  let front=near?step>0:step<0,dist=front?-reach:reach,up=front?0:Math.min(10,Math.floor(len*.27)),toe=front?0:.29
  let left=192,right=0
  for(let y=hip+3;y<184;y++)for(let x=50;x<142;x++)if(get(p,x,y)){left=Math.min(left,x);right=Math.max(right,x)}
  for(let y=hip-2;y<185;y++)for(let x=28;x<164;x++){
   let t=Math.max(0,Math.min(1,(y-hip)/(len-up))),bend=front?-.18:-.08
   let dx=Math.round(dist*Math.min(1,t*1.72)+bend*len*Math.sin(Math.PI*Math.min(1,t*1.72))),xx=x-dx
   let yy=y+up+Math.round(toe*(xx-96)*t)
   if(y<hip+4)yy=Math.max(hip,yy)
   let v=get(p,xx,yy)
   if(xx<left-1||xx>right+1)continue
   put(o,x,y,tone(v,near?1:.74))
  }
 }
 for(let y=0;y<hip;y++)for(let x=0;x<192;x++)put(o,x,y+dy,get(p,x,y))
 let sign=step,angle=-sign*([16,7,29,23].includes(i)?.23:.43),cs=Math.cos(angle),sn=Math.sin(angle)
 const limb=blank()
 for(let y=sy;y<=ey;y++){
  let xb=cx-rad,xe=cx+rad
  for(let x=xb;x<=xe;x++){
   let v=get(p,x,y)
   if(!v)continue
   let b=get(p,xb-4,y)||get(p,xe+3,y)||dark; if(x>xe-4)b=dark
   if(y>sy+6)put(o,x,y+dy,b)
   if((x==xb||x==xe||y==ey)&&((v>>16)&255)>70)v=dark
   put(limb,x,y,v)
  }
 }
 for(let y=sy-8;y<=ey+9;y++)for(let x=cx-49;x<=cx+49;x++){
  let X=Math.round(cx+cs*(x-cx)+sn*(y-sy)),Y=Math.round(sy-sn*(x-cx)+cs*(y-sy))
  put(o,x,y+dy,get(limb,X,Y))
 }
 return o
}
let guide=blank(8*192,4*192),all=blank(8*144,8*144)
for(let i=0;i<32;i++){
 const id=roster[i][0],sheet=blank(576,768),loop=blank(768,768)
 for(let d=0;d<4;d++){
 let rt=d==2,p=PNG.sync.read(fs.readFileSync('raw/'+i+'-'+(rt&&i>=2?1:d)+'.png'))
 if(rt&&i<2)p=flip(p)
 for(let [f,step] of [0,1,-1].entries()){
  let a=f?d==0||d==3?straight(p,i,step,d==3):profile(p,i,step,rt):p
  if(rt)a=flip(a)
  let bottom=0;for(let y=191;y>0&&!bottom;y--)for(let x=0;x<192;x++)if(get(a,x,y)){bottom=y;break}
  if(bottom!==183){const aligned=blank();let offset=183-bottom;PNG.bitblt(a,aligned,0,Math.max(-offset,0),192,192-Math.abs(offset),0,Math.max(offset,0));a=aligned}
  PNG.bitblt(a,sheet,0,0,192,192,192*f,192*d)
  if(i<2)PNG.bitblt(a,guide,0,0,192,192,192*(4*i+f),192*d)
  if(f==1&&d<2)PNG.bitblt(a,all,24,24,144,144,144*(i%4*2+d),144*(i>>2))
  for(let col of f==0?[0,2]:f==1?[1]:[3])PNG.bitblt(a,loop,0,0,192,192,192*col,192*d)
 }
 }
 for(let [dir,b] of [['sheets',sheet],['loop4',loop]])fs.writeFileSync(dir+'/'+id+'.png',PNG.sync.write(b))
}
for(let [n,p] of [['heroes',guide],['all',all]])fs.writeFileSync('qa/'+n+'.png',PNG.sync.write(p))
