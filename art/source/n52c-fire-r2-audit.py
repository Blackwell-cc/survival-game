"""Independent pixels, continuity and actual-GIF checks for fire burst R2."""
from PIL import Image
from pathlib import Path
import hashlib,json,statistics,math
r=Path('.');mp=r/'docs/art-previews/n52-mage-vfx.json';m=json.loads(mp.read_text(encoding='utf-8'));b=json.loads((r/'art/source/n52c-fire-r2-baseline.json').read_text(encoding='utf-8'));a=next(a for a in m['assets'] if a['file']=='fx_cast_burst_fire_12f.png');p=r/a['path'];im=Image.open(p).convert('RGBA')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
unchanged=[]
for other in b['assets']:
 if not other['fixed']:assert sha(r/'art/incoming'/other['file'])==other['sha256'];unchanged.append(other)
assert len(unchanged)==15
assert [hashlib.sha256(im.crop((k*192,0,(k+1)*192,192)).tobytes()).hexdigest() for k in range(3)]==b['first3Rgba']
assert p.read_bytes()==(r/'art/.scratch/n52b/n52c-fire-r2'/a['file']).read_bytes()
colors=set(p[:3] for p in im.getdata() if p[3]);assert len(colors)==a['colors']==64
assert set(p[3] for p in im.getdata())=={0,64,128,192,255}
for k in range(3,12):
 f=im.crop((k*192,0,(k+1)*192,192));assert all(red>=196 and (g>blue*1.45 or min(red,g,blue)>195) for red,g,blue,alpha in f.getdata() if alpha),'non-hot color'
tail=[]
for k in range(8,12):
 f=im.crop((k*192,0,(k+1)*192,192));pix=f.load();todo={(x,y) for y in range(192) for x in range(192) if pix[x,y][3]};groups=[]
 while todo:
  seed=todo.pop();stack=[seed];group=[seed]
  while stack:
   x,y=stack.pop()
   for dx,dy in [(-1,-1),(-1,0),(-1,1),(0,-1),(0,1),(1,-1),(1,0),(1,1)]:
    q=(x+dx,y+dy)
    if q in todo:todo.remove(q);stack.append(q);group.append(q)
  box=[min(x for x,y in group),min(y for x,y in group),max(x for x,y in group)+1,max(y for x,y in group)+1];w=box[2]-box[0];h=box[3]-box[1];white=sum(pix[x,y][:3]==(252,248,203) for x,y in group)
  assert 2<=w<=4 and 2<=h<=4 and white>=1
  groups.append(dict(bounds=box,size=[w,h],whiteYellowCorePixels=white))
 mapping=next(f for f in a['provenance']['emberNormalization'] if f['index']==k);assert len(groups)==len(mapping['components'])
 tail.append(dict(index=k,componentCount=len(groups),components=groups,alphaEnergy=sum(p[3] for p in f.getdata()),medianRadius=statistics.median(math.dist(c['nativeCentre'],(96,96)) for c in mapping['components'])))
