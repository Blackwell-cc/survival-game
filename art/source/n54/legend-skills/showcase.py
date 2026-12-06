"""Contact book from ACTUAL encoded FHD proof pixels. No resize, new FX, or game claim."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import argparse,json,hashlib,math,re,subprocess,io
ROOT=Path(__file__).resolve().parents[4];OUT=ROOT/'docs/art-previews';PREFIX='n54-legend-skills-showcase'
ORDER=['broadSlash','whirlSlash','shieldBash','swordWave','warCry','charge','groundSlam','bladeOrbit','skyBlades','magicBolt','fireball','frostRing','chainLightning','meteor','manaShield','blink','iceLance','thunderStorm']
CONFIG={
'broadSlash':('01','sweep',2,[0,200,960,690]),'magicBolt':('01','impact',1,[1040,200,1920,690]),
'whirlSlash':('02','loop',2,[0,125,960,615]),'fireball':('02','explosion',1,[1040,125,1920,615]),
'shieldBash':('03','brace',2,[0,94,960,584]),'swordWave':('03','flight',1,[0,590,960,1028]),
'frostRing':('04','spikes',2,None),'chainLightning':('04','segment',1,None),
'groundSlam':('05','impact',1,[0,140,960,630]),'meteor':('05','impact',1,[1040,140,1920,630]),
'warCry':('06','burst',1,[0,94,960,584]),'charge':('06','arrival',1,[0,590,960,1028]),
'manaShield':('07','loop',2,None),'blink':('07','arrive',1,None),
'skyBlades':('08','impact',1,[0,300,960,790]),'thunderStorm':('08','strike',1,[960,300,1920,790]),
'bladeOrbit':('09','blade',2,None),'iceLance':('10','flight',1,None)}
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def lfsha(p):return hashlib.sha256(Path(p).read_text(encoding='utf-8').replace('\r\n','\n').replace('\r','\n').encode('utf-8')).hexdigest()
def rgba(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
def load(p):return json.loads(Path(p).read_text(encoding='utf-8'))
def rel(p):return Path(p).relative_to(ROOT).as_posix()
def binding(p,policy='sha256-bytes'):return {'path':rel(p),'sha256':lfsha(p) if policy=='sha256-utf8-lf' else sha(p),'hashPolicy':policy}
def write(p,x):Path(p).write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
def require(ok,message):
    if not ok:raise ValueError(message)
def get_preview(meta):return meta.get('inspection',meta.get('preview',{}))
def get_timeline(pre):return pre.get('timeline',pre.get('compositeTimeline',[]))
def hashes(obj):
    if isinstance(obj,dict):return set().union(*(hashes(v) for v in obj.values())) if obj else set()
    if isinstance(obj,list):return set().union(*(hashes(v) for v in obj)) if obj else set()
    return {obj} if isinstance(obj,str) and re.fullmatch('[0-9a-f]{64}',obj) else set()
def validate_library(strict):
    p=OUT/'n54-legend-skills-runtime.json';r=load(p);errors=[]
    if set(r.get('expectedSkillIDs',[]))!=set(ORDER):errors.append('Expected skill inventory differs from the actual18 IDs')
    for ok,why in [(len(r.get('availableSkillArt',[]))==18,'Available skill art is not18'),(r.get('availableCanonical')==49,'Canonical count is not49'),(len(r.get('assets',[]))==49,'Actual runtime asset rows are not49'),(set(r.get('skills',{}))==set(ORDER),'Skill rows missing'),(not r.get('missingSkillArt'),'Missing skill art remains'),(r.get('allSkillsArtComplete') is True,'Head complete-art flag not set')]:
        if not ok:errors.append(why)
    files=set();checked=[]
    for a in r['assets']:
        f=ROOT/a['path'];require(f.exists(),f'Missing canonical PNG {a["path"]}');require(sha(f)==a['sha256'],f'Canonical byte SHA mismatch {a["path"]}');require(a['path'] not in files,'Duplicate canonical path');files.add(a['path']);im=Image.open(f).convert('RGBA');require(list(im.size)==a['size'],f'PNG dimensions mismatch {a["path"]}')
        c=a['cell'];require(im.size==(c*a['frameCount'],c),'Canonical sheet grid mismatch');frames=[]
        for fr in a.get('frames',[]):
            n=fr['index'];h=rgba(im.crop((n*c,0,(n+1)*c,c)));expected=fr.get('rgbaSHA256',fr.get('rgbaSha256'))
            if expected:require(h==expected,f'Canonical frame RGBA mismatch {a["path"]} frame{n}')
            frames.append({'index':n,'rgbaSHA256':h})
        checked.append(dict(binding(f),skillId=a['skillId'],cell=c,frames=frames))
    listed={f for s in r['skills'].values() for f in s.get('files',[])};require(listed==files,'Skill-file coverage does not match canonical paths')
    for s,e in r['skills'].items():require(e.get('combatFXArtComplete') is True,f'Incomplete Head art entry {s}')
    source=[]
    for b in r.get('sourceBindings',[]):
        f=ROOT/b.get('file',b.get('path'));policy=b.get('hashPolicy','sha256-bytes');actual=lfsha(f) if policy=='sha256-utf8-lf' else sha(f);require(actual==b['sha256'],f'Runtime source binding changed {f}');source.append(binding(f,policy))
    bp=ROOT/r['bodyManifest'];body=load(bp);require(body['display']['bodyHeight']==150 and body['display']['drawScale']==.5,'Current legendary body scale changed')
    audit={'runtime':binding(p,'sha256-utf8-lf'),'actualRuntimeByteSHA256':sha(p),'bodyManifest':binding(bp,'sha256-utf8-lf'),'actualCheckedCanonical':len(checked),'canonicalFiles':checked,'canonicalMetadataBindings':source,'missingSkillIDs':r.get('missingSkillArt',[]),'completionErrors':errors,'strictFinalReady':not errors}
    if strict:require(not errors,'FINAL REFUSED: '+'; '.join(errors))
    return r,body,audit
def union(boxes):return [min(b[0] for b in boxes),min(b[1] for b in boxes),max(b[2] for b in boxes),max(b[3] for b in boxes)]
def map_panel(box,panel):
    x0,y0,x1,y1=box
    if panel.get('wholePanelMirrorBeforeLabels'):x0,x1=960-x1,960-x0
    ox,oy=panel.get('panelOffsetScreen',[0,0]);return [x0+ox,y0+oy,x1+ox,y1+oy]
def placement_key(p):return p.get('key',p.get('effect'))
def placed_fx_box(p,record):
    n=int(p['phase']);b=record['frames'][n]['bounds'];cell=record.get('inspectionCell',256)
    if 'worldEndpointScreenProposal' in p:
        # Reconstruct only GEOMETRY of an already-rendered link, never its pixels.
        src=p['nativeSockets'];a=src['from'];z=src['to'];w=p['worldEndpointScreenProposal'];v=w['from'];q=w['to'];ln=math.dist(a,z);lw=math.dist(v,q);ux=(z[0]-a[0])/ln;uy=(z[1]-a[1])/ln;vx=(q[0]-v[0])/lw;vy=(q[1]-v[1])/lw;s=p['linkAxisScale'];perp=p['perpendicularScale'];pts=[]
        for x,y in [(b[0],b[1]),(b[2],b[1]),(b[0],b[3]),(b[2],b[3])]:
            dx=x-a[0];dy=y-a[1];along=(dx*ux+dy*uy)*s;side=(-dx*uy+dy*ux)*perp;pts.append([v[0]+along*vx-side*vy,v[1]+along*vy+side*vx])
        return [min(x for x,y in pts),min(y for x,y in pts),max(x for x,y in pts),max(y for x,y in pts)]
    require('topLeft' in p,f'Unknown proof placement geometry: {p}')
    s=p.get('drawScreenScale',p.get('screenScale'));require(s is not None,'Missing source screen scale');x0,y0,x1,y1=b
    if p.get('flipped'):x0,x1=cell-x1,cell-x0
    if p.get('FXEntityHeadingDegreesProposal'):
        angle=math.radians(p['FXEntityHeadingDegreesProposal']);cs=math.cos(angle);sn=math.sin(angle);cx,cy=p['nativeOriginAfterTransform'];pts=[(cx+cs*(x-128)-sn*(y-128),cy+sn*(x-128)+cs*(y-128)) for x,y in [(x0,y0),(x1,y0),(x0,y1),(x1,y1)]];x0=min(x for x,y in pts);x1=max(x for x,y in pts);y0=min(y for x,y in pts);y1=max(y for x,y in pts)
    x,y=p['topLeft'];return [x+x0*s,y+y0*s,x+x1*s,y+y1*s]
def body_bbox(body,cls,state,n,ground,flip=False):
    e=body['classes'][cls]['states'][state];p=ROOT/e['file'];require(sha(p)==e['sha256'],'Current body PNG SHA changed');c=e.get('cell',256);im=Image.open(p).convert('RGBA').crop((n*c,0,(n+1)*c,c));b=im.getbbox();x0,y0,x1,y1=b
    if flip:x0,x1=c-x1,c-x0
    s=.84375;return [ground[0]+(x0-128)*s,ground[1]+(y0-192)*s,ground[0]+(x1-128)*s,ground[1]+(y1-192)*s]
def selection_context(batch,skill,meta,t,body):
    pre=get_preview(meta);records={e['key']:e for e in meta['records'] if e['skillId']==skill};cls=next(iter(records)).split('-')[0];fx=[];protected=[];panel=None
    if 'panels' in t:
        opts=[p for p in t['panels'] if p['skillId']==skill and p.get('heroVisibleInArtSpecimen',True)];panel=next((p for p in opts if p.get('background')=='grass'),opts[0] if opts else None)
        if panel is None:return None
        pp=[p for p in panel['placements'] if placement_key(p) in records]
        for p in pp:fx.append({'key':placement_key(p),'phase':int(p['phase']),'sourcePlacement':p,'boundsScreen':map_panel(placed_fx_box(p,records[placement_key(p)]),panel)})
        state=next(b['state'] for b in meta['bodyBindings'] if b['classId']==cls);b=body_bbox(body,cls,state,panel['bodyFrame'],panel['heroGroundScreenWithinPanel']);protected.append({'kind':'actual body/weapon','bounds':map_panel(b,panel)})
        targets=panel.get('targetGroundScreenWithinPanel',[])
        if targets and isinstance(targets[0],(int,float)):targets=[targets]
        for g in targets:protected.append({'kind':'target conservative full native cell','bounds':map_panel([g[0]-108,g[1]-189,g[0]+108,g[1]+27],panel)})
        ox,oy=panel['panelOffsetScreen'];crop=[ox,oy,ox+960,oy+490]
        if skill=='frostRing':crop[3]=oy+475
        elif skill=='manaShield':crop[3]=oy+470
        elif skill=='iceLance':crop=[ox,260,ox+960,750]
        return {'fx':fx,'protected':protected,'crop':crop,'facing':panel.get('facing'),'panel':{k:v for k,v in panel.items() if k not in ['rig','actualRig','placements']}}
    pp=[p for p in t.get('placements',[]) if placement_key(p) in records]
    if batch in ['02','05']:pp=[p for p in pp if p.get('view')=='right']
    elif batch in ['03','06','09']:pp=[p for p in pp if not p.get('flipped')]
    for p in pp:fx.append({'key':placement_key(p),'phase':int(p['phase']),'sourcePlacement':p,'boundsScreen':placed_fx_box(p,records[placement_key(p)])})
    if batch=='01':
        n=t['warriorBodyFrame' if cls=='warrior' else 'mageBodyFrame'];ground=t['heroGroundScreen'][cls];state='attack' if cls=='warrior' else 'cast';protected.append({'kind':'actual body/weapon','bounds':body_bbox(body,cls,state,n,ground)});g=t['targetGroundScreen'][cls];protected.append({'kind':'target full cell','bounds':[g[0]-108,g[1]-189,g[0]+108,g[1]+27]})
    elif batch in ['02','05','08']:
        views=pre['bothFacings'];views=views if batch=='08' else [v for v in views if v['key']=='right'];state='cast' if batch=='08' or cls=='mage' else 'attack';n=t.get('bodyCastFrame',t.get('warriorBodyFrame' if cls=='warrior' else 'mageBodyFrame'))
        for v in views:
            protected.append({'kind':'actual body/weapon','bounds':body_bbox(body,cls,state,n,v['grounds'][cls],v['flip'])});g=v['targets'][cls];protected.append({'kind':'target full cell','bounds':[g[0]-108,g[1]-189,g[0]+108,g[1]+27]})
    elif batch=='03':
        gy=450 if skill=='shieldBash' else 950;protected.append({'kind':'actual body/weapon; layout verified from hashed producer compositor','bounds':body_bbox(body,cls,'attack',t['bodyFrame'],[300,gy])});g=[470 if skill=='shieldBash' else 660,gy];protected.append({'kind':'target full cell','bounds':[g[0]-108,g[1]-189,g[0]+108,g[1]+27]})
    elif batch=='09':
        protected.append({'kind':'actual body/weapon; layout verified from hashed batch09 compositor','bounds':body_bbox(body,cls,t['actualBodyState'],t['actualBodyFrame'],[420,700])});protected.append({'kind':'actual target full cell','bounds':[582,511,798,727]})
    elif 'bodyPlacements' in t:
        row='idle' if skill=='warCry' else 'run' if skill=='charge' else None
        for b in t['bodyPlacements']:
            if b.get('facing')=='left' or (row and b['state']!=row):continue
            pl=b['placement'];g=b.get('ground',pl.get('point'));protected.append({'kind':'actual body/weapon','bounds':body_bbox(body,cls,b['state'],b['frame'],g,pl.get('flipped',False))})
    else:raise ValueError(f'Body/crop adapter required for batch{batch} ({skill}); no fallback/body omission allowed')
    crop=CONFIG[skill][3]
    if crop is None:
        # Future single-skill producer layouts still need real metadata body placement.
        crop=[0,500,960,990] if batch=='09' else [0,90,960,580]
    return {'fx':fx,'protected':protected,'crop':crop,'facing':'both' if batch=='08' else 'right','panel':None}
def fit_crop(base,boxes):
    require(boxes,'No protected subject bounds');b=union(boxes);b=[math.floor(b[0]-2),math.floor(b[1]-2),math.ceil(b[2]+2),math.ceil(b[3]+2)];require(b[0]>=0 and b[1]>=0 and b[2]<=1920 and b[3]<=1080,f'Existing source proof crops its own subject {b}; cannot fabricate missing pixels')
    w=max(base[2]-base[0],b[2]-b[0]+12);h=max(base[3]-base[1],b[3]-b[1]+12);require(w<=1920 and h<=1080,'Protected source region exceeds original FHD');x,y=base[:2]
    x=max(0,min(x,b[0]-6,1920-w));y=max(0,min(y,b[1]-6,1080-h))
    if x+w<b[2]+6:x=min(1920-w,b[2]+6-w)
    if y+h<b[3]+6:y=min(1080-h,b[3]+6-h)
    x=max(0,int(x));y=max(0,int(y));crop=[x,y,x+int(w),y+int(h)];require(all([crop[0]<=b[0],crop[1]<=b[1],crop[2]>=b[2],crop[3]>=b[3]]),'Protected bounds do not fit chosen crop');return crop,b
def choose_card(skill,lib,body,strict):
    require(skill in lib['skills'],f'Skill not yet published in current runtime: {skill}; local draft not counted')
    batch,part,phase,base=CONFIG[skill];jp=OUT/f'n54-legend-skills-batch{batch}.json';gp=OUT/f'n54-legend-skills-batch{batch}-game-scale.gif'
    require(jp.exists() and gp.exists(),f'Published proof absent batch{batch} for {skill}');meta=load(jp);pre=get_preview(meta);tl=get_timeline(pre);require(tl,'Missing actual proof timeline');require(abs(pre.get('heroBodyScreen',pre.get('bodyScreen',0))-126.5625)<1e-6,'Proof hero is not actual127screen size');gifsha=sha(gp);require(gifsha in hashes(pre.get('actualDecodedGIFs',{})),f'Actual encoded GIF SHA not bound by source report {gp.name}')
    with Image.open(gp) as gif:require(gif.size==(1920,1080) and gif.n_frames==len(tl),'Actual encoded proof must be FHD and match timeline count')
    allowed={a['source']:a for a in lib['assets'] if a['skillId']==skill};recs=[e for e in meta['records'] if e['skillId']==skill];require(recs,'No source records for skill');current=[]
    source_batches={re.search(r'/source-batch(\d{2})/',path).group(1) for path in allowed if re.search(r'/source-batch(\d{2})/',path)}
    require(source_batches=={batch},f'Caption/source batch mismatch for {skill}: configured{batch}, canonical{sorted(source_batches)}')
    require(gp.name==f'n54-legend-skills-batch{batch}-game-scale.gif' and jp.name==f'n54-legend-skills-batch{batch}.json','Proof path/caption mismatch')
    for e in recs:
        p=ROOT/e['inspectionSheet']['path'];require(sha(p)==e['inspectionSheet']['sha256'],'Inspection source SHA mismatch')
        if strict:require(e['inspectionSheet']['path'] in allowed,f'Source not in CURRENT canonical skill {skill}');require(sha(p)==allowed[e['inspectionSheet']['path']]['sha256'],'Actual proof source differs from canonical bytes')
        current.append(binding(p))
    bodybindings=[]
    for b in meta['bodyBindings']:
        p=ROOT/b['path'];require(sha(p)==b['sha256'],'Proof body bytes changed');require(body['classes'][b['classId']]['states'][b['state']]['sha256']==b['sha256'],'Proof uses an old body identity');bodybindings.append(binding(p))
    candidates=[]
    for index,t in enumerate(tl):
        ctx=selection_context(batch,skill,meta,t,body)
        if ctx is None:continue
        hits=[p for p in ctx['fx'] if p['key'].endswith('-'+part) and p['phase']==phase]
        if hits:
            score=sum(max(0,p['boundsScreen'][2]-p['boundsScreen'][0])*max(0,p['boundsScreen'][3]-p['boundsScreen'][1]) for p in ctx['fx']);candidates.append((score,-index,index,t,ctx))
    require(candidates,f'No actual timeline peak {skill} part={part} phase={phase}; no guessed still fallback');_,_,idx,t,ctx=max(candidates,key=lambda z:(z[0],z[1]));boxes=[p['boundsScreen'] for p in ctx['fx']]+[p['bounds'] for p in ctx['protected']];crop,protected=fit_crop(ctx['crop'],boxes)
    if skill=='bladeOrbit':
        picked=next((c for c in candidates if c[2]==12),None);require(picked is not None,'Actual orbit contact frame12/phase2 missing');_,_,idx,t,ctx=picked;boxes=[p['boundsScreen'] for p in ctx['fx']]+[p['bounds'] for p in ctx['protected']];crop,protected=fit_crop(ctx['crop'],boxes)
    with Image.open(gp) as gif:gif.seek(idx);frame=gif.convert('RGBA');require(frame.getchannel('A').getextrema()==(255,255),'Source proof frame not opaque');sample=frame.crop(crop);frameHash=rgba(frame);duration=gif.info.get('duration')
    entry={'skillId':skill,'classId':lib['skills'][skill]['classId'] if skill in lib['skills'] else ('warrior' if skill in ORDER[:9] else 'mage'),'batch':batch,'sourceGIF':binding(gp),'sourceReport':binding(jp,'sha256-utf8-lf'),'actualGIFFrameIndex':idx,'timelineTick':t.get('index',idx),'timelineTimeMs':t.get('timeMs',sum(x.get('inspectionDurationMs',x.get('durationMs',0)) for x in tl[:idx])),'actualFrameDurationMs':duration,'actualDecodedFrameRGBA_SHA256':frameHash,'selection':{'preferredPart':part,'preferredPhase':phase,'policy':'first preferred authored phase with largest active same-skill FX bounding area; earliest tie, according to actual JSON timeline'},'activePartsAndPhases':ctx['fx'],'protectedBodiesAndTargets':ctx['protected'],'protectedUnionWith2pxPad':protected,'sourceCrop':crop,'croppedRGBA_SHA256':rgba(sample),'pixelsResized':False,'pixelScale':1,'nativeHeroScreenReference':126.5625,'facing':ctx['facing'],'panelMetadata':ctx['panel'],'actualCanonicalSourceBindings':current,'unchangedBodyBindings':bodybindings,'sourceTimelineEntry':t}
    if skill=='bladeOrbit':entry['selection']['policy']='Actual JSON contact-time960ms/frame12 with authored blade phase2 and first target contact; one source entity'
    return entry,sample
def run():
    ap=argparse.ArgumentParser();ap.add_argument('--final',action='store_true');args=ap.parse_args();lib,body,library=validate_library(args.final);cards=[];samples=[];pending=[]
    for skill in ORDER:
        try:e,im=choose_card(skill,lib,body,args.final);cards.append(e);samples.append(im)
        except (ValueError,FileNotFoundError) as ex:
            if args.final:raise
            pending.append({'skillId':skill,'reason':str(ex)})
    if not args.final:
        plan={'task':'N54-LSKILL-SHOWCASE','status':'PREFLIGHT ONLY; no final pages written','runtimeAudit':library,'cardsPlanned':cards,'pending':pending,'strictFinalRequires':'18 current skill IDs /49 canonical PNG actual SHA; every actual FHD proof/source/body binding; no placeholders','noFinalPNGWritten':True,'script':binding(__file__)};write(OUT/f'{PREFIX}-plan.json',plan);print(json.dumps({'preflight':True,'canonicalChecked':library['actualCheckedCanonical'],'cardsPlanned':len(cards),'pending':pending,'finalReady':library['strictFinalReady'] and not pending}));return
    require(len(cards)==18 and len(samples)==18,'FINAL REFUSED: must have exactly18 real cards');pages=[];buffers=[];font=ImageFont.load_default(size=20);small=ImageFont.load_default(size=16)
    for pageNo in range(3):
        subset=samples[pageNo*6:pageNo*6+6];cw=max(960,max(im.width for im in subset));ch=max(490,max(im.height for im in subset))+50;page=Image.new('RGB',(cw*2,ch*3),(20,17,30));d=ImageDraw.Draw(page)
        for pos,im in enumerate(subset):
            n=pageNo*6+pos;e=cards[n];col=pos%2;row=pos//2;x=col*cw;y=row*ch;d.rectangle((x,y,x+cw-1,y+49),fill='#171322');d.text((x+14,y+5),f'{n+1:02d}/18 {e["skillId"]} / {e["classId"].upper()}  |  PAGE {pageNo+1}/3',font=font,fill='#f0d5a1');d.text((x+14,y+29),f'Independent ART proof / NOT simultaneous gameplay / batch{e["batch"]} frame{e["actualGIFFrameIndex"]} / 1:1 pixels',font=small,fill='#cabdda');ix=x+(cw-im.width)//2;iy=y+50+(ch-50-im.height)//2;page.paste(im.convert('RGB'),(ix,iy));require(rgba(page.crop((ix,iy,ix+im.width,iy+im.height)))==e['croppedRGBA_SHA256'],'Paste changed actual proof pixels');e['page']=pageNo+1;e['pageImageRect']=[ix,iy,ix+im.width,iy+im.height];e['cardRect']=[x,y,x+cw,y+ch]
        buf=io.BytesIO();page.save(buf,format='PNG');data=buf.getvalue();p=OUT/f'{PREFIX}-page{pageNo+1:02d}.png';pages.append({'path':rel(p),'size':list(page.size),'sha256':hashlib.sha256(data).hexdigest(),'RGBA_SHA256':rgba(page),'cards':[e['skillId'] for e in cards[pageNo*6:pageNo*6+6]]});buffers.append((p,data))
    # Final recheck before any final output: all49 physical PNGs and current LF runtime.
    require(lfsha(OUT/'n54-legend-skills-runtime.json')==library['runtime']['sha256'],'Runtime changed while rendering')
    for e in library['canonicalFiles']:require(sha(ROOT/e['path'])==e['sha256'],'Canonical changed while rendering')
    for p,data in buffers:p.write_bytes(data)
    for e in cards:
        im=Image.open(OUT/f'{PREFIX}-page{e["page"]:02d}.png').convert('RGBA');require(rgba(im.crop(e['pageImageRect']))==e['croppedRGBA_SHA256'],'Saved page altered source crop pixels')
    report={'task':'N54-LSKILL-SHOWCASE','status':'FINAL ART CONTACT BOOK','skills':18,'currentCanonical':49,'pages':pages,'allCardPixelsCopiedExactly':True,'newActorOrFXArt':0,'imageGenCalls':0,'runtimeCapture':False,'runtimeIntegrationVerifiedByThisTask':False,'simultaneous18SkillGameplay':False,'library':library,'script':binding(__file__),'cards':cards};write(OUT/f'{PREFIX}.json',report)
    md=['# Legendary skill showcase — 18 independent art proofs','','Three pages / six skill cards per page. **These are independent composited ART proofs, not18 simultaneous skills in gameplay.**','','Every image is cropped from the actual encoded1920×1080 GIF and pasted at1:1 pixels. Hero reference remains126.5625screenpx. No actor/FX generation, resampling or runtime integration claim.','','| Page | Skills |','| --- | --- |']
    for p in pages:md.append(f'| [{Path(p["path"]).name}]({Path(p["path"]).name}) | {", ".join(p["cards"])} |')
    md+=['','Current library verified18/18skills and49/49canonical PNG byte SHAs before rendering. Runtime JSON binding uses **SHA256 of UTF-8 with LF**, PNG and GIF bindings use actual bytes. Each output crop is byte-equal in decoded RGBA to its source GIF frame crop after saving the PNG. Larger protected subjects expand card/page dimensions; pixels never shrink.','','| Skill | Actual source GIF | Frame / tick | Phase | Source crop |','| --- | --- | --- | --- | --- |']
    for e in cards:md.append(f'| {e["skillId"]} | [batch{e["batch"]} GIF]({Path(e["sourceGIF"]["path"]).name}) | {e["actualGIFFrameIndex"]} / {e["timelineTick"]} | {e["selection"]["preferredPart"]}:{e["selection"]["preferredPhase"]} | {e["sourceCrop"]} |')
    md+=['','Full per-card native/FHD crop SHA, actual encoded frame index/duration, exact source timeline, active parts/phases, actor/FX protected bounds, canonical source/body bindings and output page rectangles are in [showcase JSON](n54-legend-skills-showcase.json).','','The source producers provide separate full-motion GIFs linked above. This book confirms ART coverage and provenance only. Code owns integration, event mapping, count, damage, range, cooldown and real performance/balance/playtest evidence.']
    (OUT/f'{PREFIX}.md').write_text('\n'.join(md)+'\n',encoding='utf-8',newline='\n');print(json.dumps({'final':True,'skills':18,'canonical':49,'pageSizes':[p['size'] for p in pages],'pixelExact':True}))
if __name__=='__main__':
    try:run()
    except (ValueError,KeyError,FileNotFoundError) as ex:print(json.dumps({'error':str(ex),'finalPagesWritten':False}));raise SystemExit(2)
