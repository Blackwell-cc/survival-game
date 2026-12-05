# ชุดฉากด่านใหม่ ให้พื้นที่ด่านดูเป็นมืออาชีพ (สำหรับ Codex · งาน N42 ทุ่งหญ้า + N43 ป่าเห็ด)

> เจ้าของสั่ง 2026-12-05: "อยากปรับปรุงพื้นที่ด่านใหม่ให้ดูเป็นมืออาชีพมากกว่านี้ โดยทำงานร่วมกับ Codex ขอ prompt ให้ Codex เข้าใจร่วมกัน"
>
> งานนี้คือขั้น "พื้นแมปด่านแรก (ทุ่งสไลม์): มีเงา มีหญ้าหลายแบบ ไม่โล่ง" ใน `docs/07-ui.md` · ทำหลังงาน UI ด่วน N37–N39 ตามลำดับที่เจ้าของวางไว้
>
> ไฟล์นี้คือ **ความเข้าใจร่วมกัน** ระหว่าง Codex (วาด) กับแชตโค้ด (วาง): บอกว่าตอนนี้ด่านดูเป็นยังไง เป้าหมายคืออะไร ต้องวาดชิ้นอะไร และโค้ดจะวางชิ้นเหล่านั้นยังไง · ทำทุ่งหญ้า (N42) ก่อน แล้วค่อยป่าเห็ด (N43)

## What a stage looks like now
- **Map 1 (meadow, Slime Field):** one big repeating grass texture (3 grass tiles + a few 32 px tufts, pebbles and leaves) with single props sprinkled evenly: round trees, pines, bushes, rocks, flowers, a pond, a windmill, a tent. The escort road is a code-drawn dashed line. Outside the play area a flat dark-grass band and a forest band, lined with single trees.
- **Map 2 (Mushroom Forest):** a dark moss floor from 2 tiles, the same even sprinkle with mushroom props, a dark vignette and floating spores.
- Result: it reads as "a tiled floor with stickers". Every 512 px looks the same, nothing guides the eye, props stand alone, the road looks like a debug line, and the map edge is a straight band.

## What "professional" means here (the shared target)
Think of a hand-made top-down pixel RPG field, where every screen looks composed even though the code places the pieces:
1. **Big shapes first.** The ground has large soft areas of different material (sunlit grass, lush dark grass, worn dirt, clover, flower meadow) with ragged organic edges, 100–300 px across, so the eye never sees the tile repeat.
2. **Paths that look walked on.** Roads are worn dirt with grass fringe, uneven width, pebbles and wheel marks, not a line.
3. **Clusters, not confetti.** Props come in groups of 3–6 (a big tree + a bush + a rock + tall grass at its foot), with open ground between groups. Small scatter (flowers, twigs) gathers near the groups and along path edges.
4. **A real edge.** The map border is a dense wall of overlapping tree canopies and bushes, darker than the play area, so the arena feels like a clearing in a forest.
5. **Readable play.** The ground is calm: low contrast, slightly desaturated, mid value. The hero, monsters, EXP gems and drops are the brightest, sharpest things on screen. No high-frequency noise, no bright spots in the middle of the floor that look like pickups.
6. **One light.** Light from the top-left everywhere; standing props get one soft dark oval shadow under their feet (drawn in the art, same flattened shape for every prop).
All of it stays original (no shapes, tiles or layouts copied from any game or from `art/references/`), all ages, cute but cool.

## Technical rules (all pieces)
- Exact pixel grid blown up by a whole number (table). `npm run art -- --out=<scratch> art/incoming/<file>` must print `exact xN pixel grid`. Alpha 0 or 255 only (the code adds any see-through). Up to 32 colours per file. 1 px dark outline on standing props only; ground patches, road and decals have **no outline**, their edge is a ragged fringe of the material itself (grass blades breaking over dirt, moss tufts over earth).
- Ground patches and road pieces must sit on the existing grass (`tile_grass_a/b/c`) or forest floor (`tile_forest_a/b`) without a visible border: match their palette exactly at the fringe.
- Standing props: the feet row and size column work like `art/prompts/04-slime-field-props.md` (the prop stands on the bottom of its canvas, centred). Draw the soft shadow oval into the prop.
- Light-shaft and cloud-shadow pieces are **shapes only** in one flat colour; the code sets their transparency and blend.
- File names lower case, letters, numbers and `_` only.

