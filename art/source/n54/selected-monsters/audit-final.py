"""Bind all20 checked files, current registry and inspected proofs without claiming runtime."""
from pathlib import Path
from PIL import Image,ImageSequence
import hashlib,json
R=Path(__file__).resolve().parents[4];O=R/'docs/art-previews'
def read(p):return json.loads(Path(p).read_text(encoding='utf-8-sig'))
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def textsha(p):return hashlib.sha256(Path(p).read_text(encoding='utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode('utf8')).hexdigest()
m=read(O/'n54-minions-runtime.json');plan=read(Path(__file__).parent/'delivery-plan.json');reg=read(R/'art/selected-assets.json');assert m['complete'] and m['artReady'] and len(m['assets'])==20 and not m['missingCanonical'];assert not m['runtimeIntegrated'] and not m['CodeAdapterAcknowledged']
assert {x['file'] for x in m['assets']}==set(plan['files']);selected=[x for x in reg['assets'] if x['task']=='N54-MINIONS'];assert len(selected)==20
for x in m['assets']:
 assert sha(R/x['path'])==sha(R/x['source'])==x['sha256'];s=next(y for y in selected if y['file']==x['path']);assert s['sha256']==x['sha256'] and s['cellSize']==x['cell'] and s['frames']==x['frameCount'] and s['usage']['status']=='ready-to-integrate'
assert len(m['characters'])==4;assert sum(x['frameCount'] for x in m['assets'] if x['kind']=='body')==40;assert sum(x['authoredPoseCount'] for x in m['assets'] if x['kind']=='body')==36;assert sum(x['frameCount'] for x in m['assets'] if x['kind']=='FX')==32
qs=[read(O/f'n54-minions-batch{b}-head-qa.json') for b in ['M1','M2']];assert all(x['artPass'] and x['canonicalCount']==10 for x in qs);total=sum(x['nativePixelsCompared'] for x in qs);assert total==2933760
proofs=[]
for name in ['n54-minions-batchM1-gameproof','n54-minions-batchM2-gameproof','n54-minions-four-gameproof']:
 p=O/(name+'.json');q=read(p);assert q['visualPass'] is True;gpath=R/q['gif']['file'];assert sha(gpath)==q['gif']['sha256'];g=Image.open(gpath);assert g.n_frames==len(q['gif']['actualFrames'])
 for i,f in enumerate(ImageSequence.Iterator(g)):assert hashlib.sha256(f.convert('RGBA').tobytes()).hexdigest()==q['gif']['actualFrames'][i]['rgbaSHA256']
 proofs.append({'file':gpath.relative_to(R).as_posix(),'sha256':sha(gpath),'actualDecodedFrames':g.n_frames,'HeadOpened':True})
source=read(O/'n54-minions-source-head-qa.json');assert source['originalCount']==30
for x in source['records']:assert sha(R/x['file'])==sha(x['generatorOutput'])==x['sha256']
bound=['docs/art-previews/n54-minions-runtime.json','docs/art-previews/n54-minions-handoff.md','docs/art-previews/n54-minions-batchM1-head-qa.json','docs/art-previews/n54-minions-batchM2-head-qa.json','docs/art-previews/n54-minions-source-head-qa.json','art/asset-selection.json','art/selected-assets.json','art/source/n54/selected-monsters/audit-final.py']
report={'task':'N54 four owner-selected stage monsters final delivery','artPass':True,'canonical':20,'bodySheets':12,'bodyTimelineSlots':40,'authoredBodyPoses':36,'FXSheets':8,'authoredFXPhases':32,'nativePixelsCompared':total,'nativeRGBABytesCompared':total*4,'originalGeneratedBytesVerified':30,'files':[{'file':x['path'],'sha256':x['sha256']} for x in m['assets']],'registry':{'selectedCanonical':reg['totalSelectedFiles'],'tasks':len(reg['tasks']),'minions':20},'proofs':proofs,'sourceBindings':[{'file':p,'sha256':textsha(R/p),'hashPolicy':'sha256-utf8-lf'} for p in bound],'CodeAdapterAcknowledged':False,'runtimeIntegrated':False,'deployed':False,'remainingStageWork':'BossA40frame production waits for Code384/768 density/origin contract; selectedArenaA concept still requires Code world/navigation/renderer production contract. Legendary20 already separate and complete.'}
(O/'n54-minions-final-head-qa.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n');print(json.dumps({k:report[k] for k in ['artPass','canonical','bodyTimelineSlots','authoredBodyPoses','nativePixelsCompared','registry']}))
