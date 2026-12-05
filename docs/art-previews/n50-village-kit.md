# N50 หมู่บ้าน HD — 24/55 PNG

First19เผยแพร่และrootตรวจผ่านแล้ว (style3301e2c / FrameA8d02e29 / FrameB230ae53 / G3first6 7dccaf7). ชุดใหม่G3last5คือ stall_red/blue/green + quest_board/market_board ตรวจรับจากnativecandidateที่ทีมสร้างไว้ด้วยbuiltin image_genแยกfileใหม่ ไม่generateซ้ำ ไม่crop/pasteconcept และไม่เปลี่ยน19canonicalก่อนหน้า

รายชื่อจริงprompt55Bมี55PNG (queueใช้ราว56เป็นประมาณการ). World/native/scale/capครบใน art/source/n50-plan.json. ยังไม่อ้างintegratedในเกมหรือN50ownerapproval

## ภาพตรวจและสเกล

- [Nativeatlas1×ทุกชิ้น](n50-native-atlas.png): shaderแสดงpureblackshadowopacity0.2บนN49grass มีWarriorN47approvedข้างhouseแดงที่baselineเดียวกัน ดูตำแหน่งnativeAtlasPackingในJSON
- [Kitรวม](n50-village-kit.png) / [ประตูFullHD](n50-gate-passage-gameview.png): โลกสูง640px world×1.6875 / HD×0.84375, N47ตัว92native=46world=77.625screenpx
- [H/Vต่อจริง](n50-wall-wrap.png) / [H–riverwall–H](n50-wall-water-wrap.png) / [น้ำพุ3poses](n50-fountain-overlay-3poses.png) / [GIF](n50-fountain-overlay.gif)
- ภาพเหล่านี้ยังเป็นscale/geometryproofของkit ไม่ใช่rebuildเมืองN48ครบ (ทำเมื่อครบkit)

## G3shops/plazaครบ11ชิ้น

Innmoon/porch/flowers, purpleapothecary+bottlewindow, smithyforge+anvilsign, blueclasshall+sunwindow/banners2, lockedguild+closedshutters+blankbanner, purplegoldtent+mirror/hangerตรงN48ที่ผ่านแล้ว ไม่มีrow21tables/gardenฝังเกินโจทย์ Guide/pixelcandidate/provenanceอยู่art/source/n50-g3-*; ตรวจguideSHAและcandidateSHAก่อนexpandตามgrid2×จริงทุกfile ใช้n50-adopt.mjsรับเฉพาะkeyที่rootปลดตามลำดับ; รอบล่าสุด5key. Door/chimney/lantern/windows/forge/mirror landmarksตามnativepixelsตรวจทึบบนbodyแล้ว; blockingfootprintsอยู่ในcanvas

## Geometryที่ตรวจแล้ว

- Gates2กว้าง208native=104worldจริง, lower96rowsโปร่ง19968pixelsต่อประตู; ใช้collisionสองpiersห้ามboxรวมปิดช่อง
- WallH/Vต่อRGBAทุกขอบ; H–waterทุก4crosspairs×140rowsตรงทุกค่า ทั้งstonecoursesและcap64period ไม่มีseamfog. Riverflowrect[40,92,112,48]native=56worldเปิดalpha0ไม่มีblackvoid เหลือpiers20worldในชิ้น96world
- FountaingroundBasinCenter[200,243]ต้องalignN49mosaiccentre, originbottomfront[200,298]ต่ำกว่า55native. Spout[200,79], overlayorigin[136,71]+local[64,8]ตรงกัน. WaterFXtotalgrid384×128scale1/frameInfo3×128 ไม่ขยาย, emitters3จุดนิ่ง, posesต่างจริง1090/1048/1147pixels, เก็บsemanticdroplets20componentsและไม่มีgroundblackshadow (staticbaseมีแล้ว)
- ทุกbodyไม่มี#000000; pureblackใช้เฉพาะfloor-shadow. Alpha0/255, caps48building/24small; outline1nativepixelเฉดวัสดุ แสงซ้ายบน; วัตถุตั้งพื้นฐานท้าย2แถว ส่วนwalltile/airborneFXมีroleexceptionระบุJSON

## Checksและประกอบซ้ำ

