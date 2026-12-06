"""Audit a complete handoff against per-skill COPY evidence without regenerating accepted art."""
from pathlib import Path
import json,hashlib
from PIL import Image
ROOT=Path(__file__).resolve().parents[2];P=ROOT/'docs/art-previews'
def read(p):return json.loads(p.read_text('utf-8'))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
m=read(P/'n53-mage-vfx.json');plan=read(ROOT/'art/source/n53-generation-inputs.json')
assert m['complete'] and len(m['assets'])==27 and m['totalFrames']==251
assert {a['file'] for a in m['assets']}=={a['file'] for a in plan['assets']}
assert sum(a['frameCount']==1 for a in m['assets'])==3
selection=read(ROOT/'art/asset-selection.json');group=next(g for g in selection['groups'] if g['id']=='N53')
assert set(group['files'])=={a['file'] for a in m['assets']}
results=[];fullPixels=0
for skill in m['preview']:
 sm=read(P/('n53-'+skill+'-manifest.json'));qa=read(P/('n53-'+skill+'-qa.json'));assert qa['passed']
 byName={a['file']:a for a in qa['assets']}
 for a in sm['assets']:
  p=ROOT/a['path'];cache=ROOT/'art/.scratch'/('n53-'+skill+'-qa')/a['file']
  assert sha(p)==a['sha256']==byName[a['file']]['sha256']==sha(cache),a['file']
  im=Image.open(p).convert('RGBA');copy=Image.open(cache).convert('RGBA');assert im.tobytes()==copy.tobytes()
  assert im.size==(a['cell']*a['frameCount'],a['cell']);fullPixels+=im.width*im.height
  assert sha(ROOT/a['provenance']['sourcePath'])==a['provenance']['sourceSha256']
  results.append(dict(file=a['file'],frames=a['frameCount'],sha256=a['sha256'],pipeline='Per-skill npm COPY, PNG bytes and full RGBA exact'))
 for p,h in sm['preview']['sourceHashes'].items():
  policy=sm['preview'].get('sourceHashPolicies',{}).get(p,'sha256-bytes');actual=hashlib.sha256((ROOT/p).read_text(encoding='utf-8-sig').encode('utf-8')).hexdigest() if policy=='sha256-utf8-lf' else sha(ROOT/p);assert actual==h,p
 gif=ROOT/sm['preview']['gif'];assert gif.stat().st_size==sm['preview']['bytes'] and gif.stat().st_size<8*1024*1024
baseline=read(ROOT/'art/source/n53e-generation-inputs.json')
assert all(sha(ROOT/'art/incoming'/p)==h for p,h in baseline['n52Before'].items())
out=dict(task='N53',passed=True,producedPngs=len(results),authoredFrames=sum(a['frames'] for a in results),stills=3,fullRgbaPixels=fullPixels,skillProofs=len(m['preview']),assets=results,n52b25Unchanged=True,runtimeIntegrated=False,ownerMotionApproval=False,reviewNote='Production audit only; reviewer acceptance follows source-specific Claude/Head evidence, not this boolean.')
(P/'n53-final-qa.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n','utf-8')
print(json.dumps({k:v for k,v in out.items() if k!='assets'}))
