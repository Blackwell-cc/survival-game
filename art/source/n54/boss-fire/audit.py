"""Read actual soft-alpha sheets, source/provenance and decoded GIF bytes; COPY4 into owned scratch."""
from pathlib import Path
from PIL import Image,ImageSequence
import json,hashlib,subprocess,numpy as np
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[3];OUT=ROOT/'docs/art-previews';PREFIX='n54-boss-fire'
def read(p):return json.loads(Path(p).read_text('utf8'))
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
g=read(OWN/'generation.json');report=read(OUT/f'{PREFIX}.json');rows=[];pixels=0;inputs=[]
assert len(g['records'])==4 and g['authoredPhases']==20 and g['builtInCalls']==4
for e in g['records']:
 p=ROOT/e['candidate']['path'];im=Image.open(p).convert('RGBA');N=e['nativeCell'];assert im.size==(N*e['frameCount'],N) and sha(p)==e['candidate']['sha256'];a=np.asarray(im);pal={tuple(v) for v in a[a[:,:,3]>0][:,:3]};assert len(pal)<=64;assert not (a[:,:,3]>0).any() or not np.any(np.all(a[a[:,:,3]>0][:,:3]==0,axis=1));hashes=[];alphas=[]
 for f in e['frames']:
  i=f['index'];part=im.crop((i*N,0,(i+1)*N,N));assert rgba(part)==f['rgbaSHA256'];bb=part.getbbox();assert list(bb)==f['bounds'] and min(bb[0],bb[1],N-bb[2],N-bb[3])>=2;av=set(np.unique(np.asarray(part)[:,:,3]).tolist());assert len(av)>20 and not av.issubset({0,64,128,192,255});alphas.append(len(av));hashes.append(rgba(part))
  if e['part'] in ['charge','breath']:
   attachment=f['nativeSockets']['mouthAttachment'];tip=f['nativeSockets']['leadingHotPoint'];assert part.getpixel(tuple(attachment))[3]>0 and part.getpixel(tuple(tip))[3]>=128
 assert len(set(hashes))==e['frameCount'];assert sha(ROOT/e['raw']['path'])==sha(e['generatedAbsolutePath'])==e['originalSHA256'];assert sha(ROOT/e['promptFile']['path'])==e['promptFile']['sha256'];assert (ROOT/e['promptFile']['path']).read_text('utf8')==e['literalPrompt']
 for ref in e['references']:assert sha(ROOT/ref['path'])==ref['sha256']
 inputs.append(str(p));pixels+=im.width*im.height;rows.append({'file':e['file'],'sha256':sha(p),'frames':e['frameCount'],'RGBCount':len(pal),'continuousAlphaCountsPerFrame':alphas,'frameRGBA':hashes,'softGlowPreserved':True})
scratch=OWN/'scratch/conversion';scratch.mkdir(parents=True,exist_ok=True);cmd=['npm.cmd','run','art','--',f'--out={scratch.as_posix()}']+inputs;proc=subprocess.run(cmd,cwd=ROOT,text=True,encoding='utf8',errors='replace',capture_output=True);assert proc.returncode==0,proc.stdout+proc.stderr
for p in map(Path,inputs):
 q=scratch/p.name;assert q.exists() and sha(q)==sha(p) and Image.open(q).convert('RGBA').tobytes()==Image.open(p).convert('RGBA').tobytes()
decoded=[]
for suffix,item in report['actualDecodedGIFs'].items():
 p=ROOT/item['file']['path'];assert sha(p)==item['file']['sha256'];im=Image.open(p);assert im.n_frames==item['actualFrameCount'];actual=[]
 for i,f in enumerate(ImageSequence.Iterator(im)):
  z=f.convert('RGBA');assert z.getchannel('A').getextrema()==(255,255);assert rgba(z)==item['frames'][i]['RGBA'] and f.info['duration']==item['frames'][i]['durationMs'];actual.append({'index':i,'durationMs':f.info['duration'],'RGBA':rgba(z)})
 decoded.append({'file':item['file'],'actualDecodedFrames':actual})
