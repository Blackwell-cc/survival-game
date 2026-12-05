# ไอคอนวัตถุดิบ เหรียญ และของดรอปในด่าน สไตล์ใหม่ 16 ชิ้น (สำหรับ Codex · งาน N36)

> ชุดสุดท้ายของงานไอคอนสไตล์ใหม่ ต่อจาก N24–N35 · **วาดใหม่ทับไฟล์เดิมทั้ง 16 ชิ้น** ชื่อไฟล์เดิม เกมโหลดเองไม่ต้องแก้โค้ด · เจ้าของอนุมัติสไตล์ N19 แล้ว 2026-12-05 · เริ่มเมื่อแถว N36 ในคิวเป็น "พร้อม"

## Read first
**`art/prompts/33-gear-icons-style.md`** holds the style, the rarity ladder, the technical rules, the preview layout and the steps. They are the same here. This file only lists the items.

## Style (approved N19 anchor)
- **Style anchor:** the owner approved the N19 style test on 2026-12-05. Match `docs/art-previews/n19-item-style-test.png` and its palette notes `docs/art-previews/n19-item-style-test.json`. The N19 green jelly (`art/style-test/n19/styletest_mat_common.png`) is the model for every material here.
- **The owner attaches 6 style reference images in the chat; use them only as style inspiration, never copy shapes.** Never trace them, never commit or push them.
- **The style in words:** a 1 px cool near-black outline (`#1c1725`) with a second dark tone inside it on the bottom-right; 3–4 tones per material lit from the top-left; a bright 1 px specular line on metal; gems dark → mid → bright with a white shine pixel; saturated accents on slightly muted materials; chunky shapes that read at 32 px. Materials face the viewer at a slight three-quarter angle, centred.
- **Special items (rare and up) a little flashier than N19:** the two boss materials (epic) get a brighter glow and stronger colour than the N19 epic ring, with a clear 1 px halo and 2–4 sparkles. Keep it moderate. Rare pieces get a crisp gem, no particles.
- **Redraws replace the canonical file:** every row here already exists in `public/assets/`. Save the new version under the same filename in `art/incoming/`; it replaces the current icon. Keep the same object so players recognise it.

## Small sizes
The coin is shown at 16 px in the hub's top bar and these icons at 24 px in the bag's material chips; the four in-run items also lie on the ground during a run. Keep silhouettes extra chunky and the main colour obvious, so each still reads when shrunk to half size. Check every icon at ×0.5 in the preview.

## Icons (16, all redraws)
| # | File | Item | Look | Description (keep the current object) | Now |
|---|---|---|---|---|---|
| 1 | `icon_mat_jelly_green.png` | Green Slime Jelly · เจลลี่สไลม์เขียว | common | A wobbly blob of translucent-looking green slime jelly, lighter inner core, white shine top-left, darker underside, one tiny bubble. | redraw · **N19:** start from `art/style-test/n19/styletest_mat_common.png` (approved; keep it unless something is off-spec) |
| 2 | `icon_mat_jelly_purple.png` | Poison Slime Jelly · เจลลี่สไลม์พิษ | common | The same blob shape as #1 in purple poison jelly with a green underside and one small green bubble rising, so the two jellies read as a pair. | redraw |
| 3 | `icon_mat_wolf_pelt.png` | Wolf Pelt · หนังหมาป่า | common | A rolled grey wolf pelt tied with brown string, soft fur tufts at the ends. | redraw |
| 4 | `icon_mat_bandit_badge.png` | Bandit Badge · เหรียญตราโจร | common | A round bronze badge with a simple mask shape stamped on it and a short red cloth ribbon. | redraw |
| 5 | `icon_mat_wagon_part.png` | Wagon Wheel · ล้อเกวียน | common | A small wooden cart wheel with an iron rim and spokes, at a slight angle. | redraw |
| 6 | `icon_mat_mushroom_cap.png` | Mushroom Cap · หมวกเห็ด | common | A small red mushroom cap with white spots, cut from its stem, slightly squishy. | redraw |
| 7 | `icon_mat_bat_wing.png` | Bat Wing · ปีกค้างคาว | common | A single small purple bat wing, soft and leathery, folded a little. Cute, not creepy. | redraw |
| 8 | `icon_mat_enhance_stone.png` | Enhance Stone · หินตีบวก | rare | A rough chunk of grey ore with bright pale-blue crystal veins and one clean faceted blue crystal on top. Valuable-looking but no particles. | redraw |
| 9 | `icon_mat_crown_shard.png` | Slime King Crown Shard · เศษมงกุฎราชาสไลม์ | epic | **Keep the current design chosen by the owner:** a broken piece of the Slime King's gold crown with a single remaining point and one red gem. Add a glow to the gem with a 1 px halo and 2–3 sparkles. It must not read as a whole crown. | redraw |
| 10 | `icon_mat_queen_spore.png` | Queen's Spore Crystal · ผลึกสปอร์ราชินี | epic | A glowing teal spore crystal shaped like a tiny mushroom, a small gold crown-shaped rim at its base, a 1 px halo and 3–4 spore light dots. | redraw |
| 11 | `icon_coin.png` | Coin · เหรียญ | common | One round gold coin stamped with our 8-ray sun, bright highlight top-left, a darker gold rim. No sparkle (it is the everyday currency). | redraw |
| 12 | `icon_coin_pile.png` | Coin pile | common | A small pile of four or five coins like #11, one standing on its edge. | redraw |
| 13 | `icon_item_potion.png` | Potion · ยา (in-run pickup and bag) | common | A round glass flask of bright red liquid, a cork stopper, a white glass highlight. The red is its natural colour, not a rarity glow. | redraw |
| 14 | `icon_item_bomb.png` | Bomb · ระเบิด (in-run pickup) | common | A round dark-blue cartoon bomb with a short lit fuse and a small yellow spark at the tip (the spark is part of the object). | redraw |
| 15 | `icon_item_big_gem.png` | Big gem · เพชรก้อนใหญ่ (in-run pickup) | rare | A large faceted cyan-blue crystal gem, bright white shine pixel, no particles. | redraw |
| 16 | `icon_item_bread.png` | Bread · ขนมปัง (in-run pickup) | common | A small golden-brown loaf with a light crust highlight and a score line on top. | redraw |

`icon_mat_slime_gel.png` is not in this batch: the game doesn't use it.

## Preview
`docs/art-previews/n36-material-drop-icons.png` on `#24202c`:
1. Old → new at ×4 for all 16, each on its rarity slot.
2. All 16 at ×1 and ×2 on their slots, plus a row at ×0.5 (nearest-neighbour) for the small sizes.
3. The four in-run items (#13–#16) and the coin also on the meadow ground colour `#7aa05a` at ×2, without a slot.

And `docs/art-previews/n36-material-drop-icons.md` with the colour count per icon and any rule you bent.

## Steps
Follow "Steps for Codex" in prompt 33. Status lines use the code N36.

## After the files arrive (Claude does this)
Claude merges, runs `npm run art`, records the new revisions in `art/asset-selection.json`, and checks the bag, the merchant, the reward screen, the hub coin counter and a run with pickups.
