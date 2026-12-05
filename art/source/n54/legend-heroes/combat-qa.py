from pathlib import Path
from PIL import Image
import json,hashlib,math
from cover_common import clean_black_outer_edge
own=Path(__file__).resolve().parent;root=own.parents[3];out=root/'docs/art-previews';meta=json.loads((out/'n54-legend-hero-combat.json').read_text(encoding='utf-8'))
movement=json.loads((out/'n54-legend-hero-cover.json').read_text(encoding='utf-8'));checks=[];total=0
for cls,cm in meta['classes'].items():
    colours={tuple(c) for c in movement['classes'][cls]['paletteRGB']}
    for state,e in cm['states'].items():
        p=root/e['file'];assert hashlib.sha256(p.read_bytes()).hexdigest()==e['sha256'];im=Image.open(p).convert('RGBA')
        assert im.size==(e['frames']*256,256);assert set(im.getchannel('A').get_flattened_data())=={0,255}
        assert {p[:3] for p in im.get_flattened_data() if p[3]}<=colours
        for n,r in enumerate(e['rig']):
            f=im.crop((n*256,0,(n+1)*256,256));box=f.getbbox();assert box[0]>=2 and box[1]>=2 and box[2]<=254 and box[3]<=254
            _,black=clean_black_outer_edge(f,tuple(e['outlineReplacementRGB']));assert not black
            assert hashlib.sha256(f.tobytes()).hexdigest()==e['frameSha256'][n]==r['frameSha256']
            for key in ['grip','weaponTip','weaponAxisPoint','offhand','brimPoint','emitter']:
                if r.get(key) is None:assert key=='offhand' and r.get('offhandReason');continue
                assert f.getpixel(tuple(r[key]))[3]==255,(cls,state,n,key)
            g=r['grip'];b=r['fist'];assert b[0]<=g[0]<b[2] and b[1]<=g[1]<b[3]
            assert r['headBoundsIncludingHat'][1]<=r['brim']<r['headBoundsIncludingHat'][3]
            axis=r['weaponAxisPoint'];angle=math.degrees(math.atan2(axis[0]-g[0],-(axis[1]-g[1])))%360
            assert abs(angle-r['weaponAngleDegrees'])<.01
            assert r['release']==(n in e['releaseFrames']) and r['sourceSha256']==e['sha256']
            assert e['registration'][n]['actualFootPixelRow']==191
            total+=1
        with Image.open(out/f'n54-legend-hero-combat-{state}.gif') as gif:
            assert gif.n_frames==e['frames']
            for n in range(gif.n_frames):gif.seek(n);assert gif.info['duration']==140
        checks.append({'class':cls,'state':state,'frames':e['frames'],'sha256':e['sha256'],'technicalPass':True})
raws=json.loads((own/'combat-generation.json').read_text(encoding='utf-8'))
for e in raws:assert hashlib.sha256((own/e['raw']).read_bytes()).hexdigest()==e['originalSha256']
result={'technicalResult':'PASS','sourceSheets':len(checks),'measuredFrames':total,'checks':checks,'paletteSharedPerClassMax':64,'alpha':[0,255],
    'groundOrigin':[128,192],'visualReview':'Head pending; hashes never used as motion proof','runtimeActivated':False,'CodeAdapterAcknowledged':False,
    'inspectionGifMs':140,'runtimeTiming':'published HERO5 per-state fps/durations unchanged in manifest','rawsRetainedByteIdentical':True}
with (out/'n54-legend-hero-combat-qa.json').open('w',encoding='utf-8',newline='\n') as f:json.dump(result,f,indent=2);f.write('\n')
print(json.dumps({'technicalResult':'PASS','sourceSheets':len(checks),'measuredFrames':total,'visualReview':'Head pending'}))