assert all(tail[k]['alphaEnergy']>tail[k+1]['alphaEnergy'] and tail[k]['medianRadius']<tail[k+1]['medianRadius'] for k in range(3))
gif=r/'docs/art-previews/n52-mage-vfx-fire-r2-burst.gif';g=Image.open(gif);dur=[]
for k in range(g.n_frames):g.seek(k);dur.append(g.info['duration'])
assert g.size==(960,540) and g.n_frames==36 and set(dur)=={50} and gif.stat().st_size<8*1024*1024
report=dict(task='N52c-FIRE-R2',baseline=b['baseline'],asset=a,other15ByteIdentical=unchanged,first3RgbaIdentical=True,tailNativeCheck=tail,blend=a['blend'],sourcePolicy='image_gen authored every body; cleanup only extracts/resamples its ember textures preserving authored centres and source trajectories, normalizes hot RGB and alpha; raw->component mapping includes exact scale, color/alpha rules and source texture hash; no new geometry drawn',gif=dict(path=gif.as_posix(),sha256=sha(gif),frames=g.n_frames,uniformMs=50,sourceFrameDurationMs=100,bytes=gif.stat().st_size),proofs=[dict(path=x.as_posix(),sha256=sha(x)) for x in sorted((r/'docs/art-previews').glob('n52-mage-vfx-fire-r2-*.png'))],visual='W1 inspected all12 NORMAL frames on actualgrass and dark; source6->7curvedarcfragments and actual decodedGIF6/7/9/10/11/12 visible; tail2-4px white-yellowcore per ember, outward median radius and alpha fade verified; no wash in4-6, hero/slimes readable',status='pending lead review; no runtime integration claimed',checkpoint='G4e78415c retains all5canonical/raw/preview and is not published or regenerated here')
(r/'docs/art-previews/n52-mage-vfx-fire-r2.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
m['ownerReview']=dict(task='N52c-FIRE-R2',status='halo+aura approved unchanged; this one-file fireburst correction awaiting lead review',other15='byte-identical',fireFirst3='fullRGBA identical',frame4to6='grey-brown wash removed; review49dd790 authorizes replacing these previously preserved frames',frame7='source arcs tear into large curved hot fragments',frame9to12='2-4px hotcore embers move outward and fade through alpha',blend=a['blend'],proof='docs/art-previews/n52-mage-vfx-fire-r2.json');mp.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
m['validation']['visual']=report['visual']+'; frost set owner-approved with corrections, this fireburst R2 correction pending lead review'
mp.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
md='''# N52c FIRE R2 — แก้แสงวาบไฟอีกหนึ่งไฟล์

แก้เฉพาะ fx_cast_burst_fire_12f.png ตามClaude review49dd790 หลังhalo+auraผ่านแล้ว อีก15canonical byteเดิมทั้งหมด และfirst3เฟรม fullRGBAเดิมเป๊ะ

- เฟรม4–6 เก็บarcs/rays/ring ล้างgrey-brownwash เห็นหญ้าทะลุช่องว่าง
- เฟรม7 arcsฉีกเป็นชิ้นโค้งใหญ่ ต่อจากเฟรม6 ก่อนแยกออกใน8
- เฟรม9–12 ถ่านไฟ2–4nativepx ทุกก้อนมีwhite-yellowcoreและorange-rededge ตำแหน่งจากimage_genเดิม ระยะกลาง53.42→55.73→60.66→63.30px เคลื่อนออกและfadeด้วยalpha ไม่ย่อเป็น1px ไม่หายหมดก่อน12

Builtin image_genสร้างทั้ง12เฟรมในภาพเดียว4×3; ใช้first3อนุมัติเดิมแยกเก็บ exact จากนั้นcleanup4–8และnormalizeเฉพาะtextureแต่ละemberที่AIวาดใน9–12ลง2–4px คงศูนย์กลาง/trajectoryเดิม เก็บraw→componentbounds/scale/RGB/alpha/hashในJSON ไม่วาดbody/particlegeometryใหม่ ลองimage_genแก้tailเพิ่มสองครั้งไม่ตรงจึงdiscardพร้อมpromptแยกไว้ ไม่ใช้draftเหล่านั้น

BodyวาดNORMAL แยกADDเฉพาะwhite-yellow coreกลางr24pxที่28%alpha ไม่ADDทั้งorangebody น้ำแข็งยังใช้ADDเดิม

![ทุกเฟรมก่อนหลังบนgrassและdarkNORMAL](n52-mage-vfx-fire-r2-proof.png)

![ถ่านไฟจริง2–4px แสดงnearest2x](n52-mage-vfx-fire-r2-embers-2x.png)

![Actual motion: NORMAL body plus separate coreADD](n52-mage-vfx-fire-r2-burst.gif)

![ถอดGIFจริง6/7/9/10/11/12](n52-mage-vfx-fire-r2-decoded.png)

GIF36เฟรม×50ms แต่ละsourceframeแสดง100ms compose1920×1080→960×540 world1.6875/HD.84375/export.5 ใช้Mage128และslimeจริง แสดงNORMALnative1xทั้งdark/grassและgameviewแยกcoreADD ให้หัวหน้าตรวจtransition

COPY16/16 fullRGBA/hash/64RGB/alpha5steps/margin2/ทุกframeuniqueผ่าน อีก15PNGไม่เปลี่ยน เปลี่ยนเพียงไฟล์fireburstตามโจทย์ ไม่แก้registry/coord/runtime G4e78415cเก็บครบและยังไม่publish หลังR2ผ่านค่อยรับ5PNG SHAเดิมกลับและทำG5ใหม่4ต่อ
'''
(r/'docs/art-previews/n52-mage-vfx-fire-r2.md').write_text(md,encoding='utf-8')
main=r/'docs/art-previews/n52-mage-vfx.md';s=main.read_text(encoding='utf-8');s=s.replace('ไม่อ้างintegrationหรือเจ้าของผ่านแล้ว','ไม่อ้างintegration; เจ้าของผ่านfrost16พร้อมแก้ตามN52c halo+auraผ่านแล้ว เหลือfireburstR2ส่งหัวหน้าตรวจ')
if '## N52c FIRE R2' not in s:s+='\n## N52c FIRE R2\n\n[แก้หนึ่งไฟล์ตามreview49dd790](n52-mage-vfx-fire-r2.md): NORMALbody+separatecoreADD, ล้างwash4–6, เชื่อมarcแตก7, ถ่านไฟ2–4px9–12เคลื่อนออกและfade. first3RGBAและother15PNGเดิมเป๊ะ รวมhalo+auraที่ผ่านแล้ว. รอหัวหน้าตรวจการแก้เฉพาะไฟล์นี้ ชุดไฟG4ยังเก็บcheckpointไม่publish\n'
main.write_text(s,encoding='utf-8')
print(json.dumps(dict(file=a['file'],sha256=sha(p),other15=True,first3=True,tail=[dict(index=t['index']+1,components=t['componentCount'],alphaEnergy=t['alphaEnergy'],radius=t['medianRadius']) for t in tail],gifBytes=gif.stat().st_size),indent=2))
