# N50 — ภาพเมืองจากชิ้นจริง (X1)

สถานะ: **ภาพตรวจบางส่วน 7/55 — เมืองยังไม่ครบ** · มุมหลัก north · ไม่ใช่ภาพจับจากเกม

![ภาพประกอบจาก canonical จริง](n50-village-assembled-gameview.png)

ภาพนี้อ่านเฉพาะ N50 ที่มี PNG และ SHA ตรง manifest, พื้น N49 ปัจจุบัน และ Warrior N47 ที่เจ้าของผ่าน ไม่มีตึกเก่า/ตึก placeholder และไม่เปิดภาพแนวคิด N48 เป็น raster input เพื่อคัดพิกเซล

## สเกลและชั้นภาพ

1920×1080 โลกสูง640px จึง world×1.6875 / HD×0.84375; ฮีโร่เซลล์128 เท้า64,108 ตัวสูง92native = 46world = 77.625screen px ขนาดตึกยึด plan ตารางเท่านั้น origin/front-base/footprint ใช้ค่าที่ผู้ผลิตตรวจจริง

แยกพิกเซล #000000 ออกจาก body เป็นเงาดำ opacity0.2 วาดบนพื้นก่อนทุก body แล้วเรียง body/hero ตาม front-base โลก สีโปร่งใสถูกประกอบกับพื้นก่อนย่อแบบ bilinear จึงไม่แปะดำทึบและไม่สร้างขอบดำจาก RGB โปร่งใส ภาพสุดท้ายทึบ alpha255

## การวางตามแบบ

ใช้ conceptWorldAnchor ของ plan ตาม pins01–24; หลายชิ้นใช้ pin23 จึงแยกเต็นท์/แผง/กองไฟในกลุ่มเดียวกัน กำแพงและของย่อยใช้ตำแหน่งซ้ำ/กลุ่มที่บันทึกใน JSON ทุก instance ขนาดจริงไม่ย่อให้ลงกรอบภาพ N48 เป็นแบบทิศและอารมณ์ที่ผ่านแล้ว แต่ภาพใกล้ประมาณเรขาคณิต จึงมีบาง landmark อยู่นอกกล้องจริงเมื่อยึดพิกัดตาราง ไม่เลื่อนตึกเงียบๆ เพื่อให้เหมือนภาพวาด

## สร้างซ้ำ

- `node art/source/n50-assembled-preview.mjs` เลือกมุมน้ำพุเมื่อชิ้นน้ำพุมาแล้ว; ระหว่างยังไม่มีใช้มุมเหนือเมื่อมีประตูและหอระฆัง มิฉะนั้นใช้บ้านแดง pin17
- `--camera=fountain`, `--camera=market` หรือ `--camera=homes` รวม --camera=north และ --camera=south เลือกกล้องจริง โดยยังใช้ขนาดจอ/สเกลเดิม
- `--views=scratch` สร้างภาพโซนอื่น1920×1080ที่ `art/.scratch/n50-assembled/` เพื่อให้หัวหน้าตรวจหรือประกอบท้ายแผ่นหลัก ภาพโซนที่ยังขาดชิ้นเป็น partial ตาม JSON เช่นกัน
- `--final` จะ exit1 ถ้ายังขาดแม้1ไฟล์/anchor หรือมีไฟล์ผิดhash/grids ไม่แสดง PASS ครบ55
- `--output=art/.scratch/n50-assembled/custom.png` ส่งภาพมุมที่เลือกไป scratch โดยไม่เขียนทับ PNG หลัก

## ไฟล์ที่มีและที่รอ

| canonical | ขนาดโลก | สถานะ |
|---|---|---|
| prop_town_house_red.png | 150×160 | พร้อมประกอบ |
| prop_town_house_blue.png | 150×160 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_house_green.png | 130×140 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_inn.png | 220×190 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_potion_shop.png | 170×180 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_smithy.png | 220×180 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_class_hall.png | 280×230 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_guild_house.png | 200×190 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_bell_tower.png | 120×300 | พร้อมประกอบ |
| prop_town_gate_north.png | 260×220 | พร้อมประกอบ |
| prop_town_gate_south.png | 240×200 | พร้อมประกอบ |
| prop_town_wall_h.png | 64×70 | พร้อมประกอบ |
| prop_town_wall_v.png | 28×96 | พร้อมประกอบ |
| prop_town_wall_corner.png | 70×90 | พร้อมประกอบ |
| prop_town_wall_water.png | 96×70 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_wardrobe_tent.png | 130×110 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_stall_red.png | 100×90 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_stall_blue.png | 100×90 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_stall_green.png | 100×90 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_quest_board.png | 70×80 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_market_board.png | 70×80 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_fountain.png | 200×150 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_fountain_water_3f.png | 64×64 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_bridge.png | 180×110 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_dock.png | 120×70 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_well.png | 60×70 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_windmill.png | 160×240 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_tree_mushroom.png | 150×190 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_tree_oak.png | 140×170 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_tree_pine.png | 80×140 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_lamp_post.png | 26×60 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_bench.png | 60×30 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_planter.png | 32×34 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_flower_bed.png | 60×30 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_herb_garden_bed.png | 60×40 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_barrel_group.png | 56×44 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_crate_group.png | 56×44 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_sacks.png | 44×30 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_hay_bale.png | 48×36 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_hand_cart.png | 60×48 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_training_dummy.png | 30×56 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_weapon_rack.png | 60×54 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_anvil.png | 40×30 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_vegetable_patch.png | 60×48 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_chicken_coop.png | 60×60 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_inn_table_set.png | 60×48 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_market_rug.png | 60×40 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_signpost.png | 34×56 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_lantern_string.png | 60×22 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_fence_h.png | 60×32 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_fence_v.png | 26×60 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_camp_tent.png | 120×100 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_camp_stall.png | 100×80 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_campfire_3f.png | 32×32 | ยังไม่ส่ง/ยังใช้ไม่ได้ |
| prop_town_rock_group.png | 60×40 | ยังไม่ส่ง/ยังใช้ไม่ได้ |

พบ invalid 0, overlayรอanchor 0, มีไฟล์แต่ยังวางไม่ได้ 0 รายละเอียด/ตำแหน่งจริง/hash/front-base/footprint/depth order และภาพกล้องอยู่ใน [JSON](n50-assembled-view.json)

- 7/55 canonical assets delivered: missing props are omitted, never placeholders; this is not the finished town.
- No runtime playtest, walk/collision test, NPC conversion or N50 art approval claimed.
- Bridge is a single canonical sprite: hero stands on the market apron. Front-rail traversal requires runtime occlusion logic or inspected masks.
- No smoke/lantern glow invented. Door/chimney/light positions are preserved as metadata for Claude; no game systems modified.
- Only four assigned X1 files are published; optional fountain/market/home camera exports stay in ignored scratch until a final handoff requests them.

X1 เขียนเฉพาะ compositor และ preview4ไฟล์นี้ ไม่แก้ art/incoming, main n50-village-kit.*, source ของผู้ผลิต, coord, registry, src, tools หรือ public/assets ผู้ผลิต n34 ทำ PNG ต่อ รองหัวหน้าจัดสถานะกลาง และ Claude ลงทะเบียน/นำเข้าเกม
