# N52 + N53 เอฟเฟกต์สกิลจอมเวทแบบเกมมืออาชีพ (สำหรับ Codex)

> เจ้าของสั่ง 2026-12-05: "อยากได้เอฟเฟกต์ที่มีแสง มีการชาร์จพลัง มีการปล่อยพลังแบบโอเวอร์ ทุกครั้งที่อัปเลเวลอยากให้สกิลพัฒนาแบบเห็นชัด ยิ่งเลเวลแม็กยิ่งอลังการ ดูเป็นมืออาชีพ เริ่มจากเมจก่อน" · "วงหิมะอยากให้เป็นน้ำแข็งมากกว่านี้ รอบๆ เป็นเม็ดๆ สวยๆ มีเอฟเฟกต์ การขยายวง พอถึงขั้นสุดยอดให้อลังการแตกต่าง"
>
> แบบแต่ละเลเวลของทุกสกิลอยู่ใน `docs/02-classes.md` หัวข้อ "เอฟเฟกต์สกิลแบบเกมมืออาชีพ" · ทำ **ภาค A (N52 นำร่อง: วงเวทน้ำแข็ง วงชาร์จ ลูกไฟ)** ก่อน ส่งภาพรวมให้เจ้าของดู · **ภาค B (N53)** ห้ามเริ่มจนกว่าคิวจะเปลี่ยนเป็น "พร้อม"

