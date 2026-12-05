# N50 หมู่บ้าน HD — 34/55 PNG

First29เผยแพร่และrootตรวจผ่านแล้ว (ล่าสุด58f594a). ชุดใหม่G4last5: windmill/camp_tent/camp_stall/campfire_3f/rock_group. สี่ภาพstaticรับจากoriginalbuiltin nativecandidateเดิม ตรวจguide/nativeSHAแล้ว ไม่generateซ้ำ; กองไฟเป็นoriginalscriptวาดnative3posesตามข้อยกเว้นที่rootอนุญาต ไม่อ้างว่าเป็นbuiltin ทุก29canonicalเดิมคงSHAทุกไบต์ ไม่แตะruntime/status/registry

## ภาพตรวจ

[Kitรวม](n50-village-kit.png) · [nativeatlas1×ทุกชิ้น](n50-native-atlas.png) มีWarriorN47approved92native/46worldข้างบ้านแดงbaselineเดียวกันตามnativeAtlasPackingในJSON · [gateFullHD](n50-gate-passage-gameview.png) world640สูง/×1.6875/HD×0.84375 · [wallH/V](n50-wall-wrap.png) / [H–water–H](n50-wall-water-wrap.png) / [fountain3poses](n50-fountain-overlay-3poses.png) / [GIF](n50-fountain-overlay.gif)

ภาพยังเป็นkitproof ไม่ใช่rebuildN48ครบซึ่งทำเมื่อจบ55ชิ้น ไม่มีการอ้างintegratedในเกม

## G4first5

บ้านblueหลังคาสเลต/ประตูขวา/windowpairต่างจากred, บ้านgreenเล็กกว่าพร้อมlaundrylineในcanvas, สะพานโค้ง4lanterns/2rails, dockพร้อมrowingboat/oars/mooringposts, roofedstonewell+bucket ตรงN48ที่ผ่านแล้ว World/native/scaleใช้prompt55B: blue300×320×3, green260×280×3, bridge360×220×3,dock240×140×3,well120×140×3; caps48/24

Bridgeและdock **blockingFootprint=null** โดยตั้งใจ ห้ามfilledboxปิดทางเดิน ใช้bridge railCollisions2polylinesและwalkableDeck/entryPoints; dockใช้postCollisionscircles+boatBoundsแยกจากwalkableDeck. Boatcentre/bow/entry/moorings, bucketcentre, laundryendpoints, doors/chimney/lightsเป็นnativepointsจริงตรวจbodyalphaแล้ว รวม28จุดชุดนี้ และfootprintทุกแบบอยู่ในcanvas

## Geometry/FXเดิมที่คงไว้

Gates2ช่อง208native=104worldโปร่งจริง lower96rows19968pixelsแต่ละประตู. WallH/VและH–water4crosspairs×140rowsRGBAตรงกัน, riverflowrect[40,92,112,48]native=56worldเปิดalpha0ไม่มีblackvoid เหลือpiers20world

FountaingroundBasinCenter[200,243]alignN49mosaiccentreไม่ใช่originbottomfront[200,298]; spout[200,79], overlayorigin[136,71]+local[64,8]. WaterFXtotal384×128scale1 frameInfo3×128,3emittersนิ่ง/3posesต่างจริง ไม่มีgroundblackshadowเพราะstaticbaseมีแล้ว เก็บintentionaldroplets20components. RoleexceptionsของFX/walltilesระบุJSON

## Checksและsource

Current34PNG =18,076,208expandedpixels ตรวจทุกRGBAblock/pipeline/native/alpha0,255/caps/bodyBlack0แล้ว รายงานart/source/n50-validation.json. ชุดใหม่5npm run artผ่าน: windmill320×480×2, camp_tent240×200×3, camp_stall200×160×3, rock120×80×3 และcampfiretotal192×64scale1COPY3cells64. สี35/26/26/22/22ตามลำดับstatic4และsheet; shadows#000000เฉพาะfloorขวาล่าง bodyoutline1pxlocalhueไม่ใช้black. Canonical sourcegroundshadowแสดงopacity0.2ในpreview

Sourceart/source/n50-g4-generation.json/candidates.json/finish.mjs/pixels/ มีprovenanceและrawguideใหม่. รับcanonicalด้วย n50-adopt.mjs --group=g4 <approvedkeys>; n50-preview.mjs stagingkitJSON/MD/mainPNGก่อนpublishfinalbundleเท่านั้น และn50-audit.mjsตรวจครบ. WallVexplicit--min-grid56เป็นflagที่ระบุกริด ไม่ใช่ข้อจำกัดMIN_GRID16เดิม

