"""Normalize image_gen sheets only. Never draws fire, smoke or ice geometry."""
from PIL import Image, ImageChops
import json, hashlib, pathlib, sys, math
ROOT=pathlib.Path('.')
SOURCE=pathlib.Path(sys.argv[1])
only=sys.argv[2] if len(sys.argv)>2 else None
previousPath=ROOT/'docs/art-previews/n52-mage-vfx.json'
previous=json.loads(previousPath.read_text(encoding='utf-8')) if only and previousPath.exists() else None
previousAssets={a['file']:a for a in previous['assets']} if previous else {}
plan=json.loads((ROOT/'art/source/n52b-generation.json').read_text(encoding='utf-8'))
for extra in sorted((ROOT/'art/source').glob('n52b-generation-g*.json')):
    plan['assets'].extend(json.loads(extra.read_text(encoding='utf-8'))['assets'])
ALPHA=(0,64,128,192,255)
def digest(path): return hashlib.sha256(path.read_bytes()).hexdigest()
assets=[]
overrides={}
for overridePath in [ROOT/'art/source/n52c-overrides.json',ROOT/'art/source/n52d-overrides.json']:
    if overridePath.exists():
        overrides.update({a['file']:a for a in json.loads(overridePath.read_text(encoding='utf-8'))['assets']})
