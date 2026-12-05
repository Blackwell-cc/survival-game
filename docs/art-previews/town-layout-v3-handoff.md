# HUB-LAYOUT-UI v3 — owner-selected town arrangement and HUD

> **STOP / OWNER REJECTED V3 — 2026-12-06:** เจ้าของดูภาพชุดนี้แล้วไม่ผ่าน ต้องการตรงภาพ reference 100% ทั้งกรอบ ไอคอน ครอป ตำแหน่ง สัดส่วน NPC และภาพเมือง ไม่ใช่แผนผังจากชิ้นเดิมห่างๆ **ยกเลิกคำสั่งนำ v3 ลงเกม** รวมถึงความต่างที่อนุโลมไว้ด้านล่าง ข้อมูลนี้เก็บเป็นประวัติเท่านั้น งานแก้คือ `town-reference-v4` จาก source image โดยตรง ไม่ต้องถามเจ้าของเลือก v3 ซ้ำ ภาพต้นฉบับมีไฟล์เดียว ไม่มี UI/building layers ตามคำตอบเจ้าของล่าสุด งาน HERO5 motion-v2/code deployment เดิมยังต้องทำต่อ

เจ้าของสั่ง 2026-12-06 ให้ปรับเมืองตามภาพ `art/source/town-layout-v3/references/owner-town-layout-ui.png` และเลือก interface ในภาพเป็นหลัก ใช้ textures/props เดิมได้ รักษาสเกลขณะเล่นและปรับมุมกล้องให้ใกล้ภาพ ไม่ได้ขอรอบเลือกแนวคิดใหม่ **ให้ Claude Code นำไปทำจริงต่อได้เลย** งานนี้ไม่ใช่ N54 arena และไม่ยกเลิก HERO5 motion-v2 integration/deploy ที่สั่งไว้ก่อนหน้า

## ไฟล์พร้อมใช้

- `town-layout-v3.json`: 349 prop instances, native origins, world colliders, 15 routes, 10 interaction spots, terrain/camera/HUD/effect contracts และ input hashes 79 sources
- `town-layout-v3-overview.png`: ทั้งเมือง zoom-to-fit 0.70× พร้อมกรอบพื้นที่กล้องเล่นจริง
- `town-layout-v3-gameplay.png`: Full HD 1920×1080, camera 1.6875×, HERO5 body 126.5625 ≈127 screen px พร้อม UI แบบใหม่
- `town-layout-v3-south.png`: ขนาดเล่นจริง ย่านตลาดและประตูใต้
- `town-layout-v3-geometry.png`: แนวเดินสีฟ้า, collision cores สีแดง, จุดคุยสีเหลือง
- `art/source/town-layout-v3/viewer.html`: เปิด local ดูภาพแต่ละมุมและพิกัดเมาส์ในผังได้ ไม่มีเกมหรือปุ่มบริการจำลอง
- `art/source/town-layout-v3/hud.css`: CSS layout recipe สำหรับนำไปปรับกับ DOM เดิม ไม่ได้ติดตั้งเข้า runtime
- `art/source/town-layout-v3/owner-decisions.json`: แยกคำสั่งเจ้าของ / การตีความ / สิ่งที่ไม่ได้เลือก พร้อม hash ภาพต้นฉบับ

ภาพเป็น composition จากชิ้นที่มีจริงและ HUD ที่สร้างด้วยโค้ด ไม่ใช่ภาพจับจาก runtime และยังไม่อ้าง deployed การเลือกแนวทางของเจ้าของเป็นการอนุญาตให้พัฒนาต่อ ไม่ใช่การอ้างว่าเจ้าของตรวจภาพประกอบ v3 ชุดนี้แล้ว

## ผังและมุมกล้อง

