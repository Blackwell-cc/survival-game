from pathlib import Path
from PIL import Image,ImageSequence
import hashlib,json,numpy as np
O=Path(__file__).resolve().parent;R=O.parents[4];OUT=R/'docs/art-previews';P='n54-lair-props-batch03';m=json.loads((O/'manifest.json').read_text('utf8'));pv=json.loads((OUT/f'{P}.json').read_text('utf8'));scratch=Path('D:/UPCLASS-W2-LAIR-PROPS-03-CHECK');rows=[];pixels=0
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
for r in m['records']+m['history']:
 assert sha(R/r['raw']['path'])==sha(r['generatedAbsolutePath'])==r['originalSHA256'];pp=R/r['promptFile']['path'];assert sha(pp)==r['promptFile']['sha256'] and pp.read_text('utf8').strip()==r['literalPrompt']
 for b in r['references']:assert sha(R/b['path'])==b['sha256']
for r in m['records']:
 n=R/r['nativePath'];c=R/r['candidateIncomingPath'];im=Image.open(n).convert('RGBA');a=np.array(im);w,h=im.size;assert [w,h]==r['nativeSize'];assert sha(n)==r['nativeSHA256'] and sha(c)==r['candidateIncomingSHA256'];assert Image.open(scratch/r['file']).convert('RGBA').tobytes()==im.tobytes();assert len({tuple(map(int,x)) for x in a[a[:,:,3]>0,:3]})==r['paletteRGBCount'];assert rgba(im)==r['rgbaSha256']
 if r.get('frameCount'):
  assert im.size==(512,128) and sha(c)==sha(n) and r['frameCell']==128 and r['frameCount']==4 and r['paletteRGBCount']<=64;assert set(np.unique(a[:,:,3])).issubset({0,64,128,192,255});hs=[]
  for i,f in enumerate(r['frames']):
   ff=im.crop((i*128,0,(i+1)*128,128));assert rgba(ff)==f['rgbaSha256'];hs.append(rgba(ff));bb=ff.getbbox();assert min(bb[0],bb[1],128-bb[2],128-bb[3])>=2;assert f['nativeOrigin']==[64,112] and ff.getpixel((64,112))[3]>=64
  assert len(set(hs))==4 and r['targetNativeSocket']==[64,41];assert sha(R/r['unchangedBase']['path'])==r['unchangedBase']['sha256'];assert r['blockingFootprint'] is None
 else:
  assert Image.open(c).convert('RGBA').tobytes()==im.resize((w*3,h*3),Image.Resampling.NEAREST).tobytes();assert set(np.unique(a[:,:,3])).issubset({0,255}) and r['paletteRGBCount']<=48;body=np.array(Image.open(R/r['bodyMask']['path']))>0;shadow=np.array(Image.open(R/r['shadowMask']['path']))>0;black=(a[:,:,:3]==0).all(2)&(a[:,:,3]>0);assert np.array_equal(shadow,black) and not(body&shadow).any() and np.where(body)[0].max()==h-2;assert not((a[:,:,:3]==0).all(2)&body).any()
  if black.any():ys,xs=np.where(black);assert ys.min()>=h-12 and ys.max()<=h-3 and xs.min()>=2 and xs.max()<=w-3
  for x,y in r['blockingFootprint']:assert body[y,x] and not shadow[y,x]
 pixels+=w*h;rows.append({'file':r['file'],'nativeSHA256':sha(n),'candidateSHA256':sha(c),'nativeSize':[w,h],'visibleRGB':r['paletteRGBCount'],'convertedRGBAExact':True,'newCanonical':0})
for b in [m['builder'],m['config'],m['fireNormalizer'],pv['compositor'],pv['preview']['floorSnapshot']]+pv['preview']['unchangedSourceBindings']+pv['preview']['allStaticReadOnlyBindings']:assert sha(R/b['path'])==b['sha256']
for r in pv['all13Snapshot']:assert sha(R/r['nativePath'])==r['nativeSHA256'] and sha(R/r['candidateIncomingPath'])==r['candidateIncomingSHA256']
gifs=[]
for suffix,e in pv['preview']['actualDecodedGIFs'].items():
 p=OUT/f'{P}-{suffix}';assert sha(p)==e['sha256'];im=Image.open(p);assert im.n_frames==4;hs=[]
 for i,f in enumerate(ImageSequence.Iterator(im)):
  assert f.info['duration']==e['durationMs'][i]==160 and rgba(f)==e['frameRGBA'][i] and f.convert('RGBA').getchannel('A').getextrema()==(255,255);hs.append(rgba(f))
 assert len(set(hs))==4;gifs.append({'file':p.relative_to(R).as_posix(),'frames':4,'durationsMs':[160]*4,'sha256':sha(p),'decodedFrameRGBA':hs})
assert len(pv['all13Snapshot'])==13 and pixels==133120
qa={'task':'N54-LAIR-PROPS','batch':'03','technicalPass':True,'sourceOnly':True,'createdCandidates':3,'cumulativeCandidates':13,'staticAdded':2,'authoredFireFrames':4,'rawOriginalsByteExactIncludingHistory':4,'nativePixelsCompared':pixels,'nativeRGBABytesCompared':pixels*4,'pipelineFiles':3,'full13NativeAndCandidateSHA':True,'baseBowlUnchanged':True,'nativeOriginFire':[64,112],'actualBowlSocket':[64,41],'records':rows,'actualGIFs':gifs,'producerVisualReview':{'all13Native':True,'newStaticAnchorOverlays':True,'fourAuthoredFlamePhases':True,'actualDecoded4NativeAnd4FHD':True,'observation':'Natural charred wood corrected; ashstone rubble and teal fire match selected city. Flame stays rooted to unchanged bowl, no grey plate/actor hiding. Decoration remains peripheral. Art proof only.'},'HeadAccepted':False,'CodeAcknowledged':False,'runtimeIntegrated':False,'newCanonical':0};(OUT/f'{P}-qa.json').write_text(json.dumps(qa,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n');print(json.dumps({k:qa[k] for k in ['technicalPass','createdCandidates','cumulativeCandidates','nativePixelsCompared','nativeRGBABytesCompared']}))
