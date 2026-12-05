# N31 — ไอคอนนักฆ่าทุ่งหญ้า (เตรียมไว้)

วันที่ 2026-12-05 · ส่ง 11/11 ภาพ · สไตล์ N19 ที่เจ้าของอนุมัติ · ยังไม่ลงทะเบียนและไม่อ้างว่าเข้าเกมแล้ว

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
| icon_gear_knife_throwing.png | rare | highwayman | 20 / 20 | Three small knives fanned in dark-purple/red leather sheath, gold fittings and one crimson fitting gem; no particles. Future offhand follows icon design. |
| icon_gear_hood_highway.png | rare | highwayman | 20 / 20 | Deep-purple empty hood, gold trim and three gold studs, one crimson clasp gem. Hat_highway not yet present; follows catalog, not hood_shadow (different design). |
| icon_gear_vest_highway.png | epic | highwayman | 19 / 20 | Short dark-red leather coat, high purple collar, gold buttons and warm glowing fitting/halo with three controlled warm sparks. |
| icon_gear_boots_highway.png | rare | highwayman | 20 / 20 | Two knee-high dark leather boots, purple cuffs and gold buckle; one crimson fitting gem, no particles. |
| icon_gear_dagger_shadow.png | legendary | highwayman | 22 / 24 | Long curved dark dagger, bright violet edge/halo and wrapped violet shadow wisp, seven controlled sparkles; original rounded blade design without gore/bone motifs. |

PNG ทุกภาพเป็นกริดคม ขอบว่างอย่างน้อย 2 px alpha0/255 ไม่มีกรอบหรือข้อความบนตัวไอคอน Common มีเพียง brass fittings ที่ระบุใน catalog ไม่เพิ่ม gem/glow/particles. Rare มี gold fittings และ crimson gem หนึ่งเม็ด ไม่มี particles แม้คำสรุปเซตกล่าวถึง glint.

ภาพรวมแสดงของแต่ละเซตบนช่องระดับที่ตรงกันที่ ×4; แถว old → new ใช้ภาพ runtime เดิมเป็นหลักฐานอ่านอย่างเดียว; แถวล่างแสดงทุกภาพที่ ×1 และ ×2 ตรวจ npm run art ได้ exact x32 -> 32x32 ครบ 11/11; fullRGBA ทุกพิกเซลรวม 11534336 พิกเซลตรง pipeline ครบ ไม่มีสี/ขอบเพิ่ม


N21 ที่เทียบจริง: hat_headband_bandit.png SHA256 6bea3a92bb77dcc4c9198fe2074f292293d2f40174b14cb8bbb374cf242d210e; knot/tails อยู่ซ้ายหลัง เขียว moss หม่น. Runtime เก่าเป็นเขียวสว่างและปมขวา เปลี่ยนตาม N21/current catalog. hat_highway.png ยังไม่มี (ไม่ใช่ hood_shadow); wpn/offhand ตามแถวเป็น later by design จึงใช้ icon กำหนดรูปทรงให้ N21 ในอนาคต

มีด parry ใช้ 45° ปลายขึ้นขวาตาม pose rule ของมีดมือซ้าย โดย hooked guard สื่อ reverse-grip use. Common brass guard/buckle เป็นรายละเอียดที่ catalog ระบุ จึงคงไว้แบบเรียบ ไม่มี added gems/glow/sparks. Rare ไม่ใส่อนุภาคแม้คำสรุปเซตกล่าวถึง warm glint; ใช้ attached metal highlight กับ crimson gem. DaggerSteel จัดสี gem ที่อยู่ใน source กลับใน native grid ให้ชัดหลังลดสี ไม่เปลี่ยน identity

ครบ11/11: มีดปาเห็น3ใบ, ฮู้ดไม่มีหน้า/ผม มีgold studs3จุด, รองเท้าทั้งคู่หันขวา. Epic coatมี attached pale warm halo รอบbrooch และประกายควบคุม3จุด; Shadowfangมี violet edge+halo กับ wisp พันรอบ blade/grip และประกาย7จุด วัดพิกเซลทั้งหมดอยู่2..29. ลบsourcefloating glintsก่อนใส่ native effects. คืนสีcrimson gem จากsourceให้rareทั้ง3ชิ้นท้ายอ่านชัด โดยลดเฉดม่วง/แดงซ้ำเพื่อรักษาเพดาน20; สีหนังแดงเข้มไม่ถูกรวมกับเส้นขอบ. Legendary22/24สี

ตรวจท้ายงานแล้ว hat_highway.png ยังไม่มี จึงยึดcatalogตามprompt ไม่ใช้hood_shadowแทน. การมีN21 hand artภายหลังเป็นงานที่ icon กำหนดdesignไว้ ไม่ใช่ข้อขัดข้อง. Previewเป็นภาพส่งต่อ ไม่ใช่การลงทะเบียนหรือการแสดงผลเข้าเกมจริง
