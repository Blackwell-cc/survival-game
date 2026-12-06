# N54 รัง A — ชุดพร้อมให้ Claude Code นำเข้า

ชุดภาพครบ19ไฟล์ตามภาคB: พื้นหินเมืองไหม้4แบบ +ของขอบฉาก15ชิ้น (รอยลาวา/เถ้าถ่าน2, propsภาพนิ่ง12, ไฟกระถาง4เฟรม1sheet). Propsครบเสาสูง/เตี้ย รูปปั้นมังกร ปีกหัก กองสมบัติ หีบเปิด ซุ้มซ้าย/ขวา ฐานกระถางไฟ ธงไหม้ กองซาก และตอไม้ไหม้. รายชื่อ/hash/จุดพื้น/footprint/ไฟอยู่ [n54-lair-runtime.json](n54-lair-runtime.json). ส่งทยอย11→16→19ชิ้นโดยไม่เปลี่ยนbytesของชุดก่อน.

Headเปิดnative/random3seed/allpairs/corners/FHDและoverlayจริงแล้ว ตรวจnpm19/19ผ่าน รวม683,520nativepixels/2,734,080RGBAbytesตรงต้นทางทุกพิกเซล. พื้น128nativeครอบ64world, 32สี alpha255 ทุก16H/16V/256cornerต่อได้ ค่าเฉลี่ย/interiorไม่เกิดแถบสลับ. รอยพื้น192×128ครอบ96×64world โปร่งไม่สร้างcollider/พื้นที่ดาเมจ. Propsเป็นexact×3ในincoming ตัวแปลงคืนnativeก่อนdraw0.5; ไม่วาดไฟล์incomingที่ขยายไว้ตรงๆ. สี≤48 alpha0/255 เงาดำเฉพาะพื้นแบนและแยกจากbody/footprint. ไฟแยกเป็นnative-sheet512×128/4cells128/draw0.5/60RGB/alpha5ระดับ, frame160msเป็นartproposal. Headdecodeไฟ+FHD8encodedframesจริงเทียบhash/durationครบ.

ซุ้มคู่มีเฉพาะ2piercolliders ช่องกลางโปร่ง263native/131.5world ไม่มีmiddlecollider; pair offsetsและpolygonsอยู่runtime.archPairs. ช่องนี้เป็นทางของผู้เล่น ไม่บีบหรือย่อมังกรให้ลอดซุ้ม. กระถางไฟวัดจุดชามnative[64,41]/worldOffset[0,-59]จริง ผูกไฟorigin[64,112]ทุกphase/offset0; foregroundrimเริ่มrow44และcentralprongใช้พิกเซลbaseเดิมบังไฟด้านหลังตามgeometry. BasePNGและcolliderคงเดิมเมื่อเพิ่มไฟ ไม่มีcollider/ดาเมจจากเปลวไฟตกแต่ง.

ใช้ซากเมืองAที่เลือกแล้ว วางของหนาแน่นรอบขอบ ปล่อยกลางสนามให้เห็นการต่อสู้และตัวมังกร331world. มังกรใช้draw1/cell384/ground[192,352] ส่วนพื้น/propsใช้draw0.5คนละความหนาแน่นโดยตั้งใจ. ภาพproofใช้neutral studyมังกรเก่าเพื่อเทียบขนาด ไม่ใช่ภาพเกมหรือbossanimationที่ลงเกมแล้ว. Codeเลือกขอบสนามจริงและทดสอบทางเดิน/collision/occlusionจากเกม ห้ามถือรูปproofเป็นhitboxหรือlayoutที่ทดสอบแล้ว.

ดู [ภาพรวมpropsครบ13](n54-lair-props-batch03-native.png), [ไฟในฉาก](n54-lair-props-batch03-gameview.gif), [พื้น+รอยพื้นครบ6](n54-lair-ground-decals-all6-atlas.png). ทั้งหมดเป็นartproofแยกส่วน ไม่ใช่ภาพcaptureเกมหรือการอนุมัติlayout/collision.

แยกงานนี้จากฉาก1ที่Claudeรายงานใช้legend20/minions20/skills41แล้ว. Newlair19ยัง CodeACK=false/runtimeIntegrated=false/deployed=false. หลักฐาน Head: [tiles QA](n54-lair-tiles-head-qa.json), [edge QA](n54-lair-edge-head-qa.json), [fire QA](n54-lair-fire-head-qa.json). TOWN-V5 B/Cยังรอเจ้าของผ่านA.
