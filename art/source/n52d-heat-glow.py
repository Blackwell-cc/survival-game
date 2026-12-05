"""Image-gen soft heat glow: pixel cleanup only; no procedural light bodies."""
from PIL import Image,ImageChops,ImageDraw
from pathlib import Path
from functools import lru_cache
import collections,hashlib,json,subprocess,io
R=Path(__file__).resolve().parents[2];W=R/'docs/art-previews';spec=json.loads((R/'art/source/n52d-generation-inputs.json').read_text(encoding='utf-8'));S=Image.open(R/spec['source']).convert('RGBA');A=[0,64,128,192,255]
frames=[S.crop((round(i%4*S.width/4),round(i//4*S.height/2),round((i%4+1)*S.width/4),round((i//4+1)*S.height/2))) for i in range(8)]
u=(0,0,frames[0].width,frames[0].height);sheet=Image.new('RGBA',(1024,128))
for i,f in enumerate(frames):
 f=f.resize((80,80),Image.Resampling.BOX);data=[]
 # Quantize the generated alpha falloff with error diffusion: avoid flat opacity bands.
 ramp=Image.new('P',(1,1));ramp.putpalette([v for a in A for v in (a,a,a)]+[0]*(768-15))
 alpha=f.getchannel('A').point(lambda a:round(a*.7) if a>=12 else 0).convert('RGB').quantize(palette=ramp,dither=Image.Dither.FLOYDSTEINBERG).convert('L')
 f.putalpha(alpha)
 for r,g,b,a in f.get_flattened_data():
  a=min(A,key=lambda v:abs(v-a))
  if not a:data.append((0,0,0,0));continue
  if g>=166:c=(255,243,176);a=255
  else:
   t=max(0,min(1,(g-70)/96));c=(round(232+23*t),round(80+86*t*t),round(30+28*t*t))
  data.append(c+(a,))
 f.putdata(data);sheet.alpha_composite(f,(i*128+24,24))
px=[p[:3] for p in sheet.get_flattened_data() if p[3] and p[:3]!=(255,243,176)];sw=Image.new('RGB',(len(px),1));sw.putdata(px);p=sw.quantize(colors=15,method=Image.Quantize.MEDIANCUT).getpalette();pal=[tuple(p[i:i+3]) for i in range(0,45,3)]+[(255,243,176)]
@lru_cache(None)
def mapped(c):return min(pal,key=lambda q:sum((q[j]-c[j])**2 for j in range(3)))
sheet.putdata([mapped(p[:3])+(p[3],) if p[3] else (0,0,0,0) for p in sheet.get_flattened_data()]);sheet.save(R/'art/incoming/fx_fire_glow_8f.png')

target=R/'art/incoming/fx_fire_glow_8f.png'
mp=R/'docs/art-previews/n52-mage-vfx.json';m=json.loads(mp.read_text(encoding='utf-8'))
old=next(a for a in m['assets'] if a['file']==spec['file'])
for a in m['assets']:
 if a['file']!=spec['file']:assert hashlib.sha256((R/a['path']).read_bytes()).hexdigest()==a['sha256'],a['file']
meta=[];frames=[]
for i in range(8):
 f=sheet.crop((i*128,0,(i+1)*128,128));frames.append(f);core=Image.new('L',f.size);core.putdata([255 if p[3] and p[1]>=200 and p[2]>=120 else 0 for p in f.get_flattened_data()])
 meta.append(dict(index=i,bounds=f.getbbox(),coreBounds=core.getbbox(),rgbaSha256=hashlib.sha256(f.tobytes()).hexdigest(),opaquePixels=sum(p[3]>0 for p in f.get_flattened_data()),alphaCounts=dict(collections.Counter(f.getchannel('A').get_flattened_data()))))
assert len({f.tobytes() for f in frames})==8
assert set(sheet.getchannel('A').get_flattened_data()).issubset(set(A))
assert len({p[:3] for p in sheet.get_flattened_data() if p[3]})<=16
assert all(0<a['bounds'][0]<a['bounds'][2]<128 and 0<a['bounds'][1]<a['bounds'][3]<128 for a in meta)
a=dict(old);a.update(frames=meta,colors=16,alphaSteps=A,sha256=hashlib.sha256(target.read_bytes()).hexdigest(),provenance=dict(tool='built-in image_gen',task='N52d',sourcePath=spec['source'],sourceSha256=hashlib.sha256((R/spec['source']).read_bytes()).hexdigest(),sourceSize=S.size,layout=[4,2],commonCrop=u,fitBox=[64,64],translation=[0,0],prompt=spec['prompt'],normalization=spec['normalization']),validation=dict(uniqueFrames=8,visibleColors=16,alphaSteps=A,borderClear=2,other24HashesUnchanged=True,review='Awaiting Claude; needs-revision integration flag retained'))
m['assets']=[a if x['file']==spec['file'] else x for x in m['assets']]
m['n52d']=dict(date='2026-12-06',file=spec['file'],review='Awaiting Claude',proof='docs/art-previews/n52-mage-vfx-n52d-proof.png',gif='docs/art-previews/n52-mage-vfx-n52d.gif')
mp.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
(R/'art/source/n52d-overrides.json').write_text(json.dumps(dict(task='N52d',assets=[a]),ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
(W/'n52-mage-vfx-n52d.json').write_text(json.dumps(dict(task='N52d',date='2026-12-06',asset=a,baselineRevision=spec['baselineRevision'],baselineSha256=spec['baselineSha256'],other24HashesUnchanged=True),ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
oldBytes=subprocess.check_output(['git','show',spec['baselineRevision']+':art/incoming/'+spec['file']],cwd=R)
assert hashlib.sha256(oldBytes).hexdigest()==spec['baselineSha256']
baseline=Image.open(io.BytesIO(oldBytes)).convert('RGBA')
floor=Image.open(R/'public/assets/tile_grass_a.png').convert('RGBA')
def composite(f,row):
 bg=Image.new('RGBA',(128,128),'#1a1526')
 if row<2:
  for y in [0,64]:
   for x in [0,64]:bg.alpha_composite(floor,(x,y))
 if row==1:bg.alpha_composite(f);return bg.convert('RGB')
 energy=Image.new('RGB',f.size);energy.paste(f.convert('RGB'),(0,0),f.getchannel('A'));return ImageChops.add(bg.convert('RGB'),energy)
labels=['GRASS ADD','GRASS NORMAL','DARK ADD'];out=Image.new('RGB',(2248,1740),'#1a1526');d=ImageDraw.Draw(out)
for k,label in enumerate(labels):
 for version,name in [(0,'BEFORE'),(1,'N52d')]:
  y=60+(k*2+version)*280;d.text((8,y+80),label+' / '+name,fill='white')
  for i in range(8):
   f=baseline.crop((i*128,0,(i+1)*128,128)) if version==0 else frames[i]
   out.paste(composite(f,k).resize((256,256),Image.Resampling.NEAREST),(200+i*256,y))
d.text((200,20),'Native frames 1-8, 2x nearest; same grass/dark backgrounds; alpha-weighted ADD',fill='white')
out.save(W/'n52-mage-vfx-n52d-proof.png')
anim=[]
for i in range(8):
 p=Image.new('RGB',(960,540),'#1a1526');draw=ImageDraw.Draw(p)
 for row,label in enumerate(labels):
  draw.text((8,row*180+8),label,fill='white')
  for col,name in enumerate(['BEFORE','N52d']):
   f=baseline.crop((i*128,0,(i+1)*128,128)) if col==0 else frames[i]
   p.paste(composite(f,row).resize((144,144),Image.Resampling.NEAREST),(220+col*360,row*180+24));draw.text((220+col*360,row*180+8),name,fill='white')
 anim.append(p)
anim[0].save(W/'n52-mage-vfx-n52d.gif',save_all=True,append_images=anim[1:],duration=100,loop=0,disposal=2)
print(json.dumps(dict(file=a['file'],sha256=a['sha256'],frames=8,colors=16,other24Unchanged=True)))
