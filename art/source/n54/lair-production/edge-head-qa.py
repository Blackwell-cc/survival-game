"""Independent validation of selected lair decals and completed static prop batches."""
import hashlib
import json
from pathlib import Path
import numpy as np
from PIL import Image

R = Path(__file__).resolve().parents[4]
OUT = R / 'scratch/n54-lair-head/remaining07'
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def rgba(p): return np.asarray(Image.open(p).convert('RGBA'))
rows = []
manifests = ['art/source/n54/lair-ground/decals-manifest.json'] + [
    str(p.relative_to(R)).replace('\\','/') for p in sorted((R/'art/source/n54/lair-props').glob('batch*/manifest.json'))]
for mp in manifests:
    m = json.loads((R/mp).read_text(encoding='utf-8-sig'))
    for s in m['records']:
        if s.get('frameCount'):
            continue
        prop = 'nativePath' in s
        npth = R/(s['nativePath'] if prop else s['native']['path'])
        cpth = R/(s['candidateIncomingPath'] if prop else s['candidate']['path'])
        ns = s['nativeSHA256'] if prop else s['native']['sha256']
        cs = s['candidateIncomingSHA256'] if prop else s['candidate']['sha256']
        selected = R/'art/incoming'/s['file']
        assert sha(npth) == ns and sha(cpth) == cs == sha(selected)
        assert sha(R/s['raw']['path']) == s['raw']['sha256'] == s['originalSHA256']
        assert sha(Path(s['generatedAbsolutePath'])) == s['originalSHA256']
        for ref in s['references']:
            assert sha(R/ref['path']) == ref['sha256']
        literal = (R/s['promptFile']['path']).read_text(encoding='utf-8-sig').replace('\r\n','\n')
        assert literal.strip() == s['literalPrompt'].strip()
        a, c, o = rgba(npth), rgba(cpth), rgba(OUT/s['file'])
        h,w = a.shape[:2]; factor = 3 if prop else 4
        assert [w,h] == s['nativeSize']
        assert np.array_equal(np.repeat(np.repeat(a,factor,axis=0),factor,axis=1),c)
        assert np.array_equal(a,o)
        assert set(np.unique(a[:,:,3])).issubset({0,255})
        visible = a[:,:,3] > 0
        colors = np.unique(a[visible,:3],axis=0)
        assert len(colors) <= (48 if prop else 32)
        black = (a[:,:,:3]==0).all(2) & visible
        result = {'file':s['file'],'canonicalSHA256':cs,'nativeSHA256':ns,
                  'nativeSize':[w,h],'visibleRGB':len(colors),'integerScale':factor,
                  'fullRGBAExact':True,'rawOriginalByteExact':True,'alpha':[0,255]}
        if prop:
            for mask in ['bodyMask','shadowMask']:
                assert sha(R/s[mask]['path']) == s[mask]['sha256']
            body = np.asarray(Image.open(R/s['bodyMask']['path'])) > 0
            shadow = np.asarray(Image.open(R/s['shadowMask']['path'])) > 0
            assert np.array_equal(shadow,black)
            assert not np.any(body & shadow) and np.array_equal(body | shadow,visible)
            assert np.where(body)[0].max() == h-2
            if shadow.any():
                ys,xs = np.where(shadow)
                assert ys.min() >= h-12 and ys.max() <= h-3
                assert xs.min() >= 2 and xs.max() <= w-3
            for x,y in s['blockingFootprint']:
                assert body[y,x] and not shadow[y,x]
            if s['fireAttachment']:
                x,y=s['fireAttachment']['native']
                assert body[y,x] and a[y,x,3]==255
                gx,gy=s['groundOrigin']
                assert s['fireAttachment']['worldOffsetFromGroundOrigin']==[(x-gx)*.5,(y-gy)*.5]
            result.update(blackBodyPixels=0,blackFloorShadowPixels=int(black.sum()),
                          bodyBaseRow=h-2,footprintVerticesOnActualBody=True)
        else:
            assert not black.any()
            assert s['collider'] is None and s['damageOrDangerArea'] is None
            assert not visible[:2].any() and not visible[-2:].any()
            assert not visible[:,:2].any() and not visible[:,-2:].any()
            result.update(coverage=float(visible.mean()),collider=None,damageOrDangerArea=None)
        rows.append(result)
    if 'archPairContract' in m:
        pair=m['archPairContract']; pw,ph=pair['nativePairCanvas']
        combined=Image.new('RGBA',(pw,ph))
        for name,offset in [('left',pair['leftOffset']),('right',pair['rightOffset'])]:
            s=next(s for s in m['records'] if s['file']=='lair_prop_broken_arch_'+name+'.png')
            combined.alpha_composite(Image.open(R/s['nativePath']).convert('RGBA'),tuple(offset))
        x0,y0,x1,y1=pair['clearMiddleNativeRect']
        assert np.asarray(combined)[y0:y1,x0:x1,3].sum()==0
        assert pair['middleCollider'] is None and pair['clearWidthWorld']==(x1-x0)*.5

views = ['n54-lair-ground-decals-native-overlay.png','n54-lair-ground-decals-gameview-1920.png']
for mp in manifests[1:]:
    batch=json.loads((R/mp).read_text(encoding='utf-8-sig'))['batch']
    views += ['n54-lair-props-batch'+batch+'-native.png','n54-lair-props-batch'+batch+'-gameview.png']
    if batch=='02':
        views += ['n54-lair-props-batch02-arch-passage.png','n54-lair-props-batch02-bowl-attachment.png']
    if batch=='03':
        views += ['n54-lair-props-batch03-anchors.png','n54-lair-props-batch03-gameview-decoded.png']
report = {'task':'N54-LAIR-EDGE-HEAD','date':'2026-12-06','reviewer':'Head',
          'passed':True,'files':rows,'nativePixelsCompared':sum(r['nativeSize'][0]*r['nativeSize'][1] for r in rows),
          'headVisualReview':[{'file':'docs/art-previews/'+v,'sha256':sha(R/'docs/art-previews'/v)} for v in views],
          'visualFinding':'Sparse irregular decals and complete purple-ash/aged-gold edge objects match selected scorched city. Shadow kept in floor band; centre remains clear in art composition. Arch opening and brazier bowl attachment are separately inspected where present.',
          'CodeACK':False,'runtimeIntegrated':False,'deployed':False,
          'scope':'New static lair pieces only; actual collision and layout testing belongs to Code.'}
(R/'docs/art-previews/n54-lair-edge-head-qa.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('HEAD PASS: '+str(len(rows))+' pieces, '+str(report['nativePixelsCompared'])+' native pixels; exact conversion and masks.')
