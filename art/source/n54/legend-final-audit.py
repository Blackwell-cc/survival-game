"""Verify the complete selected legendary delivery against recorded batch conversions."""
from pathlib import Path
from PIL import Image,ImageSequence
import json,hashlib,numpy as np
R=Path(__file__).resolve().parents[3];O=R/'docs/art-previews'
def read(p):return json.loads(Path(p).read_text(encoding='utf-8-sig'))
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def bound(b):
 p=R/b.get('file',b.get('path'));d=p.read_bytes()
 if b.get('hashPolicy')=='sha256-utf8-lf':d=d.decode('utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode('utf8')
 assert hashlib.sha256(d).hexdigest()==b['sha256'],p
m=read(O/'n54-legend-runtime.json');reg=read(R/'art/selected-assets.json');assert m['complete'] and not m['missingCanonical'] and m['availableCanonical']==20
selected={a['file']:a for a in reg['assets'] if a['task']=='N54-LEGEND'};assert len(selected)==20
batch={};pipeline_pixels=0
for n in [1,2,3]:
 d=read(O/f'n54-legend-batch{n}-head-qa.json');assert d['technicalPass'] and d['visualPass'];pipeline_pixels+=d['nativePixelsCompared']
 for a in d['assets']:assert a['file'] not in batch;batch[a['file']]=a
palette={};pixels=0;body=0;effects=0
for a in m['assets']:
 p=R/a['path'];h=sha(p);assert h==a['sha256']==sha(R/a['source'])==selected[a['path']]['sha256']==batch[a['file']]['sha256']
 im=Image.open(p).convert('RGBA');arr=np.array(im);assert im.size==tuple(a['size'])==(a['cell']*a['frameCount'],a['cell']);pixels+=im.width*im.height
 colors={tuple(x) for x in arr[arr[:,:,3]>0][:,:3]};assert len(colors)<=64
 if a['kind']=='body-cover':
  assert set(np.unique(arr[:,:,3])).issubset({0,255});palette.setdefault(a['class'],set()).update(colors);sm=m['classes'][a['class']]['states'][a['state']];assert len(sm['frames'])==a['frameCount'];body+=a['frameCount']
  for i,f in enumerate(sm['frames']):
   frame=im.crop((i*256,0,(i+1)*256,256));assert hashlib.sha256(frame.tobytes()).hexdigest()==sm['sourceFrameSHA256'][i]
   assert f['groundOrigin']==[128,192] and f['cell']==[256,256]
 else:assert set(np.unique(arr[:,:,3])).issubset({0,64,128,192,255});effects+=4
assert pixels==pipeline_pixels==4915200 and body==52 and effects==32 and all(len(v)<=64 for v in palette.values())
for cls,d in m['classes'].items():
 assert set(d['states'])=={'idle','run','attack','cast','hurt','death'}
 for state,sm in d['states'].items():
  expect=1000 if state=='idle' else 160 if state=='run' else 67 if state in ['attack','cast'] else 100
  assert all(f['durationMs']==expect for f in sm['frames'])
  assert sm['loop']==(state in ['idle','run'])
  assert sm['holdLast']==(state=='death')
  assert sm['releaseFrames']==([2,3] if state in ['attack','cast'] else [])
for b in m['sourceBindings']:bound(b)
proof=read(O/'n54-legend-combat-gameproof.json');assert proof['visualPass'] and proof['bodyPosesTested']==52 and len(proof['attachments'])==52
for b in proof['sources']:bound(b)
g=proof['gif'];assert sha(R/g['file'])==g['sha256'];im=Image.open(R/g['file']);assert im.n_frames==len(g['frames']);elapsed=0
for i,f in enumerate(ImageSequence.Iterator(im)):
 a=f.convert('RGBA');d=g['frames'][i];assert hashlib.sha256(a.tobytes()).hexdigest()==d['rgbaSha256'];assert f.info['duration']==d['durationMs'];elapsed+=d['durationMs']
assert elapsed==g['durationMs'] and not m['activationReady'] and not m['runtimeIntegrated']
out={'task':'N54-LEGEND final Head delivery audit','artPass':True,'canonicalFiles':20,'bodySheets':12,'bodyTimelineFrames':52,'separateFXSheets':8,'authoredFXPhases':32,'sourceAndCanonicalPNGExact':True,'allCurrentSHAMatchRegistryAndBatchConverterEvidence':True,'nativeRGBAComparedAcrossBatchConversions':pixels,'sharedClassRGB':{k:len(v) for k,v in palette.items()},'runtimeManifestSHA256':sha(O/'n54-legend-runtime.json'),'independentQA':'a563db64cbc0ec63ad349d7d0b3340010ca15494','sourceBodyFinal':'84726415d25a8334dd8c80d99648a2aa6fbcfd76','sourceFXFinal':'87cc1f8f651e7392bf04623d4d502b69c71d9457','combatArtProof':{'actualEncodedFrames':im.n_frames,'actualGIFDurationMs':elapsed,'bodyPoseFXPhaseCombinations':208,'allSourceBindingsCurrent':True,'headOpenedFHDAndActualDecodedSnapshots':True},'assets':[{'file':a['path'],'sha256':a['sha256']} for a in m['assets']],'CodeAdapterAcknowledged':False,'runtimeIntegrated':False,'deployed':False,'creatureArenaPartBUnlocked':False}
(O/'n54-legend-final-head-qa.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n');print(json.dumps({k:out[k] for k in ['artPass','canonicalFiles','bodyTimelineFrames','authoredFXPhases','nativeRGBAComparedAcrossBatchConversions','runtimeIntegrated']}))
