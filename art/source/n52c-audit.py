"""Verify N52c invariants independently from normalization."""
from PIL import Image
from pathlib import Path
import json,hashlib
r=Path('.');baseline=json.loads((r/'art/source/n52c-baseline.json').read_text(encoding='utf-8'));mp=r/'docs/art-previews/n52-mage-vfx.json';m=json.loads(mp.read_text(encoding='utf-8'))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
other=[];fixed=[]
for a in baseline['assets']:
 p=r/'art/incoming'/a['file']
 if not a['fixed']:assert sha(p)==a['sha256'];other.append(dict(file=a['file'],sha256=sha(p)))
 else:
  s=next(x for x in m['assets'] if x['file']==a['file']);im=Image.open(p).convert('RGBA');c=s['cell'];tail=[]
  if 'fire' in a['file']:
   head=[hashlib.sha256(im.crop((k*c,0,(k+1)*c,c)).tobytes()).hexdigest() for k in range(6)];assert head==baseline['fireHeadFrameRgbaSha256']
   for k in range(6,12):
    f=im.crop((k*c,0,(k+1)*c,c));pixels=[p for p in f.getdata() if p[3]];assert all(p[0]>=230 and (p[1]>p[2]*1.45 or min(p[:3])>195) for p in pixels)
    tail.append(dict(index=k,visiblePixels=len(pixels),alphaEnergy=sum(p[3] for p in pixels),colors=sorted(set(p[:3] for p in pixels))))
   assert all(tail[k]['alphaEnergy']>tail[k+1]['alphaEnergy'] for k in range(5))
  if 'halo' in a['file'] or 'aura' in a['file']:
   for k in range(8):
    f=im.crop((k*c,0,(k+1)*c,c));pix=f.load();assert not any(pix[x,y][3] for y in range(c) for x in range(c) if ((x-c/2)**2+(y-c/2)**2)**.5<c*.18)
  fixed.append(dict(file=a['file'],sha256=sha(p),colors=s['colors'],alphaSteps=s['alphaSteps'],frames=s['frames'],provenance=s['provenance'],tail=tail))
