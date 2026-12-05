"""Head technical finishing only: preserve authored geometry, fix body palette and pack idle holds."""
from pathlib import Path
from PIL import Image
import numpy as np,json,hashlib,copy,math
R=Path(__file__).resolve().parents[4];O=R/'docs/art-previews';DEST=Path(__file__).parent/'finalized';DEST.mkdir(exist_ok=True)
def read(p):return json.loads(Path(p).read_text(encoding='utf-8-sig'))
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def write(p,d):Path(p).write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
def bbox(a):
 y,x=np.where(a[:,:,3]>0);return [int(x.min()),int(y.min()),int(x.max()+1),int(y.max()+1)]
NEUTRAL=read(O/'n54-selected-monsters-m1-body-neutral.json');MOTION=read(O/'n54-selected-monsters-m1-motion.json');FX=read(O/'n54-selected-monsters-m1-fx.json')
assets=[];characters={};effects={};stats={}
for role in ['axe','brute']:
 n=next(d for d in NEUTRAL['records'] if d['monster']==role);inputs={'idle':[(n['guide'],n['rig'],'held-neutral',False)]}
 for state in ['move','attack']:
  row=next(d for d in MOTION['rows'] if d['monster']==role and d['state']==state)
  inputs[state]=[(f'art/source/n54/selected-monsters/{role}/{state}-frame-{f["index"]}.guide.png',f['rig'],f['phase'],f['release']) for f in row['frames']]
 frames={};visible=[]
 for state,items in inputs.items():
  frames[state]=[]
  for p,rig,phase,release in items:
   a=np.array(Image.open(R/p).convert('RGBA'));assert a.shape==(256,256,4);a[:,:,3]=np.where(a[:,:,3]>=128,255,0);a[a[:,:,3]==0]=0;visible.append(a[a[:,:,3]>0][:,:3]);frames[state].append((a,rig,phase,release,p))
 pixels=np.concatenate(visible);width=min(4096,len(pixels));height=math.ceil(len(pixels)/width);training=np.empty((height*width,3),dtype=np.uint8);training[:len(pixels)]=pixels;training[len(pixels):]=pixels[-1]
 q=Image.fromarray(training.reshape(height,width,3)).quantize(colors=64,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE);pal=np.array(q.getpalette(),dtype=np.uint8).reshape(-1,3)[np.unique(np.asarray(q))];assert len(pal)<=64
 nonblack=pal[np.any(pal!=0,axis=1)];dark=nonblack[np.argmin(nonblack.astype('int32').sum(axis=1))];characters[role]={'bodyReferenceNative':104 if role=='axe' else 160,'bodyWorld':52 if role=='axe' else 80,'cell':256,'groundOrigin':[128,224],'drawScale':.5,'paletteRGB':pal.tolist(),'states':{}}
 rolecolors=set();mapped=0
 for state,items in frames.items():
  if state=='idle':items=items*2
  output=Image.new('RGBA',(256*len(items),256));rigs=[];frameHashes=[];sourceFrames=[]
  for i,(a,rig,phase,release,p) in enumerate(items):
   out=a.copy();mask=a[:,:,3]>0;rgb=a[mask][:,:3].astype('int32');result=np.empty((len(rgb),3),dtype=np.uint8)
   for start in range(0,len(rgb),8192):
    d=rgb[start:start+8192,None,:]-pal.astype('int32')[None,:,:];result[start:start+8192]=pal[np.argmin((d*d).sum(axis=2),axis=1)]
   out[mask,:3]=result;edge=np.zeros(mask.shape,dtype=bool);pad=np.pad(mask,1,constant_values=False)
   for dy in range(3):
    for dx in range(3):edge|=mask&~pad[dy:dy+256,dx:dx+256]
   black=edge&np.all(out[:,:,:3]==0,axis=2);mapped+=int(black.sum());out[black,:3]=dark;assert np.array_equal(out[:,:,3],a[:,:,3]);b=bbox(out);assert min(b[0],b[1],256-b[2],256-b[3])>=2,(role,state,i,b)
   anchors={k:copy.deepcopy(v['native']) for k,v in rig.items()};alphas={k:int(out[round(v[1]),round(v[0]),3]) for k,v in anchors.items()};assert min(alphas.values())==255,(role,state,i,alphas)
   payload={'index':i,'phase':phase,'anchors':anchors,'anchorAlpha':alphas,'groundOrigin':[128,224],'visibleNativeBounds':b,'releasePoseArtOnly':bool(release),'sourceFile':p,'sourceSHA256':sha(R/p)}
   if 'grip' in anchors and 'emitter' in anchors:
    g,e=anchors['grip'],anchors['emitter'];payload['weaponAngleDegrees0UpCW']=round(math.degrees(math.atan2(e[0]-g[0],g[1]-e[1]))%360,3)
   im=Image.fromarray(out);h=hashlib.sha256(im.tobytes()).hexdigest();payload['rgbaSHA256']=h;frameHashes.append(h);rigs.append(payload);sourceFrames.append({'file':p,'sha256':sha(R/p)});output.alpha_composite(im,(i*256,0));rolecolors.update(map(tuple,out[mask][:,:3]))
  name=f'mon_lair_{role}_{state}_{len(items)}f.png';p=DEST/name;output.save(p);incoming=R/'art/incoming'/name;incoming.write_bytes(p.read_bytes());h=sha(p)
  asset={'file':name,'path':incoming.relative_to(R).as_posix(),'source':p.relative_to(R).as_posix(),'sha256':h,'kind':'body','monster':role,'state':state,'cell':256,'size':[output.width,256],'frameCount':len(items),'frames':rigs,'sourceFrames':sourceFrames,'bodyPalettePolicy':'shared64RGB across neutral/move/attack; alpha threshold128; local existing shade replaces pureblack outer contours only','authoredPoseCount':1 if state=='idle' else 4,'heldDuplicateIdle':state=='idle'};assets.append(asset)
  characters[role]['states'][state]={'file':asset['path'],'sha256':h,'cell':256,'frameCount':len(items),'frames':rigs,'loop':state in ['idle','move'],'heldNeutral':state=='idle','inspectionFrameMs':1000 if state=='idle' else 140,'runtimeTimingConfirmed':False,'releasePoseArtOnly':2 if state=='attack' else None}
 assert len(rolecolors)<=64;stats[role]={'actualSharedRGB':len(rolecolors),'outerBlackPixelsMapped':mapped,'alphaGeometryUnchangedFromSourceThreshold128':True}
