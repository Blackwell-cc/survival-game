"""Measure actual authored cores and compose unchanged hero/body static ART specimens."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,hashlib,math
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[4];OUT=ROOT/'docs/art-previews';PREFIX='n54-warrior-v3-flow'
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
def rel(p):return Path(p).relative_to(ROOT).as_posix()
def bind(p):return {'path':rel(p),'sha256':sha(p)}
def dump(p,x):Path(p).write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
reportpath=OUT/f'{PREFIX}-masters.json';r=json.loads(reportpath.read_text(encoding='utf-8'));FX={e['key']:Image.open(ROOT/e['native']['path']).convert('RGBA') for e in r['records']};bodypath=OUT/'n54-legend-runtime.json';R=json.loads(bodypath.read_text(encoding='utf-8'));attack=R['classes']['warrior']['states']['attack'];run=R['classes']['warrior']['states']['run'];bindings=[]
for state,e in [('attack',attack),('run',run)]:
 p=ROOT/e['file'];assert sha(p)==e['sha256'];bindings.append(dict(bind(p),state=state,cell=256,body150=True,groundOrigin=[128,192],drawScale=.5))
FEATURES={}
for e in r['records']:
 key=e['key'];im=FX[key];a=np.array(im);core=(a[:,:,3]>=200)&(a[:,:,0]>=220)&(a[:,:,1]>=145)&(a[:,:,2]>=200);ys,xs=np.where(core)
 def sample(p):return {'point':p,'RGBA':list(im.getpixel(tuple(p))),'pointRole':'actual native pixel sample of selected energy feature; alpha reported, not assumed opaque'}
 if key=='crescent_sweep':
  # Front WHITE-PINK core pad, not the broader low-alpha halo rectangle.
  xx=int(xs.max());yy=int(round(float(ys[xs==xx].mean())));q=[xx,yy]
  if not core[q[1],q[0]]:q=[xx,int(ys[xs==xx][0])]
  pivot=[240,256];assert im.getpixel(tuple(pivot))[3]==0
  f={'nativeOrigin':pivot,'originNormalized':[v/512 for v in pivot],'rotationGripPivot':sample(pivot),'rotationGripPivotIsLogical':True,'leadingCoreContact':sample(q),'referenceForwardAngleCW0Up':math.degrees(math.atan2(q[0]-pivot[0],-(q[1]-pivot[1])))%360,'gripToCoreContactDistanceNative':math.dist(pivot,q),'actualHeroBinding':{'file':attack['file'],'sourceSHA256':attack['sha256'],'state':'attack','frame':2,'grip':attack['frames'][2]['grip'],'weaponTip':attack['frames'][2]['weaponTip'],'weaponAngleCW0Up':attack['frames'][2]['weaponAngleDegrees']},'mapping':'Align logical rotationGripPivot with the actual moving hero grip. Rotate FX only to actual weapon axis; actor texture/scale/angle remain unchanged. Leading core contact is separate from halo bounds.'}
 elif key=='sword_wave':
  xx=int(xs.max());yy=int(round(float(ys[xs==xx].mean())));q=[xx,yy]
  if not core[q[1],q[0]]:q=[xx,int(ys[xs==xx][0])]
  rear=[104,256];head=[397,256]
  f={'nativeOrigin':q,'originNormalized':[v/512 for v in q],'leadingCorePoint':sample(q),'headCoreCentre':sample(head),'rearEnergySocket':sample(rear),'sourceForwardAngleCW0Up':90,'releaseEmitter':{'space':'actual hero source native, NOT this texture halo bbox','file':attack['file'],'sourceSHA256':attack['sha256'],'state':'attack','frame':2,'point':attack['frames'][2]['weaponTip'],'role':'actual greatsword tip release socket'},'mapping':'Projectile world position should bind the leading/core feature, initially released at actual hero weaponTip. RearEnergySocket describes the authored wake, not a second spawn or an invented extra projectile. +X axis; Code owns movement, collisions and endpoint impacts.'}
 else:
  head=[397,256];tail=[83,245];rear=[99,244]
  f={'nativeOrigin':head,'originNormalized':[v/512 for v in head],'headAttachment':sample(head),'leadingCorePoint':sample([408,256]),'trailingEmberCentre':sample(tail),'trailingRibbonSample':sample(rear),'sourceForwardAngleCW0Up':90,'sourceTailToHeadAxis':[tail,head],'mapping':'Head attaches to sampled actual Warrior movement positions with a caller-owned rear offset. Ribbon/particles fade behind the real world path. No fixed Blink link, no rotating/stretching the actor, no separate destination actor. Static master only; Head/Code owns continuous-time sampling.'}
 f.update(measuredOn=bind(ROOT/e['native']['path']),nativeCell=512,pointConvention='feature RGBA witnesses use integer pixel indices; nativeOrigin is the separate continuous texture anchor; bounds max-exclusive',nativeOriginIsContinuousAnchor=True,mirrorPixelPoint='[511-x,y]',mirrorContinuousAnchor='[512-x,y]',mirrorAngle='(360-angle)%360',damageShapeOrRadiusAssigned=False,actualEmitterNotGlowBounds=True)
 if key in ['crescent_sweep','sword_wave']:f['leadingCoreSelection']='Rightmost actual foreground white-pink core samples (A>=200,R>=220,G>=145,B>=200), meanY at that core boundary; excludes the wider low-alpha purple glow.'
 if key=='charge_trail':f['measuredTailToHeadAngleCW0Up']=math.degrees(math.atan2(head[0]-tail[0],-(head[1]-tail[1])))%360
 FEATURES[key]=f;e['features']=f;e['featureMeasurementStatus']='actual native core/grip/emitter/head samples with explicit alpha; Head review pending'
dump(OWN/'features.json',FEATURES)
font=ImageFont.load_default(size=19);small=ImageFont.load_default(size=14);groundpath=ROOT/'art/incoming/lair_tile_scorched_stone_a.png';ground=Image.open(groundpath).convert('RGBA').resize((108,108),Image.Resampling.BILINEAR)
def background(size,lair):
 im=Image.new('RGBA',size,(27,23,41,255))
 if lair:
  for y in range(0,size[1],108):
   for x in range(0,size[0],108):im.alpha_composite(ground,(x,y))
 return im
def hero(state,n):
 e=attack if state=='attack' else run;im=Image.open(ROOT/e['file']).convert('RGBA');return im.crop((n*256,0,(n+1)*256,256))
def actor(im,state,n,ground):
 f=hero(state,n).resize((216,216),Image.Resampling.BILINEAR);xy=[round(ground[0]-108),round(ground[1]-162)];im.alpha_composite(f,xy);return {'state':state,'frame':n,'groundScreen':ground,'topLeft':xy,'nativePivot':[128,192],'screenScale':.84375,'bodyScreenReference':126.5625,'rotationAppliedToActor':0,'actorGeometryChanged':False}
def place_fx(im,f,pivot,target,scale=.84375,angle=0):
 # Inverse continuous transform directly into the final proof canvas; source
 # features map algebraically, without rotating/resizing the actor.
 a=math.radians(angle);cs=math.cos(a);sn=math.sin(a);tx,ty=target;px,py=pivot
 inv=[cs/scale,sn/scale,px-(cs*tx+sn*ty)/scale,-sn/scale,cs/scale,py+(sn*tx-cs*ty)/scale]
 layer=f.convert('RGBa').transform(im.size,Image.Transform.AFFINE,inv,resample=Image.Resampling.BICUBIC,fillcolor=(0,0,0,0)).convert('RGBA');im.alpha_composite(layer)
 def map_point(p):dx=(p[0]-px)*scale;dy=(p[1]-py)*scale;return [tx+cs*dx-sn*dy,ty+sn*dx+cs*dy]
 return {'pivotNative':pivot,'targetScreen':target,'screenScale':scale,'previewWorldPerNativePixel':.5,'angleCW':angle,'inverseAffine':inv,'outputAlphaBounds':layer.getbbox(),'sampler':'premultiplied RGBA BICUBIC proxy for LINEAR; not runtime capture'},map_point
proof=Image.new('RGBA',(1920,1080),(27,23,41,255));pd=ImageDraw.Draw(proof);placements=[]
for row in range(2):
 for col,key in enumerate(FX):
  card=background((640,540),row==1);d=ImageDraw.Draw(card);d.text((12,10),key+' / '+('LAIR' if row else 'DARK'),font=font,fill='#efcfea');d.text((12,36),'Static ART specimen / actual Warrior body127px',font=small,fill='#d6c9e5');f=FX[key];feat=FEATURES[key]
  if key=='crescent_sweep':
   g=[190,345];gr=attack['frames'][2]['grip'];grip=[g[0]+(gr[0]-128)*.84375,g[1]+(gr[1]-192)*.84375];angle=attack['frames'][2]['weaponAngleDegrees']-feat['referenceForwardAngleCW0Up'];pl,mp=place_fx(card,f,feat['nativeOrigin'],grip,angle=angle);body=actor(card,'attack',2,g);extra={'actualGripScreen':grip,'coreContactScreen':mp(feat['leadingCoreContact']['point']),'weaponTipScreen':[g[0]+(240-128)*.84375,g[1]+(192-192)*.84375],'contactRole':'visible leading energy pad; art extent only, not current damage range'}
  elif key=='sword_wave':
   g=[180,345];pl,mp=place_fx(card,f,feat['nativeOrigin'],[490,345]);body=actor(card,'attack',2,g);extra={'releaseEmitterScreen':[g[0]+(240-128)*.84375,g[1]],'leadingCoreScreen':mp(feat['leadingCorePoint']['point']),'specimenStage':'post-release position example, not an animated travel/damage claim'}
  else:
   g=[535,370];head=[g[0]-26,g[1]-46];pl,mp=place_fx(card,f,feat['nativeOrigin'],head);body=actor(card,'run',1,g);extra={'sampledMovementGroundScreen':g,'headAttachmentScreen':head,'artistPreviewRearOffsetScreen':[-26,-46],'worldPath':'actual sampled movement positions, caller-owned; not a fixed link or duplicate actor'}
  bounds=pl['outputAlphaBounds'];assert bounds and bounds[0]>=0 and bounds[1]>=55 and bounds[2]<=640 and bounds[3]<=530,(key,bounds,'proof clips subject; change layout, never crop FX')
  d=ImageDraw.Draw(card);d.text((12,510),'FX scale shown is a proposal; Code owns real reach/damage.',font=small,fill='#d6c9e5');proof.alpha_composite(card,(col*640,row*540));placements.append({'key':key,'background':'actual lair' if row else 'dark','panelOffsetScreen':[col*640,row*540],'FX':pl,'hero':body,**extra})
proof.convert('RGB').save(OUT/f'{PREFIX}-hero-comparison.png')
# Native feature overlay is documentation only; no overlay pixels enter masters.
ov=Image.new('RGBA',(1536,552),(27,23,41,255));d=ImageDraw.Draw(ov)
for col,(key,f) in enumerate(FX.items()):
 x=col*512;ov.alpha_composite(f,(x,40));e=FEATURES[key];pts=[('origin',e['nativeOrigin'],'#ffc864')]
 if key=='crescent_sweep':pts.append(('contact',e['leadingCoreContact']['point'],'#67e2ff'))
 if key=='sword_wave':pts.extend([('rear socket',e['rearEnergySocket']['point'],'#80eeac'),('head core',e['headCoreCentre']['point'],'#67e2ff')])
 if key=='charge_trail':pts.extend([('trailing ember',e['trailingEmberCentre']['point'],'#80eeac'),('leading core',e['leadingCorePoint']['point'],'#67e2ff')])
 d.text((x+12,8),key+' / measured native features',font=small,fill='#efcfea')
 for label,p,c in pts:
  xx=x+p[0];yy=40+p[1];d.line((xx-5,yy,xx+5,yy),fill=c);d.line((xx,yy-5,xx,yy+5),fill=c);d.text((xx+7,yy+5),label,font=small,fill=c)
ov.convert('RGB').save(OUT/f'{PREFIX}-features.png')
r.update(featureSource=bind(OWN/'features.json'),featureProofBuilder=bind(__file__),actualHeroRuntime={'path':rel(bodypath),'sha256UTF8LF':hashlib.sha256(bodypath.read_text(encoding='utf-8').replace('\r\n','\n').encode()).hexdigest(),'hashPolicy':'UTF8-LF'},actualHeroBodyBindings=bindings,staticProofPlacements=placements,outputPreviews=[bind(OUT/f'{PREFIX}-masters.png'),bind(OUT/f'{PREFIX}-hero-comparison.png'),bind(OUT/f'{PREFIX}-features.png')],noActual60fpsAnimationAuthoredByThisTask=True,runtimeScaleIsHeadCodeProfileOwned=True)
dump(reportpath,r)
md=['# Warrior v3 FLOW — three static soft-light masters','','White-pink cores / magenta-violet body / smooth alpha. [Native masters on dark+lair](n54-warrior-v3-flow-masters.png) · [Actual127px Warrior comparison](n54-warrior-v3-flow-hero-comparison.png) · [Measured features](n54-warrior-v3-flow-features.png).','','These are **three static image_gen masters, not authored animation frames or a runtime capture**. Four built-in calls include one targeted correction of the sword-wave black matte; all originals/prompts/refs remain byte-exact. No hero/Mage/old49PNG was changed.','','| Master | Origin / key feature (native512) | Intended binding |','| --- | --- | --- |']
for key,e in FEATURES.items():md.append(f'| {key} | {e["nativeOrigin"]} | {e["mapping"]} |')
md+=['','Input candidates are exact nearest x2(1024) of the512native RGBA masters. npm exact-grid3 conversion is byte-exact in decoded RGBA, including every continuous alpha value.128sharedRGB palette only; no alpha128cutoff or five-level alpha quantization. Full sourcecanvas uniformly sampled with32native padding; no effect painted by scripts.','','Crescent origin is an empty logical pivot (alpha0), not claimed opaque. White-pink core contacts and projectile/trail heads are sampled independently of the glow bounds. Pixel-point mirror uses511-x; continuous texture-anchor mirror uses512-x. Projectile starts at actual Warrior weaponTip, with its logical world position bound to the measured leading/core feature. Charge follows actual sampled movement positions; no fixedBlink link or actor rotation.','','Preview FX scale/world placement is an art proposal only. Head owns60fps continuous motion and all nine profiles. Code owns radius, damage, target queries, movement, spawn counts, collisions and balance; no gameplay improvement or activation is claimed here. Source contract, literal prompts, source/candidate/native SHA, RGBA, alpha, palette and exact conversion log are in [masters JSON](n54-warrior-v3-flow-masters.json).']
(OUT/f'{PREFIX}-masters.md').write_text('\n'.join(md)+'\n',encoding='utf-8',newline='\n');print(json.dumps({'features':3,'heroBodyScreen':126.5625,'proofPanels':6,'staticMasters':3,'authoredAnimationFrames':0}))
