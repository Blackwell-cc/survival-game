# N47 + N51 ฮีโร่ภาพคม 2 เท่า (สำหรับ Codex)

> เจ้าของสั่ง 2026-12-05: "อยากปรับตัวละครให้ภาพคมกว่านี้ สวยกว่านี้ ตอนนี้เดินในเมืองแล้วไม่เห็นดีเทล" · "ตัว Warrior เป็นพิกเซลมากเกินไป อยากได้แบบตัว Mage เป็นหลัก" · "อยากให้เอาตัวที่เราสร้าง (ภาพโชว์) ลงไปเดินใน Map เลย แต่สเกลเล็กลง ยังเป็นโทนพิกเซลเหมือนเดิมให้เล่นลื่น แต่คมแบบภาพตัวอย่าง"
>
> กติกาเต็มอยู่ใน `docs/01-art-bible.md` หัวข้อ "ภาพคมขึ้น 2 เท่า" · ทำ **ภาค A (N47 นำร่อง)** ก่อน แล้วรอเจ้าของดู · **ภาค B (N51)** ห้ามเริ่มจนกว่าคิวจะเปลี่ยนเป็น "พร้อม"

## Reference images
The owner attaches 4 pictures in the chat. If you can't see them, open (read only, never copy into the repo):
- `D:\GAME ONLINE\art\references\ref_char_create_mage.png`: **the target.** Our own create screen; the owner loves how crisp the mage showcase looks.
- `ref_char_select_too_blocky.webp`: **what to stop.** The select screen blowing the 46 px warrior up until it turns into blocks (the owner crossed it out in red).
- `ref_char_hd_party.png`: **the detail level for the in-game sprite.** A pixel party of heroes about 80–90 px tall with fine shading and clear materials. Someone else's characters: copy nothing (names, faces, costumes, designs). Look at the density only.
- `ref_char_hd_monsters.png`: the same density on monsters (for later; not part of this job).

## What changes
Today the in-game hero is a 46 px tall sprite in a 64×64 cell, and the showcase is a different, finer 192 px drawing. On screen (the camera always shows 640 world px of height) the 46 px hero is drawn about 78 screen px tall on a Full HD display, so every art pixel becomes a 1.7 px block and there is no room for a face.

The new rule is **2 art pixels per world pixel**. The game draws the new sheets at half size, so the hero takes the same space on screen as now, but each screen pixel shows real detail. The in-game hero becomes **the showcase character shrunk down**, not a separate chibi design.

| | Old | New (this job) |
|---|---|---|
| Cell | 64×64 | **128×128** |
| Body (top of head to sole) | 46 px | **about 92 px** |
| Lowest foot row | 54 | **108** (counted from 0) |
| Body centre | x 32 | **x 64** |
| Mage hat above the head | ~6 px | ~12 px |
| Colours per hero | ~16 | up to ~32 |
| Proportions | big-head chibi | **the showcase's proportions** (about 3 heads tall, the Master Plan in `docs/01-art-bible.md`) |

## Style (both parts)
- Facing right, slight 3/4 front view (the game flips for left).
- Match the **mage showcase** (`public/assets/hero_mage_default_showcase.png`): 4–5 shading tones per material, thin 1 px outline in the dark tone of each local colour (not a thick black line), small detailed colour clusters, readable materials (cloth folds, leather, polished steel with a highlight), light from the top-left.
- Pixels stay hard-edged on an exact grid: no blur and no semi-transparent pixels (alpha 0 or 255). The smoothness on screen comes from the game drawing at half size.
- No white sticker outline round the character.
- Same person as the class showcase: face, hair, main colours, weapon.
- All ages, modest outfits, our sun emblem (circle with 8 short rays) where an emblem is needed.

## Part A — N47 pilot (do now, owner review)
Save everything in `art/style-test/n47/` (not `art/incoming/`; the game must not pick these up until the owner approves).

| # | File | Size | What |
|---|---|---|---|
| 1 | `hero_warrior_default_showcase.png` | 192×192 grid ×5 = 960×960 | **Redraw the warrior showcase** in the mage showcase's finish. Same design (brown spiky hair, red-and-steel armour, red cape, round red shield with our gold sun, straight sword) but finer: thinner outlines, more tones, smaller clusters, clear steel. Body 176 px tall, standing on the same row as the mage showcase so the two line up. |
| 2 | `hero_warrior_default_idle_2f.png` | 2 cells of 128×128 = 256×128, **exact pixels, no upscale** | The new in-game warrior, standing, 2 frames of a gentle breath (chest and cape move 1–2 px). Shrunk from #1, not from the old 46 px sheet. |
| 3 | `hero_warrior_default_run_4f.png` | 4 cells = 512×128 | Running, 4 frames, contact / pass / contact / pass, cape and hair trailing. |
| 4 | `hero_mage_default_idle_2f.png` | 256×128 | The mage the same way, shrunk from the existing mage showcase. |
| 5 | `hero_mage_default_run_4f.png` | 512×128 | Mage running, robe and hat swinging. |

