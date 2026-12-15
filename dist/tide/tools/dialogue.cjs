// Check longest name and both story branches in the same text layout used by the game.
const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs'),assert=require('assert')
const r=p=>fs.readFileSync(p,'utf8'),DATA={species:require('../data/species.json')}
const {sideScript,snippets,taleLines}=new Function('DATA','FIELDS','record',['src/wild.js','ui/kit.js','src/story.js','src/moments.js'].map(r).join('\n')+';return {sideScript,snippets,taleLines}')(DATA,require('../data/fields.json'),{album:{}})
const c=createCanvas(1280,1010).getContext('2d')
const n=DATA.species.slice(0,99).sort((a,b)=>b.name.length-a.name.length)[0].id
let rows=0,checks=0
for(const [key] of snippets)for(const sent of [true,false])for(const tall of [true,false]){
 for(const [art,speaker,s] of sideScript(key,{n,sent})){
  const limit=tall?5:2
  const v=taleLines(c,s,0,0,tall?642:1122,tall?36:30,tall?55:42,limit)
  assert(v<=limit&&v>0,key+' '+s);rows+=v;checks++
 }
}
const result={checks,rows,overflow:0,name:DATA.species[n-1].name}
console.log(result);fs.writeFileSync('checks/lines.json',JSON.stringify(result,null,2))
