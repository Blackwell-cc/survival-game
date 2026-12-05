# N31 — ไอคอนนักฆ่าทุ่งหญ้า (เตรียมไว้)

วันที่ 2026-12-05 · ส่ง 6/11 ภาพ · สไตล์ N19 ที่เจ้าของอนุมัติ · ยังไม่ลงทะเบียนและไม่อ้างว่าเข้าเกมแล้ว

![ภาพรวมแยกเซต เทียบเก่าและใหม่ พร้อมขนาดจริง](n31-gear-icons-meadow-assassin.png)

สร้างภาพใหม่ทีละชิ้นด้วย built-in image_gen แล้วจัดกริด/พาเลตที่ native 32×32 ก่อนขยาย nearest-neighbour ×32 เป็น 1024×1024 ทุกภาพสร้างแยกทีละชิ้นในงาน N31 โดยใช้ N19 เป็นมาตรฐานสไตล์และเทียบ object identity กับ runtime เดิม ไม่ใช้ stock หรือภาพจากเกมอื่น ภาพอ้างอิงภายนอกหกภาพไม่อยู่ในบริบทนี้ จึงใช้คำบรรยายและภาพต้นฉบับของโครงการเท่านั้น

| ไฟล์ | ความหายาก | เซต | สี / เพดาน | หมายเหตุ |
|---|---|---|---|---|
| icon_gear_dagger_bandit.png | common | meadowBandit | 17 / 20 | Recognisable short curved dagger, now dark steel with moss-green wrap and plain brass guard per current catalog. Future N21 weapon design is set by this icon. |
| icon_gear_knife_parry.png | common | meadowBandit | 17 / 20 | Broad short knife and hooked guard, moss/brown wrap; reverse grip describes its use. Inventory keeps the common 45-degree blade-up-right pose required for left-hand knives. |
| icon_gear_headband_bandit.png | common | meadowBandit | 19 / 20 | Matches actual N21 muted moss-green low cloth band, knot and two short tails on left/back, on invisible head. Older runtime icon is brighter green with knot on right. |
| icon_gear_vest_bandit.png | common | meadowBandit | 19 / 20 | Moss patched cloth over brown leather; one plain ochre buckle. Empty garment, no body inside, no added gem/glow. |
| icon_gear_boots_bandit.png | common | meadowBandit | 19 / 20 | Two brown soft-sole boots, both facing right, folded moss cuffs and visible repair patch; no gem or glow. |
| icon_gear_dagger_steel.png | rare | highwayman | 19 / 20 | Slim bright-steel blade, dark-purple/red leather grip, gold fittings and one crimson gem. No particles; future N21 weapon follows this design. |

PNG ทุกภาพเป็นกริดคม ขอบว่างอย่างน้อย 2 px alpha0/255 ไม่มีกรอบหรือข้อความบนตัวไอคอน Common มีเพียง brass fittings ที่ระบุใน catalog ไม่เพิ่ม gem/glow/particles. Rare มี gold fittings และ crimson gem หนึ่งเม็ด ไม่มี particles แม้คำสรุปเซตกล่าวถึง glint.

ภาพรวมแสดงของแต่ละเซตบนช่องระดับที่ตรงกันที่ ×4; แถว old → new ใช้ภาพ runtime เดิมเป็นหลักฐานอ่านอย่างเดียว; แถวล่างแสดงทุกภาพที่ ×1 และ ×2 ตรวจ npm run art ได้ exact x32 -> 32x32 ครบ 6/6; fullRGBA ทุกพิกเซลรวม 6291456 พิกเซลตรง pipeline ครบ ไม่มีสี/ขอบเพิ่ม


N21 ที่เทียบจริง: hat_headband_bandit.png SHA256 6bea3a92bb77dcc4c9198fe2074f292293d2f40174b14cb8bbb374cf242d210e; knot/tails อยู่ซ้ายหลัง เขียว moss หม่น. Runtime เก่าเป็นเขียวสว่างและปมขวา เปลี่ยนตาม N21/current catalog. hat_highway.png ยังไม่มี (ไม่ใช่ hood_shadow); wpn/offhand ตามแถวเป็น later by design จึงใช้ icon กำหนดรูปทรงให้ N21 ในอนาคต

มีด parry ใช้ 45° ปลายขึ้นขวาตาม pose rule ของมีดมือซ้าย โดย hooked guard สื่อ reverse-grip use. Common brass guard/buckle เป็นรายละเอียดที่ catalog ระบุ จึงคงไว้แบบเรียบ ไม่มี added gems/glow/sparks. Rare ไม่ใส่อนุภาคแม้คำสรุปเซตกล่าวถึง warm glint; ใช้ attached metal highlight กับ crimson gem. DaggerSteel จัดสี gem ที่อยู่ใน source กลับใน native grid ให้ชัดหลังลดสี ไม่เปลี่ยน identity
