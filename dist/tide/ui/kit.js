// 독도 탐험대 • 독립 캔버스 그리기. 좌표 단위는 캔버스의 실제 픽셀.
const ink='#092944',cream='#fff9e6',gold='#ffc642',teal='#086175'
function tileBox(c,x,y,w,h,r,color){
 const b=Math.ceil(r*.36)
 c.fillStyle=color
 c.fillRect(x+r,y,w-r*2,h);c.fillRect(x,y+r,w,h-r*2);c.fillRect(x+b,y+b,w-2*b,h-2*b)
}
function setFace(c,n){c.font='bold '+n+'px "Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif'}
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
 b(0,ink);b(4,lit?'#fff2ab':'#defaff');b(8,lit?'#ce6a11':'#0d687d')
 tileBox(c,x+8,y+9,w-16,h-22,8,lit?gold:'#103957')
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
 const change=tall?[252,1192,264,82]:[1198,24,176,58], [x,y,w,h]=change
 tileBox(c,x,y,w,h,11,'#053055db')
 lettering(c,'↔  그림 바꾸기',x+w/2,y+h/2-2,tall?30:22,cream,'center',w-18)
 // v3.00 타이틀 소리 켜기·끄기(파도·갈매기·뱃고동). 로고·메뉴와 겹치지 않는 고정 자리.
 const voice=tall?[536,1192,200,82]:[26,24,176,58]
 tileBox(c,voice[0],voice[1],voice[2],voice[3],11,options.sound?'#0b5c63e6':'#053055db')
 lettering(c,options.sound?'♪  소리 켬':'♪  소리 끔',voice[0]+voice[2]/2,voice[1]+voice[3]/2-2,tall?30:22,options.sound?'#9ff6df':cream,'center',voice[2]-18)
 return [...action,change,voice]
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
function drawCard(c,o){
 const tall=o.tall,W=tall?680:1100,left=tall?45:246,top=tall?193:113,n=tall?32:30,step=n+15
 setFace(c,n)
 const rows=textRows(c,o.text,W-left-46),H=top+Math.max(2,rows.length)*step+(tall?116:103)
 c.canvas.width=W;c.canvas.height=H
 const bg=(m,col)=>tileBox(c,m,20+m,W-2*m,H-30-2*m,22-m,col)
 tileBox(c,0,29,W,H-29,22,'#041b32af')
 bg(0,ink);bg(6,o.portrait?'#41b9af':'#438ed0');bg(12,ink);bg(15,cream)
 const x=tall?38:36,y=tall?37:53,size=tall?132:174
 tileBox(c,x,y,size,size,14,ink);tileBox(c,x+4,y+4,size-8,size-8,11,'#fefcf0')
 tileBox(c,x+9,y+9,size-18,size-18,9,o.portrait?'#95ded4':'#74cbef')
 c.fillStyle=o.portrait?'#48b7b6':'#278dba';c.fillRect(x+10,y+size-41,size-20,28)
 waves(c,x+9,y+size-46,size-18,cream)
 c.imageSmoothingEnabled=false
 if(o.portrait)c.drawImage(o.portrait,0,0,192,192,x+5,y+5,size-10,size-10)
 else{let z=tall?5:7;beacon(c,x+(size-20*z)/2,y+(size-20*z)/2,z)}
 const ax=tall?192:left, ay=tall?42:0
 setFace(c,31)
 const nameW=Math.min(W-ax-94,Math.max(180,Math.ceil(c.measureText(o.name).width)+88))
 tileBox(c,ax-3,ay,nameW,65,13,ink);tileBox(c,ax+2,ay+5,nameW-10,55,9,o.portrait?teal:'#175387')
 glint(c,ax+25,ay+33,9,gold)
 if(!o.blank){
  lettering(c,o.name,ax+48,ay+30,31,cream,'left',nameW-70)
  if(tall)lettering(c,o.meta,ax,134,25,teal,'left',W-ax-42)
  else lettering(c,o.meta,W-105,60,22,teal,'right',W-ax-nameW-134)
  rows.forEach((s,i)=>lettering(c,s,left,top+i*step,n,ink))
 }
 const X=W-59,Y=55
 tileBox(c,X-21,Y-21,42,42,7,ink)
 if(!o.blank)lettering(c,'×',X,Y-3,31,cream,'center')
 setFace(c,26)
 const bw=Math.min(W-90,Math.max(176,Math.ceil(c.measureText(o.action).width)+90)),bx=W-36-bw
 waves(c,39,H-68,bx-58,'#7ac8bf')
 waves(c,39,H-52,bx-58,'#c0e3ce')
 plaque(c,bx,H-102,bw,66,true)
 if(!o.blank){
  lettering(c,o.action,bx+(bw-16)/2,H-73,26,ink,'center',bw-60)
  for(let i=0;i<4;i++){c.fillStyle=ink;c.fillRect(bx+bw-36+i*4,H-81+i*3,4,23-i*6)}
 }
 return {width:W,height:H,lines:rows,close:[X-32,Y-32,64,64]}
}
