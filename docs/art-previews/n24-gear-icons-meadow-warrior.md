# N24 — ไอคอนนักรบทุ่งหญ้าและของบอส

วันที่ 2026-12-05 · ส่ง 14/14 ภาพ · สไตล์ N19 ที่เจ้าของอนุมัติ · ยังไม่ลงทะเบียนและไม่อ้างว่าเข้าเกมแล้ว

![ภาพรวมแยกเซต เทียบเก่าและใหม่ พร้อมขนาดจริง](n24-gear-icons-meadow-warrior.png)

สร้างภาพใหม่ทีละชิ้นด้วย built-in image_gen แล้วจัดกริด/พาเลตที่ native 32×32 ก่อนขยาย nearest-neighbour ×32 เป็น 1024×1024 สำหรับดาบเหล็กและเกราะเหล็กเริ่มจาก draft N19 เดิมและแก้เฉพาะรายละเอียดตามตาราง เพื่อคง identity ของภาพที่อนุมัติ ไม่ใช้ stock หรือภาพจากเกมอื่น ภาพอ้างอิงภายนอกหกภาพไม่อยู่ในบริบทนี้ จึงใช้คำบรรยายและภาพต้นฉบับของโครงการเท่านั้น

| ไฟล์ | ความหายาก | เซต | สี / เพดาน | หมายเหตุ |
|---|---|---|---|---|
| icon_gear_sword_iron.png | common | ironRecruit | 20 / 20 | Start from approved N19 sword: retain silhouette/material shading, add a small gold guard matching N21 and thin green leather stitch. N21 small gold guard is the row-specific exception to common plain metal. |
| icon_gear_shield_wood.png | common | ironRecruit | 18 / 20 | N21 shield PNG pending at first draw: follow prompt30/34 and established Warrior default shield identity (red painted wood, silver rim, gold eight-ray sun), rather than conflicting unpainted wood catalog. |
| icon_gear_helm_iron.png | common | ironRecruit | 19 / 20 | N21 helm PNG pending at first draw; round iron dome, cheek guards and short nose guard from catalog, with a tiny green leather fastening. |
| icon_gear_armor_iron.png | common | ironRecruit | 19 / 20 | Approved N19 iron armor identity and palette retained; only a thin green stitch on a leather strap is added. |
| icon_gear_boots_iron.png | common | ironRecruit | 18 / 20 | Natural brown leather, iron toes/shin plates and thin green stitch; no gem/glow/particles. |
| icon_gear_greatsword_iron.png | common | ironRecruit | 19 / 20 | Broad dark steel blade, plain iron guard and long brown grip match N21; tiny green stitch only. |
| icon_gear_sword_knight.png | rare | caravanGuard | 18 / 20 | N21 silver-blue straight blade, gold guard, blue wrap and one sapphire gem; wheel engraving echoes the set, no particles. |
| icon_gear_shield_tower.png | rare | caravanGuard | 20 / 20 | Follow N21 when delivered: tall blue-steel shield, gold rim, simple blue badge; catalog wheel/sun gem adds set identity. |
| icon_gear_helm_caravan.png | rare | caravanGuard | 19 / 20 | N21 row difference wins: bronze-brown helmet with blue band, with refined gold fittings/sun-wheel gem, not silver steel and yellow plume. |
| icon_gear_armor_caravan.png | epic | caravanGuard | 19 / 20 | Polished steel, gold trim, yellow tabard, round sun gem/wagon-wheel badge; brighter warm halo and three sparkles. |
| icon_gear_boots_caravan.png | rare | caravanGuard | 18 / 20 | Steel-capped boots, yellow cuffs, gold trim and one shared sun gem; no floating sparkles. |
| icon_gear_greatsword_sun.png | legendary | caravanGuard | 23 / 24 | N21 broad gold-steel blade, red wrap, short ray guard/orange sun gem; icon adds clear warm halo, wrapped sunlight and seven sparkles. |
| icon_gear_sword_slime.png | rare | bossSingles | 18 / 20 | N21 firm green jelly blade/core and green-gold guard, brown grip, one green gem; cute clean silhouette instead of catalog drips, no particles. |
| icon_gear_club_chief.png | rare | bossSingles | 18 / 20 | Follow N21 brown wooden club and rounded iron studs instead of catalog spikes; narrow red wrap remains trophy accent. Rare small gem fitting, no particles. |

PNG ทุกภาพเป็นกริดคม ขอบว่างอย่างน้อย 2 px alpha0/255 ไม่มีกรอบหรือข้อความบนตัวไอคอน Common ไม่เพิ่มอัญมณี/แสง/ประกาย ส่วน gold guard และโล่หน้าแดงตราsunเป็นข้อยกเว้นเฉพาะแถว N21 ใน prompt34 ไม่ตีความเป็นเกรด rare

