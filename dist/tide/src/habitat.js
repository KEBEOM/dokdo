// 지도 가로 150, 세로 100. 선은 물가와 나무 경계, 점은 정박지나 새가 앉은 가지다.
// 월드의 발밑 좌표를 사용해 확대와 카메라 이동의 영향을 받지 않는다.
const beachLines={
 dodong:[[18,94,29,63,55,63,56,66,94,66,100,63,127,63,136,94]],
 dokdo:[[0,47,72,48,72,62,14,63,14,81,141,81,134,47,96,46,55,23]],
 jeodong:[[10,18,38,60,45,67,72,69,92,60,107,35,108,0],[150,20,134,80,118,100]],
 haengnam:[[0,100,33,79,42,68,85,55,102,39,131,22,145,8]],
 sadong:[[6,96,13,64,38,0]],tonggumi:[[44,65,108,72,150,66]],
 taeha:[[49,100,76,71,89,58,116,35,145,12]],
 hyeonpo:[[23,100,30,66,56,66,69,70,114,70,132,66,126,100]],
 elephant:[[0,80,145,80]],cheonbu:[[21,31,67,63,72,0],[83,0,88,57,123,68,138,47]],
 samseon:[[0,77,116,77,132,58]],gwaneum:[[0,26,67,42,73,100],[81,95,84,37,150,15]],
 loop:[[78,100,137,55,144,28,150,7]],taehalight:[[0,38,50,26,85,19]],
 daepung:[[0,68,73,66,99,80]],naesu:[[10,60,78,58,141,61]],
 lane:[[91,21,139,26]],drying:[[35,31,150,33]],nets:[[82,16,148,30]],
 pebble:[[19,47,86,55,150,38]],breakwater:[[57,0,28,100],[111,0,145,100]],
 stalls:[[0,98,145,93]],deck:[[0,0,0,100],[150,0,150,100]],school:[[0,12,37,13]],
 market:[[62,100,104,100]]
}
const moorings={dodong:[116,76],dokdo:[111,81],jeodong:[51,60],sadong:[32,43],hyeonpo:[49,78],cheonbu:[87,33],drying:[113,24],nets:[122,15],breakwater:[24,59],deck:[23,20],stalls:[67,100],lane:[118,22]}
const groves={
 dodong:[[12,76,23,10,51,4],[145,81,145,22,118,6]],
 haengnam:[[2,56,63,35,111,13]],nari:[[0,7,77,13,150,10],[0,80,48,74],[126,54,145,98]],
 albong:[[2,75,38,62,49,19,88,16],[127,1,143,46,117,65,120,100]],
 spring:[[4,95,39,57,65,46,82,15],[100,20,136,41,136,100]],seongin:[[0,86,22,51,45,14,83,16],[146,1,119,25,128,70,150,94]],
 bongnae:[[4,96,15,38,51,15],[136,86,119,29,98,4]],yak:[[7,79,28,41,73,17],[132,29,107,69,141,99]],
 museum:[[0,77,20,31,32,26],[150,89,135,44,129,14]],chusan:[[0,5,82,24,141,17],[12,82,48,78]],
 seokpo:[[7,25,76,24,132,14],[88,97,148,69]],taehalight:[[0,73,46,31,93,38],[115,100,136,75,150,55]],
 daepung:[[145,15,131,55,121,92],[0,65,24,84]],naesu:[[2,14,22,53,13,87],[137,31,127,60,147,82]],
 jukdo:[[0,94,38,61,47,12],[130,98,114,68,116,6]],lane:[[4,19,43,5,82,7]],steps:[[8,70,42,35,48,14],[137,77,108,15]],
 terrace:[[17,23,77,14,148,7]],well:[[0,0,46,13,110,7,148,24],[0,96,32,85]],
 school:[[4,47,34,12],[142,20,135,89]],garden:[[4,6,126,4],[142,41,137,88]],
 namyang:[[8,82,16,21,57,5],[129,4,149,20]],taeha:[[53,0,91,25,112,8]],gwaneum:[[28,8,68,6,106,8]],loop:[[0,96,30,56,71,22,123,4]],
 tonggumi:[[0,10,64,13]],sadong:[[128,87,146,8]],jeodong:[[114,2,141,27]],market:[[0,76,17,62],[146,92,128,64]]
}
const grassPoints={nari:[44,78,121,74,81,52],albong:[28,85,113,75],seongin:[30,64,122,66],spring:[93,26,141,81],jukdo:[37,60,108,91],well:[132,84,34,39],garden:[40,81,104,22,114,79],terrace:[80,52,136,76],seokpo:[52,67,131,65],yak:[114,68,51,43],bongnae:[14,83,126,82],school:[124,82,24,82],chusan:[36,63,105,52],naesu:[13,70,120,53]}
function nearestSource(x,y,lines,points=[]){
 let d=1e4,pan=0
 function check(a,b){let v=Math.hypot(x-a,y-b);if(v<d){d=v;pan=.64*Math.tanh((a-x)/22)}}
 for(let i=0;i<points.length;i+=2)check(points[i],points[i+1])
 for(const line of lines||[])for(let j=0;j<line.length-2;j+=2){
  let a=line[j],b=line[j+1],u=line[j+2]-a,v=line[j+3]-b
  let s=Math.min(1,Math.max(0,((x-a)*u+(y-b)*v)/(u*u+v*v||1)))
  check(a+s*u,b+s*v)
 }
 return {d,pan}
}
function proximity(d,reach){const a=Math.max(0,Math.min(1,d/reach));return (1-a)**2*(1+2*a)}
function habitat(id,field,m){
 let x=m.x/10.24/(field.span||1),y=m.y/10.24/(field.span||1),shore=nearestSource(x,y,beachLines[id]),dock=nearestSource(x,y,null,moorings[id]),trees=nearestSource(x,y,groves[id])
 // Birds sing from individual perches. Insects are localized to the undergrowth.
 const seats=(groves[id]||[]).flatMap(line=>[line[2],line[3],line.at(-2),line.at(-1)])
 const nest=nearestSource(x,y,null,seats),grass=nearestSource(x,y,null,grassPoints[id])
 let sea=proximity(shore.d,63),horn=proximity(dock.d,76),leaf=proximity(trees.d,62),birds=proximity(nest.d,79),bugs=proximity(grass.d,53)
 const port=!!moorings[id],wood=!!grassPoints[id]||['loop','daepung','taehalight'].includes(id)
 const elevated=['naesu','daepung','taehalight','school','lane','market','stalls'].includes(id)
 if(elevated){sea*=.38;horn*=.4}
 let zone=field.type,under=+(zone==='dive'),stream=0,air=0
 let song=zone==='dive'?'nightsea':zone==='room'?'room':field.region==='독도'?'dokdo':id==='naesu'?'night':port?'quay':id==='nari'||id==='garden'?'meadow':wood||['yak','spring','bongnae','chusan'].includes(id)?'fern':['market','steps','namyang'].includes(id)?'town':'route'
 if(zone==='lens'||field.virtual&&!beachLines[id]){sea=.24+.67*proximity(Math.abs(85-y),74);if(['light','guard','heli','usan','daehan'].includes(id))sea*=.44}
 if(zone==='chart')sea=.1
 if(id==='bongnae'||id==='spring'||id==='namyang')stream=proximity(nearestSource(x,y,null,id==='bongnae'?[73,65]:id==='spring'?[27,73]:[120,52]).d,80)*(id==='bongnae'?1:.49)
 if(id==='deck'){sea=.61+.39*sea;horn=.41+.36*horn;song='sail'}
 if(['terminal','cabin','inn','observatory'].includes(id)){sea=id==='cabin'?.24:.09;horn=id==='cabin'?.12:0}
 if(id==='cover'){sea=.74;horn=.46;song='sail'}
 air=under?0:Math.min(1,.58*sea+.59*leaf+(wood?.24:0))
 const surface=zone==='room'?'floor':id==='pebble'?'sand':wood?'grass':['haengnam','breakwater','gwaneum'].includes(id)?'wood':'stone'
 return {id,song,sea,horn,leaf,birds,bugs,air,stream,under,surface,seaPan:shore.pan,hornPan:dock.pan,treePan:trees.pan,birdPan:nest.pan,bugPan:grass.pan}
}
