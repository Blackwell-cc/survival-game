# Exact-reference town v4 / NPC matches HERO5

เจ้าของปฏิเสธ v3/c024604 แล้ว สั่งให้ UI/ไอคอน/กรอบ/ครอป/ตำแหน่ง/เมืองตรง reference100% และย้ำ **NPC/PC ต้องใช้สเกลและสไตล์เดียวกับตัวละครหลัก** ห้ามนำ v3 ไปเปิดใช้ งานนี้เป็นของ root ไม่ซ้ำ Head N54 เจ้าของมีเฉพาะภาพ1536×1024 ไม่มี layer sources

## สิ่งที่ทำจริง

- `art/source/town-reference-v4/reference.png`: ภาพเจ้าของ SHA5481443b... byte-identical กับ refที่ส่งย้ำ
- `ui-crops/`:65 exact source crops รวม8skill icons/7menu icons/5shop signs/portrait/status/top utilities/chat/minimap ไม่มีการแทนด้วย CSS frame หรือไอคอนเก่า
- `runtime-ui/`:16คู่ `*-sample.png` / `*-chrome.png` ตัดalphaนอกทรงและเว้นช่องข้อมูลจริง โดยทุก RGB pixelที่เก็บไว้ตรงต้นฉบับ; `sample` ยังมีค่าตัวอย่างใช้เทียบภาพเท่านั้น
- `city-clean.generated.png`: built-in imagegen ลบ HUD/people/floatinglabels แล้วสร้างพื้นใต้สิ่งบังคืน โดยยึดอาคาร มุมกล้อง น้ำพุ รูปปั้น ฟากตลาด สวน แม่น้ำ และน้ำตกตามref ไม่ใช้ผังสี่เหลี่ยมเก่า
- `art/incoming/npc_*_idle_2f.png`: NPCใหม่8บทบาท native192/body150/origin96,169/draw.5 แบบเดียวHERO5 ชื่อเดิมแทน64cellเก่า 2ช่องเป็น **neutral poseเดียวถือค้าง** ไม่มีการอ้างสองท่าหรือanimationหายใจใหม่
- `town-reference-v4-composite.png`: ฉากที่สร้างคืน + NPCใหม่37ตัวบนจุดตัวอย่าง + Mageปัจจุบัน + UI source pixels เพื่อเทียบภาพ **ไม่ใช่ runtimecapture** และ stat/chat/name/channel/minimap เป็นsampleจากref
- `town-reference-v4-npc-hero-native.png`:8NPC+Mageเทียบnative192จริง เปิดตรวจแล้ว สัดส่วนหัว/ลำตัว/เท้าและงานผ้า/เกราะ/เส้นขอบเป็นชุดเดียวกัน
- `viewer.html`: slider เทียบsourceกับcandidateโดยตรง ไม่ใช่เกมจำลองหรือbackendปลอม

## สิ่งที่ตรงพิกเซล / สิ่งที่ยังไม่อ้าง

65cropsเท่าต้นฉบับทุกRGBA;16maskedpairsมีRGBตรงทุกpixelที่คงไว้ และทุกUIpixelที่ทึบในภาพประกอบเท่ากับต้นฉบับที่reference coordinateเดิม ขอบmaskวาดตามภาพจึงยังมีความคลาดด้านalpha/antialiasราว1px ซึ่งแยกกลับจาก flattened sourceอย่างสมบูรณ์ไม่ได้

ภาพเมืองที่สร้างเติมและNPCใหม่เป็น reconstruction/ใหม่ตามสไตล์ ไม่ใช่pixel-copyของต้นฉบับ จึง **ไม่อ้างทั้งเกมตรง100%** หรือว่าownerผ่านภาพประกอบv4แล้ว การไม่มีlayerต้นฉบับไม่ได้ยกเลิกความต้องการเจ้าของ ต้องเทียบactualruntimeและแก้ความต่างต่อ ไม่ใช้คำว่า100%กับผลตรวจhashของไฟล์คนละหน้าที่

## Native scale ของผู้เล่นกับ NPC ต้องเท่ากันจริง

| ค่า | HERO5 PC | NPCใหม่ |
|---|---|---|
| Cell / body | 192 /150 |192 /150|
| Ground origin / foot row |[96,169] /168|[96,169] /168|
| Draw scale ใน world |0.5|0.5|
| Bodyในworld |75|75|
| Town camera ที่1536×1024 |0.5|0.5|
| Bodyบนreferencecanvas |37.5≈38px|37.5≈38px|

ฉาก1536×1024วาดเป็นworld3072×2048 (`world=reference*2`); กล้องเมือง0.5 ที่ขนาดอ้างอิง จึงเห็น compositionทั้งเมืองและตัวละครทุกตัวเท่ากันตามref ที่FullHD1920×1080 ถ้าuniformfitทั้งภาพ จะเป็นcontent1620×1080,xoffset150,scale1.0546875,towncamera0.52734375,body39.55screenpx ไม่stretchภาพเป็น16:9 การตรวจexact baselineใช้1536×1024ก่อน สำหรับviewportอื่นให้ระบุfit/letterboxตามจริง

อย่าใช้NPC body46หรือ52เก่าแล้วตั้งscaleเฉพาะตัวอีก ไม่เปลี่ยนHERO5 native/rig/motion; การแสดงในเมืองกับกล้องต่อสู้เป็นคนละscene camera ปัจจุบันbattlecamera1.6875ยังได้body126.56ตามcontractเดิม