Keep the sword hand and the shield arm in the same places as the old sheets doubled (see "Hands and head" below) unless the pose really needs them elsewhere; either way report the points.

### Preview `docs/art-previews/n47-hero-hd-pilot.png`
1. **Side by side at art size:** old warrior and mage idle frame 1 (`public/assets/hero_<class>_default_idle_2f.png`) scaled ×2 nearest next to the new frame 1 at ×1, on the indigo `#241d38`.
2. **Detail:** the new frames at ×3 nearest.
3. **Game view (the important one):** a 1920×1080 picture of what the player sees on a Full HD screen in town: fill it with the existing town ground tiles (`public/assets/tile_cobble_a.png`, `tile_grass_a.png`) scaled ×1.6875, then draw the **old** warrior scaled ×1.6875 nearest and the **new** warrior and mage scaled ×0.84375 with smooth (bilinear) scaling, all standing on the same row, labelled "old" / "new" with small bars (no need for real text in the art; a caption in the `.md` is enough).
4. The new warrior showcase next to the existing mage showcase at ×2, so the owner sees they now match.
Add `n47-hero-hd-pilot.md` (what changed, colour counts, feet rows, hand and head points per frame) and `.json` (the same numbers).

### Checks
- `npm run art -- --out=<scratch folder> art/style-test/n47/hero_warrior_default_showcase.png` must report an exact ×5 grid.
- For the sheets, check yourself: height 128, width a multiple of 128, alpha 0/255 only, the lowest opaque body pixel on row 108 in every frame, body 88–96 px tall. (`npm run art` still expects 64 px hero cells; don't edit `tools/`, Claude updates it after approval.)
- Draw with a script in `art/source/54-hero-hd.mjs` if that helps; `image_gen` may help you design first, but the final sheets are true pixels.
- Don't edit `public/assets/`, `tools/`, `src/`, `docs/tasks.md` or `art/asset-selection.json`.
- Push, then tell the owner in the lead chat with the GitHub link to the preview, and keep working on other rows while they look.

## Hands and head (for gear on the body)
The game draws worn weapons, hats and shields on top of the hero (`src/data/heroAnchors.ts`, measured on the old 64 px cells). On the new sheets the same points are simply doubled, so for every frame report:
- `grip`: the pixel where the middle of the weapon handle sits, and the weapon angle in degrees (0 = up, 90 = right);
- `fist`: the box of hand pixels drawn back over the handle;
- `head`: the box of the head, and `brim`: the row where a hat brim would sit;
- `offhand` (warrior shield arm): the pixel the shield centres on.
Put them in the `.json` in this shape: `{ "warrior": { "idle": [ { "grip": [x, y], "angle": 45, "front": true, "fist": [x0, y0, x1, y1], "head": [x0, y0, x1, y1], "brim": y, "offhand": [x, y] }, ... ], "run": [...] }, "mage": {...} }`.

## Part B — N51 the full sets (wait until the queue row says "พร้อม")
Only after the owner approves Part A. Then save in `art/incoming/` under the **existing names**, replacing the old 64 px files (the canonical files change size; the old ones stay in Git history):
- Warrior: `hero_warrior_default_idle_2f`, `_run_4f`, `_attack_3f` (wind-up, slash, follow-through), `_hurt_1f`, and `hero_warrior_default_showcase` from Part A.
- Warrior without weapon, shield or helmet, for the gear system: `hero_warrior_base_idle_2f`, `_run_4f`, `_attack_3f`, `_hurt_1f` with **exactly the same poses and pixels** as the default sheets minus those items (hands empty and closed in the same place).
- Mage: the same 8 sheets (`hero_mage_default_*` and `hero_mage_base_*`; the base mage has no staff and no hat, the hair shows). The mage showcase stays as it is.
- All 128×128 cells, feet on row 108, and the hand/head points for every frame of every sheet in `docs/art-previews/n51-hero-hd-sheets.json`.
- Preview `docs/art-previews/n51-hero-hd-sheets.png`: every sheet at ×2, default and base rows lined up so the poses visibly match, plus the game view like Part A.
- Claude registers these files in `art/asset-selection.json` and switches the game over; you don't need to edit the registry for Part B.

## Later (not part of this job)
Weapons, hats and shields drawn on the body (`wpn_*`, `hat_*`, `off_*`) will be redrawn at double size after N51. Until then the game doubles the current ones. Monsters keep their current size for now.

## หลังได้ภาพ (Claude ทำ)
ภาค A: ส่งภาพเทียบให้เจ้าของดู · ภาค B: แก้ `npm run art` ให้รับช่อง 128 · เกมอ่านขนาดช่องจากความสูงแผ่นแล้วย่อครึ่งอัตโนมัติ ใช้การย่อแบบเนียน · คูณจุดมือและหัวใน `heroAnchors.ts` 2 เท่า (หรือใช้ค่าจาก `.json`) · ขยายอาวุธ หมวก โล่เดิม 2 เท่าไปก่อน · หน้าเลือกตัวละครกลับไปใช้ตัวในเกมขยาย ×2 ที่เห็นของที่สวมใส่
