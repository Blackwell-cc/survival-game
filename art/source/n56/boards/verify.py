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
assert len(alphachecks)==36 and len(pairalphas)==18
font=ImageFont.load_default(size=23);small=ImageFont.load_default(size=17);headerchecks=[];boards={}
for e in r['boards']:
 p=ROOT/e['path'];im=Image.open(p).convert('RGBA');assert sha(p)==e['sha256'] and rgba(im)==e['RGBA_SHA256'];assert im.size==tuple(e['size']);assert im.getchannel('A').getextrema()==(255,255);boards[e['option']]=im
for card in r['cards']:
 p=peaks[card['skillId']];x,y,x1,y1=card['boardCardRect'];crop=boards[card['option']].convert('RGB').crop((x,y,x1,y+66));expected=Image.new('RGB',(x1-x,66),'#20182c');d=ImageDraw.Draw(expected);row=r['skillIDs'].index(p['skillId']);bg=card['background'];d.text((14,7),f'{row+1:02d}  {p["skillId"]} / {p["element"].upper()} / '+('DARK LAIR' if bg=='lair' else 'ACTUAL GRASS'),font=font,fill='#ffe1f4');parts=', '.join(q['key'].split('-',2)[-1]+':'+str(q['phase']) for q in p['parts']);parts=parts if len(parts)<110 else parts[:107]+'...';d.text((14,39),f'batch{p["batch"]} tick{p["actualSourceTimelineIndex"]} | {parts}',font=small,fill='#d9c9e8');assert expected.tobytes()==crop.tobytes(),('caption mismatch',p['skillId'],p['batch']);assert card['contentPixelScale']==1 and card['heroBodyScreenReference']==126.5625 and card['blend']=='NORMAL';headerchecks.append({'option':card['option'],'skillId':p['skillId'],'background':bg,'captionSourceBatchAndPhaseMatch':True})
counts=collections.Counter((c['option'],c['skillId']) for c in r['cards']);assert len(counts)==18 and all(v==2 for v in counts.values());assert all(v['sourceNativeSize']==([64,64] if k=='grass' else [128,128]) and v['tintOrDarkOverlayApplied'] is False for k,v in r['backgrounds'].items())
assert peaks['magicBolt']['actualSourceTimelineIndex']==6 and peaks['magicBolt']['parts'][0]['phase']==2;assert peaks['chainLightning']['actualSourceTimelineIndex']==5;assert all(not(q['key']=='mage-magicbolt-impact' and q['phase']==1) for p in peaks.values() for q in p['parts'])
renderlevels=sorted({q['renderedAlphaLevels'] for c in r['cards'] for q in c['render']['parts']});assert min(renderlevels)>5
# Independently inspect exact Head V2 bytes, all3parts/4phases/2variants and
# reconstruct the actual peak including measured ground204 and separate crack.
v2checks=[];v2alphas={};meteor=peaks['meteor'];assert meteor['batch']=='N56-V2' and meteor['actualSourceTimelineIndex']==33
for e in r['correctedMeteorV2']['paletteManifests']:
 assert sha(ROOT/e['path'])==e['sha256'];m=json.loads((ROOT/e['path']).read_text(encoding='utf-8'));option=m['option']
 for rec in m['records']:
  im=Image.open(ROOT/rec['nativePath']).convert('RGBA');assert sha(ROOT/rec['nativePath'])==rec['nativeSHA256'] and rgba(im)==rec['RGBA_SHA256'];assert im.size==(1024,256)
  assert sha(ROOT/rec['sourceContract']['path'])==rec['sourceContract']['sha256'];assert sha(ROOT/rec['sourceNativePath'])==rec['sourceNativeSHA256']
  for fr in rec['frames']:
   i=fr['index'];f=im.crop((i*256,0,(i+1)*256,256));assert rgba(f)==fr['RGBA_SHA256'];token=(rec['part'],i)
   if token in v2alphas:assert ash(f)==v2alphas[token]
   else:v2alphas[token]=ash(f)
  v2checks.append({'option':option,'part':rec['part'],'nativePath':rec['nativePath'],'sheetSHA256':rec['nativeSHA256'],'fourPhasesRGBAExact':True,'sourceContractSHAExact':True})
 assert not m['selected'] and not m['runtimeIntegrated']
