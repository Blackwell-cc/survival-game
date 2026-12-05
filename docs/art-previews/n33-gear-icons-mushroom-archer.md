# N33 — ไอคอนอุปกรณ์นักธนู ป่าเห็ด

2026-12-05 · 6/11 ชิ้น · สไตล์ N19 เจ้าของอนุมัติแล้ว เตรียมภาพสำหรับคลาสที่ยังไม่เปิดเล่น ไม่อ้างว่าไอคอนรายชิ้นถูกเลือกหรือเข้าเกมแล้ว

![Moss Tracker และ Moonbow บนช่องความหายาก ×4 และทุกชิ้น ×1/×2](n33-gear-icons-mushroom-archer.png)

| ไฟล์ใน art/incoming | เซต | ระดับ | สี / จำกัด | ประกายภายนอก |
|---|---|---|---|---|
| icon_gear_bow_moss.png | mossTracker | common | 13/20 | 0 |
| icon_gear_quiver_moss.png | mossTracker | common | 19/20 | 0 |
| icon_gear_hood_moss.png | mossTracker | common | 14/20 | 0 |
| icon_gear_cloak_forest.png | mossTracker | common | 13/20 | 0 |
| icon_gear_boots_tracker.png | mossTracker | common | 14/20 | 0 |
| icon_gear_bow_moon.png | moonbow | rare | 15/20 | 0 |

ทุกชิ้นสร้างใหม่ด้วย built-in imagegen แยกต่อไฟล์ แล้วจัดกริดจริง32×32 ขยายตรง×32 เป็นPNG1024×1024 alpha0/255 ขอบโปร่งใส2px ทุกพิกเซลอยู่ในx/y2–29 เส้นขอบ#1c1725 เงาด้านใน#33283f วัสดุแรเงา3–4ระดับจากซ้ายบน ไม่ทำAA/blur/soft gradients/dithering ไม่มีพื้น เงาทอด กรอบ ตัวอักษร หรือผู้สวมอยู่ในเครื่องแต่งกาย ทั้งหมดเป็นชิ้นใหม่จึงไม่มีแถวเปรียบไอคอนเก่า

Moss Tracker ใช้ไม้/หนังน้ำตาล หนังเทาอมเขียว มอสธรรมชาติและเชือกเข้ม ไม่มีอัญมณี ทองประดับ glow halo หรือประกาย กระบอกมีลูกศรขนเทา3ดอกที่นับแยกได้ ธนูวางเฉียง45องศา ปลายชี้ขวาบน สายอยู่ด้านล่างขวา รองเท้าเป็นคู่หันเฉียงขวา ชิ้นคลุมมีฮู้ด รอยพับ และชายรุ่ย ไม่ใช่ร่างคน

Moonbow ระดับrare ใช้หนังน้ำเงินเข้ม ขอบเงินจันทร์เสี้ยว สีฟ้าอ่อนเป็นไฮไลต์และอัญมณีที่ติดกับชิ้นเท่านั้น ไม่ทำhalo ภายนอกหรืออนุภาค แม้คำบรรยายรวมจะเขียนglow/floating spores ซึ่งใช้ในepicเท่านั้น ธนูMoonเป็นเงินขาวกับขอบทองตามรายการ ไม่ทำทั้งชิ้นน้ำเงิน รองเท้าSwiftยึดหนังน้ำตาลอ่อนกับปีกขาวที่ข้อเท้าทั้งสองเป็นหลัก เพิ่มเพียงรายละเอียดเซตสีน้ำเงิน/เงินเล็กน้อย ส่วนLongbowเป็นepic คงไม้เข้ม ด้ามหนังและสายสีอ่อน ไม่ทำทั้งชิ้นทองแบบlegendary ชิ้นepicมีแสงที่ติดวัสดุแบบ1pxและจุดสปอร์ฟ้าอมเขียว3จุด คงรูปทรงเป็นหลัก

อ้างอิงภาพบนตัว: หลังrootfetch/merge remoteล่าสุดตรวจแล้วไม่พบhat_hood_moss.png และhat_moon.png จึงยึดcatalogของMoss HoodและMoonlit Hatเพื่อกำหนดแบบสำหรับภาพบนตัวในอนาคต ไม่ใช้hood_shadow/hat_wizardหรือชื่ออื่นแทนitemที่ขาด บันทึกpresent=false/reviewed=false/planned=trueและเหตุผลในJSONโดยตรง ไม่แอบอ้างว่าเปิดดูactualสองไฟล์นี้แล้ว ส่วนเลเยอร์wpn_bow_moss/moon/long และoff_quiver_moss/moonถูกวางแผนทำภายหลังตามprompt43 โดยไอคอนกำหนดแบบให้ future overlays ไม่ใช่เหตุให้หยุดงาน

ตรวจnpm run art -- --out=art/.scratch/n33/check ผ่านไฟล์ที่ส่ง6/6 ทุกไฟล์แจ้งexact x32 pixel grid →32×32 ตรวจRGBAภาพขยายทุกพิกเซล6×1,048,576ตรงnativeและpipelineทุกไฟล์ alphaมีเพียง0/255 พาเลตไม่เกิน20ทุกระดับ ขอบ2pxสะอาด hashปัจจุบัน/file bare/pathเต็ม/grid[32,32]/scale32 พร้อมpromptเต็ม guidehash และproofอยู่ใน[JSON](n33-gear-icons-mushroom-archer.json)

ทำต่อ: quiver_moon, hat_moon, vest_moon, boots_swift, bow_long; ช่องยังไม่ส่งแสดงPENDINGชัดเจน ไม่แก้N19/N21 source, registry, src, tools, public/assets, tasks หรือcoord ให้Claudeลงทะเบียนและนำเข้า ไม่พบข้อคลาดทางเทคนิคที่ทราบ

เก็บnativeเพื่อความชัด: icon_gear_quiver_moss.png แยกขนลูกศร3ดอกแบบเหลื่อมและเส้นinkกั้น ตำแหน่งที่นับแยกได้อยู่ในJSON เปลี่ยน 100พิกเซลเฉพาะส่วนปลาย/ก้าน คงตัวกระบอกและวัสดุเดิม
