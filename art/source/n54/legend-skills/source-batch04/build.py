"""Technical source normalization and art composition. Never paints/generated FX shapes."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageSequence,ImageChops
import numpy as np,json,hashlib,math
from prepare import DETAILS
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[4];OUT=ROOT/'docs/art-previews';PREFIX='n54-legend-skills-batch04';INS=OWN/'inspection';INS.mkdir(exist_ok=True)
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
def rel(p):return Path(p).relative_to(ROOT).as_posix()
def bind(p):return {'path':rel(p),'sha256':sha(p)}
def write(p,d):Path(p).write_text(json.dumps(d,ensure_ascii=False,indent=2,default=lambda v:v.item())+'\n',encoding='utf8',newline='\n')
GEN=json.loads((OWN/'generated-paths.json').read_text('utf-8-sig'))
ANCHORS={
 'mage-frostring-loop':[[313,343],[313,340],[313,339],[313,339]],
 'mage-frostring-spikes':[[313,471]]*4,
 'mage-frostring-hit':[[316,326],[290,400],[313,311],[313,309]],
 'mage-chainlightning-segment':[[316,331],[316,329],[316,304],[317,305]],
 'mage-chainlightning-node':[[326,314],[306,314],[316,306],[304,303]],
 'mage-chainlightning-hit':[[316,327],[352,327],[313,313],[313,309]],
}
ORIGINS={k:([128,176] if k.endswith('frostring-loop') else [128,200] if k.endswith('frostring-spikes') else [128,128]) for k in DETAILS}
SCALE_CAP={k:(.4 if k.endswith(('loop','segment')) else .39 if k.endswith('spikes') else .33 if k.endswith('frostring-hit') else .43 if k.endswith('node') else .37) for k in DETAILS}
SOCKETS={'from':[[103,332],[101,329],[102,305],[104,305]],'to':[[529,330],[531,329],[531,303],[531,305]]}
PHASES={
 'mage-frostring-loop':['condense-rim','cold-pulse','charged-facets','settling-glints'],
 'mage-frostring-spikes':['low-teeth','rising-spears','full-ice-crown','fracture-remnants'],
 'mage-frostring-hit':['cold-contact','ice-crown-burst','shattered-crystals','fading-chips'],
 'mage-chainlightning-segment':['upper-fork','lower-forks','charged-branch','rejoining-link'],
 'mage-chainlightning-node':['charge-seed','angular-corona','split-forks','rejoin-knot'],
 'mage-chainlightning-hit':['electrical-contact','branching-flash','fragment-zigzags','fading-ticks'],
}
FONT=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',17);SM=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',13);TITLE=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',23)
def haze(a):return (a[:,:,3]>0)&(a[:,:,3]<128)&((a[:,:,:3].max(2).astype(int)-a[:,:,:3].min(2).astype(int))<45)
def fringe(a):return ((a[:,:,2]>245)&(a[:,:,0]<15)&(a[:,:,1]<15))|((a[:,:,0]>245)&(a[:,:,1]<12)&(a[:,:,2]<12))|((a[:,:,0]>245)&(a[:,:,2]>245)&(a[:,:,1]<8))
def source_crops(key,w,h):
 qx,qy=w//2,h//2;r=[[0,0,qx,qy],[qx,0,w,qy],[0,qy,qx,h],[qx,qy,w,h]]
 if key=='mage-chainlightning-hit':
  # Authored phase1 left fork reaches across the nominal627 gutter. Empty gap560
  # separates phase0's rightmost438 from phase1's leftmost~610. Preserve both full
  # drawings with measured crops; NO resizing of individual frames or painting.
  r[0][2]=560;r[1][0]=560
 return r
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
  if key=='mage-chainlightning-segment':fdata['nativeSockets']={n:[round(origin[j]+(SOCKETS[n][i][j]-anchor[j])*scale,3) for j in range(2)] for n in SOCKETS};fdata['rawLocalSockets']={n:SOCKETS[n][i] for n in SOCKETS}
  if key in ['mage-frostring-loop','mage-frostring-spikes']:fdata['transparentGroundCentreAlpha']=result.getpixel(tuple(origin))[3];assert fdata['transparentGroundCentreAlpha']==0
  result.save(INS/f'{key}-phase{i}.png');frames.append(result);info.append(fdata)
 assert len(union)<=64 and len({x['rgbaSha256'] for x in info})==4
 sheet=Image.new('RGBA',(1024,256))
 for i,f in enumerate(frames):sheet.paste(f,(i*256,0))
 path=INS/f'{key}_4f.png';sheet.save(path);FX[key]=frames;skill='frostRing' if 'frostring' in key else 'chainLightning';mode='actor-ground' if key.endswith(('loop','spikes')) else 'link-world' if key.endswith('segment') else 'impact-world';refs=[ROOT/'art/source/n54/owner-selected-legendary.png',ROOT/'art/incoming/hero_mage_legendary_cast_6f.png']
 if key in ['mage-frostring-loop','mage-frostring-spikes']:refs.append(ROOT/'art/incoming/fx_frost_halo_max_8f.png')
 record={'key':key,'skillId':skill,'mode':'built-in image_gen','generatedAbsolutePath':GEN[key],'originalSHA256':sha(GEN[key]),'raw':bind(OWN/'raw'/f'{key}.png'),'rawSize':Image.open(OWN/'raw'/f'{key}.png').size,'promptFile':bind(OWN/'prompts'/f'{key}.txt'),'literalPrompt':(OWN/'prompts'/f'{key}.txt').read_text('utf8').strip(),'references':[dict(bind(p),role='owner-selected material only' if n==0 else 'actual selected body/rig scale only, not painted into FX' if n==1 else 'cold elemental quality example only, no source pixels copied') for n,p in enumerate(refs)],'inspectionSheet':bind(path),'inspectionCell':256,'inspectionDimensions':[1024,256],'paletteRGBCount':len(union),'paletteRGB':sorted(union),'sourceOnly':True,'canonicalDimensionsApproved':False,'frames':info,'proposedWorldAnchorMode':mode,'targetBodyAnchor':'groundOrigin' if mode=='actor-ground' else None,'attachmentOffsetNativeProposal':[0,0] if mode=='actor-ground' else None,'socketStatus':'measured generated semantic sockets; not collision geometry','blendProposal':'NORMAL coloured ice/electric art; optional separate hot ADD only'}
 if key=='mage-chainlightning-segment':record['nativeSockets']={'from':[round(float(np.mean([f['nativeSockets']['from'][j] for f in info])),3) for j in range(2)],'to':[round(float(np.mean([f['nativeSockets']['to'][j] for f in info])),3) for j in range(2)]};record['nativeSocketsPerFrame']=True
 records.append(record)
assert len({v[:3] for fs in FX.values() for f in fs for v in f.get_flattened_data() if v[3]})<=64
write(OWN/'generation.json',{'task':'N54-LSKILL-04','date':'2026-12-06','generatedActiveSourceSheets':6,'builtInCalls':6,'authoredActiveFXPhases':24,'newCanonical':0,'sharedWholeClassPalettes':{'mage':sorted({v[:3] for fs in FX.values() for f in fs for v in f.get_flattened_data() if v[3]})},'cleanupPolicy':{'clearAlphaBelow':32,'neutralHazeOnlyBelowAlpha':128,'neutralRGBMaxMinusMinBelow':45,'pureFringePaletteTrainingExcluded':True,'allSourcePixelsPreservedRaw':True},'history':[],'records':records})
grasspath=ROOT/'art/incoming/tile_town_grass_a.png';grass=Image.open(grasspath).convert('RGBA');tile=grass.resize((108,108),Image.Resampling.BILINEAR)
def bg(size,grassOn=True):
 im=Image.new('RGBA',size,'#171423')
 if grassOn:
  for y in range(0,size[1],108):
   for x in range(0,size[0],108):im.alpha_composite(tile,(x,y))
  im.alpha_composite(Image.new('RGBA',size,(7,10,20,60)))
 return im
contact=Image.new('RGBA',(2048,1884),'#14111e');d=ImageDraw.Draw(contact);d.text((16,12),'N54-LSKILL-04 | SIX SOURCE SHEETS / 24 AUTHORED PHASES | ART ONLY',font=TITLE,fill='#e9d8ad')
for row,key in enumerate(FX):
 for i,f in enumerate(FX[key]):
  x=i*512;y=56+row*304
  for n in range(2):
   c=bg((256,256),bool(n));c.alpha_composite(f);contact.alpha_composite(c,(x+n*256,y+33))
  d.text((x+6,y+2),key.replace('mage-','')+' / '+PHASES[key][i],font=SM,fill='#ddd5ee')
contact.convert('RGB').save(OUT/f'{PREFIX}-phases.png')
effects=[]
for phase in range(4):
 im=Image.new('RGBA',(1920,365),'#171322');d=ImageDraw.Draw(im);d.text((16,8),'FOUR AUTHORED PHASES / NO GAMEPLAY EVENTS / NORMAL COLOURS',font=FONT,fill='#e6d4a4')
 for col,key in enumerate(FX):
  c=bg((320,288));c.alpha_composite(FX[key][phase],(32,16));im.alpha_composite(c,(col*320,54));d.text((col*320+5,32),key.replace('mage-',''),font=SM,fill='#d7d0eb');d.text((col*320+5,345),PHASES[key][phase],font=SM,fill='#d7d0eb')
 effects.append(im.convert('RGB'))
effects[0].save(OUT/f'{PREFIX}-effects.gif',save_all=True,append_images=effects[1:],duration=160,loop=0,disposal=2,optimize=False)
runtimepath=ROOT/'docs/art-previews/n54-legend-runtime.json';runtime=json.loads(runtimepath.read_text('utf8'));entry=runtime['classes']['mage']['states']['cast'];bodypath=ROOT/entry['file'];assert sha(bodypath)==entry['sha256'];sheet=Image.open(bodypath).convert('RGBA');BODY=[sheet.crop((i*256,0,(i+1)*256,256)) for i in range(6)];foepath=ROOT/'art/incoming/mon_lair_axe_idle_2f.png';FOE=Image.open(foepath).convert('RGBA').crop((0,0,256,256));CAMERA=1.6875;BODYSCREEN=.5*CAMERA
SCALES={'mage-frostring-loop':.65,'mage-frostring-spikes':.55,'mage-frostring-hit':.38,'mage-chainlightning-segment':.4,'mage-chainlightning-node':.22,'mage-chainlightning-hit':.35}
def draw_at(canvas,im,origin,point,scale,flip=False):
 if flip:im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT);origin=[im.width-origin[0],origin[1]]
 out=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.BILINEAR);pos=[round(point[j]-origin[j]*scale) for j in range(2)];canvas.alpha_composite(out,tuple(pos));return {'point':list(point),'anchor':list(origin),'drawScreenScale':scale,'topLeft':pos,'flipped':flip}
def actual_foe_point(g):
 a=np.asarray(FOE);ys,xs=np.where(a[:,:,3]>=128);ix=np.argmin((xs-128)**2+(ys-170)**2);return [g[0]+(int(xs[ix])-128)*BODYSCREEN,g[1]+(int(ys[ix])-224)*BODYSCREEN]
frostG=[310,400];frostTarget=[430,400];chainG=[230,400];chainTargets=[[500,400],[740,320]]
# Contact is actually inside visible ice-spike and enemy pixels; not a sim hitshape.
ma=Image.new('RGBA',(960,480));mb=ma.copy();draw_at(ma,FX['mage-frostring-spikes'][2],ORIGINS['mage-frostring-spikes'],frostG,SCALES['mage-frostring-spikes']*CAMERA);draw_at(mb,FOE,[128,224],frostTarget,BODYSCREEN,True)
intersection=ImageChops.multiply(ma.getchannel('A').point(lambda v:255 if v>=128 else 0),mb.getchannel('A').point(lambda v:255 if v>=128 else 0));a=np.asarray(intersection);ys,xs=np.where(a>0);assert len(xs)>0,'Move target into actual ice spike reach';cx,cy=xs.mean(),ys.mean();k=int(np.argmin((xs-cx)**2+(ys-cy)**2));FROST_CONTACT=[int(xs[k]),int(ys[k])]
def beam(canvas,phase,p0,p1):
 r=next(r for r in records if r['key']=='mage-chainlightning-segment');s=r['frames'][phase]['nativeSockets'];a=np.array(s['from']);b=np.array(s['to']);p=np.array(p0);q=np.array(p1);u=(b-a)/np.linalg.norm(b-a);v=np.array([-u[1],u[0]]);U=(q-p)/np.linalg.norm(q-p);V=np.array([-U[1],U[0]]);sx=np.linalg.norm(q-p)/np.linalg.norm(b-a);sy=SCALES['mage-chainlightning-segment']*CAMERA;inv=np.outer(u,U)/sx+np.outer(v,V)/sy;off=a-inv@p;coeff=(float(inv[0,0]),float(inv[0,1]),float(off[0]),float(inv[1,0]),float(inv[1,1]),float(off[1]));out=FX['mage-chainlightning-segment'][phase].transform(canvas.size,Image.Transform.AFFINE,coeff,resample=Image.Resampling.BILINEAR);canvas.alpha_composite(out);return {'effect':'mage-chainlightning-segment','phase':phase,'nativeSockets':s,'worldEndpointScreenProposal':{'from':list(p0),'to':list(p1)},'linkAxisScale':float(sx),'perpendicularScale':float(sy),'layoutOnly':True}
def scene(kind,t,grassOn):
 c=bg((960,480),grassOn);placements=[];bodyframe=min((t%960)//160,5);rig=entry['frames'][bodyframe];g=frostG if kind=='frostRing' else chainG
 targets=[frostTarget] if kind=='frostRing' else chainTargets
 for p in targets:draw_at(c,FOE,[128,224],p,BODYSCREEN,True)
 if kind=='frostRing':
  for key in ['mage-frostring-loop','mage-frostring-spikes']:
   phase=(t//160)%4;f=FX[key][phase];split=ORIGINS[key][1];rear=Image.new('RGBA',f.size);rear.paste(f.crop((0,0,256,split)),(0,0));placements.append(dict(effect=key,phase=phase,**draw_at(c,rear,ORIGINS[key],g,SCALES[key]*CAMERA),worldAnchorMode='actor-ground',targetBodyAnchor='groundOrigin',attachmentOffsetNativeProposal=[0,0],frontBelowBody=True))
  event=max([e for e in [320,960] if e<=t],default=None)
  if event is not None and 0<=t-event<400:
   phase=min((t-event)//100,3);key='mage-frostring-hit';placements.append(dict(effect=key,phase=phase,**draw_at(c,FX[key][phase],ORIGINS[key],FROST_CONTACT,SCALES[key]*CAMERA),eventMs=event,worldAnchorMode='impact-world'))
 else:
  event=max([e for e in [320,1280] if e<=t],default=None)
  if event is not None and 0<=t-event<480:
   palm=[g[0]+(rig['freePalmCentre'][0]-128)*BODYSCREEN,g[1]+(rig['freePalmCentre'][1]-192)*BODYSCREEN];points=[actual_foe_point(p) for p in targets];phase=((t-event)//80)%4;placements.append(beam(c,phase,palm,points[0]))
   if t-event>=80:placements.append(beam(c,(phase+1)%4,points[0],points[1]))
   for n,point in enumerate(points):
    if t-event<n*80:continue
    key='mage-chainlightning-node';p=(t//100+n)%4;placements.append(dict(effect=key,phase=p,**draw_at(c,FX[key][p],ORIGINS[key],point,SCALES[key]*CAMERA),worldAnchorMode='impact-world',targetIndex=n))
    elapsed=t-event-n*80
    if elapsed<400:
     key='mage-chainlightning-hit';p=min(elapsed//100,3);placements.append(dict(effect=key,phase=p,**draw_at(c,FX[key][p],ORIGINS[key],point,SCALES[key]*CAMERA),worldAnchorMode='impact-world',eventMs=event+n*80,targetIndex=n))
 draw_at(c,BODY[bodyframe],[128,192],g,BODYSCREEN)
 if kind=='frostRing':
  for key in ['mage-frostring-loop','mage-frostring-spikes']:
   phase=(t//160)%4;f=FX[key][phase];split=ORIGINS[key][1];front=Image.new('RGBA',f.size);front.paste(f.crop((0,split,256,256)),(0,split));draw_at(c,front,ORIGINS[key],g,SCALES[key]*CAMERA)
 return c,{'skillId':kind,'bodyFrame':bodyframe,'rig':rig,'heroGroundScreenWithinPanel':g,'targetGroundScreenWithinPanel':targets,'placements':placements}
timeline=[];proof=[]
for tick in range(24):
 t=tick*80;im=Image.new('RGBA',(1920,1080),'#171322');d=ImageDraw.Draw(im);d.text((20,12),'LEGENDARY FROST RING + CHAIN LIGHTNING / ART COMPOSITION, NOT GAMEPLAY',font=TITLE,fill='#e9d8ad');d.text((20,45),'Actual selected Mage150 native x0.5 x1.6875 =126.56 screenpx. Both facings; separate loop/contact clocks.',font=FONT,fill='#d8d2e5');details=[]
 for row,kind in enumerate(['frostRing','chainLightning']):
  for col in range(2):
   content,meta=scene(kind,t,bool(col));flip=bool(col)
   if flip:content=content.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
   im.alpha_composite(content,(col*960,90+row*490));d.text((col*960+12,75+row*490),f'{kind} / '+('LEFT on GRASS' if flip else 'RIGHT on DARK'),font=SM,fill='#e5d4ef');meta.update({'facing':'left' if flip else 'right','background':'grass' if col else 'dark','wholePanelMirrorBeforeLabels':flip,'panelOffsetScreen':[col*960,90+row*490],'pointTransform':'Metadata is pre-mirror panel geometry. Edge/ground origins mirror at960-localX; sampled opaque pixel indices at959-localX. Add panelOffset after mirroring. Body/effect image pixels mirror together.'});details.append(meta)
 d.text((20,1034),f'Inspection{tick+1}/24 at80ms | ice loop160ms / hit100ms; link80ms / node100ms | Code owns real hit/target/radius/timing.',font=FONT,fill='#dbcda8');proof.append(im.convert('RGB'));timeline.append({'index':tick,'timeMs':t,'inspectionDurationMs':80,'panels':details})
proof[5].save(OUT/f'{PREFIX}-game-scale.png');proof[0].save(OUT/f'{PREFIX}-game-scale.gif',save_all=True,append_images=proof[1:],duration=80,loop=0,disposal=2,optimize=False)
decoded={}
for suffix,count in [('effects.gif',4),('game-scale.gif',24)]:
 p=OUT/f'{PREFIX}-{suffix}';g=Image.open(p);assert g.n_frames==count;dur=[];hashes=[];tiles=Image.new('RGB',(1920,1460) if count==4 else (2560,2160),'#15121e')
 for i,f in enumerate(ImageSequence.Iterator(g)):
  assert f.convert('RGBA').getchannel('A').getextrema()==(255,255);dur.append(f.info['duration']);hashes.append(rgba(f));v=f.convert('RGB') if count==4 else f.convert('RGB').resize((640,360),Image.Resampling.BILINEAR);tiles.paste(v,(0,i*365) if count==4 else (i%4*640,i//4*360))
 tiles.save(OUT/f'{PREFIX}-{suffix.replace(".gif","")}-decoded.png');decoded[suffix]={'frames':g.n_frames,'durationsMs':dur,'size':list(g.size),'sha256':sha(p),'frameRGBA':hashes}
readbindings=[runtimepath,ROOT/'art/source/n54/owner-selected-legendary.png',grasspath,foepath,ROOT/'art/incoming/fx_frost_halo_max_8f.png'];bodybinding=dict(bind(bodypath),classId='mage',state='cast',frameRGBA=[rgba(f) for f in BODY],rigFrames=entry['frames'])
report={'task':'N54-LSKILL-04','scope':'source development frostRing and chainLightning only','createdSourceSheets':6,'authoredFXPhases':24,'newCanonicalAssets':0,'HeadAccepted':False,'CodeAcknowledged':False,'runtimeIntegrated':False,'gameplayCapture':False,'generation':bind(OWN/'generation.json'),'builder':bind(Path(__file__)),'sourceReadOnlyBindings':[bind(p) for p in readbindings],'bodyBindings':[bodybinding],'pipeline':'Technical crops/common per-asset uniform scale/semantic socket translations/alpha cleanup/five alpha levels/sharedRGB64. No scripted painted FX or actor.','preview':{'camera':CAMERA,'heroDrawScale':.5,'heroBodyNative':150,'heroBodyScreen':126.5625,'bodyCell':256,'groundOrigin':[128,192],'filter':'BILINEAR runtime-style composition; source native frames remain crisp','sourceFXInspectionCell':256,'sourceFXDimensionsFinal':False,'FXDrawScaleProposals':SCALES,'blend':'NORMAL','fourPhaseInspectionMs':160,'compositeTimeline':timeline,'actualDecodedGIFs':decoded,'frostContactLayoutCheck':{'screenPoint':FROST_CONTACT,'sharedOpaquePixels':int(len(xs)),'alphaThreshold':128,'spikesPhase':2,'targetGround':frostTarget,'layoutOnlyNotGameplayCollision':True},'clocks':{'frostLoopMs':160,'frostHitMs':100,'chainLinkMs':80,'chainNodeMs':100,'chainHitMs':100},'mirror':'Whole grounded content mirrored before labels; actor/FX/points remain coupled.'},'proposedEvents':{'frostRing':'Ground aura/spikes follow groundOrigin with zero native offset; hit at actual simulation enemy contact.','chainLightning':'Use measured link from/to sockets and actual current world endpoints; nodes and hits at actual struck targets. Preview routing and delay are illustrative only.'},'knownLimits':['Source only, no incoming/registry/body changes or gameplay/balance claim.','Frost ring/spikes ground sockets may be transparent by design.','Link renderer aligns actual per-phase semantic endpoints; native packing remains a single common uniform scale.','Both facing art specimens are not four gameplay viewports.','Loop/contact clocks and scale are inspection proposals. Code owns authoritative events, radius, target order, damage and lifetime.'],'records':[{k:r[k] for k in r if k in ['key','skillId','raw','inspectionSheet','inspectionCell','paletteRGBCount','frames','proposedWorldAnchorMode','targetBodyAnchor','attachmentOffsetNativeProposal','nativeSockets','nativeSocketsPerFrame']} for r in records]}
write(OUT/f'{PREFIX}.json',report);print(json.dumps({'source':6,'authoredPhases':24,'newCanonical':0,'palette':64,'decodedFrames':{k:v['frames'] for k,v in decoded.items()},'frostContact':FROST_CONTACT,'overlap':len(xs)}))