ภาพoverviewใช้ bilinear downsampleแบบเดียวกันกับPCและNPCเพื่อให้เส้นรายละเอียดไม่แตกเป็นลายดำที่ขนาดจอ38px ตัวnative192ยังalpha0/255/palette64และพิกเซลเดิม การกรองตอนแสดงผลไม่ใช่การขยาย/ย่อตัวNPCแยกจากPC

## Adapter ที่ Code ต้องทำก่อนเปิดใช้

1. `HubScene`/NPCloader: โหลด8ไฟล์เป็นcell192 (แทน64), origin169/192, scale.5, idle2ถือค้าง กริดชื่อเดิมไม่แปลว่าadapterเดิมใช้ได้; อ่าน `town-reference-v4-npc.json` ห้ามสืบintegrationclaimของN17เก่า
2. ปรับtownrendererให้ใช้ฉาก/พิกัดreference mappingคู่กัน ไม่ผสมcolliders/roads/spawns3000×3400หรือv3 2400×2200เดิม JSONv4ให้reference positions+actor world×2แล้ว
3. UI ใช้ source icon/art จริงและ `referenceRect` ที่1536×1024 ไม่วาดกรอบnavy/goldใกล้เคียงแทน ใส่data layerใต้/เหนือchrome cutoutsพร้อมdark backing, portrait crop, HP/progressfill และminimapcanvasตามระบบจริง กรอบportraitบางส่วนถูกหมวกบังในsource ต้องจัดclipของliveportraitให้เข้ากรอบและตรวจแยก
4. **ห้ามแปะ `*-sample.png` หรือ `ui-layer-sample.png` เป็นHUDเล่นจริง**: มีLv50/12480/8320/Asterion/CH1/แชตปลอม/minimapคงที่จากภาพ เจ้าของเลือกหน้าตาUI ไม่ใช่ให้สร้างสถิติหรือระบบonlineปลอม ตัวอย่างใช้เฉพาะvisualcomparison
5. รักษา8slots+Q/7เมนู/4utilities/3chattabsตามภาพครบ จุดที่ยังไม่มีระบบให้visibleแต่disabled+localizedcomingsoon tooltip ไม่ลบจนlayoutเปลี่ยน ไม่ใช้unreadbadge1จากsampleถ้าไม่มีmailจริง ไม่สร้างMPmechanicใหม่ ถ้าไม่มีmanaให้barรองผูกEXPพร้อมlabelจริง
6. ใช้sourceNPCheadจากsheetใหม่สำหรับdialogportrait (`portraitCropNative`ในNPCmanifest); อย่าแสดงN14portraitเก่าคนละartstyleเป็นหน้าของNPCใหม่
7. เมืองเป็นฉากprojected2D ไม่ใช่รูปroofให้ตีเป็นsolidboxทั้งหมด `walkable-mask.png`/polygonsเป็น**navigationdraft** ต้องตรวจวงน้ำพุ บันได สะพาน water blockers และforegroundocclusionก่อนใช้ ห้ามวางตัวผู้เล่นอยู่หลังน้ำพุแต่ทับรูปปั้นทั้งหมดแบบflat-overlay
8. พื้นที่ที่อยู่นอกref (ค่าย/ป่าเดิมหรือgateเปิดworldmap) ต้องเชื่อมflowเดิมผ่านtransition/guard/menuจริง ไม่สร้างประตูใหม่แทรกภาพหรือspawnในแม่น้ำจากพิกัดเก่า JSONv4ไม่มีหลักฐานว่าทางเดินเหล่านี้ทดสอบruntimeแล้ว
9. ต้องมี foreground masks/depth strips ของน้ำพุ/อาคาร/ต้นไม้/rails พร้อมเลือกfoot-z-order; ยังเป็นงานCode/artintegrationpending ไม่อ้างflatPNGเป็นmapที่เล่นได้

## ตรวจแล้ว

- `npm run art -- --out=art/.scratch/town-reference-v4-runtime <8 NPC files>` COPY8/8,192cell
- `audit.py`:65sourcecrops,16maskedpairs, allretainedUIpixels inactualcomposite equalreference,8NPC pipelineRGBA589824pixelsเท่าต้นฉบับ, body150/alpha0,255/≤64colors/foot168/held2ทุกตัว, NPC/PCใช้native/scale/cameraร่วมกัน
- เปิดภาพcleanplate/composite/nativeNPC+Mage/scale/contactเองเพื่อดูstyle, density, visiblecropและร่วมbaseline
- ยังไม่claimCodeadapter/interaction/foreground/deployedURL/100%game ห้ามใช้ภาพประกอบยืนยันว่าเข้าเกมแล้ว

Rebuild: `normalize-npc.py` → `extract-ui.py` → `compose.py` → npmart8ไฟล์ → `audit.py` ทุกscriptอยู่ownnamespace ไม่แก้src/tools/public/tasks

Code handoffตามคำสั่งเจ้าของดำเนินต่อได้ ไม่สร้างapprovalgateใหม่ ขอส่งcodeSHA+actualruntime1536×1024 screenshotเปรียบref+playURL+PC/NPCสเกลร่วม+HUDcallbacks+เดินทดสอบ/บังภาพกลับGitHubcoordเมื่อเสร็จ งานHERO5base35integration/deployก่อนหน้าและN54legendของHeadยังดำเนินตามhandoffเดิม
