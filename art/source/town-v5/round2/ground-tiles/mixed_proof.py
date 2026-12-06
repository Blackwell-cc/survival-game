"""Four new floor tiles with actual W1 fringe snapshots; one readonly actor at real camera."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,hashlib,random,shutil
O=Path(__file__).resolve().parent;R=O.parents[4];OUT=R/'docs/art-previews';P='town-v5-r2-tiles';m=json.loads((O/'manifest.json').read_text('utf8'));REF=O/'references';REF.mkdir(exist_ok=True);W1=Path('D:/UPCLASS-W1');w=json.loads((W1/'art/source/town-v5/round2/grass-edges/manifest.json').read_text('utf8'));snap=[]
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def bind(p):return {'path':Path(p).relative_to(R).as_posix(),'sha256':sha(p)}
def dump(p,d):Path(p).write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
fringes=[]
for r in w['records'][:3]:
 src=W1/r['nativePath'];assert sha(src)==r['nativeSHA256'];dest=REF/('w1-'+r['file']);shutil.copyfile(src,dest);fringes.append(Image.open(dest).convert('RGBA'));snap.append({**bind(dest),'expectedProducerRepoPath':r['nativePath'],'producerLocalCommit':'18a753943bcc1343dd57cc7c8eec3ec4b70d230f','previewOnlyNotW2ProducedAsset':True})
tiles={r['id']:Image.open(R/r['nativePath']).convert('RGBA') for r in m['records']};cam=1.6875;ts=108;game=Image.new('RGBA',(1920,1080));rng=random.Random(73);layout=[]
for y in range(0,1080,ts):
 row=[]
 for x in range(0,1920,ts):
  family='grass' if y<567 else 'cobble';key=family+'_'+rng.choice(['a','b']);game.paste(tiles[key].resize((ts,ts),Image.Resampling.BILINEAR),(x,y));row.append(key)
 layout.append(row)
# Cover lower material from the exact grassband end; constant input-camera phase retained.
for y in range(567,1080,108):
 for x in range(0,1920,108):game.paste(tiles['cobble_'+rng.choice(['a','b'])].resize((108,108),Image.Resampling.BILINEAR),(x,y))
for x in range(0,1920,108):game.paste(tiles['grass_a'].resize((108,108),Image.Resampling.BILINEAR).crop((0,0,108,27)),(x,540))
placements=[]
for i,x in enumerate(range(0,1920,216)):
 n=i%3;q=fringes[n].resize((216,68),Image.Resampling.BILINEAR);game.alpha_composite(q,(x,540));placements.append({'source':snap[n]['path'],'index':n,'screenTopLeft':[x,540],'screenSize':[216,68],'nativeSize':[256,80],'worldSize':[128,40]})
baseline=json.loads((R/'art/source/town-v5/round2/read-only-baseline.json').read_text('utf8'));actor=baseline['actors'][0];bp=R/actor['file'];assert sha(bp)==actor['sha256'];body=Image.open(bp).convert('RGBA').crop((0,0,192,192));scale=.5*cam;ground=[960,780];game.alpha_composite(body.resize((162,162),Image.Resampling.BILINEAR),(round(ground[0]-96*scale),round(ground[1]-169*scale)));d=ImageDraw.Draw(game);F=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',19);S=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',13);d.rectangle((0,0,1919,119),fill='#211d28');d.text((26,18),'FOUR FLOOR TILES + ACTUAL W1 GRASS FRINGES / CAMERA1.6875 / HERO127px',font=F,fill='#f1dfb9');d.text((26,56),'Read-only source snapshots. Joined strip material test, not final PartA layout/corner/terrace acceptance or runtime capture.',font=S,fill='#d6c9dc');d.text((26,84),'Grass/cobble128native=64world; W1fringe256x80native=128x40world. Same actual sharedgreens; no source objects painted here.',font=S,fill='#d6c9dc');gp=OUT/f'{P}-mixed-game-scale.png';game.convert('RGB').save(gp);zoom=game.crop((540,490,1380,680)).resize((1680,380),Image.Resampling.NEAREST);zp=OUT/f'{P}-mixed-join-2x.png';zoom.convert('RGB').save(zp);data={'sourceTiles':[bind(R/r['nativePath']) for r in m['records']],'W1fringeSnapshots':snap,'outputs':[bind(gp),bind(zp)],'camera':cam,'hero':bind(bp),'heroBodyScreen':126.5625,'placements':placements,'floorMixSeed':73,'straightStripTestOnlyNotFinalLayout':True,'noNewW1ShapePainted':True,'runtimeIntegrated':False,'builder':bind(Path(__file__))};dump(O/'mixed-proof.json',data);m['mixedProof']=bind(O/'mixed-proof.json');dump(O/'manifest.json',m);print(json.dumps({'fourTiles':4,'readonlyW1fringes':3,'actualHeroScreen':126.5625,'outputs':data['outputs']}))
