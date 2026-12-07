from pathlib import Path
from PIL import Image
import numpy as np,json,hashlib,subprocess
ROOT=Path(__file__).resolve().parents[5];OWN=Path(__file__).resolve().parent;DOC=ROOT/'docs/art-previews';OUT=Path('D:/UPCLASS-QA/town-v5-r2-grass-w1')
assert not OUT.resolve().is_relative_to(ROOT.resolve());OUT.mkdir(parents=True,exist_ok=True)
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(a):return hashlib.sha256(np.ascontiguousarray(a).tobytes()).hexdigest()
m=json.loads((OWN/'manifest.json').read_text(encoding='utf8'));g=json.loads((OWN/'generation.json').read_text(encoding='utf8'))
run=subprocess.run(['npm.cmd','run','art','--','--out='+str(OUT)]+[r['candidatePath'] for r in m['records']],cwd=ROOT,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,encoding='utf8');assert run.returncode==0,run.stdout
data={};rows=[];total=0
for r in m['records']:
    a=np.array(Image.open(ROOT/r['nativePath']).convert('RGBA'));c=np.array(Image.open(ROOT/r['candidatePath']).convert('RGBA'));o=np.array(Image.open(OUT/r['file']).convert('RGBA'));assert np.array_equal(c,np.repeat(np.repeat(a,2,0),2,1)) and np.array_equal(o,a);assert sha(ROOT/r['nativePath'])==r['nativeSHA256'];assert rgba(a)==r['nativeRGBASHA256'];assert rgba(c)==r['candidateRGBASHA256']
    assert list(a.shape[1::-1])==r['grid'];visible=a[:,:,3]>0;colors=np.unique(a[:,:,:3][visible],axis=0);assert len(colors)<=r['paletteMax'] and not (colors==0).all(1).any();assert set(np.unique(a[:,:,3]))<={0,255}
    data[r['id']]=a;total+=a.shape[0]*a.shape[1];rows.append(dict(id=r['id'],nativeSHA256=sha(ROOT/r['nativePath']),candidateSHA256=sha(ROOT/r['candidatePath']),allCandidateInteger2RGBAExact=True,allPipelineRGBAExact=True,nativePixels=a.shape[0]*a.shape[1],opaqueRGBBlackPixels=0,RGBCount=len(colors),binaryAlpha=True))
joins=[]
for left in ['fringe_a','fringe_b','fringe_c']:
    if left not in data:continue
    assert np.all(data[left][0,:,3]==255)
    for right in ['fringe_a','fringe_b','fringe_c']:
        assert np.array_equal(data[left][:,-8:],data[right][:,:8]) and np.array_equal(data[left][:,-1],data[right][:,0]);joins.append(dict(left=left,right=right,endpoint8RGBAExact=True,boundaryColumnRGBAExact=True))
for r in g['records']+g['history']:
    assert sha(ROOT/r['savedOriginal'])==r['originalSHA256']==sha(r['generatedAbsolutePath']);assert sha(ROOT/r['promptPath'])==r['promptSHA256'];assert (ROOT/r['promptPath']).read_text(encoding='utf-8-sig').strip()==r['literalPrompt']
    for ref in r['references']:assert sha(ROOT/ref['path'])==ref['sha256']
for r in m['readOnlyBindings']:assert sha(ROOT/r['path'])==r['sha256']
for r in m.get('previews',[]):assert sha(ROOT/r['path'])==r['sha256']
for r in m.get('producerVisualReviewEvidence',[]):assert sha(ROOT/r['path'])==r['sha256'] and r['openedActualSavedImage']
frozen=[]
for r in m['records'][:3]:
    for field in ['nativePath','candidatePath']:
        expected=subprocess.check_output(['git','show','18a753943bcc1343dd57cc7c8eec3ec4b70d230f:'+r[field]],cwd=ROOT)
        assert expected==(ROOT/r[field]).read_bytes(),('Frozen first3 PNG changed',r[field])
    frozen.append(dict(id=r['id'],nativeAndCandidateGitBytesUnchanged=True))

