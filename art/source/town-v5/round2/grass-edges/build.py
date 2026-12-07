"""Normalize image_gen vegetation; no leaf/texture painting. Shared ground pixels in interior only."""
from pathlib import Path
from PIL import Image,ImageFilter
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
FX={};baseinfo={};LEAF={};BAND={}
(OWN/'leaf-sources').mkdir(exist_ok=True);(OWN/'inside-band-masks').mkdir(exist_ok=True)
for key,cfg in S.items():
    p=OWN/'raw'/cfg['raw'];assert sha(p)==sha(GEN/cfg['generated']);raw=Image.open(p).convert('RGBA');crop=raw.crop(cfg['crop']);w,h=cfg['grid'];assert abs(crop.width/w-crop.height/h)<1e-9
    f=crop.convert('RGBa').resize((w,h),Image.Resampling.BILINEAR).convert('RGBA');a=np.array(f);a[:,:,3]=np.where(a[:,:,3]>=128,255,0);a=quant(a)
    continuation=None
    if cfg.get('kind')=='curve':
        # The new original has two transparent padding lines at its CUT endpoints.
        # Continue OWN sampled grass pixels across that cut only; never draw leaves.
        before=a.copy();a[:6]=a[6:7];a[:,:6]=a[:,6:7];continuation=dict(sourceNativeRow=6,sourceNativeColumn=6,targetTopRows=[0,6],targetLeftColumns=[0,6],method='copy own adjacent native RGBA at cropped continuation endpoints',changedAlphaPixels=int(np.count_nonzero(a[:,:,3]!=before[:,:,3])),newLeavesPainted=False)
    leaf=a.copy();weights=np.zeros((h,w),dtype=float)
    blend=None
    if key.startswith('fringe_') and key[-1:] in 'abc':
        # Owner/Head explicitly allows actual W2 ground pixels in the inner blend band.
        yy,xx=np.mgrid[:h,:w];t=TILE[yy%128,xx%128];weights=np.clip((56-yy)/24,0,1);weights[yy<32]=1
        holes=leaf[:32,:,3]==0;leaf[:32,:,:3][holes]=t[:32,:,:3][holes];leaf[:32,:,3]=255
        rgb=np.rint(a[:,:,:3]*(1-weights[:,:,None])+t[:,:,:3]*weights[:,:,None]).astype(np.uint8)
        a[:,:,:3]=rgb;a[:32,:,3]=255;a=quant(a)
        blend=dict(allowedByHead=True,source=rel(OWN/'references/shared-grass-a.png'),sourceSHA256=sha(OWN/'references/shared-grass-a.png'),sourceExpectedRepoPath='art/source/town-v5/round2/ground-tiles/native/tile_town5_grass_a.png',nativeBand=[0,0,w,56],fullGroundPixelBand=[0,0,w,32],transitionRows=[32,56],sourcePixelMixOnly=True,newLeavesPainted=False)
    elif cfg.get('kind') in ['corner_out','corner_in','curve']:
        yy,xx=np.mgrid[:h,:w];t=TILE[yy%128,xx%128]
        if cfg['kind']=='curve':
            radius=np.hypot(xx+.5,yy+.5);weights=np.clip((246-radius)/40,0,1)
        else:
            # Distance inside the real generated alpha; RGB-only material blend, never reshape it.
            eroded=Image.fromarray(a[:,:,3]);depth=np.zeros((h,w),dtype=float)
            for step in range(24):eroded=eroded.filter(ImageFilter.MinFilter(3));depth+=np.array(eroded)>0
            weights=np.clip((depth-3)/17,0,1)
        a[:,:,:3]=np.rint(a[:,:,:3]*(1-weights[:,:,None])+t[:,:,:3]*weights[:,:,None]).astype(np.uint8);a=quant(a)
        blend=dict(allowedByHead=True,source=rel(OWN/'references/shared-grass-a.png'),sourceSHA256=sha(OWN/'references/shared-grass-a.png'),method='RGB-only W2 material blend deeper inside generated grass; outer leaf alpha unchanged',sourcePixelMixOnly=True,newLeavesPainted=False,generatedAlphaPreserved=True)
    FX[key]=a;LEAF[key]=leaf;BAND[key]=weights;baseinfo[key]=dict(rawSize=list(raw.size),rawCrop=cfg['crop'],uniformRawScale=w/crop.width,binaryAlphaCutoff=128,interiorGrassBlend=blend,cutEndpointContinuation=continuation)
