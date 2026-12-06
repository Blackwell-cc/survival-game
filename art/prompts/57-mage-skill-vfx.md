# N52 + N53 เอฟเฟกต์สกิลจอมเวทแบบเกมมืออาชีพ (สำหรับ Codex)

> เจ้าของสั่ง 2026-12-05: "อยากได้เอฟเฟกต์ที่มีแสง มีการชาร์จพลัง มีการปล่อยพลังแบบโอเวอร์ ทุกครั้งที่อัปเลเวลอยากให้สกิลพัฒนาแบบเห็นชัด ยิ่งเลเวลแม็กยิ่งอลังการ ดูเป็นมืออาชีพ เริ่มจากเมจก่อน"
>
> **รอบ 1 ไม่ผ่าน (เจ้าของ 2026-12-05 ค่ำ):** "ดูโลคอล ดูกระจอก ยังไม่ได้เอฟเฟกต์เท่าที่ต้องการ อยากได้เอฟเฟกต์สวยๆ ไฟก็เหมือนไฟจริง ไม่ดูกิ๊กก๊อก · เน้นจำนวนเยอะๆ · วงแหวนอยากให้เป็นน้ำแข็งหมุนรอบตัวเรา เป็นวงกลม ไม่ได้โผล่ขึ้นมาจากดิน ลอยอยู่เหมือนกระสุนน้ำแข็งหมุนรอบตัว น้ำแข็งสวย · มีแสงตอนเสกหรือตอนทำงาน ให้ดูมี power"
>
> แบบแต่ละเลเวลของทุกสกิลอยู่ใน `docs/02-classes.md` หัวข้อ "เอฟเฟกต์สกิลแบบเกมมืออาชีพ" · ทำ **ภาค A2 (N52 รอบ 2)** ส่งภาพเคลื่อนไหวให้เจ้าของดู · **ภาค B (N53)** ห้ามเริ่มจนกว่าคิวจะเปลี่ยนเป็น "พร้อม"

