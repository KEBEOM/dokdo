// 1.6 • 세 곡은 같은 짧은 상승 음형을 서로 다른 박자와 악기로 연주한다.
Object.assign(TRACKS,{
 sail:{name:'바람이 부르는 섬',bar:12,speed:5.1,vol:.89,
 chords:['G','D','Em','C','G','Bm','C','D','Em','D','C','G','Am','G','D','G'],
 lead:{inst:'reed',notes:'r:3 B4:2 D5 E5:3 D5:3 | A4:3 F#4:2 G4 A4:3 D5:3 | B4:4 A4:2 G4:3 E4:3 | G4:6 r:3 E4:2 G4 | B4:3 D5:3 E5:4 G5:2 | F#5:3 D5:3 B4:3 A4:3 | G4:3 E4:3 G4:2 A4 B4:3 | A4:9 r:3 | B4:3 E5:2 F#5 G5:3 B5:3 | A5:3 F#5:3 D5:3 A4:3 | G4:2 A4 C5:3 E5:3 D5:3 | B4:6 r:3 D5:3 | E5:3 C5:3 A4:2 B4 C5:3 | D5:3 B4:3 G4:3 D4:3 | F#4:3 A4:3 D5:2 E5 A4:3 | G4:9 r:3'},
 bass:{inst:'round',pattern:'R.....5.....',oct:2},pluck:{inst:'lute',pattern:'R..5..83.5..',oct:3},pad:{inst:'haze',pattern:'P...........',oct:4}},
 quay:{name:'도동항의 종소리',bar:8,speed:3.55,vol:.95,
 chords:['D','G','D','A','Bm','G','Em','A','D','G','F#m','Bm','Em','D','A','D'],
 lead:{inst:'bellwood',notes:'F#4:2 A4 B4 A4:2 D5:2 | B4:3 G4 A4:2 B4:2 | F#4:2 A4 D5 F#5:2 E5:2 | C#5:4 r:2 A4:2 | B4:2 D5:2 F#5:3 E5 | D5:2 B4:2 G4:2 F#4:2 | E4:3 F#4 G4 B4 D5:2 | C#5:5 r A4 B4 | D5:3 E5 F#5:2 A5:2 | G5:3 D5 B4:4 | A4:2 C#5:2 E5:2 A4:2 | B4:4 F#4:2 D4:2 | E4:2 G4 B4 E5:2 D5:2 | A4:3 B4 D5:2 F#4:2 | E4:2 A4:2 C#5 B4 A4:2 | D5:5 r:3'},
 bass:{inst:'round',pattern:'R...5...',oct:2},pluck:{inst:'lute',pattern:'..35..35',oct:3},pad:{inst:'haze',pattern:'P.......',oct:4}},
 fern:{name:'알봉의 초록 우산',bar:12,speed:3.9,vol:.88,
 chords:['C','Em','F','G','Am','Em','F','G','C','G','Am','Em','F','C','G','C'],
 lead:{inst:'lute',notes:'r:3 E5:2 G5 A5:3 G5:3 | E5:5 D5 B4:3 G4:3 | A4:3 C5:3 E5:3 C5:3 | D5:6 r:6 | E5:3 C5:3 A4:6 | G4:3 B4:3 D5:2 E5 G5:3 | A5:3 G5:2 E5 C5:3 A4:3 | B4:6 r:3 G4:3 | C5:6 E5:3 G5:3 | B5:3 A5:3 G5:6 | E5:2 C5 A4:3 C5:3 E5:3 | B4:6 r:6 | A4:3 F4:3 A4:3 C5:3 | E5:3 D5:3 C5:6 | B4:3 G4:3 D5:3 B4:3 | C5:9 r:3'},
 bass:{inst:'round',pattern:'R...........',oct:2},pluck:{inst:'bellwood',pattern:'..5...3..8..',oct:3},pad:{inst:'haze',pattern:'P...........',oct:4}}
})
function voiceSamples(inst,hz,dur,rate=22050){
 const len=inst==='haze'?dur+.72:inst==='reed'?dur+.33:inst==='round'?Math.min(dur+.22,1.2):Math.min(2.3,dur+1.32)
 const a=new Float32Array(Math.ceil(len*rate)),tau=2*Math.PI
 for(let j=0;j<a.length;j++){
  const t=j/rate,p=t*hz*tau,release=Math.min(1,(len-t)/(inst==='haze'?.76:.29))
  let v
  if(inst==='haze')v=.139*Math.min(1,t*2.25)*(.73*Math.sin(p)+.54*Math.sin(p*1.003)+.12*Math.sin(p*2.001))
  if(inst==='reed'){
   const q=p+.29*Math.sin(t*31)*Math.min(1,t*2.3)+.18*Math.exp(-t*38)
   v=.294*(1-Math.exp(-t*24))*(.98+.035*Math.sin(t*12))*(Math.sin(q)+.172*Math.sin(2*q)+.063*Math.sin(3*q))*(.66+.34*Math.exp(-t*3))
  }
  if(inst==='round')v=.32*(1-Math.exp(-t*82))*Math.exp(-t*2.3)*(Math.sin(p)+.32*Math.sin(p*2)+.05*Math.sin(3*p))
  if(inst==='lute')v=.339*(1-Math.exp(-t*210))*Math.exp(-t*2.68)*(Math.sin(p)+.31*Math.sin(2.004*p)*Math.exp(-t*4)+.105*Math.sin(3.006*p)*Math.exp(-t*7)+.22*Math.sin(.999*p))
  if(inst==='bellwood')v=.39*(1-Math.exp(-t*220))*Math.exp(-t*3.9)*(Math.sin(p)+Math.exp(-t*6)*(.27*Math.sin(2*p)+.107*Math.sin(p*3.987))+.06*Math.sin(1.004*p))
  a[j]=v*release
 }
 return a
}
const voicePan={reed:0,lute:-.26,bellwood:.29,haze:.17,round:0}
