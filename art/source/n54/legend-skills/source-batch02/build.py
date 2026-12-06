"""Technical normalization and art compositor only. All energy shapes come from image_gen."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageChops
import json,hashlib
from prepare import COMMON,DETAILS
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[4];OUT=ROOT/'docs/art-previews';PREFIX='n54-legend-skills-batch02';INS=OWN/'inspection';INS.mkdir(exist_ok=True)
GENROOT=Path('C:/Users/Phanu/.codex/generated_images/01a241ca-b173-7430-a579-8d4c27132d7d')
GEN={
'warrior-whirlslash-loop':'exec-a35cd8b3-da41-4f87-a82d-f6642efd8330.png',
'warrior-whirlslash-hit':'exec-c688f4e5-84ee-4df4-b819-e02fa5674bdc.png',
'mage-fireball-charge':'exec-b71a7653-6f66-4afc-8e93-cc37a33e6d06.png',
'mage-fireball-flight':'exec-a02bff5e-590f-4f2f-96ea-7c65c7ac003e.png',
'mage-fireball-explosion':'exec-46cff6c6-a679-4df3-b356-0adeee797f17.png'}
ANCHORS={
'warrior-whirlslash-loop':[[319,317],[307,323],[319,318],[315,314]],
'warrior-whirlslash-hit':[[358,318],[308,320],[309,303],[310,307]],
'mage-fireball-charge':[[334,326],[308,318],[330,315],[310,307]],
'mage-fireball-flight':[[495,344],[480,349],[495,345],[484,349]],
'mage-fireball-explosion':[[310,321],[306,322],[310,300],[310,307]]}
ORIGINS={k:[128,140] if k.endswith('loop') else [192,128] if k.endswith('flight') else [128,128] for k in GEN}
PHASES={
'warrior-whirlslash-loop':['upper-right crest','opposed cutters','near-rim strike','reconnecting curl'],
'warrior-whirlslash-hit':['curved contact','tangential fan','broken hooks','curled sparks'],
'mage-fireball-charge':['gathering flames','condensed seed','release bloom','ember residue'],
'mage-fireball-flight':['upper tongue','lower roll','ember breakup','tail reconnect'],
'mage-fireball-explosion':['ignition','radial fire','broken lobes','drifting embers']}
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
def rel(p):return Path(p).relative_to(ROOT).as_posix()
def bind(p):return {'path':rel(p),'sha256':sha(p)}
def dump(p,x):Path(p).write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
def fringe(v,cls):
    r,g,b=v[:3]
    # Mage fire's red/orange body is INTENTIONAL. Do not use batch01 red filter on fire.
    return (b>220 and r<30 and g<30) or (cls=='warrior' and r>190 and g<65 and b<85)
def haze(v):return 0<v[3]<128 and max(v[:3])-min(v[:3])<50
PALS={}
for cls in ['warrior','mage']:
    px=[]
    for key in GEN:
        if key.startswith(cls):
            im=Image.open(OWN/'raw'/f'{key}.png').convert('RGBA').resize((512,512),Image.Resampling.BICUBIC)
            px.extend(v[:3] for v in im.get_flattened_data() if v[3]>=128 and not fringe(v,cls))
    train=Image.new('RGB',(len(px),1));train.putdata(px);PALS[cls]=train.quantize(colors=64,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
FX={};records=[]
for key,name in GEN.items():
    cls=key.split('-')[0];raw=OWN/'raw'/f'{key}.png';gp=GENROOT/name;assert sha(raw)==sha(gp)
    im=Image.open(raw).convert('RGBA');w,h=im.size;assert w%2==0 and h%2==0;q=[w//2,h//2];scale=256/max(q);fs=[];meta=[]
    for n in range(4):
        rect=[n%2*q[0],n//2*q[1],(n%2+1)*q[0],(n//2+1)*q[1]];crop=im.crop(rect);px=list(crop.get_flattened_data());a=crop.getchannel('A')
        counts={'rawNonzeroAlpha':sum(v[3]>0 for v in px),'rawFringeAllNonzeroAlpha':sum(v[3]>0 and fringe(v,cls) for v in px),'rawFringeAlpha128Plus':sum(v[3]>=128 and fringe(v,cls) for v in px),'alphaBelow32Cleared':sum(0<v[3]<32 for v in px),'neutralHazeAlpha32to127Cleared':sum(32<=v[3]<128 and haze(v) for v in px),'fireRedOrangeNotClassifiedAsFringe':cls=='mage'}
        rawbounds=a.point(lambda v:255 if v>=32 else 0).getbbox();crop.putalpha(Image.frombytes('L',crop.size,bytes(v[3] if v[3]>=32 and not haze(v) else 0 for v in px)))
        origin=ORIGINS[key];point=ANCHORS[key][n];dx=origin[0]-point[0]*scale;dy=origin[1]-point[1]*scale
        f=crop.transform((256,256),Image.Transform.AFFINE,(1/scale,0,-dx/scale,0,1/scale,-dy/scale),resample=Image.Resampling.BICUBIC)
        f.putalpha(f.getchannel('A').point(lambda v:0 if v<32 else 64 if v<96 else 128 if v<160 else 192 if v<224 else 255))
        ready=f.convert('RGB').quantize(palette=PALS[cls],dither=Image.Dither.NONE).convert('RGBA');ready.putalpha(f.getchannel('A'));ready.putdata([v if v[3] else (0,0,0,0) for v in ready.get_flattened_data()])
        counts['nativeFringeRemapped']=sum(x[3]>0 and fringe(x,cls) and x[:3]!=y[:3] for x,y in zip(f.get_flattened_data(),ready.get_flattened_data()));counts['nativeFringeRemaining']=sum(v[3]>0 and fringe(v,cls) for v in ready.get_flattened_data());assert counts['nativeFringeRemaining']==0
        bounds=ready.getbbox();assert bounds and min(bounds[0],bounds[1],256-bounds[2],256-bounds[3])>=2,(key,n,bounds)
        assert set(ready.getchannel('A').get_flattened_data())<={0,64,128,192,255}
        ready.save(INS/f'{key}-phase{n}.png');fs.append(ready);meta.append({'index':n,'phase':PHASES[key][n],'rawCrop':rect,'rawVisibleBoundsAlpha32':rawbounds,'rawLocalSemanticAnchor':point,'inspectionOrigin':origin,'commonRawScale':scale,'translationToAlignSocket':[dx,dy],'bounds':bounds,'rgbaSha256':rgba(ready),'cleanupCounts':counts})
    assert len({f['rgbaSha256'] for f in meta})==4
    sheet=Image.new('RGBA',(1024,256));[sheet.paste(f,(n*256,0)) for n,f in enumerate(fs)];p=INS/f'{key}_4f.png';sheet.save(p);FX[key]=fs
    refs=[ROOT/'art/source/n54/owner-selected-legendary.png',ROOT/('art/incoming/hero_warrior_legendary_attack_6f.png' if cls=='warrior' else 'art/incoming/hero_mage_legendary_cast_6f.png')]
    records.append({'key':key,'skillId':'whirlSlash' if cls=='warrior' else 'fireball','mode':'built-in image_gen','generatedAbsolutePath':str(gp),'originalSHA256':sha(gp),'raw':bind(raw),'rawSize':[w,h],'rawAlphaExtrema':im.getchannel('A').getextrema(),'promptFile':bind(OWN/'prompts'/f'{key}.txt'),'literalPrompt':(OWN/'prompts'/f'{key}.txt').read_text(encoding='utf-8').strip(),'references':[dict(bind(p),absolutePath=str(p),role='owner-selected material/color only; no pixels copied' if i==0 else 'actual checked body palette/scale; no actor painted into effect') for i,p in enumerate(refs)],'inspectionSheet':bind(p),'inspectionCell':256,'canonicalDimensionsApproved':False,'socketStatus':'measured generated semantic center; provisional art attachment, not hitshape','frames':meta})
palettes={c:sorted({v[:3] for k,fs in FX.items() if k.startswith(c) for f in fs for v in f.get_flattened_data() if v[3]}) for c in ['warrior','mage']};assert all(len(x)<=64 for x in palettes.values())
dump(OWN/'generation.json',{'task':'N54-LSKILL-02','date':'2026-12-06','activeSourceSheets':5,'builtInCalls':5,'authoredActiveFXPhases':20,'newCanonical':0,'wholeClassSharedPalettes':palettes,'history':[],'cleanupPolicy':{'alphaBelow32':0,'lowAlphaNeutralHaze':'alpha<128 and RGBspread<50 -> alpha0','highAlphaWhitesPreserved':True,'MageFireRedOrangePreserved':True,'badColorClassifier':'blue: B>220,R<30,G<30; Warrior additionally R>190,G<65,B<85. Mage red/orange never excluded as artifact.','paletteScope':'This batch W2 sheets64 / fireM3 sheets64. No changes to prior batches.','alphaLevels':[0,64,128,192,255]},'records':records})
FONT=ImageFont.load_default(size=17);SMALL=ImageFont.load_default(size=14);TITLE=ImageFont.load_default(size=25)
grasspath=ROOT/'art/incoming/tile_town_grass_a.png';grass=Image.open(grasspath).convert('RGBA')
def bg(size,ground=True):
    out=Image.new('RGBA',size,(23,20,35,255))
    if ground:
        tile=grass.resize((108,108),Image.Resampling.BILINEAR)
        for y in range(0,size[1],108):
            for x in range(0,size[0],108):out.alpha_composite(tile,(x,y))
        out.alpha_composite(Image.new('RGBA',size,(7,10,20,72)))
    return out
contact=Image.new('RGBA',(2048,1580),(19,17,29,255));d=ImageDraw.Draw(contact);d.text((18,12),'N54-LSKILL-02 | 5 SOURCE SHEETS / 20 AUTHORED PHASES | DARK + REAL GRASS | ART PROOF',font=TITLE,fill='#efd5a5')
for row,key in enumerate(FX):
    for n,f in enumerate(FX[key]):
        x=n*512;y=60+row*304
        for k in range(2):b=bg((256,256),bool(k));b.alpha_composite(f);contact.alpha_composite(b,(x+k*256,y+35))
        d.text((x+8,y+3),f'{key.replace("warrior-","W ").replace("mage-","M ")} / {n}: {PHASES[key][n]}',font=SMALL,fill='#e8d9ee')
contact.convert('RGB').save(OUT/f'{PREFIX}-phases.png')
four=[]
for n in range(4):
    c=Image.new('RGBA',(1600,365),(22,18,34,255));d=ImageDraw.Draw(c);d.text((16,8),'4-PHASE SHAPE INSPECTION | NOT GAME EVENTS | NORMAL ALPHA | SOURCE ONLY',font=FONT,fill='#efd5a5')
    for col,key in enumerate(FX):
        b=bg((320,288));b.alpha_composite(FX[key][n],(32,16));c.alpha_composite(b,(col*320,55));d.text((col*320+8,35),key.replace('warrior-','W ').replace('mage-','M '),font=SMALL,fill='#e0cfed');d.text((col*320+8,345),PHASES[key][n],font=SMALL,fill='#dbcaf0')
    four.append(c.convert('RGB'))
four[0].save(OUT/f'{PREFIX}-effects.gif',save_all=True,append_images=four[1:],duration=160,loop=0,disposal=2,optimize=False)
runtime=ROOT/'docs/art-previews/n54-legend-runtime.json';R=json.loads(runtime.read_text(encoding='utf-8'));minpath=OUT/'n54-minions-runtime.json';M=json.loads(minpath.read_text(encoding='utf-8'));BODY={};bindings=[]
for cls,state in [('warrior','attack'),('mage','cast')]:
    e=R['classes'][cls]['states'][state];p=ROOT/e['file'];assert sha(p)==e['sha256'];im=Image.open(p).convert('RGBA');BODY[cls]=[im.crop((n*256,0,(n+1)*256,256)) for n in range(6)];bindings.append(dict(bind(p),classId=cls,state=state,rigFrames=e['frames'],frameRGBA=[rgba(f) for f in BODY[cls]]))
foe=M['characters']['axe']['states']['idle'];foepath=ROOT/foe['file'];assert sha(foepath)==foe['sha256'];FOE=Image.open(foepath).convert('RGBA').crop((0,0,256,256))
CAM=1.6875;BS=.5*CAM;SCALES={'warrior-whirlslash-loop':.6,'warrior-whirlslash-hit':.33,'mage-fireball-charge':.28,'mage-fireball-flight':.42,'mage-fireball-explosion':.5}
def draw_at(canvas,im,anchor,point,scale,flip=False):
    if flip:im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT);anchor=[im.width-anchor[0],anchor[1]]
    scaled=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.BILINEAR);pos=[round(point[0]-anchor[0]*scale),round(point[1]-anchor[1]*scale)];canvas.alpha_composite(scaled,tuple(pos));return {'screenPoint':list(point),'origin':list(anchor),'screenScale':scale,'topLeft':pos,'flipped':flip}
def world_socket(ground,p,flip=False):return [ground[0]+((-1 if flip else 1)*(p[0]-128))*BS,ground[1]+(p[1]-192)*BS]
def loopcenter(ground):return [ground[0],ground[1]+(150-192)*BS]
def visible_contact(ground,target,phase,flip):
    a=Image.new('RGBA',(1920,1080));b=a.copy();draw_at(a,FX['warrior-whirlslash-loop'][phase],ORIGINS['warrior-whirlslash-loop'],loopcenter(ground),SCALES['warrior-whirlslash-loop']*CAM,flip);draw_at(b,FOE,[128,224],target,BS,not flip)
    mask=ImageChops.multiply(a.getchannel('A').point(lambda v:255 if v>=128 else 0),b.getchannel('A').point(lambda v:255 if v>=128 else 0));box=mask.getbbox();assert box,(ground,target,phase,flip)
    pts=[(x,y) for y in range(box[1],box[3]) for x in range(box[0],box[2]) if mask.getpixel((x,y))];cx=sum(x for x,y in pts)/len(pts);cy=sum(y for x,y in pts)/len(pts);p=min(pts,key=lambda p:(p[0]-cx)**2+(p[1]-cy)**2)
    return {'screenPoint':p,'sharedOpaquePixels':len(pts),'intersectionBounds':box,'alphaThreshold':128,'loopPhaseAtContact':phase,'layoutOnlyNotGameplayCollision':True}
VIEWS=[{'key':'right','flip':False,'grounds':{'warrior':[350,450],'mage':[1130,450]},'targets':{'warrior':[500,450],'mage':[1530,450]}},{'key':'left','flip':True,'grounds':{'warrior':[610,800],'mage':[1750,800]},'targets':{'warrior':[460,800],'mage':[1350,800]}}]
CONTACTS={v['key']:{str(t):visible_contact(v['grounds']['warrior'],v['targets']['warrior'],(t//160)%4,v['flip']) for t in [320,1120]} for v in VIEWS}
TIMELINE=[];frames=[]
for tick in range(24):
    ms=tick*80;c=bg((1920,1080));d=ImageDraw.Draw(c);d.rectangle((0,0,1920,108),fill='#171322');d.text((30,16),'LEGENDARY WHIRL + FIREBALL | SOURCE ART PROOF / BOTH FACINGS',font=TITLE,fill='#f0d199');d.text((30,53),'Actual selected heroes: 150native x0.5 x1.6875 = 126.56screen px | independent loop / contact clocks',font=FONT,fill='#ddd1e8');d.text((30,81),'NOT GAMEPLAY CAPTURE. Existing body poses only; no rotated actor, damage rules or engine integration claimed.',font=FONT,fill='#c7bad1');placements=[]
    for view in VIEWS:
        flip=view['flip'];G=view['grounds'];T=view['targets'];wn=(ms//160)%6;mn=min(ms//160,5);lp=(ms//160)%4
        d.ellipse((815,G['warrior'][1]-150,1025,G['warrior'][1]-65),outline='#b77758',width=3);d.text((824,G['warrior'][1]-53),'WARNING SPACE',font=SMALL,fill='#efc49b')
        for cls in ['warrior','mage']:
            g=G[cls];sh=Image.new('RGBA',c.size);ImageDraw.Draw(sh).ellipse((g[0]-43,g[1]-10,g[0]+43,g[1]+9),fill=(0,0,0,51));c.alpha_composite(sh);draw_at(c,FOE,[128,224],T[cls],BS,not flip)
        # Split the ACTUAL unchanged loop texture at its measured centre for depth only.
        ring=FX['warrior-whirlslash-loop'][lp];far=ring.copy();near=ring.copy();far.paste((0,0,0,0),(0,140,256,256));near.paste((0,0,0,0),(0,0,256,140))
        rp=draw_at(c,far,ORIGINS['warrior-whirlslash-loop'],loopcenter(G['warrior']),SCALES['warrior-whirlslash-loop']*CAM,flip);placements.append({'view':view['key'],'key':'warrior-whirlslash-loop','phase':lp,'clockMs':160,'occlusion':'far rows<140 behind actor / near rows>=140 in front; one unchanged source texture',**rp})
        def effect(key,phase,p,event=None):
            q=draw_at(c,FX[key][phase],ORIGINS[key],p,SCALES[key]*CAM,flip);placements.append({'view':view['key'],'key':key,'phase':phase,'eventProposal':event,'occlusion':'below hero body, above target body',**q})
        event=next((t for t in [320,1120] if 0<=ms-t<400),None)
        if event is not None:effect('warrior-whirlslash-hit',(ms-event)//100,CONTACTS[view['key']][str(event)]['screenPoint'],{'triggerMs':event,'contactPhaseMs':100})
        mr=R['classes']['mage']['states']['cast']['frames'][mn]
        if ms<480:effect('mage-fireball-charge',min(ms//120,3),world_socket(G['mage'],mr['emitter'],flip),{'phaseMs':120,'socketRole':'actual free palm, not staff gem'})
        start=world_socket(G['mage'],R['classes']['mage']['states']['cast']['frames'][2]['emitter'],flip);end=[T['mage'][0],T['mage'][1]-55]
        if 320<=ms<=880:
            u=(ms-320)/560;effect('mage-fireball-flight',((ms-320)//100)%4,[start[0]+(end[0]-start[0])*u,start[1]+(end[1]-start[1])*u],{'worldTravel':'illustrative linear interpolation320..880ms, not gameplay speed','phaseMs':100})
        if 880<=ms<1280:effect('mage-fireball-explosion',(ms-880)//100,end,{'triggerMs':880,'contactPhaseMs':100,'pointMatchesFlightEndpoint':True})
        draw_at(c,BODY['warrior'][wn],[128,192],G['warrior'],BS,flip);draw_at(c,BODY['mage'][mn],[128,192],G['mage'],BS,flip);draw_at(c,near,ORIGINS['warrior-whirlslash-loop'],loopcenter(G['warrior']),SCALES['warrior-whirlslash-loop']*CAM,flip)
        d=ImageDraw.Draw(c);d.text((220,G['warrior'][1]+66),f'WARRIOR / whirlSlash / {view["key"].upper()}',font=FONT,fill='#f1d6a1');d.text((1110,G['mage'][1]+66),f'MAGE / fireball / {view["key"].upper()}',font=FONT,fill='#ffc478')
    d.text((30,937),'Loop160ms independent from contact100ms. Mage charge120ms, flight100ms, explosion100ms: INSPECTION proposals only.',font=FONT,fill='#e0d0e7');d.text((30,968),'NORMAL gold/violet/orange alpha. Actor/target silhouettes and warning spaces remain readable. No new body frames.',font=FONT,fill='#e0d0e7');d.text((30,1000),f'{tick+1}/24 | {ms}ms | Code owns actual range, damage, cooldown, projectile movement/lifetime and live events.',font=FONT,fill='#dbc6b1')
    TIMELINE.append({'index':tick,'timeMs':ms,'durationMs':80,'warriorBodyFrame':(ms//160)%6,'mageBodyFrame':min(ms//160,5),'placements':placements});frames.append(c.convert('RGB'))
frames[5].save(OUT/f'{PREFIX}-game-scale.png');frames[0].save(OUT/f'{PREFIX}-game-scale.gif',save_all=True,append_images=frames[1:],duration=80,loop=0,disposal=2,optimize=False)
decoded={}
for kind,num in [('effects',4),('game-scale',24)]:
    p=OUT/f'{PREFIX}-{kind}.gif';gif=Image.open(p);assert gif.n_frames==num;dur=[];tiles=Image.new('RGB',(1600,1460) if num==4 else (1920,1620),(20,18,30))
    for n in range(num):
        gif.seek(n);f=gif.convert('RGBA');assert f.getchannel('A').getextrema()==(255,255);dur.append(gif.info['duration']);f=f.convert('RGB');f=f if num==4 else f.resize((480,270),Image.Resampling.BILINEAR);tiles.paste(f,(0,n*365) if num==4 else ((n%4)*480,(n//4)*270))
    tiles.save(OUT/f'{PREFIX}-{kind}-decoded.png');decoded[kind]={'actualFrames':num,'durationsMs':dur,'sha256':sha(p),'size':gif.size,'opaqueDecoded':True}
report={'task':'N54-LSKILL-02','date':'2026-12-06','sourceSkillIds':['whirlSlash','fireball'],'activeSourceSheets':5,'authoredFXPhases':20,'newCanonical':0,'HeadAccepted':False,'CodeAcknowledged':False,'runtimeIntegrated':False,'gameplayCapture':False,'generation':bind(OWN/'generation.json'),'builder':bind(__file__),'readOnlyBindings':[bind(runtime),bind(minpath),bind(grasspath),bind(foepath),bind(ROOT/'art/source/n54/owner-selected-legendary.png')],'bodyBindings':bindings,'inspection':{'camera':CAM,'heroDrawScale':.5,'bodyNative':150,'bodyScreen':126.5625,'bodyCell':256,'groundOrigin':[128,192],'filter':'BILINEAR','FXDrawScaleProposals':SCALES,'NORMALBlend':True,'alphaLevels':[0,64,128,192,255],'wholeClassPaletteCounts':{k:len(v) for k,v in palettes.items()},'bothFacings':VIEWS,'visibleContactsArtLayoutOnly':CONTACTS,'independentClocksMs':{'loop':160,'contact':100,'contactTriggers':[320,1120],'charge':120,'flight':100,'explosion':100,'explosionTrigger':880},'timeline':TIMELINE,'actualDecodedGIFs':decoded},'knownLimits':['Source-only five authored sheets, no incoming/registry or runtime changes.','Inspection256 cells are not a canonical renderer or event contract.','Existing actual body attack/cast frames are reused unchanged; no new spinning body animation or rotated actor.','Far/near ring row140 split is an art occlusion proposal; Code must calibrate actual depth and timings.','Visible alpha intersections verify proof-layout contact only, not gameplay hit shapes or ranges.','No all18skill-combination/performance/balance/playtest/deployment claim.','Fire orange/red intentionally kept; no batch01 blanket red filtering on fire.','Head/Code owns canonical/event acceptance and optional separate ADD hot light layers.'],'records':records}
dump(OUT/f'{PREFIX}.json',report);print(json.dumps({'active':5,'authored':20,'palette':report['inspection']['wholeClassPaletteCounts'],'contacts':CONTACTS,'actualDecoded':decoded}))
