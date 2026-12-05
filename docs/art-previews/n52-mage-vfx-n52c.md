# N52c — แก้แสงน้ำแข็งและท้ายประกายไฟ

เจ้าของผ่าน frost/cast16 พร้อมให้แก้3ไฟล์นี้ งานนี้ส่งให้หัวหน้าตรวจแก้ก่อนปล่อยชุดไฟ ไม่อ้างนำเข้าเกมแล้ว

| ไฟล์ | สิ่งที่แก้ |
|---|---|
| fx_frost_halo_max_8f.png | เก็บวง/spokes/จุดทอง ล้างหมอกกว้างทั้งกลางและนอก เหลือเส้นwispsน้ำเงินเกาะวง |
| fx_frost_aura_8f.png | wispsและtwinklesน้ำเงิน9โทน กลางโปร่ง ไม่มีแผ่นเทา |
| fx_cast_burst_fire_12f.png | first6เฟรม fullRGBAเดิมเป๊ะ tail6เป็นประกายขาวเหลือง→ส้ม→แดงที่หด/จาง ไม่มีคราบเบจ/น้ำตาลหรือควัน |

ทุกsheetเริ่มจาก built-in image_gen edit แต่ละภาพมีเฟรมตรงกัน เก็บ raw/prompts/layout/sourcehash ใน art/source/n52c-* สคริปต์ทำเพียงresample/normalize/ramp/alpha และลบhazeในพื้นที่ที่ต้องโปร่ง ไม่สร้างbodyFXจากpolygon

ภาพ proof แสดงทุกเฟรม ก่อน/หลังบน #1a1526 และ tile_grass_a.png จริง ทั้ง NORMAL และ ADD ดูไฟล์ลงท้าย -proof.png; ภาพ -after.png รวมทุกเฟรมหลังแก้เพื่อดูต่อเนื่อง

![Halo ทุกเฟรม](n52-mage-vfx-n52c-frost_halo_max_8f-after.png)

![Aura ทุกเฟรม](n52-mage-vfx-n52c-frost_aura_8f-after.png)

![Fireburst ทุกเฟรม](n52-mage-vfx-n52c-cast_burst_fire_12f-after.png)

![Actual frost GIF](n52-mage-vfx-frost.gif)

![Decoded actual GIF](n52-mage-vfx-frost-decoded.png)

ตรวจ COPY16/16, fullRGBA/hash, RGB≤64, alpha0/64/128/192/255, margin2, frameuniqueครบ อีก13PNG byteเหมือนbaseline; first6fireRGBAตรงทุกpixel Tail alphaenergyลดทุกเฟรม กลางวงและaura alpha0

GIF96เฟรม×50ms ขนาด960×540 compose1920×1080 world1.6875 / HD.84375 / export.5 ใช้Mage128เฟรมแรกและslimeจริง ไม่ย่อMaxเฉพาะตัว ไม่มีแผ่นหมอกเขียวบังMage

ลบpreviewรอบแรก5ไฟล์ตามPartA2fix ไม่แก้registry/coord/runtime G4ไฟ5ไฟล์เดิมยังเก็บครบในcheckpoint6dc3383และscratch หัวหน้าตรวจผ่านล่วงหน้าแล้วแต่ยังไม่เผยแพร่ หลังfixนี้ผ่านค่อยนำ5ไฟล์ SHAเดิมกลับและสร้างpreviewใหม่ด้วยfireburstที่แก้แล้ว
