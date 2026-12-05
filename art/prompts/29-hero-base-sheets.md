# ตัวฮีโร่แบบไม่มีอาวุธ Warrior + Mage 8 แผ่น (สำหรับ Codex · งาน N20)

> เจ้าของสั่ง 2026-12-05: ใส่อาวุธ หมวก เสื้อ หรือรองเท้าชิ้นไหน ตัวละครต้องเปลี่ยนตามทันที (ระบบ "ชุดแต่งตัว" / paper-doll ของแชตย่อย paper-doll) · ตอนนี้ดาบ โล่ และหมวกพ่อมดติดอยู่ในภาพตัว เกมจึงต้องลบออกเองแบบไม่สวย · งานนี้วาด **ตัวเปล่า** ที่ไม่มีอาวุธ ไม่มีโล่ ไม่มีหมวก โดยท่าและตำแหน่งพิกเซลตรงกับแผ่นเดิมทุกเฟรม (ยกเว้นหัว Mage ที่วาดเต็มขนาดตาม Master Plan เพราะหมวกพ่อมดเดิมบังกะโหลกไว้) · สเปกเต็มอยู่ใน `docs/06-items-economy.md` หัวข้อ "แสดงของที่สวมบนตัวละคร" (ถึง `auto/v0.2.0` เมื่อแชตหลักรวมงาน paper-doll) ทุกอย่างที่ต้องใช้เขียนซ้ำไว้ด้านล่างแล้ว

## What the game does with these
The game builds the hero in layers: **body sheet** → skin, hair and eye colours from character creation → outfit recolour (boots, legs, top) → hat → weapon in the right hand → left-hand item. Your sheets are the bottom layer. The weapon is drawn on the hand point of each frame and the fist pixels are drawn again over the handle, so the hand must stay exactly where it is now. The game switches a class to the new sheets only when **all four** of that class's files exist; until then it keeps the old ones.

## Files (8)
| Class | New file | Copy from (same size) |
|---|---|---|
| Warrior | `hero_warrior_base_idle_2f.png` | `hero_warrior_default_idle_2f.png` 128×64 |
| Warrior | `hero_warrior_base_run_4f.png` | `hero_warrior_default_run_4f.png` 256×64 |
| Warrior | `hero_warrior_base_attack_3f.png` | `hero_warrior_default_attack_3f.png` 192×64 |
| Warrior | `hero_warrior_base_hurt_1f.png` | `hero_warrior_default_hurt_1f.png` 64×64 |
| Mage | `hero_mage_base_idle_2f.png` | `hero_mage_default_idle_2f.png` 128×64 |
| Mage | `hero_mage_base_run_4f.png` | `hero_mage_default_run_4f.png` 256×64 |
| Mage | `hero_mage_base_attack_3f.png` | `hero_mage_default_attack_3f.png` 192×64 |
| Mage | `hero_mage_base_hurt_1f.png` | `hero_mage_default_hurt_1f.png` 64×64 |

Start from the canonical default sheet in `art/incoming/` (identical to `public/assets/`). Save the new sheets in `art/incoming/` at true size (64×64 cells in one row, not blown up). Don't touch the `_default_` files: the game still uses them until the base sheets are complete, and they are retired later by Claude.

## What to change (and nothing else)
1. **Remove the main weapon** in every frame: the Warrior's sword (blade, guard, pommel) and the Mage's staff (shaft, head, crystal), including slash arcs, motion lines and the crystal's light pixels on attack frames. Where the weapon covered the body, cloak or robe, continue those shapes naturally with the colours around them.
2. **Keep the weapon hand as a closed fist** holding an invisible handle, at the same position as now. The game draws the weapon handle at the grip point and repaints the fist box on top (table below): every pixel inside the fist box must still be fist or sleeve, and the fist must look like it grips something at the grip point.
3. **Warrior: remove the shield.** Draw the left forearm and an armoured glove (same armour colours as the right arm) where the shield was, with the left fist near the shield centre listed below; the game later places a 24×24 shield picture centred on that point, so the arm should read as holding it.
4. **Mage: remove the pointed wizard hat and draw a full head at Master Plan size.** The Master Plan (`docs/01-art-bible.md`) gives every class the same head size, and a hat must never make a head look smaller. On the old sheet the wizard hat sits low and hides the top of the skull, so the Mage's head only *looks* smaller and higher (idle 0: about 18 px wide at the cheeks vs the Warrior's 20; brim-to-chin 9 rows vs the Warrior's 7). In the base sheets draw the whole hat-free head **the same size as the Warrior's skull**: about 20–22 px at its widest, the crown about 11 rows above the hairline. **Short, neat hair** in the Mage's own hair colours (`#cfc6d5` light, `#9895aa` shade, outline `#24172e`), close to the skull, no spikes or tufts, so any hat sits on it. Keep the Mage's face design (eyes, skin tones, expression) and do it in every frame, following the head's bob. **Only the head may change for this rule.** Body, hands, feet and every position in the table below stay on the same pixels.
5. **Mage belt, strap and bag** use `#794939`, the same brown as the skin shadow, so today they change colour with the skin tone. In the base sheets give the belt, shoulder strap and bag their own leather brown (at most 2 new colours, not equal to any skin, hair or outfit colour). This is the only place new colours are allowed.
6. **Everything else stays pixel-identical**: same poses, same outline, same feet (lowest pixel on row 54 in every frame), same outfit pixels; the Warrior's head and face stay identical, and the Mage's head changes only as rule 4 says. The game recolours the outfit, skin, hair and eyes by matching the exact RGB values of the old sheets, so use only colours that already exist in that class's default sheets (plus rule 5).

