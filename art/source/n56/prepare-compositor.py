"""Technical colour transfer of an existing authored ground crack, not new shapes.
Source is an image_gen raster already in N54. Its alpha and geometry remain byte-exact.
N56 PartA concept-only derivatives; no incoming, registry or game-code mutations.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,hashlib
ROOT=Path(__file__).resolve().parents[3];OWN=Path(__file__).parent;OUT=OWN/'compositor';OUT.mkdir(exist_ok=True)
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def dump(p,v):Path(p).write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
src=ROOT/'art/source/n54/legend-skills/smooth-v2/native/fx_legend_ground_scorch_fracture.png'
im=Image.open(src).convert('RGBA');a=np.array(im);rgb=a[:,:,:3].astype(float)/255
# Luminance preserves all existing detailed light/solid-rock boundaries, without painting pixels.
luma=rgb@np.array([.2126,.7152,.0722]);v=np.clip(luma/.56,0,1)**.7
palettes={
 'a':[(0,'#3b0f70'),(.22,'#7c27d8'),(.4,'#cc3ff3'),(.57,'#ff5379'),(.73,'#ff8b36'),(.87,'#ffe98b'),(1,'#fff4ff')],
 'b':[(0,'#3b0f70'),(.24,'#7c27d8'),(.52,'#cc3ff3'),(.76,'#ff86f1'),(1,'#fff4ff')]}
records=[]
for key,stops in palettes.items():
    xs=np.array([s[0] for s in stops]);col=np.array([[int(s[1][i:i+2],16) for i in (1,3,5)] for s in stops])
    ready=np.zeros_like(a)
    for c in range(3):ready[:,:,c]=np.rint(np.interp(v,xs,col[:,c])).astype('uint8')
    ready[:,:,3]=a[:,:,3];ready[a[:,:,3]==0]=0
    assert np.array_equal(ready[:,:,3],a[:,:,3])
    dst=OUT/f'neon-ground-crack-{key}-concept.png';Image.fromarray(ready).save(dst)
    records.append(dict(option=key,path=dst.relative_to(ROOT).as_posix(),sha256=sha(dst),source=src.relative_to(ROOT).as_posix(),sourceSHA256=sha(src),size=list(im.size),origin=[256,256],alphaAndGeometryExact=True,alphaRGBA_SHA256=hashlib.sha256(a[:,:,3].tobytes()).hexdigest(),grade=dict(type='luminance colour transfer on existing authored raster',luminanceWeights=[.2126,.7152,.0722],normalization=.56,exponent=.7,stops=stops),newShapePainted=False,conceptOnly=True,selected=False))
dump(OUT/'ground-crack-concepts.json',dict(task='N56-PartA',records=records,ownerChoice=None,PartBAllowed=False))
inventory=json.loads((ROOT/'art/selected-assets.json').read_text(encoding='utf-8-sig'))
dump(OUT/'selected-source-baseline.json',dict(baseCommit='8db0d02ea16d0777800ce0fb27e5898af85c49a7',files={r['file']:sha(ROOT/r['file']) for r in inventory['assets']},selectedCount=len(inventory['assets']),selectionConfigSHA256=sha(ROOT/'art/asset-selection.json'),selectionInventorySHA256=sha(ROOT/'art/selected-assets.json')))
print(json.dumps(dict(groundCrackConcepts=2,existingAlphaExact=True,selectedSourceBaseline=len(inventory['assets']),incomingEdited=0)))
