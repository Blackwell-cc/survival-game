"""Technical normalization and art compositor only. All energy shapes come from image_gen."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageChops
import json,hashlib
from prepare import COMMON,DETAILS
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[4];OUT=ROOT/'docs/art-previews';PREFIX='n54-legend-skills-batch08';INS=OWN/'inspection';INS.mkdir(exist_ok=True)
from config import GENROOT,GEN,ANCHORS,ORIGINS,PHASES,WORLD,STRIKE_START_RAW
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
def rel(p):return Path(p).relative_to(ROOT).as_posix()
def bind(p):return {'path':rel(p),'sha256':sha(p)}
def dump(p,x):Path(p).write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
def fringe(v,cls):
    r,g,b=v[:3]
    return ((b>220 and r<30 and g<30) or (r>190 and g<65 and b<85)) if cls=='warrior' else (r>220 and g<25 and b<25)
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
    im=Image.open(raw).convert('RGBA');w,h=im.size;assert w%2==0 and h%2==0;q=[w//2,h//2];scale=230/max(q);fs=[];meta=[]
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
        ready.save(INS/f'{key}-phase{n}.png');fs.append(ready);meta.append({'index':n,'phase':PHASES[key][n],'rawCrop':rect,'rawVisibleBoundsAlpha32':rawbounds,'rawLocalSemanticAnchor':point,'nativeOrigin':origin,'commonRawScale':scale,'translationToAlignSocket':[dx,dy],'bounds':bounds,'rgbaSha256':rgba(ready),'cleanupCounts':counts})
    assert len({f['rgbaSha256'] for f in meta})==4
    sheet=Image.new('RGBA',(1024,256));[sheet.paste(f,(n*256,0)) for n,f in enumerate(fs)];p=INS/f'{key}_4f.png';sheet.save(p);FX[key]=fs
    refs=[ROOT/'art/source/n54/owner-selected-legendary.png',ROOT/('art/incoming/hero_warrior_legendary_cast_6f.png' if cls=='warrior' else 'art/incoming/hero_mage_legendary_cast_6f.png')]
    records.append({'key':key,'skillId':'skyBlades' if cls=='warrior' else 'thunderStorm','mode':'built-in image_gen','generatedAbsolutePath':str(gp),'originalSHA256':sha(gp),'raw':bind(raw),'rawSize':[w,h],'rawAlphaExtrema':im.getchannel('A').getextrema(),'promptFile':bind(OWN/'prompts'/f'{key}.txt'),'literalPrompt':(OWN/'prompts'/f'{key}.txt').read_text(encoding='utf-8').strip(),'references':[dict(bind(p),absolutePath=str(p),role='owner-selected material/color only; no pixels copied' if i==0 else 'actual checked body palette/scale; no actor painted into effect') for i,p in enumerate(refs)],'inspectionSheet':bind(p),'inspectionCell':256,'canonicalDimensionsApproved':False,'socketStatus':'measured generated semantic center; provisional art attachment, not hitshape','frames':meta})
palettes={c:sorted({v[:3] for k,fs in FX.items() if k.startswith(c) for f in fs for v in f.get_flattened_data() if v[3]}) for c in ['warrior','mage']};assert all(len(x)<=64 for x in palettes.values())
for e in records:e.update(proposedWorldAnchorMode=WORLD[e['key']][0],targetBodyAnchor=WORLD[e['key']][1])
def snap_opaque(im,p,radius=4):
    a=im.getchannel('A');px,py=p;pts=[(x,y) for y in range(max(0,round(py)-radius),min(256,round(py)+radius+1)) for x in range(max(0,round(px)-radius),min(256,round(px)+radius+1)) if a.getpixel((x,y))>=128];assert pts,p
    return min(pts,key=lambda q:((q[0]-px)**2+(q[1]-py)**2,-sum(im.getpixel(q)[:3])))
for n,f in enumerate(FX['warrior-skyblades-blade']):
    a=f.getchannel('A');ys=[y for y in range(160,254) if any(a.getpixel((x,y))>=128 for x in range(85,172))];y=max(ys);xs=[x for x in range(85,172) if a.getpixel((x,y))>=128];x=min(xs,key=lambda x:abs(x-128));records[1]['frames'][n].update(leadingTipNative=[x,y],leadingTipLowerEdge=[x+.5,y+1],singleSourceBlade=True,CodeOwnsLiveBladeCount=True)
for n,f in enumerate(FX['mage-thunderstorm-strike']):
    m=records[4]['frames'][n];s=m['commonRawScale'];dx,dy=m['translationToAlignSocket'];raw=STRIKE_START_RAW[n];proposed=[raw[0]*s+dx,raw[1]*s+dy];start=snap_opaque(f,proposed);end=snap_opaque(f,m['nativeOrigin']);m.update(startSocketRaw=raw,startSocketNative=start,endSocketRaw=ANCHORS['mage-thunderstorm-strike'][n],endSocketNative=end,socketStatus='manually measured actual electrical node centres, snapped within4native to checked opaque pixels; not decorative texture bbox',socketSnapDelta={'start':[start[0]-proposed[0],start[1]-proposed[1]],'end':[end[0]-m['nativeOrigin'][0],end[1]-m['nativeOrigin'][1]]})
dump(OWN/'generation.json',{'task':'N54-LSKILL-08','date':'2026-12-06','activeSourceSheets':6,'builtInCalls':6,'authoredActiveFXPhases':24,'newCanonical':0,'wholeClassSharedPalettes':palettes,'history':[],'cleanupPolicy':{'alphaBelow32':0,'lowAlphaNeutralHaze':'alpha<128 and RGBspread<50 -> alpha0','highAlphaWhitesPreserved':True,'MageElectricBlueLilacPreserved':True,'badColorClassifier':'Warrior excludes saturated red/blue artifact; storm Mage excludes only R>220,G<25,B<25 and preserves electrical blue/lilac.','paletteScope':'This batch W3 sky sheets64 / M3 storm sheets64, electrical blue protected; prior batches unchanged.','alphaLevels':[0,64,128,192,255]},'records':records})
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
contact=Image.new('RGBA',(2048,1884),(19,17,29,255));d=ImageDraw.Draw(contact);d.text((18,12),'N54-LSKILL-08 | 6 SOURCE SHEETS / 24 AUTHORED PHASES | DARK + REAL GRASS | ART PROOF',font=TITLE,fill='#efd5a5')
for row,key in enumerate(FX):
    for n,f in enumerate(FX[key]):
        x=n*512;y=60+row*304
        for k in range(2):b=bg((256,256),bool(k));b.alpha_composite(f);contact.alpha_composite(b,(x+k*256,y+35))
        d.text((x+8,y+3),f'{key.replace("warrior-","W ").replace("mage-","M ")} / {n}: {PHASES[key][n]}',font=SMALL,fill='#e8d9ee')
contact.convert('RGB').save(OUT/f'{PREFIX}-phases.png')
four=[]
for n in range(4):
    c=Image.new('RGBA',(1920,365),(22,18,34,255));d=ImageDraw.Draw(c);d.text((16,8),'4-PHASE SHAPE INSPECTION | ONE SOURCE BLADE / MEASURED LIGHTNING SOCKETS | NOT GAME EVENTS',font=FONT,fill='#efd5a5')
    for col,key in enumerate(FX):
        b=bg((320,288));b.alpha_composite(FX[key][n],(32,16));c.alpha_composite(b,(col*320,55));d.text((col*320+8,35),key.replace('warrior-','W ').replace('mage-','M '),font=SMALL,fill='#e0cfed');d.text((col*320+8,345),PHASES[key][n],font=SMALL,fill='#dbcaf0')
    four.append(c.convert('RGB'))
four[0].save(OUT/f'{PREFIX}-effects.gif',save_all=True,append_images=four[1:],duration=160,loop=0,disposal=2,optimize=False)
overlay=Image.new('RGBA',(1536,1080),(23,20,35,255));od=ImageDraw.Draw(overlay);od.text((15,8),'SOURCE SOCKET INSPECTION | yellow origin / red blade tip / cyan start / green end | not runtime capture',font=FONT,fill='#ead3a7')
for col,(key,fs) in enumerate(FX.items()):
    for n,f in enumerate(fs):
        x=col*256;y=52+n*256;overlay.alpha_composite(f,(x,y));m=records[col]['frames'][n];pts=[(m['nativeOrigin'],'#ecca60')]
        if 'leadingTipNative' in m:pts.append((m['leadingTipNative'],'#ff6969'))
        if 'startSocketNative' in m:pts.extend([(m['startSocketNative'],'#62e5ff'),(m['endSocketNative'],'#78f59e')])
        for p,color in pts:px=x+p[0];py=y+p[1];od.line((px-4,py,px+4,py),fill=color,width=1);od.line((px,py-4,px,py+4),fill=color,width=1)
        od.text((x+4,y+4),f'{key.replace("warrior-","W ").replace("mage-","M ")} {n}',font=SMALL,fill='#e9d9ee')
overlay.convert('RGB').save(OUT/f'{PREFIX}-anchors.png')
runtime=ROOT/'docs/art-previews/n54-legend-runtime.json';R=json.loads(runtime.read_text(encoding='utf-8'));minpath=OUT/'n54-minions-runtime.json';M=json.loads(minpath.read_text(encoding='utf-8'));BODY={};bindings=[]
for cls in ['warrior','mage']:
    e=R['classes'][cls]['states']['cast'];p=ROOT/e['file'];assert sha(p)==e['sha256'];im=Image.open(p).convert('RGBA');BODY[cls]=[im.crop((n*256,0,(n+1)*256,256)) for n in range(6)];bindings.append(dict(bind(p),classId=cls,state='cast',rigFrames=e['frames'],frameRGBA=[rgba(f) for f in BODY[cls]]))
foe=M['characters']['axe']['states']['idle'];foepath=ROOT/foe['file'];assert sha(foepath)==foe['sha256'];FOE=Image.open(foepath).convert('RGBA').crop((0,0,256,256))
CAM=1.6875;BS=.5*CAM;SCALES={'warrior-skyblades-warning':.7,'warrior-skyblades-blade':.75,'warrior-skyblades-impact':.8,'mage-thunderstorm-field':.65,'mage-thunderstorm-strike':.9,'mage-thunderstorm-impact':.65}
def draw_at(canvas,im,anchor,point,scale,flip=False):
    if flip:im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT);anchor=[im.width-anchor[0],anchor[1]]
    scaled=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.BILINEAR);pos=[round(point[0]-anchor[0]*scale),round(point[1]-anchor[1]*scale)];canvas.alpha_composite(scaled,tuple(pos));return {'screenPoint':list(point),'origin':list(anchor),'screenScale':scale,'topLeft':pos,'flipped':flip}
def socket(ground,p,flip=False):return [ground[0]+((-1 if flip else 1)*(p[0]-128))*BS,ground[1]+(p[1]-192)*BS]
# Four side-by-side ART PANELS keep both facings visible without tall falling FX
# crossing another view's actors. All source/body/world scales remain unchanged.
VIEWS=[{'key':'right','flip':False,'grounds':{'warrior':[90,700],'mage':[1050,700]},'targets':{'warrior':[350,700],'mage':[1310,700]},'panels':{'warrior':0,'mage':2}},{'key':'left','flip':True,'grounds':{'warrior':[870,700],'mage':[1830,700]},'targets':{'warrior':[610,700],'mage':[1570,700]},'panels':{'warrior':1,'mage':3}}]
END_PHASE=((960-480)//100)%4;END_TIP=records[1]['frames'][END_PHASE]['leadingTipLowerEdge'];BLADE_ENDS={}
for v in VIEWS:
    target=v['targets']['warrior'];factor=SCALES['warrior-skyblades-blade']*CAM;sgn=-1 if v['flip'] else 1;o=ORIGINS['warrior-skyblades-blade'];core=[target[0]-sgn*(END_TIP[0]-o[0])*factor,target[1]-(END_TIP[1]-o[1])*factor];BLADE_ENDS[v['key']]={'coreEndpoint':core,'actualLeadingTipLowerEdgeNative':END_TIP,'sourceFrameAtLastFall':END_PHASE,'sourceCoreOrigin':o,'warningGround':target,'impactGround':target,'singleSourceBladeDemoOnly':True,'CodeOwnsActualCount':True}
TIMELINE=[];frames=[];STRIKE_ENDPOINTS=[]
for tick in range(24):
    ms=tick*80;c=bg((1920,1080));d=ImageDraw.Draw(c);d.rectangle((0,0,1920,124),fill='#171322');d.text((30,16),'LEGENDARY SKY BLADES + THUNDER STORM | SOURCE ART PROOF',font=TITLE,fill='#f0d199');d.text((30,53),'FOUR ART PANELS: two facings of each selected hero, 126.56screen px / no extra players or new actor animation.',font=FONT,fill='#ddd1e8');d.text((30,81),'NOT GAMEPLAY CAPTURE | ONE source blade per view, Code owns live count. Separate field / strike / contact clocks.',font=FONT,fill='#c7bad1');placements=[]
    d.ellipse((840,185,1080,265),outline='#b77758',width=3);d.text((867,279),'CLEAR DODGE SPACE',font=SMALL,fill='#efc49b')
    for v in VIEWS:
        flip=v['flip'];G=v['grounds'];T=v['targets'];bn=min(ms//160,5)
        def effect(key,phase,p,occlusion,event,origin=None):
            anchor=ORIGINS[key] if origin is None else origin;q=draw_at(c,FX[key][phase],anchor,p,SCALES[key]*CAM,flip);placements.append({'view':v['key'],'key':key,'phase':phase,'occlusion':occlusion,'eventProposal':event,'proposedWorldAnchorMode':WORLD[key][0],'targetBodyAnchor':WORLD[key][1],**q})
        if ms<480:effect('warrior-skyblades-warning',ms//120,T['warrior'],'ground warning below target',{'phaseMs':120,'endsBeforeBladeFall':True})
        effect('mage-thunderstorm-field',(ms//160)%4,T['mage'],'ground field below target','field loop160ms, independent of strike/contact')
        for cls in ['warrior','mage']:
            g=G[cls];sh=Image.new('RGBA',c.size);ImageDraw.Draw(sh).ellipse((g[0]-43,g[1]-10,g[0]+43,g[1]+9),fill=(0,0,0,51));c.alpha_composite(sh);draw_at(c,FOE,[128,224],T[cls],BS,not flip)
        if 480<=ms<=960:
            end=BLADE_ENDS[v['key']]['coreEndpoint'];u=(ms-480)/480;effect('warrior-skyblades-blade',((ms-480)//100)%4,[end[0],end[1]-120*(1-u)],'single summoned source blade above target',{'fallMs':[480,960],'phaseMs':100,'singleSourceSampleNotRuntimeCount':True,'leadingTipGround':T['warrior']})
        if 1040<=ms<1520:effect('warrior-skyblades-impact',min((ms-1040)//120,3),T['warrior'],'ground hit above target, below hero',{'triggerMs':1040,'phaseMs':120,'sameAsWarningAndBladeTip':True})
        trigger=next((t for t in [640,1360] if 0<=ms-t<360),None)
        if trigger is not None:
            phase=min((ms-trigger)//90,3);m=records[4]['frames'][phase];effect('mage-thunderstorm-strike',phase,T['mage'],'vertical strike above target, measured end socket on ground',{'triggerMs':trigger,'phaseMs':90,'previewTriggersNotGameStrikeCount':True,'startSocketNative':m['startSocketNative'],'endSocketNative':m['endSocketNative']},m['endSocketNative'])
            s=SCALES['mage-thunderstorm-strike']*CAM;sgn=-1 if flip else 1;top=[T['mage'][0]+sgn*(m['startSocketNative'][0]-m['endSocketNative'][0])*s,T['mage'][1]+(m['startSocketNative'][1]-m['endSocketNative'][1])*s];STRIKE_ENDPOINTS.append({'timeMs':ms,'view':v['key'],'phase':phase,'startScreen':top,'endScreen':T['mage'],'sameFieldTargetGround':True})
        hittrigger=next((t for t in [720,1440] if 0<=ms-t<440),None)
        if hittrigger is not None:effect('mage-thunderstorm-impact',min((ms-hittrigger)//110,3),T['mage'],'electrical contact above target, below hero',{'triggerMs':hittrigger,'phaseMs':110,'sameFieldAndStrikeEndPoint':True})
        for cls in ['warrior','mage']:
            draw_at(c,BODY[cls][bn],[128,192],G[cls],BS,flip);col=v['panels'][cls];d=ImageDraw.Draw(c);d.text((col*480+20,802),f'{cls.upper()} / {v["key"].upper()}',font=TITLE,fill='#f1d6a1' if cls=='warrior' else '#d4c4fb');d.text((col*480+20,840),'skyBlades: warning -> ONE blade -> hit' if cls=='warrior' else 'thunderStorm: field + strike + contact',font=SMALL,fill='#e3d2e7')
    d.text((30,932),'Both facings use the same measured source pivots and unchanged current cast bodies. No actor rotation or shield added.',font=FONT,fill='#e0d0e7');d.text((30,964),'Warning/field centres remain transparent. Blade tip and lightning end nodes meet the exact target ground of their impacts.',font=FONT,fill='#e0d0e7');d.text((30,996),f'{tick+1}/24 | {ms}ms | Inspection timing and draw scales only; Code owns count, range, damage, cooldown and live events.',font=FONT,fill='#dbc6b1');TIMELINE.append({'index':tick,'timeMs':ms,'durationMs':80,'bodyCastFrame':bn,'actualInvocationEmitters':{v['key']:{cls:socket(v['grounds'][cls],R['classes'][cls]['states']['cast']['frames'][bn]['emitter'],v['flip']) for cls in ['warrior','mage']} for v in VIEWS},'placements':placements});frames.append(c.convert('RGB'))
frames[15].save(OUT/f'{PREFIX}-game-scale.png');frames[10].save(OUT/f'{PREFIX}-storm-game-scale.png');frames[0].save(OUT/f'{PREFIX}-game-scale.gif',save_all=True,append_images=frames[1:],duration=80,loop=0,disposal=2,optimize=False)
decoded={}
for kind,num in [('effects',4),('game-scale',24)]:
    p=OUT/f'{PREFIX}-{kind}.gif';gif=Image.open(p);assert gif.n_frames==num;dur=[];tiles=Image.new('RGB',(1920,1460) if num==4 else (1920,1620),(20,18,30))
    for n in range(num):
        gif.seek(n);f=gif.convert('RGBA');assert f.getchannel('A').getextrema()==(255,255);dur.append(gif.info['duration']);f=f.convert('RGB');f=f if num==4 else f.resize((480,270),Image.Resampling.BILINEAR);tiles.paste(f,(0,n*365) if num==4 else ((n%4)*480,(n//4)*270))
    tiles.save(OUT/f'{PREFIX}-{kind}-decoded.png');decoded[kind]={'actualFrames':num,'durationsMs':dur,'sha256':sha(p),'size':gif.size,'opaqueDecoded':True}
report={'task':'N54-LSKILL-08','date':'2026-12-06','sourceSkillIds':['skyBlades','thunderStorm'],'activeSourceSheets':6,'authoredFXPhases':24,'newCanonical':0,'HeadAccepted':False,'CodeAcknowledged':False,'runtimeIntegrated':False,'gameplayCapture':False,'generation':bind(OWN/'generation.json'),'builder':bind(__file__),'config':bind(OWN/'config.py'),'readOnlyBindings':[bind(runtime),bind(minpath),bind(grasspath),bind(foepath),bind(ROOT/'art/source/n54/owner-selected-legendary.png')],'bodyBindings':bindings,'inspection':{'camera':CAM,'heroDrawScale':.5,'bodyNative':150,'bodyScreen':126.5625,'bodyCell':256,'groundOrigin':[128,192],'filter':'BILINEAR','FXDrawScaleProposals':SCALES,'NORMALBlend':True,'alphaLevels':[0,64,128,192,255],'wholeClassPaletteCounts':{k:len(v) for k,v in palettes.items()},'bothFacings':VIEWS,'layout':'four independent side-by-side art panels; tall FX do not cross another view actors','bladeGroundBindings':BLADE_ENDS,'strikeEndpointFrames':STRIKE_ENDPOINTS,'independentClocksMs':{'skyWarning':120,'skyBlade':100,'skyImpact':120,'stormField':160,'stormStrike':90,'stormImpact':110},'stormPreviewTriggersMs':{'strike':[640,1360],'impact':[720,1440],'notGameplayCountOrTiming':True},'timeline':TIMELINE,'actualDecodedGIFs':decoded},'knownLimits':['Source-only six authored sheets, no canonical/registry/body/game changes.','Inspection256 and draw scales are art proposals, not Code renderer/event acceptance.','ONE blade source shown per view; Code supplies number/positions and actual summons.','Actual cast rigs retained and invocation emitters recorded; ground warning/field not attached to a hand/staff.','Measured strike start/end node centres are distinct from texture decorations/bbox; end meets field/impact ground.','Four-panel layout is comparative art, not four live players or a multiplayer capture.','Both source blue/lilac electrical colors and tiny gold accents are preserved, not classified as fire artifacts.','No all18skill-combination, game balance/performance/deployment or playtest claim.'],'records':records}
dump(OUT/f'{PREFIX}.json',report);print(json.dumps({'active':6,'authored':24,'bladeEnds':BLADE_ENDS,'strikeSockets':[(f['startSocketNative'],f['endSocketNative']) for f in records[4]['frames']],'actualGIFs':decoded}))
