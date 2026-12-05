"""Normalize one image_gen edit and retain the approved first3 RGBA; no geometry drawn."""
from PIL import Image
from pathlib import Path
import json,hashlib,shutil,sys
r=Path('.');plan=json.loads((r/'art/source/n52c-fire-r2-generation.json').read_text(encoding='utf-8'));rawroot=Path(sys.argv[1]);src=rawroot/plan['sourceFilename'];local=r/'art/source/n52c-fire-r2-raw'/src.name;local.parent.mkdir(exist_ok=True);shutil.copy2(src,local)
raw=Image.open(local).convert('RGBA');A=(0,64,128,192,255)
hot=[(252,252,249),(252,248,203),(252,235,100),(252,222,96),(252,213,88),(252,206,94),(252,199,74),(252,176,65),(252,165,63),(252,156,64),(246,145,61),(249,121,51),(255,100,12),(239,59,18),(196,37,15)]
sheet=Image.new('RGBA',(2304,192));head=Image.open(r/'art/source/n52c-fire-r2-before/approved-first3.png').convert('RGBA');sheet.paste(head,(0,0))
componentMap=[]
def tail_native(rawcell,index):
 """Resample authored connected ember textures, preserving their authored centres; never synthesize shapes."""
 w,h=rawcell.size;pix=rawcell.load();remaining={(x,y) for y in range(h) for x in range(w) if pix[x,y][3]>=72};groups=[]
 while remaining:
  seed=remaining.pop();stack=[seed];group=[seed]
  while stack:
   x,y=stack.pop()
   for dx,dy in [(-1,-1),(-1,0),(-1,1),(0,-1),(0,1),(1,-1),(1,0),(1,1)]:
    q=(x+dx,y+dy)
    if q in remaining:remaining.remove(q);stack.append(q);group.append(q)
  if len(group)>=12:groups.append(group)
 out=Image.new('RGBA',(192,192));items=[]
 for group in groups:
  left=min(x for x,y in group);top=min(y for x,y in group);right=max(x for x,y in group)+1;bottom=max(y for x,y in group)+1
  source=Image.new('RGBA',(right-left,bottom-top));sp=source.load()
  for x,y in group:sp[x-left,y-top]=pix[x,y]
  factor=4/max(source.size);size=(max(2,min(4,round(source.width*factor))),max(2,min(4,round(source.height*factor))))
  piece=source.resize(size,Image.Resampling.BOX);pp=piece.load();peak=max(p[3] for p in piece.getdata());peakG=max(p[1] for p in piece.getdata() if p[3]);envelope=[1,.95,.78,.55][index-8]
  for yy in range(piece.height):
   for xx in range(piece.width):
    red,g,b,a=pp[xx,yy];normalized=(a/peak)**.4
    if g>=peakG*.75 and normalized>=.65:red,g,b=(252,248,203)
    a=round(255*normalized*envelope);pp[xx,yy]=(red,g,b,a) if a else (0,0,0,0)
  centre=((left+right)/2/w*192,(top+bottom)/2/h*192);x=round(centre[0]-size[0]/2);y=round(centre[1]-size[1]/2);out.paste(piece,(x,y))
  items.append(dict(rawBounds=[left,top,right,bottom],rawAlphaPixels=len(group),nativeBounds=[x,y,x+size[0],y+size[1]],nativeCentre=centre,resampleScaleXY=[size[0]/source.width,size[1]/source.height],resample='BOX',rgbCoreNormalization='source G>=75%local peakG and source normalized alpha^.4>=.65 mapped to existing whiteyellow252,248,203',alphaNormalization='sourceA/localPeakA raised to .4, scaled255, then times frame envelope, finally snapped to0/64/128/192/255',sourceTextureRgbaSha256=hashlib.sha256(source.tobytes()).hexdigest()))
 componentMap.append(dict(index=index,components=items,alphaEnvelope=envelope));return out
for k in range(3,12):
 x=k%4;y=k//4;sourcecell=raw.crop((round(x*raw.width/4),round(y*raw.height/3),round((x+1)*raw.width/4),round((y+1)*raw.height/3)));f=tail_native(sourcecell,k) if k>=8 else sourcecell.resize((192,192),Image.Resampling.BOX);p=f.load()
 for yy in range(192):
  for xx in range(192):
   red,g,b,a=p[xx,yy]
   # Clear image_gen's faint background glow; keep only the painted arc/ember pixels.
   if k<8 and a<72:a=0
   if a:
    red,g,b=min(hot,key=lambda c:(c[0]-red)**2+(c[1]-g)**2+(c[2]-b)**2)
   a=min(A,key=lambda v:abs(v-a))
   if min(xx,yy,191-xx,191-yy)<2:a=0
   p[xx,yy]=(red,g,b,a) if a else (0,0,0,0)
 sheet.paste(f,(192*k,0))
out=r/'art/incoming/fx_cast_burst_fire_12f.png';sheet.save(out)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
mp=r/'docs/art-previews/n52-mage-vfx.json';m=json.loads(mp.read_text(encoding='utf-8'));a=next(a for a in m['assets'] if a['file']==out.name);colors=set(p[:3] for p in sheet.getdata() if p[3]);alpha=sorted(set(p[3] for p in sheet.getdata()));assert len(colors)<=64
a.update(sha256=sha(out),colors=len(colors),alphaSteps=alpha,kind='normal + separate core glow',blend=dict(body='NORMAL',coreGlow='ADD only bright white-yellow core mask; never ADD the orange body'))
a['frames']=[]
for k in range(12):
 f=sheet.crop((k*192,0,(k+1)*192,192));a['frames'].append(dict(index=k,bounds=f.getbbox(),rgbaSha256=hashlib.sha256(f.tobytes()).hexdigest(),opaquePixels=sum(p[3]>0 for p in f.getdata())))
base=json.loads((r/'art/source/n52c-fire-r2-baseline.json').read_text(encoding='utf-8'));assert [f['rgbaSha256'] for f in a['frames'][:3]]==base['first3Rgba']
for other in base['assets']:
 if not other['fixed']:assert sha(r/'art/incoming'/other['file'])==other['sha256'],other['file']
a['provenance']=dict(tool='built-in image_gen edit',task='N52c-FIRE-R2',sourceFilename=src.name,sourcePath=local.as_posix(),sourceSha256=sha(local),sourceSize=list(raw.size),layout=[4,3],prompt=plan['prompt'],editPrompt=plan.get('editPrompt'),reference=plan['reference'],normalization='Generated frame4-8 BOX native resample and hot ramp only; faint source haze removed; frame9-12 authored ember components resampled to2-4native pixels with original centres preserved, hotcore RGB ramp and alpha normalized before fade; no new geometry/particle placements drawn; alpha0/64/128/192/255;2px transparent edge; originalfirst3 RGBA copied exactly',approvedHeadFrames=3,emberNormalization=componentMap)
a.pop('validation',None)
ov=r/'art/source/n52c-overrides.json';v=json.loads(ov.read_text(encoding='utf-8'));v['assets']=[a if x['file']==a['file'] else x for x in v['assets']];ov.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
m['ownerReview']=dict(task='N52c-FIRE-R2',status='halo+aura approved and untouched; fireburst correction awaiting lead review',first3FireRgba='unchanged',other15Canonical='byte-identical')
mp.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print(json.dumps(dict(file=out.name,colors=len(colors),alpha=alpha,sha256=sha(out)),indent=2))
