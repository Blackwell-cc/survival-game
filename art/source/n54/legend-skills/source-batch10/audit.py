"""Audit saved source files, original provenance and actual encoded GIF frames."""
from pathlib import Path
from PIL import Image,ImageSequence
import json,hashlib,numpy as np
O=Path(__file__).resolve().parent;R=O.parents[4];OUT=R/'docs/art-previews';P='n54-legend-skills-batch10'
def read(p):return json.loads(Path(p).read_text('utf-8-sig'))
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
g=read(O/'generation.json');m=read(OUT/f'{P}.json');rows=[];pixels=0;colors=set()
assert len(g['records'])==3 and g['builtInCalls']==4 and m['authoredFXPhases']==12
for r in g['records']+g['history']:
 assert sha(R/r['raw']['path'])==sha(r['generatedAbsolutePath'])==r['originalSHA256'];prompt=R/r['promptFile']['path'];assert sha(prompt)==r['promptFile']['sha256'] and prompt.read_text('utf-8-sig').strip()==r['literalPrompt']
 for b in r['references']:assert sha(R/b['path'])==b['sha256']
for r in g['records']:
 p=R/r['inspectionSheet']['path'];out=Path('D:/UPCLASS-W2-LSKILL10-CHECK')/p.name;assert sha(p)==sha(out)==r['inspectionSheet']['sha256'];im=Image.open(p).convert('RGBA');assert im.size==(1024,256) and im.tobytes()==Image.open(out).convert('RGBA').tobytes();a=np.asarray(im);assert set(np.unique(a[:,:,3])).issubset({0,64,128,192,255});rgb={tuple(map(int,v)) for v in a[a[:,:,3]>0][:,:3]};assert len(rgb)<=64;colors.update(rgb);pixels+=im.width*im.height;hs=[];sockets=[]
 for i,f in enumerate(r['frames']):
  ff=im.crop((i*256,0,(i+1)*256,256));assert rgba(ff)==f['rgbaSha256'];hs.append(rgba(ff));bb=ff.getbbox();assert bb and min(bb[0],bb[1],256-bb[2],256-bb[3])>=2
  if 'nativeSockets' in f:
   for name,point in f['nativeSockets'].items():
    xx,yy=map(round,point);alpha=ff.getpixel((xx,yy))[3];assert alpha>=64,(r['key'],i,name,point,alpha);sockets.append({'phase':i,'name':name,'point':point,'alpha':alpha})
  if r['key'].endswith('flight'):assert f['nativeCore']==[152,128] and f['nativeTip']==[240,128] and f['nativeTail']==[92,128] and f['nativeForwardAxis']==[1,0]
 assert len(set(hs))==4;rows.append({'file':r['inspectionSheet']['path'],'sha256':sha(p),'colors':len(rgb),'pipelineCOPY':True,'nativePixels':im.width*im.height,'frameRGBA':hs,'opaqueSocketChecks':sockets})
assert len(colors)<=64 and pixels==786432
for b in m['sourceReadOnlyBindings']+[m['generation'],m['builder'],m['compositor']]:assert sha(R/b['path'])==b['sha256']
for b in m['bodyBindings']:
 assert sha(R/b['path'])==b['sha256'];im=Image.open(R/b['path']).convert('RGBA')
 for i,h in enumerate(b['frameRGBA']):assert rgba(im.crop((i*256,0,(i+1)*256,256)))==h
actual=[]
for key,e in m['preview']['actualDecodedGIFs'].items():
 p=OUT/f'{P}-{key}';assert sha(p)==e['sha256'];im=Image.open(p);assert im.n_frames==e['frames'];hs=[]
 for i,f in enumerate(ImageSequence.Iterator(im)):
  assert f.info['duration']==e['durationsMs'][i] and f.convert('RGBA').getchannel('A').getextrema()==(255,255);assert rgba(f)==e['frameRGBA'][i];hs.append(rgba(f))
 actual.append({'file':p.relative_to(R).as_posix(),'frames':im.n_frames,'durationsMs':e['durationsMs'],'sha256':sha(p),'frameRGBA':hs})
c=m['preview']['flightContactLayoutCheck'];assert c['sharedOpaquePixels']>0 and c['tipAtTravelEndpoint']==c['impactScreenPoint']
for row in m['preview']['compositeTimeline']:
 for panel in row['panels']:
  for place in panel['placements']:
   if place['effect'].endswith('flight') and place['travelProgress']==1:assert place['screenTip']==panel['impactScreen']
report={'task':'N54-LSKILL-10 sourceQA','technicalPass':True,'sourceOnly':True,'sourceSheets':3,'authoredFXPhases':12,'generatorOriginalsByteExact':4,'activeOriginals':3,'rejectedHistoryOriginals':1,'copyPipelineFiles':3,'nativePixelsCompared':pixels,'nativeRGBABytesCompared':pixels*4,'wholeBatchMageRGB':len(colors),'files':rows,'actualGIFs':actual,'actualContact':c,'visualReview':'Producer opened12native phases on dark/grass, actual encoded4+24decoded frames, FHD flight and contact bothfacings. Cold faceted ice, no grey fog/fringe; head readable, one lance tip meets actual target. Head review pending.','HeadAccepted':False,'CodeAcknowledged':False,'runtimeIntegrated':False,'newCanonical':0}
(OUT/f'{P}-qa.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n');print(json.dumps({k:report[k] for k in ['technicalPass','sourceSheets','nativePixelsCompared','wholeBatchMageRGB','newCanonical']}))
