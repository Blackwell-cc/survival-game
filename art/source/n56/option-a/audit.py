from pathlib import Path
from PIL import Image
import numpy as np,json,hashlib,subprocess,sys
ROOT=Path(__file__).resolve().parents[4];OWN=Path(__file__).resolve().parent;DOC=ROOT/'docs/art-previews'
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(a):return hashlib.sha256(np.ascontiguousarray(a).tobytes()).hexdigest()
m=json.loads((OWN/'manifest.json').read_text(encoding='utf8'));g=json.loads((OWN/'generation.json').read_text(encoding='utf8'));ct=json.loads((OWN/'colour-transfer.json').read_text(encoding='utf8'))
out=OWN/'scratch/npm';out.mkdir(parents=True,exist_ok=True)
p=subprocess.run(['npm.cmd','run','art','--','--out='+str(out)]+[r['nativePath'] for r in m['records']],cwd=ROOT,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,encoding='utf8');assert p.returncode==0,p.stdout
rows=[];pixels=0
for r in m['records']:
    a=np.array(Image.open(ROOT/r['nativePath']).convert('RGBA'));b=np.array(Image.open(out/r['file']).convert('RGBA'));assert a.shape==(256,1024,4) and np.array_equal(a,b)
    assert sha(ROOT/r['nativePath'])==r['sha256']==sha(out/r['file']) and rgba(a)==r['rgbaSHA256'];colors=len(np.unique(a[:,:,:3][a[:,:,3]>0],axis=0));assert colors<=256 and len(np.unique(a[:,:,3]))>100
    assert len({f['rgbaSHA256'] for f in r['frames']})==4
    for n,f in enumerate(r['frames']):
        x=a[:,n*256:(n+1)*256];assert rgba(x)==f['rgbaSHA256'];assert f['originalRawContinuousPackedAlphaDifferingPixels']==0
        original=Image.open(OWN/'original-inputs'/('mage-meteor-'+r['part']+'.png')).convert('RGBA').crop(f['rawCrop']);s=f['commonRawScale'];dx,dy=f['translation'];original=original.transform((256,256),Image.Transform.AFFINE,(1/s,0,-dx/s,0,1/s,-dy/s),resample=Image.Resampling.BICUBIC);expected=np.array(original.getchannel('A'));expected[expected<3]=0;assert np.array_equal(x[:,:,3],expected)
        bounds=Image.fromarray(x[:,:,3]).getbbox();assert min(bounds[0],bounds[1],256-bounds[2],256-bounds[3])>=2
        if r['part']=='fall':
            tx,ty=f['leadingTipNative'];assert x[ty,tx].tolist()==f['leadingTipRGBA'] and x[ty,tx,3]>=128
        if r['part']=='warning':assert x[176,128,3]==0
    pixels+=a.shape[0]*a.shape[1];rows.append(dict(part=r['part'],sha256=r['sha256'],rgbaSHA256=rgba(a),pipelinePNGByteExact=True,pipelineAllRGBAExact=True,RGBCount=colors,alphaValues=len(np.unique(a[:,:,3])),fourDistinctSourcePhases=True))
for r in ct['records']:
    old=np.array(Image.open(ROOT/r['originalGeometrySource']).convert('RGBA'));new=np.array(Image.open(ROOT/r['path']).convert('RGBA'));assert np.array_equal(old[:,:,3],new[:,:,3]);assert sha(ROOT/r['path'])==r['sha256'];assert sha(ROOT/r['originalGeometrySource'])==r['originalGeometrySHA256']
for r in g['records']:
    assert sha(ROOT/r['rawPath'])==r['originalSHA256']==sha(r['generatedAbsolutePath']);assert sha(ROOT/r['inputOriginalPath'])==r['inputOriginalSHA256']==sha(ROOT/r['preservedInputCopy'])
    assert (ROOT/r['promptPath']).read_text(encoding='utf-8-sig').strip()==r['literalPrompt']
    for ref in r['references']:assert sha(ROOT/ref['path'])==ref['sha256']
for h in g['history']:
    hp=ROOT/h['manifestPath'];assert sha(hp)==h['sha256'];hm=json.loads(hp.read_text(encoding='utf8'))
    for r in hm['records']:assert sha(ROOT/r['nativePath'])==r['sha256']
for r in m['sourceReadOnlyBindings']:assert sha(ROOT/r['path'])==r['sha256']
for r in m['previews']:assert sha(ROOT/r['path'])==r['sha256']
q=dict(task='N56-A-METEOR',option='a',sourceOnly=True,PartAOnly=True,ownerSelected=False,PartBStarted=False,HeadAccepted=False,newCanonical=0,CodeAcknowledged=False,runtimeIntegrated=False,deployed=False,technicalPass=True,npmCOPY=3,nativePixels=pixels,nativeRGBABytes=pixels*4,allOriginalRGBAAlphaPlanesByteIdentical=True,allPackedContinuousOriginalAlphaPixelsExact=True,oldFiveLevelNativeAlphaReused=False,RGBOnlyTechnicalTransferLearnedFromBuiltIn=True,proceduralShapePainting=False,opaquePlateExtraction=False,blend='NORMAL',pipeline=p.stdout,files=rows,producerVisualInspectionComplete=m.get('producerVisualInspectionComplete',False),sourceBodyAmbientBaselineBindingsUnchanged=True,finalGIFRenderedByProducer=False)
(DOC/'n56-option-a-qa.json').write_text(json.dumps(q,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
print(json.dumps(dict(pass_=True,COPY=3,nativePixels=pixels,RGBABytes=pixels*4,rawAlphaDifferences=0)))
