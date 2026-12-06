"""Independent full-raster contract check after npm art, no runtime writes."""
from pathlib import Path
import hashlib,json
from PIL import Image
ROOT=Path(__file__).resolve().parents[4]
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
mp=ROOT/'docs/art-previews/town-v5-pilot-assets.json';j=json.loads(mp.read_text())
checks=[];total=0
for a in j['assets']:
    source=ROOT/a['source'];assert sha(source)==a['sourceSha256']
    assert sha(ROOT/a['prompt'])==a['promptSha256']
    incoming=Image.open(ROOT/a['file']).convert('RGBA')
    native=Image.open(ROOT/a['nativeFile']).convert('RGBA')
    converted=Image.open(Path('D:/UPCLASS-TOWN-V5-VALIDATION')/Path(a['file']).name).convert('RGBA')
    assert list(native.size)==a['grid']
    assert converted.size==native.size and converted.tobytes()==native.tobytes()
    assert incoming.size==(native.width*2,native.height*2)
    assert incoming.tobytes()==native.resize(incoming.size,Image.Resampling.NEAREST).tobytes()
    pixels=list(native.getdata()); alpha=sorted(set(p[3] for p in pixels));assert alpha==[0,255]
    colors=set(p[:3] for p in pixels if p[3]);assert len(colors)<=a['paletteMax']
    assert all(p==(0,0,0,0) for p in pixels if not p[3])
    x,y=a['anchors']['origin'];assert 0<=x<native.width and 0<=y<native.height
    total+=native.width*native.height
    checks.append(dict(file=a['file'],sha256=sha(ROOT/a['file']),nativeSize=list(native.size),
        nativeRgbaSha256=hashlib.sha256(native.tobytes()).hexdigest(),fullRgbaConverterEqual=True,
        exactInput2x=True,alpha=alpha,colors=len(colors),originInside=True,
        transparentRgbZero=True,sourceAndPromptUnchanged=True))
for a in j['actors']+j['reusedTiles']:assert sha(ROOT/a['file'])==a['sha256']
for a in j['views']:
    im=Image.open(ROOT/a['file']);assert list(im.size)==a['size'];assert sha(ROOT/a['file'])==a['sha256']
assert j['views'][0]['visibleWorld'][1]==640
assert j['views'][0]['heroNativeBody150ScreenPixels']==126.5625
assert j['views'][1]['visibleWorld'][0]==440
report=dict(task='TOWN-V5 PartA',status='PASS',nativePixelsCompared=total,nativeRgbaBytesCompared=total*4,
    converterCommand='npm run art -- --out=D:/UPCLASS-TOWN-V5-VALIDATION <11 files>',
    assets=checks,actorAndTileBindingsChecked=6,cameraAndViewBindingsChecked=3,
    visualReview='Deputy opened all11 pieces/anchors and actual1920+phone+north compositions. Art composition, not runtime capture.',
    runtimeTested=False,ownerApproved=False,partBAndC='HELD pending queue owner approval',
    buildScriptSha256=sha(ROOT/'art/source/town-v5/pilot/build.py'),auditScriptSha256=sha(Path(__file__)))
(ROOT/'docs/art-previews/town-v5-pilot-qa.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8',newline='\n')
print(json.dumps({k:v for k,v in report.items() if k in ['status','nativePixelsCompared','nativeRgbaBytesCompared','actorAndTileBindingsChecked']}))
