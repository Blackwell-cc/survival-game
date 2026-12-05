# N50 หมู่บ้าน HD — 13/55 PNG

บ้านแดงstyleanchor rootผ่านและเผยแพร่3301e2cแล้ว; FrameA6เผยแพร่8d02e29แล้ว; ชุดใหม่FrameB6คืองานช่องน้ำ/น้ำพุstatic/น้ำFX3f/ต้นไม้3แบบ ส่งrootตรวจต่อ ไม่มีการแก้runtime/registry และไม่อ้างN48เมืองใหม่integrated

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
| prop_town_wall_water.png | 192×140 ×3 | 17/24 | 0,0,191,138 | 60 |
| prop_town_fountain.png | 400×300 ×3 | 43/48 | 32,6,366,298 | 820 |
| prop_town_fountain_water_3f.png | 384×128 ×1 | 13/24 | 7,7,376,120 | 0 |
| prop_town_tree_mushroom.png | 300×380 ×3 | 32/48 | 7,54,292,378 | 196 |
| prop_town_tree_oak.png | 280×340 ×3 | 29/48 | 7,47,272,338 | 110 |
| prop_town_tree_pine.png | 160×280 ×3 | 30/48 | 17,4,142,278 | 83 |

Independent full RGBA report: art/source/n50-validation.json (node art/source/n50-audit.mjs). Current13PNG =7,265,120expandedpixels, binaryalpha, caps48/24, source-bodyblack0, both208nativepassages/lower96rowsclear andwallRGBAjoinsPASS.

## FrameB6 / 13/55

[Atlas1×ทุกชิ้น](n50-native-atlas.png) วางN47ข้างhouseแดงที่baselineเดียวกัน · [H–water–H](n50-wall-water-wrap.png) · [น้ำพุ3poses](n50-fountain-overlay-3poses.png) / [GIF](n50-fountain-overlay.gif)

wall_waterใช้edgeRGBA/stonecourses/merlonheightจากwallHที่เผยแพร่แล้ว และarchrasterใหม่กลางชิ้น เลือกclearflowrect[40,92,112,48]native=56worldกว้าง เหลือpiers20worldในwall96worldให้เหมาะN48inlet ทั้งH→water/water→Hและselfขอบ140แถวRGBAตรงทุกค่า ไม่มีRGBblackปิดช่องน้ำ

Fountainnative400×300×3 ไม่มีfallingbaked/mosaic/staticfloor Spout[200,79], upperpool[200,108], lowerpool[200,199], **groundBasinCenter[200,243]**ให้alignกับmosaiccentre ไม่ใช้originbottomfront[200,298] ซึ่งต่ำกว่าจุดกลาง55native ระบุwaterOverlayOrigin[136,71] / localspout[64,8]ตรงกันทุกpose

WaterFXsheetเป็นnative**gridtotal384×128 scale1 / frameInfo3cells128×128** ไม่ขยาย และไม่มีgroundblackshadowเพราะstaticfountainมีแล้ว การเลือกsemanticblueflowเก็บdropletsตั้งใจ20components (ไม่ใช้largestcomponentลบทิ้ง) แล้วทำ3keyposesของtexture/ripples/dropletsต่างจริง1090/1048/1147RGBApixels emitter3จุดนิ่งทุกpose · เป็นexceptionเชิงบทบาทFXจากกฎฐาน/เงาวัตถุตั้งพื้น

ต้นไม้3ชนิดตามN48 ไม่มีหน้า/propsอื่นฝัง เก็บlocalgreenoutlineและshadowpureblackขวาล่าง (oak/pineใช้sourceflooralpha16thresholdเพื่อเก็บเงาอ่อนเดิม แล้วทำbinaryshapeให้rendererคุมopacity ไม่ใช่halo)

รัน6ไฟล์ด้วยnpm run art -- --out=art/.scratch/n50/check <files>: static5 exact×3 / FX COPY3×128ผ่าน ทั้ง7canonicalก่อนหน้าคงSHAทุกไบต์ ตรวจเต็ม13PNGรวม7,265,120expandedpixelsด้วย n50-audit.mjs SourceFXเพิ่มn50-effects.mjs และn50-water-preview.mjs / anchorsจริงทั้งหมดในn50-anchors.json
