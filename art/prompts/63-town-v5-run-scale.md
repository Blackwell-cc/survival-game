# TOWN-V5 เมืองใหม่ขนาดเท่าตอนสู้ (สำหรับ Codex)

> เจ้าของสั่ง 2026-12-06: เมือง v4 ในเกมตอนนี้คือ "เอารูปภาพมาวางแล้วบล็อกสเกล" คุณภาพไม่พอ · **อยากได้โครงสร้างหมู่บ้านแบบ v4 เดิม** แต่ **ออกแบบตึกแต่ละหลังใหม่** และ **ตอนเล่นกล้องต้องซูมใกล้เท่าตอนลงด่าน/ดันเจียน** (ตอนนี้เมืองซูมออกไกลมาก ตัวละครเล็กกว่าในด่านราว 2.7 เท่า)
>
> ทำ **ภาค A (นำร่อง)** ก่อน แล้ว push บอกเจ้าของพร้อมลิงก์ · **ภาค B (ตึกและของครบชุด) และภาค C (ไฟล์ผัง) ห้ามเริ่มจนกว่าคิวจะเขียนว่าเจ้าของผ่านภาค A** · ระหว่างรอทำแถวอื่นต่อได้

## Why the current town is not good enough
Open `docs/art-previews/town-v4-runtime-th-1536.jpg` and `docs/art-previews/town-reference-v4-navigation.png`. The game now shows the whole v4 picture (`art/source/town-reference-v4/city-clean.generated.png`, one flat 1536×1024 image) stretched ×2 as the town floor, with the camera zoomed out to about 0.5 so it fits the screen. Two problems:
1. **Scale.** In stages the camera shows 640 world units of height (hero ~127 px tall on a 1080p screen). In town it shows the whole 2048-tall map (hero ~45 px). The owner wants the town at the stage camera.
2. **Quality.** At the stage camera the flat plate would be blown up ×3.4 and turn to mush, and it cannot have real depth (walking behind things is faked with cut-outs of the same picture).

So the town must be rebuilt from **real pieces at the hero's pixel density**, laid out like v4.

## The rules that do not change
- **Layout = v4.** North: the guild hall on its terrace with wide stairs down to the round central plaza and the winged-guardian fountain. North-west: training school with its fenced dirt yard and targets. North-east: blacksmith with an open forge, chimney smoke and a small shed. West: purple-roofed potion shop. East: the quest board stall. South-west: the purple tent social corner (inn/rest). South-east: the crystal plaza with the cherry blossom tree. South: split market stalls either side of the south road, the south gate in the town wall, the bridge over the river and out of town. Terraces with stone retaining walls, waterfalls through the wall into the river, forest and cliffs round the edge. Blue civic roofs, purple potion shop and tent, warm timber, grey stone, lots of trees and flowers.
- All coordinates, sizes and the walk/blocking shapes of v4 in **world units** are in `art/source/town-v5/structure.json` (made by Claude from the game data). The world stays **3072 × 2048**. You may nudge things to make the pieces work (wider paths, a building moved a little); write every change and why in the `.md` report. Do not change the district order.
- **Density: 2 image px per world unit**, exactly like the heroes (192 px cell drawn at 0.5; body 150 px = 75 world units). Every piece's pixel grid is 2× its world size.
- **Hero scale** (`structure.json` "hero"): hero body = 75 world = 150 grid px. A normal door ≈ 1.3 hero heights (~100 world, ~200 grid px). Use the v4 landmark sizes in `structure.json` "landmarks" (`v4SizeWorld`) as the target size of each building, ±15%.
- **Camera = stage camera**: 640 world units tall. At 1920×1080 the player sees 1138 × 640 world units; at 1536×1024, 960 × 640; on a 390×844 phone, 440 × 952. So the guild hall (~770 × 520 world) fills most of a screen: draw it with that much detail.
- Original IP only, all ages, our sun emblem (a circle with 8 short rays) on banners and the guardian's star. **Do not cut, trace or upscale pixels from the v4 plate or reference** — draw every piece fresh; v4 is the layout and mood guide. **Do not use town-layout-v3 / c024604 (owner rejected).** N50 `prop_town_*` and N49 `tile_town_*` pieces are 2× density too: reuse one only where it truly matches v4's look, and say which in the report.
- Light from the top-left; one soft shadow down-right. Ground calm and mid-value; heroes, NPCs and name plates must stay the brightest, most readable things.
- Codex edits only `art/incoming/`, `art/source/town-v5/`, `art/style-test/town-v5/`, `docs/art-previews/town-v5-*`, `coord/codex-status.md`. **Do not edit `src/`, `tools/`, `public/assets/`, `docs/tasks.md`.**

