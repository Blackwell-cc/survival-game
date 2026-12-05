# MAP-POI · ชุดแรก3/8

บอร์ด/น้ำพุ/น้ำ3เฟรม จากbuilt-in image_gen แยกต่อชิ้น เก็บraw/prompt/hash/สูตรในart/source/map-poi ภาพตัวอย่างใช้HERO5finalจริง native192/body150 draw0.5 origin169/192 สูง126.56pxที่FullHD ไม่มีN51เก่า ภาพประกอบเป็นการวางจำลอง ไม่ใช่runtime capture และยังไม่อนุมัติผังใหม่

[Native atlas](map-poi-native-atlas.png) · [HERO5 scale](map-poi-hero5-scale.png) · [น้ำจริงครบ3phase](map-poi-fountain-phases.png) · [ตำแหน่งน้ำ](map-poi-water-anchors.png) · [FullHD plaza](map-poi-plaza-fullhd.png) · [GIFจริง](map-poi-plaza.gif)

| ไฟล์ | กริด×scale | สี | ฐาน |
|---|---|---:|---|
| prop_town_quest_board.png | 140×160 ×3 | 47 | 158 |
| prop_town_fountain.png | 400×300 ×3 | 47 | 298 |
| prop_town_fountain_water_3f.png | 384×128 ×1 | 48 | overlay ไม่มีฐานพื้น |

Props47สีรวมfloorblack1สี alpha0/255 ทุกบล็อก×3ตรงกริด ผ่านpipelineและfullRGBA bodyไม่มีblack เงาfloorแบนลงขวาจากlower silhouetteอยู่ใต้bodyและไม่เกินกริด มีbody/shadowbounds+colliders+groundoriginในJSON น้ำnative384×128 COPYunchanged3เฟรมจริงไม่ซ้ำbinaryalpha≤48สี sourceกลุ่มน้ำถูกจัดalignตามspout/emitter/impactจากผิวน้ำจริง

น้ำพุ: rimspouts148/252,116ลงที่142/258,180 และupperpoolripplesศูนย์เรขาคณิต200,99ที่แกนหินบังกลาง ขยับออกจากฐานแกนหินเพื่อให้landingอยู่บนbluegreenpoolจริง ไม่ไหลทับsun/centralstone (occlusionmaskตามbodyจริง). Watertop-left136,64 localrimspouts12/116,52 ทุกframeopaquepixelตรงanchor ไม่มีcentraljet/exceptionpixelบนหิน น้ำเงา/การโต้ตอบใหม่ไม่มี runtimeยังไม่อ้างนำเข้า

บอร์ดกระดาษว่าง5ใบ ไม่มีอักษรและตราศาสนา ใช้sun8ray วัสดุไม้หินเป็นoriginal ไม่cropเรฟ/หัวหน้าคอนเซ็ปต์ลงasset. พื้นในplazaproofเป็นMAP-TEXW1draftอ่านอย่างเดียวตามhash ไม่ถือว่าอนุมัติผัง/เลือกพื้นใหม่โดยเจ้าของ หัวหน้าตรวจและลงทะเบียน/เผยแพร่ตามprompt59 แล้วClaudeค่อยประกอบเกม
