from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageSequence
import numpy as np,json,random
r=Path('.');s=r/'art/source/map-tex';out=r/'docs/art-previews';m=json.loads((out/'map-tex-kit.json').read_text(encoding='utf-8'));specs=m['assets'][-6:];imgs={a['file']:Image.open(a['nativePath']).convert('RGBA') for a in m['assets']};f=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',18);sm=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',14)
def label(im,xy,t,fo=f):ImageDraw.Draw(im).text(xy,t,font=fo,fill='#f4e7ce')
def ground(w,h,fam,ts=128,seed=9,variant=None):
 im=Image.new('RGBA',(w,h));rng=random.Random(seed)
 for y in range(0,h,ts):
  for x in range(0,w,ts):im.alpha_composite(imgs[f'tile_town_{fam}_{variant or rng.choice("abc")}.png'].resize((ts,ts),Image.Resampling.NEAREST),(x,y))
 return im
for fam in ['grass','cobble']:
 proof=Image.new('RGBA',(960,1464),'#1a1526')
 for row,a in enumerate(specs):
  for col,v in enumerate('abc'):
   tile=ground(320,244,fam,variant=v);patch=imgs[a['file']];tile.alpha_composite(patch,((320-patch.width)//2,(244-patch.height)//2+9));ImageDraw.Draw(tile).rectangle((0,0,320,29),fill='#1a1526');label(tile,(4,3),a['file'].replace('tile_town_','')+f' / {v}',sm);proof.alpha_composite(tile,(col*320,row*244))
 proof.save(out/f'map-tex-g3-on-{fam}.png')
atlas=Image.new('RGBA',(1280,1104),'#1a1526')
for i,a in enumerate(m['assets']):
 x=i%4*320;y=i//4*276;im=imgs[a['file']];atlas.alpha_composite(im,(x+(320-im.width)//2,y+30));label(atlas,(x+4,y+5),a['file'].replace('tile_town_','').replace('prop_env_',''),sm)
atlas.save(out/'map-tex-native.png')
# All pathway pixels come from authored transparent road stamps, no geometric path mask.
scene=ground(1920,1080,'grass',108,619);rng=random.Random(317)
def overlay(file,cx,cy,origin=None,rotation=0):
 im=imgs[file];im=im.resize((round(im.width*.84375),round(im.height*.84375)),Image.Resampling.NEAREST)
 if rotation:im=im.rotate(rotation,Image.Resampling.NEAREST,expand=True)
 if origin is None:origin=[im.width/2,im.height/2]
 scene.alpha_composite(im,(round(cx-origin[0]),round(cy-origin[1])))
for y in range(-50,1160,58):
 centre=960+125*np.sin((y-160)/250)
 for dx in [-156,-104,-52,0,52,104,156]:overlay(f'tile_town_road_stamp_{rng.choice("abc")}.png',centre+dx+rng.randint(-7,7),y+rng.randint(-6,6))
for j,y in enumerate([90,215,365,520,680,840,1010]):
 centre=960+125*np.sin((y-160)/250)
 for side in [-1,1]:
  edge=centre+side*200
  overlay(f'tile_town_patch_grass_over_{"ab"[j%2]}.png',edge,y,rotation=180 if side<0 else 0)
  if j%2==0:overlay('tile_town_patch_leaf_litter.png',edge+side*45,y+25)
for cx,cy in [(290,550),(1640,720),(440,950)]:overlay('tile_town_patch_shade.png',cx,cy)
for cx,cy in [(530,616),(1440,805)]:overlay('tile_town_patch_moss_edge.png',cx,cy)
for file,cx,cy in [('prop_env_ruined_wall_moss.png',540,615),('prop_env_broken_pillar_moss.png',1435,805)]:
 a=next(a for a in m['assets'] if a['file']==file);overlay(file,cx,cy,origin=[a['groundOrigin'][0]*.84375,a['groundOrigin'][1]*.84375])
kit=json.loads((out/'n50-village-kit.json').read_text())
for file,cx,feet in [('prop_town_house_red.png',350,470),('prop_town_tree_oak.png',1510,400),('prop_town_tree_pine.png',1740,590),('prop_town_tree_mushroom.png',250,900)]:
 a=next(a for a in kit['assets'] if a['file']==file);im=Image.open(r/'art/incoming'/file).convert('RGBA').resize(a['grid'],Image.Resampling.NEAREST);im=im.resize(tuple(round(v*.84375) for v in im.size),Image.Resampling.NEAREST);scene.alpha_composite(im,(round(cx-im.width/2),round(feet-(a['grid'][1]-2)*.84375)))
base=scene.copy();h5=json.loads((s/'hero5-proof-sources.json').read_text());idle=[];walk=[];walkSources=[]
for h in h5:
 run=r/'art/incoming'/f'hero_{h["className"]}_default_run_8f.png';im=Image.open(run);assert im.size==(1536,192);walkSources.append(dict(file=run.as_posix(),frames=8,grid=[192,192]))
for fr in range(16):
 scene=base.copy()
 for j,h in enumerate(h5):
  run=Image.open(walkSources[j]['file']).convert('RGBA');im=run.crop((192*(fr%8),0,192*(fr%8+1),192)).resize((162,162),Image.Resampling.NEAREST);cx=650+j*150+fr*4;feet=720+j*10;scene.alpha_composite(im,(round(cx-81),round(feet-169*.84375)))
 ImageDraw.Draw(scene).rectangle((0,0,1920,62),fill='#1a1526');label(scene,(20,10),'MAP-TEX full16 material route proof / authored irregular stamps + grass fringe / simulated art, not runtime');label(scene,(20,36),'Actual HERO5 run8f native192 body150 draw0.5 x world1.6875; N50 house/trees reused. No owner map-layout approval assumed.',sm);walk.append(scene.convert('RGB'))
walk[0].save(out/'map-tex-environment-partial.png');gifPalette=walk[0].quantize(colors=256,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE);gifFrames=[im.quantize(palette=gifPalette,dither=Image.Dither.NONE) for im in walk];gifFrames[0].save(out/'map-tex-route-proof.gif',save_all=True,append_images=gifFrames[1:],duration=100,loop=0,optimize=False)
g=Image.open(out/'map-tex-route-proof.gif')
for i in [0,4,8,12,15]:g.seek(i);g.convert('RGB').save(out/f'map-tex-route-decoded-{i}.png')
m['previews'].update(dict(native='map-tex-native.png',g3OnGrass='map-tex-g3-on-grass.png',g3OnCobble='map-tex-g3-on-cobble.png',walkingRoute='map-tex-route-proof.gif',walkSources=walkSources,routeType='overlapping actual authored road stamps and authored grass overlays only; no geometry-made canonical path or hardstraight boundary',partial=False,environment='map-tex-environment-partial.png',environmentFilenameLegacyNote='filename retained for existing links; all16pieces available, composition remains simulated and owner-layout unapproved',reason='all16 produced; art proof not runtime or an owner-approved layout'));m['previews'].pop('placement',None);(out/'map-tex-kit.json').write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print('Native16/overlay6x3x2/FullHDactual16phase walkingroute GIF ready')
