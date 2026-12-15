const fs=require('fs'),assert=require('assert'),F=require('../data/fields.json')
const [world,render]=new Function(fs.readFileSync('game.js')+';return [world,render]')()
const ctx=new Proxy({canvas:{},measureText:()=>({width:110})},{get:(o,k)=>o[k]||(()=>{})})
let count=0
for(let [id,f]of Object.entries(F)){
 let w=world(id,f)
 for(let [x,y]of [f.at,...f.points]){
 w.me.x=x;w.me.y=y
 for(let ratio of [f.width/f.height,0.57,0.72,1914/898,16/9,390/844,844/390])for(let zoom of [0,.5,1,1.3125,1.625]){
 ctx.canvas.width=Math.round(1024*ratio);ctx.canvas.height=1024
 let inv=render(ctx,w,{},zoom,0)
 let [x0,y0]=inv(0,0),[x1,y1]=inv(ctx.canvas.width,ctx.canvas.height)
 assert(x>=x0-1e-5&&x<=x1+1e-5&&y>=y0-1e-5&&y<=y1+1e-5,id);assert(x0>=-.001&&y0>=-.001&&x1<=1536.001&&y1<=1024.001,id)
 let [u,v]=inv((x-x0)/(x1-x0)*ctx.canvas.width,(y-y0)/(y1-y0)*ctx.canvas.height)
 assert(Math.hypot(u-x,v-y)<1e-4)
 count++
 }
 }
}
console.log('viewport math',count)
fs.writeFileSync('checks/viewport.json',JSON.stringify({check:'camera bounds and tap inverse at spawn and every point, mathematical mock',aspect_ratios:['native',.57,.72,1914/898,16/9,390/844,844/390],zoom:[0,.5,1,1.3125,1.625],pass:count,failed:0},null,2))
