from PIL import Image,ImageDraw,ImageFont,ImageSequence
from pathlib import Path
import json,random,hashlib,numpy as np
r=Path('.');s=r/'art/source/map-tex';out=r/'docs/art-previews';m=json.loads((out/'map-tex-kit.json').read_text(encoding='utf-8'));h5=json.loads((s/'hero5-proof-sources.json').read_text());font=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',18);sm=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',14);native={a['file']:Image.open(a['nativePath']).convert('RGBA') for a in m['assets']}
def label(im,xy,t,f=font):ImageDraw.Draw(im).text(xy,t,font=f,fill='#f4e7ce')
def ground(w,h,fam,ts,seed):
 im=Image.new('RGBA',(w,h));rng=random.Random(seed)
 for y in range(0,h,ts):
  for x in range(0,w,ts):im.alpha_composite(native[f'tile_town_{fam}_{rng.choice("abc")}.png'].resize((ts,ts),Image.Resampling.NEAREST),(x,y))
 return im
contact=Image.new('RGBA',(960,680),'#1a1526')
for i,a in enumerate(m['assets']):
 x=(i%3)*320;y=(i//3)*160 if i<6 else 320
 if i<6:contact.alpha_composite(native[a['file']],(x+96,y+24));label(contact,(x+8,y+3),a['file'].replace('tile_town_',''),sm)
for j,a in enumerate(m['assets'][6:]):
 x=[0,230,460,800][j];im=native[a['file']];contact.alpha_composite(im,(x,388));label(contact,(x+4,350),a['file'].replace('tile_town_patch_','').replace('prop_env_',''),sm)
contact.save(out/'map-tex-native.png')
proof=Image.new('RGBA',(960,900),'#1a1526')
for row,bg in enumerate(['grass','cobble','dark']):
 tile=ground(960,300,bg,128,42) if bg!='dark' else Image.new('RGBA',(960,300),'#1a1526');proof.alpha_composite(tile,(0,row*300));label(proof,(10,row*300+5),f'Native 1x / {bg} / authored foliage + masonry')
 for x,a in zip([20,230,440,790],m['assets'][6:]):proof.alpha_composite(native[a['file']],(x,row*300+45))
proof.save(out/'map-tex-additions-backgrounds.png')
# Curve is a simulated placement mask for real tile art, never a canonical asset.
scene=ground(1920,1080,'grass',108,619);stone=ground(1920,1080,'cobble',108,911);yy,xx=np.indices((1080,1920));centre=960+110*np.sin((yy-200)/240);half=270+30*np.cos(yy/175);mask=(abs(xx-centre)<half).astype('uint8')*255;scene=Image.composite(stone,scene,Image.fromarray(mask,'L')).convert('RGBA')
def overlay(file,cx,feet):
 im=native[file];im=im.resize((round(im.width*.84375),round(im.height*.84375)),Image.Resampling.NEAREST);a=next(a for a in m['assets'] if a['file']==file);origin=a['groundOrigin'];scene.alpha_composite(im,(round(cx-origin[0]*.84375),round(feet-origin[1]*.84375)))
for y in [170,300,440,610,800,960]:
 for side in [-1,1]:
  c=960+110*np.sin((y-200)/240);half=270+30*np.cos(y/175);overlay('tile_town_patch_moss_edge.png',c+side*half,y);overlay('tile_town_patch_leaf_litter.png',c+side*(half+38),y+28)
overlay('prop_env_ruined_wall_moss.png',540,615);overlay('prop_env_broken_pillar_moss.png',1435,805)
kit=json.loads((out/'n50-village-kit.json').read_text());used=[]
for file,cx,feet in [('prop_town_house_red.png',350,470),('prop_town_tree_oak.png',1510,400),('prop_town_tree_pine.png',1740,590),('prop_town_tree_mushroom.png',250,900)]:
 a=next(a for a in kit['assets'] if a['file']==file);im=Image.open(r/'art/incoming'/file).convert('RGBA').resize(a['grid'],Image.Resampling.NEAREST);im=im.resize(tuple(round(v*.84375) for v in im.size),Image.Resampling.NEAREST);scene.alpha_composite(im,(round(cx-im.width/2),round(feet-(a['grid'][1]-2)*.84375)));used.append(file)
base=scene.copy();frames=[]
for fr in range(4):
 scene=base.copy()
 for j,h in enumerate(h5):
  im=Image.open(h['source']).convert('RGBA').crop((192*fr,0,192*(fr+1),192)).resize((162,162),Image.Resampling.NEAREST);scene.alpha_composite(im,(570+j*170,730-round(169*.84375)))
 ImageDraw.Draw(scene).rectangle((0,0,1920,62),fill='#1a1526');label(scene,(20,10),'MAP-TEX material proof / all10 authored assets / simulated placement, not runtime / layout not owner-approved');label(scene,(20,36),'Actual HERO5 idle4f native192 body150 draw0.5 x world1.6875; N50 house/trees reused read-only. Transition stamps pending compatibility extension.',sm);frames.append(scene.convert('RGB'))
frames[0].save(out/'map-tex-environment-partial.png');frames[0].save(out/'map-tex-hero5-idle-proof.gif',save_all=True,append_images=frames[1:],duration=180,loop=0,optimize=False)
gif=Image.open(out/'map-tex-hero5-idle-proof.gif')
for i,fr in enumerate(ImageSequence.Iterator(gif)):fr.convert('RGB').save(out/f'map-tex-idle-decoded-{i}.png')
m['previews']['allPieces']='map-tex-additions-backgrounds.png';m['previews']['environment']='map-tex-environment-partial.png';m['previews']['partial']=True;m['previews']['reason']='All10 original request assets shown; matching legacy transition replacements are a separately claimed extension not yet delivered. Layout and integration remain unapproved.';m['previews']['placement']='Curved simulated path uses actual grass/cobble pixels under a composition-only mask. Real generated moss/leaf overlays, no reference crops or invented props.';(out/'map-tex-kit.json').write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print('all10 native/background proof/FHD+actual4phaseGIF saved')
