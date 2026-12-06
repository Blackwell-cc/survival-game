# MAP-POI · ครบ8/8

ภาพใหม่จากbuilt-in image_genแยกต่อasset/sheet เก็บraw/exactprompt/sourcehash/สูตรในart/source/map-poi ภาพประกอบใช้HERO5finalจริง native192/body150 draw0.5 origin169/192 สูง126.56pxที่FullHD ทุกcompositionเป็นart staging ไม่ใช่runtime capture ไม่เพิ่มlogicผ่านประตูและยังไม่อนุมัติผังใหม่

[Native G1](map-poi-native-atlas.png) · [Native G2](map-poi-gate-native-atlas.png) · [HERO5ผ่านช่องประตู](map-poi-gate-hero5-scale.png) · [NORMAL/ADDเทียบพื้นจริงและมืด](map-poi-fx-blends.png) · [GIF blendจริง](map-poi-fx-blends.gif) · [FullHD plaza](map-poi-plaza-fullhd.png) · [FullHD gate](map-poi-gate-fullhd.png) · [GIF idle→open→hero readable](map-poi-gate-staged.gif)

| ไฟล์ | Native grid / scale | สี | จุดอ้างอิง |
|---|---|---:|---|
| prop_town_quest_board.png | 140×160 ×3 | 47 | base158 |
| prop_town_fountain.png | 400×300 ×3 | 47 | base298 |
| prop_town_fountain_water_3f.png | 384×128 ×1 | 48 | rim-spill overlay |
| prop_env_wave_gate.png | 384×320 ×3 | 47 | base318 |
| prop_env_waystone.png | 128×192 ×3 | 47 | base190 |
| fx_env_wave_gate_idle_8f.png | 2048×256 ×1 | 64 | 128,224 |
| fx_env_wave_gate_open_12f.png | 3072×256 ×1 | 64 | 128,224 |
| fx_env_waystone_8f.png | 1024×128 ×1 | 5 | 64,64 |

Props≤48RGB alpha0/255 exact×3 หิน/ไม้ไม่ใช้pureblack; RGB000000เฉพาะcontainedfloor-shadowใต้body มีmask/boundsในsource. Gatebodyไม่ถูกตัด/วาดแทนเพื่อสร้างช่อง: authored openingโปร่งจริง208×183 (x88..295 y136..318), ลบfloor-shadow55pixelsที่ล้ำช่องเท่านั้น colliderเฉพาะ2pier ไม่มีตัวกลาง. Native sizes/worldsize×0.5/anchors/collidersอยู่JSON

FX≤64RGB alpha0/64/128/192/255 cell256/128nativeไม่ขยายก่อนconverter no dark outlines มี4pxmargins ทุกframeunique ไฟgroundอยู่ใต้actor แนะนำsolidbody NORMAL+lightcore ADD. มีperframe timing/energy/peakและmiddleclearanceในJSON idlepeak4/openpeak5/waystonepeak4. GateFXtop-left64,94 ground128,224ตรงgate192,318. Waystoneglintlocal64,64 top-left3,-5ตรงsuninset67,59 actualbody. จุดrouteเป็นvisualguidanceเท่านั้น ไม่มีinteractionใหม่

น้ำG1คือrim-spillsซ้าย/ขวา+upperpoolripples ไม่อ้างcentraljetและไม่มี1pxexceptionบนหิน Localrimspouts12/116,52 global148/252,116ลง142/258,180บนpoolจริง upperripplegeometriccentre200,99ถูกstoneoccludeกลาง Watertop-left136,64 origin0,0 ไม่มีฐานพื้น ไม่ทับsun/centralstone ทุกphaseauthoredต่างกัน ไฟล์G1ทั้ง3คงcde14d3ทุกไบต์

ทุกcanonicalผ่านnpmart --out scratch exactgridหรือCOPYunchanged fullRGBA/hash/alpha/palette/margins ตรวจnativeและactualGIFด้วยตนเอง. พื้นblendcardตรวจตรงselected-assetsSHAบนheadแล้ว sceneใช้newmatchingMAP-TEXroadstamps/fringe/ruinsอ่าน-onlyตามhash ไม่ใช้N49oldgrass_over. Headตรวจ/เลือก/ลงทะเบียนและpushตามprompt59 Claudeนำเข้าเกมแยกกัน ยังไม่อ้างruntimeหรือownerapprovalผัง

Actual GIF ตรวจWindows decoderครบ24×100ms FullHD และblend12×100ms เปิดดูแล้ว [compact actual GIF](map-poi-gate-staged-compact.gif) ย่อจากเฟรมGIFจริง HERO5ค้างneutral idle frame0ทุกtick ไม่มีrun/idleanimation MAP-TEXproofsnapshotgitabeb76fตามSHA ใช้read-onlyและยังรอownerreviewผังใหม่

Metadata correction: FX worldSize คือขนาดต่อเฟรม: gate idle/open128×128, waystone64×64; water64×64 เช่นกัน แยก sheetWorldExtent เฉพาะขนาดจัดเก็บ ไม่ใช้เป็นขนาดแสดงทั้งแผ่น. GIFหลักสำหรับเจ้าของคือ [compact640×360 /24×100ms /3.3MB](map-poi-gate-staged-compact.gif) ส่วน [FullHD32.6MB](map-poi-gate-staged.gif) เป็น diagnostic. JSONเก็บpath/size/timing/bytes/SHAครบ. Previewinputsผูกtrackedcanonical/nativefileที่SHAตรงa15755 และเก็บoriginalabsolute/scratch/sourcecommitในsourceSnapshot ไม่เปลี่ยนประวัติภาพเดิม. หลังสร้างproofใหม่ให้รัน node art/source/map-poi/reconcile-metadata.mjs เพื่อยืนยันbindingและขนาดต่อเฟรมอีกครั้ง (metadata only).
