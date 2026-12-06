# N54 รัง A — ชุดพร้อมให้ Claude Code นำเข้า

ชุดแรก11ไฟล์: พื้นหินเมืองไหม้4แบบ +รอยลาวา/เถ้าถ่าน2 +เสาหักสูง/เตี้ย รูปปั้นมังกร ปีกหัก และกองสมบัติ5. รายชื่อ/hash/จุดพื้น/footprint อยู่ [n54-lair-runtime.json](n54-lair-runtime.json). ยังเหลือขอบฉากอีก7staticและไฟกระถาง1sheetในงานเดิม กำลังผลิตต่อ ไม่ต้องรอครบก่อนรับ11ชิ้นนี้.

Headเปิดnative/random3seed/allpairs/corners/FHDและoverlayจริงแล้ว ตรวจnpm11/11ผ่าน รวม351,232nativepixels/1,404,928RGBAbytesตรงต้นทางทุกพิกเซล. พื้น128nativeครอบ64world, 32สี alpha255 ทุก16H/16V/256cornerต่อได้ ค่าเฉลี่ย/interiorไม่เกิดแถบสลับ. รอยพื้น192×128ครอบ96×64world โปร่งไม่สร้างcollider/พื้นที่ดาเมจ. Propsเป็นexact×3ในincoming ตัวแปลงคืนnativeก่อนdraw0.5; ไม่วาดไฟล์incomingที่ขยายไว้ตรงๆ. สี≤48 alpha0/255 เงาดำเฉพาะพื้นแบนและแยกจากbody/footprint.

ใช้ซากเมืองAที่เลือกแล้ว วางของหนาแน่นรอบขอบ ปล่อยกลางสนามให้เห็นการต่อสู้และตัวมังกร331world. มังกรใช้draw1/cell384/ground[192,352] ส่วนพื้น/propsใช้draw0.5คนละความหนาแน่นโดยตั้งใจ. ภาพproofใช้neutral studyมังกรเก่าเพื่อเทียบขนาด ไม่ใช่ภาพเกมหรือbossanimationที่ลงเกมแล้ว. Codeเลือกขอบสนามจริงและทดสอบทางเดิน/collision/occlusionจากเกม ห้ามถือรูปproofเป็นhitboxหรือlayoutที่ทดสอบแล้ว.

แยกงานนี้จากฉาก1ที่Claudeรายงานใช้legend20/minions20/skills41แล้ว. Newlair11ยัง CodeACK=false/runtimeIntegrated=false/deployed=false. หลักฐาน Head: [tiles QA](n54-lair-tiles-head-qa.json), [edge QA](n54-lair-edge-head-qa.json). TOWN-V5 B/Cยังรอเจ้าของผ่านA.
