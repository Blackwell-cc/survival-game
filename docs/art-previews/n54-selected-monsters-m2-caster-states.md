# N54-M2 caster — move4 / attack4 source checkpoint

ส่ง 2 body sheets รวม 8 authored poses ให้ Head ตรวจ โดยคง approved neutral identity และมือคทาฝั่งซ้ายภาพ/มือเปล่าฝั่งขวาภาพทุกเฟรม ไม่มีไฟ bake ลง body

Move A/pass/B/pass เห็น boot โผล่จากชายผ้าขวา→ใต้ตัว→ซ้าย→คืนก้าว ชุดแรก B เคยใช้ boot ด้านเดิม จึงใช้ targeted image_gen edit เฉพาะ source quadrant2 อีกสาม source quadrant รักษา RGBA เดิมทั้งหมด ขาที่ถูกผ้าบังใช้ null ไม่ประดิษฐ์จุดขาซ่อน

Attack แยก windup/charge/release/recovery ชัดเจน free palm ปล่อยในเฟรม2 (art phase เท่านั้น) คทายังอยู่มือเดิมและ U-brazier ไม่ติดไฟ Rig วัด palm, open-bowl aperture, staff grip และ boot ที่เห็นจาก source ใหม่ในแต่ละเฟรม โดย aperture เป็นจุดกลางช่องโคมซึ่งอาจโปร่งใสได้

ใช้ scalar เดียวทั้ง sheet ไม่ fit bbox ราย pose: reference body104native/world52; actual move bbox heights104–106 และ attack104–105 จากท่าและ sampling คง ground row119/origin120 สำหรับ move128; attack192เพิ่ม margin โดย ground row167/origin168 ไม่ย่อร่างเพื่อเก็บมือปล่อยเวท มี global palette64ต่อ sheet /alpha0,255 /ไม่มี pureblack /marginอย่างน้อย3

Inspection GIF 4×140ms เข้ารหัสด้วย ffmpeg palette ไม่ dither แยกจาก runtimeTimingPending ตรวจ actual decoded PNG ทั้ง4/fullRGBA2,995,200pixelsเทียบ input พบเฉพาะ palette RGB round-off≤1 ต่อช่อง ไม่มี geometry change ค่าระยะเวลา gameplay, cooldown และ balance ยังไม่กำหนด

ต้นฉบับ generator3ครั้งเก็บ bytes เดิมพร้อม exact prompt/SHA/reference roles ใน generation.json; source selection เป็น technical crop assembly ไม่วาดสลับ boot ด้วยสคริปต์ ไม่มี canonical/incoming/registry/runtime claim

แยก purple brazier loop, teal free-palm loop และ teal-violet projectile4f ทำต่อใน batch FX โดยแต่ละ loop มี origin ของตนเอง ไม่ freeze ระยะสองมือจาก neutral overlay Mounted4+4 อยู่ระหว่างตรวจ gait/containment
