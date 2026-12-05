# N44 — ครอบครัวสไลม์เขียวและพิษ

ครบ8แผ่นตามprompt53 ช่อง48px nativeไม่ขยาย พื้นโปร่งใสalpha0/255 แสงบนซ้าย ขอบเข้ม1px ไม่ใส่เงาพื้น ทุกเฟรมรวมท่าลอยใช้เท้าแถว45 เกมยกภาพเอง

![แผ่นเฟรมทั้งหมด×4](n44-slime-family.png)

![ภาพเคลื่อนไหว100msต่อเฟรม](n44-slime-family.gif)

| ไฟล์ | เฟรม | สี | ขนาด |
|---|---:|---:|---|
| `mon_slime_green_hop_8f.png` | 8 | 15 | 384×48 |
| `mon_slime_green_attack_6f.png` | 6 | 15 | 288×48 |
| `mon_slime_green_hurt_2f.png` | 2 | 14 | 96×48 |
| `mon_slime_green_death_6f.png` | 6 | 14 | 288×48 |
| `mon_slime_poison_hop_8f.png` | 8 | 14 | 384×48 |
| `mon_slime_poison_attack_6f.png` | 6 | 15 | 288×48 |
| `mon_slime_poison_hurt_2f.png` | 2 | 13 | 96×48 |
| `mon_slime_poison_death_6f.png` | 6 | 15 | 288×48 |

จังหวะhop:0พัก1ย่อ2พุ่งขึ้น3ขึ้น4ยอด5ลง6กระแทก7คืนตัว. Greenโจมตีพุ่งขวา;Poisonพองแก้ม/พ่น/หดกลับ ไม่มีลูกเมือกลอยซ้ำกับเอฟเฟกต์เกม. Hurtตาหยี;deathค่อยยุบเป็นเมือกและตาหายช่วง3–5.

ต้นฉบับทุกposeสร้างแยกในstripด้วยbuilt-in image_genตามprompt53 แล้วcrop/nearest-resample/quantize/alignbaselineเพื่อส่งnative48px ไม่ได้บีบยืดภาพพักเฟรมเดียวเป็นทุกท่า. ภาพเขียวของเจ้าของไม่ปรากฏในแชตนี้จึงใช้คำบรรยายกับcanonical4ภาพของเราเท่านั้น. เก็บhashภาพเดิมเพื่อยืนยันว่าไม่แก้.

สถานะ: ครบ8/8 ผ่านCOPYunchangedทุกไฟล์ ผลpipelineไบต์ตรงต้นฉบับ8/8 fullRGBAและbaseline45ครบ44เฟรม สี13–15 ตรวจpreview×4และGIF89a24เฟรม100msแล้ว รอหัวหน้าตรวจ ไม่อ้างว่าเข้าเกมแล้ว
