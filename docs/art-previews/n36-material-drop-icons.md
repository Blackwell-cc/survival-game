# N36 · วัตถุดิบ เหรียญ และของดรอป

ส่ง 16/16 ชิ้น วาดด้วย built-in image_gen แยกภาพต่อชิ้น แล้วปรับกริดและสี; เจลลี่เขียวคัดลอก N19 ที่เจ้าของอนุมัติแบบ byte-identical ไม่สร้างใหม่ ภาพไม่ใช้ stock หรือคัดลอกงานเกมอื่น

![เปรียบเทียบก่อนและหลัง](n36-material-drop-icons.png)

ภาพรวม old → new ที่ ×4 บนช่องตามระดับ และ ×1 / ×2 / ×0.5 nearest-neighbour ของใหม่ เหรียญและของเก็บในด่านเทียบพื้นทุ่งหญ้า ×2 เมื่อส่งถึงชิ้นนั้น

| ไฟล์ | สี | ระดับ |
|---|---:|---|
| icon_mat_jelly_green.png | 18 | common |
| icon_mat_jelly_purple.png | 15 | common |
| icon_mat_wolf_pelt.png | 20 | common |
| icon_mat_bandit_badge.png | 19 | common |
| icon_mat_wagon_part.png | 20 | common |
| icon_mat_mushroom_cap.png | 19 | common |
| icon_mat_bat_wing.png | 18 | common |
| icon_mat_enhance_stone.png | 20 | rare |
| icon_mat_crown_shard.png | 18 | epic |
| icon_mat_queen_spore.png | 18 | epic |
| icon_coin.png | 18 | common |
| icon_coin_pile.png | 19 | common |
| icon_item_potion.png | 19 | common |
| icon_item_bomb.png | 18 | common |
| icon_item_big_gem.png | 14 | rare |
| icon_item_bread.png | 17 | common |

PNG ทุกภาพ 1024×1024 บล็อก ×32 จากกริด32×32 สีไม่เกิน20 alpha0/255 ขอบว่าง2px ผ่าน pipeline และ fullRGBA ตาม manifest เมื่อใช้ --pipeline. สคริปต์เก็บของเดิมใน ignored scratch เพื่อภาพเทียบ ไม่มีชื่อcanonicalสำรอง ไม่แก้ runtime หรือทะเบียน Claudeลงทะเบียนและตรวจเกมเอง

ข้อยกเว้น: ไม่มี. Bubble ของเจลลี่เป็นส่วนวัตถุดิบ ไม่ใช่อนุภาคระดับความหายาก; ประกายปลายชนวนเป็นส่วนวัตถุ. Epicมีhaloและ2–4จุดเท่านั้น Rareไม่มีอนุภาค
