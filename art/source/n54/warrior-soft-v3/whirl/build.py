"""Technical normalization only; all three energy silhouettes are built-in image_gen originals."""
from pathlib import Path
from PIL import Image
import numpy as np
import hashlib, json

ROOT = Path(__file__).resolve().parents[5]
OWN = Path(__file__).resolve().parent
DOC = ROOT / 'docs/art-previews'
GEN = Path('C:/Users/Phanu/.codex/generated_images/01a24aad-c8c8-72b1-a0c0-d185bb7edbd5')
REF = ROOT / 'art/source/n54/warrior-soft-v3/references/owner-warrior-line-light.png'
RUNTIME = ROOT / 'docs/art-previews/n54-legend-runtime.json'
SPECS = [
    dict(key='rotor', raw='rotor-aperture-edit.png', original='exec-f7e72a54-3ec4-49f7-a899-09b4462f130d.png', prompt='rotor-aperture-edit.txt', name='fx_legend_warrior_whirl_rotor_smooth.png', skillIds=['whirlSlash'], anchor='caster-ground-world', aperture=True),
    dict(key='contact', raw='contact.png', original='exec-d42559d9-dc36-47cf-9515-e56d4be112be.png', prompt='contact.txt', name='fx_legend_warrior_contact_pop_smooth.png', skillIds=['broadSlash','whirlSlash','shieldBash','charge','bladeOrbit'], anchor='impact-world', aperture=False),
    dict(key='pressure', raw='pressure.png', original='exec-08f1f1c8-19a6-447c-97c4-02f1a1403409.png', prompt='pressure.txt', name='fx_legend_warrior_pressure_wave_smooth.png', skillIds=['warCry','shieldBash','groundSlam'], anchor='impact-world-or-caster-ground-world', aperture=True),
]
def sha(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba_sha(a): return hashlib.sha256(np.ascontiguousarray(a).tobytes()).hexdigest()
def rel(p): return Path(p).relative_to(ROOT).as_posix()
def write(p, value): Path(p).write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
assert sha(REF)=='0d3f80f23205b22d6c73a9757839512c03e18f4b89e42f158bde05f3cdc855eb'
def normalize(spec):
    p=OWN/'raw'/spec['raw']; a=np.array(Image.open(p).convert('RGBA')); h,w=a.shape[:2]
    assert p.read_bytes()==(GEN/spec['original']).read_bytes()
    rgb=a[:,:,:3].astype(int); alpha=a[:,:,3]
    # Remove generated pure-blue fringe / imperceptible neutral matte only. Never paint energy.
    blue=(rgb[:,:,0]<50)&(rgb[:,:,1]<60)&(rgb[:,:,2]>100)&(rgb[:,:,2]>2.4*np.maximum(1,rgb[:,:,0]))
    negligible=(alpha>0)&(alpha<3)
    neutral=(rgb.max(2)-rgb.min(2)<14)&(alpha>0)&(alpha<24)&(rgb.mean(2)<130)
    clear=(blue|negligible|neutral)&(alpha>0)
    a[clear]=0; a[a[:,:,3]==0]=0
    # Keep complete source canvas, uniformly fitted into a 480 square plus 16px padding.
    scale=480/max(w,h); size=(round(w*scale),round(h*scale))
    fitted=Image.fromarray(a,'RGBA').resize(size,Image.Resampling.BICUBIC)
    out=Image.new('RGBA',(512,512)); off=((512-size[0])//2,(512-size[1])//2);out.alpha_composite(fitted,off)
    arr=np.array(out); post=(arr[:,:,3]>0)&(arr[:,:,3]<3);arr[post]=0;arr[arr[:,:,3]==0]=0
    return arr,dict(rawSize=[w,h], rawCrop=[0,0,w,h], uniformScale=scale, outputSize=list(size), translation=list(off),
        cleanup=dict(pureBlueFringeSourcePixels=int(np.count_nonzero(blue&(alpha>0))), negligibleSourcePixels=int(np.count_nonzero(negligible)), neutralMatteSourcePixels=int(np.count_nonzero(neutral)), unionClearedSourcePixels=int(np.count_nonzero(clear)), nativeAlphaBelow3Cleared=int(np.count_nonzero(post)), alphaThreshold128Used=False, alphaFiveLevelQuantizationUsed=False, energyPainting=False))

arrays=[];transforms=[]
for s in SPECS:
    a,t=normalize(s);arrays.append(a);transforms.append(t)
# Shared 128 RGB palette across the entire kit; alpha remains independent continuous 8-bit.
train=np.concatenate([a[:,:,:3][a[:,:,3]>=12] for a in arrays]);train=train[::max(1,len(train)//180000)]
train_img=Image.fromarray(train.reshape(1,-1,3).astype('uint8'),'RGB')
quant=train_img.quantize(colors=128,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
palette=np.array(quant.getpalette(),dtype='uint8').reshape(-1,3)[:128]
palette=np.unique(palette,axis=0);assert len(palette)<=128
records=[];gen_records=[]
for s,a,t in zip(SPECS,arrays,transforms):
    visible=a[:,:,3]>0;pix=a[:,:,:3][visible].astype('int32');mapped=[]
    for start in range(0,len(pix),4096):
        dist=((pix[start:start+4096,None,:]-palette[None,:,:].astype('int32'))**2).sum(2)
        mapped.append(palette[np.argmin(dist,axis=1)])
    a[:,:,:3][visible]=np.concatenate(mapped);a[~visible]=0
    native=OWN/'native'/s['name'];candidate=OWN/'candidates'/s['name'];Image.fromarray(a,'RGBA').save(native)
    Image.fromarray(a,'RGBA').resize((1024,1024),Image.Resampling.NEAREST).save(candidate)
    yy,xx=np.mgrid[:512,:512];xx=xx+.5;yy=yy+.5;rgb=a[:,:,:3].astype(int);alpha=a[:,:,3]
    core=(rgb[:,:,0]>=205)&(rgb[:,:,1]>=145)&(rgb[:,:,2]>=205)&(alpha>=128)
    assert core.any()
    if s['aperture']:
        ys,xs=yy[core],xx[core];c=np.linalg.lstsq(np.c_[2*xs,2*ys,np.ones(len(xs))],xs*xs+ys*ys,rcond=None)[0];origin=np.array(c[:2])
        origin_method='least-squares circle centre of actual pale bright core pixel centres'
    else:
        weights=alpha[core].astype(float);origin=np.array([np.average(xx[core],weights=weights),np.average(yy[core],weights=weights)])
        origin_method='alpha-weighted centroid of actual pale bright core pixel centres'
    radius=np.hypot(xx-origin[0],yy-origin[1]);coreR=radius[core];outer=float(coreR.max());inner=float(coreR.min())
    maxpt=np.unravel_index(np.where(core,radius,-1).argmax(),radius.shape)
    y,x=maxpt;visR=radius[alpha>=32]
    bounds=Image.fromarray(alpha).getbbox();assert bounds and min(bounds[0],bounds[1],512-bounds[2],512-bounds[3])>=2
    alpha_values=np.unique(alpha);rgb_count=len(np.unique(a[:,:,:3][visible],axis=0));assert rgb_count<=128 and len(alpha_values)>100
    feats=dict(brightCoreClassifier=dict(rMin=205,gMin=145,bMin=205,alphaMin=128),brightCoreCentroid=[float(xx[core].mean()),float(yy[core].mean())],brightCoreOuterPoint=dict(point=[float(xx[y,x]),float(yy[y,x])],sampleRGBA=a[y,x].tolist()),brightCoreOuterRadiusNative=outer,brightCoreInnerRadiusNative=inner,visibleAtAlpha32InnerRadiusNative=float(visR.min()),visibleAtAlpha32OuterRadiusNative=float(visR.max()))
    if s['aperture']:
        feats.update(clearDiskToBrightOuterDiameterRatioAtAlpha32=float(visR.min()/outer),paleBrightClearDiskRatio=float(inner/outer),centreAlpha=int(alpha[min(511,max(0,round(origin[1]-.5))),min(511,max(0,round(origin[0]-.5)))]))
    r=dict(key=s['key'],file=s['name'],nativePath=rel(native),candidateIncomingPath=rel(candidate),nativeSize=[512,512],candidateSize=[1024,1024],nativeGrid=512,integerScale=2,coordinateConvention='pixel centres in edge-origin image coordinates; bounds maxima exclusive',
        nativeSHA256=sha(native),candidateSHA256=sha(candidate),nativeRGBASHA256=rgba_sha(a),candidateRGBASHA256=rgba_sha(np.repeat(np.repeat(a,2,0),2,1)),
        paletteCountRGB=rgb_count,sharedKitPaletteCountRGB=len(palette),alpha=dict(mode='continuous-8-bit',distinctValues=len(alpha_values),min=int(alpha_values.min()),max=int(alpha_values.max()),fiveLevels=False,threshold128=False),transparentMargins=[bounds[0],bounds[1],512-bounds[2],512-bounds[3]],bounds=list(bounds),nativeOrigin=origin.tolist(),nativeOriginMethod=origin_method,nativeFeatures=feats,skillIds=s['skillIds'],proposedWorldAnchorMode=s['anchor'],transform=t,
        authoredMasterCount=1,authoredAnimationFrameCount=0,rotationFramesNotAuthored=True,FXFilterProposal='LINEAR',CodeAdapterAcknowledged=False,runtimeIntegrated=False)
    if s['key']=='rotor':r['motionProposal']=dict(radiusWorld=280,radiusSource='outermost measured pale bright core radius, not glow bounds',uniformDrawScale=280/outer,angularVelocityRevolutionsPerSecond=5,continuousCodeTime=True,damageOrSearchCoverageImplemented=False,actualAOECodeOwned=True)
    records.append(r)
    prompt=(OWN/'prompts'/s['prompt']).read_text(encoding='utf-8-sig').strip()
    refs=[dict(path=rel(REF),sha256=sha(REF),role='owner-selected linework/light/colour only; no source symbols/actors/scene copied')]
    if s['key']=='rotor':refs.insert(0,dict(path=rel(OWN/'raw/rotor.png'),sha256=sha(OWN/'raw/rotor.png'),role='precise aperture enlargement edit target; original preserved in history'))
    gen_records.append(dict(key=s['key'],mode='built-in-image_gen',intent='edit' if s['key']=='rotor' else 'generate',transparentBackground=True,generatedAbsolutePath=str(GEN/s['original']),originalSHA256=sha(GEN/s['original']),savedOriginalPath=rel(OWN/'raw'/s['raw']),savedOriginalSHA256=sha(OWN/'raw'/s['raw']),originalBytesPreserved=True,literalPrompt=prompt,promptPath=rel(OWN/'prompts'/s['prompt']),references=refs,normalization=t))
history=[dict(key='rotor-initial',status='superseded by targeted built-in aperture edit; not active',savedOriginalPath=rel(OWN/'raw/rotor.png'),generatedAbsolutePath=str(GEN/'exec-b5f83751-7737-4bad-a0a3-b332d6f24557.png'),originalSHA256=sha(OWN/'raw/rotor.png'),originalBytesPreserved=(OWN/'raw/rotor.png').read_bytes()==(GEN/'exec-b5f83751-7737-4bad-a0a3-b332d6f24557.png').read_bytes(),literalPrompt=(OWN/'prompts/rotor.txt').read_text(encoding='utf-8-sig').strip(),references=[dict(path=rel(REF),sha256=sha(REF),role='style only')])]
for h in history:h.update(mode='built-in-image_gen',intent='generate',transparentBackground=True)
body_paths=['art/incoming/hero_warrior_legendary_idle_2f.png','art/incoming/hero_warrior_legendary_attack_6f.png','docs/art-previews/n54-legend-runtime.json','art/source/n54/lair-ground/native/lair_tile_scorched_stone_a.png']
bindings=[dict(path=p,sha256=sha(ROOT/p),readOnly=True) for p in body_paths]
meta=dict(task='N54-WARRIOR-V3-WHIRL',sourceOnly=True,HeadAccepted=False,newCanonical=0,CodeAdapterAcknowledged=False,runtimeIntegrated=False,deployed=False,activeStaticMasters=3,authoredAnimationFrames=0,originalsIncludingHistory=4,sharedPaletteRGB=palette.tolist(),records=records,sourceReadOnlyBindings=bindings,
    displayContract=dict(heroCell=256,heroBodyNative=150,heroDrawScale=.5,heroGroundOrigin=[128,192],camera=1.6875,heroBodyScreenPx=126.5625,oldBodiesAndMageUnchanged=True),
    acceptanceScope='Three normalized static energy masters only. Code/Head owns continuous motion, target search, real radius/damage/knockback and atomic adapter replacement; no gameplay improvement claimed from PNG size.')
write(OWN/'generation.json',dict(records=gen_records,history=history,activeOriginalCount=3,totalOriginalCount=4,sourceOnly=True,energyProcedurallyPainted=False))
write(DOC/'n54-warrior-v3-whirl.json',meta)
print(json.dumps([dict(key=r['key'],palette=r['paletteCountRGB'],alpha=r['alpha']['distinctValues'],origin=r['nativeOrigin'],rim=r['nativeFeatures']['brightCoreOuterRadiusNative'],hole=r['nativeFeatures'].get('clearDiskToBrightOuterDiameterRatioAtAlpha32')) for r in records],indent=2))