stripkeys=[k for k in ['fringe_a','fringe_b','fringe_c'] if k in FX]
cap=None
if stripkeys:
    a=FX['fringe_a'];# Four columns of own generated/front pixels, reflected to be periodic at both ends.
    four=a[:,112:116].copy();cap=np.concatenate([four,four[:,::-1]],axis=1)
    assert np.array_equal(cap[:,0],cap[:,-1])
    leafFour=LEAF['fringe_a'][:,112:116].copy();leafCap=np.concatenate([leafFour,leafFour[:,::-1]],axis=1);weightFour=BAND['fringe_a'][:,112:116].copy();weightCap=np.concatenate([weightFour,weightFour[:,::-1]],axis=1)
    for k in stripkeys:
        FX[k][:,:8]=cap;FX[k][:,-8:]=cap;LEAF[k][:,:8]=leafCap;LEAF[k][:,-8:]=leafCap;BAND[k][:,:8]=weightCap;BAND[k][:,-8:]=weightCap
    Image.fromarray(cap,'RGBA').save(OWN/'native/common_endpoint8.png')
records=[];generation=[]
PHASE={}
for key,cfg in S.items():
    aa=FX[key];hh,ww=aa.shape[:2];virtual=aa[:,:,3].copy()
    if cfg.get('kind')=='curve':
        yy,xx=np.mgrid[:hh,:ww];virtual[np.hypot(xx+.5,yy+.5)<206]=255
    eroded=Image.fromarray(virtual);depth=np.zeros((hh,ww),dtype=float)
    for step in range(12):eroded=eroded.filter(ImageFilter.MinFilter(3));depth+=np.array(eroded)>0
    PHASE[key]=np.clip((depth-4)/8,0,1);PHASE[key][aa[:,:,3]==0]=0
if stripkeys:
    four=PHASE['fringe_a'][:,112:116].copy();pcap=np.concatenate([four,four[:,::-1]],axis=1)
    for key in stripkeys:PHASE[key][:,:8]=pcap;PHASE[key][:,-8:]=pcap
