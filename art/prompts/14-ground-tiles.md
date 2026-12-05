# พื้นแมปแบบต่อกันได้ (สำหรับ Codex · งาน N5 ในคิวกลางคืน)

> ตอนนี้พื้นหญ้า ทางดิน และลานหินในเมืองวาดด้วยโค้ด ดูเรียบเกินไป ภาพชุดนี้ทำให้พื้นดูเป็นภาพวาดพิกเซลจริง · เดิม art bible เขียนว่า AI ทำพื้นต่อกันไร้รอยต่อได้ไม่ดี จึงให้**วาดด้วยสคริปต์บนกริด** แบบที่ทำ X9 (กำหนดพิกเซลเอง ตรวจรอยต่อเองได้) ใช้ image_gen เป็นแค่ภาพอ้างอิงสี

## ขั้นตอนสำหรับ Codex
1. Read `AGENTS.md` and `docs/01-art-bible.md` ("ฉากด่าน": top-down at a slight angle, green grass with darker and lighter patches, soft hand-painted pixel texture). The ground must stay calm and low-contrast so characters, monsters, gems and effects read clearly on top.
2. Generate each tile with a script (put it in `art/source/14-ground-tiles.mjs`, like `art/source/07-logo-emblems.mjs`) on an exact **64×64** grid, then blow up ×8 → 512×512 PNG in `art/incoming/`. Each tile **must tile seamlessly** in both directions (left edge continues into right edge, top into bottom). No visible grid, no repeating eye-catching feature that makes the repetition obvious.
3. Up to 8 colors per tile, crisp square pixels, no anti-aliasing, no text. Tiles of the same material share one palette so variants can be mixed freely next to each other.
4. Decals (items 11–14) are transparent overlays on a 32×32 grid ×16 (512×512) that the game scatters on top of the tiles to break up repetition.
5. Check every file with `npm run art -- --out=<scratch> art/incoming/<file>` (must print "exact x8 pixel grid" / "x16").
6. Preview `docs/art-previews/n5-ground-tiles.png`: for each material a 4×3 patch of randomly mixed variants at ×1 (so seams would show), with the Warrior idle frame, a slime and an EXP gem on top for contrast; plus each tile alone at ×2.

## รายการ
| ข้อ | ไฟล์ | คำบรรยาย |
|---|---|---|
| 1 | `tile_grass_a.png` | Slime Field base grass: medium green (#4a8c3a family), soft darker and lighter blade patches, very low contrast. |
| 2 | `tile_grass_b.png` | Same grass, different patch layout. |
| 3 | `tile_grass_c.png` | Same grass with a few tiny pale-yellow and white flower specks. |
| 4 | `tile_forest_a.png` | Mushroom Forest floor: dark teal-green moss and earth (#2f4a3a family), a few fallen-leaf specks. |
| 5 | `tile_forest_b.png` | Same forest floor, different layout, a few tiny blue glowing specks. |
| 6 | `tile_dirt_a.png` | Packed light-brown dirt path with small pebbles, for roads in the village and forest. |
| 7 | `tile_dirt_b.png` | Same dirt, different pebble layout. |
| 8 | `tile_cobble_a.png` | Village plaza cobblestones: warm grey rounded stones with darker gaps, slightly irregular. |
| 9 | `tile_cobble_b.png` | Same cobblestones, different stone layout. |
| 10 | `tile_grass_dark.png` | Darker, cooler grass for the shaded forest edge of the Slime Field and outside the village walls. |
| 11 | `tile_decal_grass_tuft.png` | Decal: 2–3 small tufts of slightly lighter grass blades. |
| 12 | `tile_decal_pebbles.png` | Decal: a few small grey pebbles. |
| 13 | `tile_decal_leaves.png` | Decal: a few fallen brown-orange leaves. |
| 14 | `tile_decal_dirt_edge.png` | Decal: a soft irregular dirt patch (light-brown, ragged edge) to soften where a path meets grass. |

## หลังได้ภาพ (Claude ทำ)
เกมปูพื้นแมปด้วยไทล์สุ่มรุ่น แล้วโรยลวดลายทับ แทนพื้นที่วาดด้วยโค้ดใน `src/render/textures.ts` และ `src/render/hubGround.ts`
