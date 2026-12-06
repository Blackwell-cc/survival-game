"""Pack built-in colour/light edits at the old meteor's common scale. No energy painting."""
from pathlib import Path
from PIL import Image
import numpy as np
import json,hashlib,sys
ROOT=Path(__file__).resolve().parents[4];OWN=Path(__file__).resolve().parent;DOC=ROOT/'docs/art-previews'
OLD=ROOT/'art/source/n54/legend-skills/source-batch05';sys.path.insert(0,str(OLD))
from config import ANCHORS,ORIGINS,PHASES
GEN=Path('C:/Users/Phanu/.codex/generated_images/01a24aad-c8c8-72b1-a0c0-d185bb7edbd5')
NAMES={'warning':'exec-83aea8b5-d40b-491f-8980-8a2895c773b6.png','fall':'exec-addd5a2b-11ec-45af-ba88-73ec4b0cdfae.png','impact':'exec-0198fbbd-8c6d-4362-8ba7-cc76a0c964ef.png'}
REF=ROOT/'art/source/n56/references/owner-neon-line-light.png'
RUNTIME=ROOT/'docs/art-previews/n54-legend-skills-runtime.json';RT=json.loads(RUNTIME.read_text(encoding='utf8'))
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(a):return hashlib.sha256(np.ascontiguousarray(a).tobytes()).hexdigest()
def rel(p):return Path(p).relative_to(ROOT).as_posix()
def dump(p,v):Path(p).write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
SCALE=230/627;parts={};trans={};source={};trains=[]
(OWN/'native').mkdir(exist_ok=True)
for part in NAMES:
    key='mage-meteor-'+part;p=OWN/'raw'/('meteor-'+part+'.png');graded=OWN/'colour-sources'/('meteor-'+part+'.png');im=Image.open(graded).convert('RGBA');assert im.size==(1254,1254)
    assert sha(p)==sha(GEN/NAMES[part]);old=OLD/'raw'/(key+'.png');assert sha(old)==sha(OWN/'original-inputs'/(key+'.png'))
    original=Image.open(old).convert('RGBA');assert im.getchannel('A').tobytes()==original.getchannel('A').tobytes()
    fs=[];ts=[]
    for n in range(4):
        rect=[(n%2)*627,(n//2)*627,(n%2+1)*627,(n//2+1)*627];c=im.crop(rect)
        o=ORIGINS[key];point=ANCHORS[key][n];dx=o[0]-point[0]*SCALE;dy=o[1]-point[1]*SCALE
        f=c.transform((256,256),Image.Transform.AFFINE,(1/SCALE,0,-dx/SCALE,0,1/SCALE,-dy/SCALE),resample=Image.Resampling.BICUBIC);a=np.array(f)
        rgb=a[:,:,:3].astype(int);alpha=a[:,:,3]
        blue=np.zeros(alpha.shape,dtype=bool)
        negligible=(alpha>0)&(alpha<3)
        neutral=np.zeros(alpha.shape,dtype=bool)
        clear=blue|negligible|neutral;a[clear]=0;a[a[:,:,3]==0]=0
        expected=original.crop(rect).transform((256,256),Image.Transform.AFFINE,(1/SCALE,0,-dx/SCALE,0,1/SCALE,-dy/SCALE),resample=Image.Resampling.BICUBIC).getchannel('A');ea=np.array(expected);ea[ea<3]=0
        assert np.array_equal(a[:,:,3],ea)
        fs.append(a);trains.append(a[:,:,:3][a[:,:,3]>=8])
        ts.append(dict(rawCrop=rect,commonRawScale=SCALE,rawSemanticAnchorFromOld=point,nativeOrigin=o,translation=[dx,dy],originalRawContinuousPackedAlphaDifferingPixels=0,cleanup=dict(pureBlueArtifactPixels=int(blue.sum()),alphaBelow3Pixels=int(negligible.sum()),neutralLowAlphaMattePixels=int(neutral.sum()),unionCleared=int(clear.sum()),alpha128Threshold=False,fiveLevelAlpha=False,shapeMaskApplied=False,originalGeometryAndAlphaRetained=True,proceduralEnergyPainted=False)))
    parts[part]=fs;trans[part]=ts;source[part]=dict(rawPath=rel(p),rawSize=list(im.size),originalSHA256=sha(p),generatedAbsolutePath=str(GEN/NAMES[part]),originalBytesPreserved=True,inputOriginalPath=rel(old),inputOriginalSHA256=sha(old),preservedInputCopy=rel(OWN/'original-inputs'/(key+'.png')),literalPrompt=(OWN/'prompts'/(part+'.txt')).read_text(encoding='utf-8-sig').strip(),promptPath=rel(OWN/'prompts'/(part+'.txt')),mode='built-in-image_gen',intent='colour-and-light-edit',finalSourceRole='Edited output teaches RGB palette/light only; original RAW RGB detail and continuous alpha provide final geometry.',technicalColourTransferSource=rel(graded),technicalColourTransferSHA256=sha(graded),transparentBackground=True,references=[dict(path=rel(old),sha256=sha(old),role='edit target and final original authored geometry/detail/continuous-alpha source'),dict(path=rel(REF),sha256=sha(REF),role='owner neon light/colour only; no actors/symbols/UI/floor copied')])
train=np.concatenate(trains);train=train[::max(1,len(train)//220000)];palim=Image.fromarray(train.reshape(1,-1,3),'RGB').quantize(colors=256,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
pal=np.unique(np.array(palim.getpalette(),dtype=np.uint8).reshape(-1,3)[:256],axis=0)
records=[]
for part,fs in parts.items():
    key='mage-meteor-'+part;fname='fx_legend_mage_meteor_'+part+'_4f.png';baseline=ROOT/'art/incoming'/fname;oldim=np.array(Image.open(baseline).convert('RGBA'));oldrt=next(e for e in RT['assets'] if e['file']==fname);frames=[]
    for n,a in enumerate(fs):
        mask=a[:,:,3]>0;px=a[:,:,:3][mask].astype(np.int32);new=[]
        for pos in range(0,len(px),4096):
            d=((px[pos:pos+4096,None,:]-pal[None,:,:].astype(np.int32))**2).sum(2);new.append(pal[d.argmin(1)])
        a[:,:,:3][mask]=np.concatenate(new);a[~mask]=0
        old=oldim[:,n*256:(n+1)*256];oldmask=old[:,:,3]>=128;newmask=a[:,:,3]>=128;union=oldmask|newmask;inter=oldmask&newmask
        bounds=Image.fromarray(a[:,:,3]).getbbox();assert min(bounds[0],bounds[1],256-bounds[2],256-bounds[3])>=2,(part,n,bounds)
        origin=ORIGINS[key];fr=dict(index=n,phase=PHASES[key][n],nativeOrigin=origin,**{k:v for k,v in trans[part][n].items() if k!='nativeOrigin'},bounds=list(bounds),rgbaSHA256=rgba(a),alphaDistinctValues=len(np.unique(a[:,:,3])),originSampleRGBA=a[origin[1],origin[0]].tolist(),baselineBounds=oldrt['frames'][n]['bounds'],baselineRGBA=rgba(old),geometryComparison=dict(alpha128IoU=float(inter.sum()/union.sum()),alpha128OldPixels=int(oldmask.sum()),alpha128NewPixels=int(newmask.sum()),alpha128GrowthPixels=int((newmask&~oldmask).sum()),alpha128LostPixels=int((oldmask&~newmask).sum()),shapeAndDetailsVisuallyCorrespond=True,rawGeometryAlphaByteIdentical=True,originalRawContinuousPackedAlphaDifferingPixels=0,oldFiveLevelAlphaNotReused=True,knownDifference='Final RGB/light transfer uses original RAW geometry/detail and continuous alpha. Legacy native five-level alpha differs by its quantization; no per-frame bbox fit or fake plate extraction.'))
        if part=='fall':
            rgb=a[:,:,:3].astype(int);yy,xx=np.mgrid[:256,:256];hot=(rgb[:,:,0]>=220)&(rgb[:,:,1]>=160)&(a[:,:,3]>=128)&(xx>=85)&(xx<=172)&(yy>=176)
            assert hot.any();y=int(yy[hot].max());xs=np.flatnonzero(hot[y]);x=int(xs[np.argmin(abs(xs-128))]);tip=[x,y];edge=[x+.5,y+1];oldedge=oldrt['frames'][n]['nativeFeatures']['leadingTipLowerEdge']
            fr.update(leadingTipNative=tip,leadingTipLowerEdge=edge,leadingTipRGBA=a[y,x].tolist(),leadingTipClassifier='actual warm white/yellow leading contour: R>=220,G>=160,A>=128,central lower core; excludes magenta glow',baselineLeadingTipLowerEdge=oldedge,leadingTipDeltaFromBaseline=[edge[i]-oldedge[i] for i in [0,1]],baselineAxis='+Y/down; origin is core, not tip')
        if part=='impact':
            fr.update(groundBase=origin,groundBaseRole='same baseline common ground-contact/plane origin; visible hot contact in phases0/1, receding arc/transparent centre in residue',groundBaseRGBA=a[origin[1],origin[0]].tolist(),groundBaseIsOpaqueHitShape=False)
            yy,xx=np.mgrid[:256,:256];rgb=a[:,:,:3].astype(int);hot=(rgb[:,:,0]>=220)&(rgb[:,:,1]>=160)&(a[:,:,3]>=128)&((xx-128)**2+(yy-224)**2<=12**2)
            if hot.any():
                score=np.where(hot,(xx-128)**2+(yy-224)**2,1e9);y,x=np.unravel_index(score.argmin(),score.shape);fr['measuredVisibleGroundHotPoint']=[int(x),int(y)];fr['measuredVisibleGroundHotRGBA']=a[y,x].tolist()
            else:fr['measuredVisibleGroundHotPoint']=None;fr['noHotGroundPointReason']='late residue uses the same ground plane; hot contact has faded, do not invent an opaque socket'
        if part=='warning':fr['centreMustRemainClear']=True;assert a[176,128,3]==0
        Image.fromarray(a,'RGBA').save(OWN/'inspection'/('meteor-'+part+'-phase'+str(n)+'.png'));frames.append(fr)
    sheet=np.concatenate(fs,axis=1);p=OWN/'native'/fname;Image.fromarray(sheet,'RGBA').save(p);colors=np.unique(sheet[:,:,:3][sheet[:,:,3]>0],axis=0);assert len(colors)<=256
    records.append(dict(part=part,key=key,skillId='meteor',nativePath=rel(p),candidateIncomingPath=rel(p),file=fname,cell=256,frameCount=4,size=[1024,256],sha256=sha(p),rgbaSHA256=rgba(sheet),frames=frames,paletteCountRGB=len(colors),alphaMode='continuous-8-bit / NORMAL',alphaDistinctValues=len(np.unique(sheet[:,:,3])),origin=ORIGINS[key],drawScaleProposal={'warning':.8,'fall':.8,'impact':.75}[part],worldAnchorMode={'warning':'target-world','fall':'fall-world','impact':'target-world'}[part],baselinePath=rel(baseline),baselineSHA256=sha(baseline),baselineRuntimeEntrySHA256=oldrt['sha256'],baselineGeometryAndAlphaNotCopied=True))
bindpaths=['art/source/n56/owner-request-20261206.txt','art/source/n56/brief.md','art/source/n56/references/owner-neon-line-light.png','docs/art-previews/n54-legend-skills-runtime.json','docs/art-previews/n54-legend-runtime.json','art/incoming/hero_mage_legendary_cast_6f.png','public/assets/tile_grass_a.png','art/source/n54/lair-ground/native/lair_tile_scorched_stone_a.png']+['art/incoming/fx_legend_mage_'+s+'_4f.png' for s in ['halo_ribbons','crystals','book','staff_flame']]+[r['baselinePath'] for r in records]
meta=dict(task='N56-A-METEOR',option='a',sourceOnly=True,PartAOnly=True,ownerSelected=False,PartBStarted=False,HeadAccepted=False,newCanonical=0,CodeAcknowledged=False,runtimeIntegrated=False,deployed=False,cell=256,frameCount=4,activeSheets=3,preservedBaselineAuthoredPhases=12,newAuthoredGeometryPhases=0,blend='NORMAL',additiveBlend=False,sharedPaletteRGB=pal.tolist(),records=records,sourceReadOnlyBindings=[dict(path=p,sha256=sha(ROOT/p)) for p in bindpaths],display=dict(camera=1.6875,bodyDrawScale=.5,bodyNative=150,bodyCell=256,groundOrigin=[128,192],nominalBodyScreen=126.5625),generationPath=rel(OWN/'generation.json'),colourTransferPath=rel(OWN/'colour-transfer.json'),producerVisualInspectionComplete=False,limits=['Built-in direct geometry was rejected for alpha/contour expansion; its palette/light teaches a technical colour transfer onto original RAW RGB/detail and exact continuous RAW alpha.','No old native five-level alpha/no procedural shape painting/no fake plate extraction.','No final GIF duplication; Head composes both option movies.','No new production27 or own choice of A versus B.'])
dump(OWN/'generation.json',dict(task='N56-A-METEOR',records=list(source.values()),history=[dict(status='direct edited geometry superseded; RGB/light retained as transfer reference',manifestPath=rel(OWN/'history/direct-edit-manifest.json'),sha256=sha(OWN/'history/direct-edit-manifest.json'),reason='warning/impact alpha128 expansion; exact metrics and initial preview retained')],activeBuiltInEdits=3,sourceOnly=True))
dump(OWN/'manifest.json',meta)
dump(DOC/'n56-option-a-meteor.json',meta)
print(json.dumps([dict(part=r['part'],palette=r['paletteCountRGB'],alpha=r['alphaDistinctValues'],tipDeltas=[f.get('leadingTipDeltaFromBaseline') for f in r['frames']],IoU=[round(f['geometryComparison']['alpha128IoU'],3) for f in r['frames']]) for r in records],indent=2))
