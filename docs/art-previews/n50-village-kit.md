# N50 หมู่บ้าน HD — ชุดภาพครบ55/55 PNG

Canonical55เผยแพร่และrootตรวจผ่านแล้ว01e8da8; ภาพประกอบเมืองแก้จุดแขวนสายโคมและน้ำใต้archแล้วเผยแพร่e827f14. N48concept/gameview/marketเป็นidentityที่เจ้าของผ่านแล้ว แต่ไม่อ้างว่าเจ้าของอนุมัติN50หรือเชื่อมruntimeแล้ว งานนี้ส่งcanonical+nativekit+metadataให้ผู้ประกอบเมืองใช้จริง ภาพrebuildเมืองจากชิ้นจริงเป็นnamespace n50-assembled*ที่อีกทีมจัดทำและแนบสองกล้องไว้ท้ายkitแล้ว

ตาราง55Bมี55PNGจริง (คิวใช้คำว่าราว56): houseanchor1+frame12+shops11+riverhomes10+small21 ไม่เติมphantomasset. **แหล่งที่มา54builtin rasterguides+1originalscriptasset**: campfire_3fเป็นoriginalnativeสคริปต์ตามข้อยกเว้นที่rootอนุญาต ไม่มีbuiltinguideและไม่อ้าง55builtin. ทุกguideใหม่ต่อrequestedasset/design ไม่crop/pasteconcept ไม่stock ไม่ลอกIPอื่น; generation/source/guideSHA/finisherSHA/actualpalette/anchorsแยกในJSON

## ภาพตรวจและสเกล

[Nativeatlas1×ครบ55](n50-native-atlas.png) มีWarriorN47approvedตัว92native=46worldข้างบ้านแดงbaselineเดียวกัน ดูnativeAtlasPackingในJSON · [Kitรวม](n50-village-kit.png) · [บ้านแดงคู่Warrior](n50-house-red-scale.png) · [gateFullHD](n50-gate-passage-gameview.png) · [wallH/Vต่อจริง](n50-wall-wrap.png) · [H–riverwall–H](n50-wall-water-wrap.png) · [fountain3poses](n50-fountain-overlay-3poses.png) / [GIF](n50-fountain-overlay.gif) · [fence3×](n50-fence-wrap.png)

FullHDproof1920×1080ใช้worldheight640: native2276×1280ลงsample.84375bilinear (=world×1.6875); N47body92native=>77.625screenpx. ภาพnativeproofแยกจากสองภาพประกอบเมืองจริงที่แนบท้ายkit Canonicalshadow#000000ทึบแสดงopacity.2ในpreview แสงซ้ายบน/outline1nativepixelเฉดเข้มlocalไม่ใช้blackบนbody

## Geometryและanchorsสำหรับประกอบ

- NativeHD=2×world; canonical×3ทั่วไป/×2เมื่อmaxgrid>400. Sheetsnative×1: fountain384×128=3cells128; campfire192×64=3cells64. Unitsทุกanchorเป็นnativepixels; campfireorigin[32,62]รายcellไม่ใช่sheetcentre96
- GatesN/Sช่อง208native=104worldโปร่งจริง lower96rows19968pixelsต่อประตู; collisionแยกpiersไม่filledboxปิดทาง. NorthdoorLeafขวา[372,348]ตามpatchปัจจุบัน
- WallH/VและfenceH/Vต่อRGBAทุกขอบ LR/TBจริง เป็นtileexceptionห้ามเพิ่มpaddingตรงขอบต่อ. H–water4crosspairs×140rowsตรงทุกRGBA; waterrect[40,92,112,48]native=56worldalpha0 ไม่มีblackvoid
- Fountain groundBasinCenter[200,243]ต้องalignN49mosaiccentre ไม่ใช่originbottomfront[200,298]. Spout[200,79], overlayorigin[136,71]+local[64,8]. FountainFX3emittersนิ่ง/posesต่างจริง เก็บintentionaldroplets20components ไม่มีfloorblackเพราะstaticbaseมีแล้ว
- Campfire3nativeposesต่าง469/411/483pixels; stoneband59–62นิ่งทุกRGBA, visiblewood43pixelsที่ไม่ถูกเปลวไฟบังนิ่ง. Origin/ฐาน62, fireLight[32,45], smokeTopByFrame[33,12]/[39,10]/[31,8]คือfutureFXemitters ไม่ใช่ควันเทาที่วาดติดมา. black37pixelsต่อcell/111ทั้งsheet; proofn50-campfire-proof.json
- Bridge/dock blockingFootprint=nullเพื่อไม่ปิดwalkabledeck ใช้railCollisions2polylines/postcircles/boatBoundsแยก; boat/bucket/laundry/door/chimney/windows/lanternsเป็นnativepointsจริง
- Final7: coop/tables/rug/sign/string/fences. Rugwalkable=trueและblocking=false; lanternstringoverheadgroundOrigin=null/attachmentPoints[8,10],[113,10]/blockingFootprint=null. FenceVbase119เป็นrepeat-edgeexceptionไม่ย้ายfootแถวท้าย. Signboards/papers/bannerไม่มีtext

