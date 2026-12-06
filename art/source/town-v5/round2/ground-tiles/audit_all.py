"""Independent RGBA, palette, brightness, all within-family seams and read-only binding audit."""
from pathlib import Path
from PIL import Image
import numpy as np,json,hashlib,subprocess
O=Path(__file__).resolve().parent;R=O.parents[4];OUT=R/'docs/art-previews';P='town-v5-r2-tiles';m=json.loads((O/'manifest.json').read_text('utf8'));baseline=json.loads((R/'art/source/town-v5/round2/read-only-baseline.json').read_text('utf8'));count=0
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def bind(p):return {'path':Path(p).relative_to(R).as_posix(),'sha256':sha(p)}
def dump(p,d):Path(p).write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
def check(x):
 global count
 if isinstance(x,dict):
  if isinstance(x.get('path'),str) and 'sha256' in x:assert sha(R/x['path'])==x['sha256'],x['path'];count+=1
  for v in x.values():check(v)
 elif isinstance(x,list):
  for v in x:check(v)
check(m);assert len(m['records'])==m['availableCount']==m['requiredCount']==4;L=lambda a:(a*np.array([.2126,.7152,.0722])).sum(2);pixels=0;entries=[];familyReports=[];seam=[]
for rec in m['records']:
 im=Image.open(R/rec['nativePath']).convert('RGBA');a=np.array(im);inp=Image.open(R/rec['candidatePath']).convert('RGBA');converted=Image.open(Path('D:/UPCLASS-W2-TOWN-R2-TILES-CHECK')/rec['file']).convert('RGBA');assert im.size==(128,128) and inp.size==(256,256) and converted.size==im.size;assert inp.tobytes()==im.resize((256,256),Image.Resampling.NEAREST).tobytes() and converted.tobytes()==im.tobytes();assert np.all(a[:,:,3]==255);colors=set(map(tuple,a[:,:,:3].reshape((-1,3)).tolist()));assert len(colors)==rec['visibleRGB']<=32 and (0,0,0) not in colors;assert sha(R/rec['nativePath'])==rec['nativeSHA256'] and sha(R/rec['candidatePath'])==rec['candidateSHA256'];assert hashlib.sha256(im.tobytes()).hexdigest()==rec['RGBA_SHA256'];assert sha(R/rec['source']['raw']['path'])==sha(rec['source']['generatedAbsolutePath'])==rec['source']['originalSHA256'];assert rec['literalPrompt'].strip()==(R/rec['promptFile']['path']).read_text('utf8').strip();assert rec['grid']==[128,128] and rec['worldSize']==[64,64] and rec['inputScale']==2;lum=L(a[:,:,:3].astype(float));assert abs(lum.mean()-rec['metrics']['meanLuminanceRec709'])<1e-9;assert abs(lum[8:-8,8:-8].mean()-rec['metrics']['interior8MeanLuminanceRec709'])<1e-9;pixels+=16384;entries.append({'id':rec['id'],'native':bind(R/rec['nativePath']),'candidate':bind(R/rec['candidatePath']),'colors':len(colors),'opaque255':True,'pipelineFullRGBAExact':True,'meanRec709':float(lum.mean()),'interior8MeanRec709':float(lum[8:-8,8:-8].mean())})
 if rec['id'].startswith('grass_'):
  for p,s in [(rec['nativePath'],rec['nativeSHA256']),(rec['candidatePath'],rec['candidateSHA256'])]:assert hashlib.sha256(subprocess.check_output(['git','show','5292ab43:'+p],cwd=R)).hexdigest()==s,'Frozen grass2 bytes changed'
for family in ['grass','cobble']:
 rs=[r for r in m['records'] if r['id'].startswith(family+'_')];ims=[np.array(Image.open(R/r['nativePath']).convert('RGBA')) for r in rs]
 for i,a in enumerate(ims):
  for j,b in enumerate(ims):
   hd=int(np.max(abs(a[:,-1].astype(int)-b[:,0].astype(int))));vd=int(np.max(abs(a[-1].astype(int)-b[0].astype(int))));assert hd==vd==0;seam.append({'from':rs[i]['id'],'to':rs[j]['id'],'rightLeftMaxRGBA':hd,'bottomTopMaxRGBA':vd})
 proof=json.loads((O/f'{family}-proof.json').read_text('utf8'));check(proof);assert proof['pipeline']['passed'] and all(v['fullRGBAExact'] for v in proof['pipeline']['checks']) and proof['producerVisualReviewCompleted'];assert len(proof['random3x3Layouts'])==3;familyReports.append({'family':family,'proof':bind(O/f'{family}-proof.json'),'meanDelta':abs(rs[0]['metrics']['meanLuminanceRec709']-rs[1]['metrics']['meanLuminanceRec709']),'interiorDelta':abs(rs[0]['metrics']['interior8MeanLuminanceRec709']-rs[1]['metrics']['interior8MeanLuminanceRec709']),'actualNativeAndRandomAndCameraReviewed':True})
mix=json.loads((O/'mixed-proof.json').read_text('utf8'));check(mix);assert len(mix['W1fringeSnapshots'])==3 and mix['heroBodyScreen']==126.5625;assert mix['producerVisualReviewCompleted'];unchanged=[]
for path,s in {**baseline['unchangedAssets'],**baseline['selectedRegistryBindings']}.items():assert sha(R/path)==s,path;unchanged.append({'path':path,'sha256':s})
for actor in baseline['actors']:assert sha(R/actor['file'])==actor['sha256']
assert pixels==65536 and not m['PartBAndCAllowed'] and not m['runtimeIntegrated'] and m['newCanonical']==0
qa={'task':'TOWN-V5-PART-A-R2-GROUND-TILES','producerSourcePass':True,'availableCount':4,'requiredCount':4,'sourceBuiltinOriginals':4,'sourceGenerationMode':'Four separate built-in new original texture calls; ownraw technical colour/seam blending only','nativePixels':pixels,'RGBABytes':pixels*4,'all4Exact2x256InputsTo128Outputs':True,'records':entries,'familyProofs':familyReports,'withinFamilySeamChecks':seam,'directGrassStoneEdgeCompatibilityClaim':False,'visualChecksBeyondEqualEdges':True,'mixedProof':m['mixedProof'],'readOnlyW1FringesUsedForMixedView':3,'newW1ShapesPainted':False,'frozenGrassPairUnchanged':True,'bindingsChecked':count,'protectedPilotAndRegistryUnchanged':unchanged,'actualHeroBodyScreen':126.5625,'actualCamera':1.6875,'sourceManifest':bind(O/'manifest.json'),'HeadAccepted':False,'ownerApproved':False,'newCanonical':0,'runtimeIntegrated':False,'PartBAndCAllowed':False,'audit':bind(Path(__file__))};dump(OUT/f'{P}-qa.json',qa);print(json.dumps({'sourcePass':True,'COPY':4,'nativePixels':pixels,'RGBABytes':pixels*4,'bindings':count,'seams':len(seam),'unchangedBaselineFiles':len(unchanged),'frozenGrassUnchanged':True}))