## Hand and shield positions (measured on the current sheets; x, y inside one 64×64 frame, facing right)
Grip = the pixel at the middle of the handle the fist holds. Fist box = x0,y0 – x1,y1 (inclusive). Angle = which way the weapon points, degrees clockwise from straight up (for your reference: where the removed weapon was).

**Warrior**
| Frame | Grip | Angle | Fist box | Shield centre (left fist) |
|---|---|---|---|---|
| idle 0 | 42,36 | 26 | 39,33–44,38 | 21.5,37.5 |
| idle 1 | 42,37 | 26 | 39,34–44,39 | 21.5,38 |
| run 0 | 40,35 | 25 | 37,32–43,37 | 20.5,36.5 |
| run 1 | 40,35 | 25 | 37,32–43,37 | 21,36.5 |
| run 2 | 40,36 | 25 | 37,33–43,38 | 20,36 |
| run 3 | 40,35 | 25 | 37,32–43,37 | 20.5,36.5 |
| attack 0 | 42,27 | -5 | 40,26–46,31 | 26,34.5 |
| attack 1 | 38,35 | 90 | 35,32–40,38 | 27,36.5 |
| attack 2 | 39,38 | 121 | 36,35–41,40 | 23,37.5 |
| hurt 0 | 35,36 | 131 | 32,33–37,38 | 29,31.5 |

**Mage** (no left-hand item yet)
| Frame | Grip | Angle | Fist box |
|---|---|---|---|
| idle 0 | 16,29 | -4 | 14,27–22,31 |
| idle 1 | 16,30 | -4 | 14,28–22,32 |
| run 0 | 18,30 | -3 | 16,28–23,32 |
| run 1 | 18,30 | -3 | 16,28–23,32 |
| run 2 | 19,30 | -3 | 17,28–24,32 |
| run 3 | 18,30 | -3 | 16,28–23,32 |
| attack 0 | 20,33 | -15 | 18,31–24,35 |
| attack 1 | 39,31 | 51 | 36,28–44,34 |
| attack 2 | 39,31 | 51 | 36,28–44,34 |
| hurt 0 | 31,33 | 51 | 28,30–36,36 |

Hat brim point (where a hat's front brim centre goes, idle frame 0): Warrior 30,20. Mage 31,12 was measured on the old wizard hat; the paper-doll chat re-measures the Mage's brim, neck row and face box from your N20 sheet, so just draw the head right. The game finds the head in the other frames by itself.

## Checks
- `npm run art -- --out=<scratch> art/incoming/hero_<class>_base_<anim>_<n>f.png` must print `<n> frames of 64x64, copied unchanged` for all 8.
- Per frame: lowest pixel row 54, alpha 0 or 255 only, colours = a subset of that class's default-sheet colours (Mage: plus the ≤ 2 belt browns).
- Compare each base frame with its default frame: changed pixels must sit only where the weapon, shield or wizard hat were, plus the Mage's head (rule 4) and belt recolour (rule 5). Report the changed-pixel count per frame.

## Preview
`docs/art-previews/n20-hero-base-sheets.png` at ×6 on `#7aa05a`, one block per class, one row per animation:
- row A: the default frames; row B: the base frames; row C: a grey silhouette of the base frame with changed pixels in magenta and the grip pixel and fist box outlined in cyan (Warrior: the shield centre as a yellow cross).
- a head check at ×8: the Warrior and Mage base idle frame 0 heads side by side on the same ground line, with a 22×12 box drawn above each hairline (the standard hat fit), so the owner can see the two heads are the same size.
- Also `docs/art-previews/n20-hero-base-sheets.gif`: Warrior and Mage base idle and run at ×4, 250 ms per frame.
- A short `docs/art-previews/n20-hero-base-sheets.md`: colours used, changed pixels per frame, anything you could not keep identical and why.

## Steps for Codex
1. Work on `codex/night-art` in `D:\UPCLASS-CODEX`: `git fetch origin`, merge `origin/auto/v0.2.0`.
2. Read `AGENTS.md` and the Master Plan in `docs/01-art-bible.md`. Original work, all ages.
3. Draw the 8 sheets, run the checks, make the preview, GIF and notes.
4. Don't edit `art/asset-selection.json`, `src/`, `tools/`, `public/assets/` or `docs/tasks.md`: Claude imports, registers and checks them in the game.
5. Add your "start" and "done" lines in `coord/codex-status.md`, commit and push `codex/night-art`.

## After the files arrive (Claude does this)
Claude merges `codex/night-art`, runs `npm run art` into `public/assets/`, registers group N20, and checks the hero in the hub and in a stage with several weapons and hats equipped. The paper-doll code (`heroGearArtFiles` in BootScene) switches a class to the base sheets once all four are present; after that the sword and staff in the old sheets become the looks `wpn_sword_iron` and `wpn_staff_oak` (prompt 30).
