"""Technical packing of new borderless image_gen volumes; never paints FX shapes."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,hashlib
ROOT=Path(__file__).resolve().parents[5];OWN=Path(__file__).resolve().parent;DOC=ROOT/'docs/art-previews'
GEN=Path('C:/Users/Phanu/.codex/generated_images/01a24aad-c8c8-72b1-a0c0-d185bb7edbd5');REF=ROOT/'art/source/n56/style-v2/references/primary-owner-light-style.png'
settings=json.loads((OWN/'settings.json').read_text(encoding='utf8'))
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(a):return hashlib.sha256(np.ascontiguousarray(a).tobytes()).hexdigest()
def rel(p):return Path(p).relative_to(ROOT).as_posix()
def dump(p,v):Path(p).write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
font=lambda n:ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf',n)
floor=Image.open(ROOT/'art/source/n54/lair-ground/native/lair_tile_scorched_stone_a.png').convert('RGBA').resize((108,108),Image.Resampling.BILINEAR)
grass=Image.open(ROOT/'public/assets/tile_grass_a.png').convert('RGBA').resize((108,108),Image.Resampling.BILINEAR)
def bg(size,kind):
    out=Image.new('RGBA',size,(20,16,30,255));t=floor if kind=='lair' else grass
    for y in range(0,size[1],108):
        for x in range(0,size[0],108):out.alpha_composite(t,(x,y))
    return out
records=[];generation=[];previews=[]
for part,cfg in settings.items():
    raw=OWN/'raw'/cfg['raw'];im=Image.open(raw).convert('RGBA');assert list(im.size)==cfg['rawSize'] and sha(raw)==sha(GEN/cfg['generated'])
    frames=[];images=[];scale=cfg['commonRawScale'];origin=cfg['nativeOrigin']
    for n in range(4):
        x=n%2;y=n//2;rect=[cfg['cutsX'][x],cfg['cutsY'][y],cfg['cutsX'][x+1],cfg['cutsY'][y+1]];crop=im.crop(rect);point=cfg['rawAnchors'][n];dx=origin[0]-point[0]*scale;dy=origin[1]-point[1]*scale
        # Explicit premultiplied RGBA interpolation avoids coloured alpha0 contamination.
        f=crop.convert('RGBa').transform((256,256),Image.Transform.AFFINE,(1/scale,0,-dx/scale,0,1/scale,-dy/scale),resample=Image.Resampling.BICUBIC).convert('RGBA');a=np.array(f);alpha=a[:,:,3];rgb=a[:,:,:3].astype(int)
        negligible=(alpha>0)&(alpha<3);blue=(alpha>0)&(alpha<32)&(rgb[:,:,0]<30)&(rgb[:,:,1]<30)&(rgb[:,:,2]>200);a[negligible|blue]=0;a[a[:,:,3]==0]=0
        frames.append(dict(index=n,phase=cfg['phases'][n],nativeOrigin=origin,rawCrop=rect,rawSemanticAnchor=point,rawAnchorMethod=cfg['rawAnchorMethod'],commonRawScale=scale,translation=[dx,dy],premultipliedSampling=True,cleanup=dict(alphaBelow3Cleared=int(negligible.sum()),pureBlueLowAlphaArtifactCleared=int(blue.sum()),hardShapeMask=False,threshold128=False,fiveLevelAlpha=False,oldGeometryLocked=False,energyPaintedByScript=False)))
        images.append(a)
    train=np.concatenate([a[:,:,:3][a[:,:,3]>=8] for a in images]);train=train[::max(1,len(train)//100000)];q=Image.fromarray(train.reshape(1,-1,3),'RGB').quantize(colors=256,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE);pal=np.unique(np.array(q.getpalette(),dtype=np.uint8).reshape(-1,3)[:256],axis=0)
    for n,(a,fr) in enumerate(zip(images,frames)):
        v=a[:,:,3]>0;p=a[:,:,:3][v].astype(int);mapped=[]
        for i in range(0,len(p),4096):d=((p[i:i+4096,None,:]-pal[None,:,:].astype(int))**2).sum(2);mapped.append(pal[d.argmin(1)])
        a[:,:,:3][v]=np.concatenate(mapped);a[~v]=0;box=Image.fromarray(a[:,:,3]).getbbox();marg=[box[0],box[1],256-box[2],256-box[3]];assert min(marg)>=2,(part,n,box)
        fr.update(bounds=list(box),margins=marg,rgbaSHA256=rgba(a),alphaDistinctValues=len(np.unique(a[:,:,3])),originSampleRGBA=a[origin[1],origin[0]].tolist())
        yy,xx=np.mgrid[:256,:256];hot=(a[:,:,0]>=230)&(a[:,:,1]>=200)&(a[:,:,2]>=225)&(a[:,:,3]>=128)
        if hot.any():
            coords=np.argwhere(hot);centre=[float(xx[hot].mean()),float(yy[hot].mean())];nearest=coords[np.argmin((coords[:,1]-centre[0])**2+(coords[:,0]-centre[1])**2)];hy,hx=map(int,nearest);fr['actualFeatures']=dict(paleCoreCentroid=centre,paleCoreOpaquePixels=int(hot.sum()),sampleCorePoint=[hx,hy],sampleCoreRGBA=a[hy,hx].tolist(),paleCoreBounds=list(Image.fromarray(hot.astype('uint8')*255).getbbox()))
        if part=='warning':
            fr['centreAlpha']=int(a[176,128,3]);fr['clearCentre']=fr['centreAlpha']==0
            fr['nativeSockets']={'targetGround':origin};fr['warningOnlyNoDamage']=True
        else:
            fr['groundBase']=origin;fr['groundBaseRole']='measured generated ground-contact centre/base, separate from outer bloom';fr['groundBaseRGBA']=a[origin[1],origin[0]].tolist()
            fr['nativeSockets']={'groundBase':origin}
            fr['groundBaseStatus']='actual luminous contact' if n<2 else 'measured receding ground-junction centre; faded late contact is not an opaque hitshape'
            point=fr['rawSemanticAnchor'];framecrop=im.crop(fr['rawCrop']);raw_sample=np.array(framecrop)[round(point[1]),round(point[0])];fr['rawGroundBaseRGBA']=raw_sample.tolist()
            fr['solidFragmentSamples']=[]
            for rx,ry in cfg.get('rawSolidFragmentSamples',[[],[],[],[]])[n]:
                tx,ty=fr['translation'];sx=round(rx*scale+tx);sy=round(ry*scale+ty)
                yy,xx=np.mgrid[:256,:256];near=(xx-sx)**2+(yy-sy)**2;solid=(a[:,:,3]>=224)&(a[:,:,0]<190)&(a[:,:,1]<110)&(a[:,:,2]<230)&(near<=14**2)
                assert solid.any(),(part,n,rx,ry,'no solid fragment body near guide')
                by,bx=np.unravel_index(np.where(solid,near,1e9).argmin(),near.shape)
                fr['solidFragmentSamples'].append(dict(rawGuidePoint=[rx,ry],guideNativePoint=[sx,sy],nativePoint=[int(bx),int(by)],nativeRGBA=a[by,bx].tolist(),guideDistanceNative=float(np.sqrt(near[by,bx])),measurement='nearest actual opaque deep-plum body sample within14native of the inspected fragment guide; per-frame source translation',role='solid deep-plum fragment body, soft neon rim is light not an ink contour'))
        Image.fromarray(a,'RGBA').save(OWN/'inspection'/(part+'-phase'+str(n)+'.png'))
    sheet=np.concatenate(images,axis=1);name='fx_legend_mage_meteor_'+part+'_4f.png';native=OWN/'native'/name;Image.fromarray(sheet,'RGBA').save(native)
    if cfg.get('approvedNativeSHA256'):assert sha(native)==cfg['approvedNativeSHA256'],'Head-approved warning bytes changed'
    records.append(dict(part=part,skillId='meteor',classId='mage',file=name,nativePath=rel(native),candidateIncomingPath=rel(native),sha256=sha(native),rgbaSHA256=rgba(sheet),cell=256,frameCount=4,size=[1024,256],frames=frames,origin=origin,drawScaleProposal=.8 if part=='warning' else .75,worldAnchorMode='target-world',blend='NORMAL',paletteCountRGB=len(np.unique(sheet[:,:,:3][sheet[:,:,3]>0],axis=0)),alphaDistinctValues=len(np.unique(sheet[:,:,3])),authoredPhases=4,HeadStyleReview=cfg.get('HeadStyleReview',dict(accepted=False,ownerApproved=False))))
    p=DOC/('n56-v2-ground-'+part+'-first-native.png');view=Image.new('RGBA',(2048,330),(20,16,29,255));d=ImageDraw.Draw(view)
    for n,a in enumerate(images):
        for k,kind in enumerate(['lair','grass']):tile=bg((256,256),kind);tile.alpha_composite(Image.fromarray(a,'RGBA'));view.alpha_composite(tile,(n*512+k*256,58))
        d.text((n*512+6,8),part+' '+str(n)+' / NORMAL lair | actual grass',font=font(18),fill='#f5dcf1');d.text((n*512+6,32),cfg['phases'][n],font=font(16),fill='#efd0ea')
    view.convert('RGB').save(p);previews.append(dict(path=rel(p),sha256=sha(p),size=list(view.size),part=part,staticOnly=True))
    refs=[dict(path=rel(REF),sha256=sha(REF),role='PRIMARY light/mood/graphic white-pink volume only; no actors/glyph/UI/scene copied')]
    if part=='warning':refs.insert(0,dict(path=rel(OWN/'raw/warning-inset-open.png'),sha256=sha(OWN/'raw/warning-inset-open.png'),role='edit target: new V2 borderless warning; strengthen graphic core without reusing old sharp geometry'))
    generation.append(dict(part=part,mode='built-in-image_gen',intent='new borderless light-volume design' if part=='impact' else 'targeted graphic-core/inset correction of new design',rawPath=rel(raw),rawSize=list(im.size),generatedAbsolutePath=str(GEN/cfg['generated']),originalSHA256=sha(raw),originalBytesPreserved=True,literalPrompt=(OWN/'prompts'/cfg['prompt']).read_text(encoding='utf-8-sig').strip(),promptPath=rel(OWN/'prompts'/cfg['prompt']),references=refs))
history=[]
for name,gp,pp,reason in [('warning-initial.png','exec-eb09c133-3fbf-4d3a-833f-a6fc5f57e877.png','warning.txt','Head rejected overly diffuse fog/weak cores and crowded gutters'),('warning-inset-open.png','exec-3137a78a-6b53-4e2a-bbb3-e33f7494dea5.png','warning-inset-open-edit.txt','inset/open-centre intermediate; graphic core strengthened in final edit')]:
    p=OWN/'raw'/name
    if p.exists():
        refs=[dict(path=rel(REF),sha256=sha(REF),role='PRIMARY light-style inspiration only')]
        if name=='warning-inset-open.png':refs.insert(0,dict(path=rel(OWN/'raw/warning-initial.png'),sha256=sha(OWN/'raw/warning-initial.png'),role='edit target: first V2 warning source, framing/hole/glow correction'))
        history.append(dict(rawPath=rel(p),generatedAbsolutePath=str(GEN/gp),originalSHA256=sha(p),originalBytesPreserved=sha(p)==sha(GEN/gp),literalPrompt=(OWN/'prompts'/pp).read_text(encoding='utf-8-sig').strip(),promptPath=rel(OWN/'prompts'/pp),references=refs,mode='built-in-image_gen',intent='generate' if name=='warning-initial.png' else 'edit',status=reason,active=False))
dump(OWN/'generation.json',dict(records=generation,history=history,activeSourceSheets=len(generation),activeAuthoredPhases=len(generation)*4,builtInOriginalCount=len(generation)+len(history),newSourceDesign=True,oldRawAlphaOrGeometryLocked=False,scriptEnergyPainting=False))
bindings=['art/source/n56/style-v2/brief.md','art/source/n56/style-v2/owner-latest.json','art/source/n56/style-v2/references/primary-owner-light-style.png','docs/art-previews/n54-legend-runtime.json','art/incoming/hero_mage_legendary_cast_6f.png','public/assets/tile_grass_a.png','art/source/n54/lair-ground/native/lair_tile_scorched_stone_a.png']+['art/incoming/fx_legend_mage_'+s+'_4f.png' for s in ['halo_ribbons','crystals','book','staff_flame']]
m=dict(task='N56-V2-GROUND',style='borderless graphic white-pink light volumes / magenta-violet localized bloom',expectedParts=['warning','impact'],availableParts=list(settings),sourceOnly=True,newCanonical=0,ownerPaletteSelected=False,PartBStarted=False,HeadStyleAccepted=all(r['HeadStyleReview'].get('accepted',False) for r in records) and len(records)==2,HeadStyleScope='Head direct message after opening actual saved native4 for each part; not owner approval or runtime acceptance',CodeAcknowledged=False,runtimeIntegrated=False,deployed=False,records=records,previews=previews,sourceReadOnlyBindings=[dict(path=p,sha256=sha(ROOT/p)) for p in bindings],NORMAL=True,continuousAlpha=True,producerVisualInspectionComplete=False)
dump(OWN/'manifest.json',m);dump(DOC/'n56-v2-ground.json',m)
print(json.dumps([dict(part=r['part'],alpha=r['alphaDistinctValues'],centreAlphas=[f.get('centreAlpha') for f in r['frames']],palette=r['paletteCountRGB']) for r in records]))
