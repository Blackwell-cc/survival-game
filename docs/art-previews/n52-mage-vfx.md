# N52 — เอฟเฟกต์จอมเวทนำร่อง

วาดพิกเซลต้นฉบับด้วยสคริปต์ art/source/57-mage-skill-vfx.mjs ส่งแล้ว **28/28 ไฟล์** (promptนับ26รายการและมี frost hit/ground ที่ไม่ใส่เลขอีก2ไฟล์) ยังรอเจ้าของดู ไม่อ้างว่าใช้ในเกมแล้ว ไม่แก้ registry หรือ runtime

## ภาพตรวจงาน

- [Frost + cast รวม atlas และเกมจำลอง](n52-mage-vfx-frost.png)
- [Atlas พิกเซล native1×](n52-mage-vfx-frost-atlas.png)
- [เกมจำลอง1920×1080 เปรียบเทียบ Lv1/Lv3/Max](n52-mage-vfx-frost-gameview.png)
- [ลูกไฟ: native atlas และ charge→release→impact→aftermath](n52-mage-vfx-fire.png)

ใช้ Mage จาก N47 ที่เจ้าของผ่านแล้ว2026-12-05 20:20 เป็นแผ่น128×128 วาด×0.84375เพื่อเทียบขนาดในภาพตรวจงาน การใช้ pilot ใน preview ไม่ใช่หลักฐานว่า HD sheets ถูกนำเข้า runtime แล้ว

## รูปทรงและการประกอบ

- Light: เฉพาะสีสว่างของธาตุ ไม่มีขอบมืด ใช้ ADD ในเกม วงเป็นเส้นโปร่ง ไม่ใช่จานทึบ รูปกลางวงชาร์จแยกเป็นเกล็ดหิมะ/เปลวไฟ/ดาว8แฉก/สายฟ้า ไม่มีอักษรรูนจริงหรือสัญลักษณ์ศาสนา
- Solid: ผลึก น้ำแข็ง ไฟ ควัน และพื้น มีเส้นขอบ1พิกเซลสีเข้มของธาตุ ภาพจริงมี alpha0/255 เท่านั้น ไม่มีblur/noise/dither การย่อเนียนหรือโปร่งบางในภาพเกมจำลองเป็นขั้นประกอบภาพ ไม่อยู่ในcanonical
- แสงหลักซ้ายบน ผลึกแต่ละก้อนวาดfacetซ้ายสว่าง/ขวามืด ลูกแสงชาร์จมี6keyposes: sparks→streams→seed/orbit→elemental core→charged aura→release flash ไม่ได้ย่อขยายภาพเดียว
- Lv1 วงบางและผลึกเล็ก6กลุ่ม; Lv3 เพิ่มลายหิมะหกfold วงในแยกหมุนสวน ผลึก8กลุ่ม; Max มีวงหลายชั้น ลายผลึกและทองเล็กน้อย ยอดน้ำแข็งสูง10แท่ง
- เม็ดผลึกหมุน6มุม มีglintย้ายfacet, เกล็ดหิมะ3รูป, หนามพุ่ง/ค้าง/แตก, ก้อนแช่แข็งมีขอบและกลางโปร่ง, hitกับfrost groundครบ
- ลูกไฟปกติ4รูปหาง; ร่างเต็มเป็นแกนขาวทองและปีกเปลวไฟ2ข้าง ระเบิดร่างเต็ม10เฟรมแยกflash→dome→pillar→ground ring→smoke/embers ชัด ไฟใช้6tonesรวมขอบและควันใช้3tonesของตัวเอง; สร้างfireground4เฟรมกับscorchแยก

เกมจำลองตั้งรัศมี80/100/135worldpx และworld×1.6875 แต่ละpanel640×1080 ใช้Mage/สไลม์4ตัวตำแหน่งเดียวกันเพื่อเทียบความชัด วงจูนจากรัศมีเส้นนอกในnativetextureให้ได้screenradiusเป้าหมาย (ไฟล์runeเองออกแบบให้ย่อขยายตามเลเวลได้) ผลึกHD×0.84375; ศูนย์วง/เท้าMageอยู่จุดเดียวกัน ไม่ใช่gameplaycapture

## รายการไฟล์

