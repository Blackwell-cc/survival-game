"""Actual source/native/COPY/GIF audit; no simulation or gameplay claim."""
from pathlib import Path
from PIL import Image,ImageSequence
import json,hashlib,subprocess,numpy as np
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[4];OUT=ROOT/'docs/art-previews';PREFIX='n54-legend-skills-batch06'
def read(p):return json.loads(Path(p).read_text('utf8'))
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
g=read(OWN/'generation.json');r=read(OUT/f'{PREFIX}.json');assert len(g['records'])==5 and g['builtInCalls']==5;inputs=[];rows=[];colors=set();pixels=0
for e in g['records']:
 assert sha(ROOT/e['raw']['path'])==sha(e['generatedAbsolutePath'])==e['originalSHA256'];assert sha(ROOT/e['promptFile']['path'])==e['promptFile']['sha256'];assert (ROOT/e['promptFile']['path']).read_text('utf8')==e['literalPrompt']
 for ref in e['references']:assert sha(ROOT/ref['path'])==ref['sha256']
 p=ROOT/e['inspectionSheet']['path'];assert sha(p)==e['inspectionSheet']['sha256'];im=Image.open(p).convert('RGBA');a=np.asarray(im);assert im.size==(1024,256) and set(np.unique(a[:,:,3])).issubset({0,64,128,192,255});rgb={tuple(v) for v in a[a[:,:,3]>0][:,:3]};assert len(rgb)<=64;colors.update(rgb);hs=[]
 for i,f in enumerate(e['frames']):
  part=im.crop((i*256,0,(i+1)*256,256));assert rgba(part)==f['rgbaSha256'];bb=part.getbbox();assert list(bb)==f['bounds'] and min(bb[0],bb[1],256-bb[2],256-bb[3])>=2;assert f['technicalCleanupCounts']['saturatedRedBlueNativeRemaining']==0;hs.append(rgba(part))
 assert len(set(hs))==4 and len({tuple(f['nativeOrigin']) for f in e['frames']})==1;inputs.append(str(p));pixels+=im.width*im.height;rows.append({'key':e['key'],'sourceOriginalByteExact':True,'nativePNG':e['inspectionSheet'],'nativeRGBA':hs,'RGBColors':len(rgb),'worldMode':e['proposedWorldAnchorMode'],'actorSocket':e['targetBodyAnchor'],'attachmentOffsetNativeProposal':e['attachmentOffsetNativeProposal']})
assert len(colors)<=64 and pixels==1310720
aurarec=next(e for e in g['records'] if e['key']=='warrior-warcry-aura')
aurasheet=Image.open(ROOT/aurarec['inspectionSheet']['path']).convert('RGBA')
for i in range(4):assert np.asarray(aurasheet.crop((i*256+122,122,i*256+134,134)))[:,:,3].max()==0
for b in r['sourceReadOnlyBindings']+r['bodyBindings']:assert sha(ROOT/b['path'])==b['sha256']
scratch=OWN/'scratch';scratch.mkdir(exist_ok=True);cmd=['npm.cmd','run','art','--',f'--out={scratch.as_posix()}']+inputs;proc=subprocess.run(cmd,cwd=ROOT,text=True,encoding='utf8',errors='replace',capture_output=True);assert proc.returncode==0,proc.stdout+proc.stderr
for p in map(Path,inputs):
 q=scratch/p.name;assert sha(p)==sha(q) and Image.open(p).convert('RGBA').tobytes()==Image.open(q).convert('RGBA').tobytes()
gif=[]
for suffix,n in [('effects',4),('game-scale',24)]:
 p=OUT/f'{PREFIX}-{suffix}.gif';im=Image.open(p);assert im.n_frames==n;frames=[]
 for i,f in enumerate(ImageSequence.Iterator(im)):
  a=f.convert('RGBA');assert a.getchannel('A').getextrema()==(255,255);expected=r['preview']['actualDecodedGIFs'][suffix+'.gif']['decodedRGBA'][i];assert rgba(a)==expected['rgbaSHA256'] and f.info['duration']==expected['durationMs'];frames.append({'index':i,'durationMs':f.info['duration'],'rgbaSHA256':rgba(a)})
 gif.append({'file':p.relative_to(ROOT).as_posix(),'sha256':sha(p),'actualDecodedFrames':frames})
assert r['HeadAccepted']==r['CodeAcknowledged']==r['runtimeIntegrated']==False and r['newCanonicalAssets']==0
for side,c in r['preview']['visualContactLayoutCheck'].items():assert c['sharedOpaquePixels']>0 and c['artLayoutOnlyNotGameplayCollision'] is True
result={'task':'N54-LSKILL-06 source QA','pass':True,'sourceSheets':5,'authoredFXPhases':20,'originalsByteExact':5,'nativeRGBSharedWarrior':len(colors),'nativePixelsCompared':pixels,'nativeRGBABytesCompared':pixels*4,'sourceChecks':rows,'npm':{'command':cmd,'stdout':proc.stdout,'returnCode':proc.returncode,'PNGAndRGBACOPYExact':True},'actualGIFs':gif,'bodyAndReferenceBindingsUnchanged':True,'contactLayout':r['preview']['visualContactLayoutCheck'],'visualProducerReview':{'native20':'Opened actual native20 dark/grass, clean colours and no grey plate.','bothFacingFHD':'Opened actual saved24frame composition with both facings, actor127screenpx, actual held idle + moving run ground, ground buff and charge endpoint hit.','limits':'Art proof only. Virtual FX origins, scale/timing/contact layout are not damage/range/cooldown or runtime proof.'},'HeadAccepted':False,'newCanonical':0,'CodeAcknowledged':False,'runtimeIntegrated':False,'reportBinding':{'file':(OUT/f'{PREFIX}.json').relative_to(ROOT).as_posix(),'sha256':sha(OUT/f'{PREFIX}.json')},'auditorSHA256':sha(__file__)}
(OUT/f'{PREFIX}-qa.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n');print(json.dumps({'pass':True,'COPY':5,'nativePixels':pixels,'classRGB':len(colors),'decoded':[len(x['actualDecodedFrames']) for x in gif]}))
