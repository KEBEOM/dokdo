const {PNG}=require('pngjs'),fs=require('fs'),M=require('../manifest.json'),A=require('../autotile.js'),atlas=require('../usan/atlas.json');
const cache={},load=p=>cache[p]??=PNG.sync.read(fs.readFileSync(p)),save=(p,img)=>fs.writeFileSync(p,PNG.sync.write(img)),newImg=(width,height)=>new PNG({width,height});
const read=(im,x,y)=>im.data.readUInt32BE((y*im.width+x)*4);
function set(i,x,y,p){if(x>=0&&y>=0&&x<i.width&&y<i.height)i.data.writeUInt32BE(p,(y*i.width+x)*4)}
function draw(out,im,x,y,sx=0,sy=0,w=im.width,h=im.height,z=1){
 for(let j=0;j<h*z;j++)for(let i=0;i<w*z;i++){let v=read(im,sx+Math.floor(i/z),sy+Math.floor(j/z));if(v&255)set(out,x+i,y+j,v)}
}
const hash=(x,y)=>{let k=Math.imul(x+88464,19349663)^Math.imul(y-44,73856093);k=Math.imul(k^k>>>15,0x85ebca6b);return (k^k>>>13)>>>0};
const W=13,H=19,grid=Array.from({length:H},()=>Array(W).fill('.'));
for(const [x,y,u,v] of [[4,0,4,4],[4,4,6,4],[6,4,6,12],[6,12,8,12],[8,12,8,18]])for(let j=y;j<=v;j++)for(let i=x;i<=u;i++)grid[j][i]='P';
const props=[],obj=(id,x,y)=>props.push({id,x:Math.round(x*64),y:Math.round(y*64)});
for(let i=0;i<2;i++)for(let y of [-.1,1.3,2.7,4.3,6.1,8.0,11.6,13.3,15.1,16.6,18.4,20]){
 let x=.2+hash(i,y*10)%90/100;obj('tree-broadleaf',i?W-x:x,y)}
