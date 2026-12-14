from pathlib import Path
import json,re,shutil
G=Path('../../game-reference/dist');P=Path('../dokdo-complete-pack'); D=Path('usan')
def write(path,data):Path(path).write_text(json.dumps(data,ensure_ascii=False,indent=2))
def read(path,split):return json.JSONDecoder().raw_decode((G/path).read_text().split(split)[1].strip())[0]
dots=read('monster-dots.js','MONSTER_DOTS = ');dots['key']='usan/dots.png';write('usan/atlas.json',dots)
a=read('data.js','export const MONSTERS=')
when=(G/'roamers.js').read_text().split('export const WHEN = {')[1].split('};')[0]
timings={int(i):dict(re.findall(r"(time|season): '(\w+)'",raw)) for i,raw in re.findall(r'(\d+): \{([^}]+)\}',when)}
species=[]
for m in a:
 i=m['id'];h='shore' if 54<=i<=56 else 'surface' if 79<=i<=81 else 'sea' if 34<=i<=66 else 'land'
 species.append(dict(id=i,name=m['name'],zone=m['zone'],stage=m['stage'],type=m['type'],legendary=m['legendary'],group=m['group'],habitat=h,when=timings.get(i,{}),frame=str(i).zfill(3)))
write('usan/species.json',species)
print('when',len(timings));print([(i['id'],i['zone']) for i in species if i['habitat'] in ['shore','surface']])
m=json.loads((P/'manifest.json').read_text());keys=['explorer-girl','explorer-boy','professor']
M={'schema':'dokdo-claude-patch/1.0','base':'dokdo-assets/3.0','assets':{},'seasons':m['seasons'],'tile_size':64,'logical_tile_size':32}
for k in keys:
 d=m['assets'][k];d.pop('preview_files');d['logical48']={s:'logical48/'+k+'/'+s+'.png' for s in m['seasons']};d['logical_pivot']=[24,47];d['logical_collider']=[18,38,12,9];M['assets'][k]=d
for k in ['tree-broadleaf','flowers-yellow','shrub','boulder','sign-blank','grass-ledge-middle','grass-ledge-left','grass-ledge-right','stairs-north','stairs-east','stairs-west','ramp-north','ramp-east','coastal-grass-a','coastal-grass-b','coastal-drygrass','coastal-shrub','coastal-aster-a','coastal-sedum-a']:
 d=m['assets'][k];d.pop('preview_files');M['assets'][k]=d
 for s,p in d['season_files'].items():
  Path(p).parent.mkdir(exist_ok=True,parents=True);shutil.copyfile(P/p,p)
for s in m['seasons']:
 for k in ['grass','dirt','tall-grass']:
  for v in 'abcd':
   p=f'tiles/{s}/individual/{k}-{v}.png';Path(p).parent.mkdir(exist_ok=True,parents=True);shutil.copyfile(P/p,p)
shutil.copyfile(P/'autotile.js','autotile.js')
f=m['autotiles']['path-grass'];M['pathOverlay']={k:f[k] for k in ['tile_count','columns','raw_mask_to_index','mask_to_index']};M['pathOverlay']['files']={s:'terrain/'+s+'/path.png' for s in m['seasons']}
M['usan']={'atlas':'usan/atlas.json','sprites':'usan/dots.png','species':'usan/species.json','module':'usan/place.mjs'}
write('manifest.json',M)