รายชื่อ55จริงตามtable (queueราว56เป็นประมาณการ) และworld/native/scale/capครบn50-plan.json Actualanchors/palette/guideSHA/canonicalSHA/finishingอยู่JSONรายfile

| ไฟล์ | Native ×scale | สี/cap | visibleblackpixels |
|---|---|---|---|
| prop_town_house_red.png | 300×320 ×3 | 44/48 | 495 |
| prop_town_house_blue.png | 300×320 ×3 | 42/48 | 751 |
| prop_town_house_green.png | 260×280 ×3 | 39/48 | 689 |
| prop_town_inn.png | 440×380 ×2 | 45/48 | 856 |
| prop_town_potion_shop.png | 340×360 ×3 | 48/48 | 848 |
| prop_town_smithy.png | 440×360 ×2 | 45/48 | 982 |
| prop_town_class_hall.png | 560×460 ×2 | 45/48 | 539 |
| prop_town_guild_house.png | 400×380 ×3 | 44/48 | 619 |
| prop_town_bell_tower.png | 240×600 ×2 | 41/48 | 146 |
| prop_town_gate_north.png | 520×440 ×2 | 37/48 | 354 |
| prop_town_gate_south.png | 480×400 ×2 | 36/48 | 161 |
| prop_town_wall_h.png | 128×140 ×3 | 17/24 | 128 |
| prop_town_wall_v.png | 56×192 ×3 | 17/24 | 768 |
| prop_town_wall_corner.png | 140×180 ×3 | 37/48 | 49 |
| prop_town_wall_water.png | 192×140 ×3 | 17/24 | 60 |
| prop_town_wardrobe_tent.png | 260×220 ×3 | 37/48 | 506 |
| prop_town_stall_red.png | 200×180 ×3 | 42/48 | 310 |
| prop_town_stall_blue.png | 200×180 ×3 | 42/48 | 309 |
| prop_town_stall_green.png | 200×180 ×3 | 42/48 | 331 |
| prop_town_quest_board.png | 140×160 ×3 | 23/24 | 177 |
| prop_town_market_board.png | 140×160 ×3 | 23/24 | 382 |
| prop_town_fountain.png | 400×300 ×3 | 43/48 | 820 |
| prop_town_fountain_water_3f.png | 384×128 ×1 | 13/24 | 0 |
| prop_town_bridge.png | 360×220 ×3 | 23/48 | 277 |
| prop_town_dock.png | 240×140 ×3 | 27/48 | 817 |
| prop_town_well.png | 120×140 ×3 | 23/24 | 84 |
| prop_town_windmill.png | 320×480 ×2 | 35/48 | 1117 |
| prop_town_tree_mushroom.png | 300×380 ×3 | 32/48 | 196 |
| prop_town_tree_oak.png | 280×340 ×3 | 29/48 | 110 |
| prop_town_tree_pine.png | 160×280 ×3 | 30/48 | 83 |
| prop_town_camp_tent.png | 240×200 ×3 | 26/48 | 568 |
| prop_town_camp_stall.png | 200×160 ×3 | 26/48 | 403 |
| prop_town_campfire_3f.png | 192×64 ×1 | 22/24 | 111 |
| prop_town_rock_group.png | 120×80 ×3 | 22/24 | 30 |

## G4last5 และแหล่งที่มาตามจริง

Windmillสี่ใบพัด/ประตู, camp_tentผ้าใบและpennants, camp_stallโครงไม้, rockgroupหินแสงซ้ายบน ใช้nativecandidateเดิมขยายexactตามtable. รวม34PNG:33builtin rasterguides +1originalscriptasset (campfire_3f). ไม่อ้างeveryassetbuiltin; script art/source/n50-g4-campfire.mjs กับcandidateSHAอยู่finishingJSON

Campfireสามnative64×64มีstone/logsupportนิ่ง ฐานหน้า62ทุกเฟรม; flame/sparksสามposesต่างจริง. fireLight[32,45]คงที่และsmokeTopByFrame[33,12]/[39,10]/[31,8]เป็นจุดให้futureFXemit ไม่ได้วาดควันเทาติดbody. Origin[32,62]รายcell ไม่ใช้sheetcentre96. Floorblack37pixelsต่อframe/111ทั้งsheet แสดงopacity.2 ไม่มีglowลงพื้นนอกsprite. blockingFootprintรายcellไม่ใช้sheetwidth192. หลักฐานcampfireแยกอยู่n50-campfire-proof.json
