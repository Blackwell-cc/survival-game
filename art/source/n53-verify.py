"""Full per-skill source/pipeline RGBA checks and decoded GIF validation."""
from pathlib import Path
from PIL import Image
import json,hashlib,sys
ROOT=Path(__file__).resolve().parents[2];skill=sys.argv[1];P=ROOT/'docs/art-previews'
mp=P/('n53-'+skill+'-manifest.json');m=json.loads(mp.read_text(encoding='utf-8'));results=[];pixels=0
for a in m['assets']:
 path=ROOT/a['path'];copy=ROOT/'art/.scratch'/('n53-'+skill+'-qa')/a['file'];raw=Image.open(path).convert('RGBA');out=Image.open(copy).convert('RGBA')
 assert path.read_bytes()==copy.read_bytes() and raw.tobytes()==out.tobytes(),a['file']
 assert hashlib.sha256(path.read_bytes()).hexdigest()==a['sha256']
 assert raw.size==(a['cell']*a['frameCount'],a['cell'])
 rgb={p[:3] for p in raw.get_flattened_data() if p[3]};alpha=set(raw.getchannel('A').get_flattened_data());assert len(rgb)<=64 and alpha.issubset({0,64,128,192,255})
 hs=[];c=a['cell']
 for i,fm in enumerate(a['frames']):
  f=raw.crop((i*c,0,(i+1)*c,c));b=f.getbbox();h=hashlib.sha256(f.tobytes()).hexdigest();assert h==fm['rgbaSha256'] and list(b)==fm['bounds'];assert min(b[:2])>=2 and max(b[2:])<=c-2;hs.append(h)
 assert len(set(hs))==a['frameCount'];pixels+=raw.width*raw.height
 assert hashlib.sha256((ROOT/a['provenance']['sourcePath']).read_bytes()).hexdigest()==a['provenance']['sourceSha256']
 if 'referenceImage' in a['provenance']:assert hashlib.sha256((ROOT/a['provenance']['referenceImage']).read_bytes()).hexdigest()==a['provenance']['referenceSha256']
 a['validation']=dict(pipeline='COPY binary and full RGBA identical',uniqueFrames=len(set(hs)),visibleColors=len(rgb),alphaSteps=sorted(alpha),margin=2,hashesVerified=True)
 results.append(dict(file=a['file'],sha256=a['sha256'],**a['validation']))
g=Image.open(ROOT/m['preview']['gif']);assert g.size==(960,540) and g.n_frames==m['preview']['frames'];dur=[]
for i in range(g.n_frames):g.seek(i);g.convert('RGB').load();dur.append(g.info['duration'])
assert set(dur)=={50} and (ROOT/m['preview']['gif']).stat().st_size<=8*1024*1024
for path,sha in m['preview']['sourceHashes'].items():assert hashlib.sha256((ROOT/path).read_bytes()).hexdigest()==sha,path
qa=dict(task='N53',skill=skill,passed=True,files=len(results),fullPixels=pixels,assets=results,gif=dict(decodedFrames=g.n_frames,durationMs=sum(dur),maxBytes=8*1024*1024),runtimeTested=False)
(P/('n53-'+skill+'-qa.json')).write_text(json.dumps(qa,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
mp.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print(json.dumps(dict(skill=skill,passed=True,files=len(results),pixels=pixels,gifFrames=g.n_frames)))
