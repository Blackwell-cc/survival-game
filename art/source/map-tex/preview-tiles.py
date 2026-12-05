from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import json,random,hashlib
import numpy as np
r=Path('.');s=r/'art/source/map-tex';out=r/'docs/art-previews';m=json.loads((out/'map-tex-kit.json').read_text());hero=json.loads((s/'hero5-proof-sources.json').read_text());font=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',18);small=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',14)
def label(im,xy,t,f=font):ImageDraw.Draw(im).text(xy,t,font=f,fill='#f4e7ce')
natives={a['file']:Image.open(a['nativePath']).convert('RGBA') for a in m['assets']}
contact=Image.new('RGBA',(768,360),'#1a1526')
for i,a in enumerate(m['assets']):
 x=i%3*256;y=i//3*180;contact.alpha_composite(natives[a['file']],(x+64,y+30));label(contact,(x+6,y+6),a['file'].replace('tile_town_',''),small)
contact.save(out/'map-tex-native.png')
seedrecords={}
for fam in ['grass','cobble']:
 proof=Image.new('RGBA',(1152,420),'#1a1526');seedrecords[fam]=[]
 for j,seed in enumerate([19,72,143]):
  rng=random.Random(seed);ids=list('abc')*3;rng.shuffle(ids);seedrecords[fam].append(dict(seed=seed,variants=ids))
  for n,v in enumerate(ids):proof.alpha_composite(natives[f'tile_town_{fam}_{v}.png'],(j*384+n%3*128,36+n//3*128))
  label(proof,(j*384+8,7),f'{fam} seed {seed} / native 1x')
 proof.save(out/f'map-tex-repeat-{fam}.png')
# Native comparison: same native coordinate scale for terrain and hero body, not enlarged hero illustration.
comp=Image.new('RGBA',(1152,500),'#1a1526')
for j,fam in enumerate(['grass','cobble']):
 for y in range(36,500,128):
  for x in range(j*576,(j+1)*576,128):comp.alpha_composite(natives[f'tile_town_{fam}_{"abc"[((x//128)+(y//128))%3]}.png'],(x,y))
 label(comp,(j*576+10,8),f'Native 1x: {fam}128 / HERO5 frame192 body150')
for j,h in enumerate(hero):
 im=Image.open(h['source']).convert('RGBA').crop((0,0,192,192));comp.alpha_composite(im,(28+j*222,220));label(comp,(55+j*222,420),h['className'])
comp.save(out/'map-tex-hero5-native.png')
# Full-HD partial material composition, intended layout has NOT been approved.
scene=Image.new('RGBA',(1920,1080));rng=random.Random(619)
for y in range(0,1080,108):
 for x in range(0,1920,108):
  fam='cobble' if 650<=x<1300 or 650<=y<850 else 'grass';v=rng.choice('abc');im=natives[f'tile_town_{fam}_{v}.png'].resize((108,108),Image.Resampling.NEAREST);scene.alpha_composite(im,(x,y))
kit=json.loads((out/'n50-village-kit.json').read_text());used=[]
def prop(file,px,py):
 a=next(a for a in kit['assets'] if a['file']==file);im=Image.open(r/'art/incoming'/file).convert('RGBA').resize(tuple(a['grid']),Image.Resampling.NEAREST);size=tuple(round(n*.84375) for n in im.size);im=im.resize(size,Image.Resampling.NEAREST);scene.alpha_composite(im,(round(px-size[0]/2),round(py-(a['grid'][1]-2)*.84375)));used.append(file)
prop('prop_town_house_red.png',390,480)
prop('prop_town_tree_oak.png',1510,400)
prop('prop_town_tree_pine.png',1770,540)
prop('prop_town_tree_mushroom.png',260,840)
base=scene.copy();frames=[]
for frame in range(4):
 scene=base.copy()
 for j,h in enumerate(hero):
  im=Image.open(h['source']).convert('RGBA').crop((frame*192,0,(frame+1)*192,192)).resize((162,162),Image.Resampling.NEAREST);scene.alpha_composite(im,(650+j*164,680-round(169*.84375)))
 dr=ImageDraw.Draw(scene);dr.rectangle((0,0,1920,62),fill='#1a1526');label(scene,(20,12),'MAP-TEX partial material study / composed art, not runtime / layout not owner-approved')
 label(scene,(20,38),'Actual HERO5 idle4f, native192 draw0.5 x world1.6875 = 162px canvas / body126.56px; selected N50 props reused read-only',small)
 frames.append(scene.convert('RGB'))
frames[0].save(out/'map-tex-environment-partial.png');frames[0].save(out/'map-tex-hero5-idle-proof.gif',save_all=True,append_images=frames[1:],duration=180,loop=0,optimize=False)
m['previews']=dict(native='map-tex-native.png',repeatGrass='map-tex-repeat-grass.png',repeatCobble='map-tex-repeat-cobble.png',quietFloor='map-tex-hero5-native.png',environment='map-tex-environment-partial.png',actualEncodedGif='map-tex-hero5-idle-proof.gif',partial=True,proofType='composed art study; no runtime/layout approval',seedMatrices=seedrecords,heroWorldScale=.5,renderWorldScale=1.6875,heroCanvasScreen=[162,162],heroBodyScreen=126.5625,reusedN50=sorted(set(used)),floorTileScreen=108)
(out/'map-tex-kit.json').write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n')
print({f:{k:v for k,v in q.items() if k!='variants'} for f,q in m['tileFamilyDiagnostics'].items()})
print('Proofs + actual 4f GIF generated')
