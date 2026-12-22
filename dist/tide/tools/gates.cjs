// Exercise entrances through the same application functions used by taps and movement.
const header=require('fs').readFileSync('tools/check.cjs','utf8').split(';(async()=>{')[0].replace('return {visitFriend,','return {entrancePlans,visit,enterGate,visitFriend,')
const run=async()=>{
 await when;els.start.onclick();while(app.movie())emit('Escape')
 step()
 let report={scenes:{},paths:0,choices:0,old:0,current:0}
 for(const [id,f] of Object.entries(app.FIELDS)){
  let w=app.world(id,f),v=w.gates.visible
  const exits=v.filter(p=>p.dest)
  assert.equal(new Set(v.flatMap(a=>a.choices)).size,f.points.length)
  assert.equal(v.flatMap(a=>a.choices).length,f.points.length)
  if(f.type!=='chart')assert(exits.length<=({market:6,stalls:4,dodong:6}[id]||3),id)
  if(!app.entrancePlans[id])continue
  await app.setScene(id);while(app.movie())emit('Escape')
  app.closePanel();step(1);w=app.state()
  let old=f.points.filter(p=>p[4]).length
  report.old+=old;report.current+=exits.length
  report.scenes[id]={old,new:exits.length}
  for(const gate of exits){
   assert(w.grid.ok(gate.x,gate.y),id+' '+gate.name)
   for(const other of [f.at,...f.points]){
    ;[w.me.x,w.me.y]=other;let hit=false
    w.go(gate.x,gate.y,()=>hit=true)
    for(let i=0;i<1800&&!hit;i++)w.tick(1/90)
    assert(hit,id+' '+gate.name);report.paths++
   }
   assert.equal(w.nearest()[0],gate.i)
   for(const [slot,index]of gate.choices.entries()){
    app.enterGate(gate.i)
    if(gate.choices.length>1){
     assert.equal(els.heading.textContent,gate.name)
     let opts=els.content.children[1].children
     assert.equal(opts.length,gate.choices.length)
     opts[slot].onclick()
    }
    assert.equal(els.heading.textContent,f.points[index][2]);app.closePanel()
    app.visit(index,true);assert.equal(els.heading.textContent,f.points[index][2]);app.closePanel()
    report.choices++
   }
  }
  for(const gate of exits){
   Object.assign(w.me,{x:gate.x,y:gate.y});w.camera=null;step(1)
   assert(w.labels.filter(p=>w.f.points[p.i][4]).length<=1)
  }
  if(id==='dodong'){
   app.select(1);{const g=w.gates.visible.find(a=>a.name==='마을 골목'),[gx,gy]=w.grid.nearby(g.x,g.y+90);Object.assign(w.me,{x:gx,y:gy})};w.camera=null;step(2)
   console.log('dodong labels',w.labels.map(a=>a.name));snap(els.map,'gates')
   if(!small)assert(w.labels.some(a=>a.title==='마을 골목'&&a.name.startsWith('(이동) '))) // 휴대폰은 대원 몸에 가려 이름표가 비켜 앉을 수 있어요(아래 Space 확인은 그대로)
   emit('Space');assert.equal(els.heading.textContent,'마을 골목');app.closePanel()
  }
  global.gc?.()
 }
 fs.writeFileSync('checks/gates'+(small?'-phone':'')+'.json',JSON.stringify(report,null,2))
 console.log(report.old,report.current,report.paths,report.choices)
}
eval(header+';('+run.toString()+')().catch(e=>{console.error(e);process.exitCode=1})')