for card in r['cards']:
 assert card['paletteOnlyOldGeometry']==(card['skillId']!='meteor') and card['correctedMeteorV2']==(card['skillId']=='meteor')
 if card['skillId']!='meteor':continue
 assert card['render']['noLegacyMeteorRendered'] and card['render']['impactNativeOrigin']==[128,204]
 scene=Image.new('RGBA',(1920,1080));layers=card['render']['parts'];assert [p['key'] for p in layers]==['head-neon-ground-crack-concept','n56-v2-meteor-impact']
 for part in layers:
  e=part['source'];assert sha(ROOT/e['path'])==e['sha256'];im=Image.open(ROOT/e['path']).convert('RGBA');f=im.crop(tuple(part['sourceCrop']));assert rgba(f)==part['nativeRGBA_SHA256'] and ash(f)==part['nativeAlpha_SHA256'];origin=part['nativeOrigin'];scale=part['screenScale'];assert scale==part['drawScaleProposal']*1.6875;assert part['topLeft']==[round(part['groundScreen'][j]-origin[j]*scale) for j in range(2)];sample=f.convert('RGBa').resize(tuple(part['renderedSize']),Image.Resampling.BILINEAR).convert('RGBA');assert rgba(sample)==part['renderedRGBA_SHA256'];scene.alpha_composite(sample,tuple(part['topLeft']))
  if part['key']=='n56-v2-meteor-impact':assert part['phase']==1 and origin==[128,204] and part['drawScaleProposal']==.75 and '/style-v2/palettes/'+card['option']+'/' in e['path'];assert part['sourceCrop']==[256,0,512,256]
 h=meteor['hero'];e=h['file'];assert sha(ROOT/e['path'])==e['sha256'];hero=Image.open(ROOT/e['path']).convert('RGBA').crop((0,0,256,256));assert rgba(hero)==card['render']['heroFrameRGBA_SHA256'];scene.alpha_composite(hero.resize((216,216),Image.Resampling.NEAREST),tuple(card['render']['heroSourceTopLeft']));crop=scene.crop(card['render']['contentCropFromOriginalScene']);assert rgba(crop)==card['contentRGBA_SHA256']==card['render']['contentRGBA_SHA256']
 # Recover exact floor phase and paste at recorded content placement; compare
 # saved board pixels over the entire card content, not a synthesized hash flag.
 bg=r['backgrounds'][card['background']];tile=Image.open(ROOT/bg['path']).convert('RGBA').resize((108,108),Image.Resampling.BILINEAR);x,y,x1,y1=card['boardCardRect'];floor=Image.new('RGBA',(x1-x,y1-y),(0,0,0,255))
 for ty in range(0,floor.height,108):
  for tx in range(0,floor.width,108):floor.alpha_composite(tile,(tx,ty))
 cx,cy,cx1,cy1=card['contentRect'];floor.alpha_composite(crop,(cx-x,cy-y));expected=floor.convert('RGB').crop((cx-x,cy-y,cx1-x,cy1-y));actual=boards[card['option']].convert('RGB').crop((cx,cy,cx1,cy1));assert expected.tobytes()==actual.tobytes(),'Saved meteor card is not exact reconstructed V2 peak'
assert len(v2checks)==6 and len(v2alphas)==12
assert r['readyForOwnerPaletteChoice'] and not r['readyForOwnerStyleChoice'] and not r['ownerStyleApprovalAllNine'] and not r['awaitingCorrectedMeteorSource']
qa={'task':'N56-A-BOARDS','status':'INTEGRITY PASS / READY FOR OWNER PALETTE CHOICE ONLY / NOT ALL9 STYLE PASS','boards':2,'skillsPerOption':9,'backgroundsPerSkill':2,'savedBoardCards':36,'captionChecks':headerchecks,'gradedLegacySinglePhaseWitnesses':36,'nativeLegacyAlphaBytesChecked':36*256*256,'nativeLegacyAlphaChecks':alphachecks,'clearFaceCorridorChecks':centres,'actualRenderedLayerAlphaLevelCounts':renderlevels,'readOnlyBaselineFiles31SHAUnchanged':len(base['sourceFiles'])==31,'new27ProductionPacks':0,'newFXShapesByBoards':0,'imageGenCallsByBoards':0,'referencePixelsUsed':0,'NORMALOnly':True,'ADDUsed':False,'heroBodyScreenReference':126.5625,'heroOrAmbientPixelsGraded':False,'correctedMeteorV2':{'sixNativeSheetsAll24PhaseRGBAExact':v2checks,'all12PhaseAlphaExactBetweenAandB':True,'impactPeakPhase':1,'impactGround':[128,204],'drawScaleProposal':.75,'actualSavedMeteorCardsReconstructedRGBAExact':4,'noLegacyMeteorRendered':True,'oldWitnessesUnusedHistoryOnly':r['historicalUnusedWitnesses']},'visualReview':'Opened both complete saved final boards after rebuild: new meteor rounded white/pink or warm core reads clearly on darklair and actual grass, no legacy sharp meteor, no dark plate, body and FX unclipped. Other8 cards explicitly palette-only legacygeometry, not finalsoftstyle. Meteor actual new V2 Head variants, NORMAL without board grading.','ownerChoice':None,'PartBAllowed':False,'readyForOwnerPaletteChoice':True,'ownerStyleApprovalAllNine':False,'runtimeCapture':False,'CodeIntegrated':False,'sourceReportSHA256':sha(OUT/'n56-boards.json'),'verifierSHA256':sha(__file__)}
(OUT/'n56-boards-qa.json').write_text(json.dumps(qa,indent=2)+'\n',encoding='utf-8',newline='\n');print(json.dumps({'QA':'INTEGRITY PASS','boards':2,'IDs':9,'cards':36,'legacyWitnesses':36,'V2Sheets':6,'V2Phases':24,'meteorCardsReconstructed':4,'headersExact':len(headerchecks),'baselineFilesUnchanged':31,'readyPaletteChoice':True}))
