# N49 พื้นเมืองภาพคม 2 เท่า (สำหรับ Codex)

> เจ้าของสั่ง 2026-12-05: "อยากปรับ texture พื้นผิวเมือง พื้นผิวด่าน เริ่มจากในเมืองก่อน" · ตอนนี้พื้นเมืองเป็นหญ้าเรียบกับหินปูซ้ำๆ ไม่มีเงา ดูธรรมดา
>
> ทำได้เลย ไม่ต้องรอภาพแนวคิดหมู่บ้าน (N48) เพราะพื้นใช้ได้กับทุกผัง · ย่านต่างๆ ดูใน `docs/03-stages-monsters.md` หัวข้อ "หมู่บ้านแบบใหม่" · ความหนาแน่น 2 เท่าตาม `docs/01-art-bible.md` "ภาพคมขึ้น 2 เท่า" · วิธีคิดเดียวกับชุดฉากด่าน `52-stage-environment-kit.md` (หย่อมใหญ่ ขอบขรุขระ ไม่เห็นลายซ้ำ) แต่เป็นของในเมือง

## What the town floor looks like now
Flat grass (`tile_grass_a/b/c`, 64 px, 1× density) with straight bands of one cobble texture (`tile_cobble_a/b`) for the avenues and a plain disc round the fountain. Every 64 px repeats, edges are hard straight lines, there is no wear, no dirt, no moss, no shadow at wall bases, and next to the new 2× heroes it looks blurry and blocky.

## The target
- **Big calm shapes, no visible repeat:** each seamless base tile has 3 variants the code mixes, and large ragged-edge patches break the grid.
- **Worn where people walk:** cobbles polished in the middle of the road, grass and moss creeping in at the edges, dirt in the cracks.
- **Each district has its own floor** (plaza mosaic, craft-yard packed earth, market warm cobble, training sand, garden soil, home lawns).
- **Shadows:** a soft dark band where walls and buildings meet the ground, and darker grass under trees, so things sit on the ground instead of floating.
- **Calm for play:** low contrast, mid value, slightly desaturated; nothing bright that looks like a pickup.
- Warm sunrise palette matching `public/assets/ui_title_bg.png`: warm grey-beige stone, honey-brown earth, fresh but not neon green.
All original, nothing copied from any game or reference.

## Technical rules
- **2× density:** a 128×128 grid tile covers 64×64 world px. Upscale every finished grid by a whole number (table) so `npm run art -- --out=<scratch> art/incoming/<file>` prints `exact xN pixel grid`.
- **Seamless tiles** (`_a/_b/_c`) must wrap on all four sides, and the three variants of one material must also join each other in any order (same edge band colours).
- **Patches and stamps** have no outline: their edge is a ragged fringe of the material itself. They must blend into the base tiles they sit on (match the palette at the fringe).
- Alpha 0/255 only. Up to 32 colours per file. No text.
- **Shadow pieces** are a shape only, in pure black `#000000`; the code sets the see-through amount.
- Names lower case: `tile_town_<material>_<variant>.png`.

