"""Learn a colour/light lookup from image_gen edits; apply to original RAW RGB/alpha.

No new energy contours or fake cutout are constructed. The old authored images, not a
mask extracted from a new flat plate, provide every shape/detail and the alpha plane.
"""
from pathlib import Path
from PIL import Image
import numpy as np,json,hashlib
ROOT=Path(__file__).resolve().parents[4];OWN=Path(__file__).resolve().parent
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rel(p):return Path(p).relative_to(ROOT).as_posix()
parts=['warning','fall','impact'];old={};new={};train=[]
for part in parts:
    a=np.array(Image.open(OWN/'original-inputs'/('mage-meteor-'+part+'.png')).convert('RGBA'));b=np.array(Image.open(OWN/'raw'/('meteor-'+part+'.png')).convert('RGBA'));assert a.shape==b.shape
    old[part]=a;new[part]=b
    v=(a[:,:,3]>=96)&(b[:,:,3]>=128)
    rgb=a[:,:,:3].astype(int);artifact=((rgb[:,:,0]>220)&(rgb[:,:,1]<30)&(rgb[:,:,2]<30))|((rgb[:,:,2]>220)&(rgb[:,:,0]<30)&(rgb[:,:,1]<30))
    v&=~artifact
    coords=np.argwhere(v);coords=coords[::max(1,len(coords)//70000)]
    train.append(np.c_[a[coords[:,0],coords[:,1],:3],b[coords[:,0],coords[:,1],:3]])
pairs=np.concatenate(train);src=pairs[:,:3].astype(np.uint8);dst=pairs[:,3:].astype(np.uint8)
q=Image.fromarray(src.reshape(1,-1,3),'RGB').quantize(colors=256,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
sourcePalette=np.array(q.getpalette(),dtype=np.uint8).reshape(-1,3)[:256];labels=np.array(q).reshape(-1);target=[];counts=[]
for i,c in enumerate(sourcePalette):
    selected=dst[labels==i];counts.append(len(selected))
    target.append(np.median(selected,axis=0) if len(selected) else c)
target=np.array(target,dtype=float)
outdir=OWN/'colour-sources';outdir.mkdir(exist_ok=True);rows=[]
for part in parts:
    a=old[part];result=a.copy();v=a[:,:,3]>0;rgb=a[:,:,:3][v].astype(np.int32);mapped=[]
    # Four-neighbour interpolation learns the grade without flattening the source's
    # local luma variations/rock facet contrast to a small set of flat bins.
    for pos in range(0,len(rgb),2048):
        block=rgb[pos:pos+2048];dist=((block[:,None,:]-sourcePalette[None,:,:].astype(np.int32))**2).sum(2).astype(float)
        near=np.argpartition(dist,4,axis=1)[:,:4];d=np.take_along_axis(dist,near,axis=1);w=1/np.maximum(d,1.)
        shifted=target[near]+(block[:,None,:]-sourcePalette[near].astype(float))*.60
        transformed=(shifted*w[:,:,None]).sum(1)/w.sum(1)[:,None];mapped.append(np.clip(np.rint(transformed),0,255).astype(np.uint8))
    result[:,:,:3][v]=np.concatenate(mapped);result[~v]=0
    assert np.array_equal(result[:,:,3],a[:,:,3])
    p=outdir/('meteor-'+part+'.png');Image.fromarray(result,'RGBA').save(p)
    rows.append(dict(part=part,path=rel(p),sha256=sha(p),originalGeometrySource=rel(OWN/'original-inputs'/('mage-meteor-'+part+'.png')),originalGeometrySHA256=sha(OWN/'original-inputs'/('mage-meteor-'+part+'.png')),imageGenColourReference=rel(OWN/'raw'/('meteor-'+part+'.png')),imageGenColourReferenceSHA256=sha(OWN/'raw'/('meteor-'+part+'.png')),rawAlphaByteIdentical=True,rawAlphaDifferingPixels=0,RGBOnlyTransfer=True,sourceTextureResidualFactor=.60))
report=dict(method='Matched opaque original/edit pixels train256-colour RGB lookup; four-neighbour interpolation with0.60 original RGB residual preserves source luma/detail. Apply only to original RAW RGB. Original RAW alpha plane remains byte-identical before packing; no mask inferred from opaque plate, no new energy drawing.',learningSamples=len(pairs),sourcePaletteRGB=sourcePalette.tolist(),learnedTargetPaletteRGB=np.rint(target).astype(int).tolist(),learningSupportCounts=counts,records=rows,directEditGeometryAccepted=False,directEditGeometryRejection='Warning/impact source alpha expanded substantially. Edited RGB/light remains a valid colour reference; its generated geometry is not the final source.')
(OWN/'colour-transfer.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
print(json.dumps(dict(samples=len(pairs),parts=3,alphaDifferingRawPixels=0)))
