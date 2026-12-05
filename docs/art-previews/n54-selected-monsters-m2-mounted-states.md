# N54-M2 mounted HORSE — move4 / attack4 source

4 ท่าเดิน contactA→passingA→oppositecontactB→passingB ใช้ body rider+HORSE+reins+banner ทั้งตัว ไม่มี sword/shield ใหม่ ไม่มี drake หรือ standing hero

Head ตรวจ single B ใหม่แล้ว near bright foreground knee ตาม chain ไปกีบซ้ายภาพ และ far leg จากหลังออกกีบขวาภาพจริง พร้อม finial margin ครบ จากนั้นสร้าง passingA ที่ near ลงน้ำหนัก/far ยก และ passingB ตรงข้ามด้วย image_gen กรอบไกด์เป็น annotation เท่านั้น ไม่ติด final และไม่ได้สลับขาด้วยสคริปต์ ชุด attempt ที่ขาซ้ำ/finialชิดขอบเก็บ original/prompt/provenance และระบุว่า rejected ชัดเจน

Attack4: brace→rear สองขาหน้าลอย/ขาหลังรองรับ→stomp สองกีบหน้าลง→recover คนขี่ยังนั่งอาน จับบังเหียน/ธงเดิมทุกท่า ไม่มี externalfire/hoof FX bake ลง body

Cell256/ground[128,224]/draw0.5/reference body160native/80world ไม่นับธง ใช้ density calibration ของ raw แต่ละความละเอียดสำหรับก้าวเดิน และ scalar เดียวทั้ง attack sheet รวม rear/crouch ไม่ fit bbox ที่ยกสูงรายท่า Body candidate 64 สีต่อ sheet alpha0,255/no pureblack/full finial+hooves contained margin≥3 และเท้าต่ำสุด row223 ทุกเฟรม Actual grip/finial/hoof coordinates และ contact/air อยู่ใน JSON

InspectionGIF4×140ms เข้ารหัส ffmpeg global palette/dither none เปิด actual decoded4 phase เอง พร้อมเปรียบ fullRGBA2,457,600pixels พบเฉพาะ palette RGB roundoff≤1 ไม่มี geometry change Runtime timing/balance ยัง pending และไม่อ้าง canonical/Code ACK/in-game

รอ Head ตรวจ actual cycle4 อีกครั้ง Single B PASS ไม่ได้ใช้แทน whole-cycle pass ส่วน authored hoof/chargewake4f แยก layer ทำต่อใน batch FX
