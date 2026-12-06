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
manifests = ['art/source/n54/lair-ground/decals-manifest.json',
             'art/source/n54/lair-props/batch01/manifest.json']
for mp in manifests:
    m = json.loads((R/mp).read_text(encoding='utf-8-sig'))
    for s in m['records']:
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
            result.update(blackBodyPixels=0,blackFloorShadowPixels=int(black.sum()),
                          bodyBaseRow=h-2,footprintVerticesOnActualBody=True)
        else:
            assert not black.any()
            assert s['collider'] is None and s['damageOrDangerArea'] is None
            assert not visible[:2].any() and not visible[-2:].any()
            assert not visible[:,:2].any() and not visible[:,-2:].any()
            result.update(coverage=float(visible.mean()),collider=None,damageOrDangerArea=None)
        rows.append(result)

views = ['n54-lair-ground-decals-native-overlay.png','n54-lair-ground-decals-gameview-1920.png',
         'n54-lair-props-batch01-native.png','n54-lair-props-batch01-gameview.png']
report = {'task':'N54-LAIR-EDGE-CHECKPOINT01','date':'2026-12-06','reviewer':'Head',
          'passed':True,'files':rows,'nativePixelsCompared':sum(r['nativeSize'][0]*r['nativeSize'][1] for r in rows),
          'headVisualReview':[{'file':'docs/art-previews/'+v,'sha256':sha(R/'docs/art-previews'/v)} for v in views],
          'visualFinding':'Two sparse irregular decals and five complete purple-ash/aged-gold edge objects match selected scorched city. Shadow kept in floor band; centre remains clear in art composition.',
          'CodeACK':False,'runtimeIntegrated':False,'deployed':False,
          'scope':'New static lair pieces only; actual collision and layout testing belongs to Code.'}
(R/'docs/art-previews/n54-lair-edge-head-qa.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('HEAD PASS: '+str(len(rows))+' pieces, '+str(report['nativePixelsCompared'])+' native pixels; exact conversion and masks.')