ผังใหม่แทนตำแหน่งย่านเดิมใน N48/MAP-SCENE โดยเก็บชิ้นภาพจริงไว้: กิลด์เหนือกลาง + หอระฆังเป็นกลุ่ม civic skyline, หอฝึก/ลานฝึกซ้ายบน, ช่างขวาบน, ยาซ้ายกลาง, บอร์ดเควสขวากลาง, น้ำพุกลางวงแหวน, โรงเตี๊ยม/สวน/เต็นท์แต่งตัวซ้ายล่าง, ตลาดสองฝั่งถนนใต้, waystone คริสตัลขวาล่าง, กำแพง/แม่น้ำ/ต้นไม้ล้อมขอบ

ใช้เป้าหมาย N48 ที่เอกสารเลือกไว้แล้ว: world **2400×2200**, town **[300,2100]×[300,1700]** (1800×1400) โค้ด snapshot ที่อ่านยังเป็น 3000×3400 จึงต้องย้ายทั้งชุดพร้อมกัน อย่าวางพิกัดใหม่ทับ props/roads/NPC เก่า ทุกจุดใน JSON เป็น **world ground anchor** ภาพตึกและต้นไม้ native/2 ตามขนาดเดิม ไม่มีการ fit bounding box แยกแต่ละชิ้น

คง orthographic 2D front-three-quarter และ y-sort ตามเท้า ไม่ต้องเปลี่ยนเกมเป็น isometric/3D รูป reference เห็นเมืองกว้างเพราะตัวละครเล็กกว่าสเกล HERO5 ที่เจ้าของเลือก ภาพ overview จึงย่อเพื่อแสดงการจัดวาง ส่วนมุมเล่นจริงเห็นเมืองทีละส่วน คง hero native192/body150/drawScale0.5/origin[96,169]/camera1.6875 ไม่ย่อตัวละครเพื่อฝืนใส่ทั้งเมืองในหน้าจอเดียว

กล้องเล่นจริงควรตาม ground position ผู้เล่น มี safe framing สำหรับ HUD และ clamp กับ world ใหม่ ใช้ gameplay centre[1200,990] เป็น screenshot/review checkpoint ไม่ใช่ hard-lock กล้อง ย่านใต้ใช้ centre[1200,1470] รูปแบบ camera bounds และ spawn เดิมต้องอัปเดตพร้อม world

## นำเข้าโค้ดแบบ atomic

1. Merge `codex/night-art` ล่าสุดเข้า branch งานโค้ดตาม workflow ของ Code ห้ามย้อน current HERO5-v2 / current N53 proof ไป legacy idle4/run8
2. ปรับ `src/data/hub.ts`: world/bounds, props, ground, spots, gate trigger, forest road/spawn, walkers ให้ใช้ JSON ชุดเดียว ล้าง old-coordinate rows ไม่ปล่อยของ/ทริกเกอร์เก่าค้าง โดยคง semantic IDs `guard,potion,quest,trainer,smith,wardrobe,merchant,market,elder,inn`
3. ปรับ `src/render/hubGround.ts`, texture loading และ `src/scenes/HubScene.ts` ตามขนาด native และ origins จริง อ่าน nativeGrid จาก selected manifest ห้ามใช้กริด48/64คงที่กับ props ใหม่
4. ปรับ `src/ui/hubUi.ts`, `src/ui/hub.css` และ kit/theme hooks ตาม HUD ด้านล่าง ใช้ callbacks เดิมและ `t()` TH+EN ทุกข้อความ ตั้ง tooltip/focus/aria-label จากข้อมูลจริง
5. Minimap สร้างจาก routes/placements/bounds ชุดเดียวกับเมืองจริง ขยับ player marker และ viewport ตามกล้อง ไม่แปะรูป minimap ที่ไม่มีพิกัดสัมพันธ์กับเมือง
6. Run typecheck/build และทดสอบเข้าเมืองจริงตามรายการท้าย ส่ง code commit + deployed URL + ภาพ/คลิป runtime กลับทาง `coord/claude-status.md` หรือแชตที่เจ้าของใช้อยู่ ระบุสิ่งที่ลงจริงแยกจากพร้อมส่ง

## ชน/ทางเดิน/การจัดชั้น

