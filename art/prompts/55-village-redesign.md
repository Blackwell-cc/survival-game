# N48 + N50 หมู่บ้านแบบใหม่ (สำหรับ Codex)

> เจ้าของสั่ง 2026-12-05: "อยากปรับปรุงตัวเมือง วางโครงสร้างหมู่บ้านใหม่ วางดีไซน์ใหม่ เริ่มจากในเมืองก่อน" และอยากให้ภาพคมแบบ HD pixel เหมือนตัวละครใหม่
>
> ผังที่ Claude ร่างไว้อยู่ใน `docs/03-stages-monsters.md` หัวข้อ "หมู่บ้านแบบใหม่" · ทำ **ภาค A (N48 ภาพแนวคิด)** ก่อน ให้เจ้าของดูและแก้ · **ภาค B (N50 ตึกและของตกแต่ง)** ห้ามเริ่มจนกว่าคิวจะเปลี่ยนเป็น "พร้อม" · พื้นเมือง (N49) อยู่ในไฟล์ `56-town-ground-hd.md` ทำได้เลยคู่กัน

## What the town looks like now
`npm run dev`, create a character, walk around (or look at `docs/art-previews/hub-village.png`). The first-draft village is 3,000 × 3,400 px: a wide palisade town with long empty cobble avenues, buildings standing alone far apart, flat grass with a repeating cobble texture, no shadows, and a long forest walk in the south half. Nothing tells one district from another, and the art is the old 1× density next to the new 2× heroes.

## The shared target
1. **Smaller and denser.** 2,400 × 2,200 px map, the walled town about 1,800 × 1,400. From the fountain to any shop in about 8 seconds of walking.
2. **Districts you can read at a glance**, each with its own ground and props (layout in docs/03):
   - north: the adventure gate (opens the world map) and the **Sun Bell Tower**, a tall landmark seen from everywhere;
   - north-west: training yard (class guild hall, sand ground, dummies);
   - north-east: player guild house (locked for now: closed shutters, a blank banner);
   - west: craftsmen (smithy with a glowing forge, potion shop with a herb garden, packed earth with soot);
   - centre: the fountain plaza with a sun mosaic, quest board, elder, benches, shade trees;
   - east: market (3 stalls, the player-market board) and **the river** along the east wall with a wooden bridge and a small dock;
   - south: the inn next to the plaza, the wardrobe tent (south-west), homes, well, vegetable garden, chickens (south-east);
   - south gate → a short forest path to the camp where new characters wake up.
3. **The same world as the title screen** (`public/assets/ui_title_bg.png`): grey stone wall with round towers, red-orange roofs, a central tower, the river on the east side, a windmill on a hill outside the wall, giant mushroom trees at the forest edge, warm sunrise light.
4. **Lived in:** chimney smoke, hanging shop signs with picture icons (no letters), flower boxes, laundry lines, crates and barrels in clusters (not confetti), worn paths where people walk.
5. **One light from the top-left**, every building and tree casts one soft shadow down-right onto the ground.
6. **Readable play:** the ground is calm and mid-value; heroes, NPCs and name plates are the brightest things.
All original (no layouts, buildings or tiles copied from any game or from `art/references/`), all ages, cute but cool, our sun emblem (circle with 8 short rays) instead of any real symbol.

## Reference images
Open read only, never copy into the repo: `D:\GAME ONLINE\art\references\ref_ui_hub_island.webp` (colourful landmarks and lively hub idea only; another game, 3D), `ref_stage_forest_field.jpg` (top-down pixel field and scale), `ref_char_hd_party.png` (the HD pixel density). Our own `public/assets/ui_title_bg.png` is the identity to follow.

## Part A — N48 concept pictures (do now, owner review)
These are review pictures, not game files. `image_gen` is fine for them; they must look like HD pixel art in our style.

| # | File | Size | What |
|---|---|---|---|
| 1 | `docs/art-previews/n48-village-concept.png` | 1920×1440 | A bird's-eye overview of the whole new village, top-down 3/4 view like the game camera but zoomed out, following the layout in docs/03 (north up). Every district visible and recognisable. Small numbered pins (circles with dots, no digits needed if you list them in the `.md`) for each building so the owner can say "move 4 next to 7". |
| 2 | `docs/art-previews/n48-village-gameview.png` | 1920×1080 | What the player sees on a Full HD screen standing at the fountain: the camera shows 640 world px of height, so the world is drawn ×1.6875 and the new 2× art at ×0.84375. Show the fountain on its mosaic, the bell tower top edge, the quest board, the elder, the fronts of 2–3 shops, the warrior from N47 (or the old warrior ×1.6875 if N47 is not done yet) standing on the plaza. No HUD. |
| 3 | `docs/art-previews/n48-village-market.png` | 1920×1080 | The same game view at the market and the river bridge. |

Add `n48-village-concept.md` listing every pin (building, district, size in world px) and any change you made to Claude's layout and why. Push, tell the owner in the lead chat with the GitHub links, and keep working on other rows while they look.

