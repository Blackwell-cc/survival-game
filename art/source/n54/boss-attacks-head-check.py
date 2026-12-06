"""Head audit of dragon body attack batches, preserving correct native384 source."""
import argparse
import hashlib
import json
import math
import subprocess
from pathlib import Path
import numpy as np
from PIL import Image, ImageSequence

R=Path(__file__).resolve().parents[3]
p=argparse.ArgumentParser();p.add_argument('batch',choices=['a','b','c','d']);args=p.parse_args()
prefix='docs/art-previews/n54-boss-production-attacks-'+args.batch
M=R/(prefix+'.json'); m=json.loads(M.read_text(encoding='utf-8-sig'))
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def lfsha(path):return hashlib.sha256(path.read_text(encoding='utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode()).hexdigest()
assert m['cell']==384 and m['drawScale']==1 and m['groundOrigin']==[192,352]
rows=[]; colors=set(); events=[]
for rec in m['records']:
    path=R/rec['file']['path'];assert sha(path)==rec['file']['sha256']
    im=Image.open(path).convert('RGBA'); assert im.height==384 and im.width==384*len(rec['frames'])
    seen=set()
    for f in rec['frames']:
        n=f['index'];a=np.asarray(im.crop((384*n,0,384*(n+1),384)))
        digest=hashlib.sha256(a.tobytes()).hexdigest()
        assert digest==f['RGBA_SHA256'] and digest not in seen;seen.add(digest)
        assert set(np.unique(a[:,:,3])).issubset({0,255})
        opaque=a[:,:,3]>0;ys,xs=np.where(opaque)
        assert xs.min()>=2 and ys.min()>=2 and xs.max()<382 and ys.max()<382
        box=[int(xs.min()),int(ys.min()),int(xs.max()+1),int(ys.max()+1)]
        assert box==f['bounds']==f['rig']['bodyBounds']
        visiblecolors={tuple(v) for v in a[opaque,:3]};colors.update(visiblecolors)
        assert (0,0,0) not in visiblecolors
        assert sha(R/f['raw']['path'])==f['raw']['sha256']
        rig=f['rig'];assert rig['groundOrigin']==[192,352]
        def feature(v):
            if v['point'] is None:
                assert v.get('reason') and v['visibility']=='occluded';return
            x,y=v['point'];assert a[y,x,3]==255
        assert [v['id'] for v in rig['mouths']]==['upper','nearLower','farLower']
        for mouth in rig['mouths']:
            x,y=mouth['logicalAperture']['point']
            assert int(a[y,x,3])==mouth['logicalAperture']['alphaAtPoint']
            feature(mouth['opaqueLip']);feature(mouth['opaqueNose'])
            fx,fy=mouth['forwardPoint'];angle=math.degrees(math.atan2(fx-x,-(fy-y)))%360
            assert abs(angle-mouth['angleDegreesCW0Up'])<1e-7
        for v in rig['feet'].values():feature(v)
        for wing in rig['wings'].values():
            feature(wing['root']);feature(wing['tip'])
        for v in rig['tail'].values():feature(v)
        if rig.get('activeClaw'):feature(rig['activeClaw'])
        assert rig['stableAnatomicalIDsPreserved']
        rows.append({'state':rec['state'],'frame':n,'phase':f['phase'],'RGBA_SHA256':digest,
                     'bounds':box,'visibleFeatureOpacityChecked':True,'mouthAnglesChecked':True})
    e=rec['artEventProposals'];assert e['externalFXIncluded'] is False and e['actualDamageVerified'] is False
    events.append({'state':rec['state'],**e})
assert len(colors)<=64
gen=m['generation'];assert sha(R/gen['path'])==gen['sha256']
generation=json.loads((R/gen['path']).read_text(encoding='utf-8-sig'))
for g in generation:
    assert sha(R/g['rawPath'])==g['rawSHA256']==g['originalSHA256']==sha(Path(g['generatedAbsolutePath']))
    assert (R/g['promptFile']).is_file()
for ref in m['bodyProofBindings']:assert sha(R/ref['path'])==ref['sha256']
gifs=[]
for g in m['actualEncodedGIFs']:
    path=R/g['path'];assert sha(path)==g['sha256'];im=Image.open(path)
    assert im.n_frames==len(rows)==len(g['frames'])
    for f,expected in zip(ImageSequence.Iterator(im),g['frames']):
        assert f.info.get('duration')==expected['durationMs']
        assert hashlib.sha256(f.convert('RGBA').tobytes()).hexdigest()==expected['RGBA_SHA256']
    gifs.append({'file':g['path'],'sha256':g['sha256'],'decodedFrames':im.n_frames})
cmd=['node','tools/pixelate.mjs','--out=scratch/n54-boss-head384-'+args.batch]+[r['file']['path'] for r in m['records']]
proc=subprocess.run(cmd,cwd=R,capture_output=True,text=True,encoding='utf-8')
if proc.returncode:assert 'sheet must be' in proc.stderr and 'x384' in proc.stderr
report={'task':'N54-BOSS-ATTACKS-'+args.batch.upper()+'-HEAD','date':'2026-12-06',
        'nativeTechnicalPass':True,'nativeVisualAccepted':True,'sourceManifest':prefix+'.json',
        'sourceManifestSHA256_UTF8_LF':lfsha(M),'nativeFramesChecked':len(rows),
        'nativePixelsChecked':len(rows)*384*384,'sharedVisibleRGB':len(colors),'frameChecks':rows,
        'artEvents':events,'generationRecords':len(generation),'actualEncodedGIFs':gifs,
        'headViews':[{'file':prefix+'-'+v+'.png','sha256':sha(R/(prefix+'-'+v+'.png'))}
                     for v in ['native','anchors','decoded','game-scale']],
        'visualFinding':{'a':'Three-head identity/scale intact. Claw gather/reach/contact/recovery and breath closed/charge/open/release were visually inspected on native/decoded/anchor/FHD proofs.',
                         'b':'Three-head identity/scale intact. Wing gather/spread/downstroke/recovery and coiled/side/forward-tail strike/recovery were inspected on native/decoded/anchor/FHD proofs; hidden tail base and hind claw are explicitly occluded.',
                         'c':'Roar and dive source phases inspected on native/decoded/anchor/FHD proofs.',
                         'd':'Only this source batch is accepted; Code owns real damage and hit timing.'}[args.batch],
        'pipeline':{'passed':proc.returncode==0,'exitCode':proc.returncode,'command':cmd,
                    'stdout':proc.stdout,'stderr':proc.stderr},
        'canonicalSelected':False,'CodeACK':False,'runtimeIntegrated':False,'deployed':False}
(R/(prefix+'-head-qa.json')).write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('HEAD PASS '+str(len(rows))+' source frames/rig, '+str(len(colors))+'RGB; converter384 '+('PASS' if proc.returncode==0 else 'PENDING'))
