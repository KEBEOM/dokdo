// 48-cell pixel animation. All geometry uses integer pixel spans; no raster interpolation.
const {PNG}=require("pngjs"),fs=require("fs");
const ink="211e30",skin="ffdbad",sd="e99970",sh="bc6554",shine="fff9dc",black="171928",brown="78402e",tan="b26538",gold="ffbf36",orange="f97525",rust="b83e20",white="fff8ea",grey="b8bad2",navy="373450";
function frame(who,win,dir,step){
 let a=Array.from({length:48},()=>Array(48).fill(null)),girl=who===0,boy=who===1,doc=who===2,side=dir===1||dir===2,back=dir===3;
 let offset=0;
 const pt=(x,y,c)=>{if(a[y+offset]&&x>=0&&x<48)a[y+offset][x]=c};
 const bar=(x,y,w,h,c)=>{for(let i=0;i<h;i++)for(let j=0;j<w;j++)pt(x+j,y+i,c)};
 const oval=(x,y,w,h,c)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(((i+.5-w/2)/(w/2))**2+((j+.5-h/2)/(h/2))**2<=1)pt(x+i,y+j,c)};
 const line=(x,y,u,v,c)=>{let n=Math.max(1,Math.abs(x-u),Math.abs(y-v));for(let i=0;i<=n;i++)pt(Math.round(x+(u-x)*i/n),Math.round(y+(v-y)*i/n),c)};
 function poly(c,...P){for(let y=0;y<48;y++){let cuts=[];for(let j=0;j<P.length;j+=2){let x=P[j],b=P[j+1],u=P[(j+2)%P.length],v=P[(j+3)%P.length];if((b<=y&&v>y)||(v<=y&&b>y))cuts.push(x+(u-x)*(y-b)/(v-b))}cuts.sort((a,b)=>a-b);for(let i=0;i<cuts.length;i+=2)for(let x=Math.ceil(cuts[i]);x<=cuts[i+1];x++)pt(x,y,c)}for(let i=0;i<P.length;i+=2)line(P[i],P[i+1],P[(i+2)%P.length],P[(i+3)%P.length],c)}
 const boot=boy?gold:doc?"8d5139":"585886",pants=girl?"265468":doc?"493637":"514354",pHi=girl?"42818b":doc?"705147":"766367";
 const coat=girl?white:boy?orange:win?"e5ae73":white,cs=girl?"e9b483":boy?rust:win?"ad6045":grey,sc=girl?"e74e2a":boy?"18747c":"3366a4";
 function leg(x,dx,dy,far){
  let y=44+dy,f=x+dx;
  poly(ink,x-3,34,x+3,34,f+3,y,f+2,y+1,f-2,y+1,f-3,y);
  poly(pants,x-2,35,x+2,35,f+2,y-2,f-2,y-2);
  if(!far)line(x-1,37,f-1,y-3,pHi);
  let l=f-3-(side?1:0);bar(l,y-3,7,4,ink);bar(l-1,y-2,8,3,ink);
  bar(l,y-2,6,2,far?navy:boot);bar(l+1,y-3,4,1,far?navy:boot);
  if(!far){bar(l+1,y-2,3,1,doc?"da9561":shine);bar(l,y-1,6,1,boy?"e47b21":doc?brown:"343450")}
 }
 if(side){let d=step===0?0:5;if(step===2)d=-d;leg(24,d,step===1?-2:-1,true);leg(23,-d,step===2?0:1,false)}
 else{leg(20,0,step===2?0:1,false);leg(27,0,step===1?0:1,false)}
 offset=step?1:0;
 const L=side?18:17,R=side?29:30;
 poly(ink,L+2,24,R-2,24,R,30,R,36,L,36,L,30);
 bar(L+1,27,R-L-1,8,cs);bar(L+2,26,R-L-4,8,coat);
 if(!doc){bar(L+1,33,R-L-1,2,boy?rust:orange);bar(L+2,33,R-L-4,1,boy?"ff9e34":orange)}
 else{bar(L,32,R-L+1,7,ink);bar(L+1,31,R-L-1,7,cs);bar(L+2,31,R-L-4,6,coat);if(!back&&!side){bar(22,26,4,13,navy);bar(23,28,2,5,"6193ba");line(19,27,22,34,cs);line(28,27,25,34,cs);bar(18,34,3,1,cs)}}
 if(boy&&!back&&!side){bar(21,27,1,3,shine);bar(26,27,1,3,shine);bar(23,26,1,9,rust);bar(24,27,1,7,"ffbf59");bar(19,31,2,1,"ffc253");bar(26,31,2,1,"ffc253")}
 if(win){bar(L+1,30,R-L-1,1,cs);bar(L+1,33,R-L-1,1,cs)}
 function bag(x,y,w,h){
  let b=boy?"495432":brown,d=boy?"859640":tan;
  bar(x+1,y,w-2,h,ink);bar(x,y+1,w,h-2,ink);bar(x+1,y+2,w-2,h-4,b);bar(x+1,y+1,w-2,3,d);bar(x+2,y+1,w-5,1,boy?"c9d55c":"e9a055");bar(x+1,y+4,w-2,1,ink);bar(x+(w>>1)-1,y+4,2,2,gold);if(h>9)bar(x+2,y+7,w-4,2,d)
 }
 if(boy){if(back)bag(17,25,14,12);else if(side)bag(27,25,7,11);else for(let x of [18,28]){bar(x,25,2,6,brown);bar(x,26,1,4,"96a045")}}
 if(girl){for(let i=0;i<11;i++){let x=side?21+Math.floor(i*.65):back?18+i:27-i;bar(x,25+i,3,1,ink);pt(x+1,25+i,tan)}if(side)bag(26,29,8,8);else if(back)bag(24,30,9,7);else bag(14,31,6,6)}
 function arm(x,dx,dy){
  let u=x+dx,y=34+dy;
  poly(ink,x-2,26,x+2,26,u+3,y-1,u+2,y+2,u-2,y+2,u-3,y-1);
  poly(cs,x-1,27,x+1,27,u+2,y-1,u-2,y-1);line(x,27,u-1,y-2,coat);line(x+1,28,u,y-2,coat);
  bar(u-2,y-2,5,2,girl?orange:doc?cs:rust);bar(u-1,y,3,2,win?sc:sd);bar(u-1,y,2,1,win?navy:skin)
 }
 if(side)arm(23,step===1?4:step===2?-4:0,step?-2:0);else{arm(16,-1,step===1?-2:0);arm(31,1,step===2?-2:0)}
 if(win){bar(16,24,16,3,ink);bar(17,24,14,2,sc);bar(19,26,10,2,sc);bar(19,25,7,1,girl?"ff9662":boy?"63beb0":"75bce5");bar(side?27:26,26,3,5,sc)}
 else if(!back&&!side&&!doc){bar(21,24,6,2,sd);bar(22,26,4,1,cs)}
 // Head and fringe are identical on all three stride poses.
 offset+=doc?-1:0;
 let h0=girl?"252338":boy?"322531":"817890",h1=girl?"343756":boy?"49313a":"b3aabe",h2=girl?"494d74":boy?"634447":"dedee9",h3=girl?"696991":boy?"865951":"fffdf1";
 oval(11,4,26,20,h0);oval(12,3,24,18,h1);oval(14,3,19,13,h2);
 if(girl){oval(9,11,30,14,h0);oval(11,8,26,15,h1);oval(12,5,23,13,h2)}
 if(boy){poly(h1,11,13,9,12,12,8,12,6,16,6,20,3,25,3,30,2,29,5,33,5,36,9,38,12,35,13,36,17,32,16,17,17,11,19);poly(h2,12,10,17,7,22,4,25,5,28,4,26,7,32,7,34,11,29,9,24,10,21,9,16,12)}
 if(back){oval(13,6,22,15,h1);oval(15,5,17,10,h2);bar(17,8,5,1,h3);if(girl){bar(13,15,2,5,h2);bar(30,16,2,4,h2);bar(23,18,1,4,h0)}else{for(let x of [15,20,25,30])poly(h0,x,18,x+3,22,x+2,19)}}
 else{
  let left=side?11:14,w=side?15:20;
  oval(left,9,w,17,ink);oval(left+1,10,w-2,15,sd);oval(left+1,11,w-3,13,skin);
  if(side){oval(23,15,5,7,ink);oval(23,16,4,5,sd);bar(23,17,2,2,skin)}
  else if(!girl){for(let x of [12,31]){oval(x,15,5,6,ink);oval(x+1,16,3,4,sd);bar(x+1,17,2,1,skin)}}
  function eye(x){bar(x,16,2,5,black);bar(x,20,2,1,doc?brown:"523441");pt(x,16,shine);if(girl)pt(x-1,16,black)}
  if(doc){
   for(let x of side?[15]:[19,28]){bar(x-3,16,7,4,navy);bar(x-2,15,5,6,navy);bar(x-2,16,5,4,"ffebce");bar(x,17,1,3,ink);bar(x-2,16,2,1,white);bar(x-2,13,5,1,h0)}
   bar(side?18:22,17,side?6:3,1,navy);bar(side?13:22,22,3,1,brown)
  }else {if(side){eye(15);bar(17,21,3,1,sd)}else{eye(18);eye(28);bar(16,21,3,1,sd);bar(29,21,3,1,sd);bar(23,22,2,1,sh)}}
  if(side){poly(h0,11,14,15,8,24,8,30,11,26,15,22,16,21,20,19,18,19,13,16,14,16,12);poly(h1,11,13,14,7,26,6,29,11,21,14,20,17,20,11,17,13,17,10);if(girl)oval(26,11,10,11,h1)}
  else if(girl){
   poly(h0,13,10,34,10,34,21,32,23,31,14,26,14,25,12,25,15,20,15,19,12,19,14,16,14,16,21,14,22);
   poly(h2,13,10,17,6,30,6,34,10,32,13,27,13,25,10,24,13,21,13,19,10,18,13,15,13);
   bar(12,16,1,4,h2);bar(34,15,1,5,h2)
  }else if(boy){
   poly(h0,12,11,17,9,33,10,33,18,31,16,29,12,26,14,26,12,21,15,21,12,17,14,17,12,14,17);
   poly(h1,12,11,18,8,31,9,33,13,30,11,28,10,27,12,26,10,23,13,22,10,19,12,19,10,14,14)
  }else{poly(h0,12,12,16,8,31,7,35,13,32,15,27,10,25,10,22,13,17,13,15,16);poly(h2,12,12,16,6,30,6,34,12,31,13,27,9,25,8,21,12,17,11,14,14)}
  bar(17,7,4,1,h3);bar(16,8,2,1,h3);bar(23,7,2,1,h3);
 }
 if(girl&&(!back&&dir!==1)){let x=side?31:13,y=13;oval(x-3,y-3,7,7,h0);bar(x-1,y-2,3,5,orange);bar(x-2,y-1,5,3,gold);bar(x-1,y-2,2,2,shine);pt(x,y,brown)}
 // Uniform 1-pixel outside contour.
 let out=new PNG({width:48,height:48});for(let y=0;y<48;y++)for(let x=0;x<48;x++){
 let c=a[y][x];if(!c&&[a[y-1]?.[x],a[y+1]?.[x],a[y][x-1],a[y][x+1]].some(v=>v&&v!==ink))c=ink;
 if(c)out.data.writeUInt32BE(parseInt(c+'ff',16),4*(48*y+(dir===2?47-x:x)))}
 return out
}
const names=['explorer-girl','explorer-boy','professor'];
for(let who=0;who<3;who++)for(const s of ['spring','summer','autumn','winter'])for(const scale of [1,2]){
 let size=48*scale,o=new PNG({width:3*size,height:4*size});
 for(let d=0;d<4;d++)for(let f=0;f<3;f++){
 let src=frame(who,s==='winter',d,f);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++)o.data.writeUInt32BE(src.data.readUInt32BE(4*(Math.floor(y/scale)*48+Math.floor(x/scale))),4*((d*size+y)*o.width+f*size+x))}
 let p=(scale===2?'characters':'logical48')+'/'+names[who];fs.mkdirSync(p,{recursive:true});fs.writeFileSync(p+'/'+s+'.png',PNG.sync.write(o))
}
