"""Normalize image_gen vegetation; no leaf/texture painting. Shared ground pixels in interior only."""
from pathlib import Path
from PIL import Image
import numpy as np,json,hashlib
ROOT=Path(__file__).resolve().parents[5];OWN=Path(__file__).resolve().parent;DOC=ROOT/'docs/art-previews'
GEN=Path('C:/Users/Phanu/.codex/generated_images/01a24aad-c8c8-72b1-a0c0-d185bb7edbd5')
S=json.loads((OWN/'settings.json').read_text(encoding='utf8'));P=json.loads((OWN/'references/shared-grass-palette.json').read_text(encoding='utf8'));PAL=np.array(P['mainGreens'],dtype=np.uint8)
TILE=np.array(Image.open(OWN/'references/shared-grass-a.png').convert('RGBA'));assert TILE.shape==(128,128,4)
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(a):return hashlib.sha256(np.ascontiguousarray(a).tobytes()).hexdigest()
def rel(p):return Path(p).relative_to(ROOT).as_posix()
def dump(p,v):Path(p).write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
def quant(a,pal=PAL):
    v=a[:,:,3]>0;px=a[:,:,:3][v].astype(int);mapped=[]
    for st in range(0,len(px),4096):d=((px[st:st+4096,None,:]-pal[None,:,:].astype(int))**2).sum(2);mapped.append(pal[d.argmin(1)])
    if len(px):a[:,:,:3][v]=np.concatenate(mapped)
    a[~v]=0;return a
FX={};baseinfo={}
for key,cfg in S.items():
    p=OWN/'raw'/cfg['raw'];assert sha(p)==sha(GEN/cfg['generated']);raw=Image.open(p).convert('RGBA');crop=raw.crop(cfg['crop']);w,h=cfg['grid'];assert abs(crop.width/w-crop.height/h)<1e-9
    f=crop.convert('RGBa').resize((w,h),Image.Resampling.BILINEAR).convert('RGBA');a=np.array(f);a[:,:,3]=np.where(a[:,:,3]>=128,255,0);a=quant(a)
    blend=None
    if key.startswith('fringe_') and key[-1:] in 'abc':
        # Owner/Head explicitly allows actual W2 ground pixels in the inner blend band.
        yy,xx=np.mgrid[:h,:w];t=TILE[yy%128,xx%128];weights=np.clip((56-yy)/24,0,1);weights[yy<32]=1
        rgb=np.rint(a[:,:,:3]*(1-weights[:,:,None])+t[:,:,:3]*weights[:,:,None]).astype(np.uint8)
        a[:,:,:3]=rgb;a[:32,:,3]=255;a=quant(a)
        blend=dict(allowedByHead=True,source=rel(OWN/'references/shared-grass-a.png'),sourceSHA256=sha(OWN/'references/shared-grass-a.png'),sourceExpectedRepoPath='art/source/town-v5/round2/ground-tiles/native/tile_town5_grass_a.png',nativeBand=[0,0,w,56],fullGroundPixelBand=[0,0,w,32],transitionRows=[32,56],sourcePixelMixOnly=True,newLeavesPainted=False)
    FX[key]=a;baseinfo[key]=dict(rawSize=list(raw.size),rawCrop=cfg['crop'],uniformRawScale=w/crop.width,binaryAlphaCutoff=128,interiorGrassBlend=blend)
stripkeys=[k for k in ['fringe_a','fringe_b','fringe_c'] if k in FX]
cap=None
if stripkeys:
    a=FX['fringe_a'];# Four columns of own generated/front pixels, reflected to be periodic at both ends.
    four=a[:,112:116].copy();cap=np.concatenate([four,four[:,::-1]],axis=1)
    assert np.array_equal(cap[:,0],cap[:,-1])
    for k in stripkeys:FX[k][:,:8]=cap;FX[k][:,-8:]=cap
    Image.fromarray(cap,'RGBA').save(OWN/'native/common_endpoint8.png')
