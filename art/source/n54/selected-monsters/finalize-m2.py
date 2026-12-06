"""Head palette/padding only. Preserve imagegen body geometry and actual measured rig."""
from pathlib import Path
from PIL import Image
import numpy as np,json,hashlib,copy,math
R=Path(__file__).resolve().parents[4];O=R/'docs/art-previews';DEST=Path(__file__).parent/'finalized';DEST.mkdir(exist_ok=True)
def read(p):return json.loads(Path(p).read_text(encoding='utf-8-sig'))
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def textsha(p):return hashlib.sha256(Path(p).read_text(encoding='utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode('utf8')).hexdigest()
def write(p,d):Path(p).write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
def shift(anchors,dx,dy):
 out=copy.deepcopy(anchors)
 for k,v in out.items():
  if isinstance(v,list):out[k]=[v[0]+dx,v[1]+dy]
  elif isinstance(v,dict):
   for hoof in v.values():
    if isinstance(hoof,dict):
     for t in ['point','edgePoint']:
      if t in hoof:hoof[t]=[hoof[t][0]+dx,hoof[t][1]+dy]
 return out
neutral=read(O/'n54-selected-monsters-m2-neutral-rig.json');fx=read(O/'n54-selected-monsters-m2-fx.json');assets=[];characters={};effects={};stats={}
for role in ['caster','mounted']:
 n=next(x for x in neutral['assets'] if x['owner']==role);inputs={'idle':[(n['bodyPath'],n['cell'],0,n['groundOrigin'],n['points'],'held-neutral')]}
 states=read(O/f'n54-selected-monsters-m2-{role}-states.json')
 for s in states['assets']:
  state='move' if '_move_' in s['path'] else 'attack';inputs[state]=[(s['path'],s['cell'],f['index'],s['groundOrigin'],f['anchors'],f['phase']) for f in s['frames']]
 frames={};visible=[]
 for state,items in inputs.items():
  frames[state]=[]
  for p,c,i,origin,rig,phase in items:
   im=Image.open(R/p).convert('RGBA').crop((i*c,0,(i+1)*c,c));a=np.array(im);a[:,:,3]=np.where(a[:,:,3]>=128,255,0);a[a[:,:,3]==0]=0
   dx,dy=128-origin[0],224-origin[1];assert dx>=0 and dy>=0 and dx+c<=256 and dy+c<=256
   padded=np.zeros((256,256,4),dtype=np.uint8);padded[dy:dy+c,dx:dx+c]=a
   frames[state].append((padded,shift(rig,dx,dy),phase,p,c,i,[dx,dy]));visible.append(a[a[:,:,3]>0][:,:3])
 pixels=np.concatenate(visible);w=min(4096,len(pixels));h=math.ceil(len(pixels)/w);training=np.empty((h*w,3),dtype=np.uint8);training[:len(pixels)]=pixels;training[len(pixels):]=pixels[-1]
 q=Image.fromarray(training.reshape(h,w,3)).quantize(colors=64,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE);pal=np.array(q.getpalette(),dtype=np.uint8).reshape(-1,3)[np.unique(np.asarray(q))];nonblack=pal[np.any(pal!=0,axis=1)];dark=nonblack[np.argmin(nonblack.astype('int32').sum(axis=1))]
 characters[role]={'bodyReferenceNative':104 if role=='caster' else 160,'bodyWorld':52 if role=='caster' else 80,'cell':256,'groundOrigin':[128,224],'drawScale':.5,'paletteRGB':pal.tolist(),'states':{}};allcolors=set();mapped=0
 for state,items in frames.items():
  if state=='idle':items=items*2
  sheet=Image.new('RGBA',(256*len(items),256));rigs=[];sourceFrames=[]
  for i,(a,anchors,phase,p,c,si,offset) in enumerate(items):
   out=a.copy();mask=a[:,:,3]>0;rgb=a[mask][:,:3].astype('int32');result=np.empty((len(rgb),3),dtype=np.uint8)
   for start in range(0,len(rgb),8192):
    delta=rgb[start:start+8192,None,:]-pal.astype('int32')[None,:,:];result[start:start+8192]=pal[np.argmin((delta*delta).sum(axis=2),axis=1)]
   out[mask,:3]=result;edge=np.zeros(mask.shape,dtype=bool);pad=np.pad(mask,1,constant_values=False)
   for dy in range(3):
    for dx in range(3):edge|=mask&~pad[dy:dy+256,dx:dx+256]
   black=edge&np.all(out[:,:,:3]==0,axis=2);mapped+=int(black.sum());out[black,:3]=dark;assert np.array_equal(out[:,:,3],a[:,:,3]);im=Image.fromarray(out);bb=im.getbbox();assert bb and min(bb[0],bb[1],256-bb[2],256-bb[3])>=2
   alphas={k:int(out[round(v[1]),round(v[0]),3]) for k,v in anchors.items() if isinstance(v,list)}
   required=['freePalm','staffGrip'] if role=='caster' else ['bannerGrip','reinsGrip']
   for k in required:assert alphas[k]==255,(role,state,i,k,alphas[k])
   for family in ['hooves','hoofContact']:
    for k,v in anchors.get(family,{}).items():
     x,y=v['point'];v['actualFinalPixelRGBA']=out[round(y),round(x)].tolist()
   payload={'index':i,'phase':phase,'anchors':anchors,'anchorAlpha':alphas,'groundOrigin':[128,224],'visibleNativeBounds':list(bb),'releasePoseArtOnly':state=='attack' and i==2,'sourceFile':p,'sourceSHA256':sha(R/p),'sourceCell':c,'sourceFrame':si,'paddingTranslationNative':offset,'rgbaSHA256':hashlib.sha256(im.tobytes()).hexdigest()};rigs.append(payload);sourceFrames.append({'file':p,'sha256':sha(R/p),'cell':c,'frame':si,'paddingTranslationNative':offset});sheet.alpha_composite(im,(i*256,0));allcolors.update(map(tuple,out[mask][:,:3]))
  name=f'mon_lair_{role}_{state}_{len(items)}f.png';dest=DEST/name;sheet.save(dest);incoming=R/'art/incoming'/name;incoming.write_bytes(dest.read_bytes());h=sha(dest)
  asset={'file':name,'path':incoming.relative_to(R).as_posix(),'source':dest.relative_to(R).as_posix(),'sha256':h,'kind':'body','monster':role,'state':state,'cell':256,'size':list(sheet.size),'frameCount':len(items),'frames':rigs,'sourceFrames':sourceFrames,'authoredPoseCount':1 if state=='idle' else 4,'heldDuplicateIdle':state=='idle'};assets.append(asset)
  characters[role]['states'][state]={'file':asset['path'],'sha256':h,'cell':256,'frameCount':len(items),'frames':rigs,'loop':state in ['idle','move'],'heldNeutral':state=='idle','inspectionFrameMs':1000 if state=='idle' else 140,'runtimeTimingConfirmed':False,'releasePoseArtOnly':2 if state=='attack' else None}
 assert len(allcolors)<=64;stats[role]={'actualSharedRGB':len(allcolors),'outerBlackPixelsMapped':mapped,'alphaGeometryUnchangedFromSourceThreshold128AndPadding':True}
names={'brazier_loop':'fx_lair_caster_brazier_flame_4f.png','palm_loop':'fx_lair_caster_palm_flame_4f.png','projectile':'fx_lair_caster_projectile_4f.png','hoof_wake':'fx_lair_mounted_hoof_wake_4f.png'}
for d in fx['assets']:
 src=R/d['path'];im=Image.open(src).convert('RGBA');a=np.array(im);assert sha(src)==d['sha256'];assert set(np.unique(a[:,:,3])).issubset({0,64,128,192,255});assert len({tuple(v) for v in a[a[:,:,3]>0][:,:3]})<=64
 name=names[d['key']];dest=R/'art/incoming'/name;dest.write_bytes(src.read_bytes());frames=[]
 for i,f in enumerate(d['frames']):
  imf=im.crop((i*d['cell'],0,(i+1)*d['cell'],d['cell']));assert hashlib.sha256(imf.tobytes()).hexdigest()==f['sha256RGBA'];frames.append({'index':i,'rgbaSHA256':f['sha256RGBA'],'bounds':f['bounds'],'rearTailAttachment':f.get('rearTailAttachment')})
 asset={'file':name,'path':dest.relative_to(R).as_posix(),'source':d['path'],'sha256':sha(src),'kind':'FX','monster':d['owner'],'effect':d['key'],'cell':d['cell'],'size':list(im.size),'frameCount':4,'frames':frames};assets.append(asset)
 target={'brazier_loop':'brazierAperture','palm_loop':'freePalm','projectile':'freePalm','hoof_wake':'hoofImpactPairMidpoint'}[d['key']];mode={'brazier_loop':'local','palm_loop':'local','projectile':'projectile','hoof_wake':'world-impact'}[d['key']]
 effects[d['owner']+'-'+d['key']]={'file':asset['path'],'sha256':asset['sha256'],'cell':d['cell'],'frameCount':4,'sourceOrigin':d['origin'],'targetBodyAnchor':target,'loop':mode=='local','phaseLoopWhileEntityAlive':d['loopArt'],'attachmentMode':mode,'spawnBodyFrame':2 if mode!='local' else None,'drawOrder':'before-body' if d['key'] in ['brazier_loop','hoof_wake'] else 'after-body','blend':'NORMAL','inspectionFrameMs':140,'runtimeTimingConfirmed':False,'measuredRearTailByFrame':[f.get('rearTailAttachment') for f in d['frames']] if mode=='projectile' else None,'placementRule':{'local':'Follow actual current pose anchor; do not use a fixed staff/palm delta.','projectile':'Spawn ONE entity on attack release2 from freePalm, then detach and advance in world. Origin is core88,64, NOT cell centre. Rear-tail points are launch-root inspection only, not a per-frame motion correction.','world-impact':'Spawn only when attack2 both front hooves actually impact; fix the measured impact midpoint in WORLD coordinates through4FXphases. Never attach to airborne rear1 or move the wake with recovery.'}[mode]}
assert len(assets)==10
bindings=['docs/art-previews/n54-selected-monsters-m2-neutral-rig.json','docs/art-previews/n54-selected-monsters-m2-caster-states.json','docs/art-previews/n54-selected-monsters-m2-mounted-states.json','docs/art-previews/n54-selected-monsters-m2-fx.json','art/source/n54/selected-monsters/finalize-m2.py']
write(O/'n54-minions-batchM2.json',{'task':'N54-MINIONS canonical batchM2','bodyGeometry':'No body rescale/repose. Technical binaryalpha/shared64RGB, padding to commonground and outerblack cleanup only.','assets':assets,'characters':characters,'effects':effects,'finishing':stats,'sourceBindings':[{'file':p,'sha256':textsha(R/p),'hashPolicy':'sha256-utf8-lf'} for p in bindings],'runtimeIntegrated':False,'CodeAdapterAcknowledged':False});print(json.dumps({'canonical':10,'body':6,'FX':4,'finishing':stats,'runtime':False}))