for(let p of [[1.9,1.4],[2,3],[1.7,7.5],[2.8,7.9],[1.9,11.3],[2.7,12],[2.4,16.2],[2.2,18.4],[7.4,1.6],[9,1],[10.8,2.5],[11.5,5.8],[10.3,7.7],[11.3,11.2],[11,12.7],[10.8,16.5],[10.1,18.1],[4.1,19.3]])obj('tree-broadleaf',...p);
for(const p of [[2.7,3],[2.2,6.7],[3.8,7.8],[6.2,1.8],[8.5,2.5],[10.6,3.1],[10.2,6],[11.3,7.9],[3.5,11.4],[2,12.5],[3.5,16],[5.2,18.6],[11,11.8],[11.1,15.6],[9.7,16.8]])obj('shrub',...p)
for(let p of [[3.1,1.5],[9.5,2.5],[2.4,5.7],[4.5,7.9],[11,4],[8.3,7.7],[2.2,12.8],[3.9,16.6],[10,11.4],[10.1,15.5],[6.6,18.8]])obj('flowers-yellow',...p)
for(let p of [[3.2,6.9],[9.4,6.8],[8.2,2],[3.8,11.1],[11.2,14.5],[3.2,18.6]])obj('boulder',...p)
for(let p of [[5.5,3.6],[8.1,4.4],[10.8,5.2],[4.4,6.7],[9.2,7.8],[8.1,11.2],[4.7,11.8],[5.7,14.9],[6.8,17.5],[10.9,18.9],[3.3,13.5]])obj('coastal-aster-a',...p)
for(let j=0;j<111;j++){
 let x=1+(hash(j,13)%110)/10,y=(hash(37,j)%190)/10;
 if((y>8&&y<10.6)||grid[Math.floor(y)]?.[Math.floor(x)]==='P'||props.some(o=>Math.hypot(o.x/64-x,o.y/64-y)<.65))continue
 obj(['coastal-grass-a','coastal-grass-b','coastal-shrub','coastal-sedum-a'][j%4],x,y)
}
for(let [x,y] of [[2,3],[2,4],[2,5],[3,5],[7,2],[8,2],[9,2],[8,3],[9,3],[9,4],[10,4],[3,12],[4,12],[4,13],[5,13],[3,14],[4,14],[9,13],[10,13],[10,14],[5,16],[5,17],[6,16]])grid[y][x]='T';
const mons=[[28,8.6,3.6],[27,2.6,4.7],[92,9.7,5.5],[29,4,14.4],[29,5.3,13.9],[93,9.5,14.6],[26,5.9,17.1]];
const hero=[6.5,7.85];
for(let i=props.length-1;i>=0;i--){
 let {x,y,id}=props[i];if(mons.some(([n,u,v])=>Math.abs(x/64-u)<.86&&Math.abs(y/64-v)<.78))props.splice(i,1)
}
const src=(k,s)=>load(M.assets[k].season_files[s]);
for(const s of M.seasons){
 let d='terrain/'+s;fs.mkdirSync(d,{recursive:true});
 let tile=(k,i)=>load('tiles/'+s+'/individual/'+k+'-'+'abcd'[i%4]+'.png')
 let sheet=newImg(512,384),tex=tile('dirt',0);
 for(let [mask,index] of Object.entries(M.pathOverlay.mask_to_index)){
  const n=mask&1,e=mask&2,b=mask&4,w=mask&8;
  for(let y=0;y<64;y+=2)for(let x=0;x<64;x+=2){
   let xx=x<32?x:62-x,yy=y<32?y:62-y,vert=y<32?n:b,hor=x<32?w:e,diag=mask&(y<32?(x<32?128:16):(x<32?64:32));
   let edge=vert&&hor?(diag?99:Math.hypot(xx,yy)-11):vert?xx-7:hor?yy-7:21-Math.hypot(Math.max(0,28-xx),Math.max(0,28-yy));
   const k=hash(xx>>2,yy>>2);edge+=(k%5)-2;
   if(edge<0)continue;
   let p=edge<=2?0xc48651ff:edge<=5?0xe9ae6aff:edge<=7?0xffdf9dff:read(tex,x,y);
   if(edge>8&&k%67===1)p=0xeeb57aff;
   for(let j=0;j<2;j++)for(let i=0;i<2;i++)set(sheet,index%8*64+x+i,Math.floor(index/8)*64+y+j,p)
  }
 }
 save(d+'/path.png',sheet);
 // At native size the 128px outer frames contain 4px padding. Hide seams with actual neighbouring cliff pixels.
 for(let name of ['stairs-north','ramp-north','grass-ledge-middle']){
  let base=src('grass-ledge-middle',s),center=src(name,s),piece=newImg(128,128);
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
   let xx=x<8?58+x:x>=120?50+(x-120):x;
   let v=read(base,xx,y);
   if(x>7&&x<120){let p=read(center,x,y);if(p&255)v=p;else if(x>34&&x<94&&name!=='grass-ledge-middle'&&y<64)v=0;}
   if(name==='grass-ledge-middle'||x<40||x>88){
    if(y<53+hash(Math.floor(x/4),8)%8)v=0;
   }else if(name==='stairs-north'&&y<51)v=0;
   set(piece,x,y,v)
  }
  save(d+'/'+name+'.png',piece)
 }
 let o=newImg(64*W,64*H)
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  let h=hash(i,j),grass=tile('grass',h);draw(o,grass,i*64,j*64);
  if(grid[j][i]==='T'){
   let t=tile('tall-grass',h);
   for(let y=0;y<64;y+=2)for(let x=0;x<64;x+=2){
    const near=(dx,dy)=>grid[j+dy]?.[i+dx]==='T'
    let edge=Math.min(near(-1,0)?90:x,near(1,0)?90:62-x,near(0,-1)?90:y,near(0,1)?90:62-y);
    if(edge>hash(x>>2,y>>2)%10)draw(o,t,i*64+x,j*64+y,x,y,2,2)
   }
  }
  if(grid[j][i]==='P'){
   let mask=A.neighborMask(grid,i,j,'P')|(j===0?1:j===H-1?4:0),id=M.pathOverlay.raw_mask_to_index[mask];
   draw(o,sheet,i*64,j*64,id%8*64,Math.floor(id/8)*64,64,64)
  }
 }
 for(let i=-3;i<=3;i++)if(i)draw(o,load(d+'/grass-ledge-middle.png'),352+i*128,516)
 draw(o,load(d+'/stairs-north.png'),352,516)
 let scene=props.map(p=>({...p}));scene.push({id:'explorer-girl',x:416,y:Math.round(hero[1]*64)})
 for(let [num,x,y] of mons)scene.push({num,x:Math.round(x*64),y:Math.round(y*64)})
 for(let a of scene.sort((p,q)=>p.y-q.y)){
  if(a.num){let [x,y,w,h]=atlas.frames[String(a.num).padStart(3,'0')];draw(o,load('usan/dots.png'),a.x-w,a.y-h*2,x,y,w,h,2);continue}
  let m=M.assets[a.id];draw(o,src(a.id,s),a.x-m.pivot[0],a.y-m.pivot[1],0,0,...m.frame_size)
 }
 save('qa/'+s+'.png',o)
}
fs.writeFileSync('terrain/example.json',JSON.stringify({width:W,height:H,tile:64,zone:5,time:'day',path:'P',grass:'.',tallGrass:'T',cells:grid.map(r=>r.join('')),props,stairs:{left:352,top:516,width:128,height:128,travelColumn:6,rows:[8,9],groundY:640,blockOtherColumnsAtRow:9},monstersTileFeet:mons,heroTileFeet:hero},null,2))
