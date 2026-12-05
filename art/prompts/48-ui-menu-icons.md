# N38 ไอคอนเมนู ตั้งค่า และ HUD (สำหรับ Codex)

> เจ้าของสั่ง 2026-12-05: ปุ่มเมนูในเมืองต้องเป็นไอคอนวัตถุมีสีแบบภาพตัวอย่าง ไม่ใช่ไอคอนขาว · แบบหน้าจออยู่ใน `docs/07-ui.md` · ทำพร้อม N37 (กรอบ ปุ่ม) และ N39 (หน้าเลือกตัวละคร หีบ) ได้ คนละไฟล์

## Reference images
The owner attaches 4 pictures in the chat. If you can't see them, open (read only, never copy into the repo):
- `D:\GAME ONLINE\art\references\ref_ui_kit_sheet.webp`: the backpack, anvil, spellbook and pet icons, and the small round menu icons.
- `ref_ui_hud_forest.webp`: the labelled menu buttons bottom-right.
- `ref_ui_hub_island.webp`: colourful object icons around the screen edge.

Use them for the idea only: **each menu button is a small, colourful, shaded object, not a white line icon.** Never copy a shape.

## Style = the approved item icon style (N19)
Same rules as `art/prompts/33-gear-icons-style.md`, section "The style in words":
- 32×32 true grid, upscaled by a whole number;
- 1 px outline `#1c1725` with the inner shadow tone on the bottom-right;
- 3–4 shading tones, light from the top-left, saturated accents;
- all pixels inside rows and columns 2–29;
- transparent background, at most 20 colours;
- no text, letters or numbers.

Match the look of `docs/art-previews/n19-item-style-test.png`. These sit on the indigo menu button from N37 (`#241d38`), so they must read clearly on a dark background: give each a bright main colour. Objects face front or a slight 3/4 turn, centred, chunky and readable at 32 px and at 24 px.

## Files (save to `art/incoming/`)
| # | File | Object |
|---|---|---|
| 1 | `icon_menu_character.png` | Character: a steel knight helmet facing front with a short red plume and a gold sun mark on the brow. |
| 2 | `icon_menu_bag.png` | Bag: a brown leather adventurer's backpack with a flap, a brass buckle and a rolled blanket on top. |
| 3 | `icon_menu_skills.png` | Skills: a closed purple spellbook with gold corners and a glowing gold 4-point star on the cover. |
| 4 | `icon_menu_worldmap.png` | World map: a half-unrolled parchment map with a tiny green land shape, a dotted red path and a small red flag pin. |
| 5 | `icon_menu_quests.png` | Quests: a rolled scroll tied with a red ribbon, and a yellow exclamation-shaped gem hanging on it (a shape, not a letter). |
| 6 | `icon_menu_friends.png` | Friends: two round cute faces side by side, one brown-haired and one blond, cheerful, with a small pink heart between them. |
| 7 | `icon_menu_guild.png` | Guild: a blue pennant banner on a short gold pole with our sun emblem (circle with 8 short rays) on it. |
| 8 | `icon_menu_settings.png` | Settings: a chunky brass cog wheel with a blue gem in the centre. |
| 9 | `icon_menu_mail.png` | Mail: a cream envelope sealed with a red wax seal. |
| 10 | `icon_menu_gift.png` | Events/gift: a small gift box, teal with a gold ribbon and bow. |
| 11 | `icon_menu_wardrobe.png` | Wardrobe (cosmetics, later): a wooden hanger with a small purple cape and a gold star sparkle. |
| 12 | `icon_menu_ranking.png` | Ranking: a gold trophy cup with two handles and a ruby on the front. |
| 13 | `icon_menu_chat.png` | Chat: a round cream speech bubble with three small dots inside. |
| 14 | `icon_set_sound_on.png` | Sound on: a brass horn-shaped speaker with two curved sound waves. |
| 15 | `icon_set_sound_off.png` | Sound off: the same speaker, no waves, a small red cross mark beside it. |
| 16 | `icon_set_music.png` | Music: two joined gold eighth notes. |
| 17 | `icon_set_graphics.png` | Graphics: a small landscape painting (green hills, blue sky, sun) in a gold frame. |
| 18 | `icon_set_language.png` | Language: a small blue-and-green globe on a gold stand. |
| 19 | `icon_set_gameplay.png` | Gameplay: a rounded game controller, indigo body with coloured buttons. |
| 20 | `icon_set_account.png` | Account: a gold key with a round bow holding a small ruby. |
| 21 | `icon_set_logout.png` | Sign out: a wooden arched door, half open, with a green arrow pointing out. |
| 22 | `icon_set_fullscreen.png` | Full screen: four small brass corner brackets pointing outward around an empty square. |
| 23 | `icon_hud_hp.png` | HP: a glossy red heart with a white shine pixel. |
| 24 | `icon_hud_exp.png` | EXP: a glowing gold 5-point star with a soft 1 px halo. |
| 25 | `icon_hud_power.png` | Power: two crossed swords, steel blades with gold hilts. |
| 26 | `icon_lock.png` | Lock (for locked skills): a small brass padlock. |

## Preview and checks
- Preview `docs/art-previews/n38-ui-menu-icons.png`. Show every icon:
  - at 1× and 3× on the dark menu colour `#241d38`;
  - once more at 1× on parchment `#fbf3e2`;
  - the 8 dock icons (#1–8) in a 2×4 grid at 2× with a small light bar under each where the label goes.
- Add `n38-ui-menu-icons.md` and `.json` (colour counts, bounds).
- `npm run art -- --out=<scratch folder> art/incoming/<file>` for every file: must report a 32×32 grid.
- Don't edit `public/assets/`, `tools/`, `src/` or `docs/tasks.md`. Don't use stock icon packs or anything traced from the references.

## หลังได้ภาพ (Claude ทำ)
ใส่ไอคอนในปุ่มเมนูขวาล่าง ปุ่มกลมด้านข้าง หน้าตั้งค่า (หัวแต่ละแท็บ) และกรอบผู้เล่น (หัวใจ ดาว ค่าพลัง) · ไอคอนกุญแจใช้กับสกิลที่ยังไม่ปลดล็อก