proofs=[dict(path=p.as_posix(),sha256=sha(p)) for p in sorted((r/'docs/art-previews').glob('n52-mage-vfx-n52c-*.png'))]
g=Image.open(r/'docs/art-previews/n52-mage-vfx-frost.gif');duration=[]
for k in range(g.n_frames):g.seek(k);duration.append(g.info['duration'])
assert g.n_frames==96 and set(duration)=={50}
deleted=['n52-mage-vfx-'+s+'.png' for s in ['frost-gameview','frost-atlas','fire-gameview','fire-atlas','fire']]
assert all(not (r/'docs/art-previews'/n).exists() for n in deleted)
report=dict(task='N52c',baseline=baseline['publishedBaseline'],review='owner approved sixteen with fixes; this three-file correction awaits lead review',fixed=fixed,other13ByteIdentical=other,fireFirst6FullRgbaIdentical=True,proofs=proofs,deletedRound1Previews=deleted,fireG4Checkpoint='6dc3383165d2a557822c9b82e865928b6f1845b8 retained; not published here',gif=dict(path='docs/art-previews/n52-mage-vfx-frost.gif',frames=g.n_frames,uniformMs=50,sha256=sha(r/'docs/art-previews/n52-mage-vfx-frost.gif')),visual='W1 opened every fixed frame on real meadow and dark ground under NORMAL and ADD, then actual decoded frost GIF; blue wisps and clear halo middle, bright ember tail; Mage/slimes readable')
m['validation']['visual']=report['visual']+'; N52c correction awaits lead review'
m['ownerReview']=dict(task='N52c',status=report['review'],fixedFiles=[a['file'] for a in fixed],other13='byte-identical',fireFirst6='fullRGBA identical',proof='docs/art-previews/n52-mage-vfx-n52c.json')
mp.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
mainmd=r/'docs/art-previews/n52-mage-vfx.md'
text=mainmd.read_text(encoding='utf-8')
text=text.replace('ไม่อ้างintegrationหรือเจ้าของผ่านแล้ว','ไม่อ้างintegration; เจ้าของผ่าน16พร้อมให้แก้3ไฟล์ตามN52c การแก้รอบนี้รอหัวหน้าตรวจ')
if '## N52c' not in text:text+='\n## N52c\n\nแก้เฉพาะhalo/aura/fireburstตามowner approved-with-fixes ดู[ภาพเทียบทุกเฟรมและผลตรวจ](n52-mage-vfx-n52c.md) อีก13PNG byteเดิมและfire6เฟรมแรก fullRGBAเดิม ชุดไฟG4เก็บcheckpointไว้ยังไม่เผยแพร่\n'
mainmd.write_text(text,encoding='utf-8')
(r/'docs/art-previews/n52-mage-vfx-n52c.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
md='''# N52c — แก้แสงน้ำแข็งและท้ายประกายไฟ

เจ้าของผ่าน frost/cast16 พร้อมให้แก้3ไฟล์นี้ งานนี้ส่งให้หัวหน้าตรวจแก้ก่อนปล่อยชุดไฟ ไม่อ้างนำเข้าเกมแล้ว

| ไฟล์ | สิ่งที่แก้ |
|---|---|
| fx_frost_halo_max_8f.png | เก็บวง/spokes/จุดทอง ล้างหมอกกว้างทั้งกลางและนอก เหลือเส้นwispsน้ำเงินเกาะวง |
| fx_frost_aura_8f.png | wispsและtwinklesน้ำเงิน9โทน กลางโปร่ง ไม่มีแผ่นเทา |
| fx_cast_burst_fire_12f.png | first6เฟรม fullRGBAเดิมเป๊ะ tail6เป็นประกายขาวเหลือง→ส้ม→แดงที่หด/จาง ไม่มีคราบเบจ/น้ำตาลหรือควัน |

ทุกsheetเริ่มจาก built-in image_gen edit แต่ละภาพมีเฟรมตรงกัน เก็บ raw/prompts/layout/sourcehash ใน art/source/n52c-* สคริปต์ทำเพียงresample/normalize/ramp/alpha และลบhazeในพื้นที่ที่ต้องโปร่ง ไม่สร้างbodyFXจากpolygon

ภาพ proof แสดงทุกเฟรม ก่อน/หลังบน #1a1526 และ tile_grass_a.png จริง ทั้ง NORMAL และ ADD ดูไฟล์ลงท้าย -proof.png; ภาพ -after.png รวมทุกเฟรมหลังแก้เพื่อดูต่อเนื่อง

![Halo ทุกเฟรม](n52-mage-vfx-n52c-frost_halo_max_8f-after.png)

![Aura ทุกเฟรม](n52-mage-vfx-n52c-frost_aura_8f-after.png)

![Fireburst ทุกเฟรม](n52-mage-vfx-n52c-cast_burst_fire_12f-after.png)

![Actual frost GIF](n52-mage-vfx-frost.gif)

![Decoded actual GIF](n52-mage-vfx-frost-decoded.png)

ตรวจ COPY16/16, fullRGBA/hash, RGB≤64, alpha0/64/128/192/255, margin2, frameuniqueครบ อีก13PNG byteเหมือนbaseline; first6fireRGBAตรงทุกpixel Tail alphaenergyลดทุกเฟรม กลางวงและaura alpha0

GIF96เฟรม×50ms ขนาด960×540 compose1920×1080 world1.6875 / HD.84375 / export.5 ใช้Mage128เฟรมแรกและslimeจริง ไม่ย่อMaxเฉพาะตัว ไม่มีแผ่นหมอกเขียวบังMage

ลบpreviewรอบแรก5ไฟล์ตามPartA2fix ไม่แก้registry/coord/runtime G4ไฟ5ไฟล์เดิมยังเก็บครบในcheckpoint6dc3383และscratch หัวหน้าตรวจผ่านล่วงหน้าแล้วแต่ยังไม่เผยแพร่ หลังfixนี้ผ่านค่อยนำ5ไฟล์ SHAเดิมกลับและสร้างpreviewใหม่ด้วยfireburstที่แก้แล้ว
'''
(r/'docs/art-previews/n52-mage-vfx-n52c.md').write_text(md,encoding='utf-8')
print(json.dumps(dict(fixed=len(fixed),unchanged=len(other),fireFirst6=True,proofs=len(proofs),tailEnergy=[x['alphaEnergy'] for x in next(a for a in fixed if a['tail'])['tail']],gifBytes=(r/'docs/art-previews/n52-mage-vfx-frost.gif').stat().st_size),indent=2))
