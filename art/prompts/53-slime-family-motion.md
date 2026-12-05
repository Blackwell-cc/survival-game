# ครอบครัวสไลม์แบบหลายเฟรม + เอฟเฟกต์เมือกและบอส (สำหรับ Codex · งาน N44 N45 N46)

> เจ้าของส่งภาพสไลม์เขียวพิกเซลมาเป็นแบบ (มีเงา มีแสง สีสวย มีมิติ) แล้วขอให้สไลม์ในเกม **ขยับลื่น ต่อเนื่อง เป็นธรรมชาติ** ทุกชนิดหน้าตาเป็นครอบครัวเดียวกันแต่มีนิสัยของตัวเอง (สีม่วงตาดุ) มีท่าโจมตีหลายแบบ ตายแล้วละลายเป็นเมือก และเอฟเฟกต์บอสสวย ๆ
> **โค้ดพร้อมแล้ว** (แชต slime-motion): สไลม์กระโดดจริงในเกม บีบตอนลง ยืดตอนพุ่ง มีท่าโจมตี 3 แบบ (กระแทก พ่นพิษ ระเบิด) สไลม์ใหม่ 2 ชนิด (สไลม์หนืด สไลม์ระเบิด) แอ่งเมือก ลูกเมือกลอยโค้ง และท่าใหม่ของราชาสไลม์ (ฝนเมือก) · ตอนนี้เกมใช้ภาพเก่า 2 เฟรมบีบยืดด้วยโค้ด และวาดเอฟเฟกต์ด้วยโค้ดแทน · **ไฟล์ไหนมาถึง `public/assets/` ด้วยชื่อตามนี้ เกมใช้ไฟล์นั้นเองทันที ไม่ต้องแก้โค้ด** (`src/render/slimeArt.ts`)
> ออกแบบในเกม: `docs/03-stages-monsters.md` หัวข้อ "ครอบครัวสไลม์"

| รหัส | งาน | ไฟล์ |
|---|---|---|
| N44 | สไลม์เขียว + สไลม์พิษ (ม่วง) ครบชุดท่า | 8 แผ่น |
| N45 | สไลม์หนืด + สไลม์ระเบิด ครบชุดท่า + เอฟเฟกต์ของสไลม์เล็ก | 8 แผ่น + 4 เอฟเฟกต์ |
| N46 | ราชาสไลม์ (บอสโซน) ครบชุดท่า + เอฟเฟกต์บอส | 5 แผ่น + 3 เอฟเฟกต์ |

ทำทีละรหัสหรือแบ่งผู้ช่วยคนละรหัสได้ (ไฟล์ไม่ชนกัน) · ลำดับแนะนำ N44 → N46 → N45

## Style (all three tasks)
- **Reference: the owner's green slime picture** (the owner attaches it in the Codex chat; if it is missing, follow this text): a soft dome of jelly, slightly wider than tall, a clean 1 px dark outline in a dark shade of the body colour (never pure black), light from the top-left, **3–4 tones** on the body (light top, mid body, darker lower body, a darker rim/skirt where it meets the ground), **one big glossy highlight** (a curved white-ish stripe top-left) plus a small 1–2 px sparkle, a gentle lighter core showing through the jelly, simple cute eyes (dark ovals with a 1 px white shine). Dimensional and glossy, not a flat sticker.
- **Keep each slime's identity from the art already in the game** (look first, never edit): `public/assets/mon_slime_green_move_2f.png`, `public/assets/mon_slime_poison_move_2f.png`, `public/assets/boss_slime_king_move_2f.png`, `public/assets/boss_slime_king_jump_2f.png`. Same species, colours, face and size; upgrade the shading to the reference.
- **One family, own personality:**
  - Green `slimeGreen`: friendly, bouncy, round happy eyes. Lime top to teal bottom like now.
  - Poison `slimePoison`: purple with the green underside and leaf sprout it has now, **fiercer eyes** (narrow, slanted brows, a smug grin), small green bubbles inside, 1–2 tiny green spots. Sly, not scary.
  - Sticky `slimeSticky` (new): aqua/teal glue (`#4fc9c4` body, `#23808f` lower, `#c6fff6` light, `#0f3340` outline), heavier and flatter than the green one, sleepy half-closed eyes, a glossy drip on its crown and goo strands at its base. Slow and chewy.
  - Boom `slimeBoom` (new): hot orange (`#ff8a3d` body, `#c8461e` lower, `#ffe0a0` light, `#4a1608` outline), a little smaller, a short dark wick on top with a spark, wide excited eyes, a warm glowing core. Jittery and cheeky.
  - King `kingSlime`: the current King (big green slime with his gold crown); same design, upgraded shading, more weight.
