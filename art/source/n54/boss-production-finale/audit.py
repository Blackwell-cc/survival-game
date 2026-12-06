"""Meaningful source/rig/provenance/GIF validation; actual converter status remains separate."""
from pathlib import Path
from PIL import Image,ImageOps
import numpy as np,json,hashlib,math
O=Path(__file__).resolve().parent;R=O.parents[3];OUT=R/'docs/art-previews';P='n54-boss-production-finale'
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
def bind(p):return {'path':Path(p).relative_to(R).as_posix(),'sha256':sha(p)}
def dump(p,d):Path(p).write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
m=json.loads((O/'manifest.json').read_text('utf8'));contract=json.loads((OUT/f'{P}-contract.json').read_text('utf8'));gen=json.loads((O/'generation-finale.json').read_text('utf8'));plan=json.loads((O/'pack-plan.json').read_text('utf8'));pipel=json.loads((O/'pipeline-check.json').read_text('utf8'))
assert contract['sourceManifest']==bind(O/'manifest.json')
bindingCount=0
def checkbindings(x):
 global bindingCount
 if isinstance(x,dict):
  if isinstance(x.get('path'),str) and 'sha256' in x:assert sha(R/x['path'])==x['sha256'],x['path'];bindingCount+=1
  for v in x.values():checkbindings(v)
 elif isinstance(x,list):
  for v in x:checkbindings(v)
checkbindings(m);checkbindings(gen)
assert m['sharedPalette']['sha256']==m['originalSharedPalette']['sha256'];pal=set(map(tuple,json.loads((R/m['sharedPalette']['path']).read_text('utf8'))['RGB']));assert len(pal)==64
rawChecks=[]
for g in gen['records']:
 p=R/g['rawPath'];assert sha(p)==sha(g['generatedAbsolutePath'])==g['rawSHA256']==g['originalSHA256'];im=Image.open(p).convert('RGBA');assert list(im.size)==g['rawSize'];assert g['tool']=='built-in image_gen' and g['literalPrompt'].strip()==(R/g['promptFile']['path']).read_text('utf8').strip();assert not g['duplicateStateCheckBeforeCall']['X1ProductionHadUltimateOrHurt'];rawChecks.append({'key':g['key'],'originalBytesExact':True,'activeFrames':g['activeFrames'],'alphaExtrema':list(im.getchannel('A').getextrema())})
assert rawChecks[0]['activeFrames']==[] and rawChecks[0]['alphaExtrema'][0]>0
assert all(x['alphaExtrema'][0]==0 for x in rawChecks[1:]);nativePixels=0;opaqueCount=0;logicalCount=0;nullCount=0;allRGB=set();frames=[]
def opaquecheck(v,alpha,mirrored):
 global opaqueCount,nullCount
 if v['point'] is None:assert v['visibility']=='occluded' and v['reason'];nullCount+=1;return
 x,y=v['point'];assert v['visibility']=='visible' and alpha.getpixel((x,y))==255 and mirrored.getpixel((383-x,y))==255;assert math.dist(v['point'],v['manualProposal'])<=3.01;opaqueCount+=1
for rec in m['records']:
 spec=plan['states'][rec['state']];sheet=Image.open(R/rec['file']['path']).convert('RGBA');assert sheet.size==(384*spec['frames'],384);assert rec['groundOrigin']==[192,352] and rec['drawScale']==1;assert len({f['RGBA_SHA256'] for f in rec['frames']})==spec['frames'];stateColors=set()
 for f in rec['frames']:
  i=f['index'];im=Image.open(R/f['png']['path']).convert('RGBA');assert im.size==(384,384);assert sheet.crop((i*384,0,(i+1)*384,384)).tobytes()==im.tobytes();assert rgba(im)==f['RGBA_SHA256'];a=np.array(im);assert set(np.unique(a[:,:,3]))=={0,255};assert np.all(a[a[:,:,3]==0]==0);col=set(map(tuple,a[a[:,:,3]>0,:3].tolist()));assert col<=pal and (0,0,0) not in col;allRGB|=col;stateColors|=col;bb=im.getbbox();assert list(bb)==f['bounds'] and min(bb[0],bb[1],384-bb[2],384-bb[3])>=2;assert f['rawToNativeScale']==spec['scale'] and f['rawGroundAnchor']==spec['rawGroundAnchor'];assert f['sourceKey'] in ('ultimate','ultimate-corrected','hurt');assert 'rejected' not in f['raw']['path'];assert f['translation']==[192-spec['rawGroundAnchor'][0]*spec['scale'],352-spec['rawGroundAnchor'][1]*spec['scale']]
  if rec['state']=='ultimate':assert f['sourceKey']==('ultimate-corrected' if i in [1,2] else 'ultimate')
  r=f['rig'];alpha=im.getchannel('A');flip=ImageOps.mirror(im);assert ImageOps.mirror(flip).tobytes()==im.tobytes();mir=flip.getchannel('A');assert [h['id'] for h in r['mouths']]==['upper','nearLower','farLower']
  for h in r['mouths']:
   logicalCount+=1;p=h['logicalAperture']['point'];assert h['logicalAperture']['alphaAtPoint']==alpha.getpixel(tuple(p)) and h['logicalAperture']['opaqueClaim'] is False;bx=h['faceBox'];assert bx[0]<=p[0]<bx[2] and bx[1]<=p[1]<bx[3];q=h['forwardPoint'];an=math.degrees(math.atan2(q[0]-p[0],-(q[1]-p[1])))%360;assert abs(an-h['angleDegreesCW0Up'])<1e-9;opaquecheck(h['opaqueLip'],alpha,mir);opaquecheck(h['opaqueNose'],alpha,mir)
  assert len(r['feet'])==4
  for q in r['feet'].values():opaquecheck(q,alpha,mir)
  for w in r['wings'].values():opaquecheck(w['root'],alpha,mir);opaquecheck(w['tip'],alpha,mir)
  for q in r['tail'].values():opaquecheck(q,alpha,mir)
  assert r['groundOrigin']==[192,352] and r['stableAnatomicalIDsPreserved'];nativePixels+=384*384;frames.append({'state':rec['state'],'index':i,'png':f['png'],'RGBA_SHA256':f['RGBA_SHA256'],'bounds':f['bounds'],'colors':len(col),'anatomyVisualReview':'producer opened actual native and final decoded frames; three heads, four legs, wing/tail retention checked'})
