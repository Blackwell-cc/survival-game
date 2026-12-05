"""Read-only contract audit; independent of the compositor's cached check results."""
from pathlib import Path
from PIL import Image
import json, hashlib, math, sys
ROOT=Path.cwd()
def sha(data):return hashlib.sha256(data).hexdigest()
def read(p):return json.loads((ROOT/p).read_text(encoding='utf-8-sig'))
def dist(p,b):
    if b['shape']=='ellipse':b=dict(shape='rect',x=b['cx']-b['rx'],y=b['cy']-b['ry'],w=2*b['rx'],h=2*b['ry'])
    x,y=p;dx=max(b['x']-x,0,x-b['x']-b['w']);dy=max(b['y']-y,0,y-b['y']-b['h'])
    return math.hypot(dx,dy) if dx or dy else -1
m=read('docs/art-previews/town-layout-v3.json');s={a['file']:a for a in read('art/selected-assets.json')['assets']}
for a in m['assets']:
    data=(ROOT/a['path']).read_bytes();assert sha(data)==a['sha256'],a['path']
    if not a['path'].startswith('public/'):
        assert s[a['path']]['sha256']==a['sha256'], 'Selection changed '+a['path']
    else:assert a['role'].startswith('read-only existing runtime'),a['path']
for path,h in m['metadataInputs'].items():assert sha((ROOT/path).read_bytes().replace(b'\r\n',b'\n'))==h,path
for name,h in m['previewOutputs'].items():
    p=ROOT/'docs/art-previews'/name;assert sha(p.read_bytes())==h,name
    im=Image.open(p).convert('RGBA');assert im.getchannel('A').getextrema()==(255,255),name
    assert im.size==((1920,1440) if any(x in name for x in ['overview','geometry']) else (1920,1080)),name
dec=read('art/source/town-layout-v3/owner-decisions.json');ref=dec['reference'];assert sha((ROOT/ref['path']).read_bytes())==ref['sha256']
original=Path('C:/Users/Phanu/AppData/Local/Temp/codex-clipboard-6d0290e6-65fa-4d4f-8468-419d6371f3e1.png')
if original.exists():assert original.read_bytes()==(ROOT/ref['path']).read_bytes()
assert len({p['id'] for p in m['placements']})==len(m['placements'])
blocks=[dict(b,placement=p['id']) for p in m['placements'] for b in p['colliders']]
hits=[]
for r in m['routes']:
    for a,b in zip(r['points'],r['points'][1:]):
        n=max(1,math.ceil(math.dist(a,b)/2))
        for i in range(n+1):
            p=[a[k]+(b[k]-a[k])*i/n for k in (0,1)]
            for c in blocks:
                if dist(p,c)<12:hits.append((r['id'],c['placement']));break
assert not hits,sorted(set(hits))
# Water is a separate blocker class. Both crossings carve ground space, not solid deck-body boxes.
t=m['terrain'];water=t['waterRects'];cuts=[t['dryCausewayRect'],t['eastBridge']['physicalGroundRect']]
for r in m['routes']:
    for a,b in zip(r['points'],r['points'][1:]):
        for i in range(101):
            x,y=[a[k]+(b[k]-a[k])*i/100 for k in (0,1)]
            wet=any(wx<=x<=wx+w and wy<=y<=wy+h for wx,wy,w,h in water)
            dry=any(dx+12<=x<=dx+w-12 and dy+12<=y<=dy+h-12 for dx,dy,w,h in cuts)
            assert not wet or dry,('Water blocks route',r['id'],x,y)
for a in m['spots']+[dict(id='player',worldAnchor=m['playerPreview']['worldAnchor'])]:
    assert all(dist(a['worldAnchor'],b)>=12 for b in blocks),a['id']
for id in ['north-gate','south-gate']:
    gate=next(p for p in m['placements'] if p['id']==id)
    assert len(gate['colliders'])==2 and gate['walkableOpeningWorld']['width']>=100,id
rig=read('docs/art-previews/hero5-runtime-v2.json');display=rig['display']
assert display['groundOrigin']==[96,169] and display['drawScale']==.5 and display['bodyHeight']==150
assert m['scale']['heroScreenBody']==display['bodyHeight']*.5*1.6875
for cls in rig['classes'].values():
    state=cls['states']['idle'];assert sha((ROOT/state['file']).read_bytes())==state['sha256']
hero=Image.open(ROOT/m['playerPreview']['file'] if (ROOT/m['playerPreview']['file']).exists() else ROOT/'art/incoming'/m['playerPreview']['file']).convert('RGBA').crop((0,0,192,192))
scaled=hero.resize((162,162),Image.Resampling.NEAREST);b=scaled.getbbox();assert 126<=b[3]-b[1]<=128,(b,scaled.size)
assert not m['runtimeIntegrationClaimed']
sys.stdout.reconfigure(encoding='utf-8')
print(json.dumps(dict(status='PASS',sources=len(m['assets']),placements=len(m['placements']),routes=len(m['routes']),routeViolations=0,clearSpots=len(m['spots']),heroScreenBodyMeasured=b[3]-b[1],previews=len(m['previewOutputs']),scope='design bindings + geometry, not runtime/deployment'),ensure_ascii=False))