## Part B — N50 buildings and props at 2× density (wait until the queue row says "พร้อม")
After the owner approves Part A (with their changes), draw the pieces below in the approved look. The list may change with the owner's notes; Claude updates this table before marking the row ready.

Rules for every piece:
- **2× density:** grid = 2 × the size in the world column. Upscale the finished grid by a whole number (×3 for most, so the file is under 1,200 px) so `npm run art` can check it.
- Up to 48 colours per building, 24 per small prop. 1 px outline in a dark tone of the local colour. Alpha 0/255. Transparent background.
- Stands on the bottom-centre of its canvas (front wall base or feet on the last 2 rows). **Draw the soft shadow down-right as part of the piece**, inside the canvas, in pure black `#000000` (used nowhere else; the code turns exactly that colour into a soft see-through shadow); leave room on the right for it.
- No text, letters or numbers; signs use picture icons.
- Report in `docs/art-previews/n50-village-kit.json`, in grid pixels: door centre, chimney top (smoke), lantern and window light points, the walkable passage of gates, and the blocking footprint (box width and depth at the base).

| # | File | World size (w×h px) | What |
|---|---|---|---|
| 1 | `prop_town_house_red.png` | 150×160 | Two-storey cottage, cream plaster and timber, red tile roof, flower box, chimney. **Style anchor: do it first.** |
| 2 | `prop_town_house_blue.png` | 150×160 | Same family, blue slate roof, different door and windows. |
| 3 | `prop_town_house_green.png` | 130×140 | Smaller cottage, green roof, laundry line on the side. |
| 4 | `prop_town_inn.png` | 220×190 | The inn: wide, warm lit windows, porch, hanging sign with a crescent-moon icon, benches by the door. |
| 5 | `prop_town_potion_shop.png` | 170×180 | Apothecary: purple roof, bottle-filled window, potion icon sign, herb pots. |
| 6 | `prop_town_smithy.png` | 220×180 | Stone smithy with an open glowing forge, anvil icon sign, big chimney. |
| 7 | `prop_town_class_hall.png` | 280×230 | Class guild hall (training): the grandest building, blue roof, sun window, two sun banners. |
| 8 | `prop_town_guild_house.png` | 200×190 | Player guild house, shutters closed, blank banner (locked until guilds come). |
| 9 | `prop_town_bell_tower.png` | 120×300 | The Sun Bell Tower landmark: stone, a gold bell under a pointed roof, a big sun disc. |
| 10 | `prop_town_gate_north.png` | 260×220 | Adventure gate: two round towers, arch, open doors, world-map banner; **open passage 104 px wide**. |
| 11 | `prop_town_gate_south.png` | 240×200 | Smaller south gate, same build, passage 104 px. |
| 12 | `prop_town_wall_h.png`, `prop_town_wall_v.png`, `prop_town_wall_corner.png` | 64×70, 28×96, 70×90 | Stone wall pieces that tile left-right / top-bottom seamlessly, and the round corner tower. |
| 13 | `prop_town_wardrobe_tent.png` | 130×110 | Striped purple-and-gold tent with a mirror and a hanger icon. |
| 14 | `prop_town_stall_red.png`, `_blue.png`, `_green.png` | 100×90 each | Market stalls with awnings and goods (fruit, cloth, tools). |
| 15 | `prop_town_quest_board.png`, `prop_town_market_board.png` | 70×80 | Notice boards with pinned papers (no writing). |
| 16 | `prop_town_fountain_3f.png` | 3 cells of 200×150 | The plaza fountain, water animated in 3 frames, sun emblem on top. |
| 17 | `prop_town_bridge.png` | 180×110 | Wooden bridge over the river (top-down 3/4), rails both sides. |
| 18 | `prop_town_dock.png` | 120×70 | Small wooden dock with a rowing boat. |
| 19 | `prop_town_well.png`, `prop_town_windmill.png` | 60×70, 160×240 | Stone well; the windmill on the hill outside the wall (sails can be a separate piece later). |
| 20 | `prop_town_tree_mushroom.png`, `prop_town_tree_oak.png` | 150×190, 140×170 | Giant red-cap mushroom tree (the title-screen identity) and a shade oak for the plaza. |
| 21 | small props, one file each (~20–50 px world) | | lamp post, bench, planter, flower bed, barrel group, crate group, sacks, hay bale, hand cart, training dummy, weapon rack, anvil, vegetable patch, chicken coop, signpost (blank arrows), hanging lantern string. Names `prop_town_<thing>.png`. |

Preview `docs/art-previews/n50-village-kit.png`: every piece at 1× grid on the town grass, the warrior HD sheet standing next to the houses for scale, and the game view of Part A rebuilt with the real pieces.

## หลังได้ภาพ (Claude ทำ)
วางผังใหม่ใน `src/data/hub.ts` ตามภาพที่เจ้าของผ่าน · ย่อชิ้น 2 เท่าลงครึ่งตอนวาด · ใช้ตำแหน่งปล่องไฟ ประตู โคมไฟจาก `.json` ทำควัน แสง และจุดชน · ไก่ แมว นกพิราบ น้ำพุ แม่น้ำขยับ ใส่เป็นเอฟเฟกต์ในโค้ด
