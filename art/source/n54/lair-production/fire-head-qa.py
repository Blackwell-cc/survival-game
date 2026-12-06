"""Independent native COPY, source and encoded-frame audit of the environmental brazier fire."""
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageSequence
import numpy as np
R=Path(__file__).resolve().parents[4]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
mp=R/'art/source/n54/lair-props/batch03/manifest.json'
m=json.loads(mp.read_text(encoding='utf-8-sig'));s=next(x for x in m['records'] if x.get('frameCount'))
p=R/s['nativePath'];sel=R/'art/incoming'/s['file'];conv=R/'scratch/n54-lair-head/remaining07'/s['file']
assert sha(p)==s['nativeSHA256']==sha(sel)==sha(conv)==s['candidateIncomingSHA256']
im=Image.open(p).convert('RGBA');assert im.size==(512,128)
a=np.asarray(im);assert len(np.unique(a[a[:,:,3]>0,:3],axis=0))<=64
assert set(np.unique(a[:,:,3])).issubset({0,64,128,192,255})
assert Image.open(conv).convert('RGBA').tobytes()==im.tobytes()
seen=set()
for f in s['frames']:
    i=f['index'];fr=im.crop((128*i,0,128*(i+1),128));h=hashlib.sha256(fr.tobytes()).hexdigest()
    assert h==f['rgbaSha256'] and h not in seen;seen.add(h)
    box=fr.getbbox();assert min(box[0],box[1],128-box[2],128-box[3])>=2
    assert f['nativeOrigin']==[64,112] and fr.getpixel((64,112))[3]>=64
assert sha(R/s['unchangedBase']['path'])==s['unchangedBase']['sha256']
assert s['targetNativeSocket']==[64,41] and s['blockingFootprint'] is None
for g in m['records']+m['history']:
    assert sha(R/g['raw']['path'])==g['originalSHA256']==sha(Path(g['generatedAbsolutePath']))
    prompt=(R/g['promptFile']['path']).read_text(encoding='utf-8-sig').strip()
    assert prompt==g['literalPrompt'].strip()
    for ref in g['references']:assert sha(R/ref['path'])==ref['sha256']
v=json.loads((R/'docs/art-previews/n54-lair-props-batch03.json').read_text(encoding='utf-8-sig'))
gifs=[]
for suffix,g in v['preview']['actualDecodedGIFs'].items():
    path=R/'docs/art-previews'/('n54-lair-props-batch03-'+suffix)
    assert sha(path)==g['sha256'];gi=Image.open(path);assert gi.n_frames==4
    for i,fr in enumerate(ImageSequence.Iterator(gi)):
        assert fr.info['duration']==g['durationMs'][i]==160
        assert hashlib.sha256(fr.convert('RGBA').tobytes()).hexdigest()==g['frameRGBA'][i]
    gifs.append({'file':str(path.relative_to(R)).replace('\\','/'),'sha256':sha(path),'decodedFrames':4})
report={'task':'N54-LAIR-BRAZIER-HEAD','date':'2026-12-06','passed':True,'nativeFrames':4,
        'nativePixelsCompared':65536,'nativeRGBABytesCompared':262144,'canonicalSHA256':sha(sel),
        'rawOriginalsIncludingRejectedHistory':4,'actualEncodedGIFs':gifs,
        'bowlSocket':[64,41],'fireOrigin':[64,112],'baseUnchanged':True,'collider':None,
        'visualFinding':'Four changing teal flame silhouettes remain rooted in the unchanged bowl. Native/anchor/FHD and decoded4 fire/gameview frames were opened. Rim/prong occlusion uses existing base pixels. Decoration only; no new damage rule.',
        'CodeACK':False,'runtimeIntegrated':False,'deployed':False}
(R/'docs/art-previews/n54-lair-fire-head-qa.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('HEAD PASS: brazier COPY byte/RGBA exact4 +decoded8; unchanged base socket.')
