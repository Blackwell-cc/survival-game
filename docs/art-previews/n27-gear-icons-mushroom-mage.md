# N27 — ไอคอนของสวมใส่จอมเวท ป่าเห็ด

2026-12-05 · 11/11 ชิ้น · สไตล์ N19 ที่เจ้าของอนุมัติ ใช้ภาพใหม่ต้นฉบับแยกต่อชิ้น แล้วเก็บงานกริด native ด้วย JS ไม่อ้างว่าเลือกหรือรวมเข้าเกมแล้ว

![glowcap และ sporeCourt ขนาด ×4 กับขนาดจริง ×1/×2](n27-gear-icons-mushroom-mage.png)

| ไฟล์ | เซต | ระดับ | สี / ≤20 | สปอร์ลอย |
|---|---|---|---|---|
| icon_gear_wand_twig.png | glowcap | common | 14 | 0 |
| icon_gear_spellbook_moss.png | glowcap | common | 13 | 0 |
| icon_gear_cap_mushroom.png | glowcap | common | 12 | 0 |
| icon_gear_robe_moss.png | glowcap | common | 13 | 0 |
| icon_gear_boots_moss.png | glowcap | common | 15 | 0 |
| icon_gear_wand_spore.png | sporeCourt | rare | 15 | 0 |
| icon_gear_tome_spore.png | sporeCourt | rare | 19 | 0 |
| icon_gear_hat_spore.png | sporeCourt | rare | 18 | 0 |
| icon_gear_cloak_spore.png | sporeCourt | epic | 19 | 3 |
| icon_gear_boots_wind.png | sporeCourt | rare | 19 | 0 |
| icon_gear_staff_arcane.png | sporeCourt | epic | 18 | 3 |

PNG 1024×1024 เป็นกริดจริง 32×32 ขยายตรง ×32 alpha 0/255 พิกเซลทั้งหมดในแถว/คอลัมน์ 2–29 ขอบร่วม #1c1725 เงาด้านใน #33283f แสงซ้ายบน วัสดุแรเงาคลัสเตอร์ 3–4 ระดับ ไม่มี AA หรือพื้นหลังติดชิ้น

glowcap ใช้เขียวมอส น้ำตาลหม่น ครีมและตะเข็บม่วงจิ๋วร่วมกัน ไม่มีอัญมณี แสงเรืองหรืออนุภาค หมวกเห็ดตาม N21 เป็นเฉพาะหมวกแดงจุดครีมขอบน้ำตาล ไม่มีหน้าหรือก้านตัวเห็ด คฑากิ่งตามภาพจริง N21 เป็นกิ่งน้ำตาลปลายตาไม้เขียวอมฟ้าเล็ก จึงไม่ทำปลายเป็นอัญมณีหรือเห็ดแดงขนาดใหญ่

sporeCourt ใช้ม่วง เงินและ cyan-pink ตามลำดับความหายาก โดยของ rare ไม่มีอนุภาคภายนอก คำว่า drifting/floating spores ในแคตตาล็อกจึงใช้จุดฝังติดวัสดุแทนตาม prompt 33 ที่มีลำดับเหนือกว่า ของ epic เท่านั้นมีส่วนเรืองพร้อม halo คม 1 px และสปอร์ teal ลอย 3 จุด สีเด่นกว่า N19 เล็กน้อย ไม่กลบทรง

ตรวจภาพ N21 จริงครบก่อนผลิต: wpn_wand_twig.png, wpn_wand_spore.png, hat_cap_mushroom.png, hat_spore.png, wpn_staff_arcane.png คฑาสปอร์จึงคงด้ามม่วง ปลอกทอง ปลายชมพูแทน silver ตามข้อความเก่า; หมวกสปอร์เป็นหมวกพับซ้ายสีม่วง แถบทอง อัญมณี cyan ตาม actual แทนโดมเห็ด/ขอบเงิน; staffArcane คงด้ามน้ำเงินเข้ม ง่ามทองโค้งและอัญมณีม่วงตาม actual สมุด moss/spore เป็นแบบสำหรับ offhand ภายหลัง ไม่มี N21 ปัจจุบันให้เทียบ ไม่พบ N21 อ้างอิงที่ขาดในรอบส่งนี้

ตรวจ npm run art -- --out=art/.scratch/n27/check ครบ 11 ไฟล์ ผ่าน exact x32 pixel grid → 32×32 ทั้งหมด ตรวจ RGBA ทุกพิกเซลใน PNG ขยาย 11×1,048,576 พิกเซลตรง native และผล pipeline RGBA ตรง native ทุกไฟล์ สี/alpha/ขอบผ่าน พาเลต พิกัดสปอร์ promptจริง SHA-256 และผลตรวจอยู่ใน [JSON](n27-gear-icons-mushroom-mage.json) ทุก assets[].file เป็น bare filename, path เก็บ art/incoming/... พร้อม grid [32,32], scale 32

ครบทั้ง 11 ชิ้นตามรายการแล้ว ไม่แก้ทะเบียน src tools public/assets tasks coord หรือไฟล์งานอื่น Claude ลงทะเบียนและนำเข้าเกมภายหลัง
