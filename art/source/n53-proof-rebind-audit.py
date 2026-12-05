"""Audit current proof bindings and unchanged canonical hashes after HERO5 v2 rebind."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageSequence
import json,hashlib
R=Path(__file__).resolve().parents[2];O=R/'docs/art-previews';S=R/'scratch/n53-rebind';S.mkdir(parents=True,exist_ok=True)
def read(p):return json.loads(Path(p).read_text(encoding='utf-8-sig'))
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def textsha(p):return hashlib.sha256(Path(p).read_text(encoding='utf-8-sig').encode('utf8')).hexdigest()
master=read(O/'n53-mage-vfx.json');old=read(O/'n53-head-final-qa.json');previous={a['file']:a['sha256'] for a in old['assets']};assert len(previous)==27
assets=[]
for a in master['assets']:
 assert sha(R/a['path'])==a['sha256']==previous[a['file']]
 assets.append({'file':a['file'],'sha256':a['sha256']})
rt=read(O/'hero5-runtime-v2.json');proofs=[]
for skill,preview in master['preview'].items():
 sm=read(O/f'n53-{skill}-manifest.json');assert sm['preview']==preview
 assert preview['heroRig']=='docs/art-previews/hero5-runtime-v2.json' and preview['heroGroundPivot']==[96,169]
 for p,h in preview['sourceHashes'].items():
  policy=preview['sourceHashPolicies'][p];assert policy in ['sha256-bytes','sha256-utf8-lf'];assert (textsha(R/p) if policy=='sha256-utf8-lf' else sha(R/p))==h,(skill,p)
 assert preview['sourceHashes'][rt['classes']['mage']['states']['idle']['file']]==rt['classes']['mage']['states']['idle']['sha256']
 gif=R/preview['gif'];g=Image.open(gif);assert g.n_frames==preview['frames'] and g.size==(960,540);hashes=[];delays=[]
 for frame in ImageSequence.Iterator(g):
  hashes.append(hashlib.sha256(frame.convert('RGBA').tobytes()).hexdigest());delays.append(frame.info.get('duration'))
 assert set(delays)=={50} and gif.stat().st_size==preview['bytes'] and gif.stat().st_size<8*1024*1024
 ids=preview['decodedFrames'];panel=Image.new('RGB',(1920,540*((len(ids)+1)//2)));d=ImageDraw.Draw(panel)
 for k,n in enumerate(ids):
  g.seek(n);x=k%2*960;y=k//2*540;panel.paste(g.convert('RGB'),(x,y));d.text((x+4,y+4),f'{skill} actual v2 frame {n}',fill='white')
 panel.save(S/f'{skill}-actual.png')
 proofs.append({'skill':skill,'gif':preview['gif'],'sha256':sha(gif),'frames':g.n_frames,'durationMs':sum(delays),'decodedReviewFrames':ids,'everyEncodedFrameRGBAHashes':hashes,'heroRig':preview['heroRig'],'groundOrigin':[96,169],'sourceBindingPass':True,'visualPass':None})
q={'task':'N53 current HERO5 proof rebind','canonical27Unchanged':True,'assets':assets,'runtimeManifest':'docs/art-previews/hero5-runtime-v2.json','runtimeManifestHashPolicy':'sha256-utf8-lf','runtimeManifestSha256':textsha(O/'hero5-runtime-v2.json'),'baseArtifact':'e449650b97f074054edd8bc33ee315d51faedf5c','technicalPass':True,'visualPass':None,'proofs':proofs,'canonicalRegenerated':False,'runtimeIntegrated':False}
(O/'n53-proof-rebind-qa.json').write_text(json.dumps(q,indent=2)+'\n',encoding='utf8')
print('PASS unchanged27, current v2 bindings8, actual GIF decoded frames',sum(p['frames'] for p in proofs))
