from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,hashlib,random
ROOT=Path(__file__).resolve().parents[5];OWN=Path(__file__).resolve().parent;DOC=ROOT/'docs/art-previews';m=json.loads((OWN/'manifest.json').read_text(encoding='utf8'))
font=lambda n:ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf',n)
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rel(p):return Path(p).relative_to(ROOT).as_posix()
grass=Image.open(OWN/'references/shared-grass-a.png').convert('RGBA');stonePath=OWN/'references/shared-cobble-a.png' if (OWN/'references/shared-cobble-a.png').exists() else ROOT/'art/incoming/tile_town_cobble_warm_a.png';stone=Image.open(stonePath).convert('RGBA').resize((128,128),Image.Resampling.NEAREST)
strips={r['id']:Image.open(ROOT/r['nativePath']).convert('RGBA') for r in m['records'] if r['id'] in ['fringe_a','fringe_b','fringe_c']};keys=list(strips)
rec={r['id']:r for r in m['records']};phasePlacements=[];grassArray=np.array(grass);grassBArray=np.array(Image.open(OWN/'references/shared-grass-b.png').convert('RGBA'));palette=np.array(json.loads((OWN/'references/shared-grass-palette.json').read_text(encoding='utf8'))['RGB'],dtype=int)
MATERIAL=dict(seed=0,phaseNative=[0,0],useBoth=False)
def sampleGrassMaterialWorld(wx,wy):
    # Proof callback chooses from approved actual a/b pixels by the same descriptor as
    # the demo field. Production must pass its own REAL field selector/seed/phase.
    gx=np.floor(np.asarray(wx)*2).astype(np.int64)+MATERIAL['phaseNative'][0];gy=np.floor(np.asarray(wy)*2).astype(np.int64)+MATERIAL['phaseNative'][1];tx=np.floor_divide(gx,128);ty=np.floor_divide(gy,128);choose=((tx*73856093)^(ty*19349663)^MATERIAL['seed'])&1 if MATERIAL['useBoth'] else np.zeros_like(gx)
    return np.where(choose[...,None]>0,grassBArray[gy%128,gx%128],grassArray[gy%128,gx%128])
