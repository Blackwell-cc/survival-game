"""Head-only inventory/registry builder for the owner's two selected legendary sets."""
from pathlib import Path
import json,hashlib,copy
R=Path(__file__).resolve().parents[3];O=R/'docs/art-previews'
def read(p):return json.loads(Path(p).read_text(encoding='utf-8-sig'))
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def textsha(p):return hashlib.sha256(Path(p).read_text(encoding='utf-8-sig').encode('utf8')).hexdigest()
def write(p,d):Path(p).write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
plan=read(R/'art/source/n54/legend-delivery-plan.json');fx=read(O/'n54-legend-hero-fx.json');covers=read(O/'n54-legend-hero-cover.json');base=read(O/'hero5-runtime-v2.json')
combat_path=O/'n54-legend-hero-combat.json';combat=read(combat_path) if combat_path.exists() else {'classes':{}}
for cls,cm in combat['classes'].items():
 for state,sm in cm['states'].items():
  assert state not in covers['classes'][cls]['states'],('Conflicting source state',cls,state)
  covers['classes'][cls]['states'][state]=sm
assets=[];classes={c:{'states':{}} for c in ['warrior','mage']};effects={}
for a in plan['assets']:
 path=R/'art/incoming'/a['file']
 if not path.exists():continue
 source=R/a['source'];assert path.read_bytes()==source.read_bytes(),('Canonical differs from current reviewed producer source',a['file'])
 h=sha(path);record={**a,'path':path.relative_to(R).as_posix(),'sha256':h,'sourceSha256':sha(source),'frameCount':a['frames'],'size':[a['cell']*a['frames'],a['cell']]}
 if a['kind']=='separate-FX':
  source_meta=fx['layers'][a['key']];assert h==source_meta['sha256'];record['frames']=[{'index':i,'rgbaSha256':fh,'bounds':source_meta['frameBounds'][i]} for i,fh in enumerate(source_meta['frameSha256'])]
  effects[a['key']]={'file':record['path'],'sha256':h,'cell':a['cell'],'frameCount':4,'frameDurationsMs':[140]*4,'loopMs':560,'sourceOrigin':source_meta['origin'],'actorRelativeNeutralPlacementNative':source_meta['placement'],'role':source_meta['role'],'blend':'NORMAL preserves violet on grass; optional separately isolated hot-core ADD only','attachmentStatus':'neutral proof calibration; weapon/gem layers require actual per-pose rig transform','sourceFrameSHA256':source_meta['frameSha256']}
 else:
  sm=covers['classes'][a['class']]['states'][a['state']];assert h==sm['sha256'] and sm['frames']==a['frames'];frames=copy.deepcopy(sm['rig']);record['frames']=copy.deepcopy(frames)
  for i,frame in enumerate(frames):frame['index']=i;frame['durationMs']=(sm.get('durations') or [None]*len(frames))[i] or sm.get('frameMs') or a['frameMs'] or base['classes'][a['class']]['states'][a['state']]['frames'][i]['durationMs']
  classes[a['class']]['states'][a['state']]={'file':record['path'],'sha256':h,'cell':256,'frameCount':a['frames'],'frames':frames,'sourceFrameSHA256':sm['frameSha256'],'loop':sm.get('loop',a['state'] in ['idle','run']),'holdLast':sm.get('holdLast',False),'releaseFrames':sm.get('releaseFrames',[])}
 assets.append(record)
assert len({a['file'] for a in assets})==len(assets)
missing=[a['file'] for a in plan['assets'] if not any(b['file']==a['file'] for b in assets)]
m={'task':'N54-LEGEND','schemaVersion':1,'ownerSelection':'Exact Warrior/Mage looks, weapons and animated effects selected by owner399ae6a1; use at maximum level. No new a/b approval.','scope':'Selected legendary two sets only; does not unlock unselected dragon/guardian/lair PartB.','expectedCanonical':20,'availableCanonical':len(assets),'missingCanonical':missing,'complete':not missing,'activationReady':False,'CodeAdapterAcknowledged':False,'runtimeIntegrated':False,'display':plan['coverContract'],'baseRuntimeManifest':plan['baseRuntimeManifest'],'classes':classes,'effects':effects,'assets':assets,'sourceBindings':[{'path':p,'sha256':textsha(R/p),'hashPolicy':'sha256-utf8-lf'} for p in ['art/source/n54/legend-delivery-plan.json','docs/art-previews/n54-legend-hero-fx.json','docs/art-previews/n54-legend-hero-cover.json','docs/art-previews/hero5-runtime-v2.json']+(['docs/art-previews/n54-legend-hero-combat.json'] if combat_path.exists() else [])],'proofs':{'FX':'docs/art-previews/n54-legend-hero-effects.gif','movementSource':'docs/art-previews/n54-legend-hero-cover-walk-game-scale.gif','FXHeadQA':'docs/art-previews/n54-legend-hero-fx-head-qa.json','movementSourceHeadQA':'docs/art-previews/n54-legend-movement-head-qa.json'},'integrationNotes':['Full-body covers replace default body draw; do not leave old shield or128masks underneath.','Read per-lookcell/origin/drawScale and every measured rig, not64/cell. Base192/ground96,169 stays unchanged; legend256/ground128,192 shares the same world foot.','No activation until full20 usable sheets and codeadapter/pose attachments are verified. Publication and converter pass are not gameplay/deployment proof.','Other3 base classes do not unlock combat mechanics from art availability.']}
write(O/'n54-legend-runtime.json',m)
cfg=read(R/'art/asset-selection.json');group=next((g for g in cfg['groups'] if g['id']=='N54-LEGEND'),None)
if group is None:
 group={'id':'N54-LEGEND','phase':2,'pr':16,'mode':'native-sheet','preview':'docs/art-previews/n54-legend-hero-effects.png','animation':'docs/art-previews/n54-legend-hero-effects.gif','notes':'docs/art-previews/n54-code-handoff.md','manifest':'docs/art-previews/n54-legend-runtime.json','prompt':'art/source/n54/legend-delivery-plan.json'};cfg['groups'].append(group)
group['title']=f'ชุดตำนาน Warrior/Mage ที่เจ้าของเลือก — ส่งแล้ว{len(assets)}/20ไฟล์'
group['files']=[a['file'] for a in assets]
group['defaultUsage']={'status':'ready-to-integrate','description':f'Owner-selected max-level legendary set: checked canonical{len(assets)}/20; '+('all art delivered, Code adapter and actual game verification pending.' if not missing else 'full set incomplete, do not activate yet.'),'notes':'Actual plan/runtime manifest declares missing states, if any, and Codeadapter/attachment verification pending. Original imagegen sources and Head visual/pipeline QA retained. This does not approve other N54 creature/arena PartB or claim gameplay/deployment.'}
write(R/'art/asset-selection.json',cfg);print(json.dumps({'canonical':len(assets),'expected':20,'bodySheets':sum(len(c['states']) for c in classes.values()),'FXSheets':len(effects),'missing':len(missing),'activationReady':False}))