for key,cfg in S.items():
    a=FX[key];w,h=cfg['grid'];p=OWN/'native'/cfg['file'];q=OWN/'candidates'/cfg['file'];Image.fromarray(a,'RGBA').save(p);Image.fromarray(a,'RGBA').resize((w*2,h*2),Image.Resampling.NEAREST).save(q)
    leafp=OWN/'leaf-sources'/cfg['file'];bandp=OWN/'inside-band-masks'/(key+'.png');assert np.array_equal(LEAF[key][:,:,3],a[:,:,3]);Image.fromarray(LEAF[key],'RGBA').save(leafp);Image.fromarray(np.rint(PHASE[key]*255).astype('uint8'),'L').save(bandp)
    if cfg.get('approvedNativeSHA256'):assert sha(p)==cfg['approvedNativeSHA256'],(key,'frozen first-batch PNG changed')
    colors=np.unique(a[:,:,:3][a[:,:,3]>0],axis=0);assert len(colors)<=32 and not ((colors==0).all(1)).any();assert set(np.unique(a[:,:,3]))<={0,255}
    r=dict(id=key,file=cfg['file'],nativePath=rel(p),candidatePath=rel(q),grid=[w,h],worldSize=[w/2,h/2],inputScale=2,nativeSHA256=sha(p),candidateSHA256=sha(q),nativeRGBASHA256=rgba(a),candidateRGBASHA256=rgba(np.repeat(np.repeat(a,2,0),2,1)),paletteMax=32,actualRGBCount=len(colors),alpha=[0,255],normalization=baseinfo[key],anchors=dict(originNative=[w/2,0],originWorld=[w/4,0],grassInteriorDirection=[0,-1],stoneDirection=[0,1]),orientation='overhead; grass interior TOP, irregular grass fingers BOTTOM',allowedRotationsDegrees=[0,90,180,270],allowFlipX=True,allowFlipY=True,directionalShadow=False,collision=None,sourceOnly=True,newCanonical=0)
    r['placementMaterial']=dict(conditionalWorldTilePhaseMappingRequired=True,plainGeneratedLeafSource=rel(leafp),plainGeneratedLeafSHA256=sha(leafp),innerBandWeightMask=rel(bandp),innerBandMaskSHA256=sha(bandp),maskMode='L8 RGB blend weight only; not new leaf alpha. Front contour first4native unchanged; blend to world material by12native inside grass. Curve inner cut is grass-interior, ignored only during distance measurement.',sourceLeafAlphaIdenticalToStaticNative=True,worldTileSource=rel(OWN/'references/shared-grass-a.png'),worldTileSHA256=sha(OWN/'references/shared-grass-a.png'),worldMaterialProvider='sampleGrassMaterialWorld(wx,wy) using ACTUAL field a/b selection + seed + native phase, including virtual grass on stone-side positions. Never current floor/cobble RGB, never hardcoded A for all placements.',rule='Transform leaf/static/mask together for rotation/flip, local to world. Sample callback per world pixel; RGB=leaf*(1-weight)+callbackGrass*weight, nearest approved sharedpalette. Preserve static transformed alpha and all source-front RGB where mask0. Static PNG alone is not guaranteed seamless for arbitrary world phases.',defaultStaticPhase=[0,0])
    if key in stripkeys:
        depths=[int(np.flatnonzero(a[:,x,3]>0).max()+1) for x in range(w)];r['edgejoin']=dict(commonEndpointNativeColumns=8,commonEndpointPath=rel(OWN/'native/common_endpoint8.png'),commonEndpointSHA256=sha(OWN/'native/common_endpoint8.png'),leftRight8ByteEqual=True,lastFirstColumnByteEqual=True,allVariantOrdersCompatible=True,capSource=dict(asset='fringe_a',nativeColumns=[112,116],reflect=True),fullTopRow=True,generatedFrontDepthWorld=dict(min=min(depths)/2,max=max(depths)/2,mean=float(np.mean(depths)/2)))
    else:
        kind=cfg['kind'];r['anchors']=dict(originNative=[0,0],originWorld=[0,0],grassTestPointNative=[16,16] if kind!='curve' else [180,100],nominalArcCentreNative=[w,h] if kind=='corner_in' else [0,0],nominalArcRadiusNative=w,idealArcEndpointsNative=[[w,0],[0,h]])
        r['orientation']={'corner_out':'convex outer lawn corner: grass TOP/LEFT, rounded frontier toward transparent BOTTOM/RIGHT','corner_in':'concave inner corner: grass TOP/LEFT, transparent stone cutout opens BOTTOM/RIGHT','curve':'quarter-annular band centred TOP/LEFT; grass interior radially inward, stone radially outward'}[kind]
        mask=a[:,:,3]>0;r['shape']=dict(kind=kind,opaqueCoverage=float(mask.mean()),centreAlpha=int(a[h//2,w//2,3]),nominalRadiusWorld=w/2,physicalLeafAlphaFromNewGeneratedSource=True,endpointOverlapNativeProposal=8,exactStraightCapJoinNotClaimed=True)
        centre=np.array([w,h]) if kind=='corner_in' else np.array([0,0]);points=[];rays=[]
        for degree in range(5,90,5):
            theta=np.deg2rad(degree);rr=np.arange(.5,w*1.5,.25);sgn=-1 if kind=='corner_in' else 1;xx=np.floor(centre[0]+sgn*rr*np.cos(theta)).astype(int);yy=np.floor(centre[1]+sgn*rr*np.sin(theta)).astype(int);ok=(xx>=0)&(xx<w)&(yy>=0)&(yy<h);rs=rr[ok];xx=xx[ok];yy=yy[ok];v=mask[yy,xx];v=~v if kind=='corner_in' else v
            if v.any():
                lo=float(rs[v].min());hi=float(rs[v].max());rays.append(dict(degrees=degree,innerNative=lo,outerNative=hi,widthWorld=(hi-lo)/2));points.append([centre[0]+sgn*hi*np.cos(theta),centre[1]+sgn*hi*np.sin(theta)])
        if len(points)>3:
            pp=np.array(points);fit=np.linalg.lstsq(np.c_[2*pp[:,0],2*pp[:,1],np.ones(len(pp))],(pp*pp).sum(1),rcond=None)[0];rad=float(np.sqrt(fit[2]+fit[0]**2+fit[1]**2));r['shape']['measuredLeafFrontierCircleFit']=dict(centreNative=fit[:2].tolist(),radiusNative=rad,radiusWorld=rad/2,scope='fit of17 sampled irregular leaf rays, not a perfect mathematical boundary or collision')
        r['shape']['actualRadialSamples']=rays
        if kind=='corner_out':assert mask[h//2,w//2] and mask[round(h*.5),round(w*.75)] and mask[round(h*.75),round(w*.5)] and not mask[round(h*.85),round(w*.85)]
        if kind=='corner_in':assert mask[16,16] and not mask[h//2,w//2] and not mask[round(h*.85),round(w*.85)]
        if kind=='curve':
            r['shape']['measuredGrassBandDepthWorld']={'min':min(v['widthWorld'] for v in rays),'max':max(v['widthWorld'] for v in rays)}
            r['anchors']['innerGrassFillRadiusNativeProposal']=176;r['anchors']['stripBaselineAttachmentNative']=[[176,0],[0,176]]
    promptfile=OWN/'prompts'/cfg.get('prompt',key+'.txt');prompt=promptfile.read_text(encoding='utf-8-sig').strip();raw=OWN/'raw'/cfg['raw'];refs=[dict(path='art/source/town-reference-v4/city-clean.generated.png',sha256=sha(ROOT/'art/source/town-reference-v4/city-clean.generated.png'),role='mood/material only; no crop/trace/reused pixels')]
    if cfg.get('references'):refs=[dict(path=v['path'],sha256=sha(ROOT/v['path']),role=v['role']) for v in cfg['references']]
    elif cfg.get('editTarget'):refs.insert(0,dict(path=rel(OWN/'raw'/cfg['editTarget']),sha256=sha(OWN/'raw'/cfg['editTarget']),role='own-generated edit target; correct diagonal prototype into a true convex curved lawn corner'))
    elif key!='fringe_a':refs.insert(0,dict(path=rel(OWN/'raw/fringe_a.png'),sha256=sha(OWN/'raw/fringe_a.png'),role='own-generated vegetation density/material only, new silhouette'))
    generation.append(dict(id=key,mode='built-in-image_gen',intent='targeted geometry correction of own new asset' if cfg.get('editTarget') else 'new original asset',generatedAbsolutePath=str(GEN/cfg['generated']),originalSHA256=sha(raw),savedOriginal=rel(raw),originalBytesPreserved=True,rawSize=baseinfo[key]['rawSize'],literalPrompt=prompt,promptPath=rel(promptfile),promptSHA256=sha(promptfile),references=refs,ownGeneratedCrop=cfg['crop'],normalization=baseinfo[key]))
    r['source']=dict(raw=rel(raw),sha256=sha(raw),generatedAbsolutePath=str(GEN/cfg['generated']));r['promptSHA256']=sha(promptfile);records.append(r)
if stripkeys:
    for left in stripkeys:
        for right in stripkeys:assert np.array_equal(FX[left][:,-1],FX[right][:,0]) and np.array_equal(FX[left][:,-8:],FX[right][:,:8])
bindings=['art/source/town-v5/round2/owner-request.txt','art/source/town-v5/round2/grass-edges/references/plan-input-snapshot.json','art/source/town-v5/round2/read-only-baseline.json','art/source/town-v5/structure.json','art/incoming/hero_mage_default_idle_2f.png']
history=[]
if 'corner_out' in S:
    old=OWN/'raw/corner_out-initial.png';history.append(dict(id='corner_out-initial',savedOriginal=rel(old),generatedAbsolutePath=str(GEN/'exec-3309b12f-fa75-4de6-9c1b-af3c63bed012.png'),originalSHA256=sha(old),originalBytesPreserved=sha(old)==sha(GEN/'exec-3309b12f-fa75-4de6-9c1b-af3c63bed012.png'),promptPath=rel(OWN/'prompts/corner_out.txt'),promptSHA256=sha(OWN/'prompts/corner_out.txt'),literalPrompt=(OWN/'prompts/corner_out.txt').read_text(encoding='utf-8-sig').strip(),references=[dict(path=rel(OWN/'raw/fringe_a.png'),sha256=sha(OWN/'raw/fringe_a.png'),role='own-generated grass material only'),dict(path='art/source/town-reference-v4/city-clean.generated.png',sha256=sha(ROOT/'art/source/town-reference-v4/city-clean.generated.png'),role='mood only/no pixel reuse')],status='rejected diagonal triangular shape; superseded by actual rounded built-in correction',active=False))
if 'corner_in' in S and (OWN/'raw/corner_in-radius-grey.png').exists():
    for name,gp,prompt,reason in [('corner_in-initial.png','exec-a966a131-7225-4951-8cfd-6d9fcf5b5865.png','corner_in.txt','concave direction correct but cutout radius too small'),('corner_in-radius-grey.png','exec-ca70e167-46cc-4c0c-b7a2-44660f5a0716.png','corner_in-round-edit.txt','larger concave opening but unwanted grey rim; removed by built-in targeted correction, never keyed by script')]:
        old=OWN/'raw'/name;refs=[dict(path='art/source/town-reference-v4/city-clean.generated.png',sha256=sha(ROOT/'art/source/town-reference-v4/city-clean.generated.png'),role='mood only/no pixel reuse')]
        ref=OWN/'raw'/('fringe_a.png' if name=='corner_in-initial.png' else 'corner_in-initial.png');refs.insert(0,dict(path=rel(ref),sha256=sha(ref),role='own-generated grass material' if name=='corner_in-initial.png' else 'preserved edit-target snapshot; original call path was raw/corner_in.png before final source replaced that own filename'))
        history.append(dict(id=name[:-4],savedOriginal=rel(old),generatedAbsolutePath=str(GEN/gp),originalSHA256=sha(old),originalBytesPreserved=sha(old)==sha(GEN/gp),promptPath=rel(OWN/'prompts'/prompt),promptSHA256=sha(OWN/'prompts'/prompt),literalPrompt=(OWN/'prompts'/prompt).read_text(encoding='utf-8-sig').strip(),references=refs,status=reason,active=False))
dump(OWN/'generation.json',dict(task='TOWN-V5-PART-A-R2-GRASS-EDGES',records=generation,history=history,builtInOriginalCount=len(generation)+len(history),noV4PixelsReused=True,noProceduralLeaves=True,sharedGroundPixelMixOnlyInInterior=True))
dump(OWN/'manifest.json',dict(task='TOWN-V5-PART-A-R2-GRASS-EDGES',expectedAssets=6,projectGrassKitExpectedAssets=10,tuftsTransferredToW2=True,transferClaim='70c31a92',availableAssets=len(records),records=records,paletteRole='W2 ground producer exact shared grass palette',paletteRGB=PAL.tolist(),planInputSnapshot=dict(path=rel(OWN/'references/plan-input-snapshot.json'),sha256=sha(OWN/'references/plan-input-snapshot.json'),originalRepoPath='art/source/town-v5/round2/plan.json',claimCommit='37ae3080538b93c9e41d59289858641e68b96a74',mutableGlobalPlanNotBoundAsCurrent=True,latestHeadOverrides='tufts moved to W2; corner_in uniform160/world80; phase-aware actual field callback required'),sharedGroundReference=dict(path=rel(OWN/'references/shared-grass-a.png'),sha256=sha(OWN/'references/shared-grass-a.png'),originalWorkingPath='D:/UPCLASS-W2/art/source/town-v5/round2/ground-tiles/native/tile_town5_grass_a.png',producerCommit='5292ab430dbbe8dc266271551e194d4fe117f5b7'),sourceOnly=True,PartAOnly=True,PartBAndCAllowed=False,HeadAccepted=False,ownerApproved=False,runtimeIntegrated=False,deployed=False,newCanonical=0,readOnlyBindings=[dict(path=p,sha256=sha(ROOT/p)) for p in bindings],producerVisualInspectionComplete=False))
print(json.dumps([dict(id=r['id'],grid=r['grid'],colors=r['actualRGBCount'],depth=r.get('edgejoin',{}).get('generatedFrontDepthWorld')) for r in records]))
