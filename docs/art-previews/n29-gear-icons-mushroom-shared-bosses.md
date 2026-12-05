# N29 — ของสวมใส่ทุกคลาส ป่าเห็ด และของบอส

2026-12-05 · 16/16 ภาพ · ใช้สไตล์ N19 ที่เจ้าของอนุมัติ ภาพใหม่ต้นฉบับแยกต่อชิ้นแล้วเก็บnative32×32ด้วยJS ไม่อ้างว่าเจ้าของเลือกเป็นรายชิ้นหรือเข้าเกมแล้ว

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
| icon_gear_pants_silk.png | moonlitPath | rare | 18/20 | 0 |
| icon_gear_ring_moon.png | moonlitPath | epic | 18/20 | 3 |
| icon_gear_pants_blessed.png | sporeBloom | rare | 18/20 | 0 |
| icon_gear_ring_spore.png | sporeBloom | epic | 20/20 | 3 |
| icon_gear_pants_wolf.png | alphaPack | rare | 17/20 | 0 |
| icon_gear_ring_wolf.png | alphaPack | rare | 18/20 | 0 |
| icon_gear_veil_queen.png | bossStage | legendary | 20/24 | 6 |
| icon_gear_boots_alpha.png | bossStage | legendary | 24/24 | 6 |

กริดnative32×32 ขยายตรง×32 PNG1024×1024 alpha0/255 พิกเซลทั้งหมดรวมเอฟเฟกต์อยู่ในแถว/คอลัมน์2–29 ขอบร่วม#1c1725 เงาด้านใน#33283f แสงซ้ายบน วัสดุ3–4ระดับ ของcommonเรียบ rareไม่มีอนุภาค epicมี3จุด legendaryมี6จุดกับเอฟเฟกต์พันรอบทรงโดยไม่บังตัวของ

ข้อกำหนดcommonที่มีหินอยู่ในชื่อ: ringSapphire/ringBatคงหินสีน้ำเงิน/ม่วงเดิมแบบcabochonผิวด้าน ไม่มีอัญมณีเพิ่ม แสงเรืองหรืออนุภาค เป็นข้อเลือกตามแคตตาล็อกและคำสั่งเจ้าของให้รักษาวัตถุเดิม ไม่ทำrarityให้ดูหรูขึ้น GoldbandของSapphireตามแคตตาล็อกใหม่ แม้ไอคอนแบนเดิมใช้โลหะสีอ่อน

ภาพN21ที่ตรวจจริงครบ: hat_crown_slime.png,hat_chief.png,hat_veil_queen.png มงกุฎคงทอง/เจลลี่เขียวและทรงยอดตามactual; Chiefใช้หมวกbrownทรงเตี้ย bandแดง badgeเงิน และขนนกสั้นไปทางซ้ายแทนไอคอนเก่าที่ขนนกสูง; Veilยึดผ้าชมพูmagenta/ขอบทอง/อัญมณีม่วงตามactual ผ้าคลุมเกวียนคงฮู้ดtan/ซับในtealจากของเดิม พร้อมเข็มกลัดล้อเกวียน5pxที่เก็บnativeให้เห็นวง/ซี่จริง การเทียบold→newใช้ภาพเดิมpublic/assetsที่สำรองก่อนเขียนภาพใหม่ hashอยู่JSON ไม่ส่งสำเนาเก่าเป็นcanonicalอีกชื่อ

rareที่คำอธิบายเซตรวมเขียนว่าglow/sporesใช้สีบนวัสดุหรือตะเข็บฝังเท่านั้น ไม่มีhalo/อนุภาคภายนอกตามบันไดrarity ส่วนepic/legendaryเพิ่มแสงและสีเด่นกว่าN19พอประมาณ เอฟเฟกต์ไม่กลบทรง ขน/เขี้ยว/เล็บเป็นรูปทรงโลหะหรือการ์ตูนกลม ไม่มีส่วนสัตว์จริง กระดูก เลือด ศาสนาจริง หรือข้อความ

Moonringเริ่มจากart/style-test/n19/styletest_ring_epic.pngของN19จริง คงตัวแหวนเงิน อัญมณีฟ้าและidentityเดิม แก้native8พิกเซลเพื่อเพิ่มจันทร์เสี้ยวเล็กตามเซต เก็บsourcehashและตำแหน่งแก้ไว้JSON ไม่แก้draftต้นทาง

รันnpm run art -- --out=art/.scratch/n29/check ครบ16ไฟล์ ผ่านexactx32→32×32ทั้งหมด ตรวจRGBAทุกพิกเซลPNGขยาย 16×1,048,576พิกเซลตรงnative และpipelineRGBAตรงnativeทุกไฟล์ alpha/margins/paletteผ่าน ตรวจfilenameเป็นbarefilename/pathfull/grid[32,32]/scale32/hashตรงไฟล์จริง พาเลต promptจริง sourceprovenance พิกัดอนุภาค ผลตรวจอยู่[JSON](n29-gear-icons-mushroom-shared-bosses.json)

ครบ16ภาพตามรายการแล้ว ไม่แก้src tools public/assets registry coord tasks หรือdraftN19/N21 Claudeลงทะเบียนและรวมเข้าเกมภายหลัง

N29 Root QA — Alpha Boots: เพิ่มความชัดตะเข็บอำพันบนshaftรองเท้าทั้งสองข้างด้วยnativeedit10พิกเซลเท่านั้น แนวตะเข็บสว่างใหม่[11,17],[11,18],[11,19],[21,16],[21,17],[21,18] ใช้สีเดิม#f8be24 และแสงอุ่นติดตะเข็บ1px[12,18],[12,19],[22,16],[22,17] ใช้#ffe49aเดิม ไม่เพิ่มสี(ยัง24) ไม่เพิ่ม/ย้าย6อนุภาค ไม่แก้ขน เล็บ รูปร่างหรือalpha นอก10จุดตรงRGBAรุ่นก่อนทั้งหมด ไอคอนอื่น15PNGคงเดิมทุกไบต์ ก่อนแก้ SHA256 6e878f47c4d95478fc70fd4c436385a29416909d29f688493a3fa2fefbe4cb17 หลังแก้ 75a4b5777b90e23d8e8bfd0a885c3428f6fbbbf76f6f4c4d736be325e7a02456 รายการbefore/afterแต่ละพิกเซลและproofอยู่assets[].rootQANativeEditในJSON
