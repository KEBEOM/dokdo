// Reuse the game, canvas, and input fixture from the full run.
const {once}=require('events'),{spawn}=require('child_process')
const header=require('fs').readFileSync('tools/check.cjs','utf8').split(';(async()=>{')[0]
const run=async()=>{
 await when
 els.start.onclick()
 while(app.movie())emit('Escape')
 step()
 const movieMode=process.argv[3]==='movie'
 const w=app.state(),s=app.record
 const visit=(n)=>{
  w.follow={n,x:600,y:505,size:35,flip:false};w.buddy=s.buddy=n;s.friends[n]=true;s.album[n]??=Object.keys(app.SITES).find(k=>app.SITES[k].some(v=>v[0]===n))
  app.visitFriend()
  let ep=app.companion()
  assert.equal(ep.n,n);return ep
 }
 app.images.spring=await loadImage('media/map/spring.webp')
 if(!movieMode){
  for(let n=1;n<100;n++){
   let e=visit(n)
   for(let a of ['talk','pet','feed']){e.t+=2;e.do(a);assert.equal(e.b[a],1)}
   if([1,35,67,91].includes(n))snap(e.cv,'care-'+n)
   app.closePanel();assert.equal(s.buddy,n)
   if(n%7===0)global.gc?.()
  }
  let check={friends:99,talk:99,pet:99,feed:99};fs.writeFileSync('checks/care.json',JSON.stringify(check));console.log(check);return
 }
 const ff=spawn('ffmpeg',['-y','-v','error','-f','rawvideo','-pix_fmt','rgba','-s','1152x648','-r','24','-i','pipe:0','-i','soundtrack/02-quay.mp3','-filter:a','volume=0.82,afade=t=out:st=10:d=2','-t','12','-c:v','libx264','-threads','3','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart','../dokdo-friend.mp4'],{stdio:['pipe','ignore','inherit']})
 for(let n of [67,35,11]){
  let ep=visit(n),pad=ep.cv
  pad.getBoundingClientRect=()=>({top:0,left:0,width:384,height:216})
  const ev=(clientX,clientY)=>({clientX,clientY,pointerId:1})
  for(let j=0;j<96;j++){
   if(j===8)ep.do('talk')
   if(j===27)pad.onpointerdown(ev(186,62))
   if(j>=27&&j<49)pad.onpointermove(ev(184+14*Math.sin((j-27)*.32),65+3*Math.sin((j-27)*.67)))
   if(j===49)pad.onpointerup(ev(192,67))
   if(j===60)pad.onpointerdown(ev(308,148))
   if(j>=60&&j<73)pad.onpointermove(ev(308-(j-60)*7,148-(j-60)*3))
   if(j===73)pad.onpointerup(ev(222,110))
   ep.t=j/24;ep.tick=.1;step(1)
   if(!ff.stdin.write(Buffer.from(pad.data())))await once(ff.stdin,'drain')
   if(j%20===0)global.gc?.()
  }
  app.closePanel()
 }
 ff.stdin.end();assert.equal((await once(ff,'close'))[0],0)
}
eval(header+';('+run.toString()+')().catch(e=>{console.error(e);process.exitCode=1})')