- All ages: no blood, gore, skulls, teeth or scary faces. Original designs only; nothing from another game.

## Format rules (every file)
1. **True pixels at the final size**, one row of **square frames**, left to right, transparent background (alpha 0 or 255 only), no anti-aliasing, no soft edges, no upscaling. At most 16 colours for a small slime sheet, 24 for the King and the effects.
2. **Facing right, three-quarter view** (the game flips it for left).
3. **Feet row (แถวพื้น): every frame's lowest body pixel sits on the same row** — **row 45** in a 48 px cell, **row 154** in a 160 px cell. **Also in the air frames:** draw the jump *shape* standing on the feet row; the game lifts the whole picture during a hop and draws the shadow itself. No ground shadow in the file.
4. Keep the body centred in the cell (the game anchors it at the bottom centre). Body sizes: small slimes about **36 px wide** at rest (squash up to ~42, stretch down to ~30 wide and taller); the King about **144 px wide** at rest.
5. Check every file with `npm run art -- art/incoming/<file>` (it must print `copied unchanged`). FAIL means wrong size: fix it.

## How the game plays the frames (draw to this timing)
- **`*_hop_8f` (one hop, starts at the landing):** the game spends a short time on the ground and most of the hop in the air (about 30% ground / 70% air for small slimes).
  - ground: **6** impact (squashed flat and wide, eyes squeezed) → **7** rebound (a bit wide, wobble) → **0** rest (normal round pose) → **1** gather (crouching a little lower, ready to jump)
  - air: **2** take-off (stretched tall and narrow, leaning forward/right) → **3** rising (a bit tall) → **4** top (round, a touch wide, relaxed) → **5** falling (a bit tall, bottom narrowing, about to land)
  The game adds only a little squash on top of these frames, so the frames themselves should carry the squash and stretch.
