from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np,json
O=Path(__file__).resolve().parent;(O/'.scratch').mkdir(exist_ok=True)
for k in json.loads((O/'generated-paths.json').read_text('utf8')):
 im=Image.open(O/'raw'/f'{k}.png').convert('RGBA');a=np.asarray(im);m=a[:,:,3]>=128;b=Image.fromarray(m.astype('uint8')*255).getbbox();c=a[:,:,:3].astype(int);y=np.indices(m.shape)[0];candidate=m&(y>b[1]+.7*(b[3]-b[1]))&(c[:,:,0]-c[:,:,1]<18)&(c[:,:,2]-c[:,:,0]<20)&(c[:,:,2]-c[:,:,1]<33)&(c[:,:,2]>c[:,:,0])&(c[:,:,0]>c[:,:,1])
 aa=np.array(im);aa[:,:,3]=np.where(m,255,0);aa[candidate]=[0,255,80,255];out=Image.fromarray(aa);out.thumbnail((700,500));out.save(O/'.scratch'/f'{k}-shadow.png');u,n=np.unique(a[candidate,3],return_counts=True);ix=np.argsort(n)[-8:][::-1];print(k,'shadowCandidatePixels',int(candidate.sum()),'alpha',[(int(u[i]),int(n[i])) for i in ix])