for spec in plan['assets']:
    if spec['file'] in overrides:
        approved=overrides[spec['file']]
        assert digest(ROOT/approved['path'])==approved['sha256'], 'Fixed asset changed: rerun its N52c/N52d recipe, never restore rejected generation'
        assets.append(approved)
        continue
    if only and spec['file']!=only:
        assets.append(previousAssets[spec['file']])
        continue
    rawpath=SOURCE/spec['source']
    if not rawpath.exists(): raise FileNotFoundError(rawpath)
    raw=Image.open(rawpath).convert('RGBA')
    cols,rows=spec['layout']; cell=spec['cell']; count=spec['frames']; crops=[]
    for k in range(count):
        x,y=k%cols,k//cols
        rect=(round(x*raw.width/cols),round(y*raw.height/rows),round((x+1)*raw.width/cols),round((y+1)*raw.height/rows))
        crops.append(raw.crop(rect))
    # Use the same crop window for every frame; a moving glint must not make the sprite resize/jitter.
    if 'aura' in spec['file'] or spec.get('preserveCell'):
        union=(0,0,crops[0].width,crops[0].height)
    else:
        boxes=[p.getchannel('A').point(lambda a:255 if a>=48 else 0).getbbox() for p in crops]
        valid=[b for b in boxes if b]
        union=(min(b[0] for b in valid),min(b[1] for b in valid),max(b[2] for b in valid),max(b[3] for b in valid))
    fit=spec['fit']; factor=min(fit[0]/(union[2]-union[0]),fit[1]/(union[3]-union[1]))
    size=(max(1,round((union[2]-union[0])*factor)),max(1,round((union[3]-union[1])*factor)))
    frames=[]; nativeMeta=[]
    for k,p in enumerate(crops):
        p=p.crop(union).resize(size,Image.Resampling.BOX)
        offset=spec.get('nativeOffset',[0,0])
        out=Image.new('RGBA',(cell,cell));out.paste(p,((cell-size[0])//2+offset[0],(cell-size[1])//2+offset[1]))
        pix=out.load()
        for y in range(cell):
            for x in range(cell):
                r,g,b,a=pix[x,y]
                a*=spec.get('alphaEnvelope',[1]*count)[k]
                a=min(a,spec.get('alphaCeiling',255),spec.get('alphaCeilings',[255]*count)[k])
                if spec.get('heatGlow') and not(g>220 and b>130):
                    # ADD over green meadow needs red-biased warm RGB; source texture/alpha footprint unchanged.
                    a=min(a,128);r,g,b=255,round(20+g/255*90),round(b/255*16)
                # Clean near-zero generation haze and snap alpha without making an opaque sticker.
                a=min(ALPHA,key=lambda v:abs(v-a))
                if spec['kind']=='solid' and spec['element']=='ice' and a>=192:
                    # Clear glass facets: white rims remain255, blue refraction body192/128.
                    if min(r,g,b)<145 and b>r+24: a=192 if max(r,g,b)>150 else 128
                edge=min(x,y,cell-1-x,cell-1-y)
                if edge<2:a=0
                elif edge<4:a=min(ALPHA,key=lambda v:abs(v-a*(edge-1)/3))
                pix[x,y]=(r,g,b,a) if a else (0,0,0,0)
        for rect in spec.get('alphaCleanupRects',{}).get(str(k),[]):out.paste((0,0,0,0),tuple(rect))
        frames.append(out)
    # One common64-color median-cut palette over all visible frames; no hue ramps flattened to3tones.
    sheet=Image.new('RGBA',(cell*count,cell))
    for k,f in enumerate(frames):sheet.paste(f,(k*cell,0))
    alpha=sheet.getchannel('A'); rgb=sheet.convert('RGB')
    quant=rgb.quantize(colors=64,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE).convert('RGB')
    sheet=quant.convert('RGBA');sheet.putalpha(alpha)
    pixels=sheet.load()
    for y in range(cell):
        for x in range(cell*count):
            if pixels[x,y][3]==0:pixels[x,y]=(0,0,0,0)
    outpath=ROOT/'art/incoming'/spec['file'];sheet.save(outpath)
    colors=sorted(set(p[:3] for p in sheet.getdata() if p[3]));alphas=sorted(set(p[3] for p in sheet.getdata()))
    assert len(colors)<=64 and set(alphas)<=set(ALPHA)
    for k in range(count):
        f=sheet.crop((k*cell,0,(k+1)*cell,cell));box=f.getbbox()
        nativeMeta.append(dict(index=k,bounds=box,rgbaSha256=hashlib.sha256(f.tobytes()).hexdigest(),opaquePixels=sum(p[3]>0 for p in f.getdata())))
    if count>1:assert len(set(m['rgbaSha256'] for m in nativeMeta))==count, spec['file']+' repeated frame'
    assets.append(dict(file=spec['file'],path=outpath.as_posix(),grid=[cell*count,cell],size=[cell*count,cell],scale=1,cell=cell,frameCount=count,frames=nativeMeta,colors=len(colors),alphaSteps=alphas,kind=spec['kind'],element=spec['element'],peakFrame=spec['peakFrame'],sha256=digest(outpath),provenance=dict(tool='built-in image_gen',sourceFilename=spec['source'],sourceSha256=digest(rawpath),sourceSize=list(raw.size),layout=spec['layout'],commonCrop=union,fitBox=fit,prompt=spec['prompt'],normalization='common frame crop; BOX native resample; transparent border;64RGB median-cut common palette; alpha snapped0/64/128/192/255; blue clear-glass body opacity normalized192/128; no geometry drawn')))
    if spec.get('editPrompt'):
        assets[-1]['provenance']['editPrompt']=spec['editPrompt']
        assets[-1]['provenance']['discardedOpaqueDraft']=dict(filename=spec['discardedOpaqueDraft'],sha256=digest(SOURCE/spec['discardedOpaqueDraft']),reason=spec.get('discardReason','White rectangular matte found in actual additive GIF; corrected by built-in image_gen before handoff'))
    if spec.get('alphaEnvelope'):assets[-1]['provenance']['alphaEnvelope']=spec['alphaEnvelope']
    if spec.get('alphaCeiling'):assets[-1]['provenance']['alphaCeiling']=spec['alphaCeiling']
    if spec.get('alphaCeilings'):assets[-1]['provenance']['alphaCeilings']=spec['alphaCeilings']
    if spec.get('preserveCell'):assets[-1]['provenance']['preserveCell']=True
    if spec.get('nativeOffset'):assets[-1]['provenance']['nativeOffset']=spec['nativeOffset']
    if spec.get('groundOrigin'):assets[-1]['provenance']['normalizedGroundOrigin']=spec['groundOrigin']
    if spec.get('heatGlow'):assets[-1]['provenance']['heatGlowAlpha']='source whiteyellow core capped192; warm body128 and original low-alpha edge64, preserving authored texture; no opaque light disk';assets[-1]['provenance']['heatGlowRgb']='only source bodyRGB normalized red255/G20-110/B0-16 to keep warm light over meadow ADD; whiteyellow core RGB preserved; no geometry drawn'
    if spec.get('alphaCleanupRects'):assets[-1]['provenance']['alphaCleanupRects']=dict(rectangles=spec['alphaCleanupRects'],reason='Remove disconnected thin grey spill from adjacent raw-layout row; main fire bodies begin below native row32 and are untouched')
manifest=dict(task='N52b',date='2026-12-05',complete=len(assets)==25,frostCastComplete=len(assets)>=16,expectedFiles=25,generatedFiles=len(assets),countDiscrepancy=plan['countDiscrepancy'],source='art/source/n52b-normalize.py',assets=assets,referencePolicy=plan['referencePolicy'],preview=dict(status=f'{len(assets)}/25 partial handoff; only available generated textures rendered'),validation=dict(pipeline='pending',visual='pending'))
if previous:manifest['preview']=previous['preview'];manifest['preview']['status']='pending changed light preview refresh; other render contracts preserved'
if overrides:manifest['ownerReview']=dict(task='N52c-FIRE-R2',status='owner approved frost set with fixes; halo+aura pass unchanged; lead verified fire R2 and published7d8e769/8609675; no Claude R2 acceptance claimed',fixedFiles=list(overrides),fireFirst3='fullRGBA identical to owner-approved first three frames; review49dd790 authorizes changing frames4-6',blend='fireburst body NORMAL plus separate central core ADD; frost light stays ADD')
if overrides and (ROOT/'art/source/n52b-fire-rim-cleanup.json').exists():
    manifest['ownerReview'].update(task='N52b final',status='Claude accepted R2 in16e6bee and requested first3 warmorange rim cleanup with fire9; owner approved fire5 in5017208; final4 and rim pending lead/Claude review',fireFirst3='partial brown halo RGB warmed per16e6bee; original alpha, opaque flare/ray pixels and geometry unchanged',fireFrames4to12='fullRGBA identical to published R2')
(ROOT/'docs/art-previews/n52-mage-vfx.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps([dict(file=a['file'],cell=a['cell'],frames=a['frameCount'],colors=a['colors'],alpha=a['alphaSteps']) for a in assets],indent=2))