def put_phase(dst,key,position,rotation=0):
    r=rec[key];pm=r['placementMaterial'];static=np.array(Image.open(ROOT/r['nativePath']).convert('RGBA'));leaf=np.array(Image.open(ROOT/pm['plainGeneratedLeafSource']).convert('RGBA'));weight=np.array(Image.open(ROOT/pm['innerBandWeightMask']).convert('L')).astype(float)/255
    n=(rotation//90)%4;static=np.rot90(static,n).copy();leaf=np.rot90(leaf,n).copy();weight=np.rot90(weight,n).copy();h,w=weight.shape;yy,xx=np.mgrid[:h,:w];tile=sampleGrassMaterialWorld((xx+position[0])/2,(yy+position[1])/2)
    out=static.copy();visible=out[:,:,3]>0;active=visible&(weight>0);mixed=np.rint(leaf[:,:,:3]*(1-weight[:,:,None])+tile[:,:,:3]*weight[:,:,None]).astype(int);px=mixed[active];mapped=[]
    for st in range(0,len(px),4096):d=((px[st:st+4096,None,:]-palette[None,:,:])**2).sum(2);mapped.append(palette[d.argmin(1)].astype(np.uint8))
    if len(px):out[:,:,:3][active]=np.concatenate(mapped)
    changed=np.any(out[:,:,:3]!=static[:,:,:3],axis=2);assert not (changed&~active).any() and np.array_equal(out[:,:,3],static[:,:,3]);dst.alpha_composite(Image.fromarray(out,'RGBA'),position)
    phasePlacements.append(dict(id=key,nativePosition=list(position),rotationCCWDegrees=rotation,staticNativeSHA256=r['nativeSHA256'],leafSourceSHA256=pm['plainGeneratedLeafSHA256'],innerBandMaskSHA256=pm['innerBandMaskSHA256'],actualWorldMaterial=dict(callback='sampleGrassMaterialWorld(wx,wy)',seed=MATERIAL['seed'],phaseNative=MATERIAL['phaseNative'].copy(),usesBothGrassAB=MATERIAL['useBoth'],virtualGrassEvenOnStone=True,currentFloorRGBNeverSampled=True),changedRGBPixelsInsideBand=int(changed.sum()),alphaDifferingPixels=0,frontRGBDifferingPixelsWhereMaskZero=0,conditionalMaterialMappingApplied=True))
def ground(size,line):
    o=Image.new('RGBA',size)
    for y in range(0,size[1],128):
        for x in range(0,size[0],128):o.alpha_composite(stone,(x,y))
    g=Image.new('RGBA',(size[0],line))
    for y in range(0,line,128):
        for x in range(0,size[0],128):g.alpha_composite(grass,(x,y))
    o.alpha_composite(g,(0,0));return o
previews=[]
def save(name,im,**data):
    p=DOC/('town-v5-r2-grass-'+name+'.png');im.convert('RGB').save(p);previews.append(dict(path=rel(p),sha256=sha(p),size=list(im.size),**data))
atlas=Image.new('RGBA',(1024,590),(25,29,33,255));d=ImageDraw.Draw(atlas);d.text((18,9),'GRASS FRINGES / native256x80 / generated leaves + shared grass inside band',font=font(24),fill='white')
for row,k in enumerate(keys):
    tile=ground((768,150),32)
    for n in range(3):tile.alpha_composite(strips[k],(n*256,32))
    atlas.alpha_composite(tile,(240,58+row*172));d.text((12,95+row*172),k,font=font(22),fill='#d9e9c8')
save('fringes-native',atlas,native1x=True)
allpairs=Image.new('RGBA',(1536,510),(25,29,33,255));d=ImageDraw.Draw(allpairs);d.text((18,9),'ALL NINE ORDERED END JOINS / native1x / actual W2 shared grass + new cobble',font=font(25),fill='white')
for iy,left in enumerate(keys):
    for ix,right in enumerate(keys):
        q=ground((512,144),32);q.alpha_composite(strips[left],(0,32));q.alpha_composite(strips[right],(256,32));allpairs.alpha_composite(q,(ix*512,70+iy*144));d.text((ix*512+8,46+iy*144),left+' + '+right,font=font(16),fill='white')
save('all-nine-joins',allpairs,native1x=True,orderedPairs=9)
seeds=[2701,5707,9109];rnd=Image.new('RGBA',(2304,510),(25,29,33,255));rd=ImageDraw.Draw(rnd);arrangements=[]
for si,seed in enumerate(seeds):
    rng=random.Random(seed);rows=[]
    for row in range(3):
        choices=[rng.choice(keys) for _ in range(3)];rows.append(choices);q=ground((768,144),32)
        for col,k in enumerate(choices):q.alpha_composite(strips[k],(col*256,32))
        rnd.alpha_composite(q,(si*768,62+row*144))
    rd.text((si*768+16,14),'seed'+str(seed)+' / three separate 3-strip native boundaries',font=font(22),fill='white');arrangements.append(dict(seed=seed,rows=rows))
save('random-three-seeds',rnd,native1x=True,arrangements=arrangements,verticalFringeTilingNotClaimed=True)
rot=Image.new('RGBA',(1280,1020),(25,29,33,255));d=ImageDraw.Draw(rot);d.text((18,9),'OVERHEAD ROTATION CHECK / 0,90,180,270 degrees / native scale, no directional shadow',font=font(24),fill='white')
for row,k in enumerate(keys):
    q=ground((256,160),40);q.alpha_composite(strips[k],(0,40))
    for col,deg in enumerate([0,90,180,270]):
        t=q.rotate(deg,expand=True,resample=Image.Resampling.NEAREST);x=col*320+(320-t.width)//2;y=65+row*310+(280-t.height)//2;rot.alpha_composite(t,(x,y));d.text((col*320+8,48+row*310),k+' '+str(deg)+'deg',font=font(17),fill='white')
save('rotate90',rot,native1x=True,angles=[0,90,180,270])
CAM=1.6875;SC=.5*CAM;view=Image.new('RGBA',(1920,1080));gt=grass.resize((108,108),Image.Resampling.BILINEAR);st=stone.resize((108,108),Image.Resampling.BILINEAR)
for y in range(0,1080,108):
    for x in range(0,1920,108):view.alpha_composite(gt if y<540 else st,(x,y))
rng=random.Random(27111);placements=[]
for i,x in enumerate(range(0,1920,216)):
    k=rng.choice(keys);q=strips[k].resize((216,round(80*SC)),Image.Resampling.BILINEAR);view.alpha_composite(q,(x,540));placements.append(dict(id=k,screen=[x,540],drawScaleWorld=.5,camera=CAM))
actorpath=ROOT/'art/incoming/hero_mage_default_idle_2f.png';actorSource=Image.open(actorpath).convert('RGBA').crop((0,0,192,192));actor=actorSource.resize((162,162),Image.Resampling.BILINEAR);view.alpha_composite(actor,(round(960-96*SC),round(725-169*SC)));vd=ImageDraw.Draw(view);vd.rectangle((0,0,1920,100),fill=(25,29,33,255));vd.text((24,12),'GRASS-EDGE MATERIAL PROOF / actual W2 new grass + new cobble + fringe variants',font=font(28),fill='white');vd.text((24,55),'Actual Mage nominal body150 x0.5 x1.6875 =126.56screenpx. Source composition only; deputy owns final town views.',font=font(21),fill='#dbe6d1')
save('game-scale',view,placements=placements,actor=dict(path=rel(actorpath),sha256=sha(actorpath),camera=CAM,bodyDrawScale=.5,nominalBodyScreen=126.5625),layoutOrRuntimeClaim=False)
extras=[r for r in m['records'] if r['id'] not in keys]
if extras:
    atlas=Image.new('RGBA',(1440,700),(25,29,33,255));ad=ImageDraw.Draw(atlas);ad.text((16,10),'ROUND CORNERS + QUARTER BAND / NATIVE1x / opaque grass mask from new originals',font=font(27),fill='white')
    for col,r in enumerate(extras):
        im=Image.open(ROOT/r['nativePath']).convert('RGBA');w,h=im.size
        for row in range(2):
            panel=ground((400,280),0)
            if row==1:
                # Background zone only, not asset alpha: demonstrate continuous lawn interior.
                for y in range(0,280,128):
                    for x in range(0,400,128):panel.alpha_composite(grass,(x,y))
            if row==0:panel.alpha_composite(im,(40,12))
            else:put_phase(panel,r['id'],(40,12))
            atlas.alpha_composite(panel,(col*480+30,90+row*300));ad.text((col*480+30,60+row*300),r['id']+' / '+('raw static on cobble' if row==0 else 'phase-aware inner band'),font=font(21),fill='white')
    save('corners-curve-native',atlas,native1x=True,componentOnly=True)
    rr=Image.new('RGBA',(1280,1020),(25,29,33,255));rd=ImageDraw.Draw(rr);rd.text((16,10),'CORNER/BAND ROTATION / NATIVE1x / measured orientations in manifest',font=font(26),fill='white')
    for row,r in enumerate(extras):
        im=Image.open(ROOT/r['nativePath']).convert('RGBA')
        for col,deg in enumerate([0,90,180,270]):
            p=ground((280,280),0);q=im.rotate(deg,expand=True,resample=Image.Resampling.NEAREST);put_phase(p,r['id'],((280-q.width)//2,(280-q.height)//2),deg);rr.alpha_composite(p,(col*320+20,row*310+75));rd.text((col*320+12,row*310+48),r['id']+' '+str(deg)+'deg',font=font(17),fill='white')
    save('corners-rotate90',rr,native1x=True,angles=[0,90,180,270])
    curve=next((Image.open(ROOT/r['nativePath']).convert('RGBA') for r in extras if r['id']=='curve'),None)
    if curve:
        size=768;cx=256;cy=256;inner=176;yy,xx=np.mgrid[:size,:size];mask=((yy<cy)&(xx<cx+inner))|((xx<cx)&(yy<cy+inner))|((xx>=cx)&(yy>=cy)&((xx-cx)**2+(yy-cy)**2<=inner**2))
        stoneA=np.array(ground((size,size),0));grassA=sampleGrassMaterialWorld(xx/2,yy/2);stoneA[mask]=grassA[mask];p=Image.fromarray(stoneA,'RGBA')
        for x in [cx-512,cx-256]:put_phase(p,'fringe_a',(x,cy+inner))
        vertical=strips['fringe_b'].rotate(90,expand=True,resample=Image.Resampling.NEAREST)
        for y in [cy-512,cy-256]:put_phase(p,'fringe_b',(cx+inner,y),90)
        put_phase(p,'curve',(cx,cy));d=ImageDraw.Draw(p);d.rectangle((0,0,768,60),fill=(25,29,33,255));d.text((16,12),'NATIVE ROUND-ZONE / PHASE-AWARE INNER BAND',font=font(23),fill='white');d.text((16,42),'background radius88world; alpha/front unchanged; actual new grass world phase sampled inside only',font=font(14),fill='#dbe6d1')
        save('curve-with-strip-joins',p,native1x=True,backgroundZoneRadiusWorld=88,decorativeOverlayNominalOuterRadiusWorld=128,exactCornerCapRGBAJoinNotClaimed=True,grassShapeBackgroundOnly=True,conditionalInnerBandWorldTileMapping=True)
        cases=[dict(rotation=0,phaseNative=[0,0],seed=0,useBoth=False),dict(rotation=90,phaseNative=[37,55],seed=901,useBoth=True),dict(rotation=180,phaseNative=[91,13],seed=655,useBoth=True),dict(rotation=270,phaseNative=[9,103],seed=1321,useBoth=True)]
        counter=Image.new('RGBA',(1536,1600),(25,29,33,255));cd=ImageDraw.Draw(counter);cd.text((16,10),'DIFFERENT FIELD PHASE/SEED + ROTATION / INNER MATERIAL CALLBACK ONLY',font=font(27),fill='white')
        baseplacements=[('fringe_a',(cx-512,cy+inner),0),('fringe_a',(cx-256,cy+inner),0),('fringe_b',(cx+inner,cy-512),90),('fringe_b',(cx+inner,cy-256),90),('curve',(cx,cy),0)]
        for caseIndex,cfg in enumerate(cases):
            MATERIAL.update(seed=cfg['seed'],phaseNative=cfg['phaseNative'],useBoth=cfg['useBoth']);rotation=cfg['rotation'];n=rotation//90;rotmask=np.rot90(mask,n);stoneA=np.array(ground((size,size),0));field=sampleGrassMaterialWorld(xx/2,yy/2);stoneA[rotmask]=field[rotmask];canvas=Image.fromarray(stoneA,'RGBA')
            for key,position,oldrot in baseplacements:
                sw,sh=rec[key]['grid'];oldw,oldh=(sh,sw) if oldrot%180 else (sw,sh);x,y=position
                if n==1:newpos=(y,size-(x+oldw))
                elif n==2:newpos=(size-(x+oldw),size-(y+oldh))
                elif n==3:newpos=(size-(y+oldh),x)
                else:newpos=(x,y)
                put_phase(canvas,key,newpos,(oldrot+rotation)%360)
            d=ImageDraw.Draw(canvas);d.rectangle((0,0,768,55),fill=(25,29,33,255));d.text((12,8),str(rotation)+'deg / phase'+str(cfg['phaseNative'])+' / seed'+str(cfg['seed']),font=font(22),fill='white');d.text((12,35),'actual field callback selects A/B, no stone RGB; alpha/front preserved',font=font(16),fill='#dbe6d1');counter.alpha_composite(canvas,((caseIndex%2)*768,64+(caseIndex//2)*768))
        save('phase-rotation-counterproof',counter,native1x=True,cases=cases,productionSelectorNotInvented=True,geometryAndBackgroundFieldRotatedTogether=True)
        MATERIAL.update(seed=0,phaseNative=[0,0],useBoth=False)
m['proofFloorBindings']=[dict(path=rel(OWN/'references'/name),sha256=sha(OWN/'references'/name)) for name in ['shared-grass-a.png','shared-grass-b.png']]+[dict(path=rel(stonePath),sha256=sha(stonePath))]
m['conditionalWorldTilePhaseProofPlacements']=phasePlacements
m['previews']=previews;m['producerVisualInspectionComplete']=False
(OWN/'manifest.json').write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n');(DOC/'town-v5-r2-grass-manifest.json').write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
print(json.dumps([p['path'] for p in previews]))
