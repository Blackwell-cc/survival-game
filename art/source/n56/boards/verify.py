"""Audit saved concept boards/native witnesses and immutable N54 inputs."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,hashlib,collections
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[3];OUT=ROOT/'docs/art-previews'
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
rgba=lambda im:hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
ash=lambda im:hashlib.sha256(im.getchannel('A').tobytes()).hexdigest()
r=json.loads((OUT/'n56-boards.json').read_text(encoding='utf-8'));base=json.loads((ROOT/r['readOnlyBaseline']['path']).read_text(encoding='utf-8'));assert r['ownerChoice'] is None and r['PartBAllowed'] is False;assert len(r['skillIDs'])==len(set(r['skillIDs']))==9;assert r['builtInImageGenCallsByBoards']==r['newAuthoredFXShapes']==r['newNativeProductionSheets']==0
for path,h in base['sourceFiles'].items():assert sha(ROOT/path)==h,path
assert sha(ROOT/base['ownerReference']['path'])==base['ownerReference']['sha256']
for key in ['readOnlyBaseline','paletteOptions','sourceLegacyShowcase','sourceN54Runtime','builder']:
 e=r[key];assert sha(ROOT/e['path'])==e['sha256'],key
assert len(r['sourcePeakPlan'])==9;peaks={e['skillId']:e for e in r['sourcePeakPlan']};alphachecks=[];centres=[];pairalphas={}
for g in r['colourGrades']:
 e=g['gradedNativeConceptWitness'];assert sha(ROOT/e['path'])==e['sha256'];im=Image.open(ROOT/e['path']).convert('RGBA');assert im.size==(256,256) and rgba(im)==g['gradedRGBA_SHA256'];sp=ROOT/g['sourceNativeSheet']['path'];assert sha(sp)==g['sourceNativeSheet']['sha256'];sheet=Image.open(sp).convert('RGBA');n=g['phase'];src=sheet.crop((n*256,0,(n+1)*256,256));assert rgba(src)==g['sourceRGBA_SHA256'];assert src.getchannel('A').tobytes()==im.getchannel('A').tobytes();assert src.getbbox()==im.getbbox();assert ash(im)==g['alphaSHA256SourceAndGraded'];assert g['accentFraction']<=.060001
 token=(g['key'],n)
 if token in pairalphas:assert ash(im)==pairalphas[token]
 else:pairalphas[token]=ash(im)
 for s in g['centreSamples']:
  p=tuple(s['point']);assert im.getpixel(p)[3]==src.getpixel(p)[3]==s['gradedAlpha']
 if g['key'] in ['mage-frostring-loop','mage-frostring-spikes','mage-manashield-loop','mage-blink-arrive']:
  assert src.getpixel((128,95))[3]==im.getpixel((128,95))[3]==0;centres.append({'option':g['option'],'key':g['key'],'phase':n,'nativeFaceCorridorPoint':[128,95],'alpha':0})
 alphachecks.append({'option':g['option'],'key':g['key'],'phase':n,'all65536NativeAlphaBytesUnchanged':True,'boundsUnchanged':True,'sourceEmptyPixelsRemainEmpty':True,'accentFraction':g['accentFraction']})
assert len(alphachecks)==38 and len(pairalphas)==19
font=ImageFont.load_default(size=23);small=ImageFont.load_default(size=17);headerchecks=[];boards={}
for e in r['boards']:
 p=ROOT/e['path'];im=Image.open(p).convert('RGBA');assert sha(p)==e['sha256'] and rgba(im)==e['RGBA_SHA256'];assert im.size==tuple(e['size']);assert im.getchannel('A').getextrema()==(255,255);boards[e['option']]=im
for card in r['cards']:
 p=peaks[card['skillId']];x,y,x1,y1=card['boardCardRect'];crop=boards[card['option']].convert('RGB').crop((x,y,x1,y+66));expected=Image.new('RGB',(x1-x,66),'#20182c');d=ImageDraw.Draw(expected);row=r['skillIDs'].index(p['skillId']);bg=card['background'];d.text((14,7),f'{row+1:02d}  {p["skillId"]} / {p["element"].upper()} / '+('DARK LAIR' if bg=='lair' else 'ACTUAL GRASS'),font=font,fill='#ffe1f4');parts=', '.join(q['key'].split('-',2)[-1]+':'+str(q['phase']) for q in p['parts']);parts=parts if len(parts)<110 else parts[:107]+'...';d.text((14,39),f'batch{p["batch"]} tick{p["actualSourceTimelineIndex"]} | {parts}',font=small,fill='#d9c9e8');assert expected.tobytes()==crop.tobytes(),('caption mismatch',p['skillId'],p['batch']);assert card['contentPixelScale']==1 and card['heroBodyScreenReference']==126.5625 and card['blend']=='NORMAL';headerchecks.append({'option':card['option'],'skillId':p['skillId'],'background':bg,'captionSourceBatchAndPhaseMatch':True})
counts=collections.Counter((c['option'],c['skillId']) for c in r['cards']);assert len(counts)==18 and all(v==2 for v in counts.values());assert all(v['sourceNativeSize']==([64,64] if k=='grass' else [128,128]) and v['tintOrDarkOverlayApplied'] is False for k,v in r['backgrounds'].items())
assert peaks['magicBolt']['actualSourceTimelineIndex']==6 and peaks['magicBolt']['parts'][0]['phase']==2;assert peaks['chainLightning']['actualSourceTimelineIndex']==5;assert all(not(q['key']=='mage-magicbolt-impact' and q['phase']==1) for p in peaks.values() for q in p['parts'])
renderlevels=sorted({q['renderedAlphaLevels'] for c in r['cards'] for q in c['render']['parts']});assert min(renderlevels)>5
qa={'task':'N56-A-BOARDS','status':'source concepts QA PASS / Head review and owner choice pending','boards':2,'skillsPerOption':9,'backgroundsPerSkill':2,'savedBoardCards':36,'captionChecks':headerchecks,'gradedNativeSinglePhaseWitnesses':38,'nativeAlphaBytesChecked':38*256*256,'nativeAlphaChecks':alphachecks,'clearFaceCorridorChecks':centres,'actualRenderedLayerAlphaLevelCounts':renderlevels,'legacyAlphaPolicy':'Native existing five-level channels retained byte-exact by owner-prescribed preserve-alpha concept grade; scaled render uses continuous8bit, no new5level quantization/cutoff/halo painting.','readOnlyBaselineFiles31SHAUnchanged':len(base['sourceFiles'])==31,'new27ProductionPacks':0,'newFXShapes':0,'imageGenCalls':0,'referencePixelsUsed':0,'NORMALOnly':True,'ADDUsed':False,'heroBodyScreenReference':126.5625,'heroOrAmbientPixelsGraded':False,'visualReview':'Opened both complete saved boards. Element colours distinguish a; b is pink/magenta/violet with small elemental accents. Actual grass and darklair remain visible, no new grey/brown plate; Mage face visible inside ring/shield/blink. Debris/cracks retain source geometry.','ownerChoice':None,'PartBAllowed':False,'runtimeCapture':False,'CodeIntegrated':False,'sourceReportSHA256':sha(OUT/'n56-boards.json')}
(OUT/'n56-boards-qa.json').write_text(json.dumps(qa,indent=2)+'\n',encoding='utf-8',newline='\n');print(json.dumps({'QA':'PASS','boards':2,'IDs':9,'cards':36,'alphaWitnesses':38,'nativeAlphaBytes':38*256*256,'headersExact':len(headerchecks),'baselineFilesUnchanged':31}))

assert r['paletteOnlyOldGeometry'] and r['awaitingCorrectedMeteorSource'] and not r['latestSoftShapeStyleApproved'] and not r['readyForOwnerStyleChoice']
qa.update(status='PALETTE CHECKPOINT INTEGRITY PASS / latest soft-shape style NOT approved',paletteOnlyOldGeometry=True,latestSoftShapeStyleApproved=False,awaitingCorrectedMeteorSource=True,readyForOwnerStyleChoice=False)
qa['visualReview']+=' Latest soft/plump/no-outline correction supersedes conflicting legacy outline and alpha-lock requirements for future artwork. This report checks history integrity only, not style approval.'
(OUT/'n56-boards-qa.json').write_text(json.dumps(qa,indent=2)+'\n',encoding='utf-8',newline='\n')
