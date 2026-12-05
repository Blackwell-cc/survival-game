# N50 หมู่บ้าน HD — 48/55 PNG

First41เผยแพร่และrootตรวจผ่านแล้ว (ล่าสุด9e56dd8). ชุดใหม่G5second7: sacks/hay_bale/hand_cart/training_dummy/weapon_rack/anvil/vegetable_patch รับoriginalbuiltin nativecandidateเดิม ตรวจguide/nativeSHAก่อนขยาย ไม่generateซ้ำ ทุก41canonicalเดิมคงSHAทุกไบต์ ไม่แตะruntime/status/registry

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

Current48PNG =19,102,352expandedpixels ตรวจทุกRGBAblock/pipeline/native/alpha0,255/caps/bodyBlack0แล้ว รายงานart/source/n50-validation.json. ชุดใหม่7npm run artผ่านexact×3: sacks88×60, hay96×72, cart120×96, dummy60×112, rack120×108, anvil80×60, vegetable120×96 สี18/12/17/14/22/21/23ไม่เกิน24ทุกไฟล์; shadows#000000เฉพาะfloorขวาล่าง bodyoutline1pxlocalhueไม่ใช้black. Canonical sourcegroundshadowแสดงopacity0.2ในpreview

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
| prop_town_lamp_post.png | 52×120 ×3 | 23/24 | 6 |
| prop_town_bench.png | 120×60 ×3 | 10/24 | 161 |
| prop_town_planter.png | 64×68 ×3 | 23/24 | 7 |
| prop_town_flower_bed.png | 120×60 ×3 | 22/24 | 10 |
| prop_town_herb_garden_bed.png | 120×80 ×3 | 24/24 | 15 |
| prop_town_barrel_group.png | 112×88 ×3 | 15/24 | 13 |
| prop_town_crate_group.png | 112×88 ×3 | 14/24 | 18 |
| prop_town_sacks.png | 88×60 ×3 | 18/24 | 15 |
| prop_town_hay_bale.png | 96×72 ×3 | 12/24 | 16 |
| prop_town_hand_cart.png | 120×96 ×3 | 17/24 | 301 |
| prop_town_training_dummy.png | 60×112 ×3 | 14/24 | 13 |
| prop_town_weapon_rack.png | 120×108 ×3 | 22/24 | 20 |
| prop_town_anvil.png | 80×60 ×3 | 21/24 | 18 |
| prop_town_vegetable_patch.png | 120×96 ×3 | 23/24 | 21 |
| prop_town_camp_tent.png | 240×200 ×3 | 26/48 | 568 |
| prop_town_camp_stall.png | 200×160 ×3 | 26/48 | 403 |
| prop_town_campfire_3f.png | 192×64 ×1 | 22/24 | 111 |
| prop_town_rock_group.png | 120×80 ×3 | 22/24 | 30 |

## G4last5 และแหล่งที่มาตามจริง

Windmillสี่ใบพัด/ประตู, camp_tentผ้าใบและpennants, camp_stallโครงไม้, rockgroupหินแสงซ้ายบน ใช้nativecandidateเดิมขยายexactตามtable. สถานะG4เผยแพร่34PNG:33builtin rasterguides +1originalscriptasset (campfire_3f). ไม่อ้างeveryassetbuiltin; script art/source/n50-g4-campfire.mjs กับcandidateSHAอยู่finishingJSON

Campfireสามnative64×64มีstone/logsupportนิ่ง ฐานหน้า62ทุกเฟรม; flame/sparksสามposesต่างจริง. fireLight[32,45]คงที่และsmokeTopByFrame[33,12]/[39,10]/[31,8]เป็นจุดให้futureFXemit ไม่ได้วาดควันเทาติดbody. Origin[32,62]รายcell ไม่ใช้sheetcentre96. Floorblack37pixelsต่อframe/111ทั้งsheet แสดงopacity.2 ไม่มีglowลงพื้นนอกsprite. blockingFootprintรายcellไม่ใช้sheetwidth192. หลักฐานcampfireแยกอยู่n50-campfire-proof.json

## G5first7 — พร็อพเล็ก

สถานะG5first7เผยแพร่41PNGมี40builtin rasterguides+1originalscriptcampfire ทุก7ภาพใหม่cap24และoutline1nativepixelเฉดวัสดุ แสงซ้ายบน เงาพื้นpureblackลงขวาล่าง แสดงopacity.2ในpreview: lampเสาเหล็ก/โคมทองอำพัน, benchไม้, planterกระถางดอกไม้, flowerbedขอบหิน, herbbedผักสมุนไพร, barrelgroupถังไม้, crategroupลังไม้ ไม่ฝังNPCหรืออักษร. Actualorigin/groundOrigin/frontBaseRow/footprint/lanternอยู่JSON nativegridpixelsและตรวจlandmarkทึบจริง ไม่มีtextหรือพื้นสี่เหลี่ยมติดมา

Source n50-g5-generation.json/candidates.json/finish.mjs/pixels/ ใช้freshguidesที่ทีมสร้างไว้ รับexactcandidateผ่านn50-adopt.mjs --group=g5; หลักฐานsourceSHA/finisherSHAแยกรายfile. ไม่อ้างownerอนุมัติN50หรือintegratedruntime. Baseline34SHAอยู่n50-frozen-first34.json

## G5second7 — งานช่างและสวน

Current48PNGมี47builtin rasterguides+1originalscriptcampfire. กระสอบผ้าผูกปาก, ฟางมัดเชือก, รถเข็นไม้2ล้อพร้อมด้าม, หุ่นฝึกฟางบนเสาไม้ไม่มีความรุนแรง, rackอาวุธfantasyไม่มีสัญลักษณ์IPอื่น, ทั่งโลหะฐานไม้, แปลงผักขอบไม้ เข้าชุดวัสดุN48/N50. ทั้ง7ภาพcap24/gridHD2×world/expand×3/bodyoutline1nativepixelเฉดlocal/alpha0,255/blackเฉพาะเงาพื้น. Actualanchors/footprintsอยู่JSONแต่ละชิ้น ไม่อ้างintegratedruntime

First41SHAคงเดิมบันทึกn50-frozen-first41.json. Sourceguide/nativecandidate/finisherSHAเก็บในfinishing7และgeneration; n50-audit.mjsเทียบทุกexpandedRGBAกับnativepipelineรวมoldbaselinesครบ
