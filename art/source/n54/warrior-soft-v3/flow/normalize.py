"""Technical smooth RGBA normalization only; all three VFX shapes are image_gen originals."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,hashlib,math,subprocess
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[4];OUT=ROOT/'docs/art-previews';PREFIX='n54-warrior-v3-flow'
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
def rel(p):return Path(p).relative_to(ROOT).as_posix()
def bind(p):return {'path':rel(p),'sha256':sha(p)}
def dump(p,x):Path(p).write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
NAMES={'crescent_sweep':'fx_legend_warrior_crescent_sweep_smooth.png','sword_wave':'fx_legend_warrior_sword_wave_smooth.png','charge_trail':'fx_legend_warrior_charge_trail_smooth.png'}
SOURCES={'crescent_sweep':'crescent_sweep','sword_wave':'sword_wave_clean','charge_trail':'charge_trail'}
GEN=json.loads((OWN/'generation.json').read_text(encoding='utf-8'));PRE={};recipes={};train=[]
for key,name in NAMES.items():
 e=next(e for e in GEN if e['key']==SOURCES[key]);p=ROOT/e['rawPath'];assert sha(p)==e['rawSHA256']==e['originalSHA256'];im=Image.open(p).convert('RGBA');assert im.getchannel('A').getextrema()[0]==0,'Opaque plate requires built-in repair, never a script cutout'
 # Full source canvas, fixed448-longside within512, no alpha-box crop or effect painting.
 s=448/max(im.size);dx=(512-im.width*s)/2;dy=(512-im.height*s)/2;inv=[1/s,0,-dx/s,0,1/s,-dy/s]
 f=im.convert('RGBa').transform((512,512),Image.Transform.AFFINE,inv,resample=Image.Resampling.BICUBIC,fillcolor=(0,0,0,0)).convert('RGBA');a=np.array(f);px=a[(a[:,:,3]>=8),:3];r,g,b=[px[:,i].astype(np.int16) for i in range(3)];noise=((r>220)&(g<25)&(b<25))|((b>220)&(r<25)&(g<25));train.append(px[~noise][::2]);PRE[key]=f
 edge=np.concatenate([np.array(im)[0,:,3],np.array(im)[-1,:,3],np.array(im)[:,0,3],np.array(im)[:,-1,3]])
 recipes[key]={'activeSourceKey':SOURCES[key],'raw':bind(p),'rawSize':list(im.size),'rawAlphaExtrema':im.getchannel('A').getextrema(),'fullCanvasNoCrop':[0,0,im.width,im.height],'uniformRawToNativeScale':s,'translation':[dx,dy],'inverseAffine':inv,'resample':'premultiplied RGBA BICUBIC; uniform aspect retained','rawBorderMaximumAlpha':int(edge.max()),'alphaThresholdApplied':False,'alphaQuantizationApplied':False,'alphaPolicy':'Exact resampled8bit channel retained; no five-level alpha, no128cutoff, no mask/fakecutout'}
samples=np.concatenate(train);w=1024;pad=(-len(samples))%w;samples=np.concatenate([samples,np.repeat(samples[-1:],pad,axis=0)]);training=Image.fromarray(samples.reshape((-1,w,3)));palette=training.quantize(colors=128,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE);rgb=[palette.getpalette()[i:i+3] for i in range(0,384,3)];palette.putpalette(sum(rgb,[])+rgb[-1]*128);dump(OWN/'palette.json',{'scope':'shared128RGB across3staticFLOWmasters','RGB':rgb,'alpha':'separatecontinuous8bitchannel, not palette alpha','dither':False})
FX={};records=[]
for key,name in NAMES.items():
 f=PRE[key];alpha=f.getchannel('A');ready=f.convert('RGB').quantize(palette=palette,dither=Image.Dither.NONE).convert('RGBA');ready.putalpha(alpha);a=np.array(ready);a[a[:,:,3]==0]=0;ready=Image.fromarray(a);assert ready.getchannel('A').tobytes()==alpha.tobytes();colours={v[:3] for v in ready.get_flattened_data() if v[3]};levels=sorted(set(alpha.get_flattened_data()));assert len(colours)<=128 and len(levels)>64;bounds=ready.getbbox();margins=[bounds[0],bounds[1],512-bounds[2],512-bounds[3]];assert min(margins)>=2
 p=OWN/'native'/name;ready.save(p);candidate=OWN/'candidates'/name;large=ready.resize((1024,1024),Image.Resampling.NEAREST);large.save(candidate);assert large.resize((512,512),Image.Resampling.NEAREST).tobytes()==ready.tobytes();FX[key]=ready
 core=np.array(ready);mask=(core[:,:,3]>=200)&(core[:,:,0]>=220)&(core[:,:,1]>=145)&(core[:,:,2]>=200);ys,xs=np.where(mask);assert len(xs)>0;corebounds=[int(xs.min()),int(ys.min()),int(xs.max()+1),int(ys.max()+1)]
 recipes[key].update(visibleRGBCount=len(colours),alphaLevelCount=len(levels),alphaLevels=levels,alphaChannelByteExactToResampledSource=True,bounds=bounds,margins=margins,brightCoreDefinition='A>=200,R>=220,G>=145,B>=200; descriptive geometry only, not damage radius',brightCoreBounds=corebounds,brightCoreCentroid=[float(xs.mean()),float(ys.mean())])
 records.append({'key':key,'file':name,'native':bind(p),'candidate':bind(candidate),'candidateIncomingPath':'art/incoming/'+name,'nativeSize':[512,512],'inputSize':[1024,1024],'integerEnlargement':2,'nativeRGBA_SHA256':rgba(ready),'candidateRGBA_SHA256':rgba(large),'normalization':recipes[key],'featureMeasurementStatus':'pending manual core/origin measurement, no glowbbox used as emitter'})
font=ImageFont.load_default(size=20);small=ImageFont.load_default(size=15);groundpath=ROOT/'art/incoming/lair_tile_scorched_stone_a.png';ground=Image.open(groundpath).convert('RGBA').resize((108,108),Image.Resampling.BILINEAR)
def bg(size,lair=False):
 im=Image.new('RGBA',size,(27,23,41,255))
 if lair:
  for y in range(0,size[1],108):
   for x in range(0,size[0],108):im.alpha_composite(ground,(x,y))
 return im
atlas=Image.new('RGBA',(1536,1104),(27,23,41,255));d=ImageDraw.Draw(atlas)
for j,(key,f) in enumerate(FX.items()):
 for row in range(2):
  b=bg((512,512),row==1);b.alpha_composite(f);atlas.alpha_composite(b,(j*512,row*552+40));d.text((j*512+12,row*552+9),key+' / '+('actual lair' if row else 'dark')+' / native512',font=small,fill='#eed2e6')
atlas.convert('RGB').save(OUT/f'{PREFIX}-masters.png')
cmd=['npm.cmd','run','art','--','--out='+str(OWN/'scratch/pipeline')]+[str(ROOT/e['candidate']['path']) for e in records];pr=subprocess.run(cmd,cwd=ROOT,capture_output=True,text=True,encoding='utf-8',errors='replace');checks=[]
if pr.returncode==0:
 for e in records:
  p=OWN/'scratch/pipeline'/e['file'];im=Image.open(p).convert('RGBA');native=FX[e['key']];assert im.size==(512,512) and im.tobytes()==native.tobytes();checks.append({'key':e['key'],'pipelineFile':bind(p),'RGBAexactIncludingAllAlpha':True,'nativePixels':512*512,'RGBAbytes':512*512*4})
pipeline={'command':cmd,'returnCode':pr.returncode,'stdout':pr.stdout,'stderr':pr.stderr,'checks':checks};dump(OWN/'pipeline-check.json',pipeline)
report={'task':'N54-WARRIOR-V3-FLOW','status':'three static source candidates, Head review pending','staticMasters':3,'authoredAnimationFrames':0,'imageGenActiveAssets':3,'native':512,'inputInteger2':1024,'colourScope':'one shared128RGB kit palette; continuous independent8bitalpha','records':records,'sourceProvenance':bind(OWN/'generation.json'),'builder':bind(__file__),'palette':bind(OWN/'palette.json'),'actualLairFloor':bind(groundpath),'pipeline':pipeline,'actorPNGChanged':False,'runtimeCapture':False,'CodeIntegrated':False,'HeadAccepted':False,'damageRadiusOrPowerAssigned':False}
dump(OUT/f'{PREFIX}-masters.json',report);print(json.dumps({'masters':3,'native':512,'alphaLevels':[e['normalization']['alphaLevelCount'] for e in records],'RGB':[e['normalization']['visibleRGBCount'] for e in records],'npm':pr.returncode,'fullRGBAexact':len(checks)}))
