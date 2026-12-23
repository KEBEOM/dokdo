// Horizontal and vertical path boundaries come from the same graph as movement.
module.exports=function ground(id,g,at,rand,box){
 const ring=['#95d8ae','#8ed3a4','#89cea0'],green=['nari','albong','seongin','spring','seokpo','terrace','well','jukdo'].includes(id)
 const lawn=green?'#99d970':'#74d6a0',grass=green?'#7fbc62':'#6eb790',lime=green?'#c5eb89':'#a5df9d'
 const land=t=>!!t&&'gtuf'.includes(t),dirt=t=>t==='a',sea=t=>t==='w'
 for(let j=0;j<16;j++)for(let i=0;i<24;i++){
  const x=i*16,y=j*16,t=at(i,j)
  box(x,y,16,16,lawn)
  if(land(t)){
   let n=rand(3),a=x+rand(10),b=y+rand(11)
   if(n===0){box(a,b+1,2,2,grass);box(a+3,b,1,2,grass);box(a+2,b+2,1,1,grass);box(a+1,b,1,1,lime)}
   if(n===2){
     let u=x+4+(i*17+j)%7,v=y+5+((i+j)*5)%6
     box(u-2,v,6,2,grass);box(u-2,v-2,1,2,grass);box(u,v-3,2,4,grass);box(u+3,v-2,1,3,grass);box(u,v-3,1,2,lime);box(u+4,v-3,1,2,lime)
   }
   if(n===1){box(a,b,2,2,lime);box(a+4,b+3,1,1,lime)}
   if(t==='f')for(let k=0;k<22;k++){let u=x+rand(14),v=y+rand(14);box(u,v,2,2,grass);box(u+1,v-1,2,1,lime)}
  }
  if(t==='w'){
   let d=4;for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)if(at(i+a,j+b)&&at(i+a,j+b)!=='w')d=Math.min(d,Math.abs(a)+Math.abs(b))
   const col=['','#4cc2d2','#25adcc','#2889c9','#336ac1'][d]
   box(x,y,16,16,col)
   for(let k=0;k<2;k++){
    let x0=x+((j*5+k*7)%9)+rand(3),y0=y+k*8+2+rand(3)
    let color=rand(5)?'#8ce0eb80':'#d7f7f2'
    box(x0,y0+1,7,2,'#1a78b158');box(x0,y0,2,1,color);box(x0+2,y0-1,3,1,color);box(x0+5,y0,2,1,color)
   }
  }
  if(t==='a'){
   box(x,y,16,16,'#f9d99c')
   for(let n=0;n<5;n++){let a=x+rand(14),b=y+rand(15);box(a,b,1+rand(2),1,rand(3)?'#eec889':'#ffe2ac')}
   if(rand(4)===1){let a=x+rand(10)+1,b=y+rand(8)+3;box(a,b,2,2,'#dfb67e');box(a+4,b+2,1,1,'#d8ac79');box(a,b,2,1,'#fff0bb')}
  }
  if(t==='a'&&((i*13+j*3)%5===0)){
    box(x+3,y+4,4,1,'#ffe9b4');box(x+8,y+8,2,2,'#e9bd81');box(x+11,y+9,2,1,'#e1b784');box(x+9,y+7,1,1,'#fff5c8')
  }
  if(t==='p'){
   let docks=['dodong','jeodong','market','stalls'].includes(id)
   box(x,y,16,16,docks?'#a3b3c1':'#b7b8a7')
   box(x+1,y,15,15,docks?'#dae1e9':'#e5e2cd');box(x+2,y+1,14,14,docks?'#c7d1d8':'#d8d7c4')
   box(x+2,y+2,13,12,docks?'#b7c7dc':'#d4d2bf')
   for(let k=0;k<2;k++)box(x+3+rand(10),y+3+rand(9),2,1,'#f0ffff28')
  }
  if(t==='r'){box(x,y,16,16,'#9495a1');if(j===10||j===7)box(x+2,y+6,11,2,'#fff1b8')}
  if(t==='b'){
   box(x,y,16,16,'#885937')
   for(let k=0;k<16;k+=4){box(x,y+k,16,3,'#c88a4e');box(x,y+k,16,1,'#f3bc72');box(x+rand(8),y+k+2,6,1,'#b37545')}
   for(let a of [0,15])box(x+a,y,1,16,'#754930')
  }
  if(t==='s'){
   box(x,y,16,16,'#726458')
   for(let k=0;k<16;k+=4){box(x,y+k,16,2,'#dfccad');box(x,y+k,16,1,'#fff2cc');box(x,y+k+2,16,1,'#aa9279')}
   for(let a of [0,15])if(at(i+(a?1:-1),j)!=='s'){let b=x+(a?13:0);box(b,y,3,16,'#695852');box(b+1,y,1,16,'#ffe7b7')}
  }
  if(t==='c'){
   let seaCliff=['haengnam','loop','daepung','taehalight'].includes(id)
   let p=seaCliff?['#454455','#646273','#85808a','#a89e99','#c3bdb0']:['#764439','#9f6044','#bc8056','#d89e6a','#f3c28d']
   box(x,y,16,16,p[0])
   for(let a of [0,8]){
    const b=x+a,h=9+rand(4)
    box(b,y,8,14,p[1]);box(b+1,y,7,h+1,p[2]);box(b+1,y+1,4,h-2,p[3]);box(b+2,y+1,3,3,p[4]);box(b+1,y+h+1,5,2,p[1]);box(b,y+15,7,1,p[1])
   }
   if(at(i,j-1)!=='c'){box(x,y,16,3,p[4]);box(x,y,16,1,grass);for(let k=0;k<16;k+=3)box(x+k,y,2,rand(3)+1,lawn)}
   if(at(i,j+1)==='c')box(x,y+14,16,2,p[1])
  }
 }
 for(let j=0;j<16;j++)for(let i=0;i<24;i++){
  let x=i*16,y=j*16,t=at(i,j)
  if(t==='w'&&at(i,j-1)&&!sea(at(i,j-1))){
   box(x,y,16,7,'#315676');box(x,y,16,1,'#eff5df');box(x,y+1,16,1,'#a9a095')
   for(let k of [0,8]){box(x+k,y+2,7,3,'#757787');box(x+k,y+2,6,1,'#9ea0a6')}
   for(let k=0;k<16;k+=4)box(x+k,y+7+rand(2),3,1,'#b7f6f7')
  }
  if(t!=='p'&&t!=='a')continue
  for(let [u,v]of [[0,1],[0,-1],[1,0],[-1,0]]){
   const n=at(i+u,j+v);if(!land(n))continue
   for(let k=0;k<16;k++){
    let p=x+(u?u>0?15:0:k),q=y+(v?v>0?15:0:k)
    let depth=rand(2)+(k<2&&land(at(i-(u?0:1),j-(v?0:1)))||k>13&&land(at(i+(u?0:1),j+(v?0:1)))?2:0)
    if(t==='a'){
     box(p+2*u,q+2*v,1,1,grass);box(p+3*u,q+3*v,1,1,k%3?lawn:lime)
     box(p-u*(depth+2),q-v*(depth+2),1,1,k%2?'#efc389':'#f5cd92')
    }
    for(let l=0;l<depth;l++)box(p-u*l,q-v*l,1,1,lawn)
    box(p-u*depth,q-v*depth,1,1,grass)
    box(p-u*(depth+1),q-v*(depth+1),1,1,t==='a'?'#ddba7f':'#a6b7b0')
   }
  }
 }
}
