"""Independent native/candidate/scratch RGBA, continuous-alpha and feature audit."""
from pathlib import Path
from PIL import Image
import numpy as np,json,hashlib,math
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[4];OUT=ROOT/'docs/art-previews';PREFIX='n54-warrior-v3-flow'
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
rgba=lambda im:hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
r=json.loads((OUT/f'{PREFIX}-masters.json').read_text(encoding='utf-8'));assert r['staticMasters']==3 and r['authoredAnimationFrames']==0 and r['pipeline']['returnCode']==0
for key in ['sourceProvenance','builder','palette','actualLairFloor','featureSource','featureProofBuilder']:
 e=r[key];assert sha(ROOT/e['path'])==e['sha256'],key
palette=json.loads((ROOT/r['palette']['path']).read_text(encoding='utf-8'))['RGB'];pool=set(map(tuple,palette));union=set();checks=[]
for e in r['records']:
 n=Image.open(ROOT/e['native']['path']).convert('RGBA');c=Image.open(ROOT/e['candidate']['path']).convert('RGBA');p=Image.open(OWN/'scratch/pipeline'/e['file']).convert('RGBA')
 assert n.size==(512,512) and c.size==(1024,1024) and p.size==(512,512);assert sha(ROOT/e['native']['path'])==e['native']['sha256'];assert sha(ROOT/e['candidate']['path'])==e['candidate']['sha256'];assert rgba(n)==e['nativeRGBA_SHA256'] and rgba(c)==e['candidateRGBA_SHA256'];assert p.tobytes()==n.tobytes();assert np.array_equal(np.array(c),np.repeat(np.repeat(np.array(n),2,axis=0),2,axis=1))
 m=e['normalization'];raw=Image.open(ROOT/m['raw']['path']).convert('RGBA');re=raw.convert('RGBa').transform((512,512),Image.Transform.AFFINE,m['inverseAffine'],resample=Image.Resampling.BICUBIC,fillcolor=(0,0,0,0)).convert('RGBA');assert re.getchannel('A').tobytes()==n.getchannel('A').tobytes(),'Alpha changed by quantization or cutoff'
 b=n.getbbox();assert list(b)==m['bounds'] and min(b[0],b[1],512-b[2],512-b[3])>=2;colours={v[:3] for v in n.get_flattened_data() if v[3]};levels=set(n.getchannel('A').get_flattened_data());assert colours<=pool and len(colours)<=128 and len(levels)>64;union.update(colours)
 f=e['features'];assert f['measuredOn']['sha256']==e['native']['sha256']
 for k,v in f.items():
  if isinstance(v,dict) and 'RGBA' in v:assert list(n.getpixel(tuple(v['point'])))==v['RGBA'],(e['key'],k)
 if e['key']=='crescent_sweep':assert f['rotationGripPivotIsLogical'] and f['rotationGripPivot']['RGBA'][3]==0 and f['leadingCoreContact']['RGBA'][3]>=200
 if e['key']=='sword_wave':assert f['leadingCorePoint']['RGBA'][3]>=200 and f['releaseEmitter']['point']==[240,192]
 if e['key']=='charge_trail':assert f['headAttachment']['RGBA'][3]>=200 and 'actual' in f['mapping']
 checks.append({'key':e['key'],'native512':True,'input1024Nearest2xExact':True,'npm512RGBAExactIncludingContinuousAlpha':True,'RGBCount':len(colours),'alphaLevelCount':len(levels),'resampledSourceAlphaByteExact':True,'noAlphaThresholdOrQuantization':True,'actualFeatureSamplesMatchNativePNG':True,'margin':m['margins']})
assert len(union)<=128
gen=json.loads((ROOT/r['sourceProvenance']['path']).read_text(encoding='utf-8'));assert len(gen)==4
for e in gen:
 assert sha(ROOT/e['rawPath'])==e['rawSHA256']==e['originalSHA256']==sha(e['generatedAbsolutePath']);assert (ROOT/e['promptFile']).read_text(encoding='utf-8').strip()==e['literalPrompt']
 for ref in e['references']:assert sha(ROOT/ref['path'])==ref['sha256']
for e in r['actualHeroBodyBindings']:assert sha(ROOT/e['path'])==e['sha256']
for e in r['outputPreviews']:assert sha(ROOT/e['path'])==e['sha256'];assert Image.open(ROOT/e['path']).convert('RGBA').getchannel('A').getextrema()==(255,255)
for x in r['staticProofPlacements']:
 assert x['hero']['screenScale']==.84375 and x['hero']['rotationAppliedToActor']==0 and x['hero']['bodyScreenReference']==126.5625
 if x['key']=='crescent_sweep':assert x['FX']['targetScreen']==x['actualGripScreen']
qa={'task':'N54-WARRIOR-V3-FLOW','status':'source QA PASS / Head review pending','sourceReportSHA256':sha(OUT/f'{PREFIX}-masters.json'),'staticMasters':3,'authoredAnimationFrames':0,'builtInCalls':4,'allOriginalsByteExact':True,'literalPromptsAndReferencesChecked':True,'nativePixelsChecked':3*512*512,'nativeRGBAbytesChecked':3*512*512*4,'incomingCandidatePixelsChecked':3*1024*1024,'sharedKitRGBUnion':len(union),'checks':checks,'npmExactRGBA':3,'scratchOutputs':'local reproducible QA artifacts ignored by Git; command, output SHA and logs retained in pipeline-check.json/mastersJSON','visualReview':'Opened all final saved dark/lair native masters, actual127px hero comparison and feature overlays. Corrected sword-wave black halo via targeted built-in edit; no grey/black rectangle on lair proof. No actor or floor in masters.','actorGeometryModified':False,'old49SheetsModified':False,'HeadAccepted':False,'runtimeCapture':False,'CodeIntegrated':False,'damageOrCoverageVerified':False}
(OUT/f'{PREFIX}-qa.json').write_text(json.dumps(qa,indent=2)+'\n',encoding='utf-8',newline='\n');print(json.dumps({'QA':'PASS','static':3,'RGBAexact':3,'alphaLevels':[e['alphaLevelCount'] for e in checks],'RGBUnion':len(union),'raw4Exact':True}))
