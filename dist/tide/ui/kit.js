// 독도 탐험대 • 독립 캔버스 그리기. 좌표 단위는 캔버스의 실제 픽셀.
const ink='#142d50',cream='#fffdf5',gold='#ffcf55',teal='#06617a'
function tileBox(c,x,y,w,h,r,color){
 const b=Math.ceil(r*.36)
 c.fillStyle=color
 c.fillRect(x+r,y,w-r*2,h);c.fillRect(x,y+r,w,h-r*2);c.fillRect(x+b,y+b,w-2*b,h-2*b)
}
function setFace(c,n){c.font=n+'px Galmuri,"Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif'}
function lettering(c,s,x,y,n,color=ink,align='left',max=1400){
 setFace(c,n);c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y,max)
}
function glint(c,x,y,r,fg){
 c.fillStyle=fg;c.fillRect(x-r,y-2,r*2,4);c.fillRect(x-2,y-r,4,2*r);c.fillRect(x-4,y-4,8,8)
}
function waves(c,x,y,w,color){
 c.save();c.beginPath();c.rect(x,y,w,16);c.clip()
 for(let i=0;i<w;i+=40){c.fillStyle=color;[0,0,4,8,8,8,4,0].forEach((v,j)=>c.fillRect(x+i+j*5,y+v,5,5))}
 c.restore()
}
function plaque(c,x,y,w,h,lit){
 const b=(m,t)=>tileBox(c,x+m,y+m,w-m*2,h-m*2,Math.max(4,16-m),t)
 tileBox(c,x,y+6,w,h,16,'#041f39bb')
 b(0,ink);b(4,lit?'#fff2ab':'#defaff');b(8,lit?'#b76131':'#1597a5')
 tileBox(c,x+8,y+9,w-16,h-22,8,lit?gold:'#13567b')
 c.fillStyle=lit?'#ffe583':'#285875';c.fillRect(x+18,y+10,w-36,4)
}
function drawCover(c,art,logo,options={}){
 const {alt,tall,resume,time=0}=options
 const W=tall?768:1600,H=tall?Math.max(1216,Math.round(768*options.aspect)||1366):Math.max(810,Math.min(1300,Math.round(1600*options.aspect)||900))
 if(c.canvas.width!==W||c.canvas.height!==H){c.canvas.width=W;c.canvas.height=H}
 const X=W/2,sky=alt?'#403886':'#2289ed',sea=alt?'#372858':'#114d87'
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const step=Math.floor(time*10)
 const buttons=[],wave=Math.round(Math.sin(time*1.7)*2)
 const hw=tall?454:Math.max(900,H-160)
 const top=tall?Math.round((H-hw)*.41):Math.round((H-hw)*.42)
 rect(0,0,W,H,sky)
 c.imageSmoothingEnabled=false
 if(top>0){rect(0,0,W,top+4,alt?'#41368d':'#167df6');if(tall)for(let n=0;n<19;n++)glint(c,(n*347)%W,(n*167)%top,5+(n+step)%5,'#fcffff9e')}
 if(top+hw<H)rect(0,top+hw-4,W,H-top-hw+4,sea)
 c.drawImage(art,0,top+wave-3,W,hw+6)
 if(tall||H>902){
  const end=top+hw
  for(let k=0;k<4;k++)waves(c,0,end+24+k*95,W,alt?'#503564':'#1b6899')
  rect(0,end-3,W,10,ink);rect(0,end,W,4,'#acf2eb')
 }
 for(let i=0;i<29;i++){
  const x=Math.round(W*(.29+((i*47)%101)*.0042)),y=Math.round(top+hw*((alt?.682:.613)+(i*17%43)/206))
  const a=(step+i*7)%28
  if(a<8)glint(c,x,y,3+Math.min(7,Math.abs(4-a)*2),alt?'#fff3be':'#f4ffff')
 }
 if(alt)for(let i=0;i<18;i++)if((step+i)%25<9)glint(c,(281*i+26)%W,(34*i+66)%Math.max(156,top+150),4,cream)
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
 const lw=tall?700:Math.max(685,Math.min(826,(top+300)*2.6))
 const ly=tall?Math.max(16,top-270):Math.max(16,top+18)
 c.drawImage(logo,X-lw/2,ly,lw,lw/3) // 로고는 고정(물결만 움직임)
 const y=tall?Math.round(top+hw+(H-top-hw-330)*.42):Math.min(H-238,Math.round(top+hw*(alt?.69:.655)))
 const bw=tall?594:476,bh=tall?119:89,sh=tall?98:73
 const line=(x,y,w,h,label,lit)=>{
  buttons.push([x,y,w,h])
  const band=(m,col,dy=0)=>tileBox(c,x+m,y+m+dy,w-m*2,h-m*2,Math.max(3,14-m),col)
  band(0,'#14214077',8);band(0,ink);band(4,lit?'#fff7bd':'#fff');band(8,lit?'#ba5a34':'#49779d');band(11,lit?'#ffaf36':'#acd2eb')
  tileBox(c,x+11,y+11,w-22,h-30,5,lit?'#ffe175':'#f6ffff')
  rect(x+21,y+12,w-42,5,'#ffffe3')
  lettering(c,label,x+w/2,y+h/2-3,lit?(tall?47:35):tall?33:25,ink,'center',w-36)
  if(lit){
   let p=12+Math.round(Math.sin(time*5)*4)
   for(let k=0;k<5;k++)rect(x+20+p+5*k,y+h/2-18+k*3,5,32-k*6,'#bf482f')
   glint(c,x+w-43,y+h/2-3,12,'#c16b25')
  }
 }
 line(X-bw/2,y,bw,bh,resume?'탐험 계속하기':'탐험 시작',true)
 line(X-bw/2,y+bh+15,bw/2-7,sh,'대원 선택',false)
 line(X+7,y+bh+15,bw/2-7,sh,'이용 방법',false)
 let ch=tall?[239,y+bh+sh+50,290,73]:[W-199,25,171,54]
 buttons.push(ch);tileBox(c,...ch,9,'#152747c9')
 lettering(c,alt?'낮 풍경':'노을 풍경',ch[0]+ch[2]/2,ch[1]+ch[3]/2-1,tall?30:22,cream,'center',ch[2]-12)
 // v3.04 이어 하기 기록이 있으면 ‘새로 시작’(다섯째 단추)
 if(resume){
  const nw=tall?[239,ch[1]+ch[3]+14,290,73]:[28,25,171,54]
  buttons.push(nw);tileBox(c,...nw,9,'#152747c9')
  lettering(c,'↺  새로 시작',nw[0]+nw[2]/2,nw[1]+nw[3]/2-1,tall?30:22,cream,'center',nw[2]-12)
 }
 return buttons
}
function beacon(c,x,y,s){
 const rows=[
 '         YY         ',
 '         YY         ',
 '        BBBB        ',
 '       BRRRRB       ',
 '      BRRRRROBB     ',
 '     BBBBBBBBBB     ',
 '      BYWBYWB       ',
 '      BYYBYYB       ',
 '    BBBBBBBBBBB     ',
 '    BWWWWWWWCCB     ',
 '    BBBBBBBBBBB     ',
 '      BWWWWCB       ',
 '      BWWBWCB       ',
 '      BRRRROB       ',
 '     BRRRRROOB      ',
 '     BWWWWWCCB      ',
 '     BWWBBWWCB      ',
 '     BWWBBWWCB      ',
 '   BBBBBBBBBBBBB    ',
 '  BAAAAAAABBBBBBBB  ']
 const col={B:ink,C:'#acd7e2',Y:gold,W:'#fffef2',R:'#eb5036',O:'#b83620',A:teal}
 rows.forEach((row,j)=>[...row].forEach((z,i)=>{if(col[z]){c.fillStyle=col[z];c.fillRect(x+i*s,y+j*s,s,s)}}))
 glint(c,x+s*17,y+s*4,8,cream);glint(c,x+s*2,y+s*8,6,cream)
}
function textRows(c,s,max){
 const out=[];let t=''
 for(let word of s.split(' ')){
  if(t && c.measureText(t+' '+word).width>max){out.push(t);t=''}
  if(t)t+=' '
  for(const ch of word){if(c.measureText(t+ch).width>max){out.push(t);t=''}t+=ch}
 }
 if(t)out.push(t);return out
}
const quietText=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
function seaPanel(c,x,y,w,h){
 const band=(m,col)=>tileBox(c,x+m,y+m,w-2*m,h-2*m,Math.max(2,16-m),col)
 tileBox(c,x,y+7,w,h,18,'#14133683')
 band(0,'#282546');band(4,'#fffbe6');band(8,'#4a6a9a');band(12,'#283654');band(15,'#bfdef2');band(22,'#fffefa')
 for(let i=0;i<4;i++){
  let u=x+(i%2?w-20:8),v=y+(i<2?8:h-20)
  c.fillStyle='#252b50';c.fillRect(u-2,v-2,16,16);c.fillStyle=gold;c.fillRect(u,v,12,12);c.fillStyle=cream;c.fillRect(u,v,6,6)
 }
}
function drawCard(c,o){
 const tall=o.tall,W=tall?676:1096,x=tall?36:42,n=tall?32:35,step=n+13
 const face=o.portrait,margin=face&&!tall?153:0
 setFace(c,n);const rows=textRows(c,o.text,W-x*2-12-margin),H=134+Math.max(2,rows.length)*step
 if(c.canvas.width!==W*2||c.canvas.height!==H*2){c.canvas.width=W*2;c.canvas.height=H*2}
 c.clearRect(0,0,W*2,H*2);c.save();c.scale(2,2)
 seaPanel(c,0,29,W,H-38)
 setFace(c,26)
 const tab=tall&&face?107:32,width=Math.min(W*.58,Math.max(151,c.measureText(o.name).width+62))
 tileBox(c,tab,0,width,56,10,'#292645');tileBox(c,tab+4,4,width-8,48,6,'#8fedd8');tileBox(c,tab+7,8,width-14,44,5,'#157e78')
 if(face){
  const s=tall?73:144,u=tall?31:36,v=tall?-1:Math.round((H-s)/2+10)
  if(!tall){
   tileBox(c,u,v,s,s,9,'#43597b');tileBox(c,u+3,v+3,s-6,s-6,7,'#c3ece4')
   for(let i=0;i<4;i++)waves(c,u+4,v+22+i*30,s-8,'#ade4d8')
  }
  c.imageSmoothingEnabled=true;c.drawImage(face,0,0,192,192,u,v,s,s)
 }
 lettering(c,o.name,tab+width/2,28,26,cream,'center',width-30)
 let rem=o.shown??Infinity
 rows.forEach((row,i)=>{lettering(c,row.slice(0,Math.max(0,rem)),x+margin,90+i*step,n,'#282640');rem-=row.length})
 lettering(c,o.meta,x+margin,H-51,tall?19:20,'#557590','left',W*.48)
 lettering(c,o.shown<o.text.length?'바로 보기':o.action,W-82,H-51,23,teal,'right',W*.29)
 for(let i=0;i<5;i++){c.fillStyle='#e05141';c.fillRect(W-67+i*3,H-59+i*4+(o.bob||0),27-i*6,4)}
 tileBox(c,W-82,10,51,46,8,'#282546');tileBox(c,W-78,14,43,38,6,'#dc5253');lettering(c,'×',W-56,31,29,'#ffffff','center')
 c.restore()
 return {width:W,height:H,lines:rows,close:[W-91,0,84,72],action:[Math.round(W*.66),H-84,Math.round(W*.34-18),64]}
}
