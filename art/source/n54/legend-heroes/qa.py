"""Independent byte/pixel checks for the selected static covers and eight separate FX sheets."""
from pathlib import Path
from PIL import Image
import hashlib,json
own=Path(__file__).resolve().parent;root=own.parents[3];out=root/'docs/art-previews'
meta=json.loads((out/'n54-legend-hero-fx.json').read_text(encoding='utf-8'))
assert not meta['missing'],meta['missing']
assert len(meta['layers'])==8
checks=[]
for key,entry in meta['layers'].items():
    p=root/entry['output'];im=Image.open(p).convert('RGBA');cell=entry['cell']
    assert im.size==(cell*4,cell),(key,im.size)
    assert hashlib.sha256(p.read_bytes()).hexdigest()==entry['sha256']
    alpha=set(im.getchannel('A').get_flattened_data());assert alpha<={0,64,128,192,255},(key,alpha)
    colours={v[:3] for v in im.get_flattened_data() if v[3]};assert len(colours)<=64,(key,len(colours))
    frame_checks=[]
    for n in range(4):
        f=im.crop((n*cell,0,(n+1)*cell,cell));box=f.getbbox();assert box and box[0]>0 and box[1]>0 and box[2]<cell and box[3]<cell,(key,n,box)
        assert hashlib.sha256(f.tobytes()).hexdigest()==entry['frameSha256'][n]
        if key=='mage-staff-flame':assert f.getpixel(tuple(entry['origin']))[3]==0,(key,n,'core aperture not aligned')
        frame_checks.append({'frame':n,'bounds':box,'sha256':hashlib.sha256(f.tobytes()).hexdigest()})
    assert len(set(entry['frameSha256']))==4,(key,'phases identical')
    checks.append({'key':key,'rgbColours':len(colours),'alpha':sorted(alpha),'frames':frame_checks,'sha256':entry['sha256']})
generation=json.loads((own/'generation.json').read_text(encoding='utf-8'))
assert len(generation)==10
for entry in generation:
    assert hashlib.sha256((own/entry['raw']).read_bytes()).hexdigest()==entry['originalSha256']
bodies=[]
for cls in ['warrior','mage']:
    p=own/f'{cls}-static-cover.png';im=Image.open(p).convert('RGBA')
    assert im.size==(256,256)
    assert set(im.getchannel('A').get_flattened_data())=={0,255}
    assert im.getbbox()[3]==169
    assert len({v[:3] for v in im.get_flattened_data() if v[3]})<=64
    bodies.append({'class':cls,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'bounds':im.getbbox()})
for suffix in ['effects','effects-detail']:
    p=out/f'n54-legend-hero-{suffix}.gif'
    with Image.open(p) as gif:
        assert gif.n_frames==4
        for n in range(4):gif.seek(n);assert gif.info['duration']==140
result={'task':'N54 A5 selected sources','result':'PASS','fxLayers':8,'authoredFxPhases':32,'staticCovers':bodies,
    'checks':checks,'bodyAnimationStatus':'not yet generated; pending actual new base rig binding',
    'runtimeIntegrated':False,'sourceGenerations':10,'rawsRetainedByteIdentical':True}
with (out/'n54-legend-hero-qa.json').open('w',encoding='utf-8',newline='\n') as f:json.dump(result,f,indent=2);f.write('\n')
print(json.dumps({'result':'PASS','fxLayers':8,'authoredFxPhases':32,'rawGenerations':10,'bodyAnimation':False}))