| ไฟล์ | grid/cell | เฟรม | สี | light/solid | peak frame0-based |
|---|---|---:|---:|---|---:|
| fx_cast_circle_arcane.png | 128×128 ×4 | 1 | 3 | light | 0 |
| fx_cast_circle_fire.png | 128×128 ×4 | 1 | 4 | light | 0 |
| fx_cast_circle_frost.png | 128×128 ×4 | 1 | 3 | light | 0 |
| fx_cast_circle_storm.png | 128×128 ×4 | 1 | 4 | light | 0 |
| fx_cast_orb_fire_6f.png | cell 64 | 6 | 4 | light | 5 |
| fx_cast_orb_frost_6f.png | cell 64 | 6 | 4 | light | 5 |
| fx_fire_ground_4f.png | cell 128 | 4 | 7 | solid | 1 |
| fx_fire_scorch.png | 128×128 ×4 | 1 | 5 | solid | 0 |
| fx_fireball_4f.png | cell 96 | 4 | 6 | solid | 2 |
| fx_fireball_explode_8f.png | cell 192 | 8 | 9 | solid | 3 |
| fx_fireball_max_4f.png | cell 128 | 4 | 6 | solid | 1 |
| fx_fireball_max_explode_10f.png | cell 256 | 10 | 9 | solid | 3 |
| fx_frost_crystal_mid.png | 48×72 ×6 | 1 | 5 | solid | 0 |
| fx_frost_crystal_small.png | 32×48 ×8 | 1 | 5 | solid | 0 |
| fx_frost_rune_lv1.png | 384×384 ×2 | 1 | 3 | light | 0 |
| fx_frost_rune_lv3_inner.png | 256×256 ×3 | 1 | 3 | light | 0 |
| fx_frost_rune_lv3.png | 384×384 ×2 | 1 | 3 | light | 0 |
| fx_frost_rune_max_inner.png | 256×256 ×3 | 1 | 4 | light | 0 |
| fx_frost_rune_max.png | 384×384 ×2 | 1 | 5 | light | 0 |
| fx_frost_spire_max.png | 64×128 ×4 | 1 | 7 | solid | 0 |
| fx_frost_flake_a.png | 24×24 ×16 | 1 | 2 | light | 0 |
| fx_frost_flake_b.png | 24×24 ×16 | 1 | 3 | light | 0 |
| fx_frost_flake_c.png | 24×24 ×16 | 1 | 3 | light | 0 |
| fx_frost_freeze_4f.png | cell 96 | 4 | 5 | solid | 1 |
| fx_frost_gem_6f.png | cell 48 | 6 | 5 | solid | 4 |
| fx_frost_ground.png | 128×128 ×4 | 1 | 5 | solid | 0 |
| fx_frost_hit_6f.png | cell 64 | 6 | 4 | solid | 2 |
| fx_frost_spikes_6f.png | cell 128 | 6 | 5 | solid | 2 |

เฟรมเริ่มนับ0 และ phase/bounds/จำนวนพิกเซลของแต่ละเฟรม รวมทั้ง palette และSHA256 อยู่ใน [n52-mage-vfx.json](n52-mage-vfx.json) ไฟล์sheetเป็นnativeไม่ขยาย ส่วนsingleเป็นกริดขยายจำนวนเต็มตามตารางโจทย์

## การตรวจ

- cast: 6ไฟล์ / 6/6 passed; independentRGBA 1097728พิกเซล; Opened native atlas and N47 Mage charge composite; four motifs and charge-to-release poses distinct.
- frost-a: 8ไฟล์ / 8/8 passed; independentRGBA 3302912พิกเซล; Opened native atlas and game-view composite; distinct poses and readable actors.
- frost-b: 8ไฟล์ / 8/8 passed; independentRGBA 878080พิกเซล; Opened native atlas and game-view composite; distinct poses and readable actors.
- fire: 6ไฟล์ / 6/6 passed; independentRGBA 1380352พิกเซล; Opened native atlas and game-view composite; distinct poses and readable actors.

ทุกไฟล์ที่ส่งตรวจด้วย npm run art -- --out=art/.scratch/n52/<batch>-check เฉพาะไฟล์ชุดนั้น ตรวจRGBAต้นฉบับกับpipelineทุกพิกเซล alpha0/255 palette≤32/hash/uniqueframes เปิดดูatlasและภาพgameviewแล้ว การชาร์จเป็นภาพประกอบจังหวะ ไม่เปลี่ยนคูลดาวน์/ดาเมจ ไม่สร้างN53ก่อนคิวพร้อม

## ภาพเคลื่อนไหวร่างเต็ม

[n52-mage-vfx-frost.gif](n52-mage-vfx-frost.gif) — 640×640,30เฟรม×100ms=3วินาที วงนอก/วงในหมุนสวน เม็ดน้ำแข็งโคจรและหมุนfacet หนาม1pulseพุ่ง/ค้าง/แตก เหลือrimeบนพื้น และก้อนแช่แข็งสองตัวเกิด/ร้าว/แตก ใช้สีGIF≤256เฉพาะpreviewเท่านั้น ค่าSHAอยู่ในJSON สคริปต์ --gif ตรวจ28canonicalและ6staticPNGว่าไม่เปลี่ยนทุกไบต์ ไม่ใช่gameplaycapture
