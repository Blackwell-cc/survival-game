"""Final source/Git-ready evidence; human review is accepted only for matching saved artifact hashes."""
from pathlib import Path
from PIL import Image
import numpy as np,json,hashlib
O=Path(__file__).resolve().parent;R=O.parents[4];OUT=R/'docs/art-previews';P='n54-warrior-v3-sky'
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def bind(p):return {'path':Path(p).relative_to(R).as_posix(),'sha256':sha(p)}
def dump(p,d):Path(p).write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
m=json.loads((O/'manifest.json').read_text('utf8'));g=json.loads((O/'generation.json').read_text('utf8'));qa=json.loads((OUT/f'{P}-qa.json').read_text('utf8'));review=json.loads((O/'visual-review.json').read_text('utf8'));contract=json.loads((OUT/f'{P}-contract.json').read_text('utf8'));pipe=json.loads((O/'pipeline-check.json').read_text('utf8'));assert contract['sourceManifest']==bind(O/'manifest.json');count=0
def check(x):
 global count
 if isinstance(x,dict):
  if 'path' in x and 'sha256' in x:assert sha(R/x['path'])==x['sha256'],x['path'];count+=1
  for v in x.values():check(v)
 elif isinstance(x,list):
  for v in x:check(v)
check(m);check(g);check(review);assert review['completed'] and len(review['savedPreviews'])==3 and len(review['sourceMasters'])==3
for rec,gen in zip(m['records'],g['records']):
 im=Image.open(R/rec['nativePath']).convert('RGBA');a=np.array(im);original=Image.open(gen['generatedAbsolutePath']).convert('RGBA');sampled=Image.new('RGBA',(512,512));sampled.paste(original.resize((480,480),Image.Resampling.BILINEAR),(16,16));assert np.array_equal(np.array(sampled)[:,:,3],a[:,:,3]);assert sha(R/rec['nativePath'])==rec['nativeSHA256'] and sha(R/rec['candidatePath'])==rec['candidateSHA256'];candidate=Image.open(R/rec['candidatePath']).convert('RGBA');assert candidate.tobytes()==im.resize((1024,1024),Image.Resampling.NEAREST).tobytes();assert hashlib.sha256(im.tobytes()).hexdigest()==rec['RGBA_SHA256'];assert len(set(map(tuple,a[a[:,:,3]>0,:3].tolist())))==rec['visibleRGB']<=128;assert len(np.unique(a[:,:,3]))==255 and np.all(a[a[:,:,3]==0]==0);assert sha(gen['generatedAbsolutePath'])==sha(R/gen['rawPath'])==gen['originalSHA256'];assert im.getbbox()==tuple(rec['visibleBounds']);assert min(im.getbbox()[0],im.getbbox()[1],512-im.getbbox()[2],512-im.getbbox()[3])>=2
 if rec['key']=='sword':
  for key in ['leadingTip','coreTip','axisHilt','crossguardCentre']:assert list(im.getpixel(tuple(rec[key]['point'])))==rec[key]['RGBA'] and rec[key]['RGBA'][3]>192
 elif rec['key']=='warning':
  assert im.getpixel(tuple(rec['nativeOrigin']))[3]==0 and rec['clearCentreMaxAlpha']<=1
  for s in rec['rimSamples']:assert list(im.getpixel(tuple(s['point'])))==s['RGBA'] and s['RGBA'][3]>192
 else:assert im.getpixel(tuple(rec['nativeOrigin']))[3]>192
assert pipe['passed'] and pipe['returnCode']==0 and all(x['fullRGBAexact'] for x in pipe['checks']);assert len(m['records'])==3 and m['authoredAnimationFrames']==0 and m['newCanonical']==0 and not m['CodeIntegrated'];qa['producerVisualReview']={**review,'evidence':bind(O/'visual-review.json'),'scope':'Producer personally opened all3 native masters dark+lair, actual feature overlay, and latest saved FHD127 proof including ground-projected warning and full impact extent; Head/runtime/coverage separate'};qa['bindingChecks']=count;qa['finalAudit']=bind(Path(__file__));qa['finalAuditPass']=True;dump(OUT/f'{P}-qa.json',qa);print(json.dumps({'sourcePass':True,'pipelinePass':True,'staticMasters':3,'nativePixels':786432,'RGBAbytes':3145728,'bindingChecks':count,'producerReviewMatchingSavedSHAs':True}))
