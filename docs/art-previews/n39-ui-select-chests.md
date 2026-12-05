# N39 — หน้าเลือกตัวละครและหีบรางวัล

2026-12-05 · ส่ง 15/15 ภาพ · ภาพต้นฉบับวาดด้วยโค้ด [49-ui-select-chests.mjs](../../art/source/49-ui-select-chests.mjs) ต่อวัสดุ X9 ไม่ใช้ stock หรือคัดลอกภาพอ้างอิง ไม่อ้างว่าเลือกหรือรวมเข้าเกมแล้ว

![หน้าจอเลือกตัวละคร 1280×720 และหีบขนาดจริง/×3](n39-ui-select-chests.png)

| ไฟล์ | กริด / ขยาย | สี | Slice native | Pipeline |
|---|---|---|---|---|
| ui_select_pedestal.png | 96×32 / ×8 | 9 / 16 | — | 96×32 |
| ui_select_card.png | 48×24 / ×16 | 9 / 16 | 8 ทุกด้าน · stretch | 48×24 |
| ui_select_card_on.png | 48×24 / ×16 | 12 / 16 | 8 ทุกด้าน · stretch | 48×24 |
| ui_select_card_empty.png | 48×24 / ×16 | 5 / 16 | 8 ทุกด้าน · repeat | 48×24 |
| ui_plus.png | 12×12 / ×32 | 4 / 16 | — | 12×12 |
| ui_chest_common_closed.png | 40×40 / ×16 | 9 / 24 | — | 40×40 |
| ui_chest_common_open.png | 40×40 / ×16 | 10 / 24 | — | 40×40 |
| ui_chest_good_closed.png | 40×40 / ×16 | 11 / 24 | — | 40×40 |
| ui_chest_good_open.png | 40×40 / ×16 | 12 / 24 | — | 40×40 |
| ui_chest_rare_closed.png | 40×40 / ×16 | 12 / 24 | — | 40×40 |
| ui_chest_rare_open.png | 40×40 / ×16 | 14 / 24 | — | 40×40 |
| ui_chest_epic_closed.png | 40×40 / ×16 | 14 / 24 | — | 40×40 |
| ui_chest_epic_open.png | 40×40 / ×16 | 15 / 24 | — | 40×40 |
| ui_chest_legendary_closed.png | 40×40 / ×16 | 13 / 24 | — | 40×40 |
| ui_chest_legendary_open.png | 40×40 / ×16 | 14 / 24 | — | 40×40 |

ขอบ 1 px #1c1725 เงาด้านในล่างขวา #33283f แสงซ้ายบน สีคราม #241d38 ทองเหลือง #ffd166/#b8862a กระดาษ #fbf3e2 และไม้ #6b4426 ตาม X9 ทุก PNG alpha0/255 ไม่มีตัวหนังสือ กรอบและ plus ≤16 สี หีบ ≤24 สี

การ์ด normal/on ใช้ 9-slice มุม native8 ทุกด้าน ตรวจกลางเรียบและstretchbandแต่ละแนวสม่ำเสมอแล้ว ส่วน empty คงกลางแบน #1a1526 และเส้นประทองเหลือง period4 (สี2พิกเซล/ช่องว่าง2) รอบกรอบ ยืนยันperiodicityในstretchband แถบกลางแนวนอน32px และแนวตั้ง8px หารperiod4ลงตัว ให้ใช้ edge tile/repeat หรือ border-image-repeat: repeat/round; ห้ามstretchเส้นประให้ผิดจังหวะ มุม/gemอยู่ภายใน8px

แท่น96×32 มีวงฝังทองเหลืองและตราดวงอาทิตย์ต้นฉบับวงกลม8รัศมีสั้น จุดวางเท้าฮีโร่ native[48,12] บนกลางหน้าแท่น ภาพ mockup ใช้ BGจริง ui_title_bg.png กับ Mageเฟรมแรก64px×3 จุดเท้าบนแท่นตาม JSON ขวาเป็นแผงมืดว่าง ข้อความแทนด้วยแท่งสีและปุ่มstartใช้ ui_button_primary.png เดิม ทั้งหมดเป็นเพียงภาพทดลองจัดวาง

หีบทุกระดับใช้รูปทรงฐานเดียวกันและจุดanchor[5,21,35,36] เส้นฐานy36 มุม3/4หันซ้าย แบบเปิดเปลี่ยนฝา/ปากหีบโดยไม่เลื่อนตัวฐาน ตามบันไดความหายาก common/good แม้เปิดก็ไม่มีแสงหรืออนุภาค (ข้อห้ามtierมีลำดับเหนือข้อความopenทั่วไป) rareมีแสงฟ้าภายในปากหีบเท่านั้น ไม่มีอนุภาคภายนอก epicมีอัญมณีม่วงเรืองกับ3ประกาย legendaryมีทอง ทับทิม ดวงอาทิตย์8รัศมี ขอบแสงอุ่น/auraแข็งและ6ประกาย เก็บพิกัดประกายใน JSON

รัน npm run art -- --out=art/.scratch/n39/check ครบ15ภาพ ผ่านexactgridทุกไฟล์ ตรวจRGBAทุกพิกเซลPNGขยายตรงnativeทั้งหมด และผลpipelineตรงRGBAแบบสัดส่วนทุกพิกเซล Claude เพิ่ม ui_plus ใน THIN_GRIDS ของ tools ใน 66da1dc แล้ว root รันซ้ำได้ exact x32 →12×12 ตามโจทย์ ผล RGBA ตรงและภาพต้นฉบับไม่เปลี่ยน ตอนส่งชุดแรกเคยได้24×24 (native×2) ซึ่งสี/รูปทรงตรงทุกพิกเซล; ข้อจำกัดนี้ถูกแก้โดย Claude ไม่ได้แก้ tools ในงาน Codex

[JSON](n39-ui-select-chests.json) เก็บ bare filename/path/grid/scale/slice/palette/sourcehash/outputhash/ผลRGBAจริง รัน source โดยระบุชื่อassetไม่รวม.pngเพื่อสร้างเฉพาะชิ้น หรือไม่ระบุเพื่อสร้าง15ภาพใหม่ทั้งหมด ไม่แก้src tools public/assets registry tasks coord หรือไฟล์ของงานอื่น Claudeลงทะเบียนและรวมเข้าเกมภายหลัง
