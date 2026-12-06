"""Append a reviewed source batch to the legendary skill library, preserving earlier batches."""
from pathlib import Path
from PIL import Image
import argparse,json,hashlib,numpy as np
R=Path(__file__).resolve().parents[4];O=R/'docs/art-previews'
ap=argparse.ArgumentParser();ap.add_argument('--batch',required=True);ap.add_argument('--source-commit',required=True);args=ap.parse_args();b=args.batch;prefix=f'n54-legend-skills-batch{b}'
def read(p):return json.loads(Path(p).read_text(encoding='utf-8-sig'))
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def tsha(p):return hashlib.sha256(Path(p).read_text(encoding='utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode('utf8')).hexdigest()
def write(p,d):Path(p).write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
part=O/f'n54-legend-skills-canonical-batch{b}.json';assert not part.exists(),'Do not overwrite a published batch with this append command'
src=read(O/f'{prefix}.json');view=src.get('preview',src.get('inspection'));assert view;assets=[];skills={}
for r in src['records']:
 p=R/r['inspectionSheet']['path'];assert sha(p)==r['inspectionSheet']['sha256'];im=Image.open(p).convert('RGBA');a=np.asarray(im);c=r['inspectionCell'];assert c==256 and im.size==(c*4,c);assert len({tuple(v) for v in a[a[:,:,3]>0][:,:3]})<=64 and set(np.unique(a[:,:,3])).issubset({0,64,128,192,255})
 frames=[]
 for i,f in enumerate(r['frames']):
  imf=im.crop((i*c,0,(i+1)*c,c));h=hashlib.sha256(imf.tobytes()).hexdigest();assert h==f['rgbaSha256'];bb=imf.getbbox();assert bb and min(bb[0],bb[1],c-bb[2],c-bb[3])>=2;frames.append({'index':i,'phase':f['phase'],'nativeOrigin':f.get('nativeOrigin',f.get('inspectionOrigin')),'nativeSockets':f.get('nativeSockets',{}),'bounds':list(bb),'rgbaSHA256':h})
 assert len({f['rgbaSHA256'] for f in frames})==4 and len({tuple(f['nativeOrigin']) for f in frames})==1
 key=r['key'];classid=key.split('-')[0];component=key.rsplit('-',1)[-1];name='fx_legend_'+key.replace('-','_')+'_4f.png';dest=R/'art/incoming'/name;assert not dest.exists(),'Do not overwrite existing canonical art accidentally'
 if component in ['flight','projectile']:mode='projectile-world'
 elif component in ['hit','impact','explosion','contact','shatter','break','arrival','arrive','debris']:mode='impact-world'
 elif component in ['loop','aura','burst','spikes']:mode='actor-ground'
 elif component in ['warning','field']:mode='target-world'
 elif component in ['fall','blade']:mode='orbit-world' if r['skillId']=='bladeOrbit' else 'fall-world'
 elif component=='segment':mode='link-world'
 elif component=='node':mode='impact-world'
 elif component=='strike':mode='beam-world'
 elif component=='trail':mode='motion-trail-world'
 elif component in ['depart','start']:mode='cast-origin-world'
 else:mode='actor-local'
 sourceMode=r.get('proposedWorldAnchorMode',mode)
 mode={'weapon-local':'actor-local','world-ground':'impact-world','target-ground':'target-world','target-ground-field':'target-world','world-endpoints':'beam-world','world-travel':'fall-world','start-world':'cast-origin-world','trail-world':'motion-trail-world','departure-world':'cast-origin-world','travel-world':'link-world','arrival-world':'impact-world','projectile-tail-world':'projectile-world'}.get(sourceMode,sourceMode)
 assert mode in ['actor-local','actor-ground','projectile-world','impact-world','target-world','orbit-world','fall-world','link-world','beam-world','motion-trail-world','cast-origin-world']
 socket=r.get('targetBodyAnchor') or (('grip' if classid=='warrior' else 'freePalmCentre') if mode=='actor-local' else 'groundOrigin' if mode=='actor-ground' else None)
 asset={'file':name,'path':dest.relative_to(R).as_posix(),'source':p.relative_to(R).as_posix(),'sha256':sha(p),'skillId':r['skillId'],'classId':classid,'part':component,'cell':c,'size':[c*4,c],'frameCount':4,'frames':frames,'origin':frames[0]['nativeOrigin'],'normalizedOrigin':[v/c for v in frames[0]['nativeOrigin']],'drawScaleProposal':view['FXDrawScaleProposals'][key],'worldAnchorMode':mode,'actorSocket':socket,'loopWhileEntityAlive':component in ['loop','aura','field'] or mode in ['projectile-world','orbit-world','motion-trail-world'],'runtimeTimingConfirmed':False,'inspectionFrameMs':view.get('fourPhaseInspectionMs',160),'blend':'NORMAL','baselineAxis':'+X/right for directional FX; convert sim0east versus weapon0upCW explicitly','hitboxDefinedByImage':False,'batch':b}
 if r['skillId']=='whirlSlash' and component=='loop':asset.update({'attachmentOffsetNativeProposal':[0,-42],'proofLocalTargetNative':[128,150],'depthSplitAtNativeRow':140,'depthOrder':'rows<140 behind actor; rows>=140 in front; same source recombines exactly','lifetimeNote':'Temporary whirl cast effect; repeat phases only during actual live effect, not a permanent outfit aura.'})
 asset.update({'nativeSockets':r.get('nativeSockets',{}),'attachmentOffsetNativeProposal':r.get('attachmentOffsetNativeProposal',asset.get('attachmentOffsetNativeProposal',[0,0])),'sourceSocketStatus':r.get('socketStatus'),'sourceRecordPath':f'docs/art-previews/{prefix}.json'})
 if sourceMode!=mode:asset.update({'sourceWorldAnchorProposal':sourceMode,'sourceTargetBodyAnchorDescription':r.get('targetBodyAnchor'),'actorSocket':None})
 if key=='warrior-groundslam-charge':
  assert r.get('targetBodyAnchor')=='actual attack grip/weaponTip midpoint'
  asset.update({'actorSocketRule':{'kind':'midpoint','from':'grip','to':'weaponTip','useActualFrameRig':True},'attachmentOffsetNativeProposal':[0,0]})
 if key=='warrior-groundslam-impact':asset['worldAnchorRule']='Authoritative ground strike reached by actual attack weaponTip; do not keep following the hand after release.'
 if key=='warrior-groundslam-debris':asset['worldAnchorRule']='Same authoritative fixed ground strike as groundSlam impact.'
 if key=='mage-meteor-fall':
  for f,original in zip(frames,r['frames']):
   f['nativeFeatures']={k:original[k] for k in ['leadingTipNative','leadingTipLowerEdge','leadingTipStatus']}
  asset['worldAnchorRule']='Per-frame actual leadingTipLowerEdge reaches the same authoritative target ground as warning and impact; origin is the core, not the leading edge.'
 if key=='mage-blink-depart':asset['worldAnchorRule']='Fixed authoritative departure ground; does not follow the hero after teleport.'
 if key=='mage-blink-trail':asset['worldAnchorRule']='Transient link between fixed authoritative departure and arrival ground using per-frame from/to sockets; not a moving-actor trail or extra gameplay entity.'
 if key=='mage-blink-arrive':asset['worldAnchorRule']='Fixed authoritative arrival ground; no extra damage or invulnerability inferred from the graphic.'
 if mode=='fall-world':asset['baselineAxis']='+Y/down for this vertical falling source; use measured leading-tip features, not the horizontal projectile convention.'
 if key=='warrior-skyblades-blade':
  for f,original in zip(frames,r['frames']):f['nativeFeatures']={k:original[k] for k in ['leadingTipNative','leadingTipLowerEdge','singleSourceBlade','CodeOwnsLiveBladeCount']}
  asset['worldAnchorRule']='ONE source blade; authoritative simulation owns live blade count. Each phase leadingTipLowerEdge reaches the same warning/impact ground.'
 if key=='mage-thunderstorm-strike':
  for f,original in zip(frames,r['frames']):f['nativeSockets']={'from':original['startSocketNative'],'to':original['endSocketNative']}
  asset.update({'baselineAxis':'+Y/down from measured upper electrical socket to lower socket, not the decorative image bounds.','worldAnchorRule':'Lower per-phase electrical socket reaches authoritative field/impact ground; upper socket controls the other beam endpoint. Do not infer height/radius/damage from decorative bounds.'})
 if key=='warrior-bladeorbit-blade':asset['worldAnchorRule']='ONE source blade. Simulation owns live entity count, orbit centre/radius and heading. Use the actual per-phase core/tip features and keep the hero unrotated.'
 if key=='mage-icelance-flight':asset['worldAnchorRule']='Authoritative projectile core at native core152128; actual per-phase tip240128 reaches contact and tail92128 drives the separate wake. Do not attach texture centre to the target.'
 if key=='mage-icelance-trail':asset['worldAnchorRule']='Native attachment224128 follows the actual same-phase projectile tail92128, not the actor and not a fixed departure-to-arrival link. Dispose with the projectile.'
 assets.append(asset);skills.setdefault(r['skillId'],{'classId':classid,'files':[],'combatFXArtComplete':True,'actualGameVerified':False})['files'].append(asset['path'])
assert 1<=len(assets)<=10 and 1<=len(skills)<=2
existing=read(O/'n54-legend-skills-runtime.json');assert not set(skills).intersection(existing['skills'])
for a in assets:(R/a['path']).write_bytes((R/a['source']).read_bytes())
bound=[f'docs/art-previews/{prefix}.json',f'art/source/n54/legend-skills/source-batch{b}/generation.json','docs/art-previews/n54-legend-runtime.json','art/source/n54/legend-skills/accept-batch.py']
write(part,{'task':'N54 legendary combatFX canonical batch'+b,'sourceCommit':args.source_commit,'assets':assets,'skills':skills,'HeadAcceptanceEvidence':f'docs/art-previews/{prefix}-head-qa.json','sourceBindings':[{'file':p,'sha256':tsha(R/p),'hashPolicy':'sha256-utf8-lf'} for p in bound],'CodeAcknowledged':False,'runtimeIntegrated':False})
allassets=[];allskills={};bindings=[]
for p in sorted(O.glob('n54-legend-skills-canonical-batch[0-9][0-9].json')):
 d=read(p);assert not set(allskills).intersection(d['skills']);allassets.extend(d['assets']);allskills.update(d['skills']);bindings.append({'file':p.relative_to(R).as_posix(),'sha256':tsha(p),'hashPolicy':'sha256-utf8-lf'})
assert len({x['file'] for x in allassets})==len(allassets)
for x in allassets:assert sha(R/x['path'])==sha(R/x['source'])==x['sha256']
planp=Path(__file__).parent/'plan.json';plan=read(planp)
for r in plan['rows']:
 if r['skillId'] in allskills:r['legendCombatFXComplete']=True;r['canonicalAssets']=allskills[r['skillId']]['files']
plan.update({'status':f'Art{len(allskills)}of18combat skills delivered; remaining{18-len(allskills)}notcomplete; actualgameverificationpending','newlyGeneratedAssets':len(allassets),'newCanonicalAssets':len(allassets),'artCompletedSkillIDs':list(allskills)});write(planp,plan)
m=read(O/'n54-legend-skills-runtime.json');m.update({'availableSkillArt':list(allskills),'missingSkillArt':[x['skillId'] for x in plan['rows'] if x['skillId'] not in allskills],'allSkillsArtComplete':len(allskills)==18,'availableCanonical':len(allassets),'assets':allassets,'skills':allskills,'sourceBindings':bindings,'preview':f'docs/art-previews/{prefix}-game-scale.gif','lastArtBatch':b,'artReadyForAvailableSkills':True,'CodeAcknowledged':False,'runtimeIntegrated':False,'deployed':False});write(O/'n54-legend-skills-runtime.json',m)
cfgp=R/'art/asset-selection.json';cfg=read(cfgp);g=next(x for x in cfg['groups'] if x['id']=='N54-LEGEND-SKILLS');g.update({'title':f'สกิลตำนาน{len(allskills)}จาก18สกิล — {len(allassets)}แผ่น','files':[x['file'] for x in allassets],'preview':f'docs/art-previews/{prefix}-game-scale.png'});g['defaultUsage']['description']=f'Owner asks spectacular legendary/story skills. Art complete for{len(allskills)}/18 skills; remaining{18-len(allskills)}notcomplete. Code/game verification pending.';write(cfgp,cfg)
print(json.dumps({'newCanonical':len(assets),'availableCanonical':len(allassets),'availableSkillArt':list(allskills),'remainingSkills':18-len(allskills),'runtimeIntegrated':False}))
