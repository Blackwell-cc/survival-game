"""M1 source/proof audit. No canonical/runtime assumptions."""
from pathlib import Path
from PIL import Image
import json,hashlib,numpy as np,subprocess
R=Path.cwd();B=R/'art/source/n54/selected-monsters';O=R/'docs/art-previews';sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();rawChecks=[]
for gp in sorted(B.glob('*/generation.json')):
 for g in json.loads(gp.read_text(encoding='utf-8')):
  p=R/g['source'];assert sha(p)==g['sourceSha256'];assert (R/g['promptFile']).read_text(encoding='utf-8')==g['prompt'];a=np.array(Image.open(p).convert('RGBA'));assert (a[:,:,3]==0).any() and (a[:,:,3]>=192).any()
  for ref in g.get('referenceRoles',[]):assert sha(R/ref['path'])==ref['sha256']
  rawChecks.append(dict(file=g['source'],sha256=sha(p),size=list(a.shape[1::-1]),originalBytesExact=True,exactPrompt=True,realTransparency=True))
assert len(rawChecks)==12
# Approved original neutral source files remain byte-identical to checkpointaa22a16.
for who in ['axe','brute']:
 p=B/who/'neutral.raw.png';old=subprocess.check_output(['git','show','aa22a16:'+p.relative_to(R).as_posix()]);assert hashlib.sha256(old).hexdigest()==sha(p)
for stem in ['neutral','motion','fx','body-neutral']:
 m=json.loads((O/f'n54-selected-monsters-m1-{stem}.json').read_text(encoding='utf-8'))
 for b in m.get('sourceBindings',[])+m.get('proofBindings',[])+m.get('proofs',[]):
  data=(R/b['path']).read_bytes();data=data.decode('utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode() if b['hashPolicy']=='sha256-utf8-lf' else data;assert hashlib.sha256(data).hexdigest()==b.get('sha256',b.get('hash'))
motion=json.loads((O/'n54-selected-monsters-m1-motion.json').read_text(encoding='utf-8'));assert len(motion['rows'])==4;assert sum(len(r['frames']) for r in motion['rows'])==16
for r in motion['rows']:
 assert r['noPerPoseRescale'] and r['nominalBodyNative']==(104 if r['monster']=='axe' else 160);assert len({f['sourceRgbaSha256'] for f in r['frames']})==4
 for f in r['frames']:
  packed=Image.open(B/r['monster']/f'{r["state"]}-frame-{f["index"]}.guide.png').convert('RGBA')
  for point in f['rig'].values():
   x,y=map(round,point['native']);assert packed.getpixel((x,y))[3]>=192
  assert set(f['rig'])>=({'head','grip','emitter','claw','plumeCrest'} if r['monster']=='axe' else {'head','attackFist','knuckleEmitter','freeFist','torchCup'})
fx=json.loads((O/'n54-selected-monsters-m1-fx.json').read_text(encoding='utf-8'));assert len(fx['records'])==4;fxChecks=[];pixels=0
for r in fx['records']:
 p=R/r['file'];a=np.array(Image.open(p).convert('RGBA'));pixels+=int(a.shape[0]*a.shape[1]);assert sha(p)==r['sha256'];colors=len(np.unique(a[a[:,:,3]>0,:3],axis=0));alphas=list(map(int,np.unique(a[:,:,3])));assert colors<=64 and set(alphas)<=set([0,64,128,192,255]);assert any(0<alpha<255 for alpha in alphas);assert len({f['rgbaSha256'] for f in r['frames']})==4
 copy=R/'art/.scratch/n54-m1-fx'/p.name;assert sha(copy)==sha(p);assert np.array_equal(np.array(Image.open(copy).convert('RGBA')),a)
 for i in range(4):
  part=a[:,i*r['cell']:(i+1)*r['cell']];y,x=np.where(part[:,:,3]>0);assert min(int(x.min()),int(y.min()),r['cell']-int(x.max())-1,r['cell']-int(y.max())-1)>=2
 fxChecks.append(dict(file=r['file'],visibleRGB=colors,alphaSteps=alphas,copyBytesAndFullRgbaExact=True,fullRgbaPixels=int(a.shape[0]*a.shape[1]),fourAuthoredDistinctFrames=True,allBordersAtLeast2=True))
neutral=json.loads((O/'n54-selected-monsters-m1-body-neutral.json').read_text(encoding='utf-8'));assert neutral['neutralCount']==2 and not neutral['duplicatedIdleSheetCreated']
for r in neutral['records']:
 assert abs(r['actualBodyHeightSource']*r['actualUniformScale']-r['targetBodyHeightNative'])<1e-8;assert r['origin']==[128,224] and r['cell']==256;assert sha(R/r['source'])==r['sourceSha256'] and sha(R/r['guide'])==r['guideSha256'];a=np.array(Image.open(R/r['guide']).convert('RGBA'))
 for pt in r['rig'].values():x,y=pt['native'];assert a[y,x,3]>=192
gifs=[]
for file in ['n54-selected-monsters-m1-motion.gif','n54-selected-monsters-m1-fx-game-scale.gif']:
 p=O/file;im=Image.open(p);assert im.n_frames==4 and p.stat().st_size<=8*1024*1024;dur=[]
 for i in range(4):im.seek(i);dur.append(im.info['duration']);assert im.info['duration']==140
 gifs.append(dict(file=p.relative_to(R).as_posix(),frames=4,durations=dur,size=list(im.size),bytes=p.stat().st_size,sha256=sha(p)))
q=dict(task='N54-M1 final source QA',rawCalls=rawChecks,bodyOnlyNeutralSources=2,authoredBodySheets=4,authoredBodyPoses=16,authoredFxSheets=4,authoredFxPhases=16,fxChecks=fxChecks,fullFxRgbaPixels=pixels,inspectionGifs=gifs,sourceAndProofBindingsPortableLfPassed=True,originalNeutral2BytesUnchanged=True,manualVisualReview='W1 inspected both body-only edits, fourbody raw dark sources, native rig/actualdecodedmotionGIF, all4FXoriginal dark sheets,16normalizedFXphaseatlas and actualdecodedFXGIF grass/dark. Wholemonsterweight/handedness/fists/head/feet/crest/cup/edge/knuckleattachments checked; no procedural bodies.',runtimeTimingPending=True,finalCellContractPending=True,canonicalFilesProduced=0,runtimeClaimed=False,damageBalanceNone=True)
(O/'n54-selected-monsters-m1-qa.json').write_text(json.dumps(q,indent=2)+'\n',encoding='utf-8',newline='\n');print('PASS12rawcalls/4body sheets16poses/4FX16phases/',pixels,'fullFXRGBA/COPY4exact/GIF2x4x140ms')
