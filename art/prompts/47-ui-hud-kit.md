# N37 ชุด UI รอบใหม่: HUD ในเมือง หน้าต่าง และปุ่มตั้งค่า (สำหรับ Codex)

> เจ้าของสั่ง 2026-12-05: UI ยังไม่ดูเป็นมืออาชีพ อยากได้แบบภาพตัวอย่าง · แบบหน้าจอทั้งหมดอยู่ใน `docs/07-ui.md` (อ่านก่อน) · งานนี้คือชิ้นส่วนกรอบ แผง แถบ ปุ่ม และภาพจำลองหน้าจอ 2 ภาพ ไอคอนอยู่ใน N38 (prompt 48) หน้าเลือกตัวละครและหีบอยู่ใน N39 (prompt 49) ทำพร้อมกันได้ คนละไฟล์

## Reference images
The owner attaches 4 pictures in the chat. If you can't see them, open (read only, never copy into the repo):
`D:\GAME ONLINE\art\references\ref_ui_hud_forest.webp`, `ref_ui_kit_sheet.webp`, `ref_ui_hub_island.webp`, `ref_ui_chests.webp`.
They are other people's art: use them for **layout, level of detail and the "finished game" feel** only. Never trace or copy a shape, never put them in the repo. Everything you need is written below too.

What the owner likes in them:
- `ref_ui_hud_forest`: the town HUD. Round portrait + name + bars top-left, round minimap top-right, a skill tray at the bottom, a 2×3 block of square menu buttons bottom-right (each a coloured object icon with a label under it), a chat box bottom-left. Dark panels with thin gold trim.
- `ref_ui_kit_sheet`: the finish of the pieces. Double bevels, small rivets and gems at the corners, a wooden title plaque on each window, clean cream insides.

## Style (same family as X9, one step richer)
- Crisp pixel art on a grid, upscaled by a whole number (`npm run art` checks `ui_` files). No anti-aliasing, no soft gradients, no noisy dithering. At most 16 colours per file. **No text, letters or numbers anywhere** (the game writes its own text in Thai and English).
- Materials and colours continue the X9 kit (`art/incoming/ui_panel_dark.png`, `ui_panel_parchment.png`, `ui_button_primary.png`), so old and new pieces sit together:
  - indigo-plum panel `#241d38` (darker inset `#1a1526`);
  - brass-gold trim `#ffd166`, shade `#b8862a`, deep `#7a5418`;
  - cream parchment `#fbf3e2`;
  - warm wood `#6b4426`;
  - HP red `#e04a4a`, EXP gold `#ffc93c`, MP blue `#4aa8ff`, on/ok green `#5ad16a`.
- One step richer than X9: a two-step bevel (light top-left edge, dark bottom-right edge), a 1 px dark inner line inside every frame, small rivets or tiny gems only at the corners, a darker inset where content sits.
- 9-slice rules: corners keep their size and hold all the ornaments. Each edge is plain or evenly repeating along its whole length. The centre is one flat colour (or fully transparent where the row says so). Nothing in the middle of an edge.
- Transparent background around every piece, alpha 0 or 255 only. No outer drop shadow.

