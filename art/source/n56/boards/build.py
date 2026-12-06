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
 if skill=='meteor':continue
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
# New meteor is consumed byte-exact from Head's approved V2 colour variants.
V2={};V2_BINDINGS=[];V2_FRAMES={}
for opt in ['a','b']:
 path=ROOT/f'art/source/n56/style-v2/palettes/manifest-{opt}.json';m=load(path);assert m['option']==opt and m['ownerChoice'] is None and not m['PartBAllowed'];V2[opt]=m;V2_BINDINGS.append(bind(path))
 for record in m['records']:
  path=ROOT/record['nativePath'];assert sha(path)==record['nativeSHA256'];im=Image.open(path).convert('RGBA');assert im.size==(1024,256) and rgba(im)==record['RGBA_SHA256'];assert sha(ROOT/record['sourceContract']['path'])==record['sourceContract']['sha256'];assert sha(ROOT/record['sourceNativePath'])==record['sourceNativeSHA256']
  for fr in record['frames']:
   i=fr['index'];imf=im.crop((i*256,0,(i+1)*256,256));assert rgba(imf)==fr['RGBA_SHA256'];V2_FRAMES[(opt,record['part'],i)]=imf
for part in ['warning','fall','impact']:
 for i in range(4):assert ash(V2_FRAMES[('a',part,i)])==ash(V2_FRAMES[('b',part,i)])
