"""Head source/rig audit. Correct 384 production is not substituted for a missing converter."""
import hashlib
import json
import math
import subprocess
from pathlib import Path
from PIL import Image, ImageSequence
import numpy as np

R=Path(__file__).resolve().parents[3]
M=R/'docs/art-previews/n54-boss-production-movement.json'
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def lh(p): return hashlib.sha256(p.read_text(encoding='utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode('utf-8')).hexdigest()
m=json.loads(M.read_text(encoding='utf-8-sig')); checks=[]; union=set(); pixels=0
assert m['cell']==384 and m['drawScale']==1 and m['groundOrigin']==[192,352]
for rec in m['records']:
    path=R/rec['file']['path']; assert sha(path)==rec['file']['sha256']
    im=Image.open(path).convert('RGBA'); assert im.size==(1536,384)
    unique=set()
    for f in rec['frames']:
        i=f['index']; a=np.asarray(im.crop((384*i,0,384*(i+1),384)))
        digest=hashlib.sha256(a.tobytes()).hexdigest(); assert digest==f['rgbaSHA256']
        assert digest not in unique; unique.add(digest)
        assert set(np.unique(a[:,:,3])).issubset({0,255})
        visible=a[:,:,3]>0; ys,xs=np.where(visible)
        assert xs.min()>=2 and ys.min()>=2 and xs.max()<382 and ys.max()<382
        bounds=[int(xs.min()),int(ys.min()),int(xs.max()+1),int(ys.max()+1)]
        assert bounds==f['bounds']==f['rig']['actualAlphaBounds']
        colors={tuple(v) for v in a[visible,:3]}; union.update(colors)
        assert (0,0,0) not in colors
        rig=f['rig']; assert rig['groundOrigin']==[192,352]
        def opaque(p):
            if p['point'] is None:
                assert p.get('reason') and p['visibility']=='occluded'
                return
            x,y=p['point']; assert a[y,x,3]==255
        assert [v['id'] for v in rig['mouths']]==['upper','nearLower','farLower']
        for mouth in rig['mouths']:
            x,y=mouth['logicalAperture']['point']
            assert int(a[y,x,3])==mouth['logicalAperture']['alphaAtPoint']
            opaque(mouth['opaqueLip']); opaque(mouth['opaqueNose'])
            fx,fy=mouth['mouthForwardPoint']; angle=math.degrees(math.atan2(fx-x,-(fy-y)))%360
            assert abs(angle-mouth['emissionAngleDegreesCW0Up'])<1e-7
        for p in rig['feet']: opaque(p)
        for wing in rig['wings'].values():
            opaque(wing['root']); opaque(wing['tip'])
        for p in rig['tail'].values(): opaque(p)
        assert rig['mirror']['stableAnatomicalIDsUnchanged']
        pixels+=384*384
        checks.append({'state':rec['state'],'frame':i,'rgbaSHA256':digest,'bounds':bounds,
                       'opaqueFeaturesChecked':True,'logicalMouthAlphaRecorded':True,
                       'groundOrigin':[192,352],'mouthAngleMeasured':True})
assert len(checks)==8 and len(union)<=64
generation_path=R/m['rawProvenance']['path']
assert sha(generation_path)==m['rawProvenance']['sha256']
generation=json.loads(generation_path.read_text(encoding='utf-8-sig'))
for g in generation:
    assert sha(R/g['rawPath'])==g['originalSHA256']==g['rawSHA256']
    assert sha(Path(g['generatedAbsolutePath']))==g['originalSHA256']
    assert (R/g['promptFile']).is_file()
for ref in m['proofBodyBindings']:
    assert sha(R/ref['path'])==ref['sha256']
gifchecks=[]
for g in m['actualEncodedGIFs']:
    p=R/g['path']; assert sha(p)==g['sha256']
    gif=Image.open(p); assert gif.n_frames==8
    for f,expected in zip(ImageSequence.Iterator(gif),g['frames']):
        assert f.info.get('duration')==expected['durationMs']
        assert hashlib.sha256(f.convert('RGBA').tobytes()).hexdigest()==expected['decodedRGBA_SHA256']
    gifchecks.append({'file':g['path'],'sha256':g['sha256'],'decodedFrames':8})
command=['node','tools/pixelate.mjs','--out=scratch/n54-boss-head384']+[r['file']['path'] for r in m['records']]
process=subprocess.run(command,cwd=R,capture_output=True,text=True,encoding='utf-8')
passed=process.returncode==0
if not passed:
    assert 'got 1536x384' in process.stderr and 'sheet must be' in process.stderr
report={'task':'N54-BOSS-FIRST8-HEAD','date':'2026-12-06','nativeVisualAccepted':True,
        'nativeTechnicalPass':True,'nativePixelsChecked':pixels,'sharedVisibleRGB':len(union),
        'checks':checks,'originalGenerationRecords':len(generation),'actualGIFs':gifchecks,
        'sourceManifestSHA256_UTF8_LF':lh(M),'sourceManifestFile':str(M.relative_to(R)).replace('\\','/'),
        'visualFinding':'Three-head identity and body scale retained. Revised move contact/passing frames remove the prior torso X jump. Four hover wingbeat phases and alternating foreleg contacts were inspected on decoded native and FHD proofs. This accepts first8 source frames only.',
        'headViews':[{'file':p,'sha256':sha(R/p)} for p in [
            'docs/art-previews/n54-boss-production-movement-native.png',
            'docs/art-previews/n54-boss-production-movement-decoded.png',
            'docs/art-previews/n54-boss-production-movement-anchors.png',
            'docs/art-previews/n54-boss-production-movement-game-scale.png']],
        'pipeline':{'passed':passed,'exitCode':process.returncode,'command':command,
                    'stdout':process.stdout,'stderr':process.stderr,
                    'status':'passed' if passed else 'pending upstream converter384 publication; no tool edits or downscaling'},
        'canonicalSelected':False,'CodeACK':False,'runtimeIntegrated':False,'deployed':False}
(R/'docs/art-previews/n54-boss-production-movement-head-qa.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('HEAD source/rig PASS8, palette '+str(len(union))+', decoded16; actual converter384 '+('PASS' if passed else 'PENDING'))
