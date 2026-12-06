"""Source-only audit against the actual saved PNGs/GIFs and converter COPY result."""
from pathlib import Path
from PIL import Image,ImageSequence
import json,hashlib,numpy as np
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[4];OUT=ROOT/'docs/art-previews';P='n54-legend-skills-batch07'
def read(p):return json.loads(Path(p).read_text('utf-8-sig'))
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
g=read(OWN/'generation.json');m=read(OUT/f'{P}.json');rows=[];pixels=0;colors=set()
assert len(g['records'])==6 and g['builtInCalls']==6 and m['authoredFXPhases']==24
for r in g['records']:
 p=ROOT/r['raw']['path'];assert sha(p)==sha(r['generatedAbsolutePath'])==r['originalSHA256'];prompt=ROOT/r['promptFile']['path'];assert sha(prompt)==r['promptFile']['sha256'] and prompt.read_text('utf-8-sig').strip()==r['literalPrompt']
 for ref in r['references']:assert sha(ROOT/ref['path'])==ref['sha256']
 p=ROOT/r['inspectionSheet']['path'];out=Path('D:/UPCLASS-W2-LSKILL07-CHECK')/p.name;assert sha(p)==sha(out)==r['inspectionSheet']['sha256'];im=Image.open(p).convert('RGBA');assert im.size==(1024,256) and im.tobytes()==Image.open(out).convert('RGBA').tobytes();a=np.asarray(im);assert set(np.unique(a[:,:,3])).issubset({0,64,128,192,255});rgb={tuple(map(int,v)) for v in a[a[:,:,3]>0][:,:3]};assert len(rgb)<=64;colors.update(rgb);pixels+=im.width*im.height;hashes=[]
 for i,f in enumerate(r['frames']):
  imf=im.crop((i*256,0,(i+1)*256,256));assert rgba(imf)==f['rgbaSha256'];hashes.append(rgba(imf));bb=imf.getbbox();assert bb and min(bb[0],bb[1],256-bb[2],256-bb[3])>=2
  if r['key']=='mage-manashield-loop':assert imf.getpixel((128,95))[3]==0
  if r['key'].endswith('trail'):
   for point in f['nativeSockets'].values():assert imf.getpixel((round(point[0]),round(point[1])))[3]>=64
 assert len(set(hashes))==4;rows.append({'file':r['inspectionSheet']['path'],'sha256':sha(p),'colors':len(rgb),'pipelineCOPY':True,'nativePixels':im.width*im.height,'frameRGBA':hashes})
assert len(colors)<=64 and pixels==1572864
for b in m['sourceReadOnlyBindings']:assert sha(ROOT/b['path'])==b['sha256']
for b in m['bodyBindings']:
 p=ROOT/b['path'];assert sha(p)==b['sha256'];im=Image.open(p).convert('RGBA')
 for i,h in enumerate(b['frameRGBA']):assert rgba(im.crop((i*256,0,(i+1)*256,256)))==h
actual=[]
for key,e in m['preview']['actualDecodedGIFs'].items():
 p=OUT/f'{P}-{key}';assert sha(p)==e['sha256'];im=Image.open(p);assert im.n_frames==e['frames'];hs=[]
 for i,f in enumerate(ImageSequence.Iterator(im)):
  assert f.info['duration']==e['durationsMs'][i] and f.convert('RGBA').getchannel('A').getextrema()==(255,255);assert rgba(f)==e['frameRGBA'][i];hs.append(rgba(f))
 actual.append({'file':p.relative_to(ROOT).as_posix(),'frames':im.n_frames,'durationsMs':e['durationsMs'],'sha256':sha(p),'frameRGBA':hs})
assert m['preview']['shieldContactLayoutCheck']['sharedOpaquePixels']>0
report={'task':'N54-LSKILL-07 sourceQA','technicalPass':True,'sourceOnly':True,'sourceSheets':6,'authoredFXPhases':24,'generatorOriginalsByteExact':6,'copyPipelineFiles':6,'nativePixelsCompared':pixels,'nativeRGBABytesCompared':pixels*4,'wholeBatchMageRGB':len(colors),'files':rows,'actualGIFs':actual,'visualReview':'Producer opened24native phase dark/grass atlas, FHD bothfacing composition and actual decoded4+24GIFframes; no visible greyplate/fringe; face/torso clear in barrier, shield hit touches actual shell/attacker pixels and blink departure/arrival remain grounded. Head acceptance pending.','HeadAccepted':False,'CodeAcknowledged':False,'runtimeIntegrated':False,'newCanonical':0}
(OUT/f'{P}-qa.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n');print(json.dumps({k:report[k] for k in ['technicalPass','sourceSheets','nativePixelsCompared','wholeBatchMageRGB','newCanonical']}))
