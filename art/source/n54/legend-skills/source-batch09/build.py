"""Technical normalization and art composition only. Does not paint authored effects."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageChops,ImageSequence
import json,hashlib,math,numpy as np
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[4];OUT=ROOT/'docs/art-previews';CFG=json.loads((OWN/'settings.json').read_text('utf8'));B=CFG['batch'];PREFIX=f'n54-legend-skills-batch{B}';INS=OWN/'inspection';INS.mkdir(exist_ok=True)
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
def bind(p):return {'path':Path(p).relative_to(ROOT).as_posix(),'sha256':sha(p)}
def write(p,d):Path(p).write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
paths=json.loads((OWN/'generator-paths.json').read_text('utf8'));defs={x['key']:x for x in CFG['assets']};training=[]
def fringe(a):return ((a[:,:,0]>190)&(a[:,:,1]<65)&(a[:,:,2]<85))|((a[:,:,2]>190)&(a[:,:,0]<65)&(a[:,:,1]<65))
for key in defs:
 a=np.asarray(Image.open(OWN/'raw'/f'{key}.png').convert('RGBA').resize((512,512),Image.Resampling.BICUBIC));m=(a[:,:,3]>=192)&~fringe(a);training.append(a[m][:,:3])
p=np.concatenate(training);w=2048;h=math.ceil(len(p)/w);pad=np.empty((w*h,3),dtype='uint8');pad[:len(p)]=p;pad[len(p):]=p[-1];palim=Image.fromarray(pad.reshape(h,w,3)).quantize(colors=64,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE);pal=np.array(palim.getpalette(),dtype='uint8').reshape(-1,3)[np.unique(np.asarray(palim))];assert len(pal)<=64
records=[];FX={}
for key,d in defs.items():
 raw=OWN/'raw'/f'{key}.png';assert sha(raw)==sha(paths[key]);im=Image.open(raw).convert('RGBA');w,h=im.size;assert w%2==h%2==0;q=[w//2,h//2];scale=256/max(q);frames=[];infos=[]
 for i in range(4):
  rect=[i%2*q[0],i//2*q[1],(i%2+1)*q[0],(i//2+1)*q[1]];crop=im.crop(rect);a=np.array(crop);haze=(a[:,:,3]>0)&(a[:,:,3]<128)&(a[:,:,:3].max(2)-a[:,:,:3].min(2)<50);low=(a[:,:,3]>0)&(a[:,:,3]<32);cleanup={'rawNonzeroAlpha':int((a[:,:,3]>0).sum()),'alphaBelow32Cleared':int(low.sum()),'lowAlphaNeutralHazeCleared':int(haze.sum()),'saturatedRedBlueRawPixelsAlpha32Plus':int(((a[:,:,3]>=32)&fringe(a)).sum())};a[low|haze,3]=0;crop=Image.fromarray(a);anchor=d['anchors'][i];origin=d['origin'];dx=origin[0]-anchor[0]*scale;dy=origin[1]-anchor[1]*scale
  f=crop.transform((256,256),Image.Transform.AFFINE,(1/scale,0,-dx/scale,0,1/scale,-dy/scale),resample=Image.Resampling.BICUBIC);a=np.array(f);a[:,:,3]=np.where(a[:,:,3]<32,0,np.where(a[:,:,3]<96,64,np.where(a[:,:,3]<160,128,np.where(a[:,:,3]<224,192,255))));m=a[:,:,3]>0;rgb=a[m][:,:3].astype('int32');result=np.empty((len(rgb),3),dtype='uint8')
  for n in range(0,len(rgb),8192):
   delta=rgb[n:n+8192,None,:]-pal.astype('int32')[None,:,:];result[n:n+8192]=pal[np.argmin((delta*delta).sum(2),axis=1)]
  changed=int(np.any(a[m][:,:3]!=result,axis=1).sum());a[m,:3]=result;a[~m]=0;f=Image.fromarray(a);bb=f.getbbox();assert bb and min(bb[0],bb[1],256-bb[2],256-bb[3])>=2,(key,i,bb);assert not (m&fringe(a)).any();cleanup.update({'nativeRGBMappedPixels':changed,'saturatedRedBlueNativeRemaining':0});f.save(INS/f'{key}-phase{i}.png');frames.append(f);infos.append({'index':i,'phase':d['phases'][i],'rawCrop':rect,'rawLocalSemanticAnchor':anchor,'nativeOrigin':origin,'commonRawToInspectionScale':scale,'translationOnlyToAlignMeasuredSocket':[dx,dy],'bounds':list(bb),'rgbaSha256':rgba(f),'alphaValues':list(map(int,np.unique(a[:,:,3]))),'technicalCleanupCounts':cleanup})
 assert len({x['rgbaSha256'] for x in infos})==4;sheet=Image.new('RGBA',(1024,256));colors=set()
 for i,f in enumerate(frames):sheet.paste(f,(i*256,0));a=np.asarray(f);colors.update(map(tuple,a[a[:,:,3]>0][:,:3]))
 assert len(colors)<=64;dest=INS/f'{key}_4f.png';sheet.save(dest);FX[key]=frames;prompt=OWN/'prompts'/f'{key}.txt';refs=[ROOT/'art/source/n54/owner-selected-legendary.png',ROOT/f'art/incoming/hero_warrior_legendary_{d["referenceState"]}_{"2f" if d["referenceState"]=="idle" else "4f"}.png']
 records.append({'key':key,'skillId':d['skillId'],'mode':'built-in image_gen','generatedAbsolutePath':paths[key],'originalSHA256':sha(raw),'raw':bind(raw),'rawSize':[w,h],'promptFile':bind(prompt),'literalPrompt':prompt.read_text('utf8'),'references':[dict(bind(p),role='owner selected colour/material only, no reference pixels reused' if i==0 else 'actual unchanged Warrior body/weapon/scale reference only') for i,p in enumerate(refs)],'inspectionSheet':bind(dest),'inspectionCell':256,'inspectionDimensions':[1024,256],'paletteRGBCount':len(colors),'frames':infos,'proposedWorldAnchorMode':d['mode'],'targetBodyAnchor':d['socket'],'attachmentOffsetNativeProposal':[0,0] if d['mode'] in ['actor-local','actor-ground','start-world','trail-world'] else None,'socketStatus':'Measured generated semantic origin; actual actor socket from selected rig. FX range/clock proposals remain Code-owned.','sourceOnly':True,'canonicalDimensionsApproved':False})
for rec in records:
 d=defs[rec['key']]
 if 'tipAnchors' in d:
  rec['sourceEntityCount']=1;rec['bakedOrbitCount']=None;rec['headingConvention']='Source points right; Code rotates FX entity only, never the body.'
  for f,info,tip in zip(FX[rec['key']],rec['frames'],d['tipAnchors']):
   desired=np.array(d['origin'])+(np.array(tip)-np.array(info['rawLocalSemanticAnchor']))*info['commonRawToInspectionScale'];a=np.array(f);ys,xs=np.where(a[:,:,3]>=128);dist=(xs-desired[0])**2+(ys-desired[1])**2;n=int(np.argmin(dist));actual=[int(xs[n]),int(ys[n])];assert dist[n]<16;info['nativeSockets']={'core':d['origin'],'tip':actual};info['rawLocalTipMeasured']=tip;info['tipPointAlpha']=int(a[actual[1],actual[0],3])
write(OWN/'generation.json',{'task':'N54-LSKILL-'+B,'generatedActiveSourceSheets':len(records),'builtInCalls':len(paths),'authoredActiveFXPhases':len(records)*4,'newCanonical':0,'sharedWholeClassPalettes':{'warrior':pal.tolist()},'cleanupPolicy':{'alphaBelow32':0,'lowAlphaNeutralHazeBelow128Removed':True,'neutralChromaMax':50,'preserveHighAlphaWhites':True,'redBlueArtifactExcludedFromPaletteTraining':True},'history':[],'records':records})
FONT=ImageFont.load_default(size=17);SM=ImageFont.load_default(size=13);TITLE=ImageFont.load_default(size=25);grasspath=ROOT/'art/incoming/tile_town_grass_a.png';grass=Image.open(grasspath).convert('RGBA').resize((108,108),Image.Resampling.BILINEAR)
def bg(size,on=True):
 out=Image.new('RGBA',size,'#171423')
 if on:
  for y in range(0,size[1],108):
   for x in range(0,size[0],108):out.alpha_composite(grass,(x,y))
  out.alpha_composite(Image.new('RGBA',size,(7,10,20,64)))
 return out
atlas=Image.new('RGBA',(2048,60+len(FX)*304),'#13111d');dr=ImageDraw.Draw(atlas);dr.text((18,12),f'N54-LSKILL-{B} / {len(FX)} SOURCE SHEETS / {len(FX)*4} AUTHORED PHASES / ART PROOF ONLY',font=TITLE,fill='#efd5a5')
for row,(key,fs) in enumerate(FX.items()):
 for i,f in enumerate(fs):
  x=i*512;y=60+row*304
  for side in range(2):tile=bg((256,256),bool(side));tile.alpha_composite(f);atlas.alpha_composite(tile,(x+side*256,y+35))
  dr.text((x+6,y+4),f'{key} / {i}: {defs[key]["phases"][i]}',font=SM,fill='#eadbea')
atlas.convert('RGB').save(OUT/f'{PREFIX}-phases.png');effectproof=[]
for phase in range(4):
 out=Image.new('RGBA',(320*len(FX),365),'#171423');dr=ImageDraw.Draw(out);dr.text((12,6),'FOUR AUTHOR-DRAWN PHASES / NATIVE256 / NOT GAMEPLAY EVENTS',font=FONT,fill='#efdbad')
 for col,(key,fs) in enumerate(FX.items()):tile=bg((320,288));tile.alpha_composite(fs[phase],(32,16));out.alpha_composite(tile,(col*320,55));dr.text((col*320+7,35),key.replace('warrior-',''),font=SM,fill='#eadbea');dr.text((col*320+7,346),defs[key]['phases'][phase],font=SM,fill='#eadbea')
 effectproof.append(out.convert('RGB'))
effectproof[0].save(OUT/f'{PREFIX}-effects.gif',save_all=True,append_images=effectproof[1:],duration=160,loop=0,disposal=2,optimize=False)
exec((OWN/'compose.py').read_text('utf8'),globals())
