"""Technical normalization and art compositor only. All energy shapes come from image_gen."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageChops
import json,hashlib
from prepare import COMMON,DETAILS
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[4];OUT=ROOT/'docs/art-previews';PREFIX='n54-legend-skills-batch05';INS=OWN/'inspection';INS.mkdir(exist_ok=True)
from config import GENROOT,GEN,ANCHORS,ORIGINS,PHASES,WORLD,METEOR_RAW_TIPS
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
    refs=[ROOT/'art/source/n54/owner-selected-legendary.png',ROOT/('art/incoming/hero_warrior_legendary_attack_6f.png' if cls=='warrior' else 'art/incoming/hero_mage_legendary_cast_6f.png')]
    records.append({'key':key,'skillId':'groundSlam' if cls=='warrior' else 'meteor','mode':'built-in image_gen','generatedAbsolutePath':str(gp),'originalSHA256':sha(gp),'raw':bind(raw),'rawSize':[w,h],'rawAlphaExtrema':im.getchannel('A').getextrema(),'promptFile':bind(OWN/'prompts'/f'{key}.txt'),'literalPrompt':(OWN/'prompts'/f'{key}.txt').read_text(encoding='utf-8').strip(),'references':[dict(bind(p),absolutePath=str(p),role='owner-selected material/color only; no pixels copied' if i==0 else 'actual checked body palette/scale; no actor painted into effect') for i,p in enumerate(refs)],'inspectionSheet':bind(p),'inspectionCell':256,'canonicalDimensionsApproved':False,'socketStatus':'measured generated semantic center; provisional art attachment, not hitshape','frames':meta})
palettes={c:sorted({v[:3] for k,fs in FX.items() if k.startswith(c) for f in fs for v in f.get_flattened_data() if v[3]}) for c in ['warrior','mage']};assert all(len(x)<=64 for x in palettes.values())
for e in records:e.update(proposedWorldAnchorMode=WORLD[e['key']][0],targetBodyAnchor=WORLD[e['key']][1])
for n,f in enumerate(FX['mage-meteor-fall']):
    a=f.getchannel('A');ys=[y for y in range(176,254) if any(a.getpixel((x,y))>=128 for x in range(85,172))];y=max(ys);xs=[x for x in range(85,172) if a.getpixel((x,y))>=128];x=min(xs,key=lambda x:abs(x-128));records[4]['frames'][n].update(leadingTipNative=[x,y],leadingTipLowerEdge=[x+.5,y+1],leadingTipStatus='measured actual opaque lower contour, not inferred old geometry')
dump(OWN/'generation.json',{'task':'N54-LSKILL-05','date':'2026-12-06','activeSourceSheets':6,'builtInCalls':6,'authoredActiveFXPhases':24,'newCanonical':0,'wholeClassSharedPalettes':palettes,'history':[],'cleanupPolicy':{'alphaBelow32':0,'lowAlphaNeutralHaze':'alpha<128 and RGBspread<50 -> alpha0','highAlphaWhitesPreserved':True,'MageFireRedOrangePreserved':True,'badColorClassifier':'blue: B>220,R<30,G<30; Warrior additionally R>190,G<65,B<85. Mage red/orange never excluded as artifact.','paletteScope':'This batch W3 sheets64 / meteorM3 sheets64. No changes to prior batches.','alphaLevels':[0,64,128,192,255]},'records':records})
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
contact=Image.new('RGBA',(2048,1884),(19,17,29,255));d=ImageDraw.Draw(contact);d.text((18,12),'N54-LSKILL-05 | 6 SOURCE SHEETS / 24 AUTHORED PHASES | DARK + REAL GRASS | ART PROOF',font=TITLE,fill='#efd5a5')
for row,key in enumerate(FX):
    for n,f in enumerate(FX[key]):
        x=n*512;y=60+row*304
        for k in range(2):b=bg((256,256),bool(k));b.alpha_composite(f);contact.alpha_composite(b,(x+k*256,y+35))
        d.text((x+8,y+3),f'{key.replace("warrior-","W ").replace("mage-","M ")} / {n}: {PHASES[key][n]}',font=SMALL,fill='#e8d9ee')
contact.convert('RGB').save(OUT/f'{PREFIX}-phases.png')
four=[]
for n in range(4):
    c=Image.new('RGBA',(1920,365),(22,18,34,255));d=ImageDraw.Draw(c);d.text((16,8),'4-PHASE SHAPE INSPECTION | 6 SOURCE COMPONENTS | NOT GAME EVENTS | NORMAL ALPHA',font=FONT,fill='#efd5a5')
    for col,key in enumerate(FX):
        b=bg((320,288));b.alpha_composite(FX[key][n],(32,16));c.alpha_composite(b,(col*320,55));d.text((col*320+8,35),key.replace('warrior-','W ').replace('mage-','M '),font=SMALL,fill='#e0cfed');d.text((col*320+8,345),PHASES[key][n],font=SMALL,fill='#dbcaf0')
    four.append(c.convert('RGB'))
four[0].save(OUT/f'{PREFIX}-effects.gif',save_all=True,append_images=four[1:],duration=160,loop=0,disposal=2,optimize=False)
runtime=ROOT/'docs/art-previews/n54-legend-runtime.json';R=json.loads(runtime.read_text(encoding='utf-8'));minpath=OUT/'n54-minions-runtime.json';M=json.loads(minpath.read_text(encoding='utf-8'));BODY={};bindings=[]
for cls,state in [('warrior','attack'),('mage','cast')]:
    e=R['classes'][cls]['states'][state];p=ROOT/e['file'];assert sha(p)==e['sha256'];im=Image.open(p).convert('RGBA');BODY[cls]=[im.crop((n*256,0,(n+1)*256,256)) for n in range(6)];bindings.append(dict(bind(p),classId=cls,state=state,rigFrames=e['frames'],frameRGBA=[rgba(f) for f in BODY[cls]]))
foe=M['characters']['axe']['states']['idle'];foepath=ROOT/foe['file'];assert sha(foepath)==foe['sha256'];FOE=Image.open(foepath).convert('RGBA').crop((0,0,256,256))
CAM=1.6875;BS=.5*CAM;SCALES={'warrior-groundslam-charge':.35,'warrior-groundslam-impact':.65,'warrior-groundslam-debris':.45,'mage-meteor-warning':.8,'mage-meteor-fall':.8,'mage-meteor-impact':.75}
def draw_at(canvas,im,anchor,point,scale,flip=False):
    if flip:im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT);anchor=[im.width-anchor[0],anchor[1]]
    scaled=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.BILINEAR);pos=[round(point[0]-anchor[0]*scale),round(point[1]-anchor[1]*scale)];canvas.alpha_composite(scaled,tuple(pos));return {'screenPoint':list(point),'origin':list(anchor),'screenScale':scale,'topLeft':pos,'flipped':flip}
def socket(ground,p,flip=False):return [ground[0]+((-1 if flip else 1)*(p[0]-128))*BS,ground[1]+(p[1]-192)*BS]
VIEWS=[{'key':'right','flip':False,'grounds':{'warrior':[350,500],'mage':[1130,500]},'targets':{'warrior':[470,500],'mage':[1530,500]}},{'key':'left','flip':True,'grounds':{'warrior':[610,850],'mage':[1750,850]},'targets':{'warrior':[490,850],'mage':[1350,850]}}]
STRIKES={v['key']:socket(v['grounds']['warrior'],R['classes']['warrior']['states']['attack']['frames'][2]['weaponTip'],v['flip']) for v in VIEWS}
CONTACTS={}
for v in VIEWS:
    a=Image.new('RGBA',(1920,1080));b=a.copy();draw_at(a,FX['warrior-groundslam-impact'][1],ORIGINS['warrior-groundslam-impact'],STRIKES[v['key']],SCALES['warrior-groundslam-impact']*CAM,v['flip']);draw_at(b,FOE,[128,224],v['targets']['warrior'],BS,not v['flip'])
    mask=ImageChops.multiply(a.getchannel('A').point(lambda z:255 if z>=128 else 0),b.getchannel('A').point(lambda z:255 if z>=128 else 0));box=mask.getbbox();assert box,'Ground shock must meet actual target in art layout';CONTACTS[v['key']]={'strikeScreen':STRIKES[v['key']],'targetGround':v['targets']['warrior'],'actualWarriorReleaseFrame':2,'sourceWeaponTip':R['classes']['warrior']['states']['attack']['frames'][2]['weaponTip'],'sharedOpaquePixels':sum(z>0 for z in mask.get_flattened_data()),'intersectionBounds':box,'layoutOnlyNotGameplayCollision':True}
END_PHASE=((960-480)//100)%4;END_TIP=records[4]['frames'][END_PHASE]['leadingTipLowerEdge'];METEOR_ENDS={}
for v in VIEWS:
    target=v['targets']['mage'];factor=SCALES['mage-meteor-fall']*CAM;direction=-1 if v['flip'] else 1;origin=ORIGINS['mage-meteor-fall'];core=[target[0]-direction*(END_TIP[0]-origin[0])*factor,target[1]-(END_TIP[1]-origin[1])*factor];METEOR_ENDS[v['key']]={'coreEndpoint':core,'leadingTipTargetGround':target,'sourceFrameAtLastFall':END_PHASE,'actualLeadingTipLowerEdgeNative':END_TIP,'warningGround':target,'impactGround':target,'sourceCoreOrigin':origin,'tipReachesSameGround':True}
TIMELINE=[];frames=[]
for tick in range(24):
    ms=tick*80;c=bg((1920,1080));d=ImageDraw.Draw(c);d.rectangle((0,0,1920,108),fill='#171322');d.text((30,16),'LEGENDARY GROUND SLAM + METEOR | SOURCE ART PROOF / BOTH FACINGS',font=TITLE,fill='#f0d199');d.text((30,53),'Actual selected hero: 150native x0.5 x1.6875 = 126.56screen px | separate charge / warning / travel / impact clocks',font=FONT,fill='#ddd1e8');d.text((30,81),'NOT GAMEPLAY CAPTURE. Ground and target anchors are art proposals; no damage, range, Code ACK or runtime claim.',font=FONT,fill='#c7bad1');placements=[]
    for v in VIEWS:
        flip=v['flip'];G=v['grounds'];T=v['targets'];wn=min(ms//160,5);mn=min(ms//160,5);strike=STRIKES[v['key']]
        def effect(key,phase,p,occlusion,event):
            q=draw_at(c,FX[key][phase],ORIGINS[key],p,SCALES[key]*CAM,flip);placements.append({'view':v['key'],'key':key,'phase':phase,'occlusion':occlusion,'eventProposal':event,'proposedWorldAnchorMode':WORLD[key][0],'targetBodyAnchor':WORLD[key][1],**q})
        d.ellipse((815,G['warrior'][1]-150,1025,G['warrior'][1]-65),outline='#b77758',width=3);d.text((824,G['warrior'][1]-53),'DODGE SPACE',font=SMALL,fill='#efc49b')
        if ms<480:effect('mage-meteor-warning',ms//120,T['mage'],'ground warning below target',{'phaseMs':120,'warningOnly':True,'endsBeforeFall':True})
        if 320<=ms<800:effect('warrior-groundslam-impact',min((ms-320)//120,3),strike,'ground shock below target/hero',{'triggerMs':320,'phaseMs':120,'actualRigReleaseFrame':2})
        for cls in ['warrior','mage']:
            g=G[cls];sh=Image.new('RGBA',c.size);ImageDraw.Draw(sh).ellipse((g[0]-43,g[1]-10,g[0]+43,g[1]+9),fill=(0,0,0,51));c.alpha_composite(sh);draw_at(c,FOE,[128,224],T[cls],BS,not flip)
        if ms<640:
            wr=R['classes']['warrior']['states']['attack']['frames'][wn];mid=[(wr['grip'][i]+wr['weaponTip'][i])/2 for i in [0,1]];effect('warrior-groundslam-charge',ms//160,socket(G['warrior'],mid,flip),'weapon energy below unchanged hero body',{'phaseMs':160,'socketRole':'actual sword midpoint, no new weapon object'})
        if 400<=ms<800:effect('warrior-groundslam-debris',min((ms-400)//100,3),strike,'separate debris above target ground, below hero',{'triggerMs':400,'phaseMs':100})
        if 480<=ms<=960:
            end=METEOR_ENDS[v['key']]['coreEndpoint'];u=(ms-480)/480;p=[end[0],end[1]-120*(1-u)];phase=((ms-480)//100)%4;effect('mage-meteor-fall',phase,p,'fall above target, before impact',{'phaseMs':100,'fallMs':[480,960],'worldTravel':'illustrative 120screen-pixel descent; no gameplay speed','endTipNative':END_TIP,'finalTipGround':T['mage']})
        if 1040<=ms<1440:effect('mage-meteor-impact',min((ms-1040)//100,3),T['mage'],'impact above target, below hero',{'triggerMs':1040,'phaseMs':100,'sameGroundAsWarningAndFall':True})
        draw_at(c,BODY['warrior'][wn],[128,192],G['warrior'],BS,flip);draw_at(c,BODY['mage'][mn],[128,192],G['mage'],BS,flip)
        d=ImageDraw.Draw(c);d.text((210,G['warrior'][1]+54),f'WARRIOR / groundSlam / {v["key"].upper()}',font=FONT,fill='#f1d6a1');d.text((1100,G['mage'][1]+54),f'MAGE / meteor / {v["key"].upper()}',font=FONT,fill='#ffc478')
    stage='WARNING' if ms<480 else 'FALL' if ms<=960 else 'IMPACT' if ms<1440 else 'RECOVERY'
    d.text((30,941),'Meteor: WARNING -> FALL -> SAME-GROUND IMPACT, never all at once. Slam: actual release2 sword tip anchors ground shock.',font=FONT,fill='#e0d0e7');d.text((30,972),'Independent inspection clocks; native bodies unchanged, warning/dodge spaces clear. Code owns damage, range and timing.',font=FONT,fill='#e0d0e7');d.text((30,1003),f'{tick+1}/24 | {ms}ms | METEOR {stage} | NORMAL alpha / no baked floor tile, hero or weapon in FX.',font=FONT,fill='#dbc6b1');TIMELINE.append({'index':tick,'timeMs':ms,'durationMs':80,'warriorBodyFrame':wn,'mageBodyFrame':mn,'meteorStage':stage,'placements':placements});frames.append(c.convert('RGB'))
frames[15].save(OUT/f'{PREFIX}-game-scale.png');frames[6].save(OUT/f'{PREFIX}-slam-game-scale.png');frames[0].save(OUT/f'{PREFIX}-game-scale.gif',save_all=True,append_images=frames[1:],duration=80,loop=0,disposal=2,optimize=False)
decoded={}
for kind,num in [('effects',4),('game-scale',24)]:
    p=OUT/f'{PREFIX}-{kind}.gif';gif=Image.open(p);assert gif.n_frames==num;dur=[];tiles=Image.new('RGB',(1920,1460) if num==4 else (1920,1620),(20,18,30))
    for n in range(num):
        gif.seek(n);f=gif.convert('RGBA');assert f.getchannel('A').getextrema()==(255,255);dur.append(gif.info['duration']);f=f.convert('RGB');f=f if num==4 else f.resize((480,270),Image.Resampling.BILINEAR);tiles.paste(f,(0,n*365) if num==4 else ((n%4)*480,(n//4)*270))
    tiles.save(OUT/f'{PREFIX}-{kind}-decoded.png');decoded[kind]={'actualFrames':num,'durationsMs':dur,'sha256':sha(p),'size':gif.size,'opaqueDecoded':True}
report={'task':'N54-LSKILL-05','date':'2026-12-06','sourceSkillIds':['groundSlam','meteor'],'activeSourceSheets':6,'authoredFXPhases':24,'newCanonical':0,'HeadAccepted':False,'CodeAcknowledged':False,'runtimeIntegrated':False,'gameplayCapture':False,'generation':bind(OWN/'generation.json'),'builder':bind(__file__),'config':bind(OWN/'config.py'),'readOnlyBindings':[bind(runtime),bind(minpath),bind(grasspath),bind(foepath),bind(ROOT/'art/source/n54/owner-selected-legendary.png')],'bodyBindings':bindings,'inspection':{'camera':CAM,'heroDrawScale':.5,'bodyNative':150,'bodyScreen':126.5625,'bodyCell':256,'groundOrigin':[128,192],'filter':'BILINEAR','FXDrawScaleProposals':SCALES,'NORMALBlend':True,'alphaLevels':[0,64,128,192,255],'wholeClassPaletteCounts':{k:len(v) for k,v in palettes.items()},'bothFacings':VIEWS,'visibleContactsArtLayoutOnly':CONTACTS,'meteorGroundBindings':METEOR_ENDS,'independentClocksMs':{'Wcharge':160,'Wimpact':120,'Wdebris':100,'Mwarning':120,'Mfall':100,'Mimpact':100},'timeline':TIMELINE,'actualDecodedGIFs':decoded},'knownLimits':['Source-only six authored sheets, not canonical or code integration.','Inspection256 uses common230/627 scale, not per-frame bbox fitting; sockets measured per phase.','Slam ground point from actual attack2 weaponTip; no invented body animation or rotated hero.','Measured meteor leading-tip lower edge reaches exact warning/impact ground; world fall is illustrative.','No simultaneous meteor warning/fall/impact; final fall960ms precedes first impact1040ms by one inspection tick.','Visible overlaps verify art layout only, not gameplay hitbox/radius/range.','No all18skill-combination/balance/performance/deploy or playtest claim.'],'records':records}
dump(OUT/f'{PREFIX}.json',report);print(json.dumps({'active':6,'authored':24,'palette':report['inspection']['wholeClassPaletteCounts'],'contacts':CONTACTS,'meteorEnds':METEOR_ENDS,'actualGIFs':decoded}))