| # | File | Grid → upscale | What |
|---|---|---|---|
| 1–3 | `tile_town_grass_a/b/c.png` | 128×128 → ×4 | Town lawn: short, tidier than the meadow, small tonal clumps, an odd clover or tiny flower in one variant. |
| 4–6 | `tile_town_cobble_a/b/c.png` | 128×128 → ×4 | Main road and plaza cobbles: rounded warm-grey stones of mixed size, dark grout, a few cracked or mossy stones in b and c. |
| 7–8 | `tile_town_cobble_warm_a/b.png` | 128×128 → ×4 | Market cobbles: warmer, a few reddish stones mixed in. |
| 9–10 | `tile_town_dirt_a/b.png` | 128×128 → ×4 | Packed earth for side paths and the craft yard: footprints, small stones. |
| 11–12 | `tile_town_sand_a/b.png` | 128×128 → ×4 | Training-yard sand: raked lines, a few footprints. |
| 13 | `tile_town_soil_a.png` | 128×128 → ×4 | Garden soil in rows (for vegetable patches). |
| 14 | `tile_town_plaza_mosaic.png` | 384×384 → ×2 | A round plaza mosaic, 192 world px across: light stone rings with our sun emblem (circle with 8 short rays) in gold and terracotta tiles; the fountain stands on its centre. Transparent outside the circle; the edge stones sit on the cobbles. |
| 15–17 | `tile_town_road_stamp_a/b/c.png` | 128×128 → ×4 | Roundish cobble road stamps with a ragged edge where stones end and grass or dirt begins. The code stamps them every ~44 world px along a road so the road has an uneven organic edge. The centre colour must be identical in all three. |
| 18–19 | `tile_town_path_stamp_a/b.png` | 96×96 → ×5 | The same for dirt side paths. |
| 20–21 | `tile_town_patch_grass_over_a/b.png` | 192×192 → ×4 | Grass and moss creeping over cobbles: a ragged patch to break road edges and plaza corners. |
| 22 | `tile_town_patch_soot.png` | 192×192 → ×4 | Dark sooty earth with ash and a few coal bits (in front of the forge). |
| 23 | `tile_town_patch_worn.png` | 192×192 → ×4 | A trampled area where the grass is worn to earth (in front of shop doors). |
| 24 | `tile_town_patch_shade.png` | 192×192 → ×4 | Darker, cooler, lusher grass for under trees (organic blob). |
| 25 | `tile_town_puddle.png` | 64×64 → ×8 | A small puddle on cobbles with a sky reflection pixel or two. |
| 26–30 | `tile_town_decal_<name>.png` | 48×48 → ×10 | Decals: `leaves` (fallen leaves), `petals` (pink petals), `hay` (hay bits), `cracks` (cracked stones), `pebbles`. |
| 31 | `tile_town_shadow_wall.png` | 128×32 → ×4 | Shadow band shape for the base of walls and buildings: solid along the top edge, ending downward in a ragged stepped edge (no dithering). Tiles left-right. |
| 32 | `tile_town_shadow_blob.png` | 96×48 → ×5 | Soft oval shadow shape (stepped edge) for trees, lamp posts and props without their own shadow. |
| 33–35 | `tile_town_water_3f.png` | 384×128 at ×1: 3 square cells of 128×128, **no blow-up** (the converter copies `_Nf` sheets as they are and only takes square cells of 48/64/96/128/160/192/256) | Seamless river water, 3 frames of gentle ripples (same tile, small highlight moves). |
| 36–37 | `tile_town_bank_a/b.png` | 128×64 → ×4 | River bank edge seen from above: grass fringe, earth lip and a few stones over the water's edge; tiles left-right. |

## Preview `docs/art-previews/n49-town-ground.png`
1. Each base material as a 3×3 block of its variants mixed, at 1× grid, so seams and repeats are visible (there should be none).
2. A 1920×1080 **game view** (world ×1.6875, 2× art at ×0.84375 smooth) of a made-up plaza corner: the mosaic, a cobble road with grass creeping in, a dirt path to a door, sooty earth in front of a forge spot, wall shadow along the top, tree shade, a puddle, decals, and the river with its bank on one side. Put the warrior (N47 if ready, otherwise the old sheet ×1.6875) on it for scale.
3. The same game view with the old town floor (`tile_grass_a`, `tile_cobble_a` at ×1.6875) on the left half for comparison.
Add `n49-town-ground.md` and `.json` (colour counts, which tiles wrap, stamp spacing you recommend).

## Checks
- `npm run art -- --out=<scratch folder> art/incoming/<file>` for every file.
- Look at the 3×3 blocks with your own eyes: no seams, no obvious repeated stone.
- Don't edit `public/assets/`, `tools/`, `src/` or `docs/tasks.md`. Update `art/asset-selection.json` and run `npm run art:registry` as usual.

## หลังได้ภาพ (Claude ทำ)
เปลี่ยนพื้นหมู่บ้านให้ใช้ชุดนี้ (ย่อครึ่งตอนวาด) · ถนนเป็นการปั๊มตามเส้นทาง ขอบไม่ตรง · พื้นแต่ละย่านตามผังใหม่ · เงาฐานตึกและเงาใต้ต้นไม้ · แม่น้ำขยับ · ถ้าเจ้าของชอบ ใช้วิธีเดียวกันกับพื้นด่านต่อ