ทุกbodyไม่มี#000000; pureblackเฉพาะfloor-shadowลงขวาล่าง เก็บในcanvas; alpha0/255/caps48buildings24small. Frontbaseท้าย2rows ยกเว้นairbornewaterFXซึ่งไม่มีgroundbaseและrepeatwalls/fencesใช้tileanchors. Footprintsไม่รวมcanopy/roof/shadow และแยกwalkable/overheadตามบทบาท

## Checks

Current55PNG=19,663,376expandedpixels ตรวจทุกRGBAblock/native/pipeline/hash/alpha/caps/bodyBlack0; first48SHAคงทุกไบต์ตามn50-frozen-first48.json. Last7npmrunartผ่านexact×3ทุกภาพ สี24/12/15/18/14/10/11ไม่เกิน24. Water/CampfireCOPY3squarecells; WallVexplicit--min-grid=56ระบุกริด ไม่ใช่ข้อจำกัดMIN_GRID16เดิม. ดูart/source/n50-validation.json. ไม่มีการแก้tools/runtime/status/registry

## ประกอบpreviewและตรวจซ้ำจากcanonical

รันจากrepo rootโดยมีnpmdependenciesแล้ว คำสั่งเหล่านี้คืนscratchnative/masksจากcanonicalที่ตรวจSHA สร้างpipelineoutputsในscratch และสร้างpreview/manifestfinalbundleเท่านั้น ไม่generateguideหรือเขียนruntime

~~~powershell
node art/source/n50-restore-preview-native.mjs
node art/source/n50-check-kit.mjs
node art/source/n50-preview.mjs
node art/source/n50-audit.mjs
~~~

check-kitเรียกpixelate55fileตามmanifestและแยกWallVflag56; ไม่ใช้globงานอื่น. Restorepreviewคืนเฉพาะvisiblebody/blackmaskจากcanonical ไม่มีการเปลี่ยนcanonical. Sourcefinishingสำหรับแก้ภาพภายหลัง: n50-normalize.mjs(house), n50-finish.mjs(FrameA/B), n50-effects.mjs(fountain3f), n50-g3/g4/g5-finish.mjs(ต้นฉบับsupport), n50-adopt.mjs(รับexactcandidateเฉพาะkey), n50-g4-campfire.mjs+n50-adopt-campfire.mjs(originalscript). ห้ามสั่งregeneratecanonicalที่freezeแล้วโดยไม่มีงานแก้ใหม่

## รายการ55ภาพ

