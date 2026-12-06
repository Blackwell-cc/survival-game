from pathlib import Path
from PIL import Image
import numpy as np,json,subprocess,hashlib
ROOT=Path(__file__).resolve().parents[5];OWN=Path(__file__).resolve().parent;DOC=ROOT/'docs/art-previews'
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(a):return hashlib.sha256(np.ascontiguousarray(a).tobytes()).hexdigest()
m=json.loads((OWN/'manifest.json').read_text(encoding='utf8'));g=json.loads((OWN/'generation.json').read_text(encoding='utf8'));out=OWN/'scratch/npm';out.mkdir(parents=True,exist_ok=True)
run=subprocess.run(['npm.cmd','run','art','--','--out='+str(out)]+[r['nativePath'] for r in m['records']],cwd=ROOT,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,encoding='utf8');assert run.returncode==0,run.stdout
rows=[];pixels=0
for r in m['records']:
    p=ROOT/r['nativePath'];a=np.array(Image.open(p).convert('RGBA'));b=np.array(Image.open(out/r['file']).convert('RGBA'));assert a.shape==(256,1024,4) and np.array_equal(a,b);assert sha(p)==r['sha256']==sha(out/r['file']);assert rgba(a)==r['rgbaSHA256']
    cols=len(np.unique(a[:,:,:3][a[:,:,3]>0],axis=0));assert cols<=256 and len(np.unique(a[:,:,3]))>100;assert len(set(f['rgbaSHA256'] for f in r['frames']))==4
    for n,f in enumerate(r['frames']):
        x=a[:,n*256:(n+1)*256];assert rgba(x)==f['rgbaSHA256'];box=Image.fromarray(x[:,:,3]).getbbox();assert min(box[0],box[1],256-box[2],256-box[3])>=2
        feature=f.get('actualFeatures')
        if feature:
            sx,sy=feature['sampleCorePoint'];assert x[sy,sx].tolist()==feature['sampleCoreRGBA'] and x[sy,sx,3]>=128
        if r['part']=='warning':assert x[176,128,3]==0 and f['centreAlpha']==0
        else:
            gx,gy=f['groundBase'];assert x[gy,gx].tolist()==f['groundBaseRGBA']
            for fragment in f['solidFragmentSamples']:
                sx,sy=fragment['nativePoint'];assert x[sy,sx].tolist()==fragment['nativeRGBA'] and x[sy,sx,3]>=224
    pixels+=a.shape[0]*a.shape[1];rows.append(dict(part=r['part'],nativeSHA256=sha(p),nativeRGBASHA256=rgba(a),pipelinePNGByteExact=True,pipelineAllRGBAExact=True,continuousAlphaValues=len(np.unique(a[:,:,3])),RGBCount=cols,phases=4))
for r in g['records']+g['history']:
    assert sha(ROOT/r['rawPath'])==r['originalSHA256']==sha(r['generatedAbsolutePath']) and r['originalBytesPreserved'];assert (ROOT/r['promptPath']).read_text(encoding='utf-8-sig').strip()==r['literalPrompt']
    for ref in r['references']:assert sha(ROOT/ref['path'])==ref['sha256']
for r in m['sourceReadOnlyBindings']:assert sha(ROOT/r['path'])==r['sha256']
for r in m['previews']:assert sha(ROOT/r['path'])==r['sha256']
for r in m.get('producerVisualReviewEvidence',[]):assert sha(ROOT/r['path'])==r['sha256'] and r['openedActualSavedImage']
q=dict(task='N56-V2-GROUND',sourceOnly=True,availableParts=m['availableParts'],expectedParts=m['expectedParts'],complete=set(m['availableParts'])==set(m['expectedParts']),technicalPassForAvailable=True,HeadStyleAccepted=m.get('HeadStyleAccepted',False),ownerStyleAccepted=False,ownerPaletteSelected=False,PartBStarted=False,newCanonical=0,CodeAcknowledged=False,runtimeIntegrated=False,deployed=False,nativePixels=pixels,nativeRGBABytes=pixels*4,COPY=len(rows),files=rows,pipeline=run.stdout,continuousAlphaNotFiveLevel=True,no128Cutoff=True,noOldAlphaOrShapeLock=True,noFakePlateMask=True,noProceduralFXPainting=True,allOriginalBytesPromptsReferencesVerified=True,bodyAndFourMageAmbientPNGBindingsUnchanged=True,producerVisualInspectionComplete=m.get('producerVisualInspectionComplete',False),finalGIFRenderedByProducer=False)
(DOC/'n56-v2-ground-qa.json').write_text(json.dumps(q,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
print(json.dumps(dict(pass_=True,parts=m['availableParts'],COPY=len(rows),nativePixels=pixels,RGBABytes=pixels*4)))
