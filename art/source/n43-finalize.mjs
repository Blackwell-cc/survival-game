// Verify all N43 source/output RGBA and write final handoff; run after each group's art pipeline.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const codec=fs.readFileSync('tools/pixelate.mjs','utf8').replace(/main\(\); \/\/ last[^\n]*/,'export {readPng};');
const {readPng}=await import('data:text/javascript;base64,'+Buffer.from(codec).toString('base64'));
const p='docs/art-previews/n43-stage-kit.json',m=JSON.parse(fs.readFileSync(p,'utf8'));
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
assert.equal(m.assets.length,24);let pixels=0;
for(const a of m.assets){
 const group=a.order<=6?1:a.order>=14&&a.order<=19?3:a.order>=20&&a.order<=23?4:2;
 const src=readPng('art/incoming/'+a.file),out=readPng('scratch/n43-g'+group+'/'+a.file);
 assert.equal(sha('art/incoming/'+a.file),a.sha256);assert.equal(out.width,a.grid[0]);assert.equal(out.height,a.grid[1]);
 for(let y=0;y<src.height;y++)for(let x=0;x<src.width;x++){const i=(y*src.width+x)*4,j=(Math.floor(y/a.scale)*out.width+Math.floor(x/a.scale))*4;for(let c=0;c<4;c++)assert.equal(src.rgba[i+c],out.rgba[j+c]);pixels++;}
 if(a.feet)assert.equal(out.rgba[(a.feet[1]*out.width+a.feet[0])*4+3],255);
 a.pipeline='passed exact x'+a.scale+' ->'+a.grid.join('x')+'; every source RGBA pixel equals corresponding output pixel';
}
const spec=fs.readFileSync('art/prompts/52-stage-environment-kit.md','utf8').split('## Part B')[1].split('## Placement guide')[0];
const expected=[...spec.matchAll(/`((?:tile|prop)_[a-z0-9_]+\.png)`/g)].map(x=>x[1]);assert.equal(new Set(expected).size,24);assert.deepEqual([...m.assets.map(a=>a.file)].sort(),expected.sort());
const mock=readPng('docs/art-previews/n43-stage-mushroom-mockup.png');assert.equal(mock.width,1920);assert.equal(mock.height,1080);
const asm=JSON.parse(fs.readFileSync('docs/art-previews/n43-mockup-assembly.json','utf8'));assert.equal(sha('docs/art-previews/n43-stage-mushroom-mockup.png'),asm.outputSha256);
for(const[f,h]of Object.entries(asm.referenceHashes))assert.equal(sha(f),h);
Object.assign(m,{status:'art complete; owner mockup review pending',delivered:24,ownerReview:'pending mockup',integrated:false,selected:false,treelinePlacement:{horizontalStride:200,paintedOverlap:40,sideStride:50,sideAnchorX:-50,backRingOffset:28,backTint:.78,reason:'Side ends have less vertical canopy coverage: 50px stride avoids holes; all border standing art draws above road'},preview:'docs/art-previews/n43-stage-kit-sheet.png',mockup:'docs/art-previews/n43-stage-mushroom-mockup.png',assembly:'docs/art-previews/n43-mockup-assembly.json',validation:{pipeline:'24/24 passed in four groups',fullSourceRgbaPixels:pixels,coverage:'exact24 filenames match prompt52 PartB',colors:'1–30 opaque RGB colors per file',alpha:'binary0/255; invisible RGB zero',groundMaxLuminance:Math.max(...m.assets.filter(a=>['patch','road','decal'].includes(a.kind)).map(a=>a.maxLuminance)),groundLimit:.33,expDimLightLuminance:.3608,visual:'2x cream sheet, native1x forest and same-feet Warrior scale check, road naive-vs-2pass, final1920x1080 same-actor comparison inspected',offspec:[]}});
fs.writeFileSync(p,JSON.stringify(m,null,2)+'\n');
const table=m.assets.map(a=>'| `'+a.file+'` | '+a.grid.join('×')+' / ×'+a.scale+' | '+a.colors+' | '+(a.feet?a.feet.join(','):'—')+' |').join('\n');
fs.writeFileSync('docs/art-previews/n43-stage-kit.md',`# N43 — ชุดฉากป่าเห็ด

2026-12-05 · ผู้รับ W3 · **ภาพครบ24/24**: patch6 ถนน3 decal4 prop10 ลำแสง1 · สร้างหลัง N42 ส่งครบแล้วตาม prompt52 ภาคB · รอเจ้าของดูภาพจำลองและรอแชตโค้ดนำเข้า

![ชิ้นส่วนทุกชิ้นที่กริดจริง×2 บนครีม](n43-stage-kit-sheet.png)

[manifest รายชิ้น](n43-stage-kit.json) · [ตัวจัดกริดจาก built-in image_gen](../../art/source/n43-normalize.mjs) · [พิกัดและhashประกอบภาพ](n43-mockup-assembly.json)

| ไฟล์ใน art/incoming/ | กริด / ขยาย | สีทึบ | จุดตั้ง |
|---|---|---:|---|
${table}

ทุกภาพวาดใหม่ด้วย built-in image_gen แยกชิ้น ไม่ใช้ tile pack หรือภาพจากเกมอื่น ไม่คัดลอกภาพอ้างอิง ใช้ nearest-neighbour เข้ากริดจริง alpha threshold240 แล้วล้างRGBของalpha0เป็น0 คุมพาเลตต่อวัสดุ/เซตให้ไม่เกิน32เฉด ไม่มี anti-aliasing/ขอบขาว/ข้อความในPNGชิ้นส่วน แนวป่าAร่างแรกจุดตั้งกลางฐานโปร่ง จึงแก้ต้นฉบับผ่าน built-in image edit เพิ่มเงาวงรีใต้ฐานแล้วตรวจfeetทึบก่อนส่ง ร่างก่อนแก้ไม่ใช่canonical

## กติกาวางสำหรับโค้ด

1. **ชั้นจากล่างขึ้นบน:** tile_forest_a/b → patch → ถนนสองpass → decal → propและแนวป่าเรียงfeet → ลำแสงADD ภาพแนวป่าต้องอยู่เหนือถนน มิฉะนั้นถนนจะตัดช่องโหว่ผ่านต้นไม้ขอบแมป
2. **พื้นเดิม:** ตัวอย่างใช้ forest_a60% / b40% ก่อนและหลังเหมือนกัน ขอบpatch/roadทุกพิกเซลที่ติดโปร่งใสใช้พาเลตพื้นจริง #293f33 #2c4436 #2f4a3a #35503e #3b5742 #435d48 ไม่มีเส้นขอบเข้มบนพื้น/decal
3. **Patch:** 4ชิ้นต่อ512×512 (ยอม3–5) ไม่ให้ไฟล์เดียวกันแตะกัน ใช้ขนาดกริดจริง ไม่หมุน/ไม่สเกล กลับซ้ายขวา/บนล่างได้ ผูกมอสสว่าง/ใบไม้/รากกับกลุ่มต้นไม้หรือซากหิน ไม่โรยสม่ำเสมอทั้งพื้น มอสเรืองเป็นจุดสีหม่นทึบ ไม่ใช่อนุภาคของดรอป
4. **กลุ่ม:** anchor1ชิ้น+ชิ้นเล็ก2–5ในรัศมี80px ประมาณ1กลุ่มต่อ400×400 เว้นพื้นที่โล่งระหว่างกลุ่ม≥140px พุ่ม/ตอ/กกอยู่ข้างหรือโคนanchor ให้เงาของpropเป็นวงรีแบนที่อยู่ในภาพแล้ว ห้ามสร้างเงาซ้ำ
5. **เขตเว้น:** ไม่วางpropภายใน120pxของจุดเริ่ม ภายใน48pxของแนวกลางถนน หรือลานบอสทั้งหมด ใช้ได้เฉพาะdecalแบน ภาพจำลองตรวจพิกัดfeetของpropใหม่ทุกตัวกับจุดhero/ถนนผ่าน120/48pxจริง
6. **ถนน:** stamp64×64 เว้นศูนย์กลาง36px (ลด32pxในโค้ง) jitterตั้งฉากแนวทาง±2px สุ่มflipไม่หมุน/ไม่สเกล วาดพิกเซลมอส6สีตามforestFringePaletteจากทุกstampก่อน แล้ววาดพิกเซลทึบที่เหลือจากทุกstampทับ ห้ามalpha-compositeทีละไฟล์ทั้งชิ้น เพราะจะเห็นวงมอสซ้ำ
7. ถนนกลางx24–40/y29–35เหมือนกันทั้ง3แบบเป็น #453e34; เป็นการจัดสีบริเวณซ้อน17×7pxเล็กน้อย ไม่เปลี่ยนmaskที่imagegenวาด ตรวจหน้าตัดดินแถว31/32กว้าง≥36pxครบ6แถวผ่าน เลือกA70%/B30%บนทางธรรมดา หรือA60%/B25%/C15%บนทางป่า เพื่อไม่ให้หินและรากเกิดจังหวะซ้ำถี่
8. **แนวป่าขอบ:** อยู่นอกเขตเดิน ความกว้างส่วนที่วาด240px วางแนวนอนstride200pxจึงทับกัน40px รอบด้านแนวตั้งใช้stride50pxและanchorX=-50pxสำหรับขอบซ้าย เพราะปลายทรงใบไม้มีพื้นที่แนวตั้งน้อยกว่าN42; ค่า70pxเกิดช่องโหว่เมื่อเปิดดูจริง วงหลังเลื่อนออกอีก28px และtint0.78 ต้นฉบับยังalpha0/255 ไม่มีแผงสี่เหลี่ยมรองพื้น
9. **จุดตั้ง:** ใช้feetในJSON (กึ่งกลางกริด,แถวh−3) เพื่อวางและเรียงdepth จุดนี้ทึบทุกprop ขนาดจริงเป็นพิกเซลโลก ไม่ย่อ/ขยายเพื่อจัดกลุ่ม rootarchเป็นของตกแต่งที่เห็นช่องพื้นตรงกลาง; ให้โค้ดกำหนดcollisionเฉพาะขาสองด้านถ้าต้องการเดินลอด
10. **เพดานสีพื้น:** patch/road/decal13ไฟล์ทุกสีมี relative luminance≤0.33 สว่างสุดคือก้านเห็ดเล็ก #83916d L=0.2618022 ต่ำกว่าEXPdimlight #d77cff L=0.3608 (อีกสองสี #56c8ff L=0.5051 / #5ee06a L=0.5673) ค่าเพดานนี้ไม่ใช้กับprop บ่อเรืองเดิม หรือFXที่โค้ดตั้งalpha แนวป่าใช้พาเลตเข้มmaxL=0.1844และไม่มีจุดขาวแข่งกับของดรอป
11. **ลำแสง:** รูปร่าง64×128×6 สีเดียว #9db5a7 alpha0/255 ในไฟล์ วางตามกริดจริงที่ADD alpha0.30 ไม่เกิน3ต่อจอ960×540 ไม่มีการเบลอหรือวาดเงา/ประกายเพิ่มในcanonical

## ภาพจำลองก่อน/หลัง

![ป่าเห็ดก่อนหลังที่ขนาดเกมจริง](n43-stage-mushroom-mockup.png)

1920×1080ประกอบด้วย4ช่อง960×540: บนซ้ายทางป่าพร้อม2กลุ่มและแนวป่ามุมจอ บนขวาบ่อเรือง/กก/ซากเสาและกำแพง ด้านล่างเป็นลักษณะเดิมประกอบจากtileและpropที่มีอยู่ **ไม่ใช่ภาพจับขณะเล่นเกมจริง** ทั้งก่อน/หลังใช้base tileและseedเดียวกัน พิกัดWarrior เห็ด3ตัวและEXPตรงกันทั้งหมด แสดงnative×1ไม่มีsmoothing ฮีโร่frame64ตัว46px เห็ดframe48ตัว36px EXP7×9จากGEM_ROWS/พาเลตในsrc/render/textures.ts บ่อเรืองN4เป็นภาพเดิมไม่แก้ ใช้ลำแสง3ชิ้นต่อช่องที่ADD30%ตามข้อ11

[สคริปต์ประกอบภาพด้วยPillowฟรี](../../art/source/n43-stage-mockup.py) สร้างซ้ำด้วย uv run --no-project --with pillow python art/source/n43-stage-mockup.py พิกัดสัดส่วนภาพและSHA-256ทุกไฟล์อ้างอิงอยู่ในassemblyJSON การวางนี้เป็นข้อเสนอให้เจ้าของดูและให้แชตโค้ดนำไปใช้ ยังไม่ยืนยันintegrationหรือplaytest

## ผลตรวจ

pipeline24/24ผ่านใน4ชุด exact×6/×8/×16/×20/×10/×3ตามตาราง ส่งออกเฉพาะscratchไม่เขียนpublic/assets ตรวจRGBAทุกพิกเซลของsourceรวม${pixels.toLocaleString('en-US')}พิกเซลเทียบกับผลpipelineตรงทั้งหมด รวมชื่อไฟล์24ตรงprompt52ภาคB กริด/alpha0หรือ255/สี1–30/hash/bounds/fringe/เพดานL/feetทึบผ่าน PNG20ชิ้นก่อนG4คงเดิม ตรวจsheet×2/ภาพสเกลกับWarrior/ภาพถนนสองpass/ภาพจำลอง×1แล้ว ไม่มีoffspecที่ทราบ ไม่แก้registry/src/tools/public/assets/docs/tasks.md ให้Claudeลงทะเบียนและบันทึกสถานะเข้าเกมแยกกัน

![ตรวจถนนแบบซ้อนทั้งไฟล์เทียบสองpass](n43-road-stamp-check.png)

![ตรวจขนาดpropทุกตัวกับWarrior46pxที่แนวเท้าเดียวกัน](n43-prop-scale-check.png)
`);
console.log(JSON.stringify({passed:m.assets.length,fullSourceRgbaPixels:pixels,groundMaxL:m.validation.groundMaxLuminance,mockup:asm.outputSha256}));