Current24PNG รวม13,957,520expandedpixels เปรียบเทียบทุกRGBAblockกับnativeและpipelineแล้ว; รายงานart/source/n50-validation.json (node art/source/n50-audit.mjs). ชุดใหม่5 npm run art exact×3ผ่านทั้งหมด. WallVใช้--min-grid=56ระบุคืน56×192โดยชัดเจน (ตัวแปลงปัจจุบันMIN_GRID16); น้ำFXnativeCOPY3×128ผ่าน. ไม่มีการแก้tools/runtime/status/registry

Sourcecommands: n50-normalize.mjs(house), n50-finish.mjs(keysFrameA/Bstatic), n50-effects.mjs(water3f), n50-adopt.mjs(keysG3), n50-preview.mjs และn50-audit.mjs. Metadataรายfileมีpalette/guideSHA/canonicalSHA/actualanchors/finishingmethod; rawguidesไม่ใช่selectedruntimeassets

| ไฟล์ | Native ×scale | สี/cap | bodybounds | visibleblackpixels |
|---|---|---|---|---|
| prop_town_house_red.png | 300×320 ×3 | 44/48 | 14,31,283,318 | 495 |
| prop_town_inn.png | 440×380 ×2 | 45/48 | 13,4,415,378 | 856 |
| prop_town_potion_shop.png | 340×360 ×3 | 48/48 | 7,17,332,358 | 848 |
| prop_town_smithy.png | 440×360 ×2 | 45/48 | 7,14,418,358 | 982 |
| prop_town_class_hall.png | 560×460 ×2 | 45/48 | 7,27,542,458 | 539 |
| prop_town_guild_house.png | 400×380 ×3 | 44/48 | 7,38,389,378 | 619 |
| prop_town_bell_tower.png | 240×600 ×2 | 41/48 | 13,5,211,598 | 146 |
| prop_town_gate_north.png | 520×440 ×2 | 37/48 | 7,4,497,438 | 354 |
| prop_town_gate_south.png | 480×400 ×2 | 36/48 | 6,26,468,398 | 161 |
| prop_town_wall_h.png | 128×140 ×3 | 17/24 | 0,0,127,138 | 128 |
| prop_town_wall_v.png | 56×192 ×3 | 17/24 | 7,0,44,191 | 768 |
| prop_town_wall_corner.png | 140×180 ×3 | 37/48 | 27,4,110,178 | 49 |
| prop_town_wall_water.png | 192×140 ×3 | 17/24 | 0,0,191,138 | 60 |
| prop_town_wardrobe_tent.png | 260×220 ×3 | 37/48 | 10,4,224,218 | 506 |
| prop_town_stall_red.png | 200×180 ×3 | 42/48 | 10,4,187,178 | 310 |
| prop_town_stall_blue.png | 200×180 ×3 | 42/48 | 8,4,186,178 | 309 |
| prop_town_stall_green.png | 200×180 ×3 | 42/48 | 7,8,180,178 | 331 |
| prop_town_quest_board.png | 140×160 ×3 | 23/24 | 7,6,124,158 | 177 |
| prop_town_market_board.png | 140×160 ×3 | 23/24 | 7,12,116,158 | 382 |
| prop_town_fountain.png | 400×300 ×3 | 43/48 | 32,6,366,298 | 820 |
| prop_town_fountain_water_3f.png | 384×128 ×1 | 13/24 | 7,7,376,120 | 0 |
| prop_town_tree_mushroom.png | 300×380 ×3 | 32/48 | 7,54,292,378 | 196 |
| prop_town_tree_oak.png | 280×340 ×3 | 29/48 | 7,47,272,338 | 110 |
| prop_town_tree_pine.png | 160×280 ×3 | 30/48 | 17,4,142,278 | 83 |

G3last5: แผงแดงผลไม้/น้ำเงินผ้า/เขียวเครื่องมือต่างกันตามN48; questboardมีหลังคา/marketboardเป็นeasel กระดาษเปล่าไม่มีletters. Counter/noticecentresและfloor-shadowตรวจจากnativecandidateจริง cap48stalls/24boards หน้าต่าง/ประตูไม่เติมเมื่อไม่มี. Old19SHAคงเดิม; n50-validation.jsonรายงาน24PNG/13,957,520expandedpixels.
