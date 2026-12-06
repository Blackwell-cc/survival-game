# N54 รัง A — ชุดพร้อมให้ Claude Code นำเข้า

ชุดปัจจุบัน16ไฟล์: พื้นหินเมืองไหม้4แบบ +รอยลาวา/เถ้าถ่าน2 +ของขอบฉาก10 (เสาหักสูง/เตี้ย รูปปั้นมังกร ปีกหัก กองสมบัติ หีบเปิด ซุ้มซ้าย/ขวา ฐานกระถางไฟ และธงไหม้). รายชื่อ/hash/จุดพื้น/footprint อยู่ [n54-lair-runtime.json](n54-lair-runtime.json). ยังเหลือขอบฉากอีก2staticและไฟกระถาง1sheetในงานเดิม กำลังผลิตต่อ ไม่ต้องรอครบก่อนรับ16ชิ้นนี้. ชุดแรก11เผยแพร่ก่อนแล้วที่caba682; เพิ่ม5ชิ้นโดยไม่เปลี่ยนbytesของ11เดิม.

Headเปิดnative/random3seed/allpairs/corners/FHDและoverlayจริงแล้ว ตรวจnpm16/16ผ่าน รวม550,400nativepixels/2,201,600RGBAbytesตรงต้นทางทุกพิกเซล. พื้น128nativeครอบ64world, 32สี alpha255 ทุก16H/16V/256cornerต่อได้ ค่าเฉลี่ย/interiorไม่เกิดแถบสลับ. รอยพื้น192×128ครอบ96×64world โปร่งไม่สร้างcollider/พื้นที่ดาเมจ. Propsเป็นexact×3ในincoming ตัวแปลงคืนnativeก่อนdraw0.5; ไม่วาดไฟล์incomingที่ขยายไว้ตรงๆ. สี≤48 alpha0/255 เงาดำเฉพาะพื้นแบนและแยกจากbody/footprint.

ซุ้มคู่มีเฉพาะ2piercolliders ช่องกลางโปร่ง263native/131.5world ไม่มีmiddlecollider; pair offsetsและpolygonsอยู่runtime.archPairs. ช่องนี้เป็นทางของผู้เล่น ไม่บีบหรือย่อมังกรให้ลอดซุ้ม. กระถางไฟวัดจุดชามnative[64,41]/worldOffset[0,-59]จริง รอไฟแยกsheet; foregroundrimเริ่มrow44ต้องบังส่วนไฟที่อยู่หลังขอบชามตามgeometry. BasePNGคงเดิมเมื่อเพิ่มไฟ.

ใช้ซากเมืองAที่เลือกแล้ว วางของหนาแน่นรอบขอบ ปล่อยกลางสนามให้เห็นการต่อสู้และตัวมังกร331world. มังกรใช้draw1/cell384/ground[192,352] ส่วนพื้น/propsใช้draw0.5คนละความหนาแน่นโดยตั้งใจ. ภาพproofใช้neutral studyมังกรเก่าเพื่อเทียบขนาด ไม่ใช่ภาพเกมหรือbossanimationที่ลงเกมแล้ว. Codeเลือกขอบสนามจริงและทดสอบทางเดิน/collision/occlusionจากเกม ห้ามถือรูปproofเป็นhitboxหรือlayoutที่ทดสอบแล้ว.

แยกงานนี้จากฉาก1ที่Claudeรายงานใช้legend20/minions20/skills41แล้ว. Newlair16ยัง CodeACK=false/runtimeIntegrated=false/deployed=false. หลักฐาน Head: [tiles QA](n54-lair-tiles-head-qa.json), [edge QA](n54-lair-edge-head-qa.json). TOWN-V5 B/Cยังรอเจ้าของผ่านA.
