# N50 หมู่บ้าน HD — 7/55 PNG

บ้านแดงstyleanchor rootผ่านและเผยแพร่3301e2cแล้ว; ชุดใหม่FrameA6ประกอบด้วยหอระฆัง ประตูเหนือ–ใต้ wallH/V และcornertower ส่งrootตรวจต่อ ไม่มีการแก้runtime/registry และไม่อ้างN48เมืองใหม่integrated

รายชื่อจริงในprompt55Bคือ55PNG (queueใช้ราว56เป็นประมาณการ): anchor1 + townframe12 + shops11 + riverhomes10 + small21 แผนworld/native/scale/capทุกไฟล์อยู่ art/source/n50-plan.json

## ภาพตรวจ

- [Atlasnative1×](n50-native-atlas.png): ทุกชิ้นกริดจริง เห็นN47Warrior92native/46worldข้างบ้านแดงที่baseline958เดียวกัน blackshadowแสดงopacity0.2บนN49grass
- [กำแพง4H/3V](n50-wall-wrap.png): ต่อgeometryจริง ไม่มีendcapsหรือaveragefog
- [ประตูพร้อมWarriorที่FullHD](n50-gate-passage-gameview.png): โลกสูง640px, world×1.6875, HD×0.84375 (native2276×1280→1920×1080bilinear) ประตูNวาง878,340 / hero1074,670 เท้าnative778เดียวกัน ผ่านช่อง208native=104worldจริง เป็นscale/geometryproof ไม่ใช่เมืองN48ที่rebuildครบ
- [บ้านแดงscaleเดิม](n50-house-red-scale.png) / [gameviewเดิม](n50-house-red-gameview.png)

## วิธีทำและgeometry

ทุกassetมีbuiltin image_genใหม่แยกต่อfile ใช้N48conceptทั้งภาพและบ้านแดงเป็นidentity/style reference ไม่crop/pasteconcept Rawguideมีพิกเซลหลงสีดำภายนอก จึงเก็บprimarybodycomponent+internalcavityเดิมและแยกfloor-shadow componentขวาล่างก่อนfit ไม่มีfloatingartifactsในcanonical Alpha0/255ทุกไฟล์; outline1nativepixelเฉดเข้มวัสดุไม่ใช้black; #000000สงวนเฉพาะfloor shadow

หอระฆังnative240×600ขยาย×2=480×1200ไม่ใช่×3 ประตู520×440/480×400ขยาย×2 ช่องguideเดิมหลังfitกว้าง163/124nativeจึงcalibrateด้วย3-segmentnativewarpให้208exact พร้อมclearalpha0rectangleล่าง96แถวทุกพิกเซลและต่อstonejambขอบให้ตรวจwidthจริงได้ Sunkeystonegoldpixelsคงaspectจากrasterก่อนwarp ไม่ยืดเป็นวงรี ไม่ใช้blackvoidปิดช่อง

Hwallใช้sourcegeneratedbody1379×479sampleuniformตามheight139→400×139แล้วcropช่วงกลาง128 จึงได้bodyสูง139native/69.5worldพร้อมเม็ดหินสัดส่วนเดิม ไม่ยืดทั้งแถบ4merlons จากนั้นใช้capbitmapสมบูรณ์ของguideเดิมจัดperiod64nativeและmin-errorrasterquiltซ่อมรอยต่อ Vwallใช้uniformscaleตามwidth44nativeแล้วcropความยาวให้192 จึงbodybounds[7,0,44,191]กว้าง38native/19world ไม่ใช่ช่องใสส่วนใหญ่ และparapetedgeperiod32native ทั้งสองทิศต่อRGBAขอบจริงได้; wallHมีshadowrow139ที่ขอบล่าง / wallVมีbody+side-shadowต่อผ่านขอบบนล่างโดยตั้งใจสำหรับtile ไม่มีstandaloneendcap

JSONรายงานnativebodybounds/visibleblackshadowcounts/door/chimney/lantern/windows/gatepassage/blockingfootprintครบ ประตูใช้collisionboxesสองเสาแยกกัน **ห้ามใช้boxรวมปิดช่องเดิน** ภาพบ้านแดงcanonicalคงSHA73aca3a3899fd96c999c45c636b8c2af3686eacabdd9de5794db1f490cd0c6e5ทุกไบต์

## Pipeline

npm run art -- --out=art/.scratch/n50/check <file> ผ่านexactgridทั้งหมด; wallVใช้ --min-grid=56 เพื่อระบุกริดคืน56×192ให้ตรงสเปก (ตัวแปลงปัจจุบันมีMIN_GRID16) ไม่แก้tools Sourceguide/prompt/SHA/nativefinishing/anchorsอยู่art/source/n50-* · รันใหม่ด้วย n50-normalize.mjs สำหรับhouse / n50-finish.mjs <keys> สำหรับFrameA / n50-preview.mjs สำหรับภาพตรวจ

| ไฟล์ | Native ×scale | สี/cap | bodybounds | visibleblackpixels |
|---|---|---|---|---|
| prop_town_house_red.png | 300×320 ×3 | 44/48 | 14,31,283,318 | 495 |
| prop_town_bell_tower.png | 240×600 ×2 | 41/48 | 13,5,211,598 | 146 |
| prop_town_gate_north.png | 520×440 ×2 | 37/48 | 7,4,497,438 | 354 |
| prop_town_gate_south.png | 480×400 ×2 | 36/48 | 6,26,468,398 | 161 |
| prop_town_wall_h.png | 128×140 ×3 | 17/24 | 0,0,127,138 | 128 |
| prop_town_wall_v.png | 56×192 ×3 | 17/24 | 7,0,44,191 | 768 |
| prop_town_wall_corner.png | 140×180 ×3 | 37/48 | 27,4,110,178 | 49 |

Independent full RGBA report: art/source/n50-validation.json (node art/source/n50-audit.mjs). Current7PNG =3,608,048expandedpixels, binaryalpha, caps48/24, source-bodyblack0, both208nativepassages/lower96rowsclear andwallRGBAjoinsPASS.
