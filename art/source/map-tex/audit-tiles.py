from PIL import Image,ImageSequence
from pathlib import Path
import numpy as np,json,hashlib
r=Path('.');out=r/'docs/art-previews';m=json.loads((out/'map-tex-kit.json').read_text());results=[]
for a in m['assets']:
 src=np.asarray(Image.open(a['path']).convert('RGBA'));native=np.asarray(Image.open(a['nativePath']).convert('RGBA'));dst=np.asarray(Image.open(r/'art/.scratch/map-tex/g1'/a['file']).convert('RGBA'));assert np.array_equal(src,np.repeat(np.repeat(native,4,axis=0),4,axis=1));assert np.array_equal(native,dst);assert set(src[:,:,3].flat)=={255};assert len(set(map(tuple,native[:,:,:3].reshape(-1,3))))<=32;assert hashlib.sha256(Path(a['path']).read_bytes()).hexdigest()==a['sha256'];results.append(dict(file=a['file'],exactGrid=True,sourceOutputRGBA=True,sha256=a['sha256'],nativePixels=128*128,incomingPixels=512*512,colors=a['colors']))
gif=Image.open(out/'map-tex-hero5-idle-proof.gif');decoded=[]
for i,im in enumerate(ImageSequence.Iterator(gif)):
 p=out/f'map-tex-idle-decoded-{i}.png';im.convert('RGB').save(p);decoded.append(dict(frame=i,duration=im.info.get('duration'),sha256=hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()))
assert len(decoded)==4 and len(set(a['sha256'] for a in decoded))==4
qa=dict(files=results,sourceRGBAPixels=6*512*512,outputRGBAPixels=6*128*128,decodedGif=decoded,visualReview='W1 opened native6, 3seed grass and cobble random mixes, actual HERO5 native comparison and FHD composed scene; quiet floor, no tile-wide light bands, floor behind heroes; partial sharp path borders intentional until fringe additions',allPass=True)
(out/'map-tex-g1-qa.json').write_text(json.dumps(qa,indent=2)+'\n');m['qa']='docs/art-previews/map-tex-g1-qa.json';(out/'map-tex-kit.json').write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n');print('PASS6 exactgrid/outputRGBA/hash/alpha/palette, actual4GIFframes')