crackPath=ROOT/'art/source/n56/compositor/ground-crack-concepts.json';CRACKS=load(crackPath)
pilotPath=OUT/'n56-pilot-motion.json';PILOT=load(pilotPath)
PEAKS['meteor']={'skillId':'meteor','element':'fire','batch':'N56-V2','actualSourceTimelineIndex':33,'sourceTimelineTimeMs':1320,'selectionReason':'New V2 rounded impact phase1 at actual Head peak1.32s; native ground[128,204], draw.75. Optional existing Head neon-crack concept, not legacy brown ground.','sourceReport':bind(pilotPath),'sourcePanelWasMirrored':False,'boardUsesOriginalPreMirrorRightFacingGeometry':True,'hero':{'file':bind(ROOT/HERO['classes']['mage']['states']['idle']['file']),'state':'idle','frame':0,'groundScreen':[650,730],'nativeGroundOrigin':[128,192],'nativeCell':256,'screenScale':.84375,'bodyScreenReference':126.5625,'actualRig':HERO['classes']['mage']['states']['idle']['frames'][0]},'parts':[{'key':'n56-v2-meteor-impact','phase':1,'nativeOrigin':[128,204],'drawScale':.75,'screenScale':1.265625,'colourVariantIsHeadSource':True},{'key':'head-neon-ground-crack-concept','phase':0,'nativeOrigin':[256,256],'drawScale':.49,'colourVariantIsHeadSource':True}],'paletteOnlyOldGeometry':False,'correctedMeteorV2':True}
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
  scene=Image.new('RGBA',(1920,1080));render=[];front=[];body=pk['hero'];bi=body['frame'];actualBodySheet=Image.open(ROOT/body['file']['path']).convert('RGBA');hf=actualBodySheet.crop((bi*256,0,(bi+1)*256,256)).resize((216,216),Image.Resampling.NEAREST if skill=='meteor' else Image.Resampling.BILINEAR);bodypos=[round(body['groundScreen'][0]-128*.84375),round(body['groundScreen'][1]-192*.84375)]
  if skill=='meteor':
   target=[1180,730];rec=next(r for r in V2[option]['records'] if r['part']=='impact');fr=rec['frames'][1];assert fr['nativeOrigin']==fr['groundBase']==[128,204];crack=next(r for r in CRACKS['records'] if r['option']==option);assert sha(ROOT/crack['path'])==crack['sha256'];scar=Image.open(ROOT/crack['path']).convert('RGBA')
   layers=[('head-neon-ground-crack-concept',scar,crack['path'],crack['origin'],.49,0),('n56-v2-meteor-impact',V2_FRAMES[(option,'impact',1)],rec['nativePath'],fr['nativeOrigin'],.75,1)]
   for key,im,path,origin,drawscale,phase in layers:
    scale=drawscale*1.6875;pos=[round(target[j]-origin[j]*scale) for j in range(2)];imr=im.convert('RGBa').resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.BILINEAR).convert('RGBA');scene.alpha_composite(imr,tuple(pos));render.append({'key':key,'phase':phase,'source':bind(ROOT/path),'nativeRGBA_SHA256':rgba(im),'nativeAlpha_SHA256':ash(im),'sourceCrop':[256,0,512,256] if key=='n56-v2-meteor-impact' else [0,0,512,512],'nativeOrigin':origin,'groundScreen':target,'drawScaleProposal':drawscale,'screenScale':scale,'topLeft':pos,'renderedSize':list(imr.size),'renderedAlphaLevels':len(set(imr.getchannel('A').get_flattened_data())),'renderedRGBA_SHA256':rgba(imr),'colourGradeAppliedByBoards':False,'blend':'NORMAL','sourceManifest':bind(ROOT/f'art/source/n56/style-v2/palettes/manifest-{option}.json') if key=='n56-v2-meteor-impact' else bind(crackPath)})
   scene.alpha_composite(hf,tuple(bodypos));b=scene.getbbox();pad=4;crop=[max(0,b[0]-pad),max(0,b[1]-pad),min(1920,b[2]+pad),min(1080,b[3]+pad)];content=scene.crop(crop);CONTENT[(option,skill)]=content;RENDER[(option,skill)]={'contentCropFromOriginalScene':crop,'contentRGBA_SHA256':rgba(content),'sourceSceneSize':[1920,1080],'heroSourceTopLeft':bodypos,'heroFrameRGBA_SHA256':rgba(actualBodySheet.crop((0,0,256,256))),'parts':render,'headPeakTimeSeconds':1.32,'noLegacyMeteorRendered':True,'impactNativeOrigin':[128,204]}
   if option=='a':GEOM[skill]=ash(content)
   else:assert GEOM[skill]==ash(content)
   continue
  if skill=='manaShield':scene.alpha_composite(hf,bodypos)
  for part in pk['parts']:
   p=part['placement'];f,gr=grade(part['key'],part['phase'],option,pk['element']);renderf=f
   if skill=='frostRing' and p.get('frontBelowBody'):
    split=p['anchor'][1];rear=Image.new('RGBA',f.size);rear.paste(f.crop((0,0,256,split)),(0,0));ff=Image.new('RGBA',f.size);ff.paste(f.crop((0,split,256,256)),(0,split));renderf=rear;front.append((ff,p));layerSplit=split
   else:layerSplit=None
   detail=place(scene,renderf,p);render.append({'key':part['key'],'phase':part['phase'],'gradedRGBA_SHA256':gr['gradedRGBA_SHA256'],'originalPlacement':p,'frontBackSplitNativeRow':layerSplit,**detail})
  if skill!='manaShield':scene.alpha_composite(hf,bodypos)
  for ff,p in front:place(scene,ff,p)
  b=scene.getbbox();assert b and b[0]>=0 and b[1]>=0 and b[2]<=1920 and b[3]<=1080;pad=4;crop=[max(0,b[0]-pad),max(0,b[1]-pad),min(1920,b[2]+pad),min(1080,b[3]+pad)];content=scene.crop(crop);CONTENT[(option,skill)]=content;RENDER[(option,skill)]={'contentCropFromOriginalScene':crop,'contentRGBA_SHA256':rgba(content),'sourceSceneSize':[1920,1080],'heroSourceTopLeft':bodypos,'heroFrameRGBA_SHA256':rgba(actualBodySheet.crop((bi*256,0,(bi+1)*256,256))),'parts':render}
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
 board=Image.new('RGBA',(cw*2,header+ch*9+footer),(25,20,39,255));d=ImageDraw.Draw(board);d.text((24,15),f'N56 / PALETTE CHOICE {option.upper()} / '+('ELEMENTAL COLOURS' if option=='a' else 'UNIFIED PINK - VIOLET'),font=title,fill='#ffeafa');d.text((24,62),'NEW V2 METEOR / other8: palette only, legacy geometry / NORMAL dark+grass / Mage127px / PartA only',font=small,fill='#ffbfe8')
 for row,skill in enumerate(IDS):
  pk=PEAKS[skill];f=CONTENT[(option,skill)];render=RENDER[(option,skill)];parts=', '.join(p['key'].split('-',2)[-1]+':'+str(p['phase']) for p in pk['parts']);parts=parts if len(parts)<110 else parts[:107]+'...'
  for col,bgkey in enumerate(['lair','grass']):
   x=col*cw;y=header+row*ch;card=BG[bgkey].copy();cd=ImageDraw.Draw(card);cd.rectangle((0,0,cw-1,65),fill='#20182c');cd.text((14,7),f'{row+1:02d}  {skill} / {pk["element"].upper()} / '+('DARK LAIR' if bgkey=='lair' else 'ACTUAL GRASS'),font=font,fill='#ffe1f4');cd.text((14,39),f'batch{pk["batch"]} tick{pk["actualSourceTimelineIndex"]} | {parts}',font=small,fill='#d9c9e8');px=(cw-f.width)//2;py=70+(ch-96-f.height)//2;assert py>=66 and py+f.height<=ch-20;card.alpha_composite(f,(px,py));cd=ImageDraw.Draw(card);cd.text((14,ch-24),'NEW V2 METEOR / SOFT BORDERLESS / PALETTE CHOICE PENDING' if skill=='meteor' else 'PALETTE ONLY / LEGACY GEOMETRY / NOT FINAL SOFT STYLE',font=small,fill='#ffc7e9');board.alpha_composite(card,(x,y));cardmeta.append({'option':option,'skillId':skill,'background':bgkey,'boardCardRect':[x,y,x+cw,y+ch],'contentRect':[x+px,y+py,x+px+f.width,y+py+f.height],'contentPixelScale':1,'heroBodyScreenReference':126.5625,'partsCount':len(pk['parts']),'render':render,'contentRGBA_SHA256':rgba(f),'blend':'NORMAL','paletteOnlyOldGeometry':skill!='meteor','latestSoftShapeStyleApprovedByOwner':False,'correctedMeteorV2':skill=='meteor'})
 d=ImageDraw.Draw(board);d.text((24,header+ch*9+15),'PART A / Ready for owner PALETTE choice only. Other8 legacy shapes are NOT final soft style. No PartB or runtime claim.',font=small,fill='#ffc7e9');p=OUT/f'n56-board-{option}.png';board.convert('RGB').save(p);boards.append({'option':option,**bind(p),'size':list(board.size),'RGBA_SHA256':rgba(board),'skills':IDS,'backgrounds':['lair','grass'],'opaqueFinalBoard':True,'containsEightLegacyPaletteRows':True,'containsCorrectedMeteorV2':True,'ownerStyleApprovalAllNine':False})