## Reference images
The owner attaches pictures in the chat. If you can't see them, open (read only, never copy into the repo):
- `D:\GAME ONLINE\art\references\ref_vfx_fire_cast_sequence.webp`: the rhythm **charge → release → impact → aftermath**, bold flat flame shapes with a white-yellow core, dust and debris flying.
- `ref_vfx_fire_shapes.webp`, `ref_vfx_fire_ring_slash.png`: flame shapes (ball, tornado, ring, comet, explosion cloud).
- `ref_vfx_frame_sheets.webp`: how an effect is split into frames (appear, peak, break up, fade).
- `ref_vfx_buff_circles.webp`: magic circles on the ground with particles rising (idea only; it is someone's commercial pack).
- `ref_vfx_shield_domes.webp`: energy domes (for Part B).
All of them are other people's work: take the **energy, rhythm and readability**, never a shape. Our version is pixel art.

## The target
Our skills are now code-drawn dots and lines that only get a bit bigger per level. The owner wants effects like a polished commercial action game:
1. **Three beats for every skill:** a short **charge** (a small rune circle under the mage's feet, light gathering at the staff tip), the **release** (a flash), the **impact** (a frame-animated burst with debris), and sometimes a mark left on the ground.
2. **Every level looks different:** Lv 1 simple, Lv 3 a second layer and more detail, **Lv 5 "max form" a new, much grander design**, not just a bigger copy.
3. **Late game is big and fast:** at max level the frost ring covers about a third of the screen height. The pieces must still look good drawn large and many at once.
4. **Readable:** effects are bright, monsters and the hero stay visible inside them (rune circles are light outlines, not solid discs).

## Style
- **Pixel art VFX at 2× density** (`docs/01-art-bible.md` "ภาพคมขึ้น 2 เท่า"): the game draws every piece at half size, so a grid 2× the world size in the tables.
- Bold, clean, flat shapes with hard pixel edges (like the flame shapes in the references translated into pixels): 3–6 tones per element, brightest at the core, no blur, no noise, no dithering, alpha 0 or 255 only.
- **Light pieces** (rune circles, flakes, gathering orbs, flashes; marked **light** below): the game draws them with additive blending and adds a soft glow, so use only bright colours and no outline.
- **Solid pieces** (crystals, spikes, ice block, fire, smoke, rocks; marked **solid**): drawn normally, 1 px outline in the dark tone of their own colour.
- Element palettes (use these ramps so every skill of one element matches):
  - Ice: `#ffffff` `#e6fbff` `#a8ecff` `#5cc8f0` `#2f86c8` `#1d4f8f` · outline `#142a5c`
  - Fire: `#ffffff` `#fff3b0` `#ffd34d` `#ff9a2e` `#f05a28` `#b8301e` · outline/ember `#5a1e1e` · smoke `#6b5a66` `#4a3f4f` `#2c2533`
  - Arcane (magic bolt, blink): `#ffffff` `#e8ddff` `#b9a6ff` `#8a6cf0` `#5b3fb8` · outline `#2e2370`
  - Storm (lightning): `#ffffff` `#fffbd0` `#fff27a` `#ffd34d`; max form violet `#d9a6ff` `#8a5cf0`
  - **Max form accent:** a little gold `#ffd34d` / `#fff3b0` on top of the element colours (the game's sign for "max").
- No text, letters or numbers. Rune circles use abstract shapes (dots, arcs, diamonds, snowflake spokes, our sun's 8 rays), never real letters or real religious symbols.

## Technical rules
- **Frame sheets:** name ends in `_<N>f.png`, N square cells in one row, cell sizes 48, 64, 96, 128, 160, 192 or 256 px, exact pixels with no upscale (`npm run art` copies them as they are). The effect is centred in its cell; projectiles point **right** (the game turns them); ground effects sit on the cell's centre.
- **Single images:** draw on the grid in the table and upscale by a whole number; `npm run art` must print `exact xN pixel grid`.
- Up to 32 colours per file. Transparent background.
- File names lower case: `fx_<skill or element>_<thing>.png`.

## Part A — N52 pilot (do now, owner review)
Save to `art/incoming/`. **Do the frost ring and cast pieces (#1–20) first and push them with their preview; then the fireball (#21–26).**

| # | File | Grid / cell | World size | Kind | What |
|---|---|---|---|---|---|
| 1–4 | `fx_cast_circle_frost.png`, `_fire.png`, `_arcane.png`, `_storm.png` | 128×128 → ×4 | ~64 px across | light | Small rune circle under the mage's feet while a skill charges: thin outer ring, inner ring of small marks, the element's motif in the middle (snowflake spokes, flame tongues, star, zig-zag). |
| 5–6 | `fx_cast_orb_frost_6f.png`, `fx_cast_orb_fire_6f.png` | 6 cells of 64 | ~24 px | light | Light gathering at the staff tip: frame 1 a few sparks drifting in, frames 2–5 an orb forming and brightening, frame 6 the brightest flash. |
| 7 | `fx_frost_rune_lv1.png` | 384×384 → ×2 | scaled to the ring (~160–300 px) | light | **Frost ring Lv 1–2:** a thin icy ring on the ground with small tick marks; mostly empty inside. |
| 8–9 | `fx_frost_rune_lv3.png` + `fx_frost_rune_lv3_inner.png` | 384×384 → ×2, 256×256 → ×3 | same | light | **Lv 3–4:** a double ring with a six-fold snowflake pattern; the inner ring is a separate file so the game turns them in opposite directions. |
| 10–11 | `fx_frost_rune_max.png` + `fx_frost_rune_max_inner.png` | same sizes | same | light | **Max form "frost domain":** an ornate six-fold snowflake rune circle, layered rings of small glyph shapes, crystal points on the outer edge, a touch of gold; clearly the richest. Still mostly outline so monsters show through. |
| 12 | `fx_frost_crystal_small.png` | 32×48 → ×8 | ~16×24 | solid | A small cluster of 2–3 ice crystals standing on the ground (stands round the ring edge at Lv 1–2). |
| 13 | `fx_frost_crystal_mid.png` | 48×72 → ×6 | ~24×36 | solid | A bigger cluster of 3–4 crystals with a bright facet (Lv 3–4). |
| 14 | `fx_frost_spire_max.png` | 64×128 → ×4 | ~32×64 | solid | Max form: a tall faceted ice spire with a bright inner core line and a gold-white glint at the tip; the game stands 8–12 of them round the domain. |
| 15 | `fx_frost_gem_6f.png` | 6 cells of 48 | ~14 px | solid | **The "pretty beads" the owner asked for:** a faceted ice gem spinning, a white glint moving across its facets; the game makes several orbit the ring. |
| 16–18 | `fx_frost_flake_a.png`, `_b.png`, `_c.png` | 24×24 → ×16 | ~8–12 px | light | Three different snowflakes (6 spokes, star, small sparkle) for drifting particles. |
| 19 | `fx_frost_spikes_6f.png` | 6 cells of 128 | ~64 px | solid | Max form pulse: a cluster of 3 ice spikes bursting up from the ground (frames 1–3), holding (4), shattering into shards (5–6). The game places a ring of these round the domain every few seconds. |
| 20 | `fx_frost_freeze_4f.png` | 4 cells of 96 | ~48 px | solid | Ice encasing a small monster: forming (1), frozen block with frost on top (2), cracks (3), bursting into shards (4). The game draws it a little see-through over the monster, so keep the middle mostly clear ice with bright edges. |
| — | `fx_frost_hit_6f.png` | 6 cells of 64 | ~32 px | solid | A small burst of ice shards when the ring or a lance hits. |
| — | `fx_frost_ground.png` | 128×128 → ×4 | ~64 px | solid | Frosted ground left after a spike pulse: white rime, a few cracks and ice bits, ragged edge. |
| 21 | `fx_fireball_4f.png` | 4 cells of 96 | ~48 px | solid | Fireball flying right: round white-yellow core, flame tail streaming left, flickering. |
| 22 | `fx_fireball_explode_8f.png` | 8 cells of 192 | ~96 px | solid | White flash (1), fire bloom (2–3), flames licking up with dark smoke puffs and flying embers (4–6), smoke breaking up (7–8). |
| 23 | `fx_fireball_max_4f.png` | 4 cells of 128 | ~64 px | solid | Max form: a white-gold core with two flame "wings" and a long tail; clearly a new design, not a bigger ball. |
| 24 | `fx_fireball_max_explode_10f.png` | 10 cells of 256 | ~128 px | solid | Max form blast: big flash, fire dome, a short pillar of flame rising (like the bottom of the cast-sequence reference, our own shapes), a ring of flame on the ground, smoke and embers. |
| 25 | `fx_fire_ground_4f.png` | 4 cells of 128 | ~64 px | solid | Burning ground left by the max fireball: low flickering flames on a scorched patch, loops. |
| 26 | `fx_fire_scorch.png` | 128×128 → ×4 | ~64 px | solid | Scorch mark: dark burnt ground with a few glowing ember dots, ragged edge. |

### Previews
- `docs/art-previews/n52-mage-vfx-frost.png`: (1) every frost and cast piece at 1× on `#1a1526`; (2) a 1920×1080 **game view** (world ×1.6875, the 2× art at ×0.84375 with smooth scaling) split in three panels **Lv 1 / Lv 3 / Max**, each showing the mage (`public/assets/hero_mage_default_idle_2f.png` ×1.6875, or the N47 sheet if it exists) on the meadow ground with the frost ring at that level's size (radius 80, 100, 135 world px), its crystals or spires round the edge, gems orbiting, flakes drifting, and some slimes (`public/assets/mon_slime*` sheets) inside, two of them frozen in the max panel with spikes bursting at the edge.
- `docs/art-previews/n52-mage-vfx-fire.png`: the pieces at 1×, then a game-view strip: charge (cast circle + orb) → fireball flying → explosion peak → scorch, for Lv 1 and for max form.
- If you can, also an animated `n52-mage-vfx-frost.gif` (about 3 s loop of the max domain with one spike pulse). Optional.
- Add `n52-mage-vfx.md` and `.json` (file list, cell sizes, colour counts, which pieces are light or solid, the frame where each burst peaks).

### Checks
- `npm run art -- --out=<scratch folder> art/incoming/<file>` for every file (sheets must report a valid cell size).
- Look at the game-view preview with your own eyes: the three levels must look clearly different, the max must look grand, and the slimes must still be visible.
- Draw with a script in `art/source/57-mage-skill-vfx.mjs`; `image_gen` may help you design shapes first, but final files are true pixels.
- Don't edit `public/assets/`, `tools/`, `src/` or `docs/tasks.md`. Update `art/asset-selection.json` and run `npm run art:registry`.
- Push, tell the owner in the lead chat with the GitHub links to the previews, and keep working while they look.

## Part B — N53 the rest of the mage (wait until the queue row says "พร้อม")
After the owner approves Part A's look, the same rules for:
- **Magic bolt (basic attack, arcane):** `fx_bolt_4f` (cell 64), `fx_bolt_hit_6f` (64), `fx_bolt_max_4f` (96, a violet-gold comet with a star tail), `fx_cast_orb_arcane_6f` (64).
- **Chain lightning (storm):** `fx_spark_hit_6f` (64), `fx_spark_hit_max_6f` (96, violet ring burst), `fx_cast_orb_storm_6f` (64). The bolts themselves stay code-drawn.
- **Meteor (fire):** `fx_meteor_4f` (128, a burning rock falling down-left), `fx_meteor_target.png` (256 → ×3, light, warning rune), `fx_meteor_impact_10f` (256), `fx_meteor_crater.png` (128 → ×4), `fx_meteor_max_4f` (192, blue-white core), `fx_meteor_max_impact_10f` (256).
- **Mana shield (arcane-ice):** `fx_shield_bubble_6f` (192, light, a dome with a hexagon shimmer running over it), `fx_shield_break_8f` (192), `fx_shield_max_6f` (192, crystal dome with gold edges and a rune circle under it).
- **Blink (arcane):** `fx_blink_out_6f` and `fx_blink_in_6f` (128, a swirl of arcane light and particles), `fx_blink_ghost_max_4f` (128, an ice copy of the mage that cracks and explodes).
- **Ice lance (ice):** `fx_icelance_2f` (128, a long crystal spear pointing right), `fx_icelance_max_2f` (192, bigger with a spinning ring of light), `fx_icelance_trail.png` (64×32 → ×8, frost streak on the ground).
- **Thunderstorm (storm):** `fx_storm_cloud_4f` (160, a dark swirling cloud seen from above at an angle), `fx_storm_strike_6f` (256, a vertical bolt from the top of the cell to a ground flash at the bottom centre), `fx_storm_strike_max_6f` (256, violet-white, thicker, with a ground ring).
- **Max form moment (all classes):** `fx_maxform_pillar_8f` (256, a column of gold light rising round the hero with sparkles), `fx_levelup_ring_6f` (192, a quick ring of light on the ground when any skill levels up).
- Previews like Part A: each skill Lv 1 / Lv 3 / Max in the game view.

## หลังได้ภาพ (Claude ทำ)
ต่อระบบเอฟเฟกต์ให้ใช้แผ่นเฟรม: ชาร์จช่วงท้ายคูลดาวน์ (ภาพอย่างเดียว ไม่หน่วงจังหวะ) → ปล่อย → กระทบ · เลือกชิ้นตามเลเวลสกิล (Lv 1–2 / 3–4 / ร่างเต็ม) · หมุนวงเวท วงในหมุนสวน · ผลึกรอบวงและเม็ดน้ำแข็งโคจร · พัลส์หนามน้ำแข็งและการแช่แข็งของร่างเต็ม · แสงเรืองแบบบวกสี และสั่นจอเบาๆ ตามตั้งค่า · ลดจำนวนตามคุณภาพกราฟิก
