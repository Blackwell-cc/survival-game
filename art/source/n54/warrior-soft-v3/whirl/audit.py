from pathlib import Path
from PIL import Image
import numpy as np
import json,hashlib,subprocess
ROOT=Path(__file__).resolve().parents[5];OWN=Path(__file__).resolve().parent;DOC=ROOT/'docs/art-previews'
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(a):return hashlib.sha256(np.ascontiguousarray(a).tobytes()).hexdigest()
def rel(p):return Path(p).relative_to(ROOT).as_posix()
m=json.loads((DOC/'n54-warrior-v3-whirl.json').read_text(encoding='utf8'));g=json.loads((OWN/'generation.json').read_text(encoding='utf8'))
out=OWN/'scratch/npm';out.mkdir(parents=True,exist_ok=True)
cmd=['npm.cmd','run','art','--','--out='+str(out)]+[r['candidateIncomingPath'] for r in m['records']]
p=subprocess.run(cmd,cwd=ROOT,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,encoding='utf8');assert p.returncode==0,p.stdout
rows=[];total=0
for r in m['records']:
    native=ROOT/r['nativePath'];candidate=ROOT/r['candidateIncomingPath'];output=out/r['file']
    a=np.array(Image.open(native).convert('RGBA'));c=np.array(Image.open(candidate).convert('RGBA'));b=np.array(Image.open(output).convert('RGBA'))
    assert a.shape==(512,512,4) and c.shape==(1024,1024,4) and b.shape==a.shape
    assert np.array_equal(c,np.repeat(np.repeat(a,2,0),2,1)) and np.array_equal(a,b)
    assert sha(native)==r['nativeSHA256'] and sha(candidate)==r['candidateSHA256'] and rgba(a)==r['nativeRGBASHA256'] and rgba(c)==r['candidateRGBASHA256']
    alpha=a[:,:,3];visible=alpha>0;colors=len(np.unique(a[:,:,:3][visible],axis=0));vals=np.unique(alpha)
    assert colors<=128 and len(vals)>100 and set(vals.tolist())!={0,64,128,192,255}
    box=Image.fromarray(alpha).getbbox();marg=[box[0],box[1],512-box[2],512-box[3]];assert min(marg)>=2
    f=r['nativeFeatures']['brightCoreOuterPoint'];x,y=[int(v-.5) for v in f['point']];assert a[y,x].tolist()==f['sampleRGBA'] and a[y,x,3]>=128
    if r['key']!='contact':assert r['nativeFeatures']['centreAlpha']==0
    total+=a.shape[0]*a.shape[1];rows.append(dict(key=r['key'],nativePath=r['nativePath'],nativeSHA256=sha(native),candidatePath=r['candidateIncomingPath'],candidateSHA256=sha(candidate),pipelineOutputPath=rel(output),pipelineOutputSHA256=sha(output),nativeRGBASHA256=rgba(a),pipelineOutputRGBASHA256=rgba(b),allRGBAExact=True,integer2AllRGBAExact=True,RGBCount=colors,continuousAlphaValues=len(vals),margins=marg,actualCorePointRGBA=a[y,x].tolist()))
for r in g['records']:
    assert sha(r['generatedAbsolutePath'])==r['originalSHA256']==sha(ROOT/r['savedOriginalPath'])
    assert (ROOT/r['promptPath']).read_text(encoding='utf-8-sig').strip()==r['literalPrompt']
    for ref in r['references']:assert sha(ROOT/ref['path'])==ref['sha256']
for r in g['history']:assert sha(r['generatedAbsolutePath'])==r['originalSHA256']==sha(ROOT/r['savedOriginalPath']) and r['originalBytesPreserved']
for r in m['sourceReadOnlyBindings']:assert sha(ROOT/r['path'])==r['sha256']
for r in m['previews']:assert sha(ROOT/r['path'])==r['sha256']
for r in m.get('producerVisualReviewEvidence',[]):assert sha(ROOT/r['path'])==r['sha256'] and r['openedActualSavedImage']
q=dict(task=m['task'],technicalPass=True,HeadAccepted=False,sourceOnly=True,newCanonical=0,CodeAdapterAcknowledged=False,runtimeIntegrated=False,deployed=False,
    activeStaticMasterCount=3,authoredAnimationFrames=0,originalCountIncludingApertureEditHistory=4,sourceNativePixels=total,sourceNativeRGBABytes=total*4,exactPipelineNativePixels=total,pipeline=p.stdout,files=rows,allOriginalBytesAndPromptsAndReferencesExact=True,sourceBindingsUnchanged=True,allPreviewSavedSHAExact=True,
    visualInspectionCompleted=m.get('producerVisualInspectionComplete',False),visualScope='Producer opened saved native/FHD previews; Head acceptance remains separate.' if m.get('producerVisualInspectionComplete',False) else 'Producer must open saved native/FHD previews before marking complete; Head acceptance remains separate.',motionAcceptance='Not tested. Head owns continuous60fps proof and actual Code AOEs. A static master is not falsely counted as rotated authored frames.')
(DOC/'n54-warrior-v3-whirl-qa.json').write_text(json.dumps(q,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print(json.dumps(dict(pass_=True,npm=3,nativePixels=total,RGBABytes=total*4)))
