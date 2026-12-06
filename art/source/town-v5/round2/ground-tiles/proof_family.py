"""Native self-repeat and random mixes + constant-camera proof and exact-grid pipeline."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,hashlib,random,subprocess,sys
O=Path(__file__).resolve().parent;R=O.parents[4];OUT=R/'docs/art-previews';family=sys.argv[1];P='town-v5-r2-tiles-'+family;m=json.loads((O/'manifest.json').read_text('utf8'));rs=[r for r in m['records'] if r['id'].startswith(family+'_')];assert len(rs)==2;ims=[Image.open(R/r['nativePath']).convert('RGBA') for r in rs];F=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',18);S=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',12)
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def bind(p):return {'path':Path(p).relative_to(R).as_posix(),'sha256':sha(p)}
def dump(p,d):Path(p).write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
def repeated(layout):
 im=Image.new('RGBA',(len(layout[0])*128,len(layout)*128))
 for y,row in enumerate(layout):
  for x,n in enumerate(row):im.paste(ims[n],(x*128,y*128))
 return im
seeds=[17,61,109];layouts=[];randomBoard=Image.new('RGB',(1152,424),'#231e2c');d=ImageDraw.Draw(randomBoard)
for i,seed in enumerate(seeds):
 rng=random.Random(seed);layout=[[rng.randrange(2) for x in range(3)] for y in range(3)];randomBoard.paste(repeated(layout).convert('RGB'),(i*384,40));d.text((i*384+8,9),family+' random3x3 seed'+str(seed)+' / NATIVE1x',font=S,fill='#ede0c2');layouts.append({'seed':seed,'layout':layout})
rp=OUT/f'{P}-random3seeds.png';randomBoard.save(rp);only=Image.new('RGB',(768,424),'#231e2c');d=ImageDraw.Draw(only)
for i in range(2):only.paste(repeated([[i]*3 for y in range(3)]).convert('RGB'),(i*384,40));d.text((i*384+8,9),rs[i]['id']+' SELF REPEAT3x3 native1x',font=S,fill='#ede0c2')
sp=OUT/f'{P}-self-repeat.png';only.save(sp);pair=Image.new('RGB',(512,296),'#231e2c');d=ImageDraw.Draw(pair)
for i,im in enumerate(ims):pair.paste(im.resize((256,256),Image.Resampling.NEAREST).convert('RGB'),(i*256,40));d.text((i*256+8,9),rs[i]['id']+' native2x',font=S,fill='#ede0c2')
pp=OUT/f'{P}-native2x.png';pair.save(pp)
baseline=json.loads((R/'art/source/town-v5/round2/read-only-baseline.json').read_text('utf8'));actor=baseline['actors'][0];bodyPath=R/actor['file'];assert sha(bodyPath)==actor['sha256'];sheet=Image.open(bodyPath).convert('RGBA');assert sheet.height==192;body=sheet.crop((0,0,192,192));game=Image.new('RGBA',(1920,1080));rng=random.Random(73);layout=[]
for y in range(0,1080,108):
 row=[]
 for x in range(0,1920,108):
  n=rng.randrange(2);game.paste(ims[n].resize((108,108),Image.Resampling.BILINEAR),(x,y));row.append(n)
 layout.append(row)
scale=.5*1.6875;ground=[960,760];game.alpha_composite(body.resize((162,162),Image.Resampling.BILINEAR),(round(ground[0]-96*scale),round(ground[1]-169*scale)));d=ImageDraw.Draw(game);d.rectangle((0,0,1919,119),fill='#231e2c');d.text((26,18),family.upper()+' A/B SOURCE MIX / ACTUAL CAMERA1.6875 / NO GRID OVERLAY',font=F,fill='#ede0c2');d.text((26,54),'Tile128native xdraw.5 =64world =108screen. Unchanged hero150 x.5 x1.6875 =126.5625screen px.',font=S,fill='#d1c7d7');d.text((26,80),'Source texture proof only, not final town layout/runtime. Repetition tested independently from exact matching edges.',font=S,fill='#d1c7d7');gp=OUT/f'{P}-game-scale.png';game.convert('RGB').save(gp)
checkdir=Path('D:/UPCLASS-W2-TOWN-R2-TILES-CHECK');cmd=['npm.cmd','run','art','--','--out='+checkdir.as_posix()]+[str(R/r['candidatePath']) for r in rs];proc=subprocess.run(cmd,cwd=R,capture_output=True,text=True);assert proc.returncode==0,proc.stdout+proc.stderr;checks=[]
for rec,im in zip(rs,ims):
 inp=Image.open(R/rec['candidatePath']).convert('RGBA');out=Image.open(checkdir/rec['file']).convert('RGBA');a=np.array(im);assert im.size==out.size==(128,128) and inp.size==(256,256);assert inp.tobytes()==im.resize((256,256),Image.Resampling.NEAREST).tobytes() and out.tobytes()==im.tobytes();assert np.all(a[:,:,3]==255);col=set(map(tuple,a[:,:,:3].reshape((-1,3)).tolist()));assert len(col)<=32 and (0,0,0) not in col;assert sha(R/rec['source']['raw']['path'])==rec['source']['originalSHA256']==sha(rec['source']['generatedAbsolutePath']);checks.append({'id':rec['id'],'fullRGBAExact':True,'nativePixels':16384,'visibleRGB':len(col),'outSize':[128,128],'sourceRGBA_SHA256':hashlib.sha256(im.tobytes()).hexdigest(),'outputPNG_SHA256':sha(checkdir/rec['file'])})
seam=[]
for ia,a in enumerate(ims):
 for ib,b in enumerate(ims):
  aa=np.array(a);bb=np.array(b);horizontal=int(np.max(np.abs(aa[:,-1].astype(int)-bb[:,0].astype(int))));vertical=int(np.max(np.abs(aa[-1].astype(int)-bb[0].astype(int))));assert horizontal==vertical==0;seam.append({'from':rs[ia]['id'],'to':rs[ib]['id'],'rightToLeftMaxRGBA':horizontal,'bottomToTopMaxRGBA':vertical})
report={'family':family,'sourcePair':[{'native':bind(R/r['nativePath']),'candidate':bind(R/r['candidatePath'])} for r in rs],'pipeline':{'command':cmd,'returnCode':proc.returncode,'stdout':proc.stdout,'stderr':proc.stderr,'passed':True,'checks':checks,'nativePixels':32768,'RGBABytes':131072},'seamPairChecks':seam,'edgeEqualityIsNotVisualPass':True,'random3x3Layouts':layouts,'outputs':[bind(p) for p in [rp,sp,pp,gp]],'camera':1.6875,'tileWorld':[64,64],'tileScreen':[108,108],'hero':bind(bodyPath),'heroBodyScreen':126.5625,'gameMixLayoutSeed73':layout,'producerVisualReviewCompleted':False,'HeadAccepted':False,'newCanonical':0,'runtimeIntegrated':False,'builder':bind(Path(__file__))};dump(O/f'{family}-proof.json',report);m[family+'Proof']=bind(O/f'{family}-proof.json');dump(O/'manifest.json',m);print(json.dumps({'family':family,'COPY':2,'nativePixels':32768,'RGBABytes':131072,'allPairEdgeDeltas':0,'previewFiles':4}))
