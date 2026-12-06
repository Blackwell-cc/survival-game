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
 assert len(colors)<=64;dest=INS/f'{key}_4f.png';sheet.save(dest);FX[key]=frames;prompt=OWN/'prompts'/f'{key}.txt';refs=[ROOT/'art/source/n54/owner-selected-legendary.png',ROOT/'art/incoming/hero_warrior_legendary_attack_6f.png']
 records.append({'key':key,'skillId':d['skillId'],'mode':'built-in image_gen','generatedAbsolutePath':paths[key],'originalSHA256':sha(raw),'raw':bind(raw),'rawSize':[w,h],'promptFile':bind(prompt),'literalPrompt':prompt.read_text('utf8'),'references':[dict(bind(p),role='owner selected colour/material only, no reference pixels reused' if i==0 else 'actual unchanged Warrior body/weapon/scale reference only') for i,p in enumerate(refs)],'inspectionSheet':bind(dest),'inspectionCell':256,'inspectionDimensions':[1024,256],'paletteRGBCount':len(colors),'frames':infos,'proposedWorldAnchorMode':d['mode'],'targetBodyAnchor':d['socket'],'attachmentOffsetNativeProposal':[0,0] if d['mode']=='actor-local' else None,'socketStatus':'Measured generated semantic origin; actual actor socket from selected rig. FX range/clock proposals remain Code-owned.','sourceOnly':True,'canonicalDimensionsApproved':False})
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
rtpath=OUT/'n54-legend-runtime.json';rt=json.loads(rtpath.read_text('utf8'));body=rt['classes']['warrior']['states']['attack'];bp=ROOT/body['file'];assert sha(bp)==body['sha256'];full=Image.open(bp).convert('RGBA');BODIES=[full.crop((i*256,0,(i+1)*256,256)) for i in range(6)];bodybindings=[dict(bind(bp),classId='warrior',state='attack',frameRGBA=[rgba(x) for x in BODIES],rigFrames=body['frames'])]
minpath=OUT/'n54-minions-runtime.json';mini=json.loads(minpath.read_text('utf8'));foe=mini['characters']['axe']['states']['idle'];fp=ROOT/foe['file'];assert sha(fp)==foe['sha256'];foeim=Image.open(fp).convert('RGBA').crop((0,0,256,256));CAM=1.6875;BS=.5*CAM;SCALES={k:v['drawScale'] for k,v in defs.items()}
def draw(canvas,im,origin,point,scale,flip=False):
 anchor=list(origin)
 if flip:im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT);anchor[0]=im.width-anchor[0]
 resized=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.BILINEAR);pos=[round(point[0]-anchor[0]*scale),round(point[1]-anchor[1]*scale)];canvas.alpha_composite(resized,tuple(pos));return {'point':list(point),'nativeOriginAfterFlip':anchor,'topLeft':pos,'drawScreenScale':scale,'flipped':flip}
def socket(ground,p,flip):return [ground[0]+(128-p[0] if flip else p[0]-128)*BS,ground[1]+(p[1]-192)*BS]
CONTACTS={}
for flip in [False,True]:
 ground=[300 if not flip else 1620,450];sign=-1 if flip else 1;rig=body['frames'][2];point=socket(ground,rig['grip'],flip);chosen=None
 for dist in [170,160,180,150,190,140,200,130]:
  target=[ground[0]+sign*dist,450];a=Image.new('RGBA',(1920,1080));c=a.copy();draw(a,FX['warrior-shieldbash-brace'][2],defs['warrior-shieldbash-brace']['origin'],point,SCALES['warrior-shieldbash-brace']*CAM,flip);draw(c,foeim,[128,224],target,BS,not flip);aa=np.asarray(a)[:,:,3];bb=np.asarray(c)[:,:,3];ys,xs=np.where((aa>=128)&(bb>=128))
  if len(xs)>=30:
   cx,cy=xs.mean(),ys.mean();n=int(np.argmin((xs-cx)**2+(ys-cy)**2));chosen={'point':[int(xs[n]),int(ys[n])],'targetGround':target,'sharedOpaquePixels':len(xs),'intersectionBounds':[int(xs.min()),int(ys.min()),int(xs.max()+1),int(ys.max()+1)],'bodyFrame':2,'effectPhase':2,'artLayoutOnlyNotGameplayCollision':True};break
 assert chosen,('no visible shieldBash impact',flip);CONTACTS[str(flip)]=chosen
