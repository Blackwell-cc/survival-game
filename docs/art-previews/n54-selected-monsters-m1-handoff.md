# N54-M1 — selected axe and heavy brute source handoff

เจ้าของเลือกสองมอนนี้จากแถวล่างของภาพที่ส่งแล้ว หัวหน้าตรวจ neutral identities ผ่าน ไม่ต้องเลือก a/b ใหม่ ชุดนี้เป็นต้นฉบับและภาพตรวจ ยังไม่ใช่ canonical หรือหลักฐานนำเข้าเกม

- เดิน4 + โจมตี4 ทั้งสองตัว รวม4body sheets /16poses วาดด้วย image_gen ทุก sheet มีเฟรมที่ถ่ายน้ำหนักและเปลี่ยนท่าร่างจริง
- แยก body-only neutral ด้วย targeted image_gen edit ทั้งสองตัว ไฟภายนอกไม่ค้างบนร่าง รักษาตา/รอยแยก teal ของยักษ์
- ไฟเหนือหัวม่วง4, รอยฟันขวาน4, ไฟคบเพลิง teal4, พลังหมัด4 รวม4FX sheets /16phases วาดรูปร่างใหม่ทุกเฟรม ต้นฉบับ12calls พร้อม exact prompts/path/SHA/reference roles ใน generation.json ของแต่ละตัว
- ตัวขวานจับขวาน IMAGE RIGHT และกรงเล็บ IMAGE LEFT ตลอด; ยักษ์ชกด้วย IMAGE RIGHT และคบเพลิงอยู่หลังไหล่ IMAGE LEFT ไม่สลับมือ
- proposed body104native/52world และ160native/80world; สเกลเดียวต่อ sheet ไม่มี fit/ขยายร่างรายเฟรม ผืนตรวจ256/origin[128,224] เผื่ออาวุธและหมัดยื่น ยังรอ final Code cell contract
- วัดจุดหัว/มือ/ขอบขวาน/กรงเล็บ/หมัด/คบเพลิง/ยอดหมวกจากพิกเซลใหม่ จุด rig ที่ปัดเป็น nativepixel ทุกจุดอยู่ alpha≥192 แก้ move3claw เป็น[74,192]alpha255 พร้อมแก้อีก4edge markers ไม่มี bodyguide16ไฟล์เปลี่ยนจาก9e49a55

ภาพตรวจ: `n54-selected-monsters-m1-motion-native.png`, `-motion-rig.png`, `-motion.gif` และ decoded4frames; ชุดไฟ `-fx-atlas.png`, `-fx-game-scale.gif`, `-fx-decoded.png` แสดงร่าง NORMAL + เฉพาะแสง ADD บนพื้นมืด/หญ้าจริง กับ HERO5 idle0 ปัจจุบัน126.5625screen

FX ที่ normalize ใน source ผ่าน≤64visibleRGB(26/32/26/25), alpha0/64/128/192/255, margin≥2ทุกเฟรม และ converter COPY4/4 exact184320RGBA pixels ไม่แก้ tools หรือทะเบียน ภาพและ metadata อยู่ใน namespace M1 เท่านั้น

ตรวจซ้ำจาก repo root: `axe/build-neutral-proof.py` → `axe/build-motion-proof.py` → `axe/build-fx-proof.py` → converter ไป scratch → `axe/build-body-neutral-proof.py` → `axe/audit-m1.py` ใน `art/source/n54/selected-monsters/` ใช้ Pillow/NumPy เดิม ข้อความ hash แบบ sha256-utf8-lf ภาพแบบ exact bytes

Inspection GIF140ms คือเวลาสำหรับดูงาน Runtime timing, collision, final cell/canonical palette ของร่าง และการนำเข้าเกมยังรอฝั่ง Head/Code ไม่มีค่า damage/balance ที่สร้างเอง

เพิ่มตาม Head: body-only neutral guide256/ground[128,224] สองตัว พร้อม rig และวัด bodyจริงจาก semanticROI ไม่รวมขวาน/คบเพลิง: axe722raw→104native, brute976raw→160native สเกลเดียว104/722และ160/976 ไม่ genใหม่ ไม่สร้างidle2หลอกว่า2authored แต่ละตัวมี1neutral pose ให้ Head holdซ้ำได้
