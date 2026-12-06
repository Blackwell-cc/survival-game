# N54-M2 — final source FX batch

ส่ง 4 authored FX sheets รวม16phase: purple U-brazier loop64, teal free-palm loop48, teal-violet projectile128 และ hoof-impact/wake96 แต่ละชุดมี origin แยก ไม่มีการตรึงระยะระหว่างสองมือจาก neutral

สีร่วม FX ทั้ง4ชุด63 RGB (brazier21/palm24/projectile50/hoof37) alpha ใช้เฉพาะ0/64/128/192/255 และ margin≥2 ต่อ cell ไม่มี opaque black floor Body/neutral6PNG ที่ส่งไปก่อนหน้าคงเดิมทุกไบต์

Purple flame วาดหลัง body เพื่อให้ hardware หน้า U-bowl บังฐานไฟตามรูปจริง Teal flame ตาม freePalm ของแต่ละ pose Projectile ใช้ core origin คงที่และมี measured tail attachment สำหรับตรวจการปล่อยจาก palm แยกกัน ไม่มีการกำหนด speed/range/damage

HoofFX ไม่มีขณะ rear1 ลอย Spawn impact ring จากคู่กีบหน้าที่ลงจริงของ attack2 แล้วคง socket บนพื้นเดิมระหว่าง wake/dissipation ไม่ตามขาม้ายกขึ้น Original source ครั้งแรกนุ่มเกินไป จึงใช้ targeted image_gen edit ปรับขอบพิกเซล แล้ว technical alpha<32 cleanup เก็บ originalทั้งสองครั้ง ไม่วาด ring ทดแทน

เปิด native3x16phase, per-frame attachment, actual decoded6GIF และ FHD dark/grass ด้วย actual HERO5-v2 neutral0 body126.5625screen เองแล้ว GIF เป็น inspection6×140ms เท่านั้น Runtime timing/balance pending และเป็น source composition ไม่ใช่ runtime test

`npm run art` บน checkpoint FX ทั้ง4ผ่าน COPY unchanged4/4; hashและ fullRGBA128,000pixels/alpha/palette/margins พร้อมหลักฐานใน `n54-selected-monsters-m2-source-qa.json` อีกทั้งตรวจ generator originals18ไฟล์21,414,489bytes และ literal prompt18ชุดตาม call จริงครบ

Neutral rig followup แยก hoof point=actual opaque sole pixel กับ edgePoint=หนึ่งแถวถัดไป พร้อม RGBA ไม่ใช้ ground origin เป็น pixelเท้าปลอม Caster neutralไม่มี boot ที่มองเห็นเพราะ robeบัง จึง nullตามจริง Idle2 คือ holdภาพ neutralเดิมหนึ่งท่า2ช่อง ไม่อ้างว่าเป็น2authoredposes

Producer source scope พร้อมครบ: neutral2 + body move4/attack4ของสองตัวรวม16poses + FX16phases พร้อม exact originals/prompts/layout/rig/QA รอ Head ตรวจ/จัด common256และglobal64ต่อ creature/ลง canonical/registry/publish ตามงาน Head ไม่แก้ incoming/registry หรืออ้าง Code ACK/activation