assert nativePixels==1179648 and logicalCount==24 and opaqueCount==110 and nullCount==18
gifs=[]
for g in m['proof']['actualEncodedGIFs']:
 im=Image.open(R/g['path']);assert im.n_frames==g['actualFrameCount'];dr=[]
 for i,d in enumerate(g['decodedFrames']):
  im.seek(i);im.load();assert rgba(im)==d['decodedRGBA_SHA256'] and im.info.get('duration')==d['durationMs'] and list(im.size)==d['decodedSize'];dr.append(d['durationMs'])
 assert dr==g['actualDurationsMs'];gifs.append({'path':g['path'],'sha256':g['sha256'],'actualFrames':im.n_frames,'actualDurationsMs':dr,'decodedRGBAbindingsVerified':True})
assert len(gifs)==4 and sum(x['actualFrames'] for x in gifs)==16
assert pipel['returnCode']!=0 and not pipel['passed'] and 'got 2304x384' in pipel['stderr'] and 'got 768x384' in pipel['stderr'] and not pipel['toolsModified'] and not pipel['fallbackCellUsed']
assert not m['HeadAccepted'] and not m['CodeIntegrated'] and not m['runtimeCapture'] and m['canonicalIncomingWritten']==0
reviewPaths=[OUT/f'{P}-native.png',OUT/f'{P}-anchors.png',OUT/f'{P}-ultimate-fhd-mirrored.png']+[R/g['decodedContactSheet']['path'] for g in m['proof']['actualEncodedGIFs']]
report={'task':'N54-BOSS-FINALE','technicalSourcePass':True,'conversionPass':False,'pipelinePending':True,'pipeline':m['pipelineReport'],'pipelineReason':'Actual npm rejects correct384-cell source; no rename, 256fallback, tile split, tool edit or claimed COPY pass. Head reruns after upstream384 support.','sourceSheets':2,'sourceFrames':8,'fullNativePixels':nativePixels,'fullRGBABytes':nativePixels*4,'sourceCell':384,'drawScale':1,'groundOrigin':[192,352],'frozenPaletteRGB':64,'visibleRGB':len(allRGB),'binaryAlpha':True,'allBodyMarginsAtLeast2':True,'rawOriginals':rawChecks,'logicalMouthsWithActualAlpha':logicalCount,'opaqueSemanticFeatures':opaqueCount,'hiddenFeaturesWithExplicitReasons':nullCount,'fourLegsEachFrameProducerReviewed':True,'mirrorRGBAAndOpaquePointChecks':True,'bindingChecks':bindingCount,'sourceManifest':bind(O/'manifest.json'),'contract':bind(OUT/f'{P}-contract.json'),'frames':frames,'actualEncodedGIFs':gifs,'producerHumanReview':{'completed':True,'reviewedFiles':[bind(p) for p in reviewPaths],'scope':'all8 native anatomy/3heads/4limbs, source-only body progression and all16 actual GIF decoded frames, actual anchors and mirrored FHD; does not stand for Head acceptance or runtime playtest','failedHistoryRetained':'First opaque pale sheet rejected; extracted alpha sheet original1/2 had extra old far foreleg, replaced solely by targeted built-in correction frames1/2. No procedural anatomy painted.'},'HeadAccepted':False,'CodeIntegrated':False,'runtimeCapture':False,'newCanonical':0,'audit':bind(Path(__file__))}
dump(OUT/f'{P}-qa.json',report);print(json.dumps({k:report[k] for k in ['technicalSourcePass','conversionPass','pipelinePending','sourceFrames','fullNativePixels','fullRGBABytes','opaqueSemanticFeatures','logicalMouthsWithActualAlpha','bindingChecks']}))
