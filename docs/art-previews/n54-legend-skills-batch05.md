# N54-LSKILL-05 — กระแทกพื้นและอุกกาบาต

2026-12-06 · **ต้นฉบับภาพสกิล ไม่ใช่ภาพจับจากเกมจริง**

ทำ `groundSlam` และ `meteor` ตาม remaining-production จำนวน6แผ่น /24เฟสที่วาดจริง ด้วย built-in `image_gen` 6ครั้ง ไม่มีภาพตัวละคร มือ ดาบจริง หรือพื้นสี่เหลี่ยมติดในเอฟเฟกต์ ไม่มีการสร้างร่างใหม่ ไม่เปลี่ยน canonical/ทะเบียน/โค้ดเกมหรือ batch01/02

| skill ID | ชิ้น | ลำดับ 4 เฟส |
| --- | --- | --- |
| groundSlam | charge | รวมพลัง → อัดพลัง → ปล่อยลง → เศษพลัง |
| groundSlam | impact | แตะพื้น → คลื่นรอยแตก → วงขาด → รอยพลังสลาย |
| groundSlam | debris | ยกเศษ → หินลอยสูง → แยกออก → กรวดตก |
| meteor | warning | ริมบาง → จังหวะแฉกดวงอาทิตย์ → เตือนเข้ม → ถอนวง |
| meteor | fall | หางแคบ → เปลวแยก → กลีบข้าง → หางต่อกลับ |
| meteor | impact | ไฟสัมผัสพื้น → ระเบิดหนัก → เปลวแตก → เศษถ่าน |

## ภาพตรวจ

- [ครบ24เฟส บนพื้นเข้มและหญ้าจริง](n54-legend-skills-batch05-phases.png)
- [GIF ตรวจ6องค์ประกอบ/4เฟส](n54-legend-skills-batch05-effects.gif) · [ถอดจาก GIF จริง](n54-legend-skills-batch05-effects-decoded.png)
- [FHD จังหวะอุกกาบาต](n54-legend-skills-batch05-game-scale.png) · [FHD จังหวะกระแทกพื้น](n54-legend-skills-batch05-slam-game-scale.png)
- [GIF ทั้งสองทิศทาง/24จังหวะ](n54-legend-skills-batch05-game-scale.gif) · [ถอด24เฟรมจริง](n54-legend-skills-batch05-game-scale-decoded.png)
- [ข้อมูลพิกัด/เวลา/SHA](n54-legend-skills-batch05.json) · [ผลตรวจอิสระ](n54-legend-skills-batch05-qa.json)

ตัวเลือกภาพนิ่งสองจังหวะมาจากเฟรมจริงคนละเวลาของ GIF เดียว ไม่ประกอบให้ทั้งสองสกิลระเบิดพร้อมกันเพื่อหลอกว่าเป็น gameplay

## จุดยึดและลำดับที่ตรวจ

ใช้ Warrior attack6 และ Mage cast6 ที่เลือกแล้วจาก `n54-legend-runtime.json` รักษา PNG ร่างและอาวุธเดิมทุกไบต์ ช่อง256/จุดยืน[128,192]/ตัวสูง150native/draw0.5/camera1.6875=126.5625screenpx ใช้ BILINEAR และกลับภาพทั้งร่าง/เอฟเฟกต์สำหรับหันซ้าย ไม่หมุนตัวละครหรือใช้mask128เก่า

- charge ดาบอ้าง midpoint ระหว่าง grip กับ weaponTip ของเฟรมจริง ไม่มีดาบวาดเพิ่ม
- groundSlam ใช้ `attack frame2.weaponTip=[240,192]` ซึ่งอยู่ระดับพื้น จุดกระแทกบนจอขวา[444.5,500] /ซ้าย[515.5,850] แล้วคง ground point นี้สำหรับ shockwave และ debris
- target ของ Warrior อยู่ใกล้จุดกระแทกจริง ตรวจ peak impact phase1 ซ้อน alpha≥128 กับตัวศัตรู3,321พิกเซลทั้งสองด้าน เป็นการตรวจการจัดภาพ ไม่ใช่ hitbox/range/damage
- meteor warning อยู่ที่ ground ของเป้าหมาย ไม่ผูกกับมือหรือคทา วงกลางโปร่งให้เห็นศัตรูและช่องหลบ
- fall มี core origin[128,176] และวัดปลายล่าง opaque ของแต่ละเฟสจริง ตัวอย่างเฟสสุดท้ายของการตกใช้ tip pixel[128,219]/ขอบล่าง[128.5,220] จัด core endpoint ให้ปลายนี้ลงถึง ground เดียวกับวงเตือนและ impact พอดี
- ขวา warning/ปลายตก/impact ใช้[1530,500]เหมือนกัน ซ้ายใช้[1350,850]เหมือนกัน จึงไม่มีแรงปะทะลอยห่างจากอุกกาบาต

