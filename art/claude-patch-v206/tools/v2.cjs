const fs=require('fs'),{PNG}=require('pngjs'),M=require('../manifest.json')
const root='v2-overlay/assets/scenery/v2/'
for(let k of ['characters','tiles'])fs.mkdirSync(root+k,{recursive:true})
for(let name of ['explorer-girl','explorer-boy','professor'])for(let s of ['summer','winter']){
 const im=PNG.sync.read(fs.readFileSync(M.assets[name].season_files[s])),out=new PNG({width:288,height:384})
 for(let row=0;row<4;row++){
  if(im.data.subarray(288*4*96*row,288*4*(row*96+2)).some(n=>n))throw Error("head clipping "+name)
  PNG.bitblt(im,out,0,row*96+2,288,94,0,row*96)
 }
 fs.writeFileSync(root+'characters/'+name+(s==='winter'?'-winter':'')+'.png',PNG.sync.write(out))
}
fs.copyFileSync('terrain/summer/path.png',root+'tiles/path-grass.png')
