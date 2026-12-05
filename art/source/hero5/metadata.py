"""Normalize measured producer rigs and independently check points against real pixels.
This writes a handoff manifest and diagnostic overlays; it never edits hero artwork.
"""
import argparse, hashlib, json, math
from pathlib import Path
from PIL import Image, ImageDraw

p=argparse.ArgumentParser()
p.add_argument('--classes',default='warrior,archer,assassin,cleric,mage')
p.add_argument('--out',default='docs/art-previews/hero5-runtime.json')
p.add_argument('--overlays',default='art/.scratch/hero5-anchors')
p.add_argument('--report-only',action='store_true')
a=p.parse_args();root=Path.cwd();plan=json.loads((root/'art/source/hero5/plan.json').read_text('utf8'))
sha=lambda data:hashlib.sha256(data).hexdigest()
classes=a.classes.split(',');result={'task':'HERO5','schemaVersion':1,'units':'nativeCellPixels','boxConvention':'maxima exclusive','display':plan['display'],'classes':{},'errors':[],'runtimeIntegrationClaimed':False}
def point(v):return isinstance(v,list) and len(v)==2 and all(isinstance(n,(int,float)) for n in v)
def box(v):return isinstance(v,list) and len(v)==4 and all(isinstance(n,(int,float)) for n in v)
def inside(v):return point(v) and 0<=v[0]<192 and 0<=v[1]<192
def angle(grip,tip):return math.degrees(math.atan2(tip[0]-grip[0],grip[1]-tip[1]))
for cls in classes:
    file=root/f'docs/art-previews/hero5-{cls}.json'
    out={'sourceManifest':str(file.relative_to(root)).replace('\\','/'),'states':{}}
    result['classes'][cls]=out
    if not file.exists():result['errors'].append({'class':cls,'code':'MISSING_CLASS_MANIFEST'});continue
    data=file.read_bytes();m=json.loads(data);out['sourceManifestSha256']=sha(data)
    source_states=m.get('states') or {s['state']:s for s in m.get('sheets',[])}
    canvas=Image.new('RGB',(1536,6*216),(38,53,55));draw=ImageDraw.Draw(canvas)
    for row,(state,policy) in enumerate(plan['states'].items()):
        e=source_states.get(state)
        def err(code,frame=None):result['errors'].append({'class':cls,'state':state,'frame':frame,'code':code})
        if not e:err('MISSING_STATE');continue
        src=root/e['file'];frames=e.get('frames',[])
        if not src.exists():err('MISSING_PNG');continue
        raw=src.read_bytes();im=Image.open(src).convert('RGBA')
        if e.get('sha256')!=sha(raw):err('STALE_PNG_HASH')
        if len(frames)!=policy['frames'] or im.size!=(192*policy['frames'],192):err('FRAME_COUNT_OR_SIZE');continue
        normalized=[]
        for index,fr in enumerate(frames):
            native=im.crop((index*192,0,(index+1)*192,192));alpha=native.getchannel('A')
            bbox=list(alpha.getbbox()) if alpha.getbbox() else None
            grip=fr.get('grip');fist=fr.get('fist')
            head=fr.get('head') or fr.get('headBox') or fr.get('headBoxIncludingHat') or fr.get('headBoxIncludingBrim') or fr.get('headBoxBrim')
            brim=fr.get('brim',fr.get('brimY',fr.get('brimRow',fr.get('hatBrim'))))
            tip=fr.get('weaponTip');emitter=fr.get('emitter');offhand=fr.get('offhand')
            ang=fr.get('weaponAngleDegrees',fr.get('weaponAngleDeg',fr.get('angle')))
            if fr.get('bodyBounds')!=bbox:err('BODY_BOUNDS_MISMATCH',index)
            if fr.get('groundPivot')!=[96,168]:err('GROUND_PIVOT',index)
            if grip is None:
                if state!='death' or not any(fr.get(k) for k in ['gripReason','anchorReason','pointsReview','landmarksStatus']):err('GRIP_MISSING_WITHOUT_REASON',index)
            else:
                if not inside(grip):err('GRIP_BOUNDS',index)
                elif alpha.getpixel(tuple(map(round,grip)))!=255:err('GRIP_NOT_OPAQUE',index)
                if not box(fist):err('FIST_MUST_BE_BOX',index)
                elif not(fist[0]<=grip[0]<fist[2] and fist[1]<=grip[1]<fist[3]):err('FIST_NOT_PRIMARY_GRIP_HAND',index)
            if not box(head):err('HEAD_BOX_MISSING',index)
            if not isinstance(brim,(int,float)) or not 0<=brim<192:err('BRIM_ROW_MISSING',index)
            for label,v in [('offhand',offhand),('weaponTip',tip),('emitter',emitter)]:
                if v is not None and not inside(v):err(label.upper()+'_BOUNDS',index)
            for ep in fr.get('emitters',[]):
                if not inside(ep.get('point')):err('EMITTER_ARRAY_BOUNDS',index)
                elif ep.get('onOpaquePixel') is True and alpha.getpixel(tuple(map(round,ep['point'])))!=255:err('EMITTER_ARRAY_NOT_OPAQUE',index)
            for cp in fr.get('chargePoints',[]):
                if not inside(cp):err('CHARGE_POINT_BOUNDS',index)
            axis_point=fr.get('weaponAxisPoint') or (fr.get('gemLightCenter') if cls in ['cleric','mage'] else None) or tip
            if grip is not None and inside(grip) and inside(axis_point):
                if not isinstance(ang,(int,float)):err('ANGLE_MISSING',index)
                elif abs((ang-angle(grip,axis_point)+180)%360-180)>4:err('ANGLE_NOT_ZERO_UP_CLOCKWISE',index)
            release=bool(fr.get('release') or fr.get('isRelease') or index in e.get('releaseFrames',[]))
            n={'index':index,'durationMs':fr.get('durationMs',round(1000/policy['fps'])),'groundPivot':[96,168],'bodyBounds':bbox,'headBoundsIncludingHat':head,'brim':brim,'grip':grip,'fist':fist,'offhand':offhand,'weaponTip':tip,'weaponAxisPoint':axis_point,'emitter':emitter,'weaponAngleDegrees':ang,'release':release}
            for k in ['arrowReleasePoint','bowGrip','secondaryGrip','secondaryFist','offhandFist','secondaryWeaponTip','weaponTips','chargePoints','activeBlade','emitterHand','gemLightCenter','gemCentre','emitters','emitterOnOpaquePixel','bookPoint','weaponTipRole','emitterRole','gripReason','pointsReview','landmarksStatus']:
                if k in fr:n[k]=fr[k]
            normalized.append(n)
            x=index*192;y=row*216+24;bg=Image.new('RGBA',(192,192),(38,53,55,255));bg.alpha_composite(native);canvas.paste(bg.convert('RGB'),(x,y))
            for b,color in [(head,'orange'),(fist,'yellow')]:
                if box(b):draw.rectangle((x+b[0],y+b[1],x+b[2]-1,y+b[3]-1),outline=color,width=1)
            if isinstance(brim,(int,float)):draw.line((x+36,y+brim,x+156,y+brim),fill=(140,140,140),width=1)
            for pt,color in [(grip,'lime'),(offhand,'cyan'),(tip,'magenta'),(emitter,'red')]:
                if inside(pt):draw.ellipse((x+pt[0]-2,y+pt[1]-2,x+pt[0]+2,y+pt[1]+2),outline=color,width=1)
        release_frames=[f['index'] for f in normalized if f['release']]
        if state in ['attack','cast'] and not release_frames:err('EXPLICIT_RELEASE_FRAME_MISSING')
        draw.text((4,row*216+4),state,fill='white')
        out['states'][state]={'file':e['file'],'sha256':sha(raw),'cell':[192,192],'frames':normalized,'fps':policy['fps'],'loop':policy['loop'],'holdLast':policy.get('holdLast',False),'releaseFrames':release_frames,'sourceMetadataFieldsPreserved':True}
    overlay=root/a.overlays/f'{cls}-anchors.png';overlay.parent.mkdir(parents=True,exist_ok=True);canvas.save(overlay);out['diagnosticOverlay']=str(overlay.relative_to(root)).replace('\\','/')
result['metadataPass']=not result['errors'];result['checkedClasses']=classes;result['allFiveClassesPresent']=len(classes)==5 and all(len(c['states'])==6 for c in result['classes'].values())
result['notAssessed']=['Visual identity/motion continuity','Semantic feature identity and active-hand/emission choice','Equipment/appearance layer compatibility','Runtime integration/playtest']
dest=root/a.out;dest.parent.mkdir(parents=True,exist_ok=True);dest.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
counts={}
for e in result['errors']:counts[e['code']]=counts.get(e['code'],0)+1
print(json.dumps({'classes':classes,'metadataPass':result['metadataPass'],'errorCounts':counts,'manifest':str(dest)},ensure_ascii=False))
raise SystemExit(0 if result['metadataPass'] or a.report_only else 1)
