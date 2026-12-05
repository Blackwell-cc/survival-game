# N29 — ของสวมใส่ทุกคลาส ป่าเห็ด และของบอส

2026-12-05 · 8/16 ภาพ · ใช้สไตล์ N19 ที่เจ้าของอนุมัติ ภาพใหม่ต้นฉบับแยกต่อชิ้นแล้วเก็บnative32×32ด้วยJS ไม่อ้างว่าเจ้าของเลือกเป็นรายชิ้นหรือเข้าเกมแล้ว

![ทุกเซตขนาด×4 เทียบของเก่าและขนาดจริง](n29-gear-icons-mushroom-shared-bosses.png)

| ไฟล์ | เซต | ระดับ | สี | อนุภาค |
|---|---|---|---|---|
| icon_gear_crown_slime.png | bossStage | legendary | 22/24 | 6 |
| icon_gear_cloak_wagon.png | bossStage | rare | 18/20 | 0 |
| icon_gear_hat_chief.png | bossStage | rare | 18/20 | 0 |
| icon_gear_coat_chief.png | bossStage | legendary | 23/24 | 6 |
| icon_gear_greaves_moss.png | mossTrail | common | 17/20 | 0 |
| icon_gear_ring_sapphire.png | mossTrail | common | 15/20 | 0 |
| icon_gear_pants_ranger.png | forestRunner | common | 18/20 | 0 |
| icon_gear_ring_bat.png | forestRunner | common | 17/20 | 0 |

กริดnative32×32 ขยายตรง×32 PNG1024×1024 alpha0/255 พิกเซลทั้งหมดรวมเอฟเฟกต์อยู่ในแถว/คอลัมน์2–29 ขอบร่วม#1c1725 เงาด้านใน#33283f แสงซ้ายบน วัสดุ3–4ระดับ ของcommonเรียบ rareไม่มีอนุภาค epicมี3จุด legendaryมี6จุดกับเอฟเฟกต์พันรอบทรงโดยไม่บังตัวของ

ข้อกำหนดcommonที่มีหินอยู่ในชื่อ: ringSapphire/ringBatคงหินสีน้ำเงิน/ม่วงเดิมแบบcabochonผิวด้าน ไม่มีอัญมณีเพิ่ม แสงเรืองหรืออนุภาค เป็นข้อเลือกตามแคตตาล็อกและคำสั่งเจ้าของให้รักษาวัตถุเดิม ไม่ทำrarityให้ดูหรูขึ้น GoldbandของSapphireตามแคตตาล็อกใหม่ แม้ไอคอนแบนเดิมใช้โลหะสีอ่อน

ภาพN21ที่ตรวจจริงครบ: hat_crown_slime.png,hat_chief.png,hat_veil_queen.png มงกุฎคงทอง/เจลลี่เขียวและทรงยอดตามactual; Chiefใช้หมวกbrownทรงเตี้ย bandแดง badgeเงิน และขนนกสั้นไปทางซ้ายแทนไอคอนเก่าที่ขนนกสูง; Veilยึดผ้าชมพูmagenta/ขอบทอง/อัญมณีม่วงตามactual ผ้าคลุมเกวียนคงฮู้ดtan/ซับในtealจากของเดิม พร้อมเข็มกลัดล้อเกวียน5pxที่เก็บnativeให้เห็นวง/ซี่จริง การเทียบold→newใช้ภาพเดิมpublic/assetsที่สำรองก่อนเขียนภาพใหม่ hashอยู่JSON ไม่ส่งสำเนาเก่าเป็นcanonicalอีกชื่อ

rareที่คำอธิบายเซตรวมเขียนว่าglow/sporesใช้สีบนวัสดุหรือตะเข็บฝังเท่านั้น ไม่มีhalo/อนุภาคภายนอกตามบันไดrarity ส่วนepic/legendaryเพิ่มแสงและสีเด่นกว่าN19พอประมาณ เอฟเฟกต์ไม่กลบทรง ขน/เขี้ยว/เล็บเป็นรูปทรงโลหะหรือการ์ตูนกลม ไม่มีส่วนสัตว์จริง กระดูก เลือด ศาสนาจริง หรือข้อความ

Moonringในช่วงถัดไปจะต่อจากdraftN19ด้วยnativeedit คงidentity ไม่ใช้การสร้างใหม่

รันnpm run art -- --out=art/.scratch/n29/check ครบ8ไฟล์ ผ่านexactx32→32×32ทั้งหมด ตรวจRGBAทุกพิกเซลPNGขยาย 8×1,048,576พิกเซลตรงnative และpipelineRGBAตรงnativeทุกไฟล์ alpha/margins/paletteผ่าน ตรวจfilenameเป็นbarefilename/pathfull/grid[32,32]/scale32/hashตรงไฟล์จริง พาเลต promptจริง sourceprovenance พิกัดอนุภาค ผลตรวจอยู่[JSON](n29-gear-icons-mushroom-shared-bosses.json)

ทำต่อ: pants_silk, ring_moon, pants_blessed, ring_spore, pants_wolf, ring_wolf, veil_queen, boots_alpha ไม่แก้src tools public/assets registry coord tasks หรือdraftN19/N21 Claudeลงทะเบียนและรวมเข้าเกมภายหลัง
