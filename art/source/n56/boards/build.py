"""Owner-authorized concept RGB grading of existing N54 peaks; no new FX shapes."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,hashlib,math
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[3];OUT=ROOT/'docs/art-previews'
IDS=['magicBolt','fireball','frostRing','chainLightning','meteor','manaShield','blink','iceLance','thunderStorm']
ELEMENT={'magicBolt':'magic','fireball':'fire','frostRing':'ice','chainLightning':'lightning','meteor':'fire','manaShield':'magic','blink':'magic','iceLance':'ice','thunderStorm':'lightning'}
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
def ash(im):return hashlib.sha256(im.getchannel('A').tobytes()).hexdigest()
def rel(p):return Path(p).relative_to(ROOT).as_posix()
def bind(p):return {'path':rel(p),'sha256':sha(p)}
def load(p):return json.loads(Path(p).read_text(encoding='utf-8'))
def dump(p,x):Path(p).write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
baselinepath=ROOT/'art/source/n56/read-only-baseline.json';BASE=load(baselinepath)
for f,h in BASE['sourceFiles'].items():assert sha(ROOT/f)==h,f
assert sha(ROOT/BASE['ownerReference']['path'])==BASE['ownerReference']['sha256'];assert BASE['ownerChoice'] is None and BASE['PartBAllowed'] is False
runtimepath=OUT/'n54-legend-skills-runtime.json';RT=load(runtimepath);showpath=OUT/'n54-legend-skills-showcase.json';SHOW=load(showpath);heroRtPath=OUT/'n54-legend-runtime.json';HERO=load(heroRtPath);cast=HERO['classes']['mage']['states']['cast'];heroPath=ROOT/cast['file'];assert sha(heroPath)==cast['sha256']==BASE['sourceFiles'][cast['file']];heroSheet=Image.open(heroPath).convert('RGBA')
PALETTES={
'a':{
 'fire':{'stops':[0,.18,.42,.62,.82,1],'RGB':[[32,7,55],[159,22,193],[255,48,143],[255,95,45],[255,202,53],[255,255,235]]},
 'ice':{'stops':[0,.20,.45,.68,.85,1],'RGB':[[9,15,45],[48,41,151],[25,87,255],[30,207,246],[126,255,250],[245,255,255]]},
 'lightning':{'stops':[0,.22,.45,.65,.85,1],'RGB':[[12,12,45],[69,24,151],[85,51,243],[75,129,255],[150,226,255],[250,255,255]]},
 'magic':{'stops':[0,.24,.53,.78,1],'RGB':[[40,11,70],[104,31,188],[213,47,237],[255,132,242],[255,245,255]]}},
'b':{'unified':{'stops':[0,.24,.53,.78,1],'RGB':[[59,15,112],[124,39,216],[204,63,243],[255,134,241],[255,244,255]]}}}
POLICY={'operation':'per-source-pixel RGB light/colour LUT only, explicitly authorized concept grade','tone':'(0.2126R+0.7152G+0.0722B)^0.78, channels normalized0..1','solidInkRole':'original A>=192 and original luminance<0.32: preserve original dark detail in low-luma indigo/plum; A unchanged','optionBAccents':'original source RGB colour roles only; choose rare bright elemental palette colours up to6% visible samples. No coordinate pattern, new spark, shape, alpha, rim or halo painted.','alpha':'Native source channel byte-exact, including legacy five-level N54 inputs. Continuous8bit rendering arises from ordinary premultiplied BILINEAR sampling only; no new five-level quantization or128cutoff.','blend':'NORMAL only; never ADD','newShapeOrAuthoredAnimation':False,'sourceGeometryChanged':False}
dump(OWN/'palette-options.json',{'palettes':PALETTES,'policy':POLICY})
PEAKS={};META={};ASSETS={};SOURCEFRAMES={}
for skill in IDS:
 c=next(x for x in SHOW['cards'] if x['skillId']==skill);meta=load(ROOT/c['sourceReport']['path']);pre=meta.get('preview',meta.get('inspection'));tl=pre.get('timeline',pre.get('compositeTimeline'));index=6 if skill=='magicBolt' else 5 if skill=='chainLightning' else c['actualGIFFrameIndex'];t=tl[index]
 if 'panels' in t:
  panel=next(p for p in t['panels'] if p['skillId']==skill and p.get('background')=='grass' and p.get('heroVisibleInArtSpecimen',True));placements=panel['placements'];g=panel['heroGroundScreenWithinPanel'];bi=panel['bodyFrame'];scene=(1920,1080)
 else:
  panel=None;placements=[p for p in t['placements'] if p.get('key',p.get('effect','')).startswith('mage-') and p.get('view','right')=='right'];bi=t.get('mageBodyFrame',t.get('bodyCastFrame'))
  if c['batch']=='01':g=t['heroGroundScreen']['mage']
  else:g=next(v for v in pre['bothFacings'] if v['key']=='right')['grounds']['mage']
  scene=(1920,1080)
 parts=[]
 for p in placements:
  key=p.get('key',p.get('effect'));phase=p['phase'];matches=[a for a in RT['assets'] if a['classId']=='mage' and a['skillId']==skill and Path(a['source']).name.startswith(key+'_')];assert len(matches)==1,(skill,key);a=matches[0];path=ROOT/a['path'];assert sha(path)==a['sha256']==BASE['sourceFiles'][a['path']];sheet=Image.open(path).convert('RGBA');assert sheet.size==(1024,256);f=sheet.crop((phase*256,0,(phase+1)*256,256));framekey=(key,phase);SOURCEFRAMES[framekey]=f;ASSETS[key]=a
  expected=a['frames'][phase].get('rgbaSHA256',a['frames'][phase].get('rgbaSha256'))
  if expected:assert rgba(f)==expected
  parts.append({'key':key,'phase':phase,'source':bind(path),'sourceCrop':[phase*256,0,(phase+1)*256,256],'nativeRGBA_SHA256':rgba(f),'nativeAlpha_SHA256':ash(f),'nativeAlphaLevels':sorted(set(f.getchannel('A').get_flattened_data())),'placement':p})
 reason='Published actual JSON peak chosen for its named part/phase, not blanket frame2.'
 if skill=='magicBolt':reason='Actual flight peak: projectile phase2 at timeline6. Legacy impact phase1 is an explicit eight-ray star; excluded by N56 rule using stage selection, not painted away.'
 if skill=='chainLightning':reason='Actual first two-link discharge at timeline5 with node0/node1 and hit0; retains measured endpoints and avoids maximal spiky node2. Not a frame2 blanket selection.'
 PEAKS[skill]={'skillId':skill,'element':ELEMENT[skill],'batch':c['batch'],'actualSourceTimelineIndex':index,'sourceTimelineTimeMs':t.get('timeMs',t.get('tMs',sum(q.get('durationMs',q.get('inspectionDurationMs',80)) for q in tl[:index]))),'selectionReason':reason,'sourceReport':bind(ROOT/c['sourceReport']['path']),'sourcePanelWasMirrored':bool(panel and panel.get('wholePanelMirrorBeforeLabels')),'boardUsesOriginalPreMirrorRightFacingGeometry':True,'hero':{'file':bind(heroPath),'state':'cast','frame':bi,'groundScreen':g,'nativeGroundOrigin':[128,192],'nativeCell':256,'screenScale':.84375,'bodyScreenReference':126.5625,'actualRig':cast['frames'][bi]},'parts':parts};META[skill]=(meta,pre,t)
CACHE={};GRADE_RECORDS=[]
def grade(key,phase,option,element):
 token=(key,phase,option,element)
 if token in CACHE:return CACHE[token]
 src=SOURCEFRAMES[(key,phase)];a=np.array(src);rgb=a[:,:,:3].astype(np.float64)/255;lum=rgb@np.array([.2126,.7152,.0722]);tone=np.power(np.clip(lum,0,1),.78);pal=PALETTES['a'][element] if option=='a' else PALETTES['b']['unified'];mapped=np.stack([np.interp(tone,pal['stops'],np.array(pal['RGB'])[:,ch]) for ch in range(3)],axis=2)
 # Original low-luma solid components remain solid ink, preserving rock/fragment
 # shading and existing edges, never painting a new outline or changing alpha.
 ink=(a[:,:,3]>=192)&(lum<.32);lo=np.array([10,7,29]) if option=='b' or element in ['magic','fire'] else np.array([7,10,32]);hi=np.array([59,15,112]) if option=='b' or element in ['magic','fire'] else np.array([35,30,106]);v=np.clip(lum/.32,0,1);shaded=lo[None,None,:]+(hi-lo)[None,None,:]*v[:,:,None];mapped[ink]=shaded[ink]
 accents=[];accent_count=0;visible=a[:,:,3]>0
 if option=='b' and element!='magic':
  vals,counts=np.unique(a[:,:,:3][visible],axis=0,return_counts=True);scores=(vals/255)@np.array([.2126,.7152,.0722]);limit=int(visible.sum()*.06);accents_target={'fire':[255,184,78],'ice':[106,255,255],'lightning':[220,255,255]}[element]
  for j in np.argsort(-scores):
   r,g,b=map(int,vals[j]);eligible=scores[j]>.45 and ((r>g*.90 and g>b*1.05) if element=='fire' else (b>r*.9 and g>r*.85) if element=='ice' else scores[j]>.75)
   if not eligible or accent_count+int(counts[j])>limit:continue
   mask=visible&np.all(a[:,:,:3]==vals[j],axis=2);mapped[mask]=mapped[mask]*.25+np.array(accents_target)*.75;accents.append({'sourceRGB':vals[j].tolist(),'pixels':int(counts[j]),'targetAccentRGB':accents_target});accent_count+=int(counts[j])
 out=a.copy();out[:,:,:3]=np.rint(np.clip(mapped,0,255)).astype(np.uint8);out[~visible]=0;f=Image.fromarray(out);assert f.getchannel('A').tobytes()==src.getchannel('A').tobytes();assert f.getbbox()==src.getbbox();assert np.array_equal(np.array(f)[:,:,3],a[:,:,3])
 samples=[[128,95],[128,128],[128,176],[128,200],[128,208],[128,216]] if any(x in key for x in ['frostring','manashield','blink']) else []
 witness=OWN/'concept-components'/option/f'{key}-phase{phase}.png';witness.parent.mkdir(parents=True,exist_ok=True);f.save(witness)
 record={'key':key,'phase':phase,'option':option,'element':element,'gradedNativeConceptWitness':bind(witness),'witnessIsSingleExistingPhaseNotProductionSheet':True,'sourceNativeSheet':bind(ROOT/ASSETS[key]['path']),'colourRole':'elemental neon' if option=='a' else 'unified pink-magenta-violet with small original-colour elemental accents','sourceRGBA_SHA256':rgba(src),'gradedRGBA_SHA256':rgba(f),'alphaSHA256SourceAndGraded':ash(src),'alphaByteExact':True,'boundsUnchanged':True,'emptySourcePixelsAddedAlpha':0,'solidInkRolePixels':int(ink.sum()),'accentPixels':accent_count,'visiblePixels':int(visible.sum()),'accentFraction':accent_count/max(1,int(visible.sum())),'accentSourceColours':accents,'palette':pal,'gradePolicy':POLICY,'centreSamples':[{'point':p,'sourceAlpha':src.getpixel(tuple(p))[3],'gradedAlpha':f.getpixel(tuple(p))[3]} for p in samples]};CACHE[token]=(f,record);GRADE_RECORDS.append(record);return f,record
def place(im,f,p):
 if 'worldEndpointScreenProposal' in p:
  src=p['nativeSockets'];a=np.array(src['from']);b=np.array(src['to']);dst=p['worldEndpointScreenProposal'];v=np.array(dst['from']);q=np.array(dst['to']);u=(b-a)/np.linalg.norm(b-a);perp=np.array([-u[1],u[0]]);U=(q-v)/np.linalg.norm(q-v);V=np.array([-U[1],U[0]]);sx=p['linkAxisScale'];sy=p['perpendicularScale'];inv=np.outer(u,U)/sx+np.outer(perp,V)/sy;off=a-inv@v;coeff=[float(inv[0,0]),float(inv[0,1]),float(off[0]),float(inv[1,0]),float(inv[1,1]),float(off[1])];assert np.linalg.norm(inv@q+off-b)<1e-5
  layer=f.convert('RGBa').transform(im.size,Image.Transform.AFFINE,coeff,resample=Image.Resampling.BILINEAR,fillcolor=(0,0,0,0)).convert('RGBA');im.alpha_composite(layer);return {'operation':'original measured link affine','inverseAffine':coeff,'sourceSockets':src,'worldEndpoints':dst,'renderedAlphaLevels':len(set(layer.getchannel('A').get_flattened_data())),'blend':'NORMAL'}
 scale=p.get('drawScreenScale',p.get('screenScale'));assert scale;f=f.transpose(Image.Transpose.FLIP_LEFT_RIGHT) if p.get('flipped') else f;f=f.resize((round(f.width*scale),round(f.height*scale)),Image.Resampling.BILINEAR);pos=tuple(p['topLeft']);im.alpha_composite(f,pos);return {'operation':'original source-scale/position, no bbox fitting','topLeft':pos,'screenScale':scale,'renderedSize':list(f.size),'renderedAlphaLevels':len(set(f.getchannel('A').get_flattened_data())),'blend':'NORMAL'}
CONTENT={};RENDER={};GEOM={}
for option in ['a','b']:
 for skill,pk in PEAKS.items():
  scene=Image.new('RGBA',(1920,1080));render=[];front=[];body=pk['hero'];bi=body['frame'];hf=heroSheet.crop((bi*256,0,(bi+1)*256,256)).resize((216,216),Image.Resampling.BILINEAR);bodypos=[round(body['groundScreen'][0]-128*.84375),round(body['groundScreen'][1]-192*.84375)]
  if skill=='manaShield':scene.alpha_composite(hf,bodypos)
  for part in pk['parts']:
   p=part['placement'];f,gr=grade(part['key'],part['phase'],option,pk['element']);renderf=f
   if skill=='frostRing' and p.get('frontBelowBody'):
    split=p['anchor'][1];rear=Image.new('RGBA',f.size);rear.paste(f.crop((0,0,256,split)),(0,0));ff=Image.new('RGBA',f.size);ff.paste(f.crop((0,split,256,256)),(0,split));renderf=rear;front.append((ff,p));layerSplit=split
   else:layerSplit=None
   detail=place(scene,renderf,p);render.append({'key':part['key'],'phase':part['phase'],'gradedRGBA_SHA256':gr['gradedRGBA_SHA256'],'originalPlacement':p,'frontBackSplitNativeRow':layerSplit,**detail})
  if skill!='manaShield':scene.alpha_composite(hf,bodypos)
  for ff,p in front:place(scene,ff,p)
  b=scene.getbbox();assert b and b[0]>=0 and b[1]>=0 and b[2]<=1920 and b[3]<=1080;pad=4;crop=[max(0,b[0]-pad),max(0,b[1]-pad),min(1920,b[2]+pad),min(1080,b[3]+pad)];content=scene.crop(crop);CONTENT[(option,skill)]=content;RENDER[(option,skill)]={'contentCropFromOriginalScene':crop,'contentRGBA_SHA256':rgba(content),'sourceSceneSize':[1920,1080],'heroSourceTopLeft':bodypos,'heroFrameRGBA_SHA256':rgba(heroSheet.crop((bi*256,0,(bi+1)*256,256))),'parts':render}
  if option=='a':GEOM[skill]=ash(content)
  else:assert GEOM[skill]==ash(content),'Concept options changed alpha geometry'
cw=max(960,max(im.width+24 for im in CONTENT.values()));ch=max(540,max(im.height+96 for im in CONTENT.values()));header=100;footer=62
BG={};BGinfo={}
for key,path,nativeDensity in [('lair','art/source/n54/lair-ground/native/lair_tile_scorched_stone_a.png',2),('grass','public/assets/tile_grass_a.png',1)]:
 src=Image.open(ROOT/path).convert('RGBA');assert src.size==(128,128) if key=='lair' else src.size==(64,64);tile=src.resize((108,108),Image.Resampling.BILINEAR);im=Image.new('RGBA',(cw,ch),(0,0,0,255))
 for y in range(0,ch,108):
  for x in range(0,cw,108):im.alpha_composite(tile,(x,y))
 BG[key]=im;BGinfo[key]={**bind(ROOT/path),'sourceNativeSize':list(src.size),'nativePixelsPerWorldPixel':nativeDensity,'worldTileSize':64,'cameraScale':1.6875,'screenTileSize':[108,108],'tintOrDarkOverlayApplied':False,'blend':'NORMAL'}
font=ImageFont.load_default(size=23);small=ImageFont.load_default(size=17);title=ImageFont.load_default(size=34);boards=[];cardmeta=[]
for option in ['a','b']:
 board=Image.new('RGBA',(cw*2,header+ch*9+footer),(25,20,39,255));d=ImageDraw.Draw(board);d.text((24,15),f'N56 / PALETTE-ONLY CHECKPOINT {option.upper()} / '+('ELEMENTAL COLOURS' if option=='a' else 'UNIFIED PINK - VIOLET'),font=title,fill='#ffeafa');d.text((24,62),'OLD N54 GEOMETRY / NOT latest soft-shape style / NOT STYLE APPROVAL / NORMAL dark+actual grass / Mage127px',font=small,fill='#ffbfe8')
 for row,skill in enumerate(IDS):
  pk=PEAKS[skill];f=CONTENT[(option,skill)];render=RENDER[(option,skill)];parts=', '.join(p['key'].split('-',2)[-1]+':'+str(p['phase']) for p in pk['parts']);parts=parts if len(parts)<110 else parts[:107]+'...'
  for col,bgkey in enumerate(['lair','grass']):
   x=col*cw;y=header+row*ch;card=BG[bgkey].copy();cd=ImageDraw.Draw(card);cd.rectangle((0,0,cw-1,65),fill='#20182c');cd.text((14,7),f'{row+1:02d}  {skill} / {pk["element"].upper()} / '+('DARK LAIR' if bgkey=='lair' else 'ACTUAL GRASS'),font=font,fill='#ffe1f4');cd.text((14,39),f'batch{pk["batch"]} tick{pk["actualSourceTimelineIndex"]} | {parts}',font=small,fill='#d9c9e8');px=(cw-f.width)//2;py=70+(ch-96-f.height)//2;assert py>=66 and py+f.height<=ch-20;card.alpha_composite(f,(px,py));cd=ImageDraw.Draw(card);cd.text((14,ch-24),'PALETTE ONLY / OLD GEOMETRY / NOT NEW STYLE PASS'+(' / METEOR TO BE REPLACED' if skill=='meteor' else ''),font=small,fill='#ffc7e9');board.alpha_composite(card,(x,y));cardmeta.append({'option':option,'skillId':skill,'background':bgkey,'boardCardRect':[x,y,x+cw,y+ch],'contentRect':[x+px,y+py,x+px+f.width,y+py+f.height],'contentPixelScale':1,'heroBodyScreenReference':126.5625,'partsCount':len(pk['parts']),'render':render,'contentRGBA_SHA256':rgba(f),'blend':'NORMAL','paletteOnlyOldGeometry':True,'latestSoftShapeStyleApproved':False,'meteorRequiresCorrectedSource':skill=='meteor'})
 d=ImageDraw.Draw(board);d.text((24,header+ch*9+15),'HISTORY CHECKPOINT: old meteor will be replaced by corrected soft/plump/no-outline artwork. No owner style selection or PartB.',font=small,fill='#ffc7e9');p=OUT/f'n56-board-{option}.png';board.convert('RGB').save(p);boards.append({'option':option,**bind(p),'size':list(board.size),'RGBA_SHA256':rgba(board),'skills':IDS,'backgrounds':['lair','grass'],'opaqueFinalBoard':True,'paletteOnlyOldGeometry':True,'latestSoftShapeStyleApproved':False})
for f,h in BASE['sourceFiles'].items():assert sha(ROOT/f)==h,'Read-only input modified'
report={'task':'N56-A-BOARDS','status':'PART A concepts only; owner has not selected an option','ownerChoice':None,'PartBAllowed':False,'boards':boards,'skillIDs':IDS,'skillsPerOption':9,'backgrounds':BGinfo,'MageBodyReference':{'file':bind(heroPath),'sourceRuntime':bind(heroRtPath),'cell':256,'nativeBodyReference':150,'drawScale':.5,'camera':1.6875,'bodyScreenReference':126.5625,'actorPixelsColourGraded':False},'sourcePeakPlan':list(PEAKS.values()),'colourGrades':GRADE_RECORDS,'cards':cardmeta,'gradePolicy':POLICY,'paletteOptions':bind(OWN/'palette-options.json'),'sourceLegacyShowcase':bind(showpath),'sourceN54Runtime':bind(runtimepath),'readOnlyBaseline':bind(baselinepath),'readOnlyFilesChecked':len(BASE['sourceFiles']),'ownerRequest':BASE['ownerRequest'],'ownerReference':BASE['ownerReference'],'builder':bind(__file__),'builtInImageGenCallsByBoards':0,'newAuthoredFXShapes':0,'newNativeProductionSheets':0,'incomingOrRegistryChanged':False,'ambientLayersUsedOrChanged':False,'sourceOld27Preserved':True,'runtimeCapture':False,'CodeIntegrated':False,'HeadAccepted':False,'limits':['Original N54 native alpha is preserved byte-exact, including its legacy5level inputs. Ordinary scaled rendering uses continuous8bit alpha; this is not a claim of newly authored soft27packs.','Only RGB/light grades and existing source-part assembly are shown. Existing geometry/debris/cracks/phase positions remain; no procedural new aura, spark or outline was painted.','Board meteor is a legacy-peak colour concept, not either W1/W2 freshly edited meteor pilot.','No owner selection, PartB, gameplay or damage claim.']};dump(OUT/'n56-boards.json',report)
md=['# N56 — two nine-skill colour concepts','','**PartA only. Owner has not chosen a/b; PartB has not started.**','','- [Optiona — elemental neon](n56-board-a.png)','- [Optionb — unified pink/magenta/violet](n56-board-b.png)','','Each skill row compares actual dark-lair stone(left) and public/assets/tile_grass_a.png(right), both NORMAL with no tinted floor overlay. Actual unchanged Mage reference126.5625screenpx; content is translated/cropped for layout at1:1pixels, never shrunk to fit. Board sizes: '+str(boards[0]['size'])+'.','','These are explicitly requested RGB/light concept grades on original N54 peaks, not9newpacks or gameplay. Geometry, phase shapes, rocks/debris/cracks, native source alpha and source socket placements are preserved. No new aura, halo, glyph, star, outline or effect shape was painted. The current native alpha is copied exactly, including legacy5level inputs; only ordinary premultiplied BILINEAR rendering creates continuous8bit screenalpha. Freshly edited meteor pilots are supplied separately byW1/W2.','','| Skill | Actual source peak | Rationale |','| --- | --- | --- |']
for skill,p in PEAKS.items():md.append(f'| {skill} | batch{p["batch"]} tick{p["actualSourceTimelineIndex"]}: '+', '.join(x['key']+':'+str(x['phase']) for x in p['parts'])+f' | {p["selectionReason"]} |')
md+=['','Optiona: fire/meteor white-yellow-orange-hotpink/magentarim; icewhite-aqua-cyan-blue/indigo; lightningwhite-electricblue-violet; magicwhite-pink-magenta-purple. Optionb: core#fff4ff/pink#ff86f1/magenta#cc3ff3/rim#7c27d8/ink#3b0f70 with <=6% small original-colour element accents. Dark source components remain solid plum/indigo ink, light rims follow existing geometry.','','[Full provenance, sourcefiles/framecrops/socket transforms, RGBgrade/palette/alpha witnesses and board rectangles](n56-boards.json). Head owns finalmeteorGIFs, publication and the ownerchoice prompt; no independent push from this producer.'];(OUT/'n56-boards.md').write_text('\n'.join(md)+'\n',encoding='utf-8',newline='\n');print(json.dumps({'boards':2,'skills':9,'size':boards[0]['size'],'gradedUniquePeaks':len(GRADE_RECORDS),'sourceAlphaByteExact':True,'readOnlyFiles':len(BASE['sourceFiles'])}))

report.update(status='PALETTE-ONLY HISTORY CHECKPOINT / OLD N54 GEOMETRY / NOT LATEST STYLE APPROVAL', paletteOnlyOldGeometry=True, latestSoftShapeStyleApproved=False, readyForOwnerStyleChoice=False, awaitingCorrectedMeteorSource=True, latestOwnerRevision={'source':'Owner direct instruction relayed by Head2026-12-06 during checkpoint','newReferenceIDs':['8cf99b5c','40232ebe','8ea98cd3'],'primaryNewReferenceID':'8ea98cd3','target':'NO OUTLINE; soft plump white-pink/magenta-violet rounded masses; no sharp legacy ribbons','supersedesConflictingDarkOutlineAndLegacySharpAlphaLock':True,'newReferenceImagesInspectedByThisCheckpoint':False,'nextStep':'Wait for corrected shared meteor sources. Replace meteor peak then; other8 remain palette concepts on legacy geometry. No new9packs or PartB.'})
dump(OUT/'n56-boards.json',report)
md[0]='# N56 — PALETTE-ONLY HISTORY CHECKPOINT'
md.insert(2,'**NOT latest soft-shape style approval.** Owner subsequently required no outline and soft plump white-pink/magenta-violet masses. This checkpoint preserves only colour options on legacy geometry. The old meteor is awaiting corrected shared sources; the other eight are palette-only legacy-geometry concepts. Owner choice and PartB remain pending. New reference IDs were relayed, not inspected by this checkpoint.')
(OUT/'n56-boards.md').write_text('\n'.join(md)+'\n',encoding='utf-8',newline='\n')
