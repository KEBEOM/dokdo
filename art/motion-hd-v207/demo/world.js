function promenade(data,images){
 const me={id:0,x:768,y:617,d:0,step:0,moving:false},npcs=[]
 for(let [id,x,y,X,Y,v] of [[1,866,588,1076,588,67],[2,577,536,403,536,43],[3,389,430,389,610,58],[4,280,604,90,604,53],[8,1160,553,1450,553,55],[10,1320,630,1530,630,63],[12,1236,396,1000,396,52],[17,517,386,740,386,59],[19,855,394,855,394,0],[6,104,533,244,533,45]]){
 npcs.push({id,x,y,d:0,step:0,route:[[X,Y],[x,y]],target:0,speed:v,wait:id===1?1.7:id*.12})
 }
 const blocks=(x,y)=>x<24||y<215||x>1640||y>703||data.obstacles.some(([l,t,r,b])=>x+12>l&&x-12<r&&y>t&&y-16<b)
 function tick(dt,dx,dy,fast){
  const moving=dx||dy,sp=fast?152:90,dist=dt*sp/(Math.hypot(dx,dy)||1)
  if(moving)me.d=Math.abs(dx)>Math.abs(dy)?dx>0?2:1:dy>0?0:3
  let ox=me.x,oy=me.y
  const solid=(x,y)=>blocks(x,y)||npcs.some(n=>n.id!==me.id&&Math.abs(n.x-x)<34&&Math.abs(n.y-y)<21)
  if(!solid(ox+dx*dist,oy))me.x+=dx*dist
  if(!solid(me.x,oy+dy*dist))me.y+=dy*dist
  me.moving=me.x!==ox||me.y!==oy
  me.step=me.moving?me.step+dt*(fast?11:1/.14):0
  for(let n of npcs){
   n.moving=false
   if(n.id===me.id||!n.speed)continue
   if(n.wait>0){n.wait-=dt;n.d=0;continue}
   let [a,b]=n.route[n.target],X=a-n.x,Y=b-n.y,L=Math.hypot(X,Y),delta=n.speed*dt
   if(L<delta+.01){n.target^=1;n.step=0;n.wait=1.12;n.d=0;continue}
   let xx=n.x+X/L*delta,yy=n.y+Y/L*delta
   if(blocks(xx,yy)||[me,...npcs].some(q=>q!==n&&q.id!==me.id&&Math.abs(q.x-xx)<37&&Math.abs(q.y-yy)<24)||Math.abs(me.x-xx)<40&&Math.abs(me.y-yy)<26){n.target^=1;n.wait=.45;continue}
   n.d=X?X>0?2:1:Y>0?0:3;n.x=xx;n.y=yy;n.moving=true;n.step+=dt*6.4
  }
 }
 function draw(ctx,z,mark=true,override=null){
  let w=ctx.canvas.width,h=ctx.canvas.height
  const cx=Math.round(Math.max(0,Math.min(1664*z-w,me.x*z-w*.5))),cy=Math.round(Math.max(0,Math.min(1024*z-h,me.y*z-h*.61)))
  ctx.imageSmoothingEnabled=false
  ctx.drawImage(images.ground,-cx,-cy,1664*z,1024*z)
  let items=override||[me,...npcs.filter(n=>n.id!==me.id)]
  for(let p of [...data.props,...items].sort((a,b)=>a.y-b.y)){
   let x=Math.round(p.x*z)-cx,y=Math.round(p.y*z)-cy
   if(p.k){let a=images[p.k];ctx.drawImage(a,x-a.width*z/2,y-a.height*z,a.width*z,a.height*z);continue}
   let f=p.moving?[1,0,2,0][Math.floor(p.step)%4]:0
   ctx.fillStyle='#492b3948'
   for(let j=0;j<5;j++){let l=[13,18,20,18,13][j];ctx.fillRect(x-l*z,y+(-7+j*2)*z,l*z*2,2*z)}
   ctx.drawImage(images['c'+p.id],192*f,192*p.d,192,192,x-48*z,y-92*z,96*z,96*z)
   if(mark&&p===me){
    for(let [col,off] of [['#343149',2],['#ffdf62',0]]){
     ctx.fillStyle=col
     for(let j=0;j<4;j++)ctx.fillRect(x-(8-j*2)*z,y+(-101+j*2+off)*z,z*(16-j*4),z*2)
    }
   }
  }
 }
 function select(id){me.id=id;me.step=0;me.moving=false;for(let n of npcs)if(n.id!==id&&Math.abs(n.x-me.x)<40&&Math.abs(n.y-me.y)<27){let at=n.route.find(([x,y])=>Math.abs(x-me.x)>45||Math.abs(y-me.y)>32);if(at){[n.x,n.y]=at}else n.x+=65}}
 return {me,npcs,tick,draw,select,blocks}
}
