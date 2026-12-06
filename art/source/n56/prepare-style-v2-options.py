"""Same authored borderless geometry, two colour options; no effect shapes are painted.
PartA only. Source RGB/alpha master is the new image_gen V2, never the rejected old-alpha lock.
"""
from pathlib import Path
from PIL import Image
import numpy as np,json,hashlib,copy
R=Path(__file__).resolve().parents[3];O=Path(__file__).parent;V=O/'style-v2';DEST=V/'palettes';DEST.mkdir(parents=True,exist_ok=True)
def sha(p):
 p=Path(p);b=p.read_bytes()
 if p.suffix in ['.json','.md','.txt','.py']:b=b.decode('utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode()
 return hashlib.sha256(b).hexdigest()
def read(p):return json.loads(Path(p).read_text(encoding='utf-8-sig'))
def write(p,v):Path(p).write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
records=[];sources=[]
for kit in ['ground','fall']:
 p=V/kit/'manifest.json';m=read(p)
 sources.append(dict(path=p.relative_to(R).as_posix(),sha256=sha(p),hashEncoding='sha256-utf8-lf'))
 records.extend(copy.deepcopy(m['records']))
assert len(records)==3 and {a['part'] for a in records}=={'warning','fall','impact'}
stops=[(0,'#3b0f70'),(.22,'#7c27d8'),(.36,'#ef3ff0'),(.48,'#ff578a'),(.62,'#ff943c'),(.79,'#ffe88f'),(1,'#fff4ff')]
xs=np.array([v[0] for v in stops]);palette=np.array([[int(v[1][i:i+2],16) for i in (1,3,5)] for v in stops])
reports=[]
for option in ['a','b']:
 out=[];(DEST/option).mkdir(exist_ok=True)
 for source in records:
  p=R/source['nativePath'];im=Image.open(p).convert('RGBA');a=np.array(im);assert im.size==(1024,256)
  converted=a.copy();method='Identity on original newV2 borderless image_gen colours'
  if option=='a':
   rgb=a[:,:,:3].astype(float);luma=(rgb@np.array([.2126,.7152,.0722]))/255
   v=np.clip(luma,0,1)**.8;graded=np.zeros_like(rgb)
   for c in range(3):graded[:,:,c]=np.interp(v,xs,palette[:,c])
   # Preserve dark solid rock facets; only colour/light transfer over the existing energy volumes.
   factor=np.clip((luma-.13)/.19,0,1);factor=factor*factor*(3-2*factor)
   converted[:,:,:3]=np.rint(rgb*(1-factor[:,:,None])+graded*factor[:,:,None]).astype('uint8')
   method='Smooth luminance-to-elemental fire palette on newV2 RGB; original geometry/continuous alpha exact, dark rock facets retained'
  converted[a[:,:,3]==0]=0;assert np.array_equal(converted[:,:,3],a[:,:,3])
  path=DEST/option/f'fx_legend_mage_meteor_{source["part"]}_4f.png';Image.fromarray(converted).save(path)
  frames=[]
  for i,f in enumerate(source['frames']):
   phase=converted[:,i*256:(i+1)*256]
   frame=dict(index=i,phase=f.get('phase',str(i)),nativeOrigin=f['nativeOrigin'],RGBA_SHA256=hashlib.sha256(phase.tobytes()).hexdigest())
   if source['part']=='fall':
    tip=f['leadingTipLowerEdge'];frame['leadingTipLowerEdge']=tip
    x,y=int(tip[0]),int(tip[1]-1);frame['materialTipSampleRGBA']=phase[y,x].tolist()
   if source['part']=='impact':
    frame['groundBase']=f.get('groundBase',f['nativeOrigin']);x,y=map(round,frame['groundBase']);frame['groundBaseRGBA']=phase[y,x].tolist()
    frame['groundBaseIsLogicalWorldAnchor']=True
   frames.append(frame)
  r=dict(part=source['part'],cell=256,frameCount=4,frames=frames,nativePath=path.relative_to(R).as_posix(),sourceNativePath=source['nativePath'],sourceNativeSHA256=sha(p),sourceContract=sources[0 if source['part']!='fall' else 1],nativeSHA256=sha(path),RGBA_SHA256=hashlib.sha256(converted.tobytes()).hexdigest(),variant=option,alphaExactToStyleV2Master=True,geometryPainted=False,colourMethod=method,drawScaleProposal={'warning':.8,'fall':.8,'impact':.75}[source['part']])
  out.append(r)
  reports.append(dict(option=option,part=source['part'],path=r['nativePath'],sha256=r['nativeSHA256'],master=source['nativePath'],masterSHA256=r['sourceNativeSHA256'],allAlphaByteExact=True,shapeAndPhaseGeometryShared=True,newAuthoredGeometry=False))
 write(DEST/f'manifest-{option}.json',dict(task='N56-PartA-StyleV2',option=option,ownerChoice=None,PartBAllowed=False,style='latest primarythirdref: nooutline/broadroundedgraphiclight/not globalfog',records=out,sourceContracts=sources,sourceAuthoredPhases=12,colourVariantPhaseInstances=12,blend='NORMAL',inputContainsFourRealAuthoredPhases=True,RGBGradePalette=stops if option=='a' else None,selected=False,CodeACK=False,runtimeIntegrated=False))
write(DEST/'colour-variants.json',dict(task='N56-PartA-StyleV2',variants=reports,sourceAuthoredPhaseCount=12,variantPhaseInstanceCount=24,newAuthoredPhaseClaimFromColouring=False,geometryAndAlphaShared=True,ownerChoice=None,PartBAllowed=False))
print(json.dumps(dict(options=2,pilotSheets=6,sourceAuthoredPhases=12,colourVariantInstances=24,incomingEdited=0)))
