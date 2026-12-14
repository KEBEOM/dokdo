(function(root){
 const dirs=[[0,-1,1],[1,0,2],[0,1,4],[-1,0,8],[1,-1,16],[1,1,32],[-1,1,64],[-1,-1,128]];
 function canonicalMask(raw){let m=raw&15;for(const[b,x,y]of [[16,1,2],[32,2,4],[64,4,8],[128,8,1]])if((raw&b)&&(raw&x)&&(raw&y))m|=b;return m}
 function neighborMask(g,x,y,value=g[y]?.[x]){let m=0;for(const[dx,dy,b]of dirs)if(g[y+dy]?.[x+dx]===value)m|=b;return m}
 function frameFor(g,x,y,f,value=g[y]?.[x]){const i=f.raw_mask_to_index[neighborMask(g,x,y,value)];return{index:i,x:i%f.columns*64,y:Math.floor(i/f.columns)*64,w:64,h:64}}
 function affectedCells(x,y,w,h){let a=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(x+dx>=0&&x+dx<w&&y+dy>=0&&y+dy<h)a.push([x+dx,y+dy]);return a}
 const a={canonicalMask,neighborMask,frameFor,affectedCells};root.DokdoAutotile=a;if(typeof module!=='undefined')module.exports=a;
})(globalThis);
