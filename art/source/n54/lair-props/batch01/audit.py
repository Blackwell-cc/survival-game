from pathlib import Path
from PIL import Image
import hashlib,json,numpy as np
O=Path(__file__).resolve().parent;R=O.parents[4];OUT=R/'docs/art-previews';m=json.loads((O/'manifest.json').read_text('utf8'));P=f"n54-lair-props-batch{m['batch']}";scratch=Path(f"D:/UPCLASS-W2-LAIR-PROPS-{m['batch']}-CHECK");rows=[];pixels=0
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
for r in m['records']:
 p=R/r['nativePath'];c=R/r['candidateIncomingPath'];out=scratch/r['file'];im=Image.open(p).convert('RGBA');a=np.array(im);w,h=im.size;assert [w,h]==r['nativeSize'];assert sha(p)==r['nativeSHA256'] and sha(c)==r['candidateIncomingSHA256'];assert Image.open(c).convert('RGBA').tobytes()==im.resize((w*3,h*3),Image.Resampling.NEAREST).tobytes();assert Image.open(out).convert('RGBA').size==(w,h) and Image.open(out).convert('RGBA').tobytes()==im.tobytes();assert set(np.unique(a[:,:,3])).issubset({0,255});colors={tuple(map(int,c)) for c in a[a[:,:,3]>0,:3]};assert len(colors)<=48
 body=np.array(Image.open(R/r['bodyMask']['path']))>0;shadow=np.array(Image.open(R/r['shadowMask']['path']))>0;black=(a[:,:,:3]==0).all(2)&(a[:,:,3]>0);assert np.array_equal(shadow,black);assert not(body&shadow).any();assert not((a[:,:,:3]==0).all(2)&body).any();assert np.where(body)[0].max()==h-2
 if black.any():ys,xs=np.where(black);assert ys.min()>=h-12 and ys.max()<=h-3 and xs.min()>=2 and xs.max()<=w-3
 for x,y in r['blockingFootprint']:assert body[y,x] and not shadow[y,x]
 assert sha(R/r['raw']['path'])==sha(r['generatedAbsolutePath'])==r['originalSHA256'];prompt=R/r['promptFile']['path'];assert sha(prompt)==r['promptFile']['sha256'] and prompt.read_text('utf8').strip()==r['literalPrompt']
 for b in r['references']+[r['bodyMask'],r['shadowMask']]:assert sha(R/b['path'])==b['sha256']
 pixels+=w*h;rows.append({'file':r['file'],'nativeSize':[w,h],'nativeSHA256':sha(p),'candidateSHA256':sha(c),'convertedRGBAExact':True,'exactIntegerEnlargement':3,'visibleRGB':len(colors),'blackBodyPixels':0,'blackShadowPixels':int(black.sum()),'baseRow':h-2,'footprintExcludesShadow':True})
pv=json.loads((OUT/f'{P}.json').read_text('utf8'))
for b in [m['builder'],m['config'],pv['compositor'],pv['preview']['floor']]+pv['preview']['sourceBindings']:assert sha(R/b['path'])==b['sha256']
qa={'task':'N54-LAIR-PROPS','batch':m['batch'],'technicalPass':True,'sourceOnly':True,'createdCandidates':len(rows),'nativePixelsCompared':pixels,'nativeRGBABytesCompared':pixels*4,'exactGridConversions':len(rows),'rawOriginalsByteExact':len(rows),'producerVisualReview':{'nativeAtlas':True,'anchorOverlay':True,'FHD127pxHeroAnd558pxDragonNeutral':True,'observation':'All native shapes complete; ash-purple stone/agedgold match selected city; shadows tiny/contained and separate from body; centre left calm. Partial source proof only.'},'records':rows,'HeadAccepted':False,'CodeAcknowledged':False,'runtimeIntegrated':False,'newCanonical':0};(OUT/f'{P}-qa.json').write_text(json.dumps(qa,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n');print(json.dumps({k:qa[k] for k in ['technicalPass','createdCandidates','nativePixelsCompared','nativeRGBABytesCompared']}))