## How the pieces work in the game (so you draw them right)
- **Ground** is laid by code from tiles under everything: N49 `tile_town_*` (cobble, warm cobble, plaza mosaic, grass, dirt, sand, water) plus decals/patches, filled into zone polygons you give in `layout.json`. Big painted floor features that tiles cannot do (the plaza's ring pattern and compass star, the guild stairs, terrace edges, the river banks) are separate pieces laid flat on the ground.
- **Standing pieces** (buildings, fountain, stalls, trees, lamps, walls) are sprites standing on their **foot line** (the bottom rows of the canvas = where the front wall or trunk meets the ground). The game sorts them by foot line, so the hero walks in front of a house below its foot line and behind it above. A piece must not include ground beyond its own base and shadow.
- **Shadows**: draw the soft shadow down-right inside the canvas in pure black `#000000` (used nowhere else); the code turns exactly that colour into a see-through shadow.
- **Animated bits** are separate sheets (one row of square frames: 48/64/96/128/160/192/256 px cells, name ends `_Nf.png`, delivered at 1×): fountain water, waterfalls, forge fire, chimney smoke, crystal glow, banners. The code places them by points you give in the JSON.

## Part A — pilot (do now, owner review)
Goal: prove the look at the real camera before drawing the whole town.

| # | File | What |
|---|---|---|
| A1 | `art/incoming/prop_town5_fountain.png` | The central fountain: winged guardian statue holding our sun-star, round stone basin with water, steps. ~260 × 330 world (grid 520 × 660), delivered ×2. Flower beds and benches round it are separate small pieces (A3). |
| A2 | `art/incoming/prop_town5_guild_hall.png` | The guild hall: blue slate roofs and towers, sun-star rose window, banners, big doors, on its terrace. ~780 × 440 world (grid 1560 × 880), delivered ×2. The wide stairs down to the plaza are `prop_town5_guild_stairs.png` (~320 × 150 world). |
| A3 | small pilot props, `art/incoming/prop_town5_<thing>.png` | lamp post, banner pole with sun banner, bench, flower bed (curved, fits the fountain ring), round shade tree, planter. 20–200 world each. |
| A4 | `art/incoming/town5_plaza_ring.png` | The plaza floor feature: the big ring pattern round the fountain (v4 `plazaOuterEllipse`) and the compass star south of the fountain, as one flat ground piece or 2–4 pieces that join. Lies on top of the cobble tiles. |
| A5 | `docs/art-previews/town-v5-pilot-gameview-1920.png` | **The key picture:** exactly what the player sees on a 1920×1080 screen with the stage camera (1138 × 640 world units visible), standing just south of the fountain looking north: plaza ring, fountain, flower beds, benches, lamps, banners, the guild stairs and the lower half of the guild hall. Build it from the A1–A4 pieces on N49 tiles, every piece at 0.84375 × its grid size (= world × 1.6875). Put the mage hero `art/incoming/hero_mage_default_idle_2f.png` (frame 1, drawn at 0.84375) on the plaza and two NPCs from `art/incoming/npc_*_idle_2f.png` the same way, so the owner sees the true scale. No HUD. |
| A6 | `docs/art-previews/town-v5-pilot-gameview-phone.png` | The same at 390×844 (440 × 952 world visible). |
| A7 | `docs/art-previews/town-v5-pilot.md` | Every pilot file with its world size, grid size, foot line, door/light/smoke points; the v4 changes you made; the questions for the owner. |

Upload Part A, then tell the owner in the lead chat with the GitHub links to A5 and A6, and wait for "ผ่าน" or their changes. Keep working on other rows meanwhile.

## Part A round 2 — owner fixes (2026-12-06, do now)

The owner looked at `docs/art-previews/town-v5-pilot-gameview-north-1920.png` and said (translated):

> "See the stairs? They don't join the castle. They aren't one piece with it. Redo them better. Also fix the map ground. I don't want such obvious cut lines. Look how the paving cuts against the grass in blocks. I want it like the example: cover it with grass, or make the texture look smooth."

The owner did not criticise the rest of Part A. Keep the fountain, the props, the plaza ring, the scale and the sharpness. Fix the two things below, then redo the proofs.

### Fix 1 — the guild hall, its terrace and its stairs are one building

**What is wrong now**
- The stairs are a separate block about 35 world units below the hall's base.
- A strip of plain cobble lies between the stairs and the hall.
- The top step leads to nothing.
- The pale sand stone of the stairs does not match the hall's base.

**Target.** v4 says "the guild hall on its terrace with wide stairs down to the plaza".
- **Terrace**
  - The hall stands on a raised stone terrace (a podium) about 40–60 world units high.
  - The terrace is as wide as the hall's front, plus about 40 world units on each side.
- **Terrace front face**
  - The front face is a retaining wall.
  - It uses the same stone, colour and trim as the hall's plinth: the pale sandstone blocks and gold-trimmed caps at the foot of the hall's pillars.
  - Coping (cap stones) runs along its top edge.
- **Stairs**
  - The stairs come forward out of that face in the middle, centred on the doors.
  - The top step is flush with the terrace top.
- **Landing**
  - The terrace top forms a paved landing in front of the doors.
  - The landing uses the same paving as the hall's base.
  - It is at least about 60 world units deep between the top step and the door sill.
- **No gap.** A hero walks out of the doors, across the landing and down the steps, with no gap of other ground anywhere.
- **Stair cheeks**
  - The cheeks (side walls or balustrades) are built into the terrace face.
  - Their coping continues the terrace's coping.
  - Two short pedestals at the foot of the cheeks are optional; the banner planters can stand there.
- **Light.** One light for everything: from the top-left, with a soft shadow down and to the right. The stairs throw a little shadow onto the plaza only at their foot.

**Delivery**
- **One file.** Deliver it as **one ground-layer piece**, redoing `art/incoming/prop_town5_guild_stairs.png` **in place**.
  - Keep the same file name.
  - It now holds the landing, the stairs, the cheeks and the terrace front face across the hall's width.
- **Size.** About 860 × 200 world units (grid 1720 × 400), delivered ×2.
- **Overlap.** The top rows of the piece go **under** the hall's base by 16–24 world units, so no seam can show. Record that overlap band as `hallSeatY` in the JSON.
- **Hall base.** If the hall's bottom rows must change to sit on the terrace (for example a base band or shadow that now clashes), redo `prop_town5_guild_hall.png` in place too, and say what changed. Keep the rest of the hall as it is.
- **JSON entries.** In `town-v5-pilot-assets.json`, give:
  - the piece's foot point (origin);
  - `walkableTopPolygon` (landing and steps);
  - `block` polygons for the terrace face to the left and right of the stairs (heroes walk up the stairs, never up the wall);
  - the hall's new foot point on the landing.
- **No separate pieces.** Do not make a separate landing or terrace piece that the code has to line up: a seam between pieces is exactly what the owner disliked.

### Fix 2 — the ground blends; no block-cut edges

**What is wrong now**
- The grass and cobble zones are rectangles.
- Where they meet there is one hard straight line.
- The corners step like a staircase.
- The grass is a flat dark green and the cobble a flat grey, which makes the cut stand out even more.

**Target.** Match the feel of the v4 reference the owner approved, `art/source/town-reference-v4/city-clean.generated.png`. Lawns there have soft, uneven edges, grass spills over the stones, and flower and bush clumps sit at the corners.

1. **Edge pieces that hide the seam.** These are new files, `art/incoming/tile_town5_*.png`: 2 grid px per world unit, delivered ×2, transparent RGBA, pixel art like the rest.
   - Alpha 0 or 255 is fine: the ragged outline of the grass blades is what hides the seam.
   - `tile_town5_grass_fringe_a/_b/_c.png`: a strip of grass blades and small tufts spilling over a stone edge.
     - Size: 128 world units long, about 24–40 deep.
     - The strip tiles end to end: its left end matches its right end, and the three variants join in any order.
     - The stone side has a ragged outline. The lawn side is solid grass, so it covers the hard tile line.
   - Corners and curves:
     - `tile_town5_grass_fringe_corner_out.png` and `tile_town5_grass_fringe_corner_in.png`: outer and inner corners.
     - `tile_town5_grass_fringe_curve.png`: a gentle arc, about a quarter circle of radius about 128 world units, for round lawn corners and the plaza edge.
   - `tile_town5_grass_tuft_a` to `_d.png` (16–48 world units): loose tufts, a clover patch, a tuft with tiny flowers, and a few pebbles with grass. These scatter over the stone near the edges and over joins.
   - The code rotates and flips the fringe to follow any edge. Draw it as seen from above so it still reads after a 90° turn.
2. **Better base tiles.** Each is 128 × 128 grid, seamless, named `tile_town5_<name>.png`.
   - `tile_town5_grass_a.png` and `tile_town5_grass_b.png`: a textured lawn.
     - Many blade strokes in 3–4 greens, lighter patches, and a few tiny flowers in `_b`.
     - Mid-value, so the heroes stay the brightest things.
     - No visible repeat grid at the game camera.
   - `tile_town5_cobble_a.png` and `tile_town5_cobble_b.png`: the plaza paving, warmer and more varied than the N49 grey.
     - Mixed warm grey, beige and soft lavender stones in different sizes.
     - Darker grout, and a little moss in some joints.
     - Still calm and mid-value.
     - The paving should look like the same town as the guild's stone.
3. **Organic zone shapes.** In the pilot views, and later in Part C `layout.json`, lawns are never rectangles.
   - Round their corners (radius at least 64 world units).
   - Make their edges gently wavy.
   - Let them curve to follow the plaza ring and the paths. Polygons may have many points; the code fills them.
   - Put trees, bushes and flower clumps on lawn edges and at corners, like v4.
4. **How to lay them.** In the `.md`, tell Claude how the pieces should be laid:
   - which side of each zone border the fringe goes on;
   - the spacing;
   - how many tufts per 100 world units of edge.

   Claude builds the same thing in code (C22): fill the zones, line every grass/stone border with the fringe strip, then scatter the tufts.

### Redo the proofs

Rebuild these three views with Fix 1 and Fix 2, keeping the same camera and positions:
- `docs/art-previews/town-v5-pilot-gameview-north-1920.png`
- `docs/art-previews/town-v5-pilot-gameview-1920.png`
- `docs/art-previews/town-v5-pilot-gameview-phone.png`

Also add `docs/art-previews/town-v5-pilot-r2-compare.png`, showing:
- the old north view and the new one side by side;
- a 2× crop of one grass/stone corner;
- a 2× crop of the join between the stairs and the door.

Check before pushing:
- Look at the join between hall, landing and stairs at 100% and at 200%. There must be no line of plain ground and no break in light or colour.
- Look along every grass/stone border. There must be no hard straight line longer than about 64 world units and no step-shaped corner.
- The hero and NPCs are still the brightest, clearest things on screen.
- Run `npm run art -- --out=<scratch folder outside the repo>` on every new or changed file. Each must come back valid.
- Update `town-v5-pilot.md`, `town-v5-pilot-assets.json` and `town-v5-pilot-qa.json`.

Then:
1. Push.
2. Tell the owner in Thai, with links to the new north view and the compare image.
3. Wait for "ผ่าน" or more changes.

Part B and Part C still wait for the owner to pass Part A.

## Part B — the whole town kit (only after the owner passes Part A)
Same rules as the pilot. Target sizes are world units (grid = 2×). Make each building a separate piece; split big things where depth needs it (e.g. a tower the hero can walk behind). One file per piece, `art/incoming/prop_town5_<name>.png`, delivered as an exact ×2 blow-up of its grid (the converter needs a whole-number blow-up of at least ×2, so a 1560 px grid becomes a 3120 px file).

| Group | Pieces (v4 id → target size in world) |
|---|---|
| 1. Civic north | guild hall + stairs (from A2, fix what the owner asked), terrace retaining wall pieces (front face, tiles left–right), planters with banners either side of the stairs |
| 2. Training (NW) | training school building (~580 × 500), its steps, the fenced dirt yard: fence h/v (tileable), gate, archery target, training dummies ×2, weapon rack, banner arch |
| 3. Smithy (NE) | smithy with open forge (~520 × 440), small shed (~180 × 160), anvil, work bench, crates, barrels, a chimney point for smoke; sheets `prop_town5_forge_fire_6f.png` (cell 96 or 128) |
| 4. Potion shop (W) | purple roof, striped awning, bottle shelves (~570 × 460), herb pots, a potion-icon hanging sign (picture only) |
| 5. Quest board (E) | timber roof stall over the notice board with blank papers (~390 × 260), crates, a lamp |
| 6. Social corner (SW) | purple striped tent stage (~300 × 260), sunshade tables ×2, round tables with stools ×3, string lights |
| 7. Markets (S) | 4–5 stalls with different striped awnings and goods (~170 × 150 each), crates, sacks, a market rug |
| 8. Crystal plaza (SE) | crystal on a round plinth (~276 × 266) + `prop_town5_crystal_glow_8f.png`, cherry blossom tree (~300 × 320), bench, low fence |
| 9. South gate and wall | gate arch with sun-star and two towers (~700 × 360; the arch passage must be open and about 170 world wide like the v4 walk in `structure.json`), town wall straight pieces (tileable), wall corner/tower, wall with waterfall arch + `prop_town5_waterfall_6f.png` |
| 10. River and bridge | the bridge (~230 × 340, top-down, rails both sides, lanterns), river bank edge pieces, lily pads, reeds, rocks |
| 11. Nature | round oak ×2 variants, pine, bushes ×3, flower beds ×3, cliff/rock faces for the north edge, a small waterfall off the north cliff |
| 12. Small props | lamp post, banner pole, bench, barrel group, crate group, sacks, hand cart, well, signpost (blank arrows), hanging lantern string |
| 13. Fountain water | `prop_town5_fountain_water_6f.png` (cell 128 or 160) for the falling water and basin sparkle, plus the spout points in the JSON |

Also: any ground tiles N49 is missing for v4's look (e.g. terrace top grass edge, stone stair tile, darker path cobble), named `tile_town5_<name>.png`, 128 × 128 grid, seamless.

## Part C — `art/source/town-v5/layout.json` (with Part B)
The file Claude turns into the game town. World units, origin top-left, y down.
- `pieces`: every placed sprite: `{ "file", "x", "y" }` where (x, y) is the foot point (bottom-centre of the base), `"flipX"` if mirrored, `"foot"` (the y the game sorts by, usually = y), `"block"` (the footprint the hero cannot walk through: `rect` `[x1,y1,x2,y2]` / `ellipse` `[cx,cy,rx,ry]` / `poly`), and points: `"door"`, `"lights"`, `"smoke"`, `"water"`, `"fire"`.
- `ground`: zone polygons with the tile to fill (`"cobble"`, `"cobbleWarm"`, `"plaza"`, `"grass"`, `"dirt"`, `"sand"`, `"water"`), drawn in list order, plus flat decals (`town5_plaza_ring` etc.) with their position.
- `walk`: the polygons the hero can stand on (start from `structure.json` "walk" and fix them to your pieces), `spots` for the 11 talk spots and the market board (ids as in `structure.json` "talkSpots"; every one must be inside `walk`), `spawn` and `exit` (bridge end).
- Preview `docs/art-previews/town-v5-overview.png`: the whole town built from the pieces at 1/4 scale (768 × 512 world → 1536 × 1024 image) with the walk area outlined, and 3 game views at 1920×1080 (plaza, market + gate, smithy).

## ขั้นตอนส่งงาน (ทุกภาค)
1. อ่าน `AGENTS.md`, `docs/01-art-bible.md` (Master Plan ขนาดตัวละคร), `docs/art-registry.md`, `art/selected-assets.json` และไฟล์นี้
2. เขียนบรรทัด "เริ่ม TOWN-V5 ภาค A" ใน `coord/codex-status.md`
3. ทำงานใน `D:\UPCLASS-CODEX` บน branch `codex/night-art` · `git fetch origin` แล้ว merge `origin/auto/v0.2.0` ก่อนเริ่ม (โจทย์นี้และ `structure.json` อยู่ที่นั่น)
4. ตรวจทุกชิ้นด้วย `node tools/pixelate.mjs --out=<โฟลเดอร์ชั่วคราวนอก repo> art/incoming/prop_town5_*.png` (ต้องเป็นกริดพิกเซลขยายเต็มเท่า ×2 ขึ้นไป) และแผ่นเฟรมผ่าน `_Nf` · ห้ามวางไฟล์ใน `public/assets/`
5. ดูภาพ A5 ที่ขนาดจริง 1920×1080: ฮีโร่ต้องสูงราว 127 px บนจอ ประตูสูงกว่าฮีโร่เล็กน้อย ภาพคมเท่าตัวละคร
6. `git add` เฉพาะไฟล์ของงานนี้ · commit · `git push origin codex/night-art` · ห้าม push `main` หรือ `auto/v0.2.0` ห้าม force-push
7. เขียนบรรทัด "เสร็จ TOWN-V5 ภาค A" ใน `coord/codex-status.md` พร้อม commit SHA และลิงก์ GitHub ของ A5 A6 แล้วบอกเจ้าของในแชตหลักของ Codex
8. ถ้าทำภาพไม่ได้หรือติดอะไร เขียน "ติด" พร้อมเหตุผลตรงๆ ห้ามใช้ภาพจากเกมอื่นหรือจาก `art/references/`

## หลังได้ภาพ (Claude ทำ ไม่ใช่ Codex)
แปลงเข้า `public/assets/` · เปลี่ยน HubScene ให้ใช้กล้องเดียวกับ RunScene (สูง 640 หน่วยโลก ตามตัวผู้เล่น) · วางพื้นจาก tile ตามโซน วางชิ้นตาม `layout.json` เรียงลึกตามเส้นเท้า · ทางเดิน จุดคุย จุดเกิด ทางออก มาจาก `layout.json` และตรวจด้วย `npm run check:town` · แผ่นเมือง v4 (`city-clean.generated.png`) เลิกใช้เป็นพื้นเมือง เหลือเป็นภาพอ้างอิงผังเท่านั้น · ลงทะเบียนใน `art/asset-selection.json` แล้วรัน `npm run art:registry`
