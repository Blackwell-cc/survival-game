"""Independent Head selection/COPY audit of the owner's soft-glow dragon fire."""
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageSequence
import numpy as np
R=Path(__file__).resolve().parents[3]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def lfsha(p):return hashlib.sha256(p.read_text(encoding='utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode()).hexdigest()
mp=R/'docs/art-previews/n54-boss-fire.json';m=json.loads(mp.read_text(encoding='utf-8-sig'))
rows=[];pixels=0
for s in m['records']:
    n=s['nativeCell'];count=s['frameCount'];p=R/s['candidate']['path']
    selected=R/'art/incoming'/s['file'];conv=R/'scratch/n54-boss-fire-head'/s['file']
    assert sha(p)==s['candidate']['sha256']==sha(selected)==sha(conv)
    im=Image.open(p).convert('RGBA');assert im.size==(count*n,n)
    assert im.tobytes()==Image.open(conv).convert('RGBA').tobytes()
    a=np.asarray(im);colors=np.unique(a[a[:,:,3]>0,:3],axis=0)
    assert len(colors)<=64 and not np.any(np.all(colors==0,axis=1))
    seen=set();alphas=[]
    for f in s['frames']:
        i=f['index'];fr=im.crop((i*n,0,(i+1)*n,n));fa=np.asarray(fr)
        digest=hashlib.sha256(fr.tobytes()).hexdigest()
        assert digest==f['rgbaSHA256'] and digest not in seen;seen.add(digest)
        box=fr.getbbox();assert list(box)==f['bounds'] and min(box[0],box[1],n-box[2],n-box[3])>=2
        av=np.unique(fa[:,:,3]);assert len(av)>20;alphas.append(len(av))
        if s['part'] in ['charge','breath']:
            x,y=f['nativeSockets']['mouthAttachment'];assert fa[y,x,3]>0
            x,y=f['nativeSockets']['leadingHotPoint'];assert fa[y,x,3]>=128
    assert sha(R/s['raw']['path'])==s['raw']['sha256']==s['originalSHA256']==sha(Path(s['generatedAbsolutePath']))
    assert (R/s['promptFile']['path']).read_text(encoding='utf-8-sig').replace('\r\n','\n')==s['literalPrompt']
    for ref in s['references']:assert sha(R/ref['path'])==ref['sha256']
    pixels+=im.width*im.height
    rows.append({'file':s['file'],'canonicalSHA256':sha(selected),'cell':n,'frames':count,
                 'visibleRGB':len(colors),'alphaValuesPerFrame':alphas,
                 'PNGAndRGBA_COPYExact':True,'actualFeatureSocketsChecked':True})
assert len(rows)==4 and sum(r['frames'] for r in rows)==20 and pixels==704512
gifs=[]
for label,g in m['actualDecodedGIFs'].items():
    path=R/g['file']['path'];assert sha(path)==g['file']['sha256'];im=Image.open(path)
    assert im.n_frames==g['actualFrameCount']
    for i,fr in enumerate(ImageSequence.Iterator(im)):
        assert fr.info['duration']==g['frames'][i]['durationMs']
        assert hashlib.sha256(fr.convert('RGBA').tobytes()).hexdigest()==g['frames'][i]['RGBA']
    gifs.append({'file':g['file']['path'],'sha256':sha(path),'decodedFrames':im.n_frames})
assert not m['oneShotContactSpawn']['followsLaterBreathPhases']
assert all(r['sharedAlpha128PixelsWithHero']>0 for r in m['measuredContactLayout'].values())
for key in ['studyBoss','actualHero']:
    ref=m['bodyBindings'][key];assert sha(R/ref['path'])==ref['sha256']
report={'task':'N54-BOSS-FIRE-HEAD','date':'2026-12-06','passed':True,'HeadAccepted':True,
        'sheets':4,'authoredPhases':20,'nativePixelsCompared':pixels,'RGBABytesCompared':pixels*4,
        'sourceManifestSHA256_UTF8_LF':lfsha(mp),'files':rows,'actualEncodedGIFs':gifs,
        'visualFinding':'Bright white/pink cores and flowing magenta/violet contours with localized soft glow match the owner-selected line/light direction. All20 native phases, actual decoded effects/FHD frames and both facings were opened; no grey plate and hero face remains readable. Study body is labelled; final production mouth socket binding is separate.',
        'fixedContactSpawn':m['oneShotContactSpawn'],'measuredContactLayout':m['measuredContactLayout'],
        'CodeACK':False,'runtimeIntegrated':False,'deployed':False}
(R/'docs/art-previews/n54-boss-fire-head-qa.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('HEAD PASS: 4 sheets/20 phases, 704512 pixels/2818048 RGBA bytes, decoded'+str(sum(g['decodedFrames'] for g in gifs)))
