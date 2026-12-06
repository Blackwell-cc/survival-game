"""Independent Head delivery checks for N56 PartA. No production selection occurs."""
from pathlib import Path
from PIL import Image
import numpy as np,json,hashlib,subprocess,sys
R=Path(__file__).resolve().parents[3];O=Path(__file__).parent;D=R/'docs/art-previews'
def sha(p):
 p=Path(p);b=p.read_bytes()
 if p.suffix in ['.json','.md','.txt','.py']:b=b.decode('utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode()
 return hashlib.sha256(b).hexdigest()
def read(p):return json.loads(Path(p).read_text(encoding='utf-8-sig'))
def write(p,v):Path(p).write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
bindings=read(O/'compositor/selected-source-baseline.json')
for file,digest in bindings['files'].items():assert sha(R/file)==digest,file
assert sha(R/'art/asset-selection.json')==bindings['selectionConfigSHA256']
assert sha(R/'art/selected-assets.json')==bindings['selectionInventorySHA256']
base=read(O/'read-only-baseline.json')
for file,digest in base['sourceFiles'].items():assert sha(R/file)==digest,file
assert sha(R/base['ownerRequest']['path'])==base['ownerRequest']['sha256']
assert sha(R/base['ownerReference']['path'])==base['ownerReference']['sha256']
records=[]
for option in ['a','b']:
 m=read(O/f'style-v2/palettes/manifest-{option}.json');assert m['option']==option
 assert len(m['records'])==3
 for part in ['warning','fall','impact']:
  a=next(x for x in m['records'] if x['part']==part);path=R/a['nativePath']
  im=Image.open(path).convert('RGBA');arr=np.array(im);assert im.size==(1024,256)
  assert len(np.unique(arr[:,:,3]))>32,'Continuous alpha must be real in native pilot, not only a filtered preview'
  assert len(a['frames'])==4
  phases=[]
  for i,f in enumerate(a['frames']):
   n=arr[:,i*256:(i+1)*256];bb=Image.fromarray(n).getbbox();assert bb and min(bb[0],bb[1],256-bb[2],256-bb[3])>=2,(option,part,i,bb)
   assert len(f['nativeOrigin'])==2
   if part=='fall':assert f.get('leadingTipLowerEdge') is not None
   phases.append(hashlib.sha256(n.tobytes()).hexdigest())
  assert len(set(phases))==4
  records.append(dict(option=option,part=part,path=a['nativePath'],sha256=sha(path),RGBA_SHA256=hashlib.sha256(im.tobytes()).hexdigest(),size=list(im.size),nativePixels=1024*256,continuousAlphaValues=len(np.unique(arr[:,:,3])),phaseRGBA_SHA256=phases))
scratch=O/'scratch/head-npm';scratch.mkdir(parents=True,exist_ok=True)
# Same canonical basename appears in a/b; use separate outputs, never overwrite either candidate.
cachePath=O/'compositor/head-native-pipeline.json';cache=read(cachePath) if cachePath.exists() else None
currentBindings={r['path']:r['sha256'] for r in records}
cached=bool(cache and cache.get('bindings')==currentBindings and cache.get('fullRGBAExact'))
for option in ['a','b']:
 if not cached:
  cmd=['npm.cmd','run','art','--','--out='+str(scratch/option)]+[r['path'] for r in records if r['option']==option]
  p=subprocess.run(cmd,cwd=R,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,encoding='utf-8');assert p.returncode==0,p.stdout
 for r in [r for r in records if r['option']==option]:
  out=scratch/option/Path(r['path']).name;im=Image.open(out).convert('RGBA')
  assert hashlib.sha256(im.tobytes()).hexdigest()==r['RGBA_SHA256'];r['pipelineCOPYFullRGBAExact']=True;r['pipelineOutputSHA256']=sha(out)
write(cachePath,dict(task='N56-PartA-StyleV2',bindings=currentBindings,fullRGBAExact=True,sourceNativePixels=6*1024*256,sourceRGBABytes=6*1024*256*4,records=records,scope='Native pipeline evidence only, not media/owner choice/runtime'))
if '--native-only' in sys.argv:
 print(json.dumps(dict(nativeCOPY=6,fullRGBAExact=True,previousSelectedUnchanged=bindings['selectedCount'],ownerChoice=None)));raise SystemExit(0)
motion=read(D/'n56-pilot-motion.json');assert len(motion['options'])==2 and motion['ownerChoice'] is None and not motion['PartBAllowed']
media=[]
for m in motion['options']:
 assert m['blend']=='NORMAL ONLY' and m['bodyScreenPx']==126.5625
 assert sha(R/m['sourceManifest']['path'])==m['sourceManifest']['sha256']
 g=Image.open(R/m['gif']['path']);elapsed=0;frameSHA=[]
 for i in range(g.n_frames):
  g.seek(i);a=g.convert('RGBA');assert a.size==(1920,1080) and a.getchannel('A').getextrema()==(255,255)
  elapsed+=g.info.get('duration',0);frameSHA.append(hashlib.sha256(a.tobytes()).hexdigest())
 assert elapsed==8000 and len(set(frameSHA))>40
 for e in m['inspection']:
  assert sha(R/e['path'])==e['sha256'];im=Image.open(R/e['path']).convert('RGBA');assert hashlib.sha256(im.tobytes()).hexdigest()==frameSHA[e['frame']]
 media.append(dict(option=m['option'],frames=g.n_frames,durationMs=elapsed,fullyDecoded=True,eightInspectionFramesExact=True,gif=m['gif']))
for m in read(O/'compositor/ground-crack-concepts.json')['records']:
 s=np.array(Image.open(R/m['source']).convert('RGBA'));a=np.array(Image.open(R/m['path']).convert('RGBA'));assert np.array_equal(s[:,:,3],a[:,:,3])
 assert sha(R/m['source'])==m['sourceSHA256'] and sha(R/m['path'])==m['sha256']
# Verify no accidentally staged PartB/production paths, and no production art modified from starting commit.
changed=subprocess.check_output(['git','diff',base['baseCommit'],'--name-only'],cwd=R).decode().splitlines()
assert not any(p.startswith(('src/','tools/','public/assets/','art/incoming/')) or p in ['docs/tasks.md','art/asset-selection.json','art/selected-assets.json','docs/art-registry.md'] for p in changed),changed
report=dict(task='N56-PartA-StyleV2',technicalPass=True,ownerChoice=None,PartBAllowed=False,productionChanged=False,registryChanged=False,existingSelectedFilesUnchanged=bindings['selectedCount'],mage27AndBodyAndAmbientUnchanged=True,meteorPilotSheets=6,sourceAuthoredGeometryPhases=12,colourVariantPhaseInstances=24,sourceNativePixels=6*1024*256,sourceRGBABytes=6*1024*256*4,records=records,media=media,blend='NORMAL',geometryPolicy='Latest owner asks borderless broader soft light; three new authored four-phase sources replace rejected outline/old-alpha-lock method. A/B colour variants share exactly the corrected geometry and alpha. N54 phasing/meteor rock/ground effect identity remain functional references, not sharp contour constraints.',humanHeadVisualPass=False,BoardStatus='Separate X1 nine-skill palette concept boards; meteor must use correctedV2 actual source, other8 legacy shapes labelled palette-only not final style',runtimeCapture=False,CodeACK=False,runtimeIntegrated=False,deployed=False)
write(D/'n56-head-qa.json',report)
print(json.dumps(dict(technicalPass=True,sheets=6,nativePixels=6*1024*256,RGBAbytes=6*1024*256*4,unchangedSelected=bindings['selectedCount'],media=media,ownerChoice=None)))