## Files (save to `art/incoming/`)
| # | File | Grid → upscale | Slice | Description |
|---|---|---|---|---|
| 1 | `ui_hud_portrait.png` | 40×40 → ×16 | none | Round portrait frame for the player's face. A 3 px brass ring with a 1 px dark inner line, 4 tiny gems at top/bottom/left/right (ruby top). **Transparent circle inside (about 30 px across)**, the game puts the hero's head behind it. A small empty socket ring at the bottom-left where the level badge sits. |
| 2 | `ui_hud_level.png` | 16×16 → ×32 | none | Level badge: a small hexagon/shield shape, ruby-red face with a brass rim. Flat centre for a 1–2 digit number the game writes. |
| 3 | `ui_hud_plate.png` | 48×24 → ×16 | corners 8 | The plate behind the name and bars, to the right of the portrait. Indigo panel, brass edge, slightly darker inset centre. The left edge is plain (the portrait overlaps it). |
| 4 | `ui_bar_fill_hp.png` | 8×6 → ×32 | stretch horizontally | HP bar fill: red. Top row a light highlight, bottom row a darker shade, the middle rows flat. |
| 5 | `ui_bar_fill_exp.png` | 8×6 → ×32 | stretch horizontally | EXP bar fill: gold, built like #4. |
| 6 | `ui_bar_fill_mp.png` | 8×6 → ×32 | stretch horizontally | Blue fill, built like #4 (shields and charge meters later). |
| 7 | `ui_bar_track.png` | 32×8 → ×24 | ends 4 (3-slice) | The empty bar the fills sit in: a dark sunken track with a 1 px brass rim and rounded ends. Inside is flat `#1a1526`. |
| 8 | `ui_skillbar.png` | 64×32 → ×12 | corners 10 | The tray behind the skill slots at the bottom centre. A long dark-wood and indigo plank with brass caps and a rivet at each end. The game stretches it to 6–8 slots wide. |
| 9 | `ui_menu_btn.png` | 32×32 → ×24 | corners 8 | Square menu button for the bottom-right dock (icon in the upper part, label under it). Indigo face, raised brass bevel, a gem dot in the top corners. |
| 10 | `ui_menu_btn_hover.png` | 32×32 → ×24 | corners 8 | Same as #9, the brass brighter and the face one step lighter. |
| 11 | `ui_menu_btn_pressed.png` | 32×32 → ×24 | corners 8 | Same as #9 pushed in: the bevel flipped (dark top-left, light bottom-right), the face one step darker. |
| 12 | `ui_minimap_frame.png` | 64×64 → ×12 | none | Round ornate minimap frame: a thick brass ring with 8 small rivets and a little compass star at the top. **Transparent circle inside.** No letters (no "N"). |
| 13 | `ui_pill.png` | 32×12 → ×24 | ends 6 (3-slice) | Currency pill: a dark rounded bar with a brass rim. The game puts the coin icon on the left and the number inside. |
| 14 | `ui_chat_panel.png` | 32×32 → ×24 | corners 8 | Chat box frame for the bottom-left: thin brass corners, a plain thin edge, flat `#1a1526` centre (the game draws it a little see-through). |
| 15 | `ui_window_header.png` | 96×24 → ×8 | ends 24 (3-slice) | Title plaque at the top of every window (like the wooden "Inventory" plaque in the reference): wood with a brass rim, curled scroll ends. The middle is plain so the game can stretch it for the title text. |
| 16 | `ui_round_btn.png` | 24×24 → ×32 | none | Small round side button (mail, gift): brass ring, indigo centre. The game puts a 16 px icon inside. |
| 17 | `ui_toggle_off.png` | 24×12 → ×32 | none | Settings switch, off: grey-indigo track, the brass knob on the left. |
| 18 | `ui_toggle_on.png` | 24×12 → ×32 | none | Settings switch, on: green track, the brass knob on the right. |
| 19 | `ui_slider_track.png` | 32×8 → ×24 | ends 4 (3-slice) | Volume slider track: a thin dark groove with a brass rim (the game fills it with `ui_bar_fill_exp`). |
| 20 | `ui_slider_knob.png` | 12×14 → ×32 | none | Slider knob: a brass gem-shaped handle. |
| 21 | `ui_check_off.png` | 12×12 → ×32 | none | Checkbox, empty: a small indigo square with a brass rim. |
| 22 | `ui_check_on.png` | 12×12 → ×32 | none | Checkbox, ticked: the same with a bold green tick. |
| 23 | `ui_button_danger.png` | 48×16 → ×16 | corners 6 | Red button (sign out, delete) built exactly like `ui_button_primary.png` (same size, bevel and slice), ruby red instead of gold. |
| 24 | `ui_button_danger_pressed.png` | 48×16 → ×16 | corners 6 | #23 pressed, built like `ui_button_primary_pressed.png`. |
| 25 | `ui_tab.png` | (same as now) | (same) | **Redo of the existing file**, same size and slice, restyled to match the new window header. Replace the file; don't keep the old one under another name. |
| 26 | `ui_tab_active.png` | (same as now) | (same) | **Redo** like #25, the active tab joins the window body. |

## Mockups (the most important part for the owner)
Build two 1280×720 pictures from the real pieces above, drawn at ×2 or ×3. Use the existing icons in `public/assets/` as placeholders: `icon_coin`, the `icon_skill_*` icons, the class emblems `ui_class_*`. For text, draw small light bars where words would go, not letters. Don't make icons yourself; N38 makes those. Codex N38 makes the menu icons at the same time: if its files are already on GitHub, use them; if not, leave the menu buttons empty.
1. `docs/art-previews/n37-mockup-hub.png`: the town screen. Use `docs/art-previews/hub-village.png` as the background, scaled and cropped to fill 1280×720. Lay the HUD out exactly as the table "หน้าจอในเมือง (HUD)" in `docs/07-ui.md` says:
   - portrait, plate and HP/EXP bars top-left;
   - coin pill and round minimap top-right;
   - skill tray with 6 slots (`ui_slot_skill.png`) bottom centre;
   - the 2×4 menu dock bottom-right;
   - chat box bottom-left.
2. `docs/art-previews/n37-mockup-settings.png`: the settings window over the darkened town screen. Show:
   - the window (`ui_panel_parchment` or `ui_panel_dark`) with the header plaque on top;
   - 4 tabs (one active);
   - a row with a toggle, a row with a slider, a row with checkboxes;
   - a gold "done" button and a red "sign out" button at the bottom.
3. Also a pieces sheet `docs/art-previews/n37-ui-hud-kit.png` with every piece, the stretchable ones drawn at 2–3 different sizes, on the grass colour `#4a8c3a`. Add `n37-ui-hud-kit.md` and `.json` with the slice values per file, like `x9-ui-kit.md/.json`.

## Checks
- `npm run art -- --out=<scratch folder> art/incoming/<file>` for every file: it must report an exact grid.
- Colour count ≤ 16 per file, alpha only 0/255, no text.
- Draw with a script in `art/source/47-ui-hud-kit.mjs` like `art/source/09-ui-kit.mjs`, so a redo is easy. `image_gen` may help you design first, but the final files are true pixels on the grid.
- Don't edit `public/assets/`, `tools/`, `src/` or `docs/tasks.md`. Don't use stock UI packs, fonts, or anything traced from the references.

## หลังได้ภาพ (Claude ทำ)
แต่งหน้าจอในเมือง หน้าตั้งค่า และหน้าต่างทุกหน้าตาม `docs/07-ui.md` ด้วยชิ้นส่วนเหล่านี้ (CSS border-image แบบ pixelated) · เจ้าของดูภาพจำลองแล้วสั่งแก้ได้ก่อนนำเข้า