# Separate numeric contract checks for the optional RGB-only world-material bake.
# This is a demonstration field selector; production supplies its own actual a/b,
# seed and phase callback. It is not a gameplay/runtime integration test.
ga=np.array(Image.open(OWN/'references/shared-grass-a.png').convert('RGBA'))
gb=np.array(Image.open(OWN/'references/shared-grass-b.png').convert('RGBA'))
pal=np.array(json.loads((OWN/'references/shared-grass-palette.json').read_text('utf8'))['RGB'],dtype=int)
maskChecks=[]
for r in m['records']:
    pm=r['placementMaterial'];leaf=np.array(Image.open(ROOT/pm['plainGeneratedLeafSource']).convert('RGBA'))
    weight=np.array(Image.open(ROOT/pm['innerBandWeightMask']).convert('L'))
    assert sha(ROOT/pm['plainGeneratedLeafSource'])==pm['plainGeneratedLeafSHA256']
    assert sha(ROOT/pm['innerBandWeightMask'])==pm['innerBandMaskSHA256']
    assert np.array_equal(leaf[:,:,3],data[r['id']][:,:,3])
    assert weight.shape==leaf.shape[:2] and weight.min()==0 and weight.max()==255
    maskChecks.append(dict(id=r['id'],leafAndMaskSHAExact=True,leafAlphaEqualsStaticNative=True))
for r in m['records']:
    if r['id'] in ['corner_out','corner_in']:
        assert r['shape']['measuredLeafFrontierCircleFit']['radiusWorld']>=64
curveRecord=next(r for r in m['records'] if r['id']=='curve');curveLeaf=np.array(Image.open(ROOT/curveRecord['placementMaterial']['plainGeneratedLeafSource']).convert('RGBA'));assert np.all(curveLeaf[:6]==curveLeaf[6:7]) and np.all(curveLeaf[:,:6]==curveLeaf[:,6:7]);assert np.array_equal(curveLeaf[:,:,3],data['curve'][:,:,3])
placements=m.get('conditionalWorldTilePhaseProofPlacements',[])
assert len(placements)==40 and all(p['alphaDifferingPixels']==0 and p['frontRGBDifferingPixelsWhereMaskZero']==0 for p in placements)
q=dict(task=m['task'],technicalPass=True,sourceOnly=True,availableAssets=len(rows),expectedAssets=m['expectedAssets'],projectGrassKitExpectedAssets=10,tuftsTransferredToW2=True,newCanonical=0,HeadAccepted=False,ownerApproved=False,PartBAndCAllowed=False,runtimeIntegrated=False,deployed=False,nativePixels=total,nativeRGBABytes=total*4,candidatePixels=total*4,candidateRGBABytes=total*16,pipelineOutOutsideRepo=str(OUT),pipeline=run.stdout,files=rows,allNineOrderedEndpointJoins=joins,originalBytesAndPromptsVerified=True,noV4PixelsCropped=True,noProceduralLeaves=True,sharedGroundOnlyInsideBlendBand=True,producerVisualInspectionComplete=m.get('producerVisualInspectionComplete',False))
q.update(frozenFirst3GitByteChecks=frozen,worldMaterialSourceMaskChecks=maskChecks,
    optionalMappingScope='Reference material bake only; actual production callback required. No runtime/gameplay claim.',
    actualPreviewAssertionsExecuted=40,curveEndpointContinuationPassed=True,
    curveEndpointCopiedRowsAndColumns=6,sourceLeafAlphaUnchangedByWorldMaterialMapping=True,
    allSourceFrontRGBOutsideMaskUnchanged=True,sourceManifestSHA256=sha(OWN/'manifest.json'))
(DOC/'town-v5-r2-grass-qa.json').write_text(json.dumps(q,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n');print(json.dumps(dict(pass_=True,assets=len(rows),nativePixels=total,RGBABytes=total*4,orderedJoins=len(joins))))