- **`*_hurt_2f`:** **0** just hit: squashed, eyes `> <`, a lighter flash in the jelly · **1** bouncing back. (The game also flashes it white.)
- **`*_death_6f` (King `_death_8f`):** melting away into goo, then a puddle that the game fades out: **0** hit squash, eyes closing · **1** sagging · **2** melting, the outline breaking into drips · **3** a puddle with the eyes gone · **4** a smaller puddle with 2–3 bubbles · **5** a thin stain with a few droplets. (The King's 8: also his crown pops off, bounces and lands on the puddle.) Each death keeps the slime's own colour: green goo, purple toxic goo with green bubbles, teal sticky goo with strands, orange goo with a few embers.
- **`*_attack_6f` (its own move):**
  - Green (bump, a lunge): **0** starting to crouch, eyes narrowing · **1** deep crouch, determined eyes, trembling · **2** launching forward to the right, stretched long and leaning · **3** mid-lunge, flattened forward (face first) · **4** landing squash · **5** wobble back to normal.
  - Poison (spit): **0** puffing up · **1** puffed, cheeks full, fierce eyes · **2** fullest, mouth glowing green · **3** spit: mouth open to the right, body recoiling back (only a small drip at the mouth: the game draws the flying glob) · **4** recoil squash · **5** settling, smug.
  - Sticky (bump, a heavy lunge): same 6 beats as the green one but heavier and slower-looking, goo strands stretching behind it in 2–3.
  - Boom (swell before it bursts, the game plays 0→5 over one second and flashes it white faster and faster): **0** normal, spark on the wick · **1** a little swollen, core brighter · **2** more swollen, wide eyes, the wick almost burnt · **3** very round, glowing cracks of yellow light · **4** about to pop, light leaking, eyes squeezed · **5** biggest, almost white-hot. (The burst itself is `fx_slime_boom_8f`.)
- **King `boss_slime_king_jump_6f` (his jump slam):** **0** crouch, angry brows, crown pressed down · **1** deep crouch, trembling · **2** take-off, stretched tall · **3** top of the jump, round, crown lifting a little · **4** falling, stretched down · **5** impact, very flat and wide, goo spraying sideways. Feet row 154 in every frame (the game lifts him).
- **King `boss_slime_king_roar_4f`** (once, when he drops to half HP and his goo rain starts): **0** puffing up · **1** mouth wide open, roaring, crown tilted · **2** roar with the body rippling · **3** settling, angry.

## N44 — green + poison (8 files, 48 px cells)
| File | Size |
|---|---|
| `mon_slime_green_hop_8f.png` | 384×48 |
| `mon_slime_green_attack_6f.png` | 288×48 |
| `mon_slime_green_hurt_2f.png` | 96×48 |
| `mon_slime_green_death_6f.png` | 288×48 |
| `mon_slime_poison_hop_8f.png` | 384×48 |
| `mon_slime_poison_attack_6f.png` | 288×48 |
| `mon_slime_poison_hurt_2f.png` | 96×48 |
| `mon_slime_poison_death_6f.png` | 288×48 |

## N45 — sticky + boom (8 files) + small-slime effects (4 files)
| File | Size | What |
|---|---|---|
| `mon_slime_sticky_hop_8f.png` `_attack_6f` `_hurt_2f` `_death_6f` | 384 / 288 / 96 / 288 ×48 | as above |
| `mon_slime_boom_hop_8f.png` `_attack_6f` `_hurt_2f` `_death_6f` | 384 / 288 / 96 / 288 ×48 | as above (its death = killed before it bursts: it fizzles and deflates, no explosion) |
| `fx_slime_glob_toxic_4f.png` | 192×48 | The poison slime's spat glob in flight, a loop: a glossy purple ball (about 12 px) with a green core and a short wobbling tail to the left, frames squash/stretch a little. Centred in the cell. |
| `fx_slime_puddle_toxic_4f.png` | 384×96 | A toxic pool seen **from above**, a loop: a flat oval about **88 px wide and 40 px tall**, purple with a darker edge, a light glossy rim on the top-left, 2–3 green bubbles rising and popping across the 4 frames. Centred in the cell (the game scales it to the hazard's size). |
| `fx_slime_puddle_goo_4f.png` | 384×96 | The sticky slime's slowing goo from above, a loop: same oval size, teal glue with stringy highlights and a slow shine moving across it. |
| `fx_slime_boom_8f.png` | 768×96 | The boom slime's burst, played once (about 0.4 s): **0** a white-hot flash ball · **1–2** an orange-yellow fireball growing to about 90 px · **3–4** it breaks into orange goo splats and a puff ring · **5–6** smoke puffs and falling goo droplets · **7** a few embers fading. Round, cute cartoon smoke, no realistic fire or debris. **The game puts the ground point on row 60** (a bit below the middle): centre the fireball on about row 48 and let the splats land round row 60. |

## N46 — King Slime (5 files, 160 px cells) + boss effects (3 files)
| File | Size |
|---|---|
| `boss_slime_king_hop_8f.png` | 1280×160 |
| `boss_slime_king_jump_6f.png` | 960×160 |
| `boss_slime_king_roar_4f.png` | 640×160 |
| `boss_slime_king_hurt_2f.png` | 320×160 |
| `boss_slime_king_death_8f.png` | 1280×160 |
| `fx_king_slam_6f.png` (960×160) | His slam landing seen from a low angle, played once (about 0.5 s): **0** a flat white-green splash flash on the ground · **1–2** a ring wave of green goo spreading out to about 150 px wide, droplets flying up · **3–4** goo blobs falling back, the ring breaking into splats · **5** a few drops and a fading ring. **The ground point is row 112** (the game anchors it there): the ring is a flat ellipse round (80, 112), about 150 px wide and 40 px tall; droplets fly up above it. |
| `fx_slime_glob_green_4f.png` (192×48) | The King's goo rain glob in flight, a loop: like the toxic glob but green with a lighter lime core, a bit bigger (about 14 px). |
| `fx_slime_puddle_green_4f.png` (384×96) | The King's green slowing goo from above, a loop: same oval as the other puddles, lime-green with a glossy rim and a slow wobble. |

## Steps for Codex
1. Read `AGENTS.md`, `docs/01-art-bible.md` and this file. Look at the four existing slime sheets listed under Style (read only).
2. Draw each file to the format rules and timing above. Put the raw files in `art/incoming/` with exactly these names.
3. Run `npm run art -- art/incoming/<file>` for each file; every one must print `copied unchanged`.
4. Make one preview per task in `docs/art-previews/`: `n44-slime-family.png` (and `.gif`), `n45-slime-sticky-boom-fx.png` (and `.gif`), `n46-king-slime.png` (and `.gif`). Each sheet ×4 on a grass-green `#7aa05a` background, frames side by side, with a thin line on the feet row; GIF at 100 ms per frame.
5. Add the files to `art/asset-selection.json` (group per task, intended use "slime family motion, src/render/slimeArt.ts") and run `npm run art:registry`.
6. Don't edit `tools/`, `src/`, `public/assets/` by hand or `docs/tasks.md`. Don't add anything from another game.
7. If you can't make an image to this spec, stop and say so; don't use stock art.
