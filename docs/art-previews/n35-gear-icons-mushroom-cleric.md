# N35 — ไอคอนนักบวชป่าเห็ด

สร้างด้วย built-in image_gen ชิ้นละภาพ ตาม prompt33+45 และมาตรฐาน N19 แล้วจัดกริด32×32 ขยาย×32 ด้วย nearest-neighbour พาเลตชุดเดียวกันต่อเซต แสงบนซ้าย พื้นโปร่งใส alpha0/255 ไม่แตะruntime/ทะเบียน

![Preview](n35-gear-icons-mushroom-cleric.png)

| ไฟล์ | สี | ระดับ |
|---|---:|---|
| `icon_gear_mace_moss.png` | 15 | common |
| `icon_gear_buckler_moss.png` | 16 | common |
| `icon_gear_hood_healer.png` | 12 | common |
| `icon_gear_robe_healer.png` | 17 | common |
| `icon_gear_boots_healer.png` | 10 | common |
| `icon_gear_mace_glow.png` | 14 | rare |

N21: ไม่พบ hat_hood_healer จึงวาดตามcatalog; circletอ้างอิงแถบเงินต่ำและgemน้ำเงินของhat_circlet_silver. อาวุธ/โล่N35ยังไม่มีoverlayจึงใช้ไอคอนเป็นต้นแบบอนาคต.

ข้อกำหนดprompt33มีลำดับเหนือคำfloating sporesในcatalog: ชิ้นrareไม่มีอนุภาคลอย ใช้ลายสปอร์ฝังบนโล่; epicเสื้อคลุมและค้อนมี3จุดสปอร์และhalo1px. ไม่มีข้อยกเว้นกริด/จำนวนสี/ระยะขอบ.

สถานะ: ชุดแรก6/11 ผ่านpipeline exact×32 และfullRGBA6/6 ตรวจpreview4×/1×/2×แล้ว รอหัวหน้าตรวจ ไม่อ้างว่าเข้าเกมแล้ว
