# N46 · ราชาสไลม์หลายเฟรม

ส่ง 5/8 แผ่น ภาพใหม่จาก built-in image_gen ใช้ราชาสไลม์ของเกมเองเป็นแม่แบบ แล้วจัดเฟรมที่ขนาดจริง160×160 ไม่มีการขยายไฟล์ส่ง ทุกเฟรมตัวบอสมีพิกเซลต่ำสุดที่แถว154 รวมท่าลอย เกมยกภาพและวาดเงาเอง ไฟล์ไม่มีเงา แสงบนซ้าย ขอบเขียวเข้ม พาเลตเดิม23สี+สีสว่าง1สี ไม่เกิน24สีต่อแผ่น

![ทุกแผ่นขยาย4เท่า](n46-king-slime.png)

[ภาพเคลื่อนไหว100msต่อเฟรม](n46-king-slime.gif) แสดงทุกท่าข้างกันที่2เท่าโดยไม่ยกภาพ เส้นประอยู่ถัดจากแถวพื้นเพื่อไม่ทับภาพ

| แผ่น | ขนาด | เฟรม | สี |
|---|---|---:|---:|
| boss_slime_king_hop_8f.png | 1280×160 | 8 | 24 |
| boss_slime_king_jump_6f.png | 960×160 | 6 | 23 |
| boss_slime_king_roar_4f.png | 640×160 | 4 | 24 |
| boss_slime_king_hurt_2f.png | 320×160 | 2 | 24 |
| boss_slime_king_death_8f.png | 1280×160 | 8 | 24 |

ตารางจังหวะและขอบเขตทุกเฟรมอยู่ใน manifest. ลำดับhop0rest1gather2takeoff3rise4apex5fall6impact7rebound. Jump6มีanticipationและimpact. Death8ยุบละลาย/ตาหาย/มงกุฎกระดอนตกบนเมือก. ใช้โทนมงกุฎ amber/gold ตามภาพเดิม ไม่ยึดสีแดงที่เครื่องสร้างหลุดมาในร่าง

ตรวจ pipeline --out scratch ต้อง copied unchanged ทุกแผ่น และfullRGBA/PNGhashตรง ภาพเดิมmove2f/jump2fไม่เปลี่ยน ไม่แก้src/tools/public/assets/docs/tasks/registry/status. ยังไม่อ้างว่าเกมนำเข้าแล้ว. ไม่มีข้อยกเว้นรูปแบบที่ทราบ

แก้QAเฉพาะ death index2: ใช้ built-in edit ลดตัวเมือกเหลือ45pxสูง เป็นเมือกย้วยต่อจากframe1 คงมงกุฎที่ลอยเดิมทั้ง1041pixels อีก27bodyframesและ4bodyPNGเหมือนc98a097ทุกไบต์ ตรวจhashอัตโนมัติจากart/source/n46-g1-preservation.json
