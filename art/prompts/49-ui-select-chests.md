# N39 หน้าเลือกตัวละคร + หีบรางวัล 5 ระดับ (สำหรับ Codex)

> เจ้าของสั่ง 2026-12-05: ก่อนขึ้นเว็บจริง หน้าล็อกอินและหน้าเลือกตัวละครต้องดูเสร็จสมบูรณ์ · แบบหน้าจออยู่ใน `docs/07-ui.md` หัวข้อ "หน้าล็อกอินและเลือกตัวละคร" และ "หีบรางวัล" · ทำพร้อม N37 (กรอบ ปุ่ม) และ N38 (ไอคอน) ได้ คนละไฟล์

## Reference images
The owner attaches 4 pictures in the chat. If you can't see them, open (read only, never copy into the repo):
- `D:\GAME ONLINE\art\references\ref_ui_chests.webp`: chests whose material and colour show their tier.
- `ref_ui_kit_sheet.webp`: the "Character Card" panel and the overall finish.

Use them for the idea and the level of finish only; never copy a shape.

## Style
- Pixel art on a true grid, upscaled by a whole number (`npm run art` checks `ui_` files).
- 1 px outline `#1c1725` with the inner shadow on the bottom-right.
- 3–4 shading tones, light from the top-left.
- At most 16 colours for frames and 24 for chests.
- Alpha 0/255 only, transparent background.
- No text, letters or numbers.

Frames continue the X9 colours: indigo `#241d38`, brass `#ffd166`/`#b8862a`, parchment `#fbf3e2`, wood `#6b4426`. Chests follow the item rarity ladder in `docs/01-art-bible.md` (plain common → gold and gems on rare → glow and sparkles on epic → strong glow and an aura on legendary).

## Files (save to `art/incoming/`)
| # | File | Grid → upscale | Slice | Description |
|---|---|---|---|---|
| 1 | `ui_select_pedestal.png` | 96×32 → ×8 | none | The round stone dais the chosen hero stands on (seen from a slight top-down angle, an ellipse). Grey-blue cut stone with a brass inlay ring and our sun emblem (circle with 8 short rays) set in the top face, a soft gold rim light. The hero's feet go at the centre of the top face. |
| 2 | `ui_select_card.png` | 48×24 → ×16 | corners 8 | Character slot card on the select screen: parchment face, wooden edge with brass corners. The game puts the class emblem, name and level inside. |
| 3 | `ui_select_card_on.png` | 48×24 → ×16 | corners 8 | The selected card: same as #2 with a bright gold double edge and a small gem in each corner. |
| 4 | `ui_select_card_empty.png` | 48×24 → ×16 | corners 8 | An empty slot: a dashed brass outline on a flat dark centre `#1a1526`. Keep the centre flat: the game puts the plus sign (#5) on top. |
| 5 | `ui_plus.png` | 12×12 → ×32 | none | A chunky brass plus sign (used on #4 and "create character" buttons). |
| 6–15 | `ui_chest_<tier>_closed.png` and `ui_chest_<tier>_open.png` for tier = `common`, `good`, `rare`, `epic`, `legendary` | 40×40 → ×16 | none | Reward chests, a 3/4 view facing slightly left, all the same size and position so they swap cleanly. **Closed:** see the tier list below. **Open:** the same chest with the lid tipped back, and a glow inside in the tier colour (a few light rays and 2–4 sparkles above the box, epic and legendary more). |

Chest tiers (colour = the game's slot colours, so players learn them):
- `common`: plain oak with iron bands and an iron lock; grey-brown, no gems, no glow.
- `good`: oak with **green** cloth trim and bronze bands; still no glow.
- `rare`: **blue** steel-plated chest with silver corners and one sapphire on the lock.
- `epic`: **purple** crystal-panelled chest with gold corners, a glowing violet gem lock, 2–3 sparkles around it.
- `legendary`: **gold** chest with ruby inlays and our sun emblem on the lid, a warm glow outline and 5–8 sparkles, the richest of the set.

## Preview and checks
- `docs/art-previews/n39-ui-select-chests.png` holds:
  - a 1280×720 mockup of the character select screen, over `public/assets/ui_title_bg.png` scaled to fill:
    - 3 cards on the left (one selected, one normal, one empty with the plus);
    - the pedestal in the centre with the existing hero sprite `public/assets/hero_mage_default_idle_2f.png` (first 64 px frame) standing on it at ×3;
    - an empty dark panel on the right;
    - light bars where text goes, and the existing `ui_button_primary.png` as the big start button bottom-right;
  - under the mockup, all 10 chests in a row at 1× and 3× on the dark colour `#241d38`, each on its slot (`public/assets/ui_item_slot_<tier>.png`).
- Add `n39-ui-select-chests.md` and `.json` (slice values, colour counts).
- `npm run art -- --out=<scratch folder> art/incoming/<file>` for every file: must report an exact grid.
- Draw with a script in `art/source/49-ui-select-chests.mjs` (`image_gen` may help you design first; final files are true pixels).
- Don't edit `public/assets/`, `tools/`, `src/` or `docs/tasks.md`. Don't use stock art or anything traced from the references.

## หลังได้ภาพ (Claude ทำ)
แต่งหน้าเลือกตัวละครและหน้าสร้างตัวละครด้วยการ์ดและแท่นหิน · หน้าสรุปผลด่านโชว์หีบตามของที่ดีที่สุดที่ได้ แล้วเล่นแอนิเมชันเปิดหีบพร้อมแสงสีตามระดับ · บอสดรอปหีบในด่าน
