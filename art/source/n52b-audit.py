"""Independent per-pixel checks for N52b handoff; does not generate assets."""
from PIL import Image, ImageChops, ImageStat
import pathlib, hashlib, json, sys
root=pathlib.Path('.');mp=root/'docs/art-previews/n52-mage-vfx.json';m=json.loads(mp.read_text(encoding='utf-8'))
scratch=root/(sys.argv[1] if len(sys.argv)>1 else 'art/.scratch/n52b/g1')
total=0
replacement_path=root/'art/source/n52b-replacements.json'
replacement=json.loads(replacement_path.read_text(encoding='utf-8')) if replacement_path.exists() else None
if replacement:
    removed=replacement['frostCastLegacyRemoved']+replacement.get('fireLegacyRemoved',[])
    for a in removed:assert not (root/'art/incoming'/a['file']).exists()
    for a in replacement['unrelatedFxPreserved']:assert hashlib.sha256((root/'art/incoming'/a['file']).read_bytes()).hexdigest()==a['sha256']
    m['replacement']=dict(record='art/source/n52b-replacements.json',oldFrostCastRemoved=len(replacement['frostCastLegacyRemoved']),oldFireRemoved=len(replacement.get('fireLegacyRemoved',[])),unrelatedFxPreserved=len(replacement['unrelatedFxPreserved']))