ภาพรวมแสดงของแต่ละเซตบนช่องระดับที่ตรงกันที่ ×4; แถว old → new ใช้ภาพ runtime เดิมเป็นหลักฐานอ่านอย่างเดียว; แถวล่างแสดงทุกภาพที่ ×1 และ ×2 ตรวจ npm run art ได้ exact x32 -> 32x32 ครบ 14/14; เทียบทุกพิกเซลขยายกลับ 14680064 พิกเซลกับ pipeline แล้ว RGBA ตรงครบ ไม่มีสีหรือขอบเพิ่ม

## การเทียบ N21 และรายละเอียดที่เลือกตามสเปก

เทียบไฟล์อาวุธ N21 ที่ส่งแล้วกับไอคอนครบทั้ง 6 ชิ้นของ N24 ในด้านรูปทรง/สีหลัก: sword_iron, sword_knight, sword_slime, greatsword_iron, greatsword_sun, club_chief (ส่วน axe_battle อยู่ในชุดอื่น ไม่ใช่ไอคอน N24) โดยคงดาบเหล็ก guard ทองเล็ก ดาบสไลม์เป็นเจลลี่แข็งสีเขียว และกระบองปุ่มเหล็กกลมแทนหนาม ไอคอนเพิ่มวัสดุ/อัญมณีตาม rarity และรายละเอียด set mark ที่ภาพบนตัวมีพื้นที่ไม่พอ

ตอนตรวจส่งท้ายยังไม่มี N21 สี่ไฟล์: `off_shield_wood.png`, `hat_helm_iron.png`, `off_shield_tower.png`, `hat_helm_caravan.png` จึงยึด prompt30/34 และของเดิมบนตัวฮีโร่ ไม่อ้างว่าเทียบไฟล์ที่ยังไม่มีแล้ว โล่ไม้ใช้หน้าแดง ขอบเงิน ตราดวงอาทิตย์ทองตาม Warrior default และโจทย์ N21; โล่หอคอยใช้ blue-steel ขอบทอง/ตราเพชรฟ้าตาม N21; หมวกกองเกวียนใช้ bronze-brown กับ blue band ตาม row difference แทน steel/yellow plume ใน catalog ต้องให้ Claude เทียบอีกครั้งเมื่อ N21 ชุดหมวก/โล่มาถึง

ดาบเหล็กเริ่มจาก N19 เดิม เปลี่ยน 26 พิกเซลบนกริด 32×32: รายละเอียด guard ทอง/green stitch และรวมเฉดเหล็กที่ใกล้กันมาก `#878394` เป็น `#838091` เพื่อรักษาเพดาน 20 สี โครงร่างยังเดิมทุกพิกเซล เกราะเหล็กเปลี่ยนเพียง 2 พิกเซลเป็น green stitch บนสายหนัง ใช้พาเลต/รายละเอียดและโครงร่าง N19 เดิม ไม่สร้าง identity ใหม่

Epic armor มีประกายนอกชิ้น 3 จุด; legendary sun greatsword มี 7 จุด พร้อม halo สีทองอ่อนติดขอบและสายแสงพันรอบใบ/ด้าม เก็บรูปทรงให้อ่านออก สีสดกว่า N19 เล็กน้อย ทุกส่วนรวมประกายยังอยู่ในแถว/คอลัมน์ 2–29 ส่วน rare ไม่มีอนุภาคลอย กระบอง rare เติมหมุดอัญมณีอำพันเม็ดเล็กที่ปลอกล่างตาม rarity ladder โดยยังคงเนื้อไม้/ห่วงเหล็กของ N21

ผลตรวจส่งท้าย: `npm run art -- --out=art/.scratch/n24/check` ผ่าน 14/14 เป็น exact ×32 → 32×32 และตรวจ RGBA ทุกพิกเซลขยายกลับรวม 14,680,064 พิกเซลตรงกับ pipeline ทั้งหมด ไม่มีการแก้ runtime, tools, registry, src หรือ N19 draft เดิม ภาพชุดแรก 7 ชิ้นที่ส่งใน commit `2bc6ee2` ไม่เปลี่ยนระหว่างทำกลุ่มสอง

Prompt รายภาพที่สร้างด้วย built-in image_gen ทั้ง 12 ชิ้น พร้อม hash ของต้นฉบับละเอียดอยู่ใน JSON ส่วน 2 ชิ้นที่ใช้ draft N19 ระบุวิธี native edit และจำนวนพิกเซลที่แก้ไว้แยก ไม่ใช้/ไม่เผยแพร่ภาพอ้างอิงของผู้อื่น
