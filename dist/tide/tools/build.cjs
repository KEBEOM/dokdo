const fs=require('fs'),path=require('path')
process.chdir(path.join(__dirname,'..'))
const read=p=>fs.readFileSync(p,'utf8'),json=p=>JSON.parse(read(p))
const fields=json('data/fields.json'),names=json('data/actors.json').actors.map(a=>a.label)
const clean=s=>s.replace(/^import .+$/gm,'').replace(/^export /gm,'')
const parts={STORY:read('src/story.js')+'\n'+read('src/moments.js')+'\n'+read('src/greeting.js')+'\n'+read('src/companion.js'),NOTEBOOK:read('src/notebook.js')+'\n'+read('src/legend.js')+'\n'+read('src/goals.js')+'\n'+read('src/arrival.js')+'\n'+read('src/saga.js')+'\n'+read('src/guide.js'),SCORE:'const score=(()=>{\n'+clean(read('src/music-data.js')+'\n'+read('src/new-music.js')+'\n'+read('src/soundscape.js')+'\n'+read('src/audio.js'))+'\nreturn {sfx,music,jingle,setOn,setVolume,audioPrefs,currentMusic,followField,localEffect,doorSound,footstep,unlock,isOn,trackName:k=>TRACKS[k]?.name||"",syncSwitch:v=>prefs.on=!!v}})()',DOTS:clean(read('src/monster-dots.js')),WILD:read('src/wild.js'),SITES:read('src/sites.js'),ALBUM:read('src/album.js'),GAME:read('game.js'),APP:read('src/habitat.js')+'\n'+read('app.js'),KIT:read('ui/sea.js')+'\n'+read('ui/kit.js'),SKIN:read('ui/skin.css'),THEME:read('ui/trip.css')+'\n'+read('ui/tide.css')}
// 독도 탐험대 v3: 출력 세 가지 — 폴더판(dist/tide/index.html), 저장소 배포 자리(dist/index.html · 그림은 tide/ 아래), 한 파일 실행판(저장소 맨 위 dokdo-wind.html)
function build(single,file,prefix='',classic=''){
 const url=p=>{
  if(!fs.existsSync(p))throw Error(p)
  if(!single&&!p.startsWith('audio/'))return prefix+p
  const fmt={jpg:'image/jpeg',png:'image/png',webp:'image/webp',ogg:'audio/ogg',woff2:'font/woff2'}[p.split('.').pop()]
  return 'data:'+fmt+';base64,'+fs.readFileSync(p).toString('base64')
 }
 const imgs={skyLetter:url('ui/letter.webp'),skySchool:url('ui/classroom.webp'),uiMain:url('ui/camera.webp'),uiAlt:url('ui/voyage.webp'),uiLogo:url('ui/title-logo.webp'),wild:url('media/monsters/dots.png')},thumbs={},audio={},photos={},sprites={}
 for(let name of fs.readdirSync('ui/cuts'))imgs['cs_'+name.split('.')[0]]=url('ui/cuts/'+name)
 for(let id in fields){imgs[id]=url('media/map/'+id+'.webp');thumbs[id]=url('media/thumb/'+id+'.webp')}
 // v3.24 컷씬·풍경 사진·도착 카드용 예전 고화질 풍경 그림(걷는 지도는 1.8 칸 그림 그대로)
 for(let id in fields)if(fields[id].type!=='room'&&fs.existsSync('media/scene/'+id+'.webp'))imgs['scene_'+id]=url('media/scene/'+id+'.webp')
 names.forEach((n,i)=>imgs['c'+i]=url('media/actors/'+i+'.webp'))
 for(let i=1;i<=100;i++){
  const n=String(i).padStart(3,'0')
  photos[i]=url('media/photos/'+n+'.jpg')
 }
 for(let file of fs.readdirSync('audio'))audio[file.split('.')[0]]=url('audio/'+file)
 const data={imgs,thumbs,names,audio,photos,sprites,species:json('data/species.json'),lines:json('ui/lines.json')}
 const payload='const DATA='+JSON.stringify(data)+',FIELDS='+JSON.stringify(fields)+',COAST='+read('data/dokdo-coast.json')+',LEARN='+read('data/learning.json')+',CLASSIC='+JSON.stringify(classic)+';'
 let html=read('template.html').replace('</head>','</head>\n<!-- '+read('media/fonts/Galmuri-OFL.md')+' -->\n')
 for(const [id,s] of Object.entries({...parts,GEAR:url('ui/gear.png'),FONT:url('media/fonts/Galmuri11.woff2'),PAYLOAD:payload}))html=html.replace('/*'+id+'*/',()=>s)
 new Function(html.split('<script>')[1].split('</script>')[0])
 fs.writeFileSync(file,html);console.log(file,fs.statSync(file).size)
}
build(false,'index.html','','../classic.html');build(false,'../index.html','tide/','classic.html');build(true,process.argv[2]||'../../dokdo-wind.html')