| ไฟล์ | world | Native ×scale | สี/cap | visibleblackpixels |
|---|---|---|---|---|
| prop_town_house_red.png | 150×160 | 300×320 ×3 | 44/48 | 495 |
| prop_town_house_blue.png | 150×160 | 300×320 ×3 | 42/48 | 751 |
| prop_town_house_green.png | 130×140 | 260×280 ×3 | 39/48 | 689 |
| prop_town_inn.png | 220×190 | 440×380 ×2 | 45/48 | 856 |
| prop_town_potion_shop.png | 170×180 | 340×360 ×3 | 48/48 | 848 |
| prop_town_smithy.png | 220×180 | 440×360 ×2 | 45/48 | 982 |
| prop_town_class_hall.png | 280×230 | 560×460 ×2 | 45/48 | 539 |
| prop_town_guild_house.png | 200×190 | 400×380 ×3 | 44/48 | 619 |
| prop_town_bell_tower.png | 120×300 | 240×600 ×2 | 41/48 | 146 |
| prop_town_gate_north.png | 260×220 | 520×440 ×2 | 37/48 | 354 |
| prop_town_gate_south.png | 240×200 | 480×400 ×2 | 36/48 | 161 |
| prop_town_wall_h.png | 64×70 | 128×140 ×3 | 17/24 | 128 |
| prop_town_wall_v.png | 28×96 | 56×192 ×3 | 17/24 | 768 |
| prop_town_wall_corner.png | 70×90 | 140×180 ×3 | 37/48 | 49 |
| prop_town_wall_water.png | 96×70 | 192×140 ×3 | 17/24 | 60 |
| prop_town_wardrobe_tent.png | 130×110 | 260×220 ×3 | 37/48 | 506 |
| prop_town_stall_red.png | 100×90 | 200×180 ×3 | 42/48 | 310 |
| prop_town_stall_blue.png | 100×90 | 200×180 ×3 | 42/48 | 309 |
| prop_town_stall_green.png | 100×90 | 200×180 ×3 | 42/48 | 331 |
| prop_town_quest_board.png | 70×80 | 140×160 ×3 | 23/24 | 177 |
| prop_town_market_board.png | 70×80 | 140×160 ×3 | 23/24 | 382 |
| prop_town_fountain.png | 200×150 | 400×300 ×3 | 43/48 | 820 |
| prop_town_fountain_water_3f.png | 64×64 | 384×128 ×1 | 13/24 | 0 |
| prop_town_bridge.png | 180×110 | 360×220 ×3 | 23/48 | 277 |
| prop_town_dock.png | 120×70 | 240×140 ×3 | 27/48 | 817 |
| prop_town_well.png | 60×70 | 120×140 ×3 | 23/24 | 84 |
| prop_town_windmill.png | 160×240 | 320×480 ×2 | 35/48 | 1117 |
| prop_town_tree_mushroom.png | 150×190 | 300×380 ×3 | 32/48 | 196 |
| prop_town_tree_oak.png | 140×170 | 280×340 ×3 | 29/48 | 110 |
| prop_town_tree_pine.png | 80×140 | 160×280 ×3 | 30/48 | 83 |
| prop_town_lamp_post.png | 26×60 | 52×120 ×3 | 23/24 | 6 |
| prop_town_bench.png | 60×30 | 120×60 ×3 | 10/24 | 161 |
| prop_town_planter.png | 32×34 | 64×68 ×3 | 23/24 | 7 |
| prop_town_flower_bed.png | 60×30 | 120×60 ×3 | 22/24 | 10 |
| prop_town_herb_garden_bed.png | 60×40 | 120×80 ×3 | 24/24 | 15 |
| prop_town_barrel_group.png | 56×44 | 112×88 ×3 | 15/24 | 13 |
| prop_town_crate_group.png | 56×44 | 112×88 ×3 | 14/24 | 18 |
| prop_town_sacks.png | 44×30 | 88×60 ×3 | 18/24 | 15 |
| prop_town_hay_bale.png | 48×36 | 96×72 ×3 | 12/24 | 16 |
| prop_town_hand_cart.png | 60×48 | 120×96 ×3 | 17/24 | 301 |
| prop_town_training_dummy.png | 30×56 | 60×112 ×3 | 14/24 | 13 |
| prop_town_weapon_rack.png | 60×54 | 120×108 ×3 | 22/24 | 20 |
| prop_town_anvil.png | 40×30 | 80×60 ×3 | 21/24 | 18 |
| prop_town_vegetable_patch.png | 60×48 | 120×96 ×3 | 23/24 | 21 |
| prop_town_chicken_coop.png | 60×60 | 120×120 ×3 | 24/24 | 87 |
| prop_town_inn_table_set.png | 60×48 | 120×96 ×3 | 12/24 | 130 |
| prop_town_market_rug.png | 60×40 | 120×80 ×3 | 15/24 | 158 |
| prop_town_signpost.png | 34×56 | 68×112 ×3 | 18/24 | 8 |
| prop_town_lantern_string.png | 60×22 | 120×44 ×3 | 14/24 | 39 |
| prop_town_fence_h.png | 60×32 | 120×64 ×3 | 10/24 | 28 |
| prop_town_fence_v.png | 26×60 | 52×120 ×3 | 11/24 | 460 |
| prop_town_camp_tent.png | 120×100 | 240×200 ×3 | 26/48 | 568 |
| prop_town_camp_stall.png | 100×80 | 200×160 ×3 | 26/48 | 403 |
| prop_town_campfire_3f.png | 32×32 | 192×64 ×1 | 22/24 | 111 |
| prop_town_rock_group.png | 60×40 | 120×80 ×3 | 22/24 | 30 |

## Final assembled views — แนบท้ายkit

[ลานน้ำพุ1920×1080](n50-village-assembled-gameview.png) และ[ตลาด1920×1080](n50-village-assembled-market.png) เป็นภาพประกอบจากcanonicalจริง55ชิ้นในworldscene ไม่ได้cropconcept. แนบทั้งภาพโดยไม่resizeท้ายn50-village-kit.pngหลังnativekit/proofsเดิม สองกล้องเห็น23และ26uniqueassetsตามลำดับ จึงไม่อ้างว่าเห็นครบ55ในแต่ละภาพ. Worldsceneวางครบ55keyและตรวจcanonicalSHAตรงkitแล้ว รายงานอิสระdocs/art-previews/n50-assembled-view.jsonเก็บเป็นpathเท่านั้น ไม่hashreportJSONเพื่อหลีกเลี่ยงวงhashกับkitJSON

กล้อง1920×1080/worldheight640/native2276×1280/worldscale1.6875/HDscale.84375bilinear; N47body92native=46world=77.625screenpx. เงาblackopacity.2ก่อนy-sortbody. Plazaoriginworld[631,580], market[1211,740]; ทั้งสองworldboundsกว้าง1137.7777778สูง640. Source/compositeสองภาพเผยแพร่e827f14; SHAplaza93439f3600fdbc2ba50471d964b881d362efada3185924b4e7a394300bef41e1 และmarket a15a477cd5230f50e31063780580e9493fd134e703308abda07408e30f362c76

MetadataassembledViewsเก็บpaths/SHAสองPNG/camera/visibleassetkeys/footerRectโดยไม่hashreport. Rebuild4commandsด้านบนใช้PNGประกอบที่เผยแพร่แล้วเป็นread-onlyinputและสร้างmainkitใหม่แบบdeterministic ไม่แก้namespaceassembled/canonical55/runtime. แหล่งที่มาชุดภาพยัง54builtin+1originalscript; รอownerตรวจN50และไม่อ้างruntimecapture/integration