จังหวะภาพทดสอบ: warning0–ก่อน480ms → fall480–960ms → impact1040–ก่อน1440ms → recovery ไม่แสดง warning/fall/impact พร้อมกัน เว้นหนึ่งจังหวะตรวจ80msระหว่างภาพปลายตกกับภาพปะทะแรกเพื่อเห็น handoff ชัด ค่าเหล่านี้เป็นจังหวะดูงานศิลป์ ไม่ใช่เวลาเกมที่ยืนยันแล้ว

charge/shock/debris ใช้ clocks160/120/100msแยกกัน warning/fall/impact ใช้120/100/100ms ภาพประกอบเก็บทุก80msรวม24เฟรม จึงมีการถือเฟสตามการปัด clock ส่วน GIF ตรวจรูปร่างอิสระใช้160msคงที่4เฟรม

## ต้นฉบับและการจัดไฟล์

raw6ไฟล์ขนาดจริง1254×1254 ช่องละ627 เก็บ original bytes, absolute generator paths, SHA, literal prompts, reference roles และพิกัด crop ใน `art/source/n54/legend-skills/source-batch05/generation.json` ใช้ reference เพื่อสี/วัสดุ/ขนาดเท่านั้น ไม่มีการตัดโปสเตอร์มาทำเอฟเฟกต์ ไม่มีการวาดพลังด้วยสคริปต์

normalization ใช้อัตรา230/627ร่วมทั้ง4เฟสของแต่ละแผ่นเพื่อเผื่อขอบ แล้วเลื่อน socket ที่วัดตามจริง ไม่ fit bbox ทีละเฟส มี nativeOrigin และ proposedWorldAnchorMode/targetBodyAnchor แยกชัดทั้งweapon-local/world-ground/target-ground/world-travel

ใช้พาเลตร่วม64RGBสำหรับ Warrior3ชิ้น และ64RGBสำหรับ meteor3ชิ้นในชุดนี้ ไม่บังคับธาตุอื่นเข้า palette เดียวกัน ล้างalpha<32/neutral low-alpha haze แล้วใช้alpha0/64/128/192/255 รักษาเนื้อไฟส้มแดงและหินสีเทาที่ alphaสูง ไม่ใช้เกณฑ์ตัดแดงของ magicBolt กับไฟ จำนวน cleanup/remap ต่อเฟสอยู่ใน generation JSON ภาพเข้ม/หญ้าไม่เห็นแผ่นพื้นทึบหรือหมอกเทาใต้รอยแตก

NORMAL blend รักษารูปทอง/ม่วงและเนื้อไฟ ถ้าเพิ่ม ADD hot light ต้องแยกชั้นภายหลัง ไม่ใช้ ADD ทั้งชิ้น

## ผลตรวจและขอบเขต

ผ่าน `audit.py`: raw6 byte-exact, promptsตรงliteral, 24เฟสSHAไม่ซ้ำในแต่ละแผ่น,64สี/คลาส,alpha5ระดับ,ขอบ≥2px,warningcentreโปร่ง,leadingTipอยู่บนพิกเซลทึบจริง,input body/rig/reference ไม่เปลี่ยน และ `npm run art -- --out=<own scratch>` เป็น COPY6/6 PNG/RGBAตรงต้นฉบับ รวม6,291,456ไบต์RGBA ถอด GIF จริงได้4/24เฟรมทึบบนฉาก ตรวจทั้งสองทิศและปลายอุกกาบาตลงจุดเตือน/impactเดียวกันผ่าน

ยังเป็น source-only / HeadAcceptedfalse / Codefalse / runtimefalse / newCanonical0 ให้ Head ตรวจและตั้ง canonical/event contract Code คุม hitbox, radius, range, damage, cooldown, velocity, AI และ balance ทั้งหมด ไม่มี proofว่าเข้าเกม เล่นได้ หรือทดสอบ18สกิลพร้อมกันแล้ว
