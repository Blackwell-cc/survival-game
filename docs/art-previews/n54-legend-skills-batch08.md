# N54-LSKILL-08 — ดาบฟ้าและพายุสายฟ้า

2026-12-06 · **Source art proof เท่านั้น ไม่ใช่ภาพจับจากเกมจริง**

ทำ `skyBlades` และ `thunderStorm` ตาม remaining-production รวม6แผ่น /24เฟสวาดจริงด้วย built-in `image_gen` 6ครั้ง ดาบเป็น **ONE summoned source blade** ต่อเฟส ไม่วาดอาร์เรย์จำนวนดาบตายตัว Codeกำหนดจำนวนและตำแหน่งในเกม ไม่มีตัวละคร/มือ/โล่/พื้นสี่เหลี่ยมวาดติดในFX ไม่เปลี่ยนร่าง canonical/registry/เกม หรือ sourceชุดก่อน

| skill ID | ชิ้น | 4 เฟส |
| --- | --- | --- |
| skyBlades | warning | มุมเตือน → รางต่อ → ข้าวหลามตัดเร่ง → ถอนเตือน |
| skyBlades | blade | แกนบาง → ริบบิ้นแยก → ปลายสว่าง → หางต่อกลับ |
| skyBlades | impact | ปลายสัมผัส → เสาพลังคม → เศษเส้นแยก → ประกาย |
| thunderStorm | field | กระแสหลังซ้าย → แขนงขวา → แขนงหน้า → ต่อกลับ |
| thunderStorm | strike | เส้นบาง → แขนงแรง → เส้นแยก → กระแสคงเหลือ |
| thunderStorm | impact | จุดไฟฟ้า → กิ่งไฟฟ้าปะทะ → เส้นซิกแซกแตก → ประกาย |

## ภาพตรวจ

- [ครบ24เฟส บนเข้มและหญ้าจริง](n54-legend-skills-batch08-phases.png)
- [จุดยึดบน texture จริง](n54-legend-skills-batch08-anchors.png)
- [GIF ตรวจ6องค์ประกอบ/4เฟส](n54-legend-skills-batch08-effects.gif) · [ถอด4เฟรมที่บันทึกจริง](n54-legend-skills-batch08-effects-decoded.png)
- [FHD จังหวะดาบฟ้า](n54-legend-skills-batch08-game-scale.png) · [FHD จังหวะพายุ](n54-legend-skills-batch08-storm-game-scale.png)
- [GIF FHD ทั้งสองทิศทาง/24จังหวะ](n54-legend-skills-batch08-game-scale.gif) · [ถอด24เฟรมจริง](n54-legend-skills-batch08-game-scale-decoded.png)
- [ข้อมูล/SHA/จังหวะครบ](n54-legend-skills-batch08.json) · [ผลตรวจอิสระ](n54-legend-skills-batch08-qa.json)

## ขนาดและจุดยึดจริง

ใช้ Warrior cast6 และ Mage cast6 ที่เลือกแล้วใน `n54-legend-runtime.json` PNGเดิมไม่เปลี่ยนแม้แต่ไบต์เดียว ช่อง256/ground[128,192]/body150/draw0.5/camera1.6875=126.5625screenpx ใช้ BILINEAR ทั้งสองทิศ ไม่มีร่างหมุนหรือmask128เก่า

FHDมี4แผงศิลป์แนวนอนเพื่อเทียบขวา/ซ้ายของ2คลาส และให้FXสูงไม่ข้ามร่างของอีกview ไม่ใช่ผู้เล่น4คนในเกมจริง จังหวะ PNGดาบฟ้ากับ PNGพายุมาจากคนละเฟรมจริงใน GIF เดียว ไม่สร้างภาพจับ gameplay ปลอม

warning/field ใช้ target-ground ไม่ผูกกับมือหรือคทา ส่วน actual invocation emitters ของcastทุกเฟรมยังบันทึกจากrigจริงในJSON ไม่มี emitterเก่าหรือจุดกลางช่องแทน การปล่อยสกิลพื้นที่และจำนวนการตกเป็นหน้าที่Code

ดาบใช้ core origin[128,160] วัดปลายล่าง opaque ของแต่ละเฟสได้[128,242],[128,243],[128,243],[127,242] เฟสสุดท้ายในตัวอย่างใช้ขอบล่าง[128.5,243] จัดให้ปลายลงถึงจุดเตือน/impactเดียวกันขวา[350,700]และซ้าย[610,700] ไม่มีแรงปะทะห่างปลายดาบ

สายฟ้าใช้จุดกลาง nodeไฟฟ้าจริง ไม่ใช้ขอบบน/ล่างของกรอบตกแต่ง:

| เฟส | top socket native | bottom socket native |
| --- | --- | --- |
| 0 | [128,72] | [128,224] |
| 1 | [128,72] | [128,224] |
| 2 | [128,73] | [128,224] |
| 3 | [128,72] | [128,224] |

