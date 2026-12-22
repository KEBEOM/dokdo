const header=require('fs').readFileSync('tools/check.cjs','utf8').split(';(async()=>{')[0].replace('return {visitFriend,','return {guidePins,localMap,visitFriend,')
const run=async()=>{
 await when;els.start.onclick();while(app.movie())emit('Escape')
 step()
 let report={maps:0,places:0,choices:0,routeChecks:0,minPin:Infinity,minDoor:Infinity,interrupted:false}
 for(const [id,f] of Object.entries(app.FIELDS)){
  await app.setScene(id)
  while(app.movie())emit('Escape')
  app.closePanel();step(1);const w=app.state()
  report.maps++
  let options=w.gates.visible
  for(const one of options){
   report.choices+=one.choices.length
   assert(w.grid.ok(one.x,one.y))
   for(let next of options)if(f.type!=='chart'&&one!==next&&one.dest&&next.dest)report.minDoor=Math.min(report.minDoor,Math.hypot((one.x-next.x)*f.width/f.height/1.5,one.y-next.y))
   assert(w.grid.route(f.at,[one.x,one.y]).length)
  }
  app.localMap()
  const [left,right]=els.content.children[1].children
  const map=left.children[0]
  assert.equal(right.children.length,options.length)
  let pins=app.guidePins(w,map.width,map.height)
  if(['dodong','hall','market','east','nari','dokdo','jeodong','haengnam','gwaneum'].includes(id))snap(map,'plan-'+id)
  for(let pin of pins){
   report.places++
   for(let next of pins)if(pin!==next)report.minPin=Math.min(report.minPin,Math.hypot(pin.x-next.x,pin.y-next.y))
  }
  if(id==='dodong'){
   let pin=pins.find(p=>p.g.dest==='nari')
   map.getBoundingClientRect=()=>({left:11,top:42,width:map.width/3,height:map.height/3})
   map.onclick({clientX:pin.x/3+11,clientY:pin.y/3+42});step(2)
   assert(w.target());snap(els.map,'walk-to-bus')
   emit('Escape');assert(!w.target());report.interrupted=true
  }
  app.closePanel()
  for(let [k,p]of pins.entries()){
   if(k>0&&!['dodong','market','hall','nari','haengnam','dokdo','jeodong','gwaneum'].includes(id))continue
   app.localMap()
   els.content.children[1].children[1].children[k].onclick()
   for(let n=0;n<1800&&!els.panel.open;n++)w.tick(1/90)
   assert(els.panel.open,id+' '+p.g.name)
   assert.equal(els.heading.textContent,p.g.name)
   app.closePanel();report.routeChecks++
  }
  global.gc?.()
 }
 assert(report.minPin>84);assert(report.minDoor>=85) // v3.20 1.8 칸 지도: 건물 문은 한 칸 반 이상 떨어져 있다
 assert.equal(report.choices,433);assert.equal(report.maps,100)
 fs.writeFileSync('checks/guide.json',JSON.stringify(report,null,2));console.log(report)
}
eval(header+';('+run.toString()+')().catch(e=>{console.error(e);process.exitCode=1})')
