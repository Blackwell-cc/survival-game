from pathlib import Path
from PIL import Image,ImageSequence,ImageFilter
import json,hashlib,subprocess,numpy as np,sys
R=Path('.');O=R/'docs/art-previews';m=json.loads((O/'map-scene-kit.json').read_text());sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();result={}
assert len(m['expectedMapAssets24'])==24 and m['availableMapAssets']==24
for s in m['sources']:
 p=s['path']
 if p.startswith('git:'):
  _,rev,path=p.split(':',2);data=subprocess.check_output(['git','show',f'{rev}:{path}'])
 else:data=Path(p).read_bytes()
 assert hashlib.sha256(data).hexdigest()==s['sha256'],p
for view in ['plaza','gate']:
 assert Image.open(O/f'map-scene-{view}.png').size==(1920,1080)
 a=m['animations'][view];g=Image.open(a['path']);frames=[np.asarray(im.convert('RGB')).copy() for im in ImageSequence.Iterator(g)];dur=[]
 for im in ImageSequence.Iterator(g):dur.append(im.info.get('duration'))
 assert g.size==(960,540) and Path(a['path']).stat().st_size<8*1024*1024 and sum(dur)==a['totalDurationMs'];static=[]
 for p in m['placements'][view]:
  if not p.get('hero'):continue
  src=Image.open(R/'art/incoming'/f'hero_{p["hero"]}_default_idle_4f.png').convert('RGBA').crop((0,0,192,192)).resize((162,162),Image.Resampling.BILINEAR);mask=Image.new('L',(1920,1080));x,y=p['screenAnchor'];mask.paste(src.getchannel('A'),(round(x-96*.84375),round(y-169*.84375)));mask=mask.resize((960,540),Image.Resampling.BILINEAR).filter(ImageFilter.MinFilter(3));core=np.asarray(mask)==255;assert core.sum()>200
  diffs=[int(np.any(frames[i][core]!=frames[0][core],axis=1).sum()) for i in range(len(frames))];assert max(diffs)==0,(view,p['hero'],diffs);static.append(dict(hero=p['hero'],unchangedOpaqueCorePixels=int(core.sum()),differentPixelsAllFrames=max(diffs)))
 assert all(x['diagnosticRadius12Clear'] for x in m['geometry'][view]['actors']);assert not m['geometry'][view]['laneViolations'];assert all(x['destinationOutsideAllBlockers'] for x in m['geometry'][view]['approaches']);result[view]=dict(encodedFrames=len(frames),durationsMs=dur,totalMs=sum(dur),gifSha256=sha(Path(a['path'])),gifBytes=Path(a['path']).stat().st_size,stationaryHeroCoreProof=static,laneViolations=0,approachDestinationsOutsideBlockers=True)
if '--expect-final-reject' in sys.argv:
 before=sha(O/'map-scene-kit.json');proc=subprocess.run([sys.executable,'art/source/map-scene/render.py','--final'],capture_output=True,text=True);assert proc.returncode!=0 and 'FINAL GUARD REJECTED' in proc.stderr;assert before==sha(O/'map-scene-kit.json');result['negativeFinalGuard']=dict(rejected=True,reason=proc.stderr.strip(),existingPartialOutputsUnchanged=True)
result.update(task='MAP-SCENE',finalGuardPassed=m['finalGuard'],allPass=True,canonicalInputsUnchanged=True,complete24CurrentNotClaimed=bool(m['inputIssues']),sourceCount=len(m['sources']),visualReview='W1 opened both fullHD scenes, native24 contact and actual encoded charge/open/settle/loop decoded phases, FX actual grass NORMAL/ADD+dark ADD. Stationary neutral heroes remain clear; fountain uses actual two rim spills, no central fake jet; planted islands, door aprons and pier-only opening checked. Art composition, not runtime or approved layout.');(O/'map-scene-qa.json').write_text(json.dumps(result,indent=2)+'\n');print('Scene QA PASS, stationary hero core exact, clear lanes/aprons. finalGuard=',m['finalGuard'])
