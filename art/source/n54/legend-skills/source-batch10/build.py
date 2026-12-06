"""Technical source normalization and art composition. Never paints/generated FX shapes."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageSequence,ImageChops
import numpy as np,json,hashlib,math
from prepare import DETAILS
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[4];OUT=ROOT/'docs/art-previews';PREFIX='n54-legend-skills-batch10';INS=OWN/'inspection';INS.mkdir(exist_ok=True)
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
def rel(p):return Path(p).relative_to(ROOT).as_posix()
def bind(p):return {'path':rel(p),'sha256':sha(p)}
def write(p,d):Path(p).write_text(json.dumps(d,ensure_ascii=False,indent=2,default=lambda v:v.item())+'\n',encoding='utf8',newline='\n')
GEN=json.loads((OWN/'generated-paths.json').read_text('utf-8-sig'))
# Flight core is measured on the solid central spine, exactly220rawpx behind
# the actual sharp tip. This keeps both core and tip stable without per-phase fit.
ANCHORS={
'mage-icelance-flight':[[342,347],[352,347],[356,321],[353,321]],
'mage-icelance-trail':[[505,330],[506,330],[505,300],[506,300]],
'mage-icelance-shatter':[[321,346],[212,346],[329,322],[288,322]],
}
ORIGINS={k:([152,128] if k.endswith('flight') else [224,128] if k.endswith('trail') else [128,128]) for k in DETAILS}
SCALE_CAP={k:(.4 if k.endswith(('flight','trail')) else .33) for k in DETAILS}
SOCKETS={'core':ANCHORS['mage-icelance-flight'],'tip':[[562,347],[572,347],[576,321],[573,321]],'tail':[[192,347],[202,347],[206,321],[203,321]]}
PHASES={
'mage-icelance-flight':['condensed-lance','split-vein','charged-core','settling-facets'],
'mage-icelance-trail':['short-streams','long-streams','fragmented-chips','sparse-glints'],
'mage-icelance-shatter':['cold-contact','shattering-spear','scattered-crystals','fading-chips'],
}
FONT=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',17);SM=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',13);TITLE=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',23)
def haze(a):return (a[:,:,3]>0)&(a[:,:,3]<128)&((a[:,:,:3].max(2).astype(int)-a[:,:,:3].min(2).astype(int))<45)
def fringe(a):return ((a[:,:,2]>245)&(a[:,:,0]<15)&(a[:,:,1]<15))|((a[:,:,0]>245)&(a[:,:,1]<12)&(a[:,:,2]<12))|((a[:,:,0]>245)&(a[:,:,2]>245)&(a[:,:,1]<8))
def source_crops(key,w,h):
 qx,qy=w//2,h//2
 return [[0,0,qx,qy],[qx,0,w,qy],[0,qy,qx,h],[qx,qy,w,h]]
prepared={};train=[]
for key in DETAILS:
 p=OWN/'raw'/f'{key}.png';assert sha(p)==sha(GEN[key]);im=Image.open(p).convert('RGBA');rects=source_crops(key,*im.size);items=[]
 for i,rect in enumerate(rects):
  a=np.array(im.crop(rect));low=(a[:,:,3]>0)&(a[:,:,3]<32);hz=haze(a);counts={'rawNonzeroAlpha':int((a[:,:,3]>0).sum()),'alphaBelow32Cleared':int(low.sum()),'neutralHazeAlpha32to127Cleared':int(((a[:,:,3]>=32)&hz).sum()),'pureFringeHighAlphaExcludedFromTraining':int(((a[:,:,3]>=128)&fringe(a)).sum())}
  a[low|hz]=0;clean=Image.fromarray(a);bb=clean.getchannel('A').point(lambda v:255 if v>=32 else 0).getbbox();assert bb;items.append((clean,rect,bb,counts));valid=(a[:,:,3]>=128)&~fringe(a);rgb=a[valid,:3];train.extend(rgb[::max(1,len(rgb)//18000)].tolist())
 prepared[key]=items
training=np.array(train,dtype=np.uint8);q=Image.fromarray(training.reshape(1,len(training),3)).quantize(colors=64,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE);palette=q;FX={};records=[]
for key,items in prepared.items():
 origin=ORIGINS[key];scale=SCALE_CAP[key]
 for i,(_,_,bb,_) in enumerate(items):
  ax,ay=ANCHORS[key][i]
  for extent,space in [(ax-bb[0],origin[0]-8),(bb[2]-ax,248-origin[0]),(ay-bb[1],origin[1]-8),(bb[3]-ay,248-origin[1])]:
   if extent>0:scale=min(scale,space/extent)
 frames=[];info=[];union=set()
 for i,(clean,rect,bb,counts) in enumerate(items):
  anchor=ANCHORS[key][i];dx=origin[0]-anchor[0]*scale;dy=origin[1]-anchor[1]*scale;f=clean.transform((256,256),Image.Transform.AFFINE,(1/scale,0,-dx/scale,0,1/scale,-dy/scale),resample=Image.Resampling.BICUBIC);before=np.asarray(f);result=f.convert('RGB').quantize(palette=palette,dither=Image.Dither.NONE).convert('RGBA');result.putalpha(f.getchannel('A').point(lambda v:0 if v<32 else 64 if v<96 else 128 if v<160 else 192 if v<224 else 255));a=np.array(result);a[a[:,:,3]==0]=0;result=Image.fromarray(a);b=result.getbbox();assert b and min(b[0],b[1],256-b[2],256-b[3])>=2;union.update(map(tuple,a[a[:,:,3]>0][:,:3]));counts['RGBPaletteMappedNativePixels']=int(((before[:,:,:3]!=a[:,:,:3]).any(2)&(a[:,:,3]>0)).sum());counts['pureFringeNativeRemaining']=int((fringe(a)&(a[:,:,3]>0)).sum());assert counts['pureFringeNativeRemaining']==0
  fdata={'index':i,'phase':PHASES[key][i],'rawCrop':rect,'rawVisibleBoundsAlpha32':list(bb),'rawLocalSemanticAnchor':anchor,'nativeOrigin':origin,'commonRawToInspectionScale':scale,'translationOnlyToAlignMeasuredSocket':[dx,dy],'technicalCleanupCounts':counts,'bounds':list(b),'rgbaSha256':rgba(result),'opaqueOrSemitransparentPixels':int((a[:,:,3]>0).sum()),'alphaValues':list(map(int,np.unique(a[:,:,3])))}
  if key=='mage-icelance-flight':fdata['nativeSockets']={n:[round(origin[j]+(SOCKETS[n][i][j]-anchor[j])*scale,3) for j in range(2)] for n in SOCKETS};fdata['rawLocalSockets']={n:SOCKETS[n][i] for n in SOCKETS}
  result.save(INS/f'{key}-phase{i}.png');frames.append(result);info.append(fdata)
 assert len(union)<=64 and len({x['rgbaSha256'] for x in info})==4
 sheet=Image.new('RGBA',(1024,256))
 for i,f in enumerate(frames):sheet.paste(f,(i*256,0))
 path=INS/f'{key}_4f.png';sheet.save(path);FX[key]=frames;skill='iceLance';mode='projectile-world' if key.endswith('flight') else 'projectile-tail-world' if key.endswith('trail') else 'impact-world';refs=[ROOT/'art/source/n54/owner-selected-legendary.png',ROOT/'art/incoming/hero_mage_legendary_cast_6f.png']
 refs.append(ROOT/'art/incoming/fx_frost_halo_max_8f.png')
 record={'key':key,'skillId':skill,'mode':'built-in image_gen','generatedAbsolutePath':GEN[key],'originalSHA256':sha(GEN[key]),'raw':bind(OWN/'raw'/f'{key}.png'),'rawSize':Image.open(OWN/'raw'/f'{key}.png').size,'promptFile':bind(OWN/'prompts'/f'{key}.txt'),'literalPrompt':(OWN/'prompts'/f'{key}.txt').read_text('utf8').strip(),'references':[dict(bind(p),role='owner-selected material only' if n==0 else 'actual selected body/rig scale only, not painted into FX' if n==1 else 'cold elemental quality example only, no source pixels copied') for n,p in enumerate(refs)],'inspectionSheet':bind(path),'inspectionCell':256,'inspectionDimensions':[1024,256],'paletteRGBCount':len(union),'paletteRGB':sorted(union),'sourceOnly':True,'canonicalDimensionsApproved':False,'frames':info,'proposedWorldAnchorMode':mode,'targetBodyAnchor':'groundOrigin' if mode=='actor-ground' else None,'attachmentOffsetNativeProposal':[0,0] if mode=='actor-ground' else None,'socketStatus':'measured generated semantic sockets; not collision geometry','blendProposal':'NORMAL coloured ice/electric art; optional separate hot ADD only'}
 if key=='mage-icelance-flight':record['nativeSockets']={name:[round(float(np.mean([f['nativeSockets'][name][j] for f in info])),3) for j in range(2)] for name in SOCKETS};record['nativeSocketsPerFrame']=True
 records.append(record)
assert len({v[:3] for fs in FX.values() for f in fs for v in f.get_flattened_data() if v[3]})<=64
# The targeted edit's real input is the rejected first trail; preserve all history.
rejectedPath=OWN/'history/mage-icelance-trail-first-rejected.png'
for r in records:
 if r['key'].endswith('trail'):
  p=OWN/'prompts/mage-icelance-trail-clean.txt';r['promptFile']=bind(p);r['literalPrompt']=p.read_text('utf8').strip();r['references']=[dict(bind(rejectedPath),role='actual targeted edit input, first trail with rejected fog/edge extent')];r['inheritedMaterialReferenceHistory']='First trail history contains original selected gear/body/cold-reference bindings.'
  r['nativeSockets']={'attachment':r['frames'][0]['nativeOrigin']};r['nativeSocketsPerFrame']=True
  for f in r['frames']:f['nativeSockets']={'attachment':f['nativeOrigin']}
 if r['key'].endswith('flight'):
  r['singleProjectileOnly']=True;r['nativeForwardAxis']=[1,0]
  for f in r['frames']:f['nativeCore']=f['nativeSockets']['core'];f['nativeTip']=f['nativeSockets']['tip'];f['nativeTail']=f['nativeSockets']['tail'];f['nativeForwardAxis']=[1,0]
originalPrompt=OWN/'prompts/mage-icelance-trail.txt'
history=[{'key':'mage-icelance-trail-first','status':'rejected','reason':'Broad grey-blue fog fill and left-edge extent; targeted built-in edit produced active clean sparse trail.','generatedAbsolutePath':GEN['rejected-trail-first'],'originalSHA256':sha(GEN['rejected-trail-first']),'raw':bind(rejectedPath),'promptFile':bind(originalPrompt),'literalPrompt':originalPrompt.read_text('utf8').strip(),'references':[dict(bind(ROOT/p),role=role) for p,role in [('art/source/n54/owner-selected-legendary.png','selected material only'),('art/incoming/hero_mage_legendary_cast_6f.png','actual actor detail/scale only'),('art/incoming/fx_frost_halo_max_8f.png','cold quality only')]]}]
write(OWN/'generation.json',{'task':'N54-LSKILL-10','date':'2026-12-06','generatedActiveSourceSheets':3,'builtInCalls':4,'authoredActiveFXPhases':12,'newCanonical':0,'sharedBatchMagePalette':sorted({v[:3] for fs in FX.values() for f in fs for v in f.get_flattened_data() if v[3]}),'cleanupPolicy':{'clearAlphaBelow':32,'neutralHazeOnlyBelowAlpha':128,'neutralRGBMaxMinusMinBelow':45,'pureFringePaletteTrainingExcluded':True,'allOriginalPixelsPreservedRaw':True},'history':history,'records':records})
