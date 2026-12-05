from PIL import Image
from pathlib import Path
import json,numpy as np,hashlib
r=Path('.');s=r/'art/source/map-tex';p=r/'docs/art-previews/map-tex-kit.json';m=json.loads(p.read_text());specs=json.loads((s/'addition-generation.json').read_text(encoding='utf-8-sig'))['assets'];m['assets']=[a for a in m['assets'] if a['file'] not in [a['file'] for a in specs]]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def bounds(mask):
 y,x=np.where(mask)
 return [int(x.min()),int(y.min()),int(x.max()+1),int(y.max()+1)] if len(x) else None
for a in specs:
 raw=s/'raw'/a['source'];im=Image.open(raw).convert('RGBA');arr=np.asarray(im).copy();arr[arr[:,:,3]<128]=0;arr[arr[:,:,3]>=128,3]=255
 # Remove only saturated red/green contamination confined to antialiased raw edge pixels; never normal leaf colours.
 orig=np.asarray(im);red=(orig[:,:,0]>orig[:,:,1]*1.8)&(orig[:,:,0]>orig[:,:,2]*1.8)&(orig[:,:,1]<80)&(orig[:,:,3]<245);arr[red]=0
 crop=Image.fromarray(arr).getbbox();im=Image.fromarray(arr).crop(crop);w,h=a['grid'];prop=a['kind']=='solid scenery';maxw=w-8 if prop else w-20;maxh=h-14 if prop else h-24;ratio=min(maxw/im.width,maxh/im.height);nw,nh=round(im.width*ratio),round(im.height*ratio);im=im.resize((nw,nh),Image.Resampling.BOX);canvas=Image.new('RGBA',(w,h));x=(w-nw)//2;y=238-nh+1 if prop else (h-nh)//2;canvas.alpha_composite(im,(x,y));aa=np.asarray(canvas).copy();aa[aa[:,:,3]<128]=0;aa[aa[:,:,3]>=128,3]=255;visible=aa[:,:,3]>0
 # Own image_gen-provided contact-shadow texture only: dark neutral pixels at lower-right foot. No new shadow/body geometry.
 shadow=np.zeros((h,w),bool)
 if prop:
  lum=aa[:,:,:3].mean(axis=2);spread=np.ptp(aa[:,:,:3],axis=2);yy,xx=np.indices((h,w));shadow=visible&(yy>=h-7)&(xx>=w*.45)&(lum<48)&(spread<18)
 # Visible bodies never use pureblack; local dark material remains coloured.
 rgb=aa[:,:,:3].copy();rgb[visible]=np.maximum(rgb[visible],1);flat=rgb[visible&~shadow];train=Image.fromarray(flat.reshape(-1,1,3),'RGB');pal=train.quantize(colors=a['colors']-int(shadow.any()),method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE);rgb=Image.fromarray(rgb,'RGB').quantize(palette=pal,dither=Image.Dither.NONE).convert('RGB');final=np.asarray(rgb).copy();result=np.dstack((final,np.where(visible,255,0).astype('uint8')));result[~visible]=0;result[shadow,:3]=0;native=Image.fromarray(result,'RGBA');npth=s/'native'/a['file'];native.save(npth);dst=r/'art/incoming'/a['file'];native.resize((w*a['scale'],h*a['scale']),Image.Resampling.NEAREST).save(dst);body=visible&~shadow;bb=bounds(body);sb=bounds(shadow);colors=sorted({tuple(v) for v in result[visible,:3]});assert len(colors)<=a['colors'];assert set(result[:,:,3].flat)<={0,255};assert not visible[0].any() and not visible[-1].any() and not visible[:,0].any() and not visible[:,-1].any();assert not prop or bb[3]-1==238
 collider=None
 if prop:collider=dict(x=36 if w==320 else 49,y=221 if w==320 else 213,width=242 if w==320 else 74,depth=16 if w==320 else 24,units='native pixels',excludes='foliage, fallen loose cap fragment and shadow')
 m['assets'].append(dict(file=a['file'],path=dst.as_posix(),grid=a['grid'],scale=a['scale'],incomingSize=[w*a['scale'],h*a['scale']],nativePath=npth.as_posix(),worldSize=[w*.5,h*.5],colors=len(colors),palette=['#%02x%02x%02x'%c for c in colors],alphaSteps=[0,255],kind=a['kind'],groundOrigin=[w/2,238] if prop else [w/2,h/2],bodyBounds=bb,shadowBounds=sb,bodyBaseRow=bb[3]-1,collider=collider,sha256=sha(dst),nativeSha256=sha(npth),replaces=None,provenance=dict(tool='built-in image_gen',sourcePath=raw.as_posix(),sourceSha256=sha(raw),sourceSize=list(Image.open(raw).size),prompt=a['prompt'],editPrompt=a.get('editPrompt'),initialDraft=a.get('initialDraft'),normalization='Remove alpha<128 haze and saturated low-alpha red fringe; crop authored body; aspect-preserving BOX native resample; binary alpha threshold128; shared per-file median-cut palette; raw dark neutral contact-shadow texels at base mapped pureblack only; body RGB>=1; exact nearest integer enlargement. No decorative body or shadow geometry created.',rawCrop=list(crop),nativePlacement=[x,y,nw,nh])))
m['deliveredFiles']=10;m['complete']=True;m['production']='ten requested MAP-TEX PNG ready for final checks';p.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print([(a['file'],a['bodyBounds'],a['shadowBounds'],a['colors']) for a in m['assets'][-4:]])
