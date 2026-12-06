"""Crop/normalize built-in authored FX and COMPOSE inspection proofs. Does not draw FX."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageChops
import json,hashlib,subprocess,math
from prepare import DETAILS,COMMON
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[4];OUT=ROOT/'docs/art-previews';PREFIX='n54-legend-skills-batch01'
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
def write(p,x):Path(p).write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
def rel(p):return Path(p).relative_to(ROOT).as_posix()
def bind(p):return {'path':rel(p),'sha256':sha(p)}
GENERATORS={
'warrior-broadslash-sweep':'exec-d61dce9f-aaf6-42e9-81b4-c85884bbf8de.png',
'warrior-broadslash-impact':'exec-65dd6e84-d80f-46e3-91e5-fed2dbc0502c.png',
'mage-magicbolt-charge':'exec-f1409663-6cff-4500-afe1-d5d5999b87c3.png',
'mage-magicbolt-projectile':'exec-398e4118-7959-4b68-9d21-1efc90fdd08a.png',
'mage-magicbolt-impact':'exec-73953e3d-168f-42a2-82cb-e43a5a4638a1.png'}
FIRST_GENERATORS=GENERATORS.copy()
GENERATORS['mage-magicbolt-charge']='exec-0b827a2c-a872-4a29-b4ce-4a6d39dfdcb0.png'
GENROOT=Path('C:/Users/Phanu/.codex/generated_images/01a241ca-b173-7430-a579-8d4c27132d7d')
def rawpath(key):return OWN/'raw'/f'{key}{"-clean" if key=="mage-magicbolt-charge" else ""}.png'
# Manually inspected in ORIGINAL quadrant coordinates, not copied body/N51 coordinates.
ANCHORS={
'warrior-broadslash-sweep':[[188,326]]*4,
'warrior-broadslash-impact':[[311,310],[310,309],[311,296],[312,301]],
'mage-magicbolt-charge':[[325,308],[313,309],[306,296],[307,295]],
'mage-magicbolt-projectile':[[456,310],[440,309],[455,300],[440,301]],
'mage-magicbolt-impact':[[311,308],[314,307],[312,305],[313,300]]}
ORIGINS={k:([77,133] if k.endswith('sweep') else [174,128] if k.endswith('projectile') else [128,128]) for k in GENERATORS}
PHASES={
'warrior-broadslash-sweep':['windup','opening','full-strike','torn-recovery'],
'warrior-broadslash-impact':['contact','burst','fragment-petals','dying-sparks'],
'mage-magicbolt-charge':['gather','condense','release-seed','residual'],
'mage-magicbolt-projectile':['upper-filament','forked-tail','lower-fan','hooked-ribbon'],
'mage-magicbolt-impact':['crystal-contact','crystal-expansion','fracture','dissipate']}
FONT=ImageFont.load_default(size=17);SMALL=ImageFont.load_default(size=14);TITLE=ImageFont.load_default(size=25)
normal=OWN/'inspection';normal.mkdir(exist_ok=True)
def fringe(v):
    r,g,b=v[:3]
    return (r>190 and g<65 and b<85) or (b>190 and r<65 and g<65)
def neutral_haze(v):return 0<v[3]<128 and max(v[:3])-min(v[:3])<50
CLASS_PALETTES={}
for cls in ['warrior','mage']:
    trainpixels=[]
    for key in GENERATORS:
        if not key.startswith(cls):continue
        small=Image.open(rawpath(key)).convert('RGBA').resize((512,512),Image.Resampling.BICUBIC)
        trainpixels.extend(v[:3] for v in small.get_flattened_data() if v[3]>=128 and not fringe(v))
    train=Image.new('RGB',(len(trainpixels),1));train.putdata(trainpixels)
    CLASS_PALETTES[cls]=train.quantize(colors=64,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
records=[];FX={}
for key in GENERATORS:
    raw=rawpath(key);gen=GENROOT/GENERATORS[key]
    assert sha(raw)==sha(gen),'Raw must remain generator-byte-exact'
    im=Image.open(raw).convert('RGBA');w,h=im.size;assert w%2==0 and h%2==0
    q=(w//2,h//2);scale=256/max(q);frames=[];info=[]
    for n in range(4):
        rect=[(n%2)*q[0],(n//2)*q[1],(n%2+1)*q[0],(n//2+1)*q[1]]
        crop=im.crop(rect);a=crop.getchannel('A');bbox=a.point(lambda v:255 if v>=32 else 0).getbbox()
        # Alpha-only technical cleanup. Preserve every high-alpha white/cream hot core.
        cp=list(crop.get_flattened_data());cleanup={'rawNonzeroAlpha':sum(v[3]>0 for v in cp),'alphaBelow32Cleared':sum(0<v[3]<32 for v in cp),'neutralHazeAlpha32to127Cleared':sum(32<=v[3]<128 and neutral_haze(v) for v in cp),'saturatedRedBlueRawPixelsAlpha32Plus':sum(v[3]>=32 and fringe(v) for v in cp),'saturatedRedBlueRawPixelsAlpha128Plus':sum(v[3]>=128 and fringe(v) for v in cp)}
        crop.putalpha(Image.frombytes('L',crop.size,bytes(v[3] if v[3]>=32 and not neutral_haze(v) else 0 for v in cp)))
        anchor=ANCHORS[key][n];origin=ORIGINS[key];dx=origin[0]-anchor[0]*scale;dy=origin[1]-anchor[1]*scale
        frame=crop.transform((256,256),Image.Transform.AFFINE,(1/scale,0,-dx/scale,0,1/scale,-dy/scale),resample=Image.Resampling.BICUBIC)
        frame.putalpha(frame.getchannel('A').point(lambda v:0 if v<32 else 64 if v<96 else 128 if v<160 else 192 if v<224 else 255))
        frames.append(frame);info.append({'index':n,'phase':PHASES[key][n],'rawCrop':rect,'rawVisibleBoundsAlpha32':bbox,'rawLocalSemanticAnchor':anchor,'nativeOrigin':origin,'commonRawToInspectionScale':scale,'translationOnlyToAlignMeasuredSocket':[dx,dy],'technicalCleanupCounts':cleanup})
    # ONE shared RGB64 palette across every source sheet of each class, not per frame/sheet.
    pal=CLASS_PALETTES['warrior' if key.startswith('warrior') else 'mage']
    ready=[]
    for f in frames:
        qf=f.convert('RGB').quantize(palette=pal,dither=Image.Dither.NONE).convert('RGBA');qf.putalpha(f.getchannel('A'))
        qf.putdata([v if v[3] else (0,0,0,0) for v in qf.get_flattened_data()]);ready.append(qf)
    sheet=Image.new('RGBA',(1024,256));union=set()
    for n,f in enumerate(ready):
        bounds=f.getbbox();assert bounds and min(bounds[0],bounds[1],256-bounds[2],256-bounds[3])>=2,(key,n,bounds)
        union.update(v[:3] for v in f.get_flattened_data() if v[3]);assert set(f.getchannel('A').get_flattened_data())<={0,64,128,192,255}
        info[n]['technicalCleanupCounts'].update({'RGBPaletteMappedNativePixels':sum(x[3]>0 and x[:3]!=y[:3] for x,y in zip(frames[n].get_flattened_data(),f.get_flattened_data())),'saturatedRedBlueNativePixelsRemapped':sum(x[3]>0 and fringe(x) and x[:3]!=y[:3] for x,y in zip(frames[n].get_flattened_data(),f.get_flattened_data())),'saturatedRedBlueNativePixelsRemaining':sum(v[3]>0 and fringe(v) for v in f.get_flattened_data())})
        assert info[n]['technicalCleanupCounts']['saturatedRedBlueNativePixelsRemaining']==0
        info[n].update({'bounds':bounds,'rgbaSha256':rgba(f),'opaqueOrSemitransparentPixels':sum(v>0 for v in f.getchannel('A').get_flattened_data()),'alphaValues':sorted(set(f.getchannel('A').get_flattened_data()))})
        sheet.paste(f,(n*256,0));f.save(normal/f'{key}-phase{n}.png')
    assert len(union)<=64;assert len({x['rgbaSha256'] for x in info})==4
    dest=normal/f'{key}_4f.png';sheet.save(dest);FX[key]=ready
    refs=[ROOT/'art/source/n54/owner-selected-legendary.png',ROOT/('art/incoming/hero_warrior_legendary_attack_6f.png' if key.startswith('warrior') else 'art/incoming/hero_mage_legendary_cast_6f.png')]
    promptpath=OWN/'prompts'/f'{key}{"-clean" if key=="mage-magicbolt-charge" else ""}.txt'
    if key=='mage-magicbolt-charge':refs=[OWN/'raw/mage-magicbolt-charge.png']
    records.append({'key':key,'skillId':'broadSlash' if key.startswith('warrior') else 'magicBolt','mode':'built-in image_gen targeted cleanup edit' if key=='mage-magicbolt-charge' else 'built-in image_gen','generatedAbsolutePath':str(gen),'originalSHA256':sha(gen),'raw':bind(raw),'rawSize':[w,h],'rawAlphaExtrema':im.getchannel('A').getextrema(),'promptFile':bind(promptpath),'literalPrompt':promptpath.read_text(encoding='utf-8').strip(),'references':[dict(bind(p),absolutePath=str(p),role='targeted edit input, preserve original four authored compositions; remove grey matte only' if key=='mage-magicbolt-charge' else 'owner-selected color/material only; no pixels reused' if i==0 else 'checked body and weapon palette/scale only; not painted into FX') for i,p in enumerate(refs)],'inspectionSheet':bind(dest),'inspectionCell':256,'inspectionDimensions':[1024,256],'paletteRGBCount':len(union),'paletteRGB':sorted(union),'sourceOnly':True,'canonicalDimensionsApproved':False,'frames':info,'socketStatus':'provisional virtual sweep pivot; Head/Code calibrates event geometry' if key.endswith('sweep') else 'manually measured generated FX semantic center, not collision geometry','blendProposal':'NORMAL color body; ADD only optional extracted hot light later, no ADD silhouette'})
classUnion={c:sorted({v[:3] for key,fs in FX.items() if key.startswith(c) for f in fs for v in f.get_flattened_data() if v[3]}) for c in ['warrior','mage']}
assert all(len(v)<=64 for v in classUnion.values())
historyRaw=OWN/'raw/mage-magicbolt-charge.png';historyGen=GENROOT/FIRST_GENERATORS['mage-magicbolt-charge'];assert sha(historyRaw)==sha(historyGen)
history={'key':'mage-magicbolt-charge','status':'rejected grey fog/matte; source history only, not active','generatedAbsolutePath':str(historyGen),'originalSHA256':sha(historyGen),'raw':bind(historyRaw),'rawSize':Image.open(historyRaw).size,'literalPrompt':(OWN/'prompts/mage-magicbolt-charge.txt').read_text(encoding='utf-8').strip(),'references':[dict(bind(ROOT/p),role=role) for p,role in [('art/source/n54/owner-selected-legendary.png','owner-selected color/material only'),('art/incoming/hero_mage_legendary_cast_6f.png','checked body color/material/scale only')]],'supersededBy':'mage-magicbolt-charge-clean.png'}
write(OWN/'generation.json',{'task':'N54-LSKILL-01','date':'2026-12-06','generatedActiveSourceSheets':5,'builtInCalls':6,'authoredActiveFXPhases':20,'newCanonical':0,'sharedWholeClassPalettes':classUnion,'cleanupPolicy':{'clearAlphaBelow':32,'neutralHazeOnlyBelowAlpha':128,'neutralRGBMaxMinusMinBelow':50,'highAlphaWhitesPreserved':True,'saturatedRedBluePaletteTrainingExcluded':True,'saturatedRedBlueDefinition':'R>190,G<65,B<85 OR B>190,R<65,G<65; remap through shared valid class64 palette, preserve authored alpha/silhouette'},'history':[history],'records':records})
grasspath=ROOT/'art/incoming/tile_town_grass_a.png';grass=Image.open(grasspath).convert('RGBA')
def background(size,grassOn=True):
    im=Image.new('RGBA',size,(23,20,35,255))
    if grassOn:
        tile=grass.resize((108,108),Image.Resampling.BILINEAR)
        for y in range(0,size[1],108):
            for x in range(0,size[0],108):im.alpha_composite(tile,(x,y))
        overlay=Image.new('RGBA',size,(7,10,20,72));im.alpha_composite(overlay)
    return im
# All20 authored phases each on dark AND real grass, without changing frame size.
contact=Image.new('RGBA',(2048,1580),(19,17,29,255));d=ImageDraw.Draw(contact)
d.text((18,12),'N54-LSKILL-01 | 5 SOURCE SHEETS / 20 AUTHORED FX PHASES | ART INSPECTION ONLY',font=TITLE,fill='#efd5a5')
for row,key in enumerate(FX):
    for n,f in enumerate(FX[key]):
        x=n*512;y=60+row*304
        for k in range(2):
            bg=background((256,256),bool(k));bg.alpha_composite(f);contact.alpha_composite(bg,(x+k*256,y+35))
        d.text((x+8,y+3),f'{key.replace("warrior-", "W ").replace("mage-", "M ")} / {n}: {PHASES[key][n]}',font=SMALL,fill='#e8d9ee')
contact.convert('RGB').save(OUT/f'{PREFIX}-phases.png')
inspection=[]
for n in range(4):
    c=Image.new('RGBA',(1600,365),(22,18,34,255));d=ImageDraw.Draw(c)
    d.text((16,8),'FOUR-PHASE ELEMENT INSPECTION | NOT GAMEPLAY EVENTS | 256px native FX + NORMAL alpha',font=FONT,fill='#ead6aa')
    for col,key in enumerate(FX):
        bg=background((320,288));bg.alpha_composite(FX[key][n],(32,16));c.alpha_composite(bg,(col*320,55))
        d.text((col*320+8,35),key.replace('warrior-','W ').replace('mage-','M '),font=SMALL,fill='#e0cfed')
        d.text((col*320+8,345),PHASES[key][n],font=SMALL,fill='#dbcaf0')
    inspection.append(c.convert('RGB'))
inspection[0].save(OUT/f'{PREFIX}-effects.gif',save_all=True,append_images=inspection[1:],duration=160,loop=0,disposal=2,optimize=False)
runtimepath=ROOT/'docs/art-previews/n54-legend-runtime.json';R=json.loads(runtimepath.read_text(encoding='utf-8'));MIN=json.loads((OUT/'n54-minions-runtime.json').read_text(encoding='utf-8'))
BODY={};bodyBindings=[]
for cls,state in [('warrior','attack'),('mage','cast')]:
    entry=R['classes'][cls]['states'][state];p=ROOT/entry['file'];assert sha(p)==entry['sha256'];im=Image.open(p).convert('RGBA')
    BODY[cls]=[im.crop((n*256,0,(n+1)*256,256)) for n in range(6)]
    bodyBindings.append(dict(bind(p),classId=cls,state=state,frameRGBA=[rgba(x) for x in BODY[cls]],rigFrames=entry['frames']))
foe=MIN['characters']['axe']['states']['idle'];foepath=ROOT/foe['file'];assert sha(foepath)==foe['sha256'];foeim=Image.open(foepath).convert('RGBA').crop((0,0,256,256))
CAMERA=1.6875;BODYSCREEN=.5*CAMERA;PROOFSCALE={'warrior-broadslash-sweep':.5,'warrior-broadslash-impact':.4,'mage-magicbolt-charge':.25,'mage-magicbolt-projectile':.4,'mage-magicbolt-impact':.4}
def draw_at(canvas,im,anchor,point,scale,flip=False):
    if flip:im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT);anchor=[im.width-anchor[0],anchor[1]]
    dst=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.BILINEAR)
    pos=[round(point[0]-anchor[0]*scale),round(point[1]-anchor[1]*scale)];canvas.alpha_composite(dst,tuple(pos))
    return {'point':list(point),'anchor':list(anchor),'drawScreenScale':scale,'topLeft':pos,'flipped':flip}
# Compose a visibly consistent contact point INSIDE the shared visible alpha of the
# released crescent and target. Art-layout check only, never a gameplay hitshape.
wm=R['classes']['warrior']['states']['attack']['frames'][2];wg=[380,600];wt=[570,600]
wgpoint=[wg[0]+(wm['grip'][0]-128)*BODYSCREEN,wg[1]+(wm['grip'][1]-192)*BODYSCREEN]
ma=Image.new('RGBA',(1920,1080));mb=ma.copy()
draw_at(ma,FX['warrior-broadslash-sweep'][2],ORIGINS['warrior-broadslash-sweep'],wgpoint,PROOFSCALE['warrior-broadslash-sweep']*CAMERA)
draw_at(mb,foeim,[128,224],wt,BODYSCREEN,True)
aa=ma.getchannel('A');ab=mb.getchannel('A');intersection=ImageChops.multiply(aa.point(lambda v:255 if v>=128 else 0),ab.point(lambda v:255 if v>=128 else 0))
box=intersection.getbbox();assert box,'Preview crescent must actually touch enemy silhouette'
points=[(x,y) for y in range(box[1],box[3]) for x in range(box[0],box[2]) if intersection.getpixel((x,y))]
cx=sum(p[0] for p in points)/len(points);cy=sum(p[1] for p in points)/len(points)
CONTACT=min(points,key=lambda p:(p[0]-cx)**2+(p[1]-cy)**2)
CONTACT_PROOF={'screenPoint':CONTACT,'intersectionBounds':box,'sharedOpaquePixels':len(points),'alphaThreshold':128,'calibratedAtWarriorAttackFrame':2,'sweepPhase':2,'targetGround':wt,'layoutOnlyNotGameplayCollision':True}
TIMELINE=[];proof=[]
for tick in range(12):
    canvas=background((1920,1080));d=ImageDraw.Draw(canvas)
    d.rectangle((0,0,1920,122),fill='#171322');d.text((32,20),'LEGENDARY SKILLS / SOURCE ART PROOF',font=TITLE,fill='#f1d49a')
    d.text((32,57),'broadSlash + magicBolt | real selected bodies: 150 native x0.5 x1.6875 = 126.56 screen px',font=FONT,fill='#d4c8de')
    d.text((32,87),'COMPOSITED ART, NOT GAMEPLAY CAPTURE | preview timing / scale proposals; no damage, balance or Code integration claims',font=FONT,fill='#c6b8d0')
    wf=min(tick//2,5);mf=min(tick//2,5);placements=[]
    grounds={'warrior':[380,600],'mage':[1130,600]};targets={'warrior':[570,600],'mage':[1540,600]}
    # Warning area stays visible: a technical outline marker, not a generated warning asset.
    d.ellipse((805,450,1015,550),outline='#bd7553',width=3);d.text((790,565),'CLEAR WARNING SPACE',font=SMALL,fill='#ffdbb5')
    for cls in ['warrior','mage']:
        g=grounds[cls];t=targets[cls]
        shadow=Image.new('RGBA',canvas.size);sd=ImageDraw.Draw(shadow);sd.ellipse((g[0]-43,g[1]-10,g[0]+43,g[1]+9),fill=(0,0,0,51));canvas.alpha_composite(shadow)
        draw_at(canvas,foeim,[128,224],t,BODYSCREEN,True)
    def fx(key,phase,point):
        if phase is None:return
        p=draw_at(canvas,FX[key][phase],ORIGINS[key],point,PROOFSCALE[key]*CAMERA)
        placements.append(dict(key=key,phase=phase,**p,occlusion='FX below hero body, above target body; no occlusion masks'))
    wRig=R['classes']['warrior']['states']['attack']['frames'][wf];mRig=R['classes']['mage']['states']['cast']['frames'][mf]
    def socket(cls,p):return [grounds[cls][0]+(p[0]-128)*BODYSCREEN,grounds[cls][1]+(p[1]-192)*BODYSCREEN]
    if tick<8:fx('warrior-broadslash-sweep',tick//2,socket('warrior',wRig['grip']))
    if tick>=4:fx('warrior-broadslash-impact',min((tick-4)//2,3),CONTACT)
    if tick<6:fx('mage-magicbolt-charge',[0,1,1,2,2,3][tick],socket('mage',mRig['emitter']))
    if 4<=tick<9:
        start=socket('mage',R['classes']['mage']['states']['cast']['frames'][2]['emitter']);end=[targets['mage'][0],targets['mage'][1]-55];u=(tick-4)/4
        fx('mage-magicbolt-projectile',(tick-4)%4,[start[0]+(end[0]-start[0])*u,start[1]+(end[1]-start[1])*u])
    if tick>=8:fx('mage-magicbolt-impact',tick-8,[targets['mage'][0],targets['mage'][1]-55])
    for cls,n in [('warrior',wf),('mage',mf)]:draw_at(canvas,BODY[cls][n],[128,192],grounds[cls],BODYSCREEN)
    d=ImageDraw.Draw(canvas);d.text((300,645),'WARRIOR / broadSlash',font=TITLE,fill='#f1d49a');d.text((1050,645),'MAGE / magicBolt',font=TITLE,fill='#ddbcfa')
    d.text((32,720),'5 original source sheets / 20 authored phases. Existing 8 outfit FX remain separate and are intentionally omitted here.',font=FONT,fill='#f3e6d1')
    d.text((32,752),'Source colors and five alpha levels inspected on real grass. Bodies, enemies, feet and warning space remain visible.',font=FONT,fill='#e1d7e7')
    d.text((32,784),'Mage charge uses actual FREE PALM emitter; staff gem center is a separate rig point. No shield added to Warrior.',font=FONT,fill='#e1d7e7')
    d.text((32,816),'Sword sweep attaches to actual per-frame grip; impact target placements and FX sizes are ART PROPOSALS, not hit rules.',font=FONT,fill='#e1d7e7')
    d.text((32,1010),f'ART timeline {tick+1}/12 | 100ms inspection tick | Code owns release timing, travel, damage, collision, cooldown and balance.',font=FONT,fill='#e0c9b4')
    TIMELINE.append({'index':tick,'inspectionDurationMs':100,'warriorBodyFrame':wf,'mageBodyFrame':mf,'actualWarriorRig':wRig,'actualMageRig':mRig,'placements':placements,'heroGroundScreen':grounds,'targetGroundScreen':targets,'decorativeWarningBoundsScreen':[805,450,1015,550]})
    proof.append(canvas.convert('RGB'))
proof[5].save(OUT/f'{PREFIX}-game-scale.png')
proof[0].save(OUT/f'{PREFIX}-game-scale.gif',save_all=True,append_images=proof[1:],duration=100,loop=0,disposal=2,optimize=False)
# Decode actual saved GIF frames; confirm complete opaque final proof, not merely source arrays.
decoded={}
for suffix,count in [('effects.gif',4),('game-scale.gif',12)]:
    p=OUT/f'{PREFIX}-{suffix}';im=Image.open(p);assert im.n_frames==count;dur=[]
    for n in range(count):im.seek(n);assert im.convert('RGBA').getchannel('A').getextrema()==(255,255);dur.append(im.info.get('duration'))
    decoded[suffix]={'frames':im.n_frames,'durationsMs':dur,'size':im.size,'sha256':sha(p)}
    tiles=Image.new('RGB',(1600,1460) if count==4 else (1920,1440),(20,18,30))
    for n in range(count):
        im.seek(n);f=im.convert('RGB');f=f if count==4 else f.resize((640,360),Image.Resampling.BILINEAR)
        tiles.paste(f,(0,n*365) if count==4 else ((n%3)*640,(n//3)*360))
    tiles.save(OUT/f'{PREFIX}-{suffix.replace(".gif", "")}-decoded.png')
report={'task':'N54-LSKILL-01','scope':'source development of broadSlash and magicBolt, not all18skills','createdSourceSheets':5,'authoredFXPhases':20,'newCanonicalAssets':0,'HeadAccepted':False,'CodeAcknowledged':False,'runtimeIntegrated':False,'gameplayCapture':False,'pipeline':'technical crop / common per-asset scale / measured socket translation / alpha32 cleanup / five alpha levels / RGB64 shared across each four-phase sheet. No scripted painted effect or image repetition.','generation':bind(OWN/'generation.json'),'builder':bind(Path(__file__)),'sourceReadOnlyBindings':[bind(runtimepath),bind(OUT/'n54-minions-runtime.json'),bind(ROOT/'art/source/n54/owner-selected-legendary.png'),bind(grasspath),bind(foepath)],'bodyBindings':bodyBindings,'preview':{'camera':CAMERA,'heroDrawScale':.5,'heroBodyNative':150,'heroBodyScreen':126.5625,'bodyCell':256,'groundOrigin':[128,192],'filter':'BILINEAR per runtime smoothPixelArt; no actor pixels regenerated','sourceFXInspectionCell':256,'sourceFXDimensionsFinal':False,'FXDrawScaleProposals':PROOFSCALE,'blend':'NORMAL for these source proofs; optional ADD hot cores must be separated later','fourPhaseInspectionMs':160,'compositeTimeline':TIMELINE,'actualDecodedGIFs':decoded},'proposedEvents':{'broadSlash':{'sweep':'actual attack grip; anticipation/release geometry to be confirmed by Head/Code','impact':'actual Code collision event target point, not sprite bounds'},'magicBolt':{'charge':'cast rig actual free palm emitter; NOT staff gem','projectile':'spawn from actual release palm, Code owns travel/lifetime','impact':'Code target contact event, separate from flight'}},'knownLimits':['Source only, no incoming/registry/runtime changes or balance statistics.','Virtual sword-sweep origin and per-effect scale are art proposals; Head/Code must calibrate range/event contract.','Effects inspection GIF shows four phases independently; composited twelve-tick timeline is illustrative, not runtime timing.','No combined18skill performance or playtest claim; remaining16skills not produced by this batch.','Original generated low-alpha haze/noise is kept raw; preview maps alpha<32 to0 and quantizes to five levels.','Physical actor/body and weapon PNG bytes are unchanged.'],'records':[{k:r[k] for k in ['key','skillId','raw','inspectionSheet','inspectionCell','paletteRGBCount','frames']} for r in records]}
report['preview']['visualContactLayoutCheck']=CONTACT_PROOF
report['preview']['sharedWholeClassPaletteCounts']={k:len(v) for k,v in classUnion.items()}
report['pipeline']='Technical crop, common per-asset scale, measured socket translation, alpha<32 cleanup and low-alpha neutral matte removal; one RGB64 palette per whole class; five alpha levels. No scripted painted effect or repeated source drawing.'
report['knownLimits'].append('Grey-matte charge original rejected and kept byte-exact; active charge is a targeted built-in cleanup edit, also stored byte-exact. Six built-in calls / five active source sheets.')
write(OUT/f'{PREFIX}.json',report)
print(json.dumps({'source':5,'phases':20,'canonical':0,'decoded':decoded,'outputPrefix':str(OUT/PREFIX)}))
