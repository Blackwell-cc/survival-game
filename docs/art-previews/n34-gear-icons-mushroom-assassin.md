# N34 — ไอคอนนักฆ่า ป่าเห็ด

2026-12-05 · ส่ง 6/11 ภาพ · สไตล์ N19 ที่เจ้าของอนุมัติ · ภาพใหม่ทั้งหมด ไม่ลงทะเบียนหรืออ้างว่าเข้าเกมแล้ว

![Bat Wing และ Shadow Fang ที่ ×4 บนช่องความหายาก และทุกชิ้น ×1/×2](n34-gear-icons-mushroom-assassin.png)

| ไฟล์ใน art/incoming | เซต | ระดับ | สี/เพดาน | ประกายภายนอก |
|---|---|---|---|---|
| icon_gear_dagger_bat.png | batWing | common | 14/20 | 0 |
| icon_gear_knife_bat.png | batWing | common | 13/20 | 0 |
| icon_gear_hood_bat.png | batWing | common | 9/20 | 0 |
| icon_gear_vest_bat.png | batWing | common | 12/20 | 0 |
| icon_gear_boots_bat.png | batWing | common | 9/20 | 0 |
| icon_gear_dagger_fang.png | shadowFang | rare | 13/20 | 0 |

PNG1024×1024 เป็น native32×32 ขยายตรง×32 ทุกพิกเซลรวมประกายอยู่ในแถว/คอลัมน์2–29 alpha0/255 เส้นขอบ#1c1725 เงาด้านใน#33283f แสงซ้ายบน แรเงาวัสดุ3–4ระดับ ไม่มีAA/blur/soft gradient/dither กรอบ ตัวอักษร พื้นหรือเงาทอด เครื่องแต่งกายว่าง ไม่มีผู้สวม ใบหน้า ดวงตาหรือเท้าคน

Bat Wing ใช้หนัง/ผ้าม่วงหม่นและโลหะธรรมดา ไม่เพิ่มอัญมณี ทอง แสงเรืองหรืออนุภาค คุมโทนผ้าม่วงลึกกับ plum กลางให้แยกจากเส้นขอบและช่องเข้มได้ ไม่ยุบทุกสีมืดเป็น ink ปีกเป็นรูปทรงแฟนตาซีเล็กนุ่มบน guard/ears/hem/ankles ไม่มีสัตว์จริงหรือเครื่องหมายจากเรื่องอื่น

Shadow Fang rare ใช้ใบมีดโลหะดำ ขอบเงินและเส้นม่วงที่ติดอยู่ภายในวัสดุเท่านั้น ไม่ทำhaloภายนอกหรืออนุภาคแม้คำรวมของแคตตาล็อกพูดถึงglow/sparks ตามrarity ladderใน33 ของepicเท่านั้นมีเส้นเรือง1pxติดวัสดุและประกายม่วง3จุด กริชเดี่ยว/มีดปัดวาง45องศาปลายขวาบน-ด้ามซ้ายล่าง การถือกลับเป็นการใช้ในมือ ไม่วาดมือในไอคอน; Twin Fangs ใช้คู่ไขว้ตามข้อกำหนดเฉพาะแถว

อ้างอิง N21: ดู actual hat_hood_shadow.png จริงก่อนทำ เป็นฮู้ดม่วงเข้มปลายพับซ้ายหลัง ช่องหน้าว่าง ขอบช่องม่วงสด ไม่มีgem/หน้า จึงคงรูปทรงและสีหลักเหนือข้อความsilver stitchทั่วไป เพิ่มได้เพียงเส้นเงินบางบนseam ไม่เพิ่มgem/brooch ส่วนhat_hood_bat.pngยังไม่มี ใช้catalogกำหนดแบบfutureและระบุpresent=false/reviewed=false/planned=true ไม่ใช้hoodHighwayหรือฮู้ดชิ้นอื่นแทน เลเยอร์wpn/offhandของชุดนี้วางแผนทำภายหลังตามprompt

ทำต่อจากไกด์กริชปีกค้างคาวต้นฉบับที่สำเร็จก่อนช่วงงานขัดจังหวะ อีก5ไกด์แรกสร้างด้วยbuilt-in imagegenแยกต่อชิ้น ไม่สร้างกริชเดิมใหม่ Promptของกริชเดิมเก็บจากstyle/subjectที่ผู้ช่วยก่อนหน้าบันทึกไว้ ไม่อ้างว่ามีข้อความtool-callเดิมครบ; อีก5ไกด์เก็บpromptจริงและhashตามการสร้างครั้งนี้ในJSON ไม่ใช้stockหรือภาพอ้างอิงบุคคลที่สาม

หลังย่อกริดคืนfacetอัญมณีม่วงเดิมบนDagger Fangที่native[12,19],[11,20],[12,20] ให้เห็นเป็นเม็ดเดียว2×2พร้อมshineเดิม[11,19] ไม่เพิ่มparticleหรือเปลี่ยนรูปทรงใบ/guard กติกาallagesใช้เฉพาะรูปเขี้ยวโลหะแฟนตาซีกลม ไม่มีเลือด กระดูก หัวกะโหลกหรือศาสนาจริง

ตรวจ npm run art -- --out=art/.scratch/n34/check ผ่าน 6/6 ทุกไฟล์ exactx32→32×32 และตรวจRGBAภาพขยายทุกพิกเซลรวม 6291456 พิกเซลตรงnative/pipelineทั้งชุด สี/alpha/outline/margin/hashผ่าน ข้อมูล bare filename/path/grid[32,32]/scale32 พร้อมprompt พาเลต sourceguidehash/refN21hash และผลตรวจอยู่ใน[JSON](n34-gear-icons-mushroom-assassin.json)

ทำต่อ: knife_shadow, hood_shadow, vest_shadow, boots_soft, dagger_twin · ช่องที่ยังไม่ส่งแสดงPENDINGชัดเจน ไม่แก้N19/N21ต้นทาง registry src tools public/assets tasks หรือcoord Claudeลงทะเบียนและนำเข้าเกมภายหลัง
