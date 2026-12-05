# N32 — ไอคอนนักบวชทุ่งหญ้า (เตรียมไว้)

วันที่ 2026-12-05 · ส่ง 6/11 ภาพ · สไตล์ N19 ที่เจ้าของอนุมัติ · ยังไม่ลงทะเบียนและไม่อ้างว่าเข้าเกมแล้ว

![ภาพรวมแยกเซต เทียบเก่าและใหม่ พร้อมขนาดจริง](n32-gear-icons-meadow-cleric.png)

สร้างภาพใหม่ทีละชิ้นด้วย built-in image_gen แล้วจัดกริด/พาเลตที่ native 32×32 ก่อนขยาย nearest-neighbour ×32 เป็น 1024×1024 ทุกภาพสร้างแยกทีละชิ้นในงาน N32 โดยใช้ N19 เป็นมาตรฐานสไตล์และเทียบ object identity กับ runtime เดิม ไม่ใช้ stock หรือภาพจากเกมอื่น ภาพอ้างอิงภายนอกหกภาพไม่อยู่ในบริบทนี้ จึงใช้คำบรรยายและภาพต้นฉบับของโครงการเท่านั้น

| ไฟล์ | ความหายาก | เซต | สี / เพดาน | หมายเหตุ |
|---|---|---|---|---|
| icon_gear_mace_wood.png | common | chapelAcolyte | 18 / 20 | Short oak club with round blunt wooden studs and plain thin matte ochre-gold ring below head; no gem/glow. Future N21 mace design is set by icon. |
| icon_gear_buckler_sun.png | common | chapelAcolyte | 19 / 20 | Small round white/wood buckler and plain gold original eight-ray sun. Row-specific gold emblem stays simple, without gem/glow; future offhand follows icon. |
| icon_gear_hood_acolyte.png | common | chapelAcolyte | 19 / 20 | Empty cream linen hood, yellow cloth trim and tiny wheat-ear stitch. Actual N21 acolyte hood not yet present; catalog defines it. |
| icon_gear_robe_linen.png | common | chapelAcolyte | 19 / 20 | Plain cream linen robe with wide sleeves and matte golden-yellow rope belt. Empty garment, no gems or rich gold borders. |
| icon_gear_boots_acolyte.png | common | chapelAcolyte | 19 / 20 | Pair of empty cream cloth sandals, thin brown straps and soft soles. Both point right, no human feet/skin/toes inside. |
| icon_gear_mace_iron.png | rare | sunriseCleric | 20 / 20 | Blunt flanged steel head, white wrap, clean gold fitting and one amber gem. No glow/halo/particles; future N21 follows icon design. |

PNG ทุกภาพเป็นกริดคม ขอบว่างอย่างน้อย 2 px alpha0/255 ไม่มีกรอบหรือข้อความบนตัวไอคอน Common คง thin gold ring, sun/yellow trim และ rope belt แบบเรียบตาม catalog ไม่เพิ่ม gem/glow/particles. Rare มี gold fittings และ amber gem หนึ่งเม็ด ไม่มี halo/particles แม้คำสรุปเซตกล่าวถึง warm glow. ใช้เฉพาะตราอาทิตย์แปดแฉกของโครงการและรวงข้าว ไม่ใช้เครื่องหมายศาสนาจริง.

ภาพรวมแสดงของแต่ละเซตบนช่องระดับที่ตรงกันที่ ×4; ทุกภาพเป็นของใหม่จึงไม่มีแถว old → new; แถวล่างแสดงทุกภาพที่ ×1 และ ×2 ตรวจ npm run art ได้ exact x32 -> 32x32 ครบ 6/6; fullRGBA ทุกพิกเซลรวม 6291456 พิกเซลตรง pipeline ครบ ไม่มีสี/ขอบเพิ่ม


N21 ที่ดูจริง: hat_hood_sun.png SHA256 133ac2d2d05754737a28e9dd0ad1417ac5d515a65368baf603ee375e24f1ce15; คราวน์โค้งต่ำ cream-white ขอบทอง ตราsunที่browขวาบน. hat_hood_acolyte.png ยังไม่มี จึงยึดcatalogและใช้iconกำหนดdesignต่อ. wpn/offhandตามแถวเป็นlaterโดยตั้งใจ ไม่ใช่ข้อขัดข้อง

Common คงรายละเอียด thin gold ring/buckler sun/yellow trim/wheat stitch/gold rope belt ที่แถวระบุ โดยเป็นmatte/เรียบ ไม่มีgem/glow/sparks. Sunเป็นวงกลมกับ8แฉกสั้นของโครงการ ไม่ใช้กากบาทหรือสัญลักษณ์ศาสนาจริง. Sandalsว่างไม่มีเท้า/ผิว/นิ้วคน, ทั้งคู่หันขวา; ชุดและฮู้ดไม่มีร่างข้างใน. MaceIronคืนสีamber gemจากsourceให้แยกจากgold fittingชัดหลังลดสี เป็นgemติดตัว1เม็ด ไม่มีhalo/particlesแม้คำสรุปเซตกล่าวถึงwarm glow
