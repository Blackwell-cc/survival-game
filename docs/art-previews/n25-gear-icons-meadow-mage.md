# N25 — ไอคอนจอมเวททุ่งหญ้าและคทาราชาสไลม์

วันที่ 2026-12-05 · ส่ง 7/13 ภาพ · สไตล์ N19 ที่เจ้าของอนุมัติ · ยังไม่ลงทะเบียนและไม่อ้างว่าเข้าเกมแล้ว

![ภาพรวมแยกเซต เทียบเก่าและใหม่ พร้อมขนาดจริง](n25-gear-icons-meadow-mage.png)

สร้างภาพใหม่ทีละชิ้นด้วย built-in image_gen แล้วจัดกริด/พาเลตที่ native 32×32 ก่อนขยาย nearest-neighbour ×32 เป็น 1024×1024 สำหรับคทาโอ๊กและคทาดาวตกเริ่มจาก draft N19 เดิมและแก้เฉพาะรายละเอียดตามตาราง เพื่อคง identity ของภาพที่อนุมัติ ไม่ใช้ stock หรือภาพจากเกมอื่น ภาพอ้างอิงภายนอกหกภาพไม่อยู่ในบริบทนี้ จึงใช้คำบรรยายและภาพต้นฉบับของโครงการเท่านั้น

| ไฟล์ | ความหายาก | เซต | สี / เพดาน | หมายเหตุ |
|---|---|---|---|---|
| icon_gear_wand_oak.png | common | apprentice | 18 / 20 | Lavender-blue dull N21 stone retained; obsolete green mark removed, tiny brass rivet detail on oak per prompt35 revision07f6189. |
| icon_gear_spellbook.png | common | apprentice | 19 / 20 | Blue cover retained from catalog; brown spine/brass clasp plus dusky-violet small binding accent, obsolete green leaf removed. N21 off_book_spell pending. |
| icon_gear_hat_cloth.png | common | apprentice | 20 / 20 | Actual N21 purple low folded point/brown band retained; green leaf removed in favour of small brass band stitch. |
| icon_gear_robe_cloth.png | common | apprentice | 13 / 20 | Prompt35 revision07f6189: dusky-violet cloth, brown leather trim/rope waist belt and small brass fastening; obsolete blue/green set palette corrected before delivery. |
| icon_gear_boots_apprentice.png | common | apprentice | 13 / 20 | Dusky-violet soft curled-toe slippers, brown soles, tiny attached cream star stitch and brass cuff detail; toes face right, no floating sparkles. |
| icon_gear_staff_oak.png | common | apprentice | 20 / 20 | Approved N19 draft shape/material colours, lavender-blue stone and blue wrap retained; only three brass pixels below oak knot added, no green leaf. |
| icon_gear_wand_crystal.png | rare | dawnSage | 18 / 20 | Actual N21 purple-grey handle, silver fittings and pale-blue crystal shaft retained; light purple/white wrap and small gold star mark; no particles/glow. |

PNG ทุกภาพเป็นกริดคม ขอบว่างอย่างน้อย 2 px alpha0/255 ไม่มีกรอบหรือข้อความบนตัวไอคอน Common ไม่เพิ่มอัญมณีหรู/แสง/ประกาย ส่วน matte lavender-blue stone ของ wand/staff เป็น identity ดั้งเดิมตาม N21 ที่ prompt35 ระบุ และ small brass detail เป็น set mark ตาม revision07f6189

ภาพรวมแสดงของแต่ละเซตบนช่องระดับที่ตรงกันที่ ×4; แถว old → new ใช้ภาพ runtime เดิมเป็นหลักฐานอ่านอย่างเดียว; แถวล่างแสดงทุกภาพที่ ×1 และ ×2 ตรวจ npm run art ได้ exact x32 -> 32x32 ครบ 7/7; เทียบทุกพิกเซลขยายกลับ 7340032 พิกเซลกับ pipeline แล้ว RGBA ตรงครบ ไม่มีสีหรือขอบเพิ่ม

## สเปกล่าสุดและการเทียบ N21

ระหว่างทำงาน prompt35 เปลี่ยนใน revision `07f6189`: ชุด Apprentice เปลี่ยนเป็น dusky-violet cloth / oak / brown leather / small brass detail จึงปรับก่อนส่ง: robe และ slippers เปลี่ยนเฉพาะพาเลตผ้าเป็นม่วงหม่น เพิ่มขอบหนัง/รายละเอียดทองเหลืองเล็กน้อย และลบ green leaf mark เก่าทั้งชุด ไม่ได้เผยแพร่ชุด blue/green เป็นงานเสร็จ

Hat Cloth เทียบ actual `hat_cloth.png` แล้ว ใช้สีม่วง ปีกกว้าง ยอดเตี้ยพับกลับไปซ้ายและแถบหนังน้ำตาลของ N21 ไม่ใช้หมวกกรวยสูงสีน้ำเงิน ส่วน wand/staff ใช้ lavender-blue stone แบบด้านตาม actual N21 ไม่เปลี่ยนเป็น green crystal และไม่ทำให้เรืองแสง

Spellbook ยังใช้ blue cover ตาม catalog โดยเพิ่ม dusky-violet บน binding เล็กน้อย สันหนังน้ำตาลและ brass clasp เป็นครอบครัวเดียวกับชุด ตอนนี้ `off_book_spell.png` ยังไม่มา ไอคอนนี้กำหนดดีไซน์สำหรับ offhand ภายหลัง

Staff Oak เริ่มจาก native N19 draft เดิม แก้เพียงสามพิกเซลเป็น brass fitting ใต้ปมไม้ คงโครงร่าง สีเนื้อไม้ stone และ blue wrap ที่เจ้าของอนุมัติทั้งหมด และไม่แก้ draft ต้นฉบับ รองเท้า Apprentice แก้ทิศทางผ่าน built-in image edit ให้ปลายรองเท้าทั้งคู่หันขวา ก่อนจัดกริดและเปลี่ยนพาเลตตามสเปกล่าสุด
