# N38 — เมนู ตั้งค่า และ HUD

2026-12-05 · ส่งแล้วในชุดนี้ 26/26 ชิ้น · ภาพใหม่สำหรับ Claude นำเข้า ยังไม่ใช่หลักฐานว่าเกมโหลดแล้ว

ต้นฉบับสร้างด้วย built-in image_gen แยกชิ้น ตาม prompt 48 และสไตล์ N19 ที่อนุมัติ ดูเรฟ UI ทั้ง 4 ภาพแบบอ่านอย่างเดียว ไม่คัดลอกหรือ trace รูปทรง ไม่ใช้ stock icon pack

ไฟล์หลักใน art/incoming เป็น PNG 1024×1024 = กริด 32×32 ขยาย ×32 พื้นโปร่งใส alpha 0/255 ขอบว่าง 2 px ไม่เกิน 20 สี แสงซ้ายบน ขอบ #1c1725 และเงาเข้มด้านใน #33283f ไม่มีข้อความในไอคอน

การจัดกริด: alpha threshold 192, crop พื้นโปร่งใส, nearest-cell sampling ให้ด้านยาว 28 px, ขอบ 1 px, ลดสีภายในเหลือไม่เกิน 18 สีรวมขอบ/เงาไม่เกิน 20 แล้วขยาย nearest ×32; พาเลตและ bounds รายชิ้นอยู่ใน JSON

ภาพรวมแสดงทุกชิ้นบนพื้น #241d38 ที่ 32/96/24 px และบน #fbf3e2 ที่ 32 px พร้อม dock 2 แถว × 4 ปุ่มที่ 2× และแถบรองป้ายชื่อ ข้อความบนภาพรวมเป็น annotation เท่านั้น

| ไฟล์ | สี | Bounds (inclusive) |
|---|---:|---|
| icon_menu_character.png | 19 | 6, 2, 24, 29 |
| icon_menu_bag.png | 20 | 3, 2, 28, 29 |
| icon_menu_skills.png | 20 | 2, 2, 29, 29 |
| icon_menu_worldmap.png | 20 | 2, 3, 29, 28 |
| icon_menu_quests.png | 20 | 2, 2, 29, 28 |
| icon_menu_friends.png | 20 | 3, 9, 29, 22 |
| icon_menu_guild.png | 20 | 2, 2, 28, 29 |
| icon_menu_settings.png | 20 | 2, 2, 28, 29 |
| icon_menu_mail.png | 20 | 2, 4, 29, 26 |
| icon_menu_gift.png | 20 | 3, 2, 27, 29 |
| icon_menu_wardrobe.png | 20 | 4, 2, 26, 29 |
| icon_menu_ranking.png | 20 | 2, 4, 29, 26 |
| icon_menu_chat.png | 19 | 2, 3, 29, 27 |
| icon_set_sound_on.png | 19 | 2, 5, 29, 25 |
| icon_set_sound_off.png | 19 | 2, 5, 29, 25 |
| icon_set_music.png | 17 | 2, 3, 29, 28 |
| icon_set_graphics.png | 20 | 2, 2, 29, 28 |
| icon_set_language.png | 20 | 5, 2, 25, 29 |
| icon_set_gameplay.png | 20 | 2, 5, 29, 25 |
| icon_set_account.png | 20 | 2, 2, 28, 29 |
| icon_set_logout.png | 19 | 3, 2, 27, 29 |
| icon_set_fullscreen.png | 19 | 2, 2, 29, 28 |
| icon_hud_hp.png | 19 | 2, 3, 29, 27 |
| icon_hud_exp.png | 16 | 2, 2, 29, 28 |
| icon_hud_power.png | 19 | 2, 2, 29, 29 |
| icon_lock.png | 19 | 5, 2, 26, 29 |

## การตรวจ

npm run art -- --out=D:/UPCLASS-UI2-work/pipeline art/incoming/&lt;file&gt; รันรายชิ้น; รายงาน exact x32 pixel grid → 32x32 และตรวจเทียบ RGBA กับไฟล์ native ทุกพิกเซล (ดู validation ของรายชิ้นใน JSON หลังรันตรวจ)

## ข้อยกเว้น / ข้อจำกัด

ไม่มีข้อยกเว้นด้านขนาด สี margin หรือ alpha ที่ยอมรับไว้ รายละเอียดเครื่องหมายเล็กเป็นพิกเซลตามขนาด 32 px ต้องตัดสินความอ่านง่ายจากภาพรวมเพิ่มเติม ส่วน 24 px เป็น nearest preview ซึ่งบางเส้นกว้างไม่เท่ากันตามการย่อ 3/4

งานเหลือ: 0 ชิ้น

ตรวจสุดท้าย: pipeline ผ่าน 26/26 exact x32 → 32×32; RGBA native ตรง 26,624 พิกเซล; สี 16–20; alpha 0/255; margins ≥2; ไม่มีข้อผิดสเปกที่ทราบหลังตรวจภาพรวม

เฉพาะดาว EXP รักษา halo สีทองอ่อน 1 px ไว้นอกเส้นขอบเข้มตาม prompt48; ปุ่มเสียงปิดใช้ image_gen แก้จากต้นฉบับเสียงเปิด; prompt จริงและ hash ต้นฉบับ/ไฟล์ส่งอยู่ใน JSON

การนำเข้าเกม/การทดลองเล่นไม่ได้ทำในงานภาพนี้ การ merge อาจมีไฟล์ runtime จากผู้ประกอบเกมมาก่อนแล้ว จึงไม่ใช้สถานะส่งภาพแทนผลทดสอบในเกม