for f,h in BASE['sourceFiles'].items():assert sha(ROOT/f)==h,'Read-only input modified'
report={'task':'N56-A-BOARDS','status':'READY FOR OWNER PALETTE CHOICE / V2 METEOR +8 LEGACY PALETTE CONCEPTS','ownerChoice':None,'PartBAllowed':False,'readyForOwnerPaletteChoice':True,'readyForOwnerStyleChoice':False,'ownerStyleApprovalAllNine':False,'awaitingCorrectedMeteorSource':False,'boards':boards,'skillIDs':IDS,'skillsPerOption':9,'backgrounds':BGinfo,'MageBodyReference':{'cast':bind(heroPath),'idle':PEAKS['meteor']['hero']['file'],'sourceRuntime':bind(heroRtPath),'cell':256,'nativeBodyReference':150,'drawScale':.5,'camera':1.6875,'bodyScreenReference':126.5625,'actorPixelsColourGraded':False},'sourcePeakPlan':[PEAKS[s] for s in IDS],'colourGrades':GRADE_RECORDS,'cards':cardmeta,'gradePolicy':POLICY,'paletteOptions':bind(OWN/'palette-options.json'),'sourceLegacyShowcase':bind(showpath),'sourceN54Runtime':bind(runtimepath),'readOnlyBaseline':bind(baselinepath),'readOnlyFilesChecked':len(BASE['sourceFiles']),'ownerRequest':BASE['ownerRequest'],'ownerReference':BASE['ownerReference'],'builder':bind(__file__),'builtInImageGenCallsByBoards':0,'newAuthoredFXShapes':0,'newNativeProductionSheets':0,'incomingOrRegistryChanged':False,'ambientLayersUsedOrChanged':False,'sourceOld27Preserved':True,'runtimeCapture':False,'CodeIntegrated':False,'HeadAccepted':False,'correctedMeteorV2':{'paletteManifests':V2_BINDINGS,'peakPhase':1,'peakTimeSeconds':1.32,'sourceReferenceIndexAt25fps':33,'nativeGroundOrigin':[128,204],'drawScaleProposal':.75,'cameraScale':1.6875,'sourceNativeByteExact':True,'boardGradeApplied':False,'legacyMeteorUsed':False,'headPilotProof':bind(pilotPath),'headCrackConcept':bind(crackPath),'readyForPaletteChoiceOnly':True},'latestOwnerRevision':{'primaryReference':bind(ROOT/'art/source/n56/style-v2/references/primary-owner-light-style.png'),'primaryReferenceOpened':True,'target':'No outline; soft plump white-pink/magenta-violet rounded light masses','supersedesLegacyOutlineAndAlphaLock':True,'ownerLatest':bind(ROOT/'art/source/n56/style-v2/owner-latest.json')},'historicalUnusedWitnesses':['art/source/n56/boards/concept-components/'+o+'/mage-meteor-impact-phase1.png' for o in ['a','b']],'limits':['Eight other skill rows are palette-only concepts on legacy N54 geometry, NOT final soft style or owner approved shapes.','Meteor uses actual new V2 impact phase1, not old meteor; optional existing Head neon-crack layer is a separate concept. Warning/fall phases are linked in the existing Head GIFs, not simultaneous peak layers.','No owner palette choice, PartB27, runtime integration or damage claim.']}
dump(OUT/'n56-boards.json',report)
md=['# N56 — A/B palette choice boards','','**PartA ready for OWNER PALETTE choice only; owner has not chosen A/B. No PartB or runtime claim.**','','- [A — elemental colours](n56-board-a.png)','- [B — unified pink / magenta / violet](n56-board-b.png)','','Meteor now uses actual corrected **V2 impact phase1** (native ground[128,204], draw.75, camera1.6875), not the superseded sharp meteor. The separate existing Head neon-crack concept is placed with the same world ground as the new impact. No board colour grade is applied to these Head variants.','','The other **eight rows are palette-only / legacy geometry / NOT final soft style**. They illustrate colour selection and do not claim that their shapes meet the latest rounded/borderless direction.','','Both backgrounds are actual dark-lair stone and public/assets/tile_grass_a.png with NORMAL blending. Unchanged Mage reference126.5625screenpx; content pixels are translated at1:1, not shrunk. Board size: '+str(boards[0]['size'])+'.','','| Skill | Actual source peak | Scope |','| --- | --- | --- |']
for skill in IDS:
 p=PEAKS[skill];md.append(f'| {skill} | batch{p["batch"]} tick{p["actualSourceTimelineIndex"]}: '+', '.join(x['key']+':'+str(x['phase']) for x in p['parts'])+' | '+('Corrected V2 meteor' if skill=='meteor' else 'Palette-only legacy geometry')+' |')
md+=['','Meteor motion examples (existing Head proofs, not new board animations): [A](n56-meteor-a.gif) / [B](n56-meteor-b.gif). Exact peak time1.32s, impactphase1.','','[Source bindings, exact native frame hashes, origins, board crops, colour/alpha witnesses and scope](n56-boards.json). Previous sharp meteor and palette-only checkpoints remain in Git history. Two old meteor witness files are retained as unused history only. Head controls publication and the owner palette-choice prompt.']
(OUT/'n56-boards.md').write_text('\n'.join(md)+'\n',encoding='utf-8',newline='\n')
print(json.dumps({'boards':2,'skills':9,'size':boards[0]['size'],'legacyColourWitnesses':len(GRADE_RECORDS),'meteor':'V2 impact1 origin128204','readyForOwnerPaletteChoice':True,'PartB':False}))