ทุกจุดอยู่บน alpha≥128 จริง จุดบนต่างสูงสุด1nativepx จุดล่างตรงกันทุกเฟส ปลายล่างในภาพประกอบตรงfield/impactขวา[1310,700]หรือซ้าย[1570,700] มี world-endpoint รายเฟรมในJSON การวาดpreviewปัดขนาดtextureและตำแหน่งเป็นscreenpx จึงเผื่อ raster1px; logical ground bindings คำนวณตรงกัน แต่ยังไม่ใช่ผลทดสอบ renderer ของเกม

## จังหวะอิสระและการอ่านภาพ

skyBlades: warning0–ก่อน480ms → bladefall480–960ms → impact1040–ก่อน1520ms ไม่มีสามชิ้นพร้อมกัน ปลายตกกับimpactห่างหนึ่งจังหวะตรวจ80msเพื่อเห็นhandoffชัด ใช้ดาบตัวอย่างเดียวต่อview ไม่ใช่จำนวนดาบที่Codeต้องตั้ง

thunderStorm: fieldloop160ms, strike90ms, impact110ms แยกclocksกัน ตัวอย่างเรียกstrike640/1360msและimpact720/1440msเพื่อดูการทำงานของภาพหลายชั้น ไม่ใช่cooldown/จำนวนการฟ้าผ่าจริง Fieldกลางโปร่งและforkไฟฟ้ามีช่องว่างให้เห็นศัตรู ไม่ใช้ระเบิดไฟส้มหรือดอกผลึกแทนไฟฟ้า

ภาพFHDสุ่มตัวอย่างทุก80msรวม24เฟรม เวลาในclockจึงอาจถือเฟส80/160msตามการปัด ส่วนGIFตรวจรูปร่างอิสระมี4เฟรม160msคงที่ ค่าเวลา/scaleทั้งหมดเป็นข้อเสนอภาพเท่านั้น

## ต้นฉบับและขั้นตอนเทคนิค

rawทั้ง6ไฟล์ขนาดจริง1254×1254 ช่องละ627 เก็บoriginal bytes, absolute generator path, SHA, literal prompt, reference roles และcrop/socketจริงใน `art/source/n54/legend-skills/source-batch08/generation.json` ไม่มีภาพเจ้าของถูกcropมาเป็นFX ไม่มีscriptวาดพลังแทนภาพที่สร้าง

inspection256 ใช้230/627ร่วมทั้ง4เฟสแล้วเลื่อนsocketที่วัดจริง ไม่ fit bboxทีละเฟส มีnativeOrigin/proposedWorldAnchorMode/targetBodyAnchor และleadingTipหรือstart/end socketsตามบทบาท

ลดalphaเป็น0/64/128/192/255 หลังล้างalpha<32และneutral low-alpha haze ใช้palette64RGBร่วมWarrior3ชิ้นและ64RGBร่วมstormMage3ชิ้นในชุดนี้ รักษาelectric-blue/lilac ของMage ไม่ใช้blue-artifact filterของชุดไฟ กรองเฉพาะแดงอิ่มผิดปกติของstorm; สูตรและcountsต่อเฟสบันทึกไว้ ส่วนWarriorใช้สูตรartifactของทองม่วงตามเดิม ไม่เปลี่ยนสีชุดก่อน

ภาพเข้ม/หญ้าที่เปิดตรวจไม่มีgreyplateหรือขอบสีผิดปกติให้เห็น ใช้NORMAL blendเก็บรูปทรง ถ้าต้องการADDhotlightให้Head/Codeแยกภายหลัง ไม่ADDทั้งแผ่นจนกลบตัวละคร

## ผลตรวจและขอบเขต

`audit.py` ผ่าน raw6 byte-exact, prompt/refSHA,24เฟสSHAไม่ซ้ำต่อแผ่น,64RGB/คลาส,alpha5ระดับ,ขอบ≥2px,warning/fieldcentreโปร่ง,bladeTipและlightning socketsอยู่บนพิกเซลทึบจริง,input body/rigไม่เปลี่ยน และ `npm run art -- --out=<own scratch>` COPY6/6 ทั้งPNG/RGBAตรงต้นทางรวม6,291,456ไบต์RGBA ถอดGIFจริงได้4/24เฟรมทึบบนฉาก ตรวจbothfacings/one-blade-source/จังหวะแยก/จุดพื้นร่วมผ่าน

สถานะ producer: source-only / HeadAcceptedfalse / Codefalse / runtimefalse / newCanonical0 รอHeadตรวจและตั้งcanonical/event contract ไม่อ้างว่าครบ18สกิลในเกมแล้ว Codeคุมจำนวนดาบ/strike,range,damage,cooldown,AI,simulationทั้งหมด ยังไม่มีgameplay capture,CodeACK,playURL,performanceหรือbalance proofจากชุดนี้