## Reference images
The owner attaches pictures in the chat. If you can't see them, open (read only, never copy into the repo):
- `D:\GAME ONLINE\art\references\ref_vfx_fire_cast_sequence.webp`: the rhythm **charge → release → impact → aftermath**, with a white-yellow core, dust and debris flying.
- `ref_vfx_fire_shapes.webp`, `ref_vfx_fire_ring_slash.png`: flame shapes (ball, tornado, ring, comet, explosion cloud).
- `ref_vfx_frame_sheets.webp`: how an effect is split into frames (appear, peak, break up, fade).
- `ref_vfx_buff_circles.webp`: magic circles with particles rising (idea only; it is someone's commercial pack).
- `ref_vfx_shield_domes.webp`: energy domes (for Part B).
All of them are other people's work: take the **energy, rhythm and quality bar**, never a shape.

## Why round 1 failed (read this first)
Round 1 was drawn by a script out of flat geometric shapes: 3–6 flat tones, hard 0/255 alpha, 4–8 frames. Next to the game it looked cheap ("โลคอล", "กิ๊กก๊อก"):
- the fire was flat triangles, the smoke was solid grey blobs that read as flying rocks;
- the frost ring was a rune on the ground with crystals growing out of the soil; the owner wants **ice bullets floating and orbiting the hero**;
- there was no feeling of light or power when a skill fires.

## The target for round 2
1. **Quality first:** high-end pixel-art VFX like a polished commercial action game. Fire must read as real fire, ice as clear crystal.
2. **Numbers:** the game will show **many** pieces at once: up to 16 orbiting shards, up to 5 fireballs per volley, dozens of embers and sparkles. Every piece must look good small, repeated and overlapping.
3. **Light and power:** every cast has a flash of light, while the frost orbit runs there is a cold glow round the hero, and max form adds gold light.
4. **Every level looks different:** Lv 1 simple, Lv 3 bigger with a second layer, **Lv 5 max form a new, grander design**.
5. **Readable:** the hero and monsters stay visible; light pieces are bright outlines and glows, not solid discs.

## Style (round 2)
- **Pixel art at 2× density** (`docs/01-art-bible.md` "ภาพคมขึ้น 2 เท่า"): the game draws every piece at half size. Silhouettes keep crisp pixel edges, no blur filters on the final file.
- **Rich shading:** 8–16 tones per element on smooth hue-shifted ramps (fire: deep red → red-orange → orange → yellow → white core; ice: navy → blue → cyan → pale cyan → white). Up to 64 colours per file.
- **Partial transparency is allowed and expected** for glow edges, mist, smoke and the clear body of ice: use only alpha steps **64, 128, 192, 255** (and 0).
- **Fluid animation:** loops of 8 frames, bursts of 12–16 frames. Flames curl, rise, split and break off into embers; nothing pops in or out between frames.
- **Fire like real fire:** flowing tongues that lick upward and backward, a white-hot core, orange body, red and dark-red tips, small tongues tearing off. **Smoke is soft, translucent and warm grey, it rises, spreads and fades: never solid blobs or rock shapes.**
- **Ice like real crystal:** faceted, clear (semi-transparent body), bright white rim and facet highlights, a cyan inner glow, a sharp glint sweeping across. Never matte blue sticks.
- **Light pieces** (marked **light**): the game draws them with additive blending plus bloom, so paint them in bright colours on transparent, no outline, soft alpha falloff with the alpha steps above.
- **Solid pieces** (marked **solid**): drawn normally; a 1 px outline in the dark tone of their own colour only where needed for contrast.
- **How to make them:** design each sheet with `image_gen` as **one image containing all the frames** (so they match), at high resolution, then reduce to the cell grid and clean the pixels by hand or script (keep the ramps, snap alpha to the steps). Scripts are fine for simple light rings; **do not build fire, smoke or ice bodies out of scripted polygons** (that is what made round 1 look cheap).
- Element palettes as a base (extend the ramps with in-between tones):
  - Ice: `#ffffff` `#e6fbff` `#a8ecff` `#5cc8f0` `#2f86c8` `#1d4f8f` · dark `#142a5c`
  - Fire: `#ffffff` `#fff3b0` `#ffd34d` `#ff9a2e` `#f05a28` `#b8301e` · dark/ember `#5a1e1e` · smoke `#6b5a66` `#4a3f4f` `#2c2533`
  - Arcane: `#ffffff` `#e8ddff` `#b9a6ff` `#8a6cf0` `#5b3fb8` · dark `#2e2370`
  - Storm: `#ffffff` `#fffbd0` `#fff27a` `#ffd34d`; max form violet `#d9a6ff` `#8a5cf0`
  - **Max form accent:** gold `#ffd34d` / `#fff3b0` (the game's sign for "max").
- No text, letters or numbers. Rune shapes are abstract (dots, arcs, diamonds, snowflake spokes, our sun's 8 rays), never real letters or real religious symbols.

## Technical rules
- **Every file is a frame sheet**, even still pieces: name ends in `_<N>f.png` (`_1f.png` for a still), N square cells in one row, cell 48, 64, 96, 128, 160, 192 or 256 px, exact pixels. `npm run art` copies sheets unchanged, which keeps the partial alpha and all colours.
- Centred in the cell. Projectiles and shards point **right** (the game turns them). Ground pieces sit on the cell centre.
- Transparent background. File names lower case: `fx_<skill or element>_<thing>_<N>f.png`.
- **Replace round 1:** delete the round-1 files in `art/incoming/` that this list replaces or drops (Git keeps them in history), so only round-2 files are active. Keep the four `fx_cast_circle_*` only if you redo them to this bar (then rename to `_1f`).

## Part A2 — N52 round 2 (do now, owner review)
Save to `art/incoming/`. Do the **frost orbit and cast light (#1–12) first** and push them with their preview; then the **fire (#13–21)**.

| # | File | Cell × frames | World size | Kind | What |
|---|---|---|---|---|---|
| 1 | `fx_cast_circle_frost_1f.png`, `fx_cast_circle_fire_1f.png` | 128 × 1 | ~64 px | light | Rune circle under the mage's feet while a skill charges: thin bright outer ring, inner marks, the element's motif, glowing. |
| 2 | `fx_cast_orb_frost_8f.png`, `fx_cast_orb_fire_8f.png` | 64 × 8 | ~24 px | light | Light gathering at the staff tip: sparks drawn in, an orb forming, the last frame a bright star flare with 4–8 rays. |
| 3 | `fx_cast_burst_frost_12f.png`, `fx_cast_burst_fire_12f.png` | 192 × 12 | ~96 px | light | **The power moment when a skill fires:** a white flash, sharp rays, an expanding ring of light, sparks thrown outward, fading. |
| 4 | `fx_frost_shard_8f.png` | 64 × 8 | ~22×10 px | solid | **The orbiting ice bullet (Lv 1–2):** a floating faceted ice shard pointing right, clear body, white rim, glint sweeping along it, a faint cyan inner glow. Looks good tiny and many. |
| 5 | `fx_frost_shard_big_8f.png` | 96 × 8 | ~32×14 px | solid | **Lv 3–4:** a larger, sharper crystal bullet with more facets and a brighter core line. |
| 6 | `fx_frost_lance_max_8f.png` | 128 × 8 | ~44×18 px | solid | **Max form:** a grand crystal lance with a gold-white core, a crown of small crystals and gold glints; clearly a new design. |
| 7 | `fx_frost_trail_8f.png` | 96 × 8 | ~40×12 px | light | Frost mist and sparkle trail flowing left (behind a shard). The game draws one behind each shard. |
| 8 | `fx_frost_aura_8f.png` | 192 × 8 | ~96 px | light | **Cold glow round the hero while the orbit runs:** soft cyan glow, thin cold mist wisps curling upward, a few twinkles. Loops. Mostly see-through in the middle. |
| 9 | `fx_frost_halo_max_8f.png` | 256 × 8 | ~128 px | light | **Max form halo:** a floating ring of light with snowflake spokes and gold points, slowly pulsing (the game also turns it). Not a ground rune: a ring of light in the air. |
| 10 | `fx_frost_summon_12f.png` | 192 × 12 | ~96 px | light | **Shards appear:** a burst of cold light from the hero, a ring expanding outward, sparkles flying out to the orbit. |
| 11 | `fx_frost_shatter_12f.png` | 96 × 12 | ~48 px | solid + light mix | A shard hits a monster: white flash, the shard breaking into clear fragments that fly and spin, a puff of frost mist fading. |
| 12 | `fx_frost_freeze_8f.png` | 96 × 8 | ~48 px | solid | Max form: clear ice forming over a small monster (1–3), frozen block (4–5), cracking (6), bursting (7–8). The middle stays clear so the monster shows through. |
| — | `fx_frost_sparkle_6f.png` | 48 × 6 | ~10 px | light | A tiny snowflake twinkle for particles (the game spawns many). |
| 13 | `fx_fireball_8f.png` | 128 × 8 | ~64 px with tail | solid | **Fireball flying right:** a round white-hot core, flames streaming back in curling tongues, tongues tearing off at the tail. Real fire, loops. |
| 14 | `fx_fireball_explode_14f.png` | 256 × 14 | ~128 px | solid | White flash (1–2), fireball bloom with rolling billows (3–6), flames licking up and embers flying (7–10), soft smoke rising and fading (11–14). |
| 15 | `fx_fireball_max_8f.png` | 160 × 8 | ~80 px | solid | **Max form:** a white-gold inferno core with two flame wings sweeping back and a long tail; a new design, not a bigger ball. |
| 16 | `fx_fireball_max_explode_16f.png` | 256 × 16 | ~128 px (game scales up) | solid | Huge flash, a fire dome, a flame pillar rising, a ring of fire running out along the ground, heavy embers, smoke rising and fading. |
| 17 | `fx_fire_glow_8f.png` | 128 × 8 | ~64 px | light | Flickering heat light for under a fireball and on the ground at an explosion. |
| 18 | `fx_fire_ember_6f.png` | 48 × 6 | ~6 px | light | A single glowing ember flickering (yellow-white core, orange edge). The game throws dozens. |
| 19 | `fx_fire_smoke_8f.png` | 128 × 8 | ~64 px | solid | A soft translucent smoke puff: forms, rises, spreads, fades out (uses the alpha steps). |
| 20 | `fx_fire_ground_8f.png` | 128 × 8 | ~64 px | solid | Max form: low flickering flames on a scorched patch, loops. |
| 21 | `fx_fire_scorch_1f.png` | 128 × 1 | ~64 px | solid | Scorch mark with a few glowing ember dots, ragged edge. |

### Previews (the owner judges motion: animated previews are required)
- `docs/art-previews/n52-mage-vfx-frost.gif` (or `.webp` animated, ≤ 8 MB): a 960×540 game view, mage (`public/assets/hero_mage_default_idle_2f.png`, the 128 px sheet drawn at half size ×1.6875) on the meadow with slimes (`public/assets/mon_slime*`), three panels **Lv 1 (3 shards) / Lv 3 (6 shards + trails) / Max (inner ring 8 lances + outer ring 10 shards turning the other way + halo + aura)**, orbit radius about 60 / 75 / 95 world px, the cast burst and summon at the start of the loop, shards hitting slimes and shattering. Draw light pieces with additive blending in the preview.
- `docs/art-previews/n52-mage-vfx-fire.gif`: Lv 1 (1 fireball), Lv 3 (3 in a fan), Max (5 in a fan): charge → burst → fireballs flying → explosions → smoke fading.
- Still sheets `n52-mage-vfx-frost.png` and `n52-mage-vfx-fire.png`: every piece at 1× on `#1a1526`, with a game-view frame of the max form.
- `n52-mage-vfx.md` and `.json`: file list, cell sizes, colour counts, light or solid, the peak frame of each burst.

### Checks
- `npm run art -- --out=<scratch folder> art/incoming/<file>` for every file (each must report a valid sheet).
- Look at the animated preview with your own eyes before pushing: does the fire look like real fire, is the smoke soft, do the shards look like clear crystal bullets orbiting, is there a flash of light when skills fire, do the three levels look clearly different and the max grand?
- Don't edit `public/assets/`, `tools/`, `src/` or `docs/tasks.md`. Update `art/asset-selection.json` (N52 round 2; drop the round-1 entries) and run `npm run art:registry`.
- Push, tell the owner in the lead chat with the GitHub links to the GIFs, and keep working while they look.

## Part A2 fix — owner review of the frost set (2026-12-05 night)
The owner approved the round-2 frost orbit and cast set (16 files) with two fixes: **"ผ่าน แก้ 2 จุด"**. Everything not listed here stays as it is.

Measured on the delivered sheets:
- `fx_frost_halo_max_8f.png` frame 0 has about 18,900 px of near-white fog (avg `rgb(232,241,241)`) at alpha 64. Over the meadow grass this blends to about `rgb(109,166,107)`, a **pale mint-green disk** round the hero at max level.
- `fx_frost_aura_8f.png` low-alpha pixels are a dull blue-grey (avg `rgb(176,211,223)`), so it also reads as a greenish smudge at the hero's feet at Lv 1 and Lv 3.
- `fx_cast_burst_fire_12f.png` frames 7–12 break into beige blotches (avg `rgb(226,177,124)` at alpha 64–128). On grass or dark ground they read as **muddy brown stains**.

Redo these 3 files with the same names, cell sizes and frame counts. Replace the files in place; do not leave a second version.

| File | Fix |
|---|---|
| `fx_frost_halo_max_8f.png` (256 × 8) | Keep the ring of light, the snowflake spokes and the gold points; the ring itself is good. **Remove the broad fog wash** inside and outside the ring: the middle and the outside must be fully clear (alpha 0). Any mist stays as thin wisps hugging the ring. Use clear saturated ice colours (deep cyan `#2fb8ff` → sky `#7fd8ff` → pale `#c8f2ff` → white rim), not near-white grey. |
| `fx_frost_aura_8f.png` (192 × 8) | Same rule: thin curling cold wisps and twinkles in **saturated cyan-blue**, mostly clear in the middle, no flat low-alpha grey fill. It must read as blue ice light over green grass. |
| `fx_cast_burst_fire_12f.png` (192 × 12) | Frames 1–6 are good (flash, rays, ring). From frame 7, end as **bright sparks and embers flying outward** in the fire ramp only (white-yellow core, orange, red edge) that shrink and fade through the alpha steps. No beige, tan or peach fill, and no smoke in this file (smoke belongs to `fx_fire_smoke_8f`). |

**Check before pushing:** composite each fixed sheet over the meadow grass (`public/assets/tile_grass_a.png`) and over `#1a1526`. Over grass, the halo and aura must read **blue, not green**. The fire burst must end in **bright embers, not brown**. Update the frost GIF and PNG previews.

**N52c review (Claude, 2026-12-05 night):**
- Halo and aura **pass**. Each is a clear blue ring or wisps with an empty middle, and the max view no longer shows a green disk.
- The fire burst tail is now embers, but it needs **one more touch** before the fire set. Same file, in place:
  1. Frames 4–6 still carry a translucent grey-brown layer inside the swirl. Over grass it shows as tan or green-brown. Remove that layer and keep the bright flame arcs, rays and ring on a clear background.
  2. Frame 6 (full swirl) jumps to frame 7 (scattered embers). In frame 7, show the swirl arcs breaking apart into large embers, so the burst visibly flies apart.
  3. The embers in frames 9–12 are 1 px and vanish. Keep them 2–4 px, bright white-yellow at the core, and fade them through the alpha steps rather than shrinking them to dots.
- **Round 2 (19974d3) passes:** frames 4–8 are clean flame arcs breaking into embers. One small leftover to do together with the fire set (same file, in place): the outer halo of frames 1–3 is still a grey-brown rim that looks muddy on dark maps. Make it a warm orange glow that fades by alpha, like the arcs in frames 4–6.
- The game draws the fire burst with normal blending plus a separate additive glow at its core. Additive light over green grass turns orange into yellow-green, so check the proof over grass with NORMAL blending.

**N52b final fire review (Claude, 2026-12-05 night, a264d5a):**
- `fx_fire_ground_8f`, `fx_fire_scorch_1f` and `fx_fire_ember_6f` **pass**. The ground fire reads as real low flames on grass and dark ground. The scorch is a dark burn with glowing ember dots, and the embers flicker cleanly.
- `fx_cast_burst_fire_12f` frames 1–3 **pass**. The rim is now a warm orange glow; a slight olive tint on grass is acceptable.
- `fx_fire_glow_8f` **does not pass**. Redo it as N52d (below).

## Part A2 fix 2 — N52d: the fire glow (1 file)
`fx_fire_glow_8f.png` (128 × 8, light) is the flickering heat light under a fireball and on the ground at an explosion. The delivered sheet is a **filled disk at alpha 128** (about 4,400 px per frame) in dull brick red, with a flat grey-white blob in the middle. Over a dark map with NORMAL blending it looks muddy. Over grass with ADD it becomes a **big flat yellow disk**, the same disk-on-grass problem the frost halo had.

Redo it with the same name, cell size and frame count, and replace the file in place.
- Make it a **soft glow that fades to alpha 0 at its edge** through the alpha steps, from a small bright centre. No flat fill and no hard disk edge.
- Use the fire ramp only: a small white-yellow `#fff3b0` centre (about 8–12 px across), then orange `#ffa63a`, then a deep orange-red `#e8501e` outer band at the lowest alpha. No grey, brown, beige or white fill.
- Make it about 64 px across at its widest, mostly in the low alpha steps. Each frame pulses and flickers a little in size and shape, like heat, and the sheet loops.
- **Check before pushing:** composite it over the meadow grass (`public/assets/tile_grass_a.png`) with ADD and with NORMAL, and over `#1a1526` with ADD. Over grass it must read as **warm orange light, not a yellow or green disk**. Over dark it must glow, not look muddy. Add the proof to the fire previews.
- Until it passes, the game draws its own soft code glow, tinted orange, in place of this sheet.

**N52d review (Claude, 2026-12-06, 52e3f7d): passes.** A soft glow with a small white-yellow centre that fades through orange to alpha 0, no grey or brown fill; over grass with ADD it is a small yellow light, not a disk, and over dark it is a soft orange. The frames breathe from 25 to 61 px. All 25 N52b files are now ready to integrate.

**Old previews:** `docs/art-previews/n52-mage-vfx-frost-gameview.png`, `n52-mage-vfx-frost-atlas.png`, `n52-mage-vfx-fire-gameview.png`, `n52-mage-vfx-fire-atlas.png` and the old `n52-mage-vfx-fire.png` still show the rejected round 1 (crystals growing out of the ground). Delete them, or replace them with round-2 versions when the fire set is done, so nobody reviews the wrong image.

## Part B — N53 the rest of the mage (wait until the queue row says "พร้อม")
After the owner approves Part A2, use the same **round-2** style and technical rules: frame sheets only, `_1f` for stills, 8–16 animated frames, rich ramps and alpha steps.

**Naming/count clarification by the art lead, 2026-12-06:** the ready queue requires all A2 rules. The canonical names below encode the actual upgraded frame counts, replacing the old round-1 2/4/6/10-frame proposals. This is 27 native sheets / 251 frames including three stills. `art/source/n53-generation-inputs.json` records each old name as `legacyName` for code handoff; do not create or select a second old-name alias. Native sheets stay at 1×, with the same square cell sizes below.

**Claude review of the first 7 (magic bolt + chain lightning, 61ca761), 2026-12-06: pass.** The renamed frame counts in this part are fine; the game reads the count from the name. Over dark, the violet comet, the star bolt with its gold tail and the gold/violet strikes read clearly. Over grass with ADD the violet washes out to pale lilac, so **the game draws violet/arcane pieces with NORMAL blending** (ADD only for a small bright core), like the frost set. For the rest of N53, check every violet or blue piece over the meadow grass with **NORMAL** (it must keep its colour there) as well as over dark with ADD; gold and orange pieces may keep the ADD check.

**Claude review of the mana shield (44cbe61), 2026-12-06: bubble passes; break and max go back as a small fix, N53e.** `fx_shield_bubble_8f` passes: clear inside, readable rim over grass and dark. `fx_shield_break_12f`: keep the rim, cracks and shards, but make the inside clear, or at most a very faint blue near the rim (alpha ≤ 64, nothing over the middle third of the cell). `fx_shield_max_8f`: redo it as a dome with the same silhouette and size as the bubble, with crystal facets on the rim, gold edge trim and a gold/blue rune circle on the ground; the inside stays clear like the bubble. Keep the same names, grids and frame counts. Proofs: NORMAL over the meadow grass with a hero sprite standing inside, plus ADD over dark.

**Claude review of N53e (30e602b, 54c08ae), 2026-12-06: pass.** `fx_shield_break_12f` keeps the rim, cracks and shards and the middle third of every cell is fully clear. `fx_shield_max_8f` is now a dome with the bubble's silhouette and size, gold rim trim and a small gold rune ring on the ground, with the inside clear. The crystal facets read only as small glints, so Max is a subtle step up from the bubble. **Blink (3 sheets): pass.** For the remaining violet or blue N53 pieces, keep shipping a NORMAL-over-grass proof as the blink rebake (0a70eae) now does.

**Claude review of the last 8 (ice lance, storm, max-form pillar, level-up ring; a549c51 and 5605136), 2026-12-06: pass. N53 is complete, 27/27.** Exact sizes, clean edges and unique frames. The blue and violet pieces keep their colour over grass with NORMAL; the gold strike and ring may use ADD. Minor, no fix needed: `fx_icelance_max_8f` has a few grey fringe pixels along the top edge over dark, and `fx_maxform_pillar_12f` carries a faint grey film over dark.

- **Magic bolt (basic attack, arcane):** `fx_bolt_8f` (cell 64), `fx_bolt_hit_12f` (64), `fx_bolt_max_8f` (96, a violet-gold comet with a star tail), `fx_cast_orb_arcane_8f` (64).
- **Chain lightning (storm):** `fx_spark_hit_12f` (64), `fx_spark_hit_max_12f` (96, violet ring burst), `fx_cast_orb_storm_8f` (64). The bolts themselves stay code-drawn.
- **Meteor (fire):** `fx_meteor_8f` (128, a burning rock falling down-left), `fx_meteor_target_1f.png` (256, light, warning rune), `fx_meteor_impact_12f` (256), `fx_meteor_crater_1f.png` (128), `fx_meteor_max_8f` (192, blue-white core), `fx_meteor_max_impact_16f` (256).
- **Mana shield (arcane-ice):** `fx_shield_bubble_8f` (192, light, a dome with a hexagon shimmer running over it), `fx_shield_break_12f` (192), `fx_shield_max_8f` (192, crystal dome with gold edges and a rune circle under it).
- **Blink (arcane):** `fx_blink_out_12f` and `fx_blink_in_12f` (128, a swirl of arcane light and particles), `fx_blink_ghost_max_12f` (128, an ice copy of the mage that cracks and explodes).
- **Ice lance (ice):** `fx_icelance_8f` (128, a long crystal spear pointing right), `fx_icelance_max_8f` (192, bigger with a spinning ring of light), `fx_icelance_trail_1f.png` (64, frost streak on the ground; pad the 64×32 design with transparent pixels to a square 64×64 cell, without stretching).
- **Thunderstorm (storm):** `fx_storm_cloud_8f` (160, a dark swirling cloud seen from above at an angle), `fx_storm_strike_12f` (256, a vertical bolt from the top of the cell to a ground flash at the bottom centre), `fx_storm_strike_max_12f` (256, violet-white, thicker, with a ground ring).
- **Max form moment (all classes):** `fx_maxform_pillar_12f` (256, a column of gold light rising round the hero with sparkles), `fx_levelup_ring_12f` (192, a quick ring of light on the ground when any skill levels up).
- Previews like Part A: each skill Lv 1 / Lv 3 / Max in the game view.

## หลังได้ภาพ (Claude ทำ)
- **น้ำแข็งโคจร (แทนวงเวทน้ำแข็งบนพื้น):** เศษน้ำแข็งลอยหมุนรอบตัว ชนมอนแล้วดาเมจและทำให้ช้า · จำนวนตามเลเวล Lv1 3 · Lv2 4 · Lv3 6 · Lv4 7 · ร่างเต็มวงใน 8 หอก + วงนอก 10 เศษหมุนสวน · มีแสงเย็นรอบตัวตลอดที่ทำงาน · ตอนเรียกเศษน้ำแข็งมีแสงวาบ
- **ลูกไฟ:** ยิงเป็นชุดแบบพัด Lv1 1 · Lv3 3 · ร่างเต็ม 5 · ชาร์จ → แสงวาบ → ลูกไฟ → ระเบิด → ควันจาง · ถ่านไฟและประกายเป็นอนุภาคจำนวนมาก
- แสงทุกชิ้นวาดแบบบวกแสงพร้อมเรืองนุ่ม (bloom) · สั่นจอเบาๆ ตามตั้งค่า · ลดจำนวนตามคุณภาพกราฟิก
- ตัวเลขดาเมจของกลไกใหม่วัดด้วยบอทก่อนใช้จริง
