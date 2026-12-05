# N28 — ไอคอนทุกคลาสทุ่งหญ้า — ขา แหวน และชุดเริ่มต้น

วันที่ 2026-12-05 · ส่ง 13/13 ภาพ · สไตล์ N19 ที่เจ้าของอนุมัติ · ยังไม่ลงทะเบียนและไม่อ้างว่าเข้าเกมแล้ว

![ภาพรวมแยกเซต เทียบเก่าและใหม่ พร้อมขนาดจริง](n28-gear-icons-meadow-shared.png)

สร้างภาพใหม่ทีละชิ้นด้วย built-in image_gen แล้วจัดกริด/พาเลตที่ native 32×32 ก่อนขยาย nearest-neighbour ×32 เป็น 1024×1024 ทุกภาพสร้างแยกทีละชิ้นในงาน N28 โดยใช้ N19 เป็นมาตรฐานสไตล์และเทียบ object identity กับ runtime เดิม ไม่ใช้ stock หรือภาพจากเกมอื่น ภาพอ้างอิงภายนอกหกภาพไม่อยู่ในบริบทนี้ จึงใช้คำบรรยายและภาพต้นฉบับของโครงการเท่านั้น

| ไฟล์ | ความหายาก | เซต | สี / เพดาน | หมายเหตุ |
|---|---|---|---|---|
| icon_gear_headband_leather.png | common | wanderer | 18 / 20 | Actual N21 plain brown leather band/knot identity, drawn around an invisible head; no hair, face, gems or metal ornaments. |
| icon_gear_tunic_leather.png | common | wanderer | 19 / 20 | Plain brown leather short tunic, beige front laces, no body inside; clean coherent leather folds, no added gem/glow. |
| icon_gear_boots_leather.png | common | wanderer | 19 / 20 | Pair of natural brown leather boots, one slightly behind; both toes face right, plain soles/straps and beige stitching. |
| icon_gear_pants_cloth.png | common | wanderer | 18 / 20 | Two front-facing beige cloth trouser legs with rope belt, empty garment without torso or boots. |
| icon_gear_ring_ruby.png | common | wanderer | 18 / 20 | Simple gold ring keeps its intrinsic dull red ruby from named catalog identity. This is a row-specific exception to common no-added-gem; no ornate fitting, glow or particles. |
| icon_gear_greaves_iron.png | common | roadGuard | 19 / 20 | Pair of plain grey shin plates with brown leather straps and modest bronze fastenings; no gem or gold ornament. |
| icon_gear_ring_guardian.png | common | roadGuard | 18 / 20 | Thick bronze signet ring with small shield engraving, no gemstone. Bronze light/shadow make the indented badge readable. |
| icon_gear_pants_bandit.png | common | banditTake | 19 / 20 | Dark patched brown leather trousers with one red cloth knee patch; plain practical bandit loot, no gems/glow. |
| icon_gear_ring_bandit.png | common | banditTake | 19 / 20 | Simple dull gold band with intrinsic small dull red stone and a notch per current catalog; older runtime green stone replaced by specified red, no added ornament/glow. |
| icon_gear_pants_traveler.png | rare | sunTraveler | 20 / 20 | Tan trousers, knee patches, rolled brown belt and gold stitching; one small clean green belt gem links the set's emerald ring, no particles. |
| icon_gear_ring_emerald.png | rare | sunTraveler | 19 / 20 | Simple chunky gold band with one round green gem, refined fittings and crisp shine; no glow or floating particles. |
| icon_gear_greaves_plate.png | rare | goldenGuard | 20 / 20 | Two steel thigh/shin plates, riveted joints and gold trim; one small orange sun gem set in a knee fitting, no particles. |
| icon_gear_ring_sun.png | epic | goldenGuard | 19 / 20 | Thick gold band, round orange sun gem and our own eight-ray sun setting; bright one-pixel warm halo with three controlled exterior sparkles. |

PNG ทุกภาพเป็นกริดคม ขอบว่างอย่างน้อย 2 px alpha0/255 ไม่มีกรอบหรือข้อความบนตัวไอคอน Common ไม่เพิ่มอัญมณีหรู/แสง/ประกาย ส่วน red stone ใน Ruby Ring และ Bandit Ring เป็น intrinsic item ตามแถว catalog ไม่ลบจนเปลี่ยนชื่อไอเทม Guardian Ring เป็น engraving ไม่มี gem

ภาพรวมแสดงของแต่ละเซตบนช่องระดับที่ตรงกันที่ ×4; แถว old → new ใช้ภาพ runtime เดิมเป็นหลักฐานอ่านอย่างเดียว; แถวล่างแสดงทุกภาพที่ ×1 และ ×2 ตรวจ npm run art ได้ exact x32 -> 32x32 ครบ 13/13; เทียบทุกพิกเซลขยายกลับ 13631488 พิกเซลกับ pipeline แล้ว RGBA ตรงครบ ไม่มีสีหรือขอบเพิ่ม


เทียบ N21 จริง: headband ใช้หนังสีน้ำตาล เส้นโค้งและปมด้านซ้าย/หลังตาม `hat_headband_leather.png` โดยไม่มีผมหรือใบหน้า ส่วนอีก 12 ชิ้นไม่มีภาพ on-hero ที่ตารางระบุให้เทียบ (แหวนไม่แสดงบนตัวละคร) จึงใช้ catalog เป็นตัวกำหนดรูปทรง ไม่มี N21 reference ค้างรอในงานนี้

ข้อเลือกตามกฎ: Bandit Ring เปลี่ยนหินเขียวจาก runtime เก่าเป็นหินแดงตาม catalog ปัจจุบัน; Ruby/Bandit เก็บหิน intrinsic แต่ไม่เพิ่มอัญมณีหรือแสง Common. Traveller belt ใช้ emerald เล็กหนึ่งเม็ด และ Plate Greaves ใช้ orange gem ที่หัวเข่าข้างเดียวเพื่อให้ rare มี fitting+gem และสื่อครอบครัวเซต ข้อความ set ที่พูดถึง warm sparkles ไม่ใส่ให้ rare เพราะ rarity ladder กำหนดห้าม particles. Sun Ring epic ใช้ตราอาทิตย์แปดแฉกสั้นของโครงการ ขอบ gem เหลืองอุ่นและประกายควบคุม 3 จุด

หลังลดสี จัดสี gem บนเข็มขัด/หัวเข่าใน native grid กลับให้เขียว/ส้มชัดโดยไม่เปลี่ยน identity; ลบ glint ที่ติดจาก source ก่อนใส่ 3 native sparks. สีสูงสุด 20 ทุกภาพ. JSON เก็บ bare filename พร้อม path, palette, source/prompt hashes, prompt ต่อภาพ, rarity/sparkles และผลตรวจจริงครบ
