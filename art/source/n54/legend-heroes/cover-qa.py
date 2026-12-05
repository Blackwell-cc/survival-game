from pathlib import Path
from PIL import Image
import json,hashlib,math,subprocess,io
from cover_common import clean_black_outer_edge
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[3];OUT=ROOT/'docs/art-previews'
meta=json.loads((OUT/'n54-legend-hero-cover.json').read_text(encoding='utf-8'));records=[]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
for cls,cm in meta['classes'].items():
    union=set()
    for state,sm in cm['states'].items():
        p=ROOT/sm['file'];assert sha(p)==sm['sha256'];im=Image.open(p).convert('RGBA');assert im.size==(sm['frames']*256,256)
        original_bytes=subprocess.check_output(['git','show','69797d2:'+sm['file']],cwd=ROOT)
        passed=Image.open(io.BytesIO(original_bytes)).convert('RGBA')
        assert passed.getchannel('A').tobytes()==im.getchannel('A').tobytes(),'Pose/alpha changed after motion pass'
        shade=tuple(cm['normalization']['outlineReplacementRGB'])
        for a,b in zip(passed.get_flattened_data(),im.get_flattened_data()):
            if a!=b:assert a==(0,0,0,255) and b==(*shade,255),'Non-outline artwork changed'
        assert set(im.getchannel('A').get_flattened_data())=={0,255}
        union.update(v[:3] for v in im.get_flattened_data() if v[3])
        for n,r in enumerate(sm['rig']):
            f=im.crop((n*256,0,(n+1)*256,256));assert hashlib.sha256(f.tobytes()).hexdigest()==r['frameSha256']==sm['frameSha256'][n]
            _,remaining=clean_black_outer_edge(f,tuple(cm['normalization']['outlineReplacementRGB']));assert not remaining,(cls,state,n,'pureblack outer edge remains')
            box=f.getbbox();assert box[0]>=2 and box[1]>=2 and box[2]<=254 and box[3]<=254
            for key in ['grip','weaponTip','weaponAxisPoint','brimPoint','emitter']:
                point=r[key];assert f.getpixel(tuple(point))[3]==255,(cls,state,n,key)
            g=r['grip'];b=r['fist'];assert b[0]<=g[0]<b[2] and b[1]<=g[1]<b[3]
            h=r['headBoundsIncludingHat'];assert h[1]<=r['brim']<h[3]
            assert r['groundOrigin']==[128,192] and not r['release']
            axis=r['weaponAxisPoint'];angle=math.degrees(math.atan2(axis[0]-g[0],-(axis[1]-g[1])))%360
            assert abs(angle-r['weaponAngleDegrees'])<.01
            foot=f.getchannel('A').crop((94,168,188,220)).getbbox();assert 168+foot[3]-1==191
        if state=='idle':
            assert sm['frameSha256'][0]==sm['frameSha256'][1]
            original=Image.open(OWN/f'{cls}-static-cover.png').convert('RGBA');shifted=Image.new('RGBA',(256,256));shifted.alpha_composite(original,(0,23))
            shifted,changes=clean_black_outer_edge(shifted,tuple(cm['normalization']['outlineReplacementRGB']))
            assert changes==cm['normalization']['neutralOuterBlackPixelsChanged']
            assert im.crop((0,0,256,256)).tobytes()==shifted.tobytes()
        else:
            assert sm['frameSha256'][1]==sm['frameSha256'][3]
            assert len(set(sm['frameSha256']))==3
        records.append({'class':cls,'state':state,'sha256':sm['sha256'],'frames':sm['frames'],'rigPass':True,'pixelPass':True})
    assert len(union)<=64,(cls,len(union))
for name in ['walk-detail','walk-game-scale']:
    with Image.open(OUT/f'n54-legend-hero-cover-{name}.gif') as gif:
        assert gif.n_frames==4
        for n in range(4):gif.seek(n);assert gif.info['duration']==160
sources=json.loads((OWN/'cover-generation.json').read_text(encoding='utf-8'))
for e in sources:assert sha(OWN/e['raw'])==e['originalSha256']
result={'task':'N54 A5 first source pose batch','technicalResult':'PASS','sourcePngCount':4,'timelineFrames':12,'authoredBodyKeys':8,
 'checks':records,'paletteSharedPerClassMax':64,'alpha':[0,255],'groundOrigin':[128,192],
 'bodyShapePreserved':'neutral raw/static source unchanged; final idle translated23 plus explicit outerblack→existingdarkpurple colour cleanup, no alpha/shape change; run poses newly drawn from3keys',
 'outlineCleanup':{cls:cm['normalization'] for cls,cm in meta['classes'].items()},
 'visualMotionReview':meta['visualMotionStatus'],'motionReviewEvidence':meta['motionReviewEvidence'],'runtimeActivated':False,'CodeAdapterAcknowledged':False,
 'knownMissingStates':['attack6','cast6','hurt2','death6'],'generationRaws':6,'rejectedLexicalBNotUsed':2}
with (OUT/'n54-legend-hero-cover-qa.json').open('w',encoding='utf-8',newline='\n') as f:json.dump(result,f,indent=2);f.write('\n')
print(json.dumps({'technicalResult':'PASS','files':4,'rigFrames':12,'sharedPalette':True,'visualMotion':'Head review pending'}))
