# N25 — ไอคอนจอมเวททุ่งหญ้าและคทาราชาสไลม์

วันที่ 2026-12-05 · ส่ง 13/13 ภาพ · สไตล์ N19 ที่เจ้าของอนุมัติ · ยังไม่ลงทะเบียนและไม่อ้างว่าเข้าเกมแล้ว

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
| icon_gear_tome_arcane.png | rare | dawnSage | 19 / 20 | N21 tome pending; thick purple book, silver star/clasp, gold set corner fittings and one pale-blue central gem. No particles; icon defines later offhand design. |
| icon_gear_hat_wizard.png | rare | dawnSage | 17 / 20 | Actual N21 deep-blue wide-brim low folded point with gold band/star buckle; retain that shape rather than a tall generic cone, one small pale-blue gem. |
| icon_gear_robe_arcane.png | epic | dawnSage | 20 / 20 | Reconcile catalog and set: deep-blue outer high-collar robe/silver edge, white/light-purple inner cloth, gold set trim/stars and a glowing pale-blue crystal clasp; 3 controlled sparkles. |
| icon_gear_boots_sage.png | rare | dawnSage | 19 / 20 | Pair of light-purple cloth boots, gold trim and gold ankle stars, one pale-blue gem on front boot; no glow or particles. |
| icon_gear_staff_star.png | legendary | dawnSage | 23 / 24 | Start from N19 approved star staff unchanged shape; gold shaft, silver spiral, five-point crystal and blue-violet wrapped light retained. Add small light-purple/white wrap, brighten existing halo and keep 7 original sparkles. |
| icon_gear_staff_slime.png | rare | bossSingles | 19 / 20 | N21 green-tinted shaft with round green jelly orb and tiny gold crown; diagonal boss trophy, no face, no dripping or floating particles. |

PNG ทุกภาพเป็นกริดคม ขอบว่างอย่างน้อย 2 px alpha0/255 ไม่มีกรอบหรือข้อความบนตัวไอคอน Common ไม่เพิ่มอัญมณีหรู/แสง/ประกาย ส่วน matte lavender-blue stone ของ wand/staff เป็น identity ดั้งเดิมตาม N21 ที่ prompt35 ระบุ และ small brass detail เป็น set mark ตาม revision07f6189

ภาพรวมแสดงของแต่ละเซตบนช่องระดับที่ตรงกันที่ ×4; แถว old → new ใช้ภาพ runtime เดิมเป็นหลักฐานอ่านอย่างเดียว; แถวล่างแสดงทุกภาพที่ ×1 และ ×2 ตรวจ npm run art ได้ exact x32 -> 32x32 ครบ 13/13; เทียบทุกพิกเซลขยายกลับ 13631488 พิกเซลกับ pipeline แล้ว RGBA ตรงครบ ไม่มีสีหรือขอบเพิ่ม


## สเปกล่าสุดและการเทียบ N21

ระหว่างทำงาน prompt35 เปลี่ยนใน revision `07f6189`: ชุด Apprentice เปลี่ยนเป็น dusky-violet cloth / oak / brown leather / small brass detail จึงปรับก่อนส่ง: robe และ slippers เปลี่ยนเฉพาะพาเลตผ้าเป็นม่วงหม่น เพิ่มขอบหนัง/รายละเอียดทองเหลืองเล็กน้อย และลบ green leaf mark เก่าทั้งชุด ไม่ได้เผยแพร่ชุด blue/green เป็นงานเสร็จ

Hat Cloth และ Wizard Hat เทียบ actual `hat_cloth.png` / `hat_wizard.png` แล้ว ใช้ปีกกว้าง ยอดเตี้ยพับกลับไปซ้ายของ N21 ไม่วาดเป็นกรวยสูงแทน; Cloth เป็นม่วงกับแถบหนังน้ำตาล ส่วน Wizard เป็น deep-blue กับแถบทอง/หัวเข็มขัดดาวและขอบซับสีอ่อน สำหรับ wand/staff เทียบ actual N21 ทั้งห้าชิ้นของ N25 คง stone สี lavender-blue ด้านของ oak และ crystal สี pale-blue ของ wand ไม่เปลี่ยนเป็น green crystal

Spellbook คง blue cover ตาม catalog เพิ่ม dusky-violet binding เล็กน้อย สันหนังน้ำตาลและ brass clasp เข้าชุด ส่วน Arcane Tome ใช้ปกม่วง ตราดาวเงินและอัญมณีฟ้า/ขอบทอง ไม่มีอนุภาค ตอนนี้ N21 ยังขาด `off_book_spell.png`, `off_tome_arcane.png` ทั้งสอง icon เป็นดีไซน์ตั้งต้นสำหรับ offhand ภายหลัง

Staff Oak เริ่มจาก native N19 draft เดิม แก้เพียง 3 พิกเซลเป็น brass fitting ใต้ปมไม้ คงโครงร่าง สีเนื้อไม้ stone และ blue wrap ที่เจ้าของอนุมัติทั้งหมด Staff Star เริ่มจาก draft N19 legendary เดิม แก้ 30 พิกเซล: เพิ่ม cloth-wrap สีม่วงอ่อน/ขาวขนาดเล็กและยกความสว่าง/สีของ halo เดิมเล็กน้อย ไม่เปลี่ยนรูปดาวห้าแฉก ก้านทอง เกลียวเงิน สายแสงหรือพิกัดประกายทั้งเจ็ดของ N19 ไม่แก้ draft ต้นฉบับ

Robe Arcane ประสานคำบรรยายที่ต่างกัน: ใช้ outer deep-blue / silver edging ตามตัวไอเทม และ inner white/light-purple + gold trim/star ตามตระกูล Dawn Sage; gemstone clasp เรืองขอบหนึ่งพิกเซลและประกายภายนอกสามจุด Staff Star มีประกายเดิมเจ็ดจุดพร้อมสายแสง blue-violet พันก้าน ไม่มีการเรืองที่กลบรูปทรง Rare ไม่มีอนุภาคลอย รองเท้า Apprentice แก้ทิศทางด้วย built-in image edit ให้ปลายทั้งคู่หันขวาก่อนจัดกริด/แก้พาเลต รองเท้าทั้งคู่ของ Sage หันขวาตามโจทย์เช่นกัน

ผลตรวจส่งท้าย: npm run art ได้ exact ×32 → 32×32 ครบ 13/13; ตรวจ RGBA ทุกพิกเซลขยายกลับ 13631488 พิกเซลตรงกับ pipeline ทั้งหมด สีไม่เกิน20 (Staff Starไม่เกิน24), alpha0/255, ขอบว่าง2px รวมประกาย ทุก assets[].file เป็นbarefilenameและใช้path/grid/scaleตามschema prompt33 ไม่แก้ runtime, tools, src, registry หรือ N19 draft

Prompt รายภาพใหม่ทั้ง 11 ชิ้นที่ใช้ built-in image_gen และ correction ขั้นแคบอยู่ใน JSON; อีกสองภาพระบุ native edit ของ draft N19 พร้อม changed-pixel count และ hash ไม่ใช้ stock หรือภาพจากเกมอื่น ภาพอ้างอิงภายนอกทั้งหกไม่ได้อยู่ในบริบทนี้จึงใช้คำบรรยายและเรฟต้นฉบับของโครงการเท่านั้น
