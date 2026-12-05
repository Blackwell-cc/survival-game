# N51 — ฮีโร่ 128 พิกเซล ครบชุด

ส่งรอบนี้: warrior (8 แผ่น 20 เฟรม) · รอ root ตรวจ/เผยแพร่ · ยังไม่กล่าวว่าเกมโหลดภาพใหม่แล้ว

[ภาพรวม](n51-hero-hd-sheets.png) · [ตรวจ default/base/mask](n51-hero-hd-mask-proof.png) · [ขนาดบนจอจริง](n51-hero-hd-game-view.png) · [จุดยึดและหลักฐาน](n51-hero-hd-sheets.json)

ทุกช่อง128×128 พิกเซลจริง เท้าต่ำสุด108 ร่าง88–96px สีรวมทั้งคลาสไม่เกิน32 alpha0/255 ไม่มีเงาฝังใน PNG. Default/base ใช้ร่างและท่าเดียวกัน ต่างเฉพาะอุปกรณ์/ร่างที่อุปกรณ์บังตาม mask ที่กำหนดไว้ล่วงหน้า ประกอบ default คืนจาก base และ RGBA replacement ได้ตรงทุกไบต์ แตกต่างนอก mask0พิกเซล.

Warrior default idle คัดลอก PNG N47 ที่เจ้าของผ่านแบบ byte-identical. ท่าวิ่งวาดใหม่ ก้าวกว้าง ยกเข่า สลับ contact/pass สองข้าง เปลี่ยนข้อเข่า-เท้า/ทิศปลายรองเท้าในcontact2 ให้เห็นขาอีกข้าง และคุมเงาแยกขาหน้า/หลัง หัวขึ้นลง1–2px ขารับน้ำหนักยังแตะ108. โจมตี3เฟรมและโดนตี1เฟรมวาดท่าข้อต่อ/ถ่ายน้ำหนักใหม่ ไม่หมุนหรือเลื่อน idle ทั้งตัว. โล่ใช้พิกเซลดีไซน์ N47 และตราอาทิตย์8แฉกเดิม ดาบเส้นตรงประกอบตรง grip แล้ววาดกำปั้นทับด้าม. ช่วงฟันตรงดาบ foreshorten เป็น30px เพื่ออยู่ในช่อง ร่างยัง92px.

ไกด์ต้นฉบับสร้างด้วย built-in image_gen โดยอ้างอิงเฉพาะ Warrior ของโปรเจกต์ ไม่ใช้ stock/ภาพเกมอื่น. Prompt/พาธผลจริง/hash อ้างอิงอยู่ JSON; ร่างและ gear replacements เก็บเป็นตารางพิกเซลใน art/source/n51-warrior-pixels.json เพื่อสร้างซ้ำด้วย Node ได้โดยไม่ต้องเรียกบริการหรือ Python. โค้ด N47/Pillow อ่านเป็นตัวอย่างเท่านั้น ไม่ได้รันแก้ภาพ.

| ไฟล์ | ขนาด | สี | SHA256 |
|---|---|---:|---|
| hero_warrior_default_idle_2f.png | 256×128 | 32 | a7855d801f8304548d03f8dbbf4eaccb614e1de0971685d8d7bb0fc6679c6af9 |
| hero_warrior_base_idle_2f.png | 256×128 | 32 | 3a758c7eba7e3f9fb120a0523f6c078eb7a3365d137f3849de5b6d358fa7e61d |
| hero_warrior_default_run_4f.png | 512×128 | 32 | 8d38709a8f5e69eeac0ee2f52881806e649510a3039ed5cd2d8b7f06b555cb85 |
| hero_warrior_base_run_4f.png | 512×128 | 32 | fe9de8f32a9f8e612c403dc23f9e6940f8f76dcef56eb6287bab454fc037705b |
| hero_warrior_default_attack_3f.png | 384×128 | 32 | 8213128aab30bb6197250315d88c01f1400cb1b2d5b1e4b6da23ae58a2cd44fe |
| hero_warrior_base_attack_3f.png | 384×128 | 32 | 3cbdcbd1faa6ba274dd8db25095b1d15ba904c1d38cac45c484d5a27e2bfa160 |
| hero_warrior_default_hurt_1f.png | 128×128 | 31 | 2e75f4730624144700b1db9c76c29f574fdc6c2e59315ce699c77cc75eede22c |
| hero_warrior_base_hurt_1f.png | 128×128 | 31 | cc98065c82de0afd5c807432edfc686f2ce5880a471be56f219a20b576b519e7 |

จุด grip/angle/front/fist/head/brim/offhand รายเฟรมอยู่ที่ warrior/mage → idle/run/attack/hurt ใน JSON และซ้ำใน asset frames เพื่อไม่ต้องคูณค่าจาก64เก่าอัตโนมัติ. กล่องนับขอบรวมทั้งสองด้าน. Base ไม่มีดาบ โล่ หมวกหรือหมวกเกราะ. ไม่แก้ showcase/ทะเบียน/src/tools/public/assets/tasks/status.

การตรวจ pipeline: npm run art -- --out=art/.scratch/n51/check ทั้ง8ไฟล์ COPY128 ผ่าน8 failed0. เทียบRGBAทุก 327,680 พิกเซลและPNGทุกไบต์ตรง สีรวมWarrior32. ตรวจเท้า108/ร่าง88–96/alpha0หรือ255/กรอบไม่ตัด/gripทึบ/maskนอกเขต0/ประกอบคืนตรง20เฟรมผ่าน. Mage8 canonical ยังตรงbaselineก่อนเริ่ม. เปิดภาพรวม/mask proof/จอจริงตรวจแล้ว.