## Part A — N42, Map 1 meadow (do this first)
| # | File | Grid → upscale | Size in game | What it is |
|---|---|---|---|---|
| 1 | `tile_patch_md_sungrass_a.png` | 128×128 → ×6 (768) | ~110 px blob | Ground patch: lighter, warmer sunlit grass with a ragged blade fringe. Irregular organic outline, not a circle. |
| 2 | `tile_patch_md_sungrass_b.png` | same | ~120×80 px | Same material, a long sideways blob. |
| 3 | `tile_patch_md_lushgrass_a.png` | same | ~110 px | Darker, cooler, thicker grass (shade under trees). |
| 4 | `tile_patch_md_clover_a.png` | same | ~90 px | A clover patch: slightly bluer green with tiny round leaves and two or three white clover flowers. |
| 5 | `tile_patch_md_flowers_a.png` | same | ~110 px | A wildflower meadow patch: grass with many small yellow, white and pink flower dots, denser in the middle. Flat. |
| 6 | `tile_patch_md_dirt_a.png` | same | ~100 px | Worn bare earth (light brown, from `tile_dirt_a`) with grass blades breaking over the edge and a few pebbles. |
| 7 | `tile_patch_md_dirt_b.png` | same | ~120×70 px | Same, a long trampled strip. |
| 8 | `tile_road_md_a.png` | 64×64 → ×8 (512) | ~56 px | **Road stamp.** A roundish blob of packed dirt path with a grass fringe. The code stamps these every ~36 px along a path with random flips, so overlapping stamps make a continuous road of uneven width. The centre must be the same dirt colour in all three variants so overlaps don't show. |
| 9 | `tile_road_md_b.png` | same | ~56 px | Variant with a few pebbles. |
| 10 | `tile_road_md_c.png` | same | ~56 px | Variant with two faint wheel ruts crossing it left to right (code uses it only on the escort road, which runs mostly sideways). |
| 11 | `tile_decal_md_daisies.png` | 32×32 → ×16 (512) | ~24 px | Decal: 3–5 tiny daisies. |
| 12 | `tile_decal_md_twigs.png` | same | ~24 px | Decal: two small twigs and a leaf. |
| 13 | `tile_decal_md_pebbles_path.png` | same | ~24 px | Decal: pebbles for road edges. |
| 14 | `tile_decal_md_shrooms_tiny.png` | same | ~18 px | Decal: two tiny brown mushrooms (only near trees). |
| 15 | `prop_md_tree_oak.png` | 128×128 → ×8 | ~112 px tall | A big broad oak: wide layered rounded canopy, thick trunk with roots. The main "anchor" tree of a group. |
| 16 | `prop_md_tree_birch.png` | 128×128 → ×8 | ~100 px tall | A slim pale-bark birch with a light airy canopy. |
| 17 | `prop_md_bush_berry.png` | 64×64 → ×16 | ~46 px wide | A round bush with small red berries. |
| 18 | `prop_md_bush_flowering.png` | 64×64 → ×16 | ~46 px wide | A bush with small white-pink blossoms. |
| 19 | `prop_md_tall_grass.png` | 48×48 → ×20 | ~36 px wide | A clump of tall grass and seed heads, to sit at the foot of trees and rocks. |
| 20 | `prop_md_reeds.png` | 48×48 → ×20 | ~34 px wide | Cattail reeds for the pond edge. |
| 21 | `prop_md_log.png` | 96×48 → ×10 | ~84 px wide | A fallen log with a little moss and a mushroom. |
| 22 | `prop_md_stump.png` | 48×48 → ×20 | ~34 px wide | A cut stump with rings and a small sprout. |
| 23 | `prop_md_boulders.png` | 96×96 → ×10 | ~76 px wide | A group of one big and two small boulders with grass at their base (one prop, so they read as a group). |
| 24 | `prop_md_cairn.png` | 48×48 → ×20 | ~28 px tall | A small stack of flat stones (a trail marker). |
| 25 | `prop_md_signpost.png` | 64×64 → ×16 | ~50 px tall | A wooden trail signpost with two blank arrow boards (no text). |
| 26 | `prop_md_fence_broken.png` | 64×64 → ×16 | ~58 px wide | An old fence segment with one rail fallen. |
| 27 | `prop_md_hay_bale.png` | 48×48 → ×20 | ~34 px wide | A round hay bale (near the windmill and the farm). |
| 28 | `prop_md_treeline_a.png` | 256×128 → ×3 (768×384) | ~240 px wide | **Map-edge wall:** a dense row of 4–6 overlapping tree canopies and bushes, darker and cooler than the play-area trees, the bottom edge ragged with bushes and tall grass. Tiles sideways: the left and right ends fade into canopy so copies can overlap by ~40 px. |
| 29 | `prop_md_treeline_b.png` | same | ~240 px | Variant with a pine or two mixed in. |
| 30 | `tile_fx_md_cloud_shadow.png` | 128×96 → ×6 (768×576) | ~120 px | A soft cloud-shadow shape, one flat dark colour; the code draws it at low alpha drifting slowly across the field. |

