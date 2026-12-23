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
 const alt=options.alt,tall=options.tall, W=tall?768:1600,H=tall?1280:900
 if(c.canvas.width!==W)c.canvas.width=W
 if(c.canvas.height!==H)c.canvas.height=H
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='medium'
 if(tall){
  c.fillStyle='#073154';c.fillRect(0,0,W,H)
  const width=alt?1120:768,top=alt?277:365,ht=Math.round(width*art.height/art.width)
  titleTide(c,art,W-width,top,width,ht,alt,options.time||0)
  for(let y of [top-7,top+ht]){c.fillStyle='#4ac9c2';c.fillRect(0,y,W,7);c.fillStyle='#fff6cc';c.fillRect(0,y+2,W,2)}
  c.drawImage(logo,45,alt?20:70,678,226)
  waves(c,0,1232,242,'#1c6981');waves(c,526,1232,242,'#1c6981')
 }else{
  titleTide(c,art,0,0,W,H,alt,options.time||0)
  if(alt)c.drawImage(logo,33,360,594,198);else c.drawImage(logo,383,27,834,278)
 }
 if(!tall&&!alt){
  const cx=800,cy=549
  tileBox(c,cx-162,cy-22,324,46,10,'#062b4ee6')
  lettering(c,'우산몬 관찰 여행',cx,cy-2,25,'#fff9de','center')
  glint(c,cx-128,cy,8,gold);glint(c,cx+128,cy,8,gold)
 }else if(tall&&!alt)lettering(c,'우산몬 관찰 여행',384,317,28,cream,'center')
 const action=tall?[[92,alt?930:846,584,121],[92,alt?1067:990,282,106],[394,alt?1067:990,282,106]]:alt?[[112,573,440,85],[112,674,212,72],[340,674,212,72]]:[[580,588,440,91],[580,694,212,76],[808,694,212,76]]
 action.forEach(([x,y,w,h],i)=>{
  const main=!i,label=[options.resume?'탐험 계속하기':'탐험 시작','대원 선택','이용 방법'][i]
  plaque(c,x,y,w,h,main)
  lettering(c,label,x+w/2,y+h/2-4,(main?36:26)*(tall?1.3:1),main?ink:cream,'center',w-48)
  if(main){glint(c,x+41,y+h/2,10,'#b75910');glint(c,x+w-41,y+h/2,10,'#b75910')}
 })
 // v3.04 ‘그림 바꾸기’ 대신, 이어 하기 기록이 있을 때만 ‘새로 시작’
 const change=tall?[252,1192,264,82]:[1198,24,176,58], [x,y,w,h]=change
 if(options.resume){
  tileBox(c,x,y,w,h,11,'#053055db')
  lettering(c,'↺  새로 시작',x+w/2,y+h/2-2,tall?30:22,cream,'center',w-18)
 }
 return [...action,change]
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
 const band=(m,col)=>tileBox(c,x+m,y+m,w-2*m,h-2*m,Math.max(2,18-m),col)
 tileBox(c,x,y+7,w,h,18,'#0318308f')
 band(0,ink);band(4,'#80e2ed');band(7,'#228eba');band(12,ink);band(15,'#c3f1f5');band(21,'#fffefa')
 for(let k=30;k<w-25;k+=16){
  c.fillStyle='#d9ffff';c.fillRect(x+k,y+7,5,4);c.fillRect(x+k,y+h-11,5,4)
 }
 for(let u of [x+13,x+w-13])for(let v of [y+13,y+h-13]){
  c.fillStyle=ink;c.fillRect(u-6,v-6,12,12);c.fillStyle=gold;c.fillRect(u-4,v-4,8,8);c.fillStyle='#fff8ce';c.fillRect(u-4,v-4,4,4)
 }
}
// v3.27 대화 상자: 닌텐도 DS 포켓몬 하트골드·소울실버 느낌(흰 바탕, 둥근 회청색 이중 테두리, 회색 글자와 옅은 그림자, 빨간 ▼)
function hgText(c,s,x,y,n,color='#3c4048',align='left',max=1400){
 setFace(c,n);c.textAlign=align;c.textBaseline='middle'
 c.fillStyle='#cfd3d8';c.fillText(s,x+2,y+2,max);c.fillText(s,x+2,y,max);c.fillText(s,x,y+2,max)
 c.fillStyle=color;c.fillText(s,x,y,max)
}
function drawCard(c,o){
 const tall=o.tall,W=tall?676:1096,x=tall?34:44,n=tall?31:33,step=n+14
 setFace(c,n);const rows=textRows(c,o.text,W-x*2-12),H=124+Math.max(2,rows.length)*step
 if(c.canvas.width!==W*2||c.canvas.height!==H*2){c.canvas.width=W*2;c.canvas.height=H*2}
 c.clearRect(0,0,W*2,H*2);c.save();c.scale(2,2)
 const frame=(m,col)=>tileBox(c,m,23+m,W-m*2,H-32-m*2,Math.max(3,18-m),col)
 tileBox(c,2,33,W-2,H-33,18,'#10183040')
 frame(0,'#4a5866');frame(4,'#8fa4b8');frame(8,'#5d7286');frame(11,'#e9eef2');frame(14,'#ffffff')
 setFace(c,24)
 let width=Math.min(W*.49,Math.max(151,c.measureText(o.name).width+56))
 tileBox(c,31,0,width,50,10,'#4a5866');tileBox(c,35,4,width-8,42,8,'#f4f7f9');tileBox(c,39,8,width-16,34,6,'#ffffff')
 if(!o.blank){
  hgText(c,o.name,31+width/2,25,24,'#2f4f6e','center',width-30)
  let rem=o.shown??Infinity
  rows.forEach((row,i)=>{hgText(c,row.slice(0,Math.max(0,rem)),x,84+i*step,n);rem-=row.length})
  hgText(c,o.meta,x,H-46,tall?17:19,'#6a7a88','left',W*.56)
  hgText(c,o.shown<o.text.length?'바로 보기':o.action,W-78,H-47,22,'#2f6f8e','right',W*.29)
  for(let i=0;i<5;i++){c.fillStyle='#e04a2c';c.fillRect(W-64+i*3,H-56+i*4+(o.bob||0),27-i*6,4)}
  tileBox(c,W-70,14,44,40,8,'#4a5866');tileBox(c,W-67,17,38,34,6,'#ffffff');lettering(c,'×',W-48,33,28,'#4a5866','center')
 }
 c.restore()
 return {width:W,height:H,lines:rows,close:[W-83,0,78,68],action:[Math.round(W*.66),H-84,Math.round(W*.34-18),64]}
}
