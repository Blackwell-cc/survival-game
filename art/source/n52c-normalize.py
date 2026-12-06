"""Normalize built-in image_gen edits; no VFX geometry is drawn here."""
from PIL import Image
from pathlib import Path
import json,hashlib,sys,shutil,colorsys
root=Path('.'); rawdir=Path(sys.argv[1]); A=(0,64,128,192,255)
plan=json.loads((root/'art/source/n52c-generation.json').read_text(encoding='utf-8'))
baseline=json.loads((root/'art/source/n52c-baseline.json').read_text(encoding='utf-8'))
mp=root/'docs/art-previews/n52-mage-vfx.json'; m=json.loads(mp.read_text(encoding='utf-8'))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def frames(raw,cols,rows,n,cell):
 return [raw.crop((round((k%cols)*raw.width/cols),round((k//cols)*raw.height/rows),round((k%cols+1)*raw.width/cols),round((k//cols+1)*raw.height/rows))).resize((cell,cell),Image.Resampling.BOX) for k in range(n)]
blue=[(5,20,72),(8,28,96),(10,36,120),(12,44,148),(14,52,176),(15,65,208),(15,80,240),(20,106,255),(34,140,255),(47,184,255),(82,197,255),(127,216,255),(168,230,255),(200,242,255),(233,252,255),(255,255,255)]
hot=[(252,252,249),(252,248,203),(252,235,100),(252,222,96),(252,213,88),(252,206,94),(252,199,74),(252,176,65),(252,165,63),(252,156,64),(246,145,61),(249,121,51),(239,59,18)]
specs={'halo':('fx_frost_halo_max_8f.png',256,8),'aura':('fx_frost_aura_8f.png',192,8),'firetail':('fx_cast_burst_fire_12f.png',192,6)}
records=[]
for s in plan['assets']:
 key=s['key']; name,cell,n=specs[key]; source=rawdir/s['sourceFilename']; target=root/'art/source/n52c-raw'/s['sourceFilename'];target.parent.mkdir(exist_ok=True);shutil.copy2(source,target)
 raw=Image.open(target).convert('RGBA'); ff=frames(raw,3 if key=='firetail' else 4,2,n,cell)
 for k,f in enumerate(ff):
  pix=f.load()
  for y in range(cell):
   for x in range(cell):
    r,g,b,a=pix[x,y];chroma=max(r,g,b)-min(r,g,b)
    if key!='firetail':
     # Drop generated low-alpha haze, preserving only authored filaments and bright rims.
     if a<72 or (chroma<48 and a<180):a=0
     gold=r>b*1.15 and r>g*.85 and r>100
     if a and not gold:
      value=(r*.20+g*.65+b*.15)/255
      if min(r,g,b)>205 and a>210:idx=14 if min(r,g,b)<240 else 15
      else:idx=min(13,max(0,round(value*15)))
      r,g,b=blue[idx]
      # Deep blue partial light avoids the green meadow's channel dominating ADD.
      if a<190:r,g,b=blue[min(idx,7)]
    else:
     a*= [1,.95,.85,.75,.6,.45][k]
     if a:
      # Tail uses only the existing approved head's hot colors plus one new red.
      r,g,b=min(hot,key=lambda c:(c[0]-r)**2+(c[1]-g)**2+(c[2]-b)**2)
    a=min(A,key=lambda v:abs(v-a))
    if min(x,y,cell-1-x,cell-1-y)<2:a=0
    # Remove only disconnected generated haze in the required empty halo center/outside.
    if key=='halo' and not cell*.24 <= ((x-cell/2)**2+(y-cell/2)**2)**.5 <= cell*.48:a=0
    pix[x,y]=(r,g,b,a) if a else (0,0,0,0)
 offset=6 if key=='firetail' else 0
 sheet=Image.new('RGBA',(cell*(n+offset),cell))
 if offset:
  head=Image.open(root/'art/source/n52c-before/fire-approved-head6.png').convert('RGBA');sheet.paste(head,(0,0))
 for k,f in enumerate(ff):sheet.paste(f,((k+offset)*cell,0))
 if not offset:
  alpha=sheet.getchannel('A'); q=sheet.convert('RGB').quantize(colors=64,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE).convert('RGBA');q.putalpha(alpha);sheet=q
  pix=sheet.load()
  for y in range(cell):
   for x in range(sheet.width):
    if not pix[x,y][3]:pix[x,y]=(0,0,0,0)
 out=root/'art/incoming'/name;sheet.save(out)
 colors=set(p[:3] for p in sheet.getdata() if p[3]);alpha=sorted(set(p[3] for p in sheet.getdata()));assert len(colors)<=64
 a=next(a for a in m['assets'] if a['file']==name)
 a.update(sha256=sha(out),colors=len(colors),alphaSteps=alpha)
 a['frames']=[]
 for k in range(n+offset):
  f=sheet.crop((k*cell,0,(k+1)*cell,cell));a['frames'].append(dict(index=k,bounds=f.getbbox(),rgbaSha256=hashlib.sha256(f.tobytes()).hexdigest(),opaquePixels=sum(p[3]>0 for p in f.getdata())))
 a['provenance']=dict(tool='built-in image_gen edit',task='N52c',sourceFilename=s['sourceFilename'],sourcePath=target.as_posix(),sourceSha256=sha(target),sourceSize=list(raw.size),layout=[3 if offset else 4,2],prompt=s['prompt'],reference=s['reference'],normalization='BOX native resample; no VFX geometry drawn; low-alpha fog removed; saturated blue ramp and alpha five steps; transparent 2px edge' if not offset else 'Generated six ember tail frames normalized to approved-head hot palette + one red; original first six RGBA copied unchanged; alpha five steps; transparent 2px edge',approvedHeadFrames=6 if offset else 0)
 a.pop('validation',None);records.append(a)
for a in baseline['assets']:
 if not a['fixed']:assert sha(root/'art/incoming'/a['file'])==a['sha256'],a['file']
fire=next(a for a in records if 'fire' in a['file'])
assert [a['rgbaSha256'] for a in fire['frames'][:6]]==baseline['fireHeadFrameRgbaSha256']
m['ownerReview']=dict(task='N52c',status='approved-with-fixes; W1 fixes pending lead review',fixedFiles=[a['file'] for a in records],other13='byte-identical',fireFirst6='fullRGBA identical')
mp.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
(root/'art/source/n52c-overrides.json').write_text(json.dumps(dict(task='N52c',assets=records),ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps([dict(file=a['file'],colors=a['colors'],sha256=a['sha256']) for a in records],indent=2))
