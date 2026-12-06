from PIL import Image,ImageSequence
from pathlib import Path
import json,numpy as np,hashlib,subprocess
r=Path('.');out=r/'docs/art-previews';m=json.loads((out/'map-tex-kit.json').read_text(encoding='utf-8'));old=json.loads(subprocess.check_output(['git','show','c751745:docs/art-previews/map-tex-kit.json']));results=[]
for a in m['assets']:
 path=Path(a['path']);assert hashlib.sha256(path.read_bytes()).hexdigest()==a['sha256']
 if a['file'] in [b['file'] for b in old['assets']]:assert a['sha256']==next(b['sha256'] for b in old['assets'] if b['file']==a['file']);continue
 src=np.asarray(Image.open(path).convert('RGBA'));native=np.asarray(Image.open(a['nativePath']).convert('RGBA'));dst=np.asarray(Image.open(r/'art/.scratch/map-tex/g2'/a['file']).convert('RGBA'));q=a['scale'];assert np.array_equal(src,np.repeat(np.repeat(native,q,axis=0),q,axis=1));assert np.array_equal(native,dst);v=native[:,:,3]>0;rgb=native[:,:,:3];black=v&(rgb==0).all(axis=2);assert set(native[:,:,3].flat)=={0,255};colors=len({tuple(p) for p in rgb[v]});assert colors<= (48 if a['kind']=='solid scenery' else 32)
 if black.any():
  yy,xx=np.where(black);x0,y0,x1,y1=a['shadowBounds'];assert xx.min()>=x0 and xx.max()<x1 and yy.min()>=y0 and yy.max()<y1;assert y0>=233 and y1<=239
 if a['kind']=='solid scenery':assert a['bodyBaseRow']==238
 else:assert not black.any() and a['collider'] is None
 b=a['bodyBounds'];holes=1-float(v[b[1]:b[3],b[0]:b[2]].mean());results.append(dict(file=a['file'],exactGrid=q,sourceOutputRGBA=True,nativePixels=int(v.size),incomingPixels=int(src.shape[0]*src.shape[1]),colors=colors,bodyBounds=a['bodyBounds'],shadowBounds=a['shadowBounds'],transparentFractionWithinBodyBounds=holes,sha256=a['sha256']))
gif=Image.open(out/'map-tex-hero5-idle-proof.gif');frames=[dict(frame=i,duration=im.info.get('duration'),sha256=hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()) for i,im in enumerate(ImageSequence.Iterator(gif))];assert len(frames)==4 and len({f['sha256'] for f in frames})==4
qa=dict(files=results,allPass=True,sourceRGBAPixels=sum(a['incomingPixels'] for a in results),outputRGBAPixels=sum(a['nativePixels'] for a in results),previousSixHashesUnchanged=True,decodedGif=frames,visualReview='W1 opened every native addition, all4 on actual newgrass/newcobble/dark, fullHD all10 composed proof and actualencodedGIF decoded3. Plants transparent holes, no rectangular mat, local stone material outline coloured, pureblack restricted to declared bottom-right contactshadow. New silhouettes not traced reference. Partial transition remains pending separately claimed extension; no runtime/layout approval claim.')
(out/'map-tex-g2-qa.json').write_text(json.dumps(qa,indent=2)+'\n',encoding='utf-8');m['qaBatches']=['docs/art-previews/map-tex-g1-qa.json','docs/art-previews/map-tex-g2-qa.json'];(out/'map-tex-kit.json').write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print('G2 PASS4, unchanged6, incomingRGBA',qa['sourceRGBAPixels'],'nativeRGBA',qa['outputRGBAPixels'])
