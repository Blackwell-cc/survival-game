# N26 — ไอคอนของสวมใส่นักรบ ป่าเห็ด

2026-12-05 · 11/11 ชิ้นครบแล้ว · สไตล์ N19 เจ้าของอนุมัติแล้ว แต่ไม่อ้างว่าไอคอนชุดนี้ถูกอนุมัติเป็นรายชิ้นหรือเข้าเกมแล้ว

![ชุด wolfHide และ alphaWarden บนช่องระดับความหายาก พร้อมขนาดจริง](n26-gear-icons-mushroom-warrior.png)

| ไฟล์ | เซต | ระดับ | สี / ≤20 | ประกาย |
|---|---|---|---|---|
| icon_gear_sword_fang.png | wolfHide | common | 15 | 0 |
| icon_gear_shield_hide.png | wolfHide | common | 16 | 0 |
| icon_gear_helm_hide.png | wolfHide | common | 17 | 0 |
| icon_gear_armor_hide.png | wolfHide | common | 16 | 0 |
| icon_gear_boots_hide.png | wolfHide | common | 18 | 0 |
| icon_gear_sword_alpha.png | alphaWarden | rare | 19 | 0 |
| icon_gear_shield_alpha.png | alphaWarden | rare | 19 | 0 |
| icon_gear_helm_horned.png | alphaWarden | rare | 18 | 0 |
| icon_gear_armor_plate.png | alphaWarden | epic | 19 | 3 |
| icon_gear_boots_warden.png | alphaWarden | rare | 19 | 0 |
| icon_gear_axe_battle.png | alphaWarden | epic | 18 | 3 |

พิกเซลจริง 32×32 ขยายตรง ×32 เป็น PNG 1024×1024 พื้นหลัง alpha 0/255 ทุกพิกเซลอยู่ภายในแถว/คอลัมน์ 2–29 เส้นขอบร่วม #1c1725 และเงาด้านในล่างขวา #33283f แสงซ้ายบน วัสดุมีแสง/สีหลัก/เงาเป็นกลุ่มคม ไม่ทำ dithering/AA หรือพื้นหลังติดชิ้น ของ wolfHide ใช้สีเหล็ก ขนเทา หนังน้ำตาลหม่นและตะเข็บม่วงจิ๋วร่วมกัน ไม่มีอัญมณี แสงเรืองหรือประกาย ส่วน alphaWarden ใช้เงิน/เทาเข้ม/ทอง/อำพันและรูปหมาป่าตามลำดับความหายาก

ของ rare: เส้นอำพันตามสันดาบและตาอำพันของโล่เป็นสีและแสงสะท้อนภายในวัสดุ ไม่เติมอนุภาคภายนอก เพื่อรักษาบันไดความหายากในกติกาใหม่ ของ epic เท่านั้นจึงมีส่วนเรืองและประกายอำพัน 2–4 จุด แสงและสีเด่นกว่า N19 เล็กน้อย แต่ไม่กลบทรง

การเทียบ N21: ยังขาด `wpn_sword_fang.png`, `off_shield_hide.png`, `hat_helm_hide.png`, `wpn_sword_alpha.png`, `off_shield_alpha.png` ในรอบส่งนี้ จึงยึดรูปทรง/สีตามแคตตาล็อกและจะตรวจซ้ำเมื่อภาพมาถึง. ขวานศึกต้องยึดภาพ wpn_axe_battle.png ที่ตรวจแล้ว: หัวเสี้ยวเดียว ด้ามไม้พันหนังและหมุดทองเหลือง แทนคำเก่าในแคตตาล็อกที่เป็นสองคม/ด้ามแดง หมวก Horned เริ่มจาก N19 draft เดิม คงโดมเหล็ก เขาสั้นครีมโค้งกลับและวัสดุเดิม พร้อมเครื่องหมายเซต/อำพัน แล้วเอาพู่แดงออกให้ตรง hat_helm_horned.png และ prompt 36 ล่าสุด

ตรวจ npm run art -- --out=art/.scratch/n26/check กับไฟล์ที่ส่งครบ 11/11 ได้ exact x32 pixel grid → 32×32 ทุกไฟล์ ตรวจ RGBA ใน PNG ขยายทุกพิกเซลตรงกับกริด native ทั้งหมด (11×1,048,576 พิกเซล) และผล pipeline RGBA ตรงต้นฉบับ native ทุกไฟล์ ไม่มีพิกเซลนอกขอบ ไม่มีสีเกิน ไม่มี partial alpha ไม่พบข้อคลาดทางเทคนิคที่ทราบ พาเลต ขอบเขต พิกัดประกาย prompt ที่ใช้และ SHA-256 อยู่ใน [JSON](n26-gear-icons-mushroom-warrior.json)

ครบ 11 ชิ้นตามรายการแล้ว ไม่แก้ทะเบียน src tools public/assets tasks coord หรือ draft N19 เดิม Claude เป็นผู้นำเข้าและลงทะเบียน

ติดตามสเปก Horned Helm ล่าสุด: prompt 36 แถว 8 เปลี่ยนหลังส่ง N26 commit 2cfdb69 ให้ตรงภาพ N21 ซึ่งไม่มีพู่ จึงแก้ native เฉพาะพู่/ฐานยึดด้านบนและต่อเส้นโดมเหล็ก ไม่สร้างหมวกใหม่ ไม่ย้ายส่วนหลัก และคงเขาสั้น/วัสดุ N19 เดิม การแก้รอบนี้เปลี่ยน 62 พิกเซลจากรุ่น 2cfdb69 รวมต่างจาก N19 draft 66 พิกเซล ใช้ 18 สีเดิม ไม่เพิ่มสี ขอบเขตใหม่ [2,8,29,29] ดังนั้นคำอธิบายรอบแรกที่ว่าแก้เพียง 4 พิกเซลและคงพู่/alpha silhouette เดิมถูกแทนด้วยผลตรวจรอบนี้ ภาพท้าย preview แสดง N19 draft เทียบรุ่นไม่มีพู่ล่าสุด ไม่แก้ draft N19 ต้นทางหรือไอคอนอื่นอีก 10 ชิ้น

Manifest ทุก assets[].file เป็น bare filename และ assets[].path เก็บ art/incoming/fullpath พร้อม grid [32,32], scale 32 รักษาข้อมูล prompt/พาเลต/hash/ผลตรวจเดิม และตรวจ hash ไอคอนทั้ง 11 ตรงไฟล์จริง ตรวจ pipeline/พิกเซลขยายซ้ำเฉพาะ Horned ที่เปลี่ยน รอบนี้ไม่รันผลิตภาพอื่นใหม่

โล่ Alpha คงตาอัญมณีอำพันสองข้างที่ผ่าน QA แล้ว (white glint + bright amber + mid amber ข้างละสามพิกเซล) และเครื่องประดับกลางหน้าผากเป็นปุ่มโลหะทอง ไม่มีการเปลี่ยนโล่ใน follow-up นี้
