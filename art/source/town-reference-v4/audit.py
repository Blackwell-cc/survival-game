"""Independent read-only verification of source UI pixels, NPC pipeline and matching actor scale."""
from pathlib import Path
from PIL import Image
import json,hashlib,sys
ROOT=Path.cwd();OWN=ROOT/'art/source/town-reference-v4';OUT=ROOT/'docs/art-previews'
def sha(b):return hashlib.sha256(b).hexdigest()
m=json.loads((OUT/'town-reference-v4.json').read_text(encoding='utf-8'));n=json.loads((OUT/'town-reference-v4-npc.json').read_text(encoding='utf-8'))
ref=Image.open(OWN/'reference.png').convert('RGBA');assert sha((OWN/'reference.png').read_bytes())==m['reference']['sha256']
assert m['status']['pixelExactWholeGame'] is False
for a in m['uiCrops']:
    im=Image.open(ROOT/a['path']).convert('RGBA');assert im.tobytes()==ref.crop(tuple(a['rect'])).tobytes(),a['id']
    assert sha((ROOT/a['path']).read_bytes())==a['pngSha256']
for a in m['runtimeUiLayers']:
    for kind in ['sample','chrome']:
        p=ROOT/a[kind+'Path'];im=Image.open(p).convert('RGBA');src=ref.crop(tuple(a['referenceRect']));b=im.tobytes();s=src.tobytes()
        assert sha(p.read_bytes())==a[kind+'PngSha256']
        assert set(b[3::4])<={0,255}
        for i in range(0,len(b),4):
            if b[i+3]:assert b[i:i+3]==s[i:i+3],a['id']
ui=Image.open(OUT/'town-reference-v4-ui-layer-sample.png').convert('RGBA').tobytes();candidate=Image.open(OUT/'town-reference-v4-composite.png').convert('RGBA').tobytes();original=ref.tobytes();ui_count=0
for i in range(0,len(ui),4):
    if ui[i+3]:assert candidate[i:i+3]==original[i:i+3];ui_count+=1
assert len(n['assets'])==8
for a in n['assets']:
    p=ROOT/a['file'];im=Image.open(p).convert('RGBA');assert im.size==(384,192)
    assert sha(p.read_bytes())==a['sha256']
    f=im.crop((0,0,192,192));assert f.tobytes()==im.crop((192,0,384,192)).tobytes()
    assert f.getbbox()[1]==19 and f.getbbox()[3]==169
    b=f.tobytes();assert set(b[3::4])=={0,255}
    colors={b[i:i+3] for i in range(0,len(b),4) if b[i+3]};assert len(colors)<=64
    assert a['originNative']==[96,169] and a['drawScale']==.5
    converted=ROOT/'art/.scratch/town-reference-v4-runtime'/p.name
    assert converted.exists() and Image.open(converted).convert('RGBA').tobytes()==im.tobytes(),str(converted)
shared=m['sharedActorContract'];assert shared['cell']==192 and shared['bodyNative']==150 and shared['worldDrawScale']==.5 and shared['townCameraAtReference']==.5
assert shared['bodyReferencePixels']==150*.5*.5==37.5
for a in m['actors']:
    assert a['sourceBodyHeight']==150 and a['worldDrawScale']==.5 and a['drawScaleAtReference']==.25
    assert a['previewBodyHeight'] in [37,38,39,40] and a['originNative']==[96,169]
assert m['townHero']['bodyNative']==150 and m['townHero']['worldDrawScale']==.5 and m['townHero']['drawScaleAtReference']==.25
for name,h in m['previews'].items():assert sha((OUT/name).read_bytes())==h,name
assert sha((ROOT/m['cityPlate']['path']).read_bytes())==m['cityPlate']['sha256']
print(json.dumps(dict(result='PASS',sourceCrops=len(m['uiCrops']),maskedUiPairs=len(m['runtimeUiLayers']),compositeUiPixelsEqualToReference=ui_count,npcFiles=8,heldNeutralPoses=8,pipelinePixelIdenticalFiles=8,pipelineRgbaPixels=8*384*192,sharedBodyNative=150,sharedDrawScale=.5,sharedTownCamera=.5,referenceBody=37.5,runtimeClaimed=False,wholeGamePixelExact=False)))