`placements[].worldAnchor` คือเท้า/origin บนพื้น, `topLeft=anchor-originNative*drawScale` กล่องชนเป็น world coords คำนวณจาก physical core ใน N50/MAP metadata แล้ว ไม่ใช้หลังคา ใบไม้ หรือเงาเป็น collider เงา pure black ที่ฝังในภาพแยกไปชั้นพื้น opacity0.2 ส่วน body ใช้ NORMAL และ depth=groundY ชิ้นพรม/ดอกไม้พื้นอยู่ล่างตัวละคร

ทางหลักเป็นวงแหวนเลี่ยงน้ำพุ เส้นเข้ากิลด์หยุดหน้าประตู เส้นไปประตูเหนืออ้อมซ้าย/ขวากิลด์ ไม่ทะลุตัวตึก ถนนใต้ผ่านช่อง gate ที่มี collider แค่เสาสองข้าง ไม่เพิ่มกล่องทึบพาดกลาง

`spots` คือจุดยืน NPC/บอร์ดและปลายทาง approach ที่อยู่นอก collider ตรวจ centre corridor clearance12world และ spot radius12 แล้วใน compositor: **15 routes ไม่พบชน,10 spots+player ไม่พบชน** นี่เป็น geometry diagnostic ของภาพ ไม่แทน runtime movement/physics ต้องเทียบกับ collider radius จริงของ Code ก่อนส่ง

NPC เดิม native64 origin[32,55] drawScale1 ไม่ใช้ native/2 ของ props และไม่แทน NPC ด้วย HERO5 ใหม่โดยพลการ ส่วน player ต้องใช้ current idle2/run4 manifest และ motion ที่เจ้าของผ่านแล้ว

แม่น้ำเป็น water rectangles แต่เว้น south dry causeway และ east bridge ground corridor อย่าสร้าง collider ทึบปิดทางข้าม ตรงสะพานตะวันออก authored deck/rails เป็น **พิกัดภาพสะพานโค้ง** ข้อมูล `terrain.eastBridge` แยก physical ground corridor ออกจาก draw-height profile ให้เคลื่อนเท้าบน ground corridor แล้ว interpolate render rise ตาม x โดยไม่ย่อตัวละคร ห้ามแปลงเส้น rail จากภาพเป็นกล่องทึบทั้งสะพาน ต้องตรวจเดินขึ้น/ลงทั้งสองฝั่งจริงก่อนเปิดใช้งาน แผนที่นี้ยังไม่อ้างว่า runtime รองรับ bridge-height แล้ว

## น้ำพุ/คริสตัล

น้ำพุใช้ current `prop_town_fountain.png` 400×300 native และ water strip128×128×3 NORMAL,3×120ms, top-left water ที่ body-local[136,64] ห้ามเดาหัวฉีดกลางหรือเพิ่มลำแสงปิดรูปปั้น

Waystone เป็น landmark บอกทางตามหน้าที่เดิม ไม่มีระบบ teleport ใหม่ หิน NORMAL; glint `fx_env_waystone_8f.png`128cell/8×150ms body-local top-left[3,-5] ADD เฉพาะ light layer เหนือหินของตนและใต้ actors ภาพ PNG v3 โชว์ authored phase0 แบบ NORMAL เพื่อดูตำแหน่ง ไม่ใช่หลักฐาน animated/runtime integration

## HUD ตาม reference

