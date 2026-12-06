"""Technical grid/palette/brightness/seam reconciliation of authored imagegen textures only."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,hashlib,math,itertools,subprocess,random,numpy as np
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[3];OUT=ROOT/'docs/art-previews';PREFIX='n54-lair-ground-tiles';NATIVE=OWN/'native';CAND=OWN/'candidates';NATIVE.mkdir(exist_ok=True);CAND.mkdir(exist_ok=True)
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
def bind(p):return {'path':Path(p).relative_to(ROOT).as_posix(),'sha256':sha(p)}
def write(p,d):Path(p).write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
paths=json.loads((OWN/'generated-paths-tiles.json').read_text('utf8'));KEYS='abcd';raws={k:Image.open(OWN/'raw'/f'lair_tile_scorched_stone_{k}.png').convert('RGB') for k in KEYS};CROP=[320,320,832,832];small={k:np.asarray(im.crop(CROP).resize((128,128),Image.Resampling.LANCZOS)).astype(float) for k,im in raws.items()};target=small['a'][12:-12,12:-12].mean((0,1));normal={}
def periodic(a):
 h,w,c=a.shape;v=np.zeros_like(a);v[0]=a[-1]-a[0];v[-1]=a[0]-a[-1];v[:,0]+=a[:,-1]-a[:,0];v[:,-1]+=a[:,0]-a[:,-1];den=2*np.cos(2*np.pi*np.arange(h)/h)[:,None]+2*np.cos(2*np.pi*np.arange(w)/w)[None,:]-4;den[0,0]=1;s=np.fft.fft2(v,axes=(0,1))/den[:,:,None];s[0,0]=0;return a-np.fft.ifft2(s,axes=(0,1)).real
for k,a in small.items():normal[k]=periodic(a+target-a[12:-12,12:-12].mean((0,1)))
master=normal['a'].copy();master[0]=master[-1]=(master[0]+master[-1])/2;master[:,0]=master[:,-1]=(master[:,0]+master[:,-1])/2;y,x=np.indices((128,128));dist=np.minimum.reduce([x,y,127-x,127-y]);weight=np.sin(np.minimum(dist/12,1)*np.pi/2)**2
matched={k:np.clip(normal[k]*weight[:,:,None]+master*(1-weight[:,:,None]),1,255) for k in KEYS}
training=np.concatenate([a.reshape(-1,3) for a in matched.values()]);palim=Image.fromarray(np.uint8(np.clip(training.reshape(512,128,3),1,255))).quantize(colors=32,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE);pal=np.array(palim.getpalette(),dtype='uint8').reshape(-1,3)[np.unique(np.asarray(palim))];assert len(pal)<=32
def quant(a):
 rgb=np.rint(a).astype('int32').reshape(-1,3);out=np.empty_like(rgb,dtype='uint8')
 for n in range(0,len(rgb),8192):d=rgb[n:n+8192,None,:]-pal.astype('int32')[None,:,:];out[n:n+8192]=pal[np.argmin((d*d).sum(2),axis=1)]
 return out.reshape(128,128,3)
tiles={};records=[];lum=lambda a:np.dot(a[:,:,:3],[.2126,.7152,.0722])
for k,a in matched.items():
 b=quant(a);im=Image.fromarray(b).convert('RGBA');p=NATIVE/f'lair_tile_scorched_stone_{k}.png';im.save(p);q=CAND/p.name;im.resize((512,512),Image.Resampling.NEAREST).save(q);tiles[k]=im;prompt=OWN/'prompts'/f'lair_tile_scorched_stone_{k}.txt';raw=OWN/'raw'/p.name;assert sha(raw)==sha(paths[k]);refs=[ROOT/'art/source/n54/arena/lair-a-city-v2.raw.png']+([OWN/'raw/lair_tile_scorched_stone_a.png'] if k!='a' else []);records.append({'key':p.stem,'mode':'built-in image_gen','file':p.name,'native':bind(p),'candidate':bind(q),'nativeSize':[128,128],'candidateSize':[512,512],'integerEnlargement':4,'drawScale':.5,'worldSize':[64,64],'origin':[0,0],'worldAnchorMode':'tile-grid-world','collider':None,'paletteRGB':len(set(map(tuple,b.reshape(-1,3)))),'alphaValues':[255],'meanLuminance':float(lum(b).mean()),'interiorMeanLuminance':float(lum(b)[12:-12,12:-12].mean()),'raw':bind(raw),'generatedAbsolutePath':paths[k],'originalSHA256':sha(raw),'rawSize':list(raws[k].size),'rawCrop':CROP,'literalPrompt':prompt.read_text('utf8'),'promptFile':bind(prompt),'references':[dict(bind(p),role='Selected scorched-city material/mood only, no source pixels cropped into asset' if i==0 else 'Generated variantA material continuity reference only') for i,p in enumerate(refs)],'rgbaSHA256':rgba(im),'normalization':{'rawToNative':'Common generated-surface crop320320832832 LANCZOS to128 for readable slab size; same4:1 scale allvariants, no bbox fit','brightnessRGBOffset':(target-small[k][12:-12,12:-12].mean((0,1))).tolist(),'seam':'Periodic-plus-smooth FFT decomposition; common A boundary with12px cosine taper; shared32RGB nearest palette, no dithering','seamCleanupIsTechnical':True,'noProceduralSurfacePainting':True}})
assert len({rgba(im) for im in tiles.values()})==4
pairs=[]
for a,b in itertools.product(KEYS,repeat=2):
 aa=np.array(tiles[a]);bb=np.array(tiles[b]);h=bool(np.array_equal(aa[:,-1],bb[:,0]));v=bool(np.array_equal(aa[-1],bb[0]));assert h and v;pairs.append({'a':a,'b':b,'horizontalRGBAEqual':h,'verticalRGBAEqual':v})
corners=[]
for ks in itertools.product(KEYS,repeat=4):
 pts=[np.asarray(tiles[ks[0]])[-1,-1],np.asarray(tiles[ks[1]])[-1,0],np.asarray(tiles[ks[2]])[0,-1],np.asarray(tiles[ks[3]])[0,0]];assert all(np.array_equal(pts[0],p) for p in pts[1:]);corners.append(''.join(ks))
font=ImageFont.load_default(size=16);title=ImageFont.load_default(size=24)
atlas=Image.new('RGB',(1024,370),'#14111e');d=ImageDraw.Draw(atlas);d.text((12,10),'N54 LAIR / SCORCHED CITY FLOOR / SOURCE CANDIDATES',font=title,fill='#ddc6a6')
for i,k in enumerate(KEYS):atlas.paste(tiles[k].resize((256,256),Image.Resampling.NEAREST).convert('RGB'),(i*256,65));d.text((i*256+8,40),f'{k} / native128 / world64',font=font,fill='#c4b9d1')
d.text((12,335),'No lava/pickup-like sparks in playable middle. Low contrast authored paving.',font=font,fill='#c4b9d1');atlas.save(OUT/f'{PREFIX}-atlas.png')
pairview=Image.new('RGB',(1100,1650),'#14111e');d=ImageDraw.Draw(pairview);d.text((12,8),'ALL16 HORIZONTAL + ALL16 VERTICAL PAIRS / NATIVE1x',font=title,fill='#ddc6a6')
for n,(a,b) in enumerate(itertools.product(KEYS,repeat=2)):
 x=n%4*270;y=60+n//4*150;pairview.paste(tiles[a].convert('RGB'),(x,y));pairview.paste(tiles[b].convert('RGB'),(x+128,y));d.text((x,y+130),a+' | '+b,font=font,fill='#c4b9d1');x=n%8*136;y=690+n//8*290;pairview.paste(tiles[a].convert('RGB'),(x,y));pairview.paste(tiles[b].convert('RGB'),(x,y+128));d.text((x,y+260),a+'/'+b,font=font,fill='#c4b9d1')
pairview.save(OUT/f'{PREFIX}-pairs.png');cornerim=Image.new('RGB',(1024,1050),'#14111e');ImageDraw.Draw(cornerim).text((8,5),'ALL256 FOUR-VARIANT CORNER JOINS / 64px SAMPLES',font=font,fill='#ddd0c0')
for n,ks in enumerate(itertools.product(KEYS,repeat=4)):
 x=n%16*64;y=26+n//16*64
 for k,box,off in [(ks[0],(96,96,128,128),(0,0)),(ks[1],(0,96,32,128),(32,0)),(ks[2],(96,0,128,32),(0,32)),(ks[3],(0,0,32,32),(32,32))]:cornerim.paste(tiles[k].crop(box).convert('RGB'),(x+off[0],y+off[1]))
cornerim.save(OUT/f'{PREFIX}-corners.png');seeds=[1807,4409,6911];mixview=Image.new('RGB',(1184,440),'#14111e');mixes=[]
for n,seed in enumerate(seeds):
 rng=random.Random(seed);ks=[rng.choice(KEYS) for _ in range(9)];mix=Image.new('RGBA',(384,384))
 for i,k in enumerate(ks):mix.paste(tiles[k],(i%3*128,i//3*128))
 mix.save(OUT/f'{PREFIX}-random-{seed}.png');mixview.paste(mix.convert('RGB'),(n*400,36));ImageDraw.Draw(mixview).text((n*400+6,8),f'seed{seed} / native1x',font=font,fill='#ddc6a6');mixes.append({'seed':seed,'variants':ks,'preview':bind(OUT/f'{PREFIX}-random-{seed}.png')})
mixview.save(OUT/f'{PREFIX}-random-mixes.png')
CAM=1.6875;BS=CAM*.5;bg=Image.new('RGBA',(2304,1280));rng=random.Random(9014)
for y in range(10):
 for x in range(18):bg.paste(tiles[rng.choice(KEYS)],(x*128,y*128))
proof=bg.resize((1944,1080),Image.Resampling.BILINEAR).crop((0,0,1920,1080));bindings=[]
def place(path,cell,origin,ground,scale,index=0):
 p=ROOT/path;im=Image.open(p).convert('RGBA');im=im.crop((index*cell[0],0,(index+1)*cell[0],cell[1]));r=im.resize((round(im.width*scale*CAM),round(im.height*scale*CAM)),Image.Resampling.BILINEAR);proof.alpha_composite(r,(round(ground[0]-origin[0]*scale*CAM),round(ground[1]-origin[1]*scale*CAM)));bindings.append(dict(bind(p),cell=cell,origin=origin,groundScreen=ground,drawScale=scale,bodyRGBA=rgba(im),readOnly=True));return p
place('art/source/n54/boss-contract-study/dragon-a-384-neutral.png',[384,384],[192,352],[1080,790],1)
place('art/incoming/hero_warrior_legendary_idle_2f.png',[256,256],[128,192],[420,820],.5)
place('art/incoming/mon_lair_axe_idle_2f.png',[256,256],[128,224],[1520,900],.5)
place('art/incoming/mon_lair_brute_idle_2f.png',[256,256],[128,224],[1700,700],.5)
d=ImageDraw.Draw(proof);d.rectangle((0,0,1919,105),fill='#171322');d.text((24,12),'N54 SCORCHED CITY FLOOR / ACTUAL-SCALE ART COMPOSITION',font=title,fill='#ddc6a6');d.text((24,48),'Hero150native x0.5 x1.6875 =126.56screenpx. Selected boss384 study x1 =331world body; not new boss integration.',font=font,fill='#d0c4d8');d.text((24,76),'First4 base tiles only / props and2edge decals pending / no gameplay, layout, collision or balance approval.',font=font,fill='#d0c4d8');proof.convert('RGB').save(OUT/f'{PREFIX}-gameview-1920.png')
scratch=OWN/'scratch/tiles';scratch.mkdir(parents=True,exist_ok=True);cmd=['npm.cmd','run','art','--',f'--out={scratch.as_posix()}']+[str(CAND/r['file']) for r in records];proc=subprocess.run(cmd,cwd=ROOT,text=True,encoding='utf8',errors='replace',capture_output=True);assert proc.returncode==0,proc.stdout+proc.stderr
for r in records:
 actual=Image.open(scratch/r['file']).convert('RGBA');im=tiles[r['file'][-5]];assert actual.size==(128,128) and actual.tobytes()==im.tobytes();assert Image.open(CAND/r['file']).convert('RGBA').tobytes()==im.resize((512,512),Image.Resampling.NEAREST).tobytes();r['pipelineRGBAExact']=True;r['pipelineOutput']=bind(scratch/r['file']);assert not np.any(np.all(np.asarray(im)[:,:,:3]==0,axis=2))
fullMeans=[r['meanLuminance'] for r in records];insideMeans=[r['interiorMeanLuminance'] for r in records];report={'task':'N54-LAIR-GROUND','checkpoint':'first4tiles','sourceOnly':True,'createdCandidates':4,'expectedGroundCandidates':6,'newCanonical':0,'HeadAccepted':False,'CodeAcknowledged':False,'runtimeIntegrated':False,'rawOriginalsByteExact':4,'producerVisualReview':{'nativeAtlas':True,'all16HorizontalVerticalPairs':True,'all256CornerJoins':True,'threeNativeRandomSeeds':True,'actualFHDWithUnchangedActors':True,'observation':'Quiet large stone masses; no hard seam/frame or alternating brightness bands seen.','notHeadAcceptance':True},'brief':bind(ROOT/'art/source/n54/production-brief-20261206.md'),'productionPlan':bind(ROOT/'art/source/n54/production-plan-20261206.json'),'noReferencePixelsCroppedIntoAssets':True,'records':records,'sharedPaletteRGB':pal.tolist(),'geometry':{'nativeTile':[128,128],'worldTile':[64,64],'incomingExactEnlargement':4,'drawScale':.5,'density':2,'colliders':None},'checks':{'horizontalAndVerticalPairings':pairs,'all256CornerJoins':len(corners),'random3x3':mixes,'fullMeanLuminanceSpread':max(fullMeans)-min(fullMeans),'interiorMeanLuminanceSpread':max(insideMeans)-min(insideMeans),'npmCommand':cmd,'npmReturnCode':proc.returncode,'npmStdout':proc.stdout,'inputCandidatePixelsCompared':4*512*512,'fullNativePixelsRGBACompared':4*128*128,'fullRGBAPixelBytesCompared':4*128*128*4,'rawCandidateNativeRGBAExact':True},'readOnlyBodyBindings':bindings,'proof':bind(OUT/f'{PREFIX}-gameview-1920.png'),'builder':bind(__file__),'limitations':['Source-only, not gameplay or activated new boss.','Common boundary reconciliation is not a visual acceptance substitute; Head opens native pairs/corners/random seeds and actual game-scale proof.','No lava or decorative danger in quiet playable centre. Edge decals2remain in authorized next checkpoint.']};write(OWN/'tiles-manifest.json',report);write(OUT/f'{PREFIX}.json',report);print(json.dumps({'pass':True,'tiles':4,'means':fullMeans,'interiorMeans':insideMeans,'spread':report['checks']['fullMeanLuminanceSpread'],'interiorSpread':report['checks']['interiorMeanLuminanceSpread'],'pairs':16,'corners':256,'nativeRGBACompared':4*128*128}))
