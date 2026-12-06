"""Technical source normalization and art composition. Never paints/generated FX shapes."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageSequence,ImageChops
import numpy as np,json,hashlib,math
from prepare import DETAILS
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[4];OUT=ROOT/'docs/art-previews';PREFIX='n54-legend-skills-batch07';INS=OWN/'inspection';INS.mkdir(exist_ok=True)
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
def rel(p):return Path(p).relative_to(ROOT).as_posix()
def bind(p):return {'path':rel(p),'sha256':sha(p)}
def write(p,d):Path(p).write_text(json.dumps(d,ensure_ascii=False,indent=2,default=lambda v:v.item())+'\n',encoding='utf8',newline='\n')
GEN=json.loads((OWN/'generated-paths.json').read_text('utf-8-sig'))
ANCHORS={
'mage-manashield-loop':[[325,479],[302,476],[322,477],[300,479]],
'mage-manashield-hit':[[270,307],[185,307],[343,318],[323,322]],
'mage-manashield-break':[[314,529],[304,529],[317,546],[307,544]],
'mage-blink-depart':[[327,527],[300,527],[327,491],[300,491]],
'mage-blink-trail':[[323,358],[299,357],[324,304],[300,303]],
'mage-blink-arrive':[[317,506],[292,505],[317,498],[300,505]],
}
ORIGINS={k:([128,216] if k.endswith(('manashield-loop','manashield-break')) else [128,208] if k.endswith(('depart','arrive')) else [128,128]) for k in DETAILS}
SCALE_CAP={k:(.42 if k.endswith('manashield-loop') else .36 if k.endswith('manashield-break') else .39 if k.endswith(('depart','arrive')) else .44 if k.endswith('trail') else .4) for k in DETAILS}
SOCKETS={'from':[[100,358],[69,357],[100,304],[70,303]],'to':[[546,358],[529,357],[548,304],[530,303]]}
PHASES={
'mage-manashield-loop':['structured-shell','ascending-pulse','protective-halo','rejoining-current'],
'mage-manashield-hit':['pinpoint-deflection','refracted-facets','scattered-fragments','fading-facets'],
'mage-manashield-break':['cracked-shell','broken-panels','falling-fragments','low-remnants'],
'mage-blink-depart':['gather-seal','open-slit','collapse-seam','vanish-knot'],
'mage-blink-trail':['gather-streaks','connected-ribbons','fragmented-cuts','fading-glints'],
'mage-blink-arrive':['reforming-seal','rising-spiral','arrival-halo','settling-sparks'],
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
  if key=='mage-blink-trail':fdata['nativeSockets']={n:[round(origin[j]+(SOCKETS[n][i][j]-anchor[j])*scale,3) for j in range(2)] for n in SOCKETS};fdata['rawLocalSockets']={n:SOCKETS[n][i] for n in SOCKETS}
  if key=='mage-manashield-loop':fdata['transparentFaceCorridorAlpha']=result.getpixel((128,95))[3];assert fdata['transparentFaceCorridorAlpha']==0
  result.save(INS/f'{key}-phase{i}.png');frames.append(result);info.append(fdata)
 assert len(union)<=64 and len({x['rgbaSha256'] for x in info})==4
 sheet=Image.new('RGBA',(1024,256))
 for i,f in enumerate(frames):sheet.paste(f,(i*256,0))
 path=INS/f'{key}_4f.png';sheet.save(path);FX[key]=frames;skill='manaShield' if 'manashield' in key else 'blink';mode='actor-ground' if key.endswith(('loop','break')) else 'departure-world' if key.endswith('depart') else 'arrival-world' if key.endswith('arrive') else 'travel-world' if key.endswith('trail') else 'impact-world';refs=[ROOT/'art/source/n54/owner-selected-legendary.png',ROOT/'art/incoming/hero_mage_legendary_cast_6f.png']
 record={'key':key,'skillId':skill,'mode':'built-in image_gen','generatedAbsolutePath':GEN[key],'originalSHA256':sha(GEN[key]),'raw':bind(OWN/'raw'/f'{key}.png'),'rawSize':Image.open(OWN/'raw'/f'{key}.png').size,'promptFile':bind(OWN/'prompts'/f'{key}.txt'),'literalPrompt':(OWN/'prompts'/f'{key}.txt').read_text('utf8').strip(),'references':[dict(bind(p),role='owner-selected material only' if n==0 else 'actual selected body/rig scale only, not painted into FX' if n==1 else 'cold elemental quality example only, no source pixels copied') for n,p in enumerate(refs)],'inspectionSheet':bind(path),'inspectionCell':256,'inspectionDimensions':[1024,256],'paletteRGBCount':len(union),'paletteRGB':sorted(union),'sourceOnly':True,'canonicalDimensionsApproved':False,'frames':info,'proposedWorldAnchorMode':mode,'targetBodyAnchor':'groundOrigin' if mode=='actor-ground' else None,'attachmentOffsetNativeProposal':[0,0] if mode=='actor-ground' else None,'socketStatus':'measured generated semantic sockets; not collision geometry','blendProposal':'NORMAL coloured mana/teleport art; optional separate hot ADD only'}
 if key=='mage-blink-trail':record['nativeSockets']={'from':[round(float(np.mean([f['nativeSockets']['from'][j] for f in info])),3) for j in range(2)],'to':[round(float(np.mean([f['nativeSockets']['to'][j] for f in info])),3) for j in range(2)]};record['nativeSocketsPerFrame']=True
 records.append(record)
assert len({v[:3] for fs in FX.values() for f in fs for v in f.get_flattened_data() if v[3]})<=64
write(OWN/'generation.json',{'task':'N54-LSKILL-07','date':'2026-12-06','generatedActiveSourceSheets':6,'builtInCalls':6,'authoredActiveFXPhases':24,'newCanonical':0,'sharedWholeClassPalettes':{'mage':sorted({v[:3] for fs in FX.values() for f in fs for v in f.get_flattened_data() if v[3]})},'cleanupPolicy':{'clearAlphaBelow':32,'neutralHazeOnlyBelowAlpha':128,'neutralRGBMaxMinusMinBelow':45,'pureFringePaletteTrainingExcluded':True,'allSourcePixelsPreservedRaw':True},'history':[],'records':records})
