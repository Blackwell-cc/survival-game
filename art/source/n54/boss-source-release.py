"""Unify and verify all40 authored dragon frames; selection requires a real384 COPY pass."""
import argparse
import hashlib
import json
import math
import shutil
import subprocess
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageSequence

R=Path(__file__).resolve().parents[3]
p=argparse.ArgumentParser();p.add_argument('--select-canonical',action='store_true');args=p.parse_args()
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def lfsha(path):return hashlib.sha256(path.read_text(encoding='utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode()).hexdigest()
def load(path):return json.loads((R/path).read_text(encoding='utf-8-sig'))
def save(path,value):(R/path).write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
paths=['docs/art-previews/n54-boss-production-movement.json']+[
    'docs/art-previews/n54-boss-production-attacks-'+x+'.json' for x in ['a','b','c']]+[
    'docs/art-previews/n54-boss-production-finale-contract.json']
palette=load('art/source/n54/boss-production/shared-palette.json')
frozen={tuple(c) for c in palette['RGB']};assert len(frozen)==64
states=[];allframes=[];union=set();sources=[];gifs=[];logicalmouths=0;opaquechecks=0;nullchecks=0;generation_count=0
for mp in paths:
    m=load(mp);assert m['cell']==384 and m['drawScale']==1 and m['groundOrigin']==[192,352]
    generation=m.get('generation',m.get('rawProvenance'));assert sha(R/generation['path'])==generation['sha256']
    gen=load(generation['path']);gen=gen['records'] if isinstance(gen,dict) else gen
    generation_count+=len(gen)
    for g in gen:
        assert sha(R/g['rawPath'])==g['rawSHA256']==g['originalSHA256']==sha(Path(g['generatedAbsolutePath']))
        pr=g['promptFile'];pr=pr['path'] if isinstance(pr,dict) else pr
        assert (R/pr).is_file()
        if 'literalPrompt' in g:assert (R/pr).read_text(encoding='utf-8-sig').replace('\r\n','\n').strip()==g['literalPrompt'].strip()
    refs=m.get('proofBodyBindings',m.get('bodyProofBindings',m.get('frozenBodyReferences',[])))
    for ref in refs:assert sha(R/ref['path'])==ref['sha256']
    sources.append({'file':mp,'sha256UTF8LF':lfsha(R/mp),'generationSnapshot':generation})
    for rec in m['records']:
        source=rec['file'];assert sha(R/source['path'])==source['sha256']
        im=Image.open(R/source['path']).convert('RGBA');count=len(rec['frames'])
        assert im.size==(384*count,384);frames=[];seen=set()
        for f in rec['frames']:
            i=f['index'];fr=im.crop((384*i,0,384*(i+1),384));a=np.asarray(fr)
            digest=hashlib.sha256(fr.tobytes()).hexdigest()
            assert digest==f.get('RGBA_SHA256',f.get('rgbaSHA256')) and digest not in seen;seen.add(digest)
            assert set(np.unique(a[:,:,3])).issubset({0,255})
            visible=a[:,:,3]>0;ys,xs=np.where(visible)
            assert xs.min()>=2 and ys.min()>=2 and xs.max()<382 and ys.max()<382
            cols={tuple(c) for c in a[visible,:3]};assert cols.issubset(frozen) and (0,0,0) not in cols;union.update(cols)
            bounds=[int(xs.min()),int(ys.min()),int(xs.max()+1),int(ys.max()+1)]
            assert bounds==f['bounds'];rig=f['rig'];assert rig['groundOrigin']==[192,352]
            assert rig.get('bodyBounds',rig.get('actualAlphaBounds'))==bounds
            def feature(v):
                global opaquechecks,nullchecks
                if v['point'] is None:
                    assert v.get('reason') and v['visibility']=='occluded';nullchecks+=1;return
                x,y=v['point'];assert a[y,x,3]==255;opaquechecks+=1
            mouths=[]
            assert [v['id'] for v in rig['mouths']]==['upper','nearLower','farLower']
            for mouth in rig['mouths']:
                x,y=mouth['logicalAperture']['point'];assert int(a[y,x,3])==mouth['logicalAperture']['alphaAtPoint'];logicalmouths+=1
                feature(mouth['opaqueLip']);feature(mouth['opaqueNose'])
                forward=mouth.get('forwardPoint',mouth.get('mouthForwardPoint'));fx,fy=forward
                angle=mouth.get('angleDegreesCW0Up',mouth.get('emissionAngleDegreesCW0Up'))
                assert abs((math.degrees(math.atan2(fx-x,-(fy-y)))%360)-angle)<1e-7
                mouths.append({'id':mouth['id'],'logicalAperture':mouth['logicalAperture'],
                               'opaqueLip':mouth['opaqueLip'],'opaqueNose':mouth['opaqueNose'],
                               'forwardPoint':forward,'angleDegreesCW0Up':angle})
            feet=rig['feet'];feet={v['id']:{k:x for k,x in v.items() if k!='id'} for v in feet} if isinstance(feet,list) else feet
            assert set(feet)=={'nearFore','farFore','nearHind','farHind'}
            for v in feet.values():feature(v)
            for w in rig['wings'].values():feature(w['root']);feature(w['tip'])
            for v in rig['tail'].values():feature(v)
            frame={'index':i,'phase':f.get('phase','authored-pose-'+str(i)),
                   'RGBA_SHA256':digest,'bounds':bounds,'boundsAreNotCollider':True,
                   'groundOrigin':[192,352],'mouths':mouths,'feet':feet,'wings':rig['wings'],'tail':rig['tail'],
                   'previewDurationMs':f.get('durationMsProposal',160),'runtimeTimingCodeOwned':True}
            for name in ['activeClaw','activeWing','activeTailTip','diveContact']:
                if rig.get(name):feature(rig[name]);frame[name]=rig[name]
            frames.append(frame);allframes.append({'state':rec['state'],'index':i,'image':fr,'digest':digest})
        event=rec['artEventProposals'];assert not event.get('externalFXIncluded',False) and not event.get('actualDamageVerified',False)
        active=event.get('activeFrameProposals',event.get('activeDamageFrames',event.get('contactFrames',[])))
        release=event.get('releaseFrameProposals',event.get('releaseFrames',[]))
        assert all(isinstance(i,int) and 0<=i<count for i in active+release)
        if rec['state']=='hurt':assert not active and not release
        filename=Path(source['path']).name
        states.append({'state':rec['state'],'sourceSheet':source,'file':source['path'],
                       'canonicalTarget':'art/incoming/'+filename,'canonicalSelected':False,
                       'cell':384,'frameCount':count,'drawScale':1,'groundOrigin':[192,352],
                       'origin':[.5,11/12],'frames':frames,'activeDamageFrameProposals':active,
                       'releaseFrameProposals':release,'originalArtEventProposals':event,
                       'loopProposal':rec['state'] in ['hover','move'],'CodeOwnsStateMachineAndTiming':True})
    giflist=m.get('actualEncodedGIFs',m.get('proof',{}).get('actualEncodedGIFs',[]))
    for g in giflist:
        path=R/g['path'];assert sha(path)==g['sha256'];im=Image.open(path)
        expected=g.get('frames',g.get('decodedFrames'));assert im.n_frames==len(expected)
        for fr,e in zip(ImageSequence.Iterator(im),expected):
            assert fr.info['duration']==e['durationMs']
            assert hashlib.sha256(fr.convert('RGBA').tobytes()).hexdigest()==e.get('RGBA_SHA256',e.get('decodedRGBA_SHA256'))
        gifs.append({'file':g['path'],'sha256':g['sha256'],'decodedFrames':im.n_frames})
expected={'hover':4,'move':4,'claw':4,'breath_charge':4,'wing_gust':4,'tail_sweep':4,'roar':4,'dive':4,'ultimate':6,'hurt':2}
assert {s['state']:s['frameCount'] for s in states}==expected and len(allframes)==40 and len(union)==64
assert logicalmouths==120 and sum(g['decodedFrames'] for g in gifs)==80
states.sort(key=lambda s:list(expected).index(s['state']))

command=['node','tools/pixelate.mjs','--out=scratch/n54-boss-full40']+[s['sourceSheet']['path'] for s in states]
proc=subprocess.run(command,cwd=R,capture_output=True,text=True,encoding='utf-8')
pipeline_pass=proc.returncode==0
if pipeline_pass:
    for s in states:
        src=R/s['sourceSheet']['path'];out=R/'scratch/n54-boss-full40'/src.name
        assert sha(src)==sha(out) and Image.open(src).convert('RGBA').tobytes()==Image.open(out).convert('RGBA').tobytes()
else:
    assert 'sheet must be' in proc.stderr and 'x384' in proc.stderr
if args.select_canonical:
    assert pipeline_pass,'Cannot select until the real upstream384 converter passes all10.'
    for s in states:
        target=R/s['canonicalTarget'];src=R/s['sourceSheet']['path']
        if target.exists():assert sha(target)==sha(src),'Unexpected existing boss art; review replacement first.'
        shutil.copyfile(src,target);s['file']=s['canonicalTarget'];s['canonicalSelected']=True

atlas=Image.new('RGBA',(8*384,5*410+65),'#211b2c');d=ImageDraw.Draw(atlas)
font=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',18)
d.text((12,12),'N54 SELECTED THREE-HEAD DRAGON / ALL40 AUTHORED NATIVE384 FRAMES / '+('COPY384 PASS' if pipeline_pass else 'SOURCE PASS / CONVERTER384 PENDING'),font=font,fill='#ead6b2')
lookup={(v['state'],v['index']):v for v in allframes}
flat=[(s['state'],f['index']) for s in states for f in s['frames']]
for n,key in enumerate(flat):
    x=n%8*384;y=n//8*410+65;d.text((x+5,y),key[0]+':'+str(key[1]),font=font,fill='#ead6b2')
    atlas.alpha_composite(lookup[key]['image'],(x,y+24))
atlaspath='docs/art-previews/n54-boss-all-40-native.png';atlas.convert('RGB').save(R/atlaspath)
qa={'task':'N54-BOSS-FULL40-HEAD','date':'2026-12-06','nativeTechnicalPass':True,'nativeVisualAccepted':True,
    'authoredFrames':40,'sheets':10,'nativePixelsChecked':5898240,'nativeRGBABytesChecked':23592960,
    'sharedVisibleRGB':len(union),'logicalMouthsChecked':logicalmouths,
    'opaqueFeatureSamplesChecked':opaquechecks,'hiddenFeatureSamplesWithReasons':nullchecks,
    'rawGenerationRecordsIncludingRejected':generation_count,'immutableSourceManifests':sources,
    'actualEncodedGIFs':gifs,'actualDecodedFrames':80,'atlas':{'file':atlaspath,'sha256':sha(R/atlaspath)},
    'headVisualScope':'Head opened native, anchors, decoded native/FHD and facing proofs for all five source batches. Final ultimate/hurt retain three heads/four legs; two bad extra-leg phases were corrected by builtin editing before selection. Source pixels/actual sockets pass; this is not gameplay or balance verification.',
    'pipeline':{'passed':pipeline_pass,'converterFileSHA256':sha(R/'tools/pixelate.mjs'),
                'command':command,'exitCode':proc.returncode,'stdout':proc.stdout,'stderr':proc.stderr},
    'canonicalSelected':args.select_canonical,'CodeACK':False,'runtimeIntegrated':False,'deployed':False}
save('docs/art-previews/n54-boss-full40-head-qa.json',qa)
runtime={'task':'N54-BOSS','schemaVersion':1,'date':'2026-12-06',
         'status':'ready-to-integrate' if args.select_canonical else 'source-complete-pending-converter384',
         'ownerSelectedIdentity':'A / three heads / heavy purple-gold armour / teal mouth energy',
         'authoredFrames':40,'sheets':10,'cell':384,'drawScale':1,'groundOrigin':[192,352],
         'origin':[.5,11/12],'neutralBodyWorldHeightMeasured':330.9,'splitIntoTiles':False,
         'coordinatePolicy':{'featurePoints':'integer native pixel indexes; render atXY+.5 consistently',
                             'continuousOrigin':'image-edge coordinates [192,352]',
                             'mirrorPixelPoint':'[383-x,y]','mirrorContinuousPoint':'[384-x,y]',
                             'mirrorBox':'[384-x1,y0,384-x0,y1]',
                             'angleConvention':'0 up,90 right,180 down,270 left; screenY down',
                             'mirrorAngle':'(360-angle)%360','anatomicalIDsStayStable':True},
         'states':states,'pipelinePassed':pipeline_pass,'canonicalSelected':args.select_canonical,
         'externalFireRuntime':'docs/art-previews/n54-boss-fire-runtime.json',
         'environmentRuntime':'docs/art-previews/n54-lair-runtime.json',
         'headQA':'docs/art-previews/n54-boss-full40-head-qa.json',
         'eventPolicy':'Active/release frame indices are art proposals. Code owns authoritative hit/AI/range/damage/cooldowns and world hitboxes. Never apply damage once per rendered FX frame or use alpha bounds as collider.',
         'CodeACK':False,'runtimeIntegrated':False,'deployed':False}
save('docs/art-previews/n54-boss-runtime.json',runtime)
if args.select_canonical:
    folder=R/'art/source/n54/boss-delivery';folder.mkdir(parents=True,exist_ok=True)
    save('art/source/n54/boss-delivery/registry.json',{'assets':[{'file':Path(s['file']).name,
         'size':[s['cell']*s['frameCount'],s['cell']],'cell':384,'frames':s['frames']} for s in states]})
    config=load('art/asset-selection.json');assert not any(g['id']=='N54-BOSS' for g in config['groups'])
    config['groups'].append({'id':'N54-BOSS','title':'มังกร A สามหัว 384single — 10ท่า40เฟรม',
        'phase':1,'pr':16,'preview':atlaspath,'animation':'docs/art-previews/n54-boss-production-finale-ultimate-game-scale.gif',
        'notes':'docs/art-previews/n54-boss-full40-handoff.md','mode':'native-sheet',
        'manifest':'art/source/n54/boss-delivery/registry.json','runtimeManifest':'docs/art-previews/n54-boss-runtime.json',
        'files':[Path(s['file']).name for s in states],
        'defaultUsage':{'status':'ready-to-integrate','description':'Headตรวจครบ40และCOPY384ผ่านจริง รอCodeนำเข้า',
                        'evidence':'docs/art-previews/n54-boss-full40-head-qa.json',
                        'CodeACK':False,'runtimeIntegrated':False,'deployed':False}})
    save('art/asset-selection.json',config)
print('HEAD native/source PASS40, all120mouths/80decoded, palette64. ActualCOPY384 '+('PASS' if pipeline_pass else 'PENDING')+'. Canonical selected='+str(args.select_canonical))
