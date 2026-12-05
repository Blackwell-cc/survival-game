# N52c FIRE R2 — แก้แสงวาบไฟอีกหนึ่งไฟล์

แก้เฉพาะ fx_cast_burst_fire_12f.png ตามClaude review49dd790 หลังhalo+auraผ่านแล้ว อีก15canonical byteเดิมทั้งหมด และfirst3เฟรม fullRGBAเดิมเป๊ะ

- เฟรม4–6 เก็บarcs/rays/ring ล้างgrey-brownwash เห็นหญ้าทะลุช่องว่าง
- เฟรม7 arcsฉีกเป็นชิ้นโค้งใหญ่ ต่อจากเฟรม6 ก่อนแยกออกใน8
- เฟรม9–12 ถ่านไฟ2–4nativepx ทุกก้อนมีwhite-yellowcoreและorange-rededge ตำแหน่งจากimage_genเดิม ระยะกลาง53.42→55.73→60.66→63.30px เคลื่อนออกและfadeด้วยalpha ไม่ย่อเป็น1px ไม่หายหมดก่อน12

Builtin image_genสร้างทั้ง12เฟรมในภาพเดียว4×3; ใช้first3อนุมัติเดิมแยกเก็บ exact จากนั้นcleanup4–8และnormalizeเฉพาะtextureแต่ละemberที่AIวาดใน9–12ลง2–4px คงศูนย์กลาง/trajectoryเดิม เก็บraw→componentbounds/scale/RGB/alpha/hashในJSON ไม่วาดbody/particlegeometryใหม่ ลองimage_genแก้tailเพิ่มสองครั้งไม่ตรงจึงdiscardพร้อมpromptแยกไว้ ไม่ใช้draftเหล่านั้น

BodyวาดNORMAL แยกADDเฉพาะwhite-yellow coreกลางr24pxที่28%alpha ไม่ADDทั้งorangebody น้ำแข็งยังใช้ADDเดิม

![ทุกเฟรมก่อนหลังบนgrassและdarkNORMAL](n52-mage-vfx-fire-r2-proof.png)

![ถ่านไฟจริง2–4px แสดงnearest2x](n52-mage-vfx-fire-r2-embers-2x.png)

![Actual motion: NORMAL body plus separate coreADD](n52-mage-vfx-fire-r2-burst.gif)

![ถอดGIFจริง6/7/9/10/11/12](n52-mage-vfx-fire-r2-decoded.png)

GIF36เฟรม×50ms แต่ละsourceframeแสดง100ms compose1920×1080→960×540 world1.6875/HD.84375/export.5 ใช้Mage128และslimeจริง แสดงNORMALnative1xทั้งdark/grassและgameviewแยกcoreADD ให้หัวหน้าตรวจtransition

COPY16/16 fullRGBA/hash/64RGB/alpha5steps/margin2/ทุกframeuniqueผ่าน อีก15PNGไม่เปลี่ยน เปลี่ยนเพียงไฟล์fireburstตามโจทย์ ไม่แก้registry/coord/runtime G4e78415cเก็บครบและยังไม่publish หลังR2ผ่านค่อยรับ5PNG SHAเดิมกลับและทำG5ใหม่4ต่อ
