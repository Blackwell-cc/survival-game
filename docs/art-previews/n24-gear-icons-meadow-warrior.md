# N24 — ไอคอนนักรบทุ่งหญ้าและของบอส

วันที่ 2026-12-05 · ส่ง 7/14 ภาพ · สไตล์ N19 ที่เจ้าของอนุมัติ · ยังไม่ลงทะเบียนและไม่อ้างว่าเข้าเกมแล้ว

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

PNG ทุกภาพเป็นกริดคม ขอบว่างอย่างน้อย 2 px alpha0/255 ไม่มีกรอบหรือข้อความบนตัวไอคอน Common ไม่เพิ่มอัญมณี/แสง/ประกาย ส่วน gold guard และโล่หน้าแดงตราsunเป็นข้อยกเว้นเฉพาะแถว N21 ใน prompt34 ไม่ตีความเป็นเกรด rare

ภาพรวมแสดงของแต่ละเซตบนช่องระดับที่ตรงกันที่ ×4; แถว old → new ใช้ภาพ runtime เดิมเป็นหลักฐานอ่านอย่างเดียว; แถวล่างแสดงทุกภาพที่ ×1 และ ×2 ตรวจ npm run art ได้ exact x32 -> 32x32 ครบ 7/7; เทียบทุกพิกเซลขยายกลับ 7340032 พิกเซลกับ pipeline แล้ว RGBA ตรงครบ ไม่มีสีหรือขอบเพิ่ม