## Part B — N43, Map 2 Mushroom Forest (after Part A)
| # | File | Grid → upscale | Size in game | What it is |
|---|---|---|---|---|
| 1 | `tile_patch_mf_moss_a.png` | 128×128 → ×6 | ~110 px | Thick bright moss patch over the dark floor, ragged moss fringe. |
| 2 | `tile_patch_mf_moss_b.png` | same | ~120×80 px | Variant, long blob. |
| 3 | `tile_patch_mf_leaves_a.png` | same | ~110 px | Fallen-leaf litter in muted rust and plum. |
| 4 | `tile_patch_mf_roots_a.png` | same | ~120 px | Surface roots snaking over earth (flat, walkable look). |
| 5 | `tile_patch_mf_glowmoss_a.png` | same | ~90 px | Moss with tiny teal glowing dots (dots are flat colour; the code may add a soft glow). |
| 6 | `tile_patch_mf_puddle_a.png` | same | ~90×60 px | A dark still puddle with a thin teal rim and one leaf floating. |
| 7 | `tile_road_mf_a.png` | 64×64 → ×8 | ~56 px | **Trail stamp:** packed dark earth with a moss fringe (same stamping rule as A8). |
| 8 | `tile_road_mf_b.png` | same | ~56 px | Variant with a flat round stepping stone. |
| 9 | `tile_road_mf_c.png` | same | ~56 px | Variant with roots crossing. |
| 10 | `tile_decal_mf_shrooms_tiny.png` | 32×32 → ×16 | ~20 px | Decal: 2–3 tiny glowing mushrooms. |
| 11 | `tile_decal_mf_spores.png` | same | ~20 px | Decal: a small ring of pale spore dust. |
| 12 | `tile_decal_mf_twigs.png` | same | ~24 px | Decal: dark twigs and a curled leaf. |
| 13 | `tile_decal_mf_pebbles_moss.png` | same | ~24 px | Decal: mossy pebbles. |
| 14 | `prop_mf_root_arch.png` | 128×128 → ×8 | ~110 px wide | A huge arching tree root you see over (decor, the code may let units pass under its middle). |
| 15 | `prop_mf_shelf_stump.png` | 64×64 → ×16 | ~46 px wide | A broken stump covered in shelf fungus. |
| 16 | `prop_mf_bush_dark.png` | 64×64 → ×16 | ~46 px wide | A dark blue-green bush with a few glowing berries. |
| 17 | `prop_mf_glow_reeds.png` | 48×48 → ×20 | ~34 px wide | Thin reeds with glowing tips for the glow pond. |
| 18 | `prop_mf_rocks.png` | 96×96 → ×10 | ~76 px wide | A group of mossy rocks with small mushrooms between them. |
| 19 | `prop_mf_ruin_pillar.png` | 64×64 → ×16 | ~56 px tall | A broken old stone pillar overgrown with moss and vines (original carvings, no real symbols). |
| 20 | `prop_mf_ruin_wall.png` | 96×64 → ×10 | ~88 px wide | A low ruined wall segment, moss on top. |
| 21 | `prop_mf_signpost.png` | 64×64 → ×16 | ~50 px tall | An old leaning signpost with a lantern mushroom growing on it (blank boards). |
| 22 | `prop_mf_treeline_a.png` | 256×128 → ×3 | ~240 px wide | **Map-edge wall:** dense dark trunks and canopy with giant mushroom caps peeking out, ragged fern bottom edge; overlappable ends like A28. |
| 23 | `prop_mf_treeline_b.png` | same | ~240 px | Variant. |
| 24 | `tile_fx_mf_lightshaft.png` | 64×128 → ×6 (384×768) | ~60×120 px | A slanted beam of light from the top-left, one flat pale colour; the code draws it see-through and additive, a few per screen. |

