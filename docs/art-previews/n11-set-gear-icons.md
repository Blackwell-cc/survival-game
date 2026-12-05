# N11 · ไอคอนเซตและของแรร์โซน 1

16/16 ภาพ วาดใหม่บนกริด 32×32 ด้วยโค้ดพิกเซลตามระบบ X8 เส้นขอบเข้ม 1 px แสงบนซ้าย เฉดวัสดุธรรมชาติ ไม่ย้อมสีตามความหายาก ไม่มีภาพ ฟอนต์ หรือ stock art ภายนอก

![ภาพรวมขยาย 2 เท่าและขนาดจริง](n11-set-gear-icons.png)

แต่ละกลุ่มแถวบน ×2 และแถวล่างขนาดจริง 32 px วางบนกรอบ N9 สีกรอบเป็นเพียงตัวอย่าง ไม่กำหนดระดับของไอเทมจริง เกมใช้ไอคอนเดียวได้ทุกความหายาก

เซตองครักษ์เกวียนใช้เหล็ก ผ้า teal และตราล้อทองเหลืองร่วมกัน เซตโจรใช้ผ้า/อัญมณีเขียวและหน้ากากกับโลหะบรอนซ์ ของราชาสไลม์มีเจลลี่เขียวและมงกุฎทอง

ขนาด PNG ทุกภาพ 1024×1024 (ขยาย ×32) พื้นโปร่งใส 0/255 ไม่เกิน 12 สีต่อภาพ ตารางไฟล์/กริด/สี/ขอบเขต/SHA อยู่ใน [manifest](n11-set-gear-icons.json) สร้างซ้ำด้วย `node art/source/20-set-gear-icons.mjs`

ของแรร์ประจำด่านใช้ทรงจำง่าย: เขี้ยวขาวบนแหวนเงิน เสื้อคลุมผ้าใบครีมซับ teal กระบองไม้คาดเหล็กผูกแดง และหมวกปีกกว้างคาดทองมีขนนก วัตถุดิบเป็นเจลเขียว หนังหมาป่าม้วนผูกเชือก ตราบรอนซ์ปั๊มหน้ากาก และล้อไม้ขอบเหล็ก

| ไฟล์ใน art/incoming/ | กลุ่ม | สี |
|---|---|---:|
| icon_gear_helm_caravan.png | CARAVAN | 10 |
| icon_gear_armor_caravan.png | CARAVAN | 11 |
| icon_gear_boots_caravan.png | CARAVAN | 12 |
| icon_gear_dagger_bandit.png | BANDIT | 12 |
| icon_gear_headband_bandit.png | BANDIT | 7 |
| icon_gear_ring_bandit.png | BANDIT | 8 |
| icon_gear_sword_slime.png | SLIME KING | 11 |
| icon_gear_staff_slime.png | SLIME KING | 12 |
| icon_gear_ring_wolf.png | RARE DROPS | 8 |
| icon_gear_cloak_wagon.png | RARE DROPS | 11 |
| icon_gear_club_chief.png | RARE DROPS | 11 |
| icon_gear_hat_chief.png | RARE DROPS | 11 |
| icon_mat_slime_gel.png | MATERIALS | 5 |
| icon_mat_wolf_pelt.png | MATERIALS | 7 |
| icon_mat_bandit_badge.png | MATERIALS | 4 |
| icon_mat_wagon_part.png | MATERIALS | 8 |

ตรวจด้วย `npm run art -- --out=art/.scratch/n11/final <ไฟล์ทั้ง 16>` ผ่าน 16/16 พร้อม assert พิกเซลทุกบล็อก ขนาด PNG palette≤12 สี alpha0/255 และขอบโปร่งใสรอบชิ้น ไม่มีข้อความหรือกรอบในไอคอนต้นฉบับ และไม่มีสิ่งที่ยังไม่ตรงโจทย์

สถานะ: สร้างและเลือกเวอร์ชันเดียวพร้อมส่งต่อ Claude ลงทะเบียนในระบบไอเทม ภาพรวมใช้สีกรอบเพื่อทดสอบการอ่าน โดยไม่กำหนดความหายากหรือเรทดรอป การทดสอบในเกมอยู่ที่ฝั่ง Claude
