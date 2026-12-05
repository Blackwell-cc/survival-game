# N49 พื้นเมือง HD — ชุดที่ 1

7/35 PNG (37 รายการเมื่อแยกเฟรมน้ำ) · หญ้า 3 หินถนน 3 หินตลาด A · ภาพด้านบนผสม variant 3×3 ที่กริดจริง 1× เพื่อดูรอยต่อ

ทุกภาพสร้างจาก builtin image_gen แยกต่อ variant แล้ว area sample ลงกริด 128×128 ใช้ palette วัสดุร่วม ไม่เกิน 32 สี และ blend แถบรอยต่อแบบ toroidal 12/14 px ไม่มีกรอบสีเรียบ · ขยาย canonical ×4 โดยทุกบล็อก RGBA ตรงกัน

ดู prompt/guide/provenance ใน art/source/n49-* · ยังไม่ต่อเข้าเกม · แนะนำปั๊มถนนทุก44 world px ทางดินทุก32 world px

ข้อจำกัดที่ทราบล่วงหน้า: ตัวแปลง sheet ของน้ำ _3f ไม่รับ canonical expanded1536×512; จะเก็บ canonicalตามโจทย์และตรวจ scratchnative384×128 แทนพร้อมเทียบทุกพิกเซล ส่วน shadow_wall ใช้ --min-grid=32 และ shadow_blob --min-grid=48