timeline=[];proof=[]
for tick in range(16):
 t=tick*80;out=bg((1920,1080));dr=ImageDraw.Draw(out);dr.rectangle((0,0,1919,92),fill='#171322');dr.text((24,12),'LEGENDARY WARRIOR / shieldBash + swordWave / ACTUAL BODY127px / SOURCE ART PROOF',font=TITLE,fill='#f1d49a');dr.text((24,54),'Both facings / independent contact, flight and cast clocks / not gameplay footage or balance evidence',font=FONT,fill='#d9c9e6');placements=[];wf=min(tick//2,5);rig=body['frames'][wf]
 for row,skill in enumerate(['shieldBash','swordWave']):
  gy=450+row*500
  for flip in [False,True]:
   ground=[300 if not flip else 1620,gy];sign=-1 if flip else 1;target=CONTACTS[str(flip)]['targetGround'].copy() if row==0 else [660 if not flip else 1260,gy];target[1]=gy;draw(out,foeim,[128,224],target,BS,not flip)
   def fx(key,phase,point,event):
    if phase is None:return
    result=draw(out,FX[key][phase],defs[key]['origin'],point,SCALES[key]*CAM,flip);placements.append(dict(key=key,phase=phase,event=event,skillId=skill,actualBodyFrame=wf,**result))
   if row==0:
    if t<640:fx('warrior-shieldbash-brace',min(t//160,3),socket(ground,rig['grip'],flip),'actor-local actual grip')
    if 320<=t<720:fx('warrior-shieldbash-hit',(t-320)//100,CONTACTS[str(flip)]['point'],'visible target contact, one-shot')
   else:
    if t<480:fx('warrior-swordwave-charge',min(t//120,3),socket(ground,rig['grip'],flip),'actor-local actual grip')
    start=socket(ground,body['frames'][2]['weaponTip'],flip);end=[target[0],target[1]-55]
    if 320<=t<960:
     u=(t-320)/640;fx('warrior-swordwave-flight',(t//160)%4,[start[0]+(end[0]-start[0])*u,start[1]+(end[1]-start[1])*u],'detached world travel, not damage rule')
    if t>=960:fx('warrior-swordwave-hit',min((t-960)//80,3),end,'projectile endpoint impact')
   draw(out,BODIES[wf],[128,192],ground,BS,flip);dr=ImageDraw.Draw(out);dr.text((ground[0]-100,gy+26),skill+(' / LEFT' if flip else ' / RIGHT'),font=FONT,fill='#efdaaa')
 dr=ImageDraw.Draw(out);dr.ellipse((850,390,1070,470),outline='#b98460',width=2);dr.text((865,485),'WARNING SPACE',font=SM,fill='#e6c89f');dr.text((25,1035),f'ART tick{tick}/16 / sampled80ms. Source4phase160ms, contact100ms, travel640ms are INSPECTION proposals only. Code owns real events/numbers.',font=SM,fill='#dec9b4');timeline.append({'index':tick,'inspectionDurationMs':80,'timeMs':t,'bodyFrame':wf,'actualWarriorRig':rig,'placements':placements});proof.append(out.convert('RGB'))
proof[4].save(OUT/f'{PREFIX}-game-scale.png');proof[0].save(OUT/f'{PREFIX}-game-scale.gif',save_all=True,append_images=proof[1:],duration=80,loop=0,disposal=2,optimize=False)
decoded={}
for suffix,expected in [('effects',4),('game-scale',16)]:
 p=OUT/f'{PREFIX}-{suffix}.gif';g=Image.open(p);assert g.n_frames==expected;frames=[];contact=Image.new('RGB',(1600,1460) if suffix=='effects' else (1920,math.ceil(expected/3)*360))
 for i,f in enumerate(ImageSequence.Iterator(g)):
  a=f.convert('RGBA');assert a.getchannel('A').getextrema()==(255,255);frames.append({'index':i,'durationMs':f.info['duration'],'rgbaSHA256':rgba(a)});rgb=a.convert('RGB');contact.paste(rgb if suffix=='effects' else rgb.resize((640,360),Image.Resampling.BILINEAR),(0,i*365) if suffix=='effects' else (i%3*640,i//3*360))
 contact.save(OUT/f'{PREFIX}-{suffix}-decoded.png');decoded[suffix+'.gif']={'frames':expected,'durationsMs':[x['durationMs'] for x in frames],'size':list(g.size),'sha256':sha(p),'decodedRGBA':frames}
report={'task':'N54-LSKILL-'+B,'scope':'source shieldBash and swordWave only','createdSourceSheets':5,'authoredFXPhases':20,'newCanonicalAssets':0,'HeadAccepted':False,'CodeAcknowledged':False,'runtimeIntegrated':False,'gameplayCapture':False,'pipeline':'Common source scale per sheet, measured semantic socket translation, alpha<32/neutral-haze cleanup, class64RGB nearest palette and5alpha levels; no procedural painted energy.','generation':bind(OWN/'generation.json'),'builder':bind(__file__),'sourceReadOnlyBindings':[bind(rtpath),bind(minpath),bind(ROOT/'art/source/n54/owner-selected-legendary.png'),bind(grasspath),bind(fp)],'bodyBindings':bodybindings,'preview':{'camera':CAM,'heroDrawScale':.5,'heroBodyNative':150,'heroBodyScreen':126.5625,'bodyCell':256,'groundOrigin':[128,192],'filter':'BILINEAR at game scale, native source unchanged','sourceFXInspectionCell':256,'sourceFXDimensionsFinal':False,'FXDrawScaleProposals':SCALES,'blend':'NORMAL; optional ADD hot light must be separate','fourPhaseInspectionMs':160,'compositeTimeline':timeline,'actualDecodedGIFs':decoded,'visualContactLayoutCheck':CONTACTS,'facingCount':2,'independentClocks':True},'proposedEvents':{'shieldBash':'Brace at actual greatsword grip; hit at actual target contact. NO physical shield.','swordWave':'Charge at grip, release from measured swordTip then detached world flight and endpoint hit.'},'knownLimits':['Source-only, not incoming/registry/gameplay.','All timing, scale and contact positions are art proposals, not simulation damage/range/cooldown.','No physical hero rotation, no body regenerated or original bytes changed.','Head/Code must verify event mapping, actual facing and skill cadence in game.'],'records':[{k:r[k] for k in ['key','skillId','raw','inspectionSheet','inspectionCell','paletteRGBCount','frames','proposedWorldAnchorMode','targetBodyAnchor','attachmentOffsetNativeProposal']} for r in records]};write(OUT/f'{PREFIX}.json',report)
print(json.dumps({'sourceSheets':5,'authoredPhases':20,'newCanonical':0,'contact':CONTACTS,'actualGIFs':{k:v['frames'] for k,v in decoded.items()}}))
