# N46 · ราชาสไลม์และเอฟเฟกต์ครบ8/8

ภาพจาก built-in image_gen แยกต่อแผ่น ใช้ราชาสไลม์เดิมของเกมเป็นแบบ แล้วจัดเฟรมที่ขนาดจริง ไม่มีการขยายไฟล์ส่ง ขอบพิกเซลคม alpha0/255 ไม่เกิน24สีต่อแผ่น ไม่มีเงาพื้น

![ทุกแผ่นที่4เท่า](n46-king-slime.png)

[GIF100msต่อเฟรม](n46-king-slime.gif) แสดงทุกแอนิเมชันที่2เท่า · [ภาพเอฟเฟกต์4เท่าและเส้นanchor](n46-effects.png)

| ไฟล์ | ขนาด | เฟรม | สี | จุดอ้างอิง |
|---|---|---:|---:|---|
| boss_slime_king_hop_8f.png | 1280×160 | 8 | 24 | body baseline154 |
| boss_slime_king_jump_6f.png | 960×160 | 6 | 23 | body baseline154 |
| boss_slime_king_roar_4f.png | 640×160 | 4 | 24 | body baseline154 |
| boss_slime_king_hurt_2f.png | 320×160 | 2 | 24 | body baseline154 |
| boss_slime_king_death_8f.png | 1280×160 | 8 | 24 | body baseline154 |
| fx_king_slam_6f.png | 960×160 | 6 | 21 | anchor 80,112 |
| fx_slime_glob_green_4f.png | 192×48 | 4 | 13 | anchor 24,24 |
| fx_slime_puddle_green_4f.png | 384×96 | 4 | 17 | anchor 48,48 |

Body: hop8/jump6/roar4/hurt2/death8 ทุกเฟรมต่ำสุดแถว154 แม้ท่าลอย เกมยกภาพเอง ไม่ยึดbaselineนี้กับFX

FX: slam6 วงรีแบนศูนย์80,112 เป้าขยาย150×40 หยดบินเหนือวงแล้วแตก/จาง; glob4 แกนลูกเมือกประมาณ14pxอยู่กลาง48×48พร้อมหางซ้าย; puddle4 วงรี88×40กลาง96×96 มีแสงขอบซ้ายบนและwobbleช้า

แก้death index2ด้วย built-in edit ให้เมือกย้วย45pxสูงต่อเนื่องจากsagging คงมงกุฎเดิม1041pixels อีก27bodyframes/4bodyPNGเหมือนc98a097ทุกไบต์ G2FXไม่เขียนbodyPNGใดๆ

ทุกไฟล์ผ่านnpm art --out scratch COPY/copied unchanged และfullRGBA/PNGhashตรง manifest เก็บsourcehash/hash/palette/framesarray/anchorครบ สคริปต์ภาพไม่แก้ภาพเก่า2f/src/tools/public/assets/docs/tasks/registry/status ไม่มีstockและไม่อ้างintegrationในเกม หัวหน้าลงทะเบียนตามprompt53; Claudeนำเข้าและทดสอบเกมแยกกัน
