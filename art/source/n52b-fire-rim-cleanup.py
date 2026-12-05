"""RGB/alpha cleanup of image_gen's existing first-three halo pixels; all flare geometry unchanged."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import json,hashlib,shutil
r=Path('.');out=r/'art/incoming/fx_cast_burst_fire_12f.png';before=r/'art/source/n52b-fire-rim-before.png'
if not before.exists():shutil.copy2(out,before)
sheet=Image.open(before).convert('RGBA');original=sheet.copy();pix=sheet.load();counts=[]
warm=[(239,59,18),(255,100,12),(249,121,51),(252,156,64),(252,165,63)]
for k in range(3):
 count=0
 for y in range(192):
  for x in range(192):
   red,g,b,a=pix[k*192+x,y]
   # Only existing beige/brown halo tones; preserve the approved white/yellow flare, rays and hot ring.
   if a in (64,128,192) and red>=210 and b>=90 and min(red,g,b)<195 and g-b<100:
    red,g,b=(252,156,64);count+=1
    pix[k*192+x,y]=(red,g,b,a)
 counts.append(count)
for k in range(3,12):assert sheet.crop((k*192,0,(k+1)*192,192)).tobytes()==original.crop((k*192,0,(k+1)*192,192)).tobytes()
sheet.save(out)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
mp=r/'docs/art-previews/n52-mage-vfx.json';m=json.loads(mp.read_text(encoding='utf-8'));a=next(a for a in m['assets'] if a['file']==out.name);a['sha256']=sha(out);a['colors']=len(set(p[:3] for p in sheet.getdata() if p[3]));a['alphaSteps']=sorted(set(p[3] for p in sheet.getdata()));assert a['colors']<=64
for k in range(12):
 f=sheet.crop((k*192,0,(k+1)*192,192));a['frames'][k]=dict(index=k,bounds=f.getbbox(),rgbaSha256=hashlib.sha256(f.tobytes()).hexdigest(),opaquePixels=sum(p[3]>0 for p in f.getdata()))
record=dict(task='N52b final rim cleanup per Claude16e6bee',sourcePath=before.as_posix(),sourceSha256=sha(before),outputSha256=sha(out),changedFrameIndices=[0,1,2],changedPixelsByFrame=counts,frames4to12='fullRGBA byte-identical to R2c527f965',geometry='existing pixel support, alpha and flare/ray/ring positions unchanged; only brown partial-alpha halo RGB changed',colorRule='existing beige/brown RGB only at alpha64/128/192 mapped to existing warmorange252,156,64; opaque255 flare/core/ray pixels unchanged; no new pixels',warmRamp=[(252,156,64)],alphaRule='original alpha0/64/128/192/255 retained exactly, halo fades through its existing64/128/192 steps',first3RgbaBefore=[hashlib.sha256(original.crop((k*192,0,(k+1)*192,192)).tobytes()).hexdigest() for k in range(3)],first3RgbaAfter=[f['rgbaSha256'] for f in a['frames'][:3]])
a['provenance']['first3RimCleanup']=record;a['provenance']['approvedHeadFrames']=0;a.pop('validation',None)
ov=r/'art/source/n52c-overrides.json';v=json.loads(ov.read_text(encoding='utf-8'));v['assets']=[a if x['file']==a['file'] else x for x in v['assets']];ov.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');mp.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
(r/'art/source/n52b-fire-rim-cleanup.json').write_text(json.dumps(record,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
tile=Image.open('public/assets/tile_grass_a.png').convert('RGB');proof=Image.new('RGB',(1152,4*408),'#1a1526');d=ImageDraw.Draw(proof)
for row,(grass,label) in enumerate([(False,'BEFORE / DARK NORMAL'),(False,'AFTER / DARK NORMAL'),(True,'BEFORE / GRASS NORMAL'),(True,'AFTER / GRASS NORMAL')]):
 y=row*408;d.text((5,y+3),label+' / 2x NEAREST',font=ImageFont.load_default(size=15),fill='white')
 for k in range(3):
  f=(original if row%2==0 else sheet).crop((k*192,0,(k+1)*192,192));bg=Image.new('RGB',(192,192),'#1a1526')
  if grass:
   for yy in range(0,192,tile.height):
    for xx in range(0,192,tile.width):bg.paste(tile,(xx,yy))
  bg.paste(f,(0,0),f);proof.paste(bg.resize((384,384),Image.Resampling.NEAREST),(k*384,y+24))
proof.save(r/'docs/art-previews/n52-mage-vfx-fire-rim-proof.png');print(json.dumps(record,indent=2))