## Placement guide (Codex writes it, the code chats follow it)
In `docs/art-previews/n42-stage-kit.md` (and the N43 part in `n43-stage-kit.md`) write short numbered rules the code can follow. Start from these and correct them to fit your art:
- **Layers, bottom to top:** base tiles → big patches (A1–7) → road stamps (A8–10) → small decals (A11–14) → shadows/standing props sorted by feet → cloud shadow / light shafts on top at low alpha.
- **Patches:** about 3–5 per 512×512 px, never two of the same file touching, random flip only (no rotation, no scaling).
- **Groups:** one anchor (tree, boulders, ruin) + 2–5 small pieces within ~80 px of it; tall grass or ferns at the anchor's foot; 1 group per ~400×400 px; keep at least 140 px of open ground between groups.
- **Keep clear:** nothing standing within 120 px of the hero's start, within 48 px of a road's centre line, or inside a boss arena; decals only inside those areas.
- **Edge:** treeline pieces in a ring just outside the walkable edge, overlapping by ~40 px, with a second darker ring behind.
- **Colour budget:** the ground's brightest pixel must stay darker than the EXP gem's darkest light tone; write the hex limits you used.
Write each rule so a programmer can turn it into a number.

## Mock-ups (what the owner judges)
1. `docs/art-previews/n42-stage-meadow-mockup.png`, 1920×1080: the top row is two 960×540 game screens built from your pieces at game size (×1, no smoothing); the bottom row is the **current** look of the same two screens (plain tiles + single props) so the owner sees before/after. Top left: the open field with two groups, a patch-rich ground and the edge treeline in a corner. Top right: the escort road crossing the screen with the wagon (`prop_caravan_wagon_move_2f.png` frame 0), signpost and fence. Put the Warrior idle frame, three slimes and a few EXP gems on top for scale and readability.
2. `docs/art-previews/n43-stage-mushroom-mockup.png`, the same for the Mushroom Forest (trail, glow pond with reeds, ruins, light shafts drawn at 30% alpha, mushroom monsters for scale).
3. A sheet of every piece at ×2 on cream `#f6e7c1` (`n42-stage-kit-sheet.png`, `n43-stage-kit-sheet.png`).
Plus `.json` files (`n42-stage-kit.json`, `n43-stage-kit.json`) with one entry per file: `{ "file": "tile_patch_md_sungrass_a.png", "grid": [128, 128], "scale": 6, "colors": n }` (bare filename, no folder).

## Steps for Codex
1. Work in `D:\UPCLASS-CODEX` on `codex/night-art`: `git fetch origin`, merge `origin/auto/v0.2.0`.
2. Read `AGENTS.md`, `docs/01-art-bible.md`, `art/prompts/04-slime-field-props.md`, `13-mushroom-forest-props.md`, `14-ground-tiles.md` and this file. Open the current tiles and props in `public/assets/` so the new pieces match their palette and scale.
3. Do Part A, check every file with `npm run art -- --out=<scratch>`, make the N42 mock-up, sheet, `.md` guide and `.json`, commit and push (status line "N42 done"). Then Part B the same way (N43).
4. Don't edit `art/asset-selection.json`, `src/`, `tools/`, `public/assets/` or `docs/tasks.md`.
5. Add "start" and "done" lines with the codes N42 / N43 in `coord/codex-status.md`, commit and push `codex/night-art` after each part.
6. If you can't make the images, say so; never use tile packs, assets from other games, or anything traced from `art/references/`.

## After the files arrive (Claude and the code chats do this)
Claude merges, runs `npm run art`, registers groups N42 / N43. The map code (`src/sim/mapgen.ts`, `src/render/groundTiles.ts`, `src/scenes/RunScene.ts`) then follows the placement guide: patches and road stamps baked into the ground, prop groups instead of even scatter, the treeline ring, cloud shadows / light shafts. The owner judges in game against the mock-up.
