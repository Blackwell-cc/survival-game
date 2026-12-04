# X8 — ไอคอนของสวมใส่ วัตถุดิบ และเหรียญ

สร้าง 2026-12-05 ตาม `art/prompts/08-gear-icons.md` ข้อ 1–24 และรายการของเริ่มต้นใน `docs/06-items-economy.md` เป็นไอคอนสำหรับเตรียมขั้นที่ 2 ยังไม่เชื่อมเข้าระบบเกมและไม่ใช่ภาพชั้นซ้อนบนตัวละคร

![X8 ทั้ง 24 ภาพที่ 2 เท่าบนพื้นมืด](x8-gear-material-icons.png)

## วิธีสร้าง

วาดพิกเซลต้นฉบับด้วยโค้ดใน [art/source/08-gear-icons.mjs](../../art/source/08-gear-icons.mjs) บนกริด 32×32 แล้วขยายทุกพิกเซลเป็นบล็อก 32×32 เท่ากัน ได้ PNG 1024×1024 โปร่งใสจริงทุกชิ้น ไม่มี anti-aliasing หรือสีไล่ระดับ ไม่ใช้ image_gen, stock icons, ภาพเกมอื่น หรือภาพจากเว็บ และไม่มี dependency เพิ่ม

ดูไอคอน X3 ได้แก่ swift, power และ potion จาก branch `codex/passive-item-icons-x3` เพื่อเทียบน้ำหนักเส้นขอบ พื้นที่แสง และความเรียบง่ายของรูปทรง ภาพ X8 วาดใหม่ทั้งหมดและไม่ได้คัดลอกพิกเซลจาก X3 มาใช้

ใช้แสงซ้ายบนกับแรเงาเป็นกลุ่ม 3 ระดับ เหล็กใช้เทาและฟ้าเทา ไม้/หนังใช้สีน้ำตาล ทองใช้เหลืองทอง เสื้อผ้า Mage ใช้น้ำเงิน/ม่วง และ Warrior มีรายละเอียดแดง/เงินตามโจทย์ ไม่ผูกสีไอเทมกับความหายาก เพราะเกมจะใช้สีกรอบช่องและชื่อบอกระดับเอง

สร้างซ้ำได้จาก root ของ repo ด้วย `node art/source/08-gear-icons.mjs` คำสั่งนี้เขียนทับเฉพาะภาพ X8 ทั้ง 24 ภาพและไฟล์ภาพรวม/manifest ของ X8

## รายการไฟล์

| กลุ่ม | ไฟล์ใน art/incoming/ |
|---|---|
| อาวุธ | icon_gear_sword_iron.png · icon_gear_greatsword_iron.png · icon_gear_wand_oak.png · icon_gear_staff_oak.png |
| มือซ้าย | icon_gear_shield_wood.png · icon_gear_spellbook.png |
| หมวก | icon_gear_helm_iron.png · icon_gear_hat_cloth.png · icon_gear_headband_leather.png |
| เสื้อ | icon_gear_armor_iron.png · icon_gear_robe_cloth.png · icon_gear_tunic_leather.png |
| กางเกง | icon_gear_greaves_iron.png · icon_gear_pants_cloth.png |
| รองเท้า | icon_gear_boots_iron.png · icon_gear_boots_leather.png |
| แหวน | icon_gear_ring_ruby.png · icon_gear_ring_sapphire.png |
| วัตถุดิบ | icon_mat_jelly_green.png · icon_mat_jelly_purple.png · icon_mat_crown_shard.png · icon_mat_enhance_stone.png |
| เงิน | icon_coin.png · icon_coin_pile.png |

ขนาด จำนวนสี และขอบเขตรูปทรงรายภาพอยู่ใน [manifest](x8-gear-material-icons.json)

## ผลตรวจ

- ภาพดิบทั้ง 24 ไฟล์เป็น 1024×1024 ตรงโจทย์ ตรวจทุกพิกเซลแล้วว่าเป็นบล็อก ×32 ของกริด 32×32 จริง
- ใช้สีทึบ 4–10 สีต่อภาพ ไม่เกิน 12 สี ค่า alpha มีเฉพาะ 0 และ 255 ไม่มีขอบครึ่งโปร่งใส และมีพื้นที่โปร่งใสรอบรูปทรงทุกด้าน
- `npm run art -- --out=../x8-art-check` พร้อมรายชื่อ PNG ทั้ง 24 ไฟล์: **24 converted, 0 failed** ทุกไฟล์รายงาน `is an exact x32 pixel grid -> 32x32, unchanged otherwise`
- เทียบทุกค่า RGBA ของภาพดิบกับกริดผลลัพธ์ที่ขยายกลับครบทั้ง 24 ไฟล์แล้ว ตรงกันทั้งหมด ไม่มีการเปลี่ยนพิกเซล สี หรือความโปร่งใสระหว่างแปลง
- ตรวจภาพรวมที่ 2 เท่าด้วยสายตา: ดาบใหญ่กว้างกว่าดาบมือเดียว คทายาวกว่าไม้กายสิทธิ์ อุปกรณ์ทั้งเจ็ดช่องอ่านรูปทรงแยกกันได้ และเหรียญกองมี 4 เหรียญโดยมีหนึ่งเหรียญตั้งบนขอบ
- ปรับเศษมงกุฎข้อ 21 หลังตรวจภาพ: เหลือยอดมงกุฎเพียงยอดเดียว ขอบด้านข้างและส่วนแถบล่างแตกหายเป็นรอยหยัก พร้อมแนวตัดสีทองสว่าง ยังเก็บอัญมณีแดงหนึ่งเม็ด เพื่อให้อ่านเป็นชิ้นส่วนแตก ไม่ใช่มงกุฎทั้งอัน
- `node --check art/source/08-gear-icons.mjs` และ `git diff --check` ผ่าน ไม่มีการเปลี่ยนโค้ดเกมจึงไม่ได้รัน build/typecheck ของเกม

ไม่พบข้อคลาดเคลื่อนด้านจำนวนไฟล์ ขนาด ตารางพิกเซล พาเลต หรือรูปแบบไฟล์หลังตรวจ งานด้านความชอบของภาพยังรอเจ้าของอนุมัติใน PR และยังไม่ทดสอบภายในกระเป๋าเกมจริง เพราะระบบนั้นเป็นงานขั้นที่ 2