- ใช้ navy-black + bevel/double gold frame, colored object icons ที่มีอยู่, Prompt TH/EN เดิม, label อ่านง่าย รักษามุมกรอบ9-sliceไม่ยืดไอคอน ป้ายชื่อร้านเป็นข้อความโค้ดแยกจาก PNG และแสดงเมื่อใกล้/hover เพื่อลดความรกขณะเล่น
- ซ้ายบน: portrait จาก current hero headรวมหมวก, level/class, HP และ secondary progress bar ตัวอย่างใน PNG ระบุ **EXP** ชัดเจน ไม่สร้างค่า MP ปลอม ถ้าเกมมี mana state จริงให้ใช้ blue MP และย้าย EXP เป็นแถบบางได้ ถ้ายังไม่มีให้คง EXP พร้อม label
- ขวาบน: ชื่อหมู่บ้านจริง/สถานะพื้นที่, circular minimap+viewport, ปุ่ม map/settings ที่ทำงานจริง `Town of Asterion`,CH.1 และค่า Lv50/HP ใน ref ไม่ใช่ชื่อ/ข้อมูลใหม่ที่เจ้าของเลือก
- ซ้ายล่าง: system log ย่อได้ ไม่แต่งแชตผู้เล่น ไม่เปิดช่องพิมพ์ที่ไม่มี backend
- ล่างกลาง: slots จาก skill list/current unlock จริง +Q potion ใช้การแสดงสกิลเมือง/tooltipเดิม ไม่เพิ่ม3สกิลเพื่อให้ครบ8ตามภาพ ไม่มีคีย์ลัด/ค่าคูลดาวน์ปลอม
- ขวาล่าง: character,bag,skills,worldmap,settings ที่มีอยู่; questเปิด flowเดิมเมื่อระบบรองรับ; guild/friends/party/mail/channel ไม่แสดงเป็นปุ่มใช้งานได้จนมีระบบจริง
- ใช้ CSS px ไม่ผูก HUD กับ world camera ตัวกด ≥44CSSpx ห่าง8px, visible focus, Escapeปิดdialogและคืนfocus, pointer-events passthroughนอกปุ่ม, respect reduced motion และ safe-area
- Desktop กลุ่มตามภาพ; tablet ย่อlog/minimapและใช้overflow; mobile เก็บmenuเป็นปุ่มเดียว+แผงเปิด กำหนดที่ว่าง joystick ไม่ย่อ HUD ทั้งก้อนจนปุ่มเล็ก ตรวจ375/768/1280/1920ทั้งแนวตั้งและแนวนอน

## ตรวจในเกมก่อนแจ้งว่าเสร็จ

- เข้าเมืองจาก saveเดิม/ตัวใหม่/ออกด่านแล้วกลับเมืองได้ ไม่มี spawn ในแม่น้ำ/tower/wall
- เดิน camp →southgate →plaza →แต่ละ NPC →northgate โดยก้าวสั้น current HERO5ทั้ง5และquietidleเดิม ไม่ย้อน animationเก่า
- คุย10spotsได้จากหน้าร้าน, interact reachยังสัมพันธ์กับจุดยืน, guildยังล็อกตามระบบเดิม, market/questไม่เปิดระบบที่ยังไม่มี
- ไม่ติดน้ำพุ/วงดอกไม้/ประตู/สะพาน; watercolliderเว้น crossing; ไม่เดินทะลุ rail/ผนัง
- ตรวจยืนหลัง/หน้าตึกและต้นไม้ ไม่หายใต้groundpatch; foreground labelsไม่บังหน้าและinteraction
- กล้องตาม player, minimapตรงโลกใหม่, ลานใหญ่/ตึกไม่เปลี่ยน scaleระหว่างstate
- HUDทุกปุ่มจริงตอบสนอง keyboard/touch,TH/ENไม่ล้น,logcollapse/dialogfocusและjoypadไม่ทับกัน
- typecheck/buildผ่าน พร้อม codeSHA + URL ที่เปิดได้ + actualruntime screenshot/clip ไม่ใช้ภาพ PNG ของ compositorยืนยันว่าเกมเปลี่ยนแล้ว

## Reproduce

`py -3.11 art/source/town-layout-v3/build.py` จาก repo root (Pillow ที่มีในเครื่อง) เขียนเฉพาะ own source/preview namespace ตรวจ selected PNG SHA, integer grids, lane cores และ preview hashes

`py -3.11 art/source/town-layout-v3/audit.py` ตรวจ bindings/output/container, geometry และ HERO5 scale โดยอ่านอย่างเดียว ไม่มี `npm run art` เพิ่ม เพราะรอบนี้ไม่ได้สร้างหรือเปลี่ยน canonical PNG ไม่แก้ทะเบียนภาพ/ src /tools /public/assets /docs/tasks.md