records=[];generation=[]
for key,cfg in S.items():
    a=FX[key];w,h=cfg['grid'];p=OWN/'native'/cfg['file'];q=OWN/'candidates'/cfg['file'];Image.fromarray(a,'RGBA').save(p);Image.fromarray(a,'RGBA').resize((w*2,h*2),Image.Resampling.NEAREST).save(q)
    colors=np.unique(a[:,:,:3][a[:,:,3]>0],axis=0);assert len(colors)<=32 and not ((colors==0).all(1)).any();assert set(np.unique(a[:,:,3]))<={0,255}
    r=dict(id=key,file=cfg['file'],nativePath=rel(p),candidatePath=rel(q),grid=[w,h],worldSize=[w/2,h/2],inputScale=2,nativeSHA256=sha(p),candidateSHA256=sha(q),nativeRGBASHA256=rgba(a),candidateRGBASHA256=rgba(np.repeat(np.repeat(a,2,0),2,1)),paletteMax=32,actualRGBCount=len(colors),alpha=[0,255],normalization=baseinfo[key],anchors=dict(originNative=[w/2,0],originWorld=[w/4,0],grassInteriorDirection=[0,-1],stoneDirection=[0,1]),orientation='overhead; grass interior TOP, irregular grass fingers BOTTOM',allowedRotationsDegrees=[0,90,180,270],allowFlipX=True,allowFlipY=True,directionalShadow=False,collision=None,sourceOnly=True,newCanonical=0)
    if key in stripkeys:
        depths=[int(np.flatnonzero(a[:,x,3]>0).max()+1) for x in range(w)];r['edgejoin']=dict(commonEndpointNativeColumns=8,commonEndpointPath=rel(OWN/'native/common_endpoint8.png'),commonEndpointSHA256=sha(OWN/'native/common_endpoint8.png'),leftRight8ByteEqual=True,lastFirstColumnByteEqual=True,allVariantOrdersCompatible=True,capSource=dict(asset='fringe_a',nativeColumns=[112,116],reflect=True),fullTopRow=True,generatedFrontDepthWorld=dict(min=min(depths)/2,max=max(depths)/2,mean=float(np.mean(depths)/2)))
    prompt=(OWN/'prompts'/(key+'.txt')).read_text(encoding='utf-8-sig').strip();raw=OWN/'raw'/cfg['raw'];refs=[dict(path='art/source/town-reference-v4/city-clean.generated.png',sha256=sha(ROOT/'art/source/town-reference-v4/city-clean.generated.png'),role='mood/material only; no crop/trace/reused pixels')]
    if key!='fringe_a':refs.insert(0,dict(path=rel(OWN/'raw/fringe_a.png'),sha256=sha(OWN/'raw/fringe_a.png'),role='own-generated vegetation density/material only, new silhouette'))
    generation.append(dict(id=key,mode='built-in-image_gen',intent='new original asset',generatedAbsolutePath=str(GEN/cfg['generated']),originalSHA256=sha(raw),savedOriginal=rel(raw),originalBytesPreserved=True,rawSize=baseinfo[key]['rawSize'],literalPrompt=prompt,promptPath=rel(OWN/'prompts'/(key+'.txt')),promptSHA256=sha(OWN/'prompts'/(key+'.txt')),references=refs,ownGeneratedCrop=cfg['crop'],normalization=baseinfo[key]))
    r['source']=dict(raw=rel(raw),sha256=sha(raw),generatedAbsolutePath=str(GEN/cfg['generated']));r['promptSHA256']=sha(OWN/'prompts'/(key+'.txt'));records.append(r)
if stripkeys:
    for left in stripkeys:
        for right in stripkeys:assert np.array_equal(FX[left][:,-1],FX[right][:,0]) and np.array_equal(FX[left][:,-8:],FX[right][:,:8])
bindings=['art/source/town-v5/round2/owner-request.txt','art/source/town-v5/round2/plan.json','art/source/town-v5/round2/read-only-baseline.json','art/source/town-v5/structure.json','art/incoming/hero_mage_default_idle_2f.png']
dump(OWN/'generation.json',dict(task='TOWN-V5-PART-A-R2-GRASS-EDGES',records=generation,history=[],builtInOriginalCount=len(generation),noV4PixelsReused=True,noProceduralLeaves=True,sharedGroundPixelMixOnlyInInterior=True))
dump(OWN/'manifest.json',dict(task='TOWN-V5-PART-A-R2-GRASS-EDGES',expectedAssets=10,availableAssets=len(records),records=records,paletteRole='W2 ground producer exact shared grass palette',paletteRGB=PAL.tolist(),sharedGroundReference=dict(path=rel(OWN/'references/shared-grass-a.png'),sha256=sha(OWN/'references/shared-grass-a.png'),originalWorkingPath='D:/UPCLASS-W2/art/source/town-v5/round2/ground-tiles/native/tile_town5_grass_a.png'),sourceOnly=True,PartAOnly=True,PartBAndCAllowed=False,HeadAccepted=False,ownerApproved=False,runtimeIntegrated=False,deployed=False,newCanonical=0,readOnlyBindings=[dict(path=p,sha256=sha(ROOT/p)) for p in bindings],producerVisualInspectionComplete=False))
print(json.dumps([dict(id=r['id'],grid=r['grid'],colors=r['actualRGBCount'],depth=r.get('edgejoin',{}).get('generatedFrontDepthWorld')) for r in records]))