for d in FX['records']:
 name=f"fx_lair_{d['monster']}_{ {'axestrike':'strike','punchenergy':'punch'}.get(d['id'],d['id']) }_4f.png";src=R/d['file'];im=Image.open(src).convert('RGBA');a=np.array(im);assert set(np.unique(a[:,:,3])).issubset({0,64,128,192,255});assert len({tuple(v) for v in a[a[:,:,3]>0][:,:3]})<=64
 dest=R/'art/incoming'/name;dest.write_bytes(src.read_bytes());frames=[]
 for i in range(4):
  f=im.crop((i*d['cell'],0,(i+1)*d['cell'],d['cell']));assert hashlib.sha256(f.tobytes()).hexdigest()==d['frames'][i]['rgbaSha256'];frames.append({'index':i,'rgbaSHA256':d['frames'][i]['rgbaSha256'],'bounds':d['frames'][i]['nativeBounds']})
 a={'file':name,'path':dest.relative_to(R).as_posix(),'source':d['file'],'sha256':sha(src),'kind':'FX','monster':d['monster'],'effect':d['id'],'cell':d['cell'],'size':list(im.size),'frameCount':4,'frames':frames};assets.append(a);effects[d['monster']+'-'+d['id']]={'file':a['path'],'sha256':a['sha256'],'cell':d['cell'],'frameCount':4,'sourceOrigin':d['origin'],'targetBodyAnchor':d['targetRole'],'loop':d['loop'],'blend':'NORMAL for coloured artwork; isolated hot-core ADD optional','producerProofBlend':'ADD is a source preview, not required renderer setting','phaseBinding':'independent ambient loop' if d['loop'] else 'attack4 phase0..3; align effect peak2 with body release pose2','inspectionFrameMs':140,'runtimeTimingConfirmed':False}
assert len(assets)==10
report={'task':'N54-MINIONS canonical batchM1','bodyGeometry':'Technical threshold128/palette64/outerblack cleanup only. No authored body pixels painted or poses generated by script.','assets':assets,'characters':characters,'effects':effects,'finishing':stats,'sourceBindings':[{'file':p,'sha256':hashlib.sha256((R/p).read_text(encoding='utf-8-sig').encode('utf-8')).hexdigest(),'hashPolicy':'sha256-utf8-lf'} for p in ['docs/art-previews/n54-selected-monsters-m1-body-neutral.json','docs/art-previews/n54-selected-monsters-m1-motion.json','docs/art-previews/n54-selected-monsters-m1-fx.json','art/source/n54/selected-monsters/finalize-m1.py']],'runtimeIntegrated':False,'CodeAdapterAcknowledged':False}
write(O/'n54-minions-batchM1.json',report);print(json.dumps({'canonical':10,'body':6,'FX':4,'finishing':stats,'runtime':False}))
