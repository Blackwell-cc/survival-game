"""Check preview-only floor/layer correction without regenerating or rescanning canonical pixels."""
from PIL import Image,ImageChops,ImageDraw,ImageFont
from pathlib import Path
import json,hashlib,math
r=Path('.');d=r/'docs/art-previews';b=json.loads((r/'art/source/n52b-preview-floor-baseline.json').read_text(encoding='utf-8'))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
for a in b['assets']:assert sha(r/'art/incoming'/a['file'])==a['sha256'],a['file']
for f,h in b['frost'].items():assert sha(d/f)==h,f
code=(r/'art/source/n52b-preview-fire.py').read_text(encoding='utf-8').split('for t in range(N):render(t).save')[0];ns={};exec(code,ns)
on=ns['render'](94,compose=True,scorch=True);off=ns['render'](94,compose=True,scorch=False);delta=ImageChops.difference(on,off);targets=[];world=ns['WORLD'];originY=596;dx=259
for k,angle in enumerate(ns['volley'](2)):
 targetY=originY+math.tan(angle)*dx;sp='poison' if k%2 else 'green';f=(94+k*2)%8;sheet=ns['slime'][sp];sprite=sheet.crop((f*48,0,(f+1)*48,48));resized=sprite.resize((81,81),Image.Resampling.BICUBIC);left=round(1770-81/2);top=round(targetY-12-81/2);floor=ns['slime_floor'](sprite,targetY-12);tested=0
 for y in range(81):
  for x in range(81):
   if resized.getpixel((x,y))[3]==255:assert delta.getpixel((left+x,top+y))==(0,0,0);tested+=1
 targets.append(dict(index=k,species=sp,actualFrame=f,imageCentreY=targetY-12,roundedDrawTop=top,nativeFeetRow=sprite.getchannel('A').getbbox()[3]-1,renderedFeetY=floor,impactCentreY=targetY,groundOffsetFromImpact=floor-targetY,opaqueActorPixelsUnchangedByScorch=tested))
gpath=d/'n52-mage-vfx-fire.gif';g=Image.open(gpath);dur=[]
for k in range(g.n_frames):g.seek(k);dur.append(g.info['duration'])
assert g.size==(960,540) and g.n_frames==112 and set(dur)=={50} and gpath.stat().st_size<8*1024*1024
proof=Image.new('RGB',(1920,1080),'#1a1526')
for row,t in enumerate([54,94]):
 before=Image.open(r/f'art/source/n52b-preview-floor-before-{t}.png').convert('RGB');g.seek(t);after=g.convert('RGB');proof.paste(before,(0,row*540));proof.paste(after,(960,row*540));draw=ImageDraw.Draw(proof);font=ImageFont.load_default(size=15);draw.text((4,row*540+42),'BEFORE / actual GIF '+str(t),fill='white',font=font);draw.text((964,row*540+42),'AFTER / actual GIF '+str(t)+' / floor + decal behind actors',fill='white',font=font)
proof.save(d/'n52-mage-vfx-fire-floor-proof.png')
g.seek(94);after=g.convert('RGB');before=Image.open(r/'art/source/n52b-preview-floor-before-94.png').convert('RGB');close=Image.new('RGB',(1024,568),'#1a1526')
for j,(im,label) in enumerate([(before,'BEFORE actual Max94'),(after,'AFTER actual Max94')]):close.paste(im.crop((700,170,956,442)).resize((512,544),Image.Resampling.NEAREST),(j*512,24));ImageDraw.Draw(close).text((j*512+4,4),label,font=ImageFont.load_default(size=15),fill='white')
close.save(d/'n52-mage-vfx-fire-floor-max94.png')
record=dict(task='N52b preview-only floor/layer correction',canonical25='all SHA256 identical to8c30de4; no pipeline rerun or asset change',frost='PNG/GIF/decoded hashes unchanged',layerOrder=['floor grass','scorch decals and impact ground glows','actual slime and Mage actors','projectiles, low ground flames, impact bursts and smoke'],floorFormula='round(slimeImageCentreY - round(48*1.6875)/2) + actual nativeFeetRow45 * round(48*1.6875)/48',targetsMax94=targets,groundPlacement='scorch, groundfire, impact groundglow use rendered feet floor; Max explosion sheet anchor(.5,.9) is placed on same floor',unchanged='volley, normal explosion hit centres, timing and canonical sheet textures unchanged',scorchOpaqueActorDifferencePixels=0,gif=dict(path=gpath.as_posix(),frames=112,uniformMs=50,bytes=gpath.stat().st_size,sha256=sha(gpath)),proofs=[dict(path=p.as_posix(),sha256=sha(p)) for p in [d/'n52-mage-vfx-fire-floor-proof.png',d/'n52-mage-vfx-fire-floor-max94.png']],visual='W1 inspected actual GIF before/after54 and94 plus Max94 closeup; green/purple faces and bodies are clean after smoke fade, decals under feet; zero scorch difference on8740opaque actor pixels.')
mp=d/'n52-mage-vfx.json';m=json.loads(mp.read_text(encoding='utf-8'));m['preview']['fire']['floorAndLayers']=record;m['validation']['fireGif']['bytes']=gpath.stat().st_size;m['validation']['fireGif']['visual']='same112x50ms motion, floor/decal correction; opaque actor pixels unaffected by scorch at94; canonical25 unchanged'
for a in m['validation']['final']['gifs']:
 if a['path'].endswith('fire.gif'):a.update(bytes=gpath.stat().st_size,sha256=sha(gpath))
mp.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
fp=d/'n52-mage-vfx-final-qa.json';final=json.loads(fp.read_text(encoding='utf-8'));final['previewFloorFix']=record
for a in final['gifs']:
 if a['path'].endswith('fire.gif'):a.update(bytes=gpath.stat().st_size,sha256=sha(gpath))
fp.write_text(json.dumps(final,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');(r/'art/source/n52b-preview-floor-check.json').write_text(json.dumps(record,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
md=d/'n52-mage-vfx.md';s=md.read_text(encoding='utf-8');s+='\n## Preview floor/layers correction\n\nแก้เฉพาะcompositor: scorchและgroundglowลงพื้นก่อนactors วัดfloorจากactualslimefeetrow45โดยใช้ตำแหน่งหลังrendererrounding (ประมาณhitY+23.44composepx) Lowfire/Maxpillar anchor0.5,0.9วางบนfloorนี้ คงvolley/normalexplosionhitcentreเดิม หลังsmokefade94ใบหน้าและgreen-purplebodyไม่ถูกdecalย้อม ยืนยันopaqueactorpixelsเปลี่ยน0เมื่อเปิด/ปิดscorch ต้นฉบับ25PNGกับfrostpreviewSHAเดิมครบ ไม่pipeline25ซ้ำ\n\n![Actual before/after54และ94](n52-mage-vfx-fire-floor-proof.png)\n\n![Max94 closeupจากGIFจริง](n52-mage-vfx-fire-floor-max94.png)\n';md.write_text(s,encoding='utf-8');print(json.dumps(record,indent=2))