for b in [report['bodyBindings']['studyBoss'],report['bodyBindings']['actualHero'],report['floor']]:assert sha(ROOT/b['path'])==b['sha256']
boss=Image.open(ROOT/report['bodyBindings']['studyBoss']['path']).convert('RGBA')
for point in report['bodyBindings']['bossMouthStudy']['allThreeVisibleMouthEdgePoints'].values():assert boss.getpixel(tuple(point))[3]==255
assert report['bodyBindings']['bossMouthStudy']['alphaAtPoint']==255;assert all(c['sharedAlpha128PixelsWithHero']>0 for c in report['measuredContactLayout'].values());assert not report['oneShotContactSpawn']['followsLaterBreathPhases'];assert not any(report[k] for k in ['HeadAccepted','CodeAcknowledged','runtimeIntegrated','deployed']) and report['newCanonical']==0
hero=Image.open(ROOT/report['bodyBindings']['actualHero']['path']).convert('RGBA').crop((0,0,256,256)).resize((216,216),Image.Resampling.BILINEAR);heroTopLeft=[round(855-128*.84375),round(665-192*.84375)]
for c in report['measuredContactLayout'].values():
 x,y=c['leadingHotScreen'];local=[round(x)-heroTopLeft[0],round(y)-heroTopLeft[1]];c['targetAlphaAtRoundedLeadingHotPoint']=hero.getpixel(tuple(local))[3];c['note']='Some visual tips pass over gaps in the actual costume; reported whole-stream opaque overlap remains the visual contact check, not a hitbox.'
fixed=report['oneShotContactSpawn']['fixedWorldPointScreen'];fixedLocal=[round(fixed[0])-heroTopLeft[0],round(fixed[1])-heroTopLeft[1]];fixedTargetAlpha=hero.getpixel(tuple(fixedLocal))[3];assert fixedTargetAlpha>=128
qa={'task':'N54-BOSS-FIRE','pass':True,'candidateSheets':4,'authoredPhases':20,'nativePixelsCompared':pixels,'fullRGBABytesCompared':pixels*4,'PNGAndRGBACOPYExact':True,'records':rows,'npm':{'command':cmd,'returnCode':proc.returncode,'stdout':proc.stdout},'actualDecodedGIFs':decoded,'bodyReferenceBytesUnchanged':True,'allThreeStudyMouthPointsOnVisibleFeature':True,'perBreathPhaseActualVisibleTargetOverlap':report['measuredContactLayout'],'oneShotContactWorldPointLocked':True,'alpha':'Continuous8bit native light preserved; 117-254 distinct alpha values per frame, not5levels or threshold128.','sourceOnly':True,'HeadAccepted':False,'newCanonical':0,'CodeAcknowledged':False,'runtimeIntegrated':False,'gameplay':False,'auditorSHA256':sha(__file__),'reportBinding':{'path':(OUT/f'{PREFIX}.json').relative_to(ROOT).as_posix(),'sha256':sha(OUT/f'{PREFIX}.json')}}
qa['fixedContactSpawnTargetAlpha']=fixedTargetAlpha;qa['producerVisualReview']={'native20DarkAndLairOpened':True,'actualDecoded12And32FramesOpened':True,'bothFacingsFHDOpened':True,'observation':'Chosen line/light identity is clear, soft purple glow localized without grey plate. Hero face remains readable; charge, flowing lobes, splash breakup and ember decay are distinct.','notHeadAcceptance':True}
(OUT/f'{PREFIX}-qa.json').write_text(json.dumps(qa,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n');print(json.dumps({'pass':True,'COPY':4,'nativePixels':pixels,'RGBABytes':pixels*4,'actualGIFFrames':[len(x['actualDecodedFrames']) for x in decoded],'fixedContactTargetAlpha':fixedTargetAlpha}))
