# N54-M2 — neutral checkpoint

ผู้ร่ายไฟและอัศวินขี่ม้าตามสองตัวที่เจ้าของเลือกในแถวล่างของ poster พร้อมให้หัวหน้าตรวจ identity ก่อนทำ move4/attack4 ไม่มีตัวเลือก a/b ใหม่ และไม่ได้ใช้ guardian/drake ชุดเก่าที่ถูกปฏิเสธ

- Caster: faceless teal eyes, hooked hood, tattered robe, U-brazier staff, open free palm. Body ไม่มี externalfire; purple brazier/teal palm เป็น source และ PNG เลเยอร์แยก
- Mounted: rider+HORSE ทั้งตัว มีขาม้า 4 ขา บังเหียน อาน เท้าเหยียบ และธงครบ ใช้ตราดวงอาทิตย์แทน cult emblem ไม่มี drake/standing hero/กรอบ
- ภาพ raw 3 ไฟล์มาจาก built-in image_gen เก็บ bytes เดิม พร้อม exact prompt/path/SHA และ generation array ใน namespace แต่ละตัว
- Checkpoint PNG ใช้ technical nearest resample/alpha128 threshold/64-color cap จาก source เดียวทั้งตัว ไม่วาด body ทดแทน Raw เดิมมี alpha0..255; ข้อ alpha0/255 ใช้กับ checkpoint normalized PNG เท่านั้น
- Caster cell128/body104/world52/ground[64,120]; mounted cell256/body160/world80/ground[128,224] โดย body mounted ไม่นับยอดธง ทุกขอบรวมธงอยู่ในช่อง ยังเป็นข้อเสนอผลิต ไม่ใช่ owner stats/Code contract
- Preview native detail ใช้ nearest จำนวนเต็ม; บริบทล่างใช้ premultiplied bilinear0.84375 และ actual HERO5-v2 neutral0 body126.5625screen บน ground เดียวกัน ทั้งพื้นมืดและ grass (paired crops ของกล้อง FHD640world ไม่มีการซูมตัวให้เท่าฮีโร่)

สถานะ: รอ Head ตรวจ neutral2 ก่อนทำ authored walk4/attack4 และแยก animated skill layers; ยังไม่ canonical/incoming/registry และไม่อ้าง Code ACK/runtime integration

ทำซ้ำ proof: `node art/source/n54/selected-monsters/caster/checkpoint.mjs` จาก repo root อ่าน raw/prompt ทั้งหมดใน repo โดยไม่ต้องมี generator cache