for a in m['assets']:
    p=root/a['path'];im=Image.open(p).convert('RGBA');op=scratch/a['file']
    if not op.exists():op=sorted((root/'art/.scratch/n52b').glob('g*/'+a['file']))[-1]
    out=Image.open(op).convert('RGBA')
    assert im.size==tuple(a['size'])==(a['cell']*a['frameCount'],a['cell'])
    assert im.tobytes()==out.tobytes() and p.read_bytes()==op.read_bytes()
    assert hashlib.sha256(p.read_bytes()).hexdigest()==a['sha256']
    colors=set();alpha=set();pix=im.load();c=a['cell'];frames=[]
    for k in range(a['frameCount']):
        f=im.crop((k*c,0,(k+1)*c,c));frames.append(f)
        assert hashlib.sha256(f.tobytes()).hexdigest()==a['frames'][k]['rgbaSha256']
        for y in range(c):
            for x in range(c):
                v=pix[k*c+x,y];alpha.add(v[3]);total+=1
                if v[3]:colors.add(v[:3]);assert min(x,y,c-1-x,c-1-y)>=2
    assert len(colors)==a['colors']<=64 and alpha==set(a['alphaSteps'])<=set([0,64,128,192,255])
    assert alpha.intersection([64,128,192]),a['file']+' missing partial alpha'
    assert len(set(f.tobytes() for f in frames))==len(frames)
    loop={}
    if len(frames)>1:
        diffs=[]
        for i,f in enumerate(frames):
            d=ImageChops.difference(f,frames[(i+1)%len(frames)]);diffs.append(round(sum(ImageStat.Stat(d).mean)/4,4))
        loop=dict(pairMeanAbsoluteRGBA=diffs,wrapMeanAbsoluteRGBA=diffs[-1],medianStep=sorted(diffs)[len(diffs)//2])
    a['validation']=dict(pipeline='COPY valid sheet; full binary+RGBA identical',uniqueFrames=len(frames),borderClear=2,visibleColors=len(colors),alphaSteps=sorted(alpha),hash='verified',loop=loop)
gif=root/'docs/art-previews/n52-mage-vfx-frost.gif'
g=Image.open(gif);durations=[]
for i in range(g.n_frames):g.seek(i);durations.append(g.info['duration'])
assert g.size==(960,540) and gif.stat().st_size<=8*1024*1024 and len(set(durations))==1
m['validation']=dict(sheets=len(m['assets']),nativeRgbaPixels=total,pipeline='all COPY unchanged / binary and RGBA identical',alpha='0/64/128/192/255 preserved',colors='<=64 visible RGB/file',frames='every actual frame unique',border='>=2 transparent pixels every cell edge',visual='W1 inspected native1x atlas and actual GIF-decoded frames'+str(m['preview']['decodedFrames'])+'; pending lead and owner style review',gif=dict(frames=g.n_frames,uniformMs=durations[0],size=list(g.size),bytes=gif.stat().st_size))
if m['preview'].get('fire'):
    fg=Image.open(root/'docs/art-previews/n52-mage-vfx-fire.gif');fd=[]
    for i in range(fg.n_frames):fg.seek(i);fd.append(fg.info['duration'])
    assert fg.size==(960,540) and len(set(fd))==1 and (root/'docs/art-previews/n52-mage-vfx-fire.gif').stat().st_size<=8*1024*1024
    m['validation']['fireGif']=dict(frames=fg.n_frames,uniformMs=fd[0],bytes=(root/'docs/art-previews/n52-mage-vfx-fire.gif').stat().st_size,visual='W1 inspected native fire atlas and actual GIF-decoded phases charge/release/flight/dome/pillar/ring/smoke/clear, no matte square or solid smoke rock')
mp.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
lines=['# N52b — เอฟเฟกต์จอมเวทรอบ2','',f"ส่งแล้ว {len(m['assets'])}/25 PNG: รายการตามตารางด้านล่าง สร้างทุกแผ่นด้วย built-in image_gen เฟรมอยู่ในภาพเดียวกัน จากนั้น crop ลง native cell / packแถวเดียว / quantizeไม่เกิน64RGB / snapalpha0,64,128,192,255. ไม่มีการสร้างตัวผลึก ไฟ หรือควันจากpolygonในสคริปต์",'','![Native atlasและMax gameview](n52-mage-vfx-frost.png)','','![GIFโคจร3ระดับ](n52-mage-vfx-frost.gif)','','![เฟรมที่decodeจากGIFจริง](n52-mage-vfx-frost-decoded.png)','','| ไฟล์ | cell×เฟรม | RGB | kind | peak |','|---|---:|---:|---|---:|']
for a in m['assets']:lines.append(f"| `{a['file']}` | {a['cell']}×{a['frameCount']} | {a['colors']} | {a['kind']} | {a['peakFrame']} |")
phase='GIFแสดงโคจรจริง3/6/8+10ชิ้น วงนอกหมุนสวน ใช้เฉพาะtextureที่สร้างจริงตามจำนวนส่ง ยังไม่ใช้ภาพวาดสคริปต์ปลอมแทนชิ้นที่ไม่มา'
if len(m['assets'])==11:phase+='; orb/burst/trailมาแล้ว ยังเหลือhalo/summon/shatter/freeze/sparkleอีก5ให้ครบfrost/cast16'
if len(m['assets'])>=16:phase+='; frost/castครบ16: ชาร์จ0–7 ปล่อย8–19 summon12–23 โคจร20–87 พุ่งชน48/54 แตก12เฟรม และMaxแช่แข็ง2ตัว ยังไม่อ้างfire9ครบจนส่งครบ25'
lines+=['','## ขอบเขตที่ส่ง','',phase,'', 'ประกอบภาพ1920×1080ด้วยworld1.6875 / HD0.84375เท่ากันทุกpanel แล้วexport0.5เป็น960×540แบบsmooth. Mageจากcanonical128เฟรมแรก, slimeจริง48. ADDแสงตามalpha ไม่ใส่darkoutlineแสง. Radiusworld60/75/Maxวงใน68วงนอก95. Atlasแสดงชิ้นnative1×บน#1a1526.','', 'ตรวจpipelineCOPYและfullRGBA/hashครบ, border2px, frameunique, alpha5steps, RGBไม่เกิน64. ตรวจภาพatlasและdecodedGIFหลายเฟรมแล้ว ส่งให้หัวหน้าตรวจstyleต่อ','', 'คิวเดิมเขียน30ไฟล์ แต่ตารางA2ระบุชื่อPNGจริง25 (frost/cast16 +fire9); Claudeแก้หัวคิวเป็น25ในea082ccแล้ว จึงจบข้อคลาดเคลื่อนโดยไม่สร้างเพิ่ม5เอง','', 'เรฟภายนอก6ภาพที่ระบุเปิดดูอ่านอย่างเดียวเพื่อจังหวะ/พลัง/คุณภาพ ไม่trace/copy/commit/ส่งเข้าimage_gen และไม่เปิดlategame-density. Provenance/sourcehash/prompt/layoutและnormalizationของแต่ละไฟล์อยู่JSON. ไม่อ้างintegrationหรือเจ้าของผ่านแล้ว','',f"หลักฐานชุดนี้: {total} nativeRGBApixels / GIF{g.n_frames}framesที่{durations[0]}msเท่ากัน / {gif.stat().st_size}bytes (<8MB)"]
if replacement:lines+=['',f"ลบN52รอบ1แล้ว: frost/cast{len(replacement['frostCastLegacyRemoved'])}ไฟล์ +fire{len(replacement.get('fireLegacyRemoved',[]))}ไฟล์; รายชื่อ/hashเดิมในart/source/n52b-replacements.json เก็บอดีตในGit ไม่แตะFXงานอื่น7ไฟล์ที่ตรวจhashซ้ำ"]
if m['preview'].get('timeline'):lines+=['','![ถอดGIFจริง: พุ่งชน แตก และแช่แข็ง2ตัว](n52-mage-vfx-frost-hits-decoded.png)']
if m['preview'].get('fire'):lines+=['','![ชุดไฟnative1xและMax gameframe](n52-mage-vfx-fire.png)','','![GIFไฟ: ชาร์จ ปล่อย ยิง1/3/5 ระเบิด และควันลอยจาง](n52-mage-vfx-fire.gif)','','![เฟรมที่ถอดจากGIFไฟจริง](n52-mage-vfx-fire-decoded.png)','','ไฟ: ทุกbody/flame/smokeสร้างด้วยimage_genทั้งsheet ไม่มีpolygonfire/smokeในsource. วาดnormalalphaพร้อมlightADDเฉพาะtexturelight. สีควันอุ่นและalphaไม่เกิน192; phaseท้ายมีalphaEnvelopeเพื่อไม่ให้เทาเป็นก้อนค้าง. Maxระเบิดใช้จุดฐานที่0.5/0.9ของภาพในpreview เพราะร่างgenเป็นdome/pillar/ringตั้งบนฐานเดียวกัน;normalburstใช้centre0.5/0.5. รายละเอียดเวลาจริง/volleyและscaleอยู่JSON.']
(root/'docs/art-previews/n52-mage-vfx.md').write_text('\n'.join(lines)+'\n',encoding='utf-8')
print(json.dumps(m['validation'],indent=2))
