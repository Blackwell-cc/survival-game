# ไอคอนของสวมใส่ ทุ่งหญ้า · นักรบ (+ ของบอส 2 ชิ้น) · 14 ชิ้น (สำหรับ Codex · งาน N24)

> ชุดงาน N24 จาก 12 ชุดของแคตตาล็อก `docs/06-items-economy.md` ("ชุดเซตและแคตตาล็อกของ") · ใหม่ 3 ชิ้น · วาดใหม่ทับไฟล์เดิม 11 ชิ้น · **เจ้าของอนุมัติสไตล์ N19 แล้ว 2026-12-05** · เริ่มเมื่อแถว N24 ในคิวเป็น "พร้อม" และทำตามลำดับแถวในคิว

## Dawn Meadow · Warrior, plus two boss drops
**Read `art/prompts/33-gear-icons-style.md` first.** Style, rarity ladder, poses, technical rules, the preview layout and the steps are there and are the same for every batch; this file only lists the items. Each description below is the catalog text: shape and colours, then the set mark after "set:".

## Style (approved N19 anchor)
- **Style anchor:** the owner approved the N19 style test on 2026-12-05. Match `docs/art-previews/n19-item-style-test.png` and its palette notes `docs/art-previews/n19-item-style-test.json` (the drafts are in `art/style-test/n19/`).
- **The owner attaches 6 style reference images in the chat; use them only as style inspiration, never copy shapes.** Never trace them, never commit or push them, and take no names or designs from the class-costume ad of another game.
- **The style in words:** a 1 px cool near-black outline (`#1c1725`) with a second dark tone inside it on the bottom-right; 3–4 tones per material lit from the top-left; a bright 1 px specular line on metal; gems dark → mid → bright with a white shine pixel; saturated accents (ruby, sapphire, violet, emerald, gold) on slightly muted materials; chunky shapes that read at 32 px; weapons at 45° with the head to the top-right. Common pieces stay plain (no gem, glow or sparkle); the ladder in prompt 33 adds gold and a gem at rare, a glowing part and 2–4 sparkles at epic, a full glow, a wrapped effect and 5–8 sparkles at legendary.
- **Special items (rare and up) a little flashier than N19:** on epic and legendary pieces make the glow brighter and the accent colour stronger than on the N19 epic sword, epic ring and legendary staff, with a clear 1 px halo. Keep it moderate: the sparkle counts of the ladder, the shape always readable, everything inside rows and columns 2–29. Rare pieces get crisp gold and a clean gem, no particles.
- **Redraws replace the canonical file:** a "redraw" row is saved under the same filename in `art/incoming/` and replaces the current icon. No second copy under another name.

## Sets in this batch
- **`ironRecruit`** ชุดเหล็กพลทหารใหม่ · normal set (common/good) · ทุ่งหญ้า · set mark: plain grey iron with a thin green stripe on the leather parts · 6 pieces here
- **`caravanGuard`** ชุดหัวหน้ายามกองเกวียน · **special set** (rare and up) · ทุ่งหญ้า · set mark: polished steel with gold trim, a yellow plume and tabard, a round sun gem with a wagon-wheel badge, faint warm sparkles · 6 pieces here
- **Boss and stage pieces** (`swordSlime`, `clubChief`): boss and stage singles that belong to no set, so no set mark. Draw each from its own description; they are trophies from bosses and special stages, so give them a clear trophy feel within their rarity.

## Icons (14)
| # | File | Item | Slot | Look | Set | Description (catalog) | On hero (N21) | Now |
|---|---|---|---|---|---|---|---|---|
| 1 | `icon_gear_sword_iron.png` | Iron Sword · ดาบเหล็ก | right hand | common | `ironRecruit` | plain iron short sword, brown leather grip, round pommel · set: plain grey iron with a thin green stripe on the leather parts | `wpn_sword_iron.png` · **differs:** N21 keeps the small gold guard of the Warrior's current sword; keep it (the only accent) | redraw (same name) · **N19:** start from `art/style-test/n19/styletest_sword_common.png`, add the set mark |
| 2 | `icon_gear_shield_wood.png` | Wooden Shield · โล่ไม้ | left hand | common | `ironRecruit` | round wooden shield with an iron rim and centre boss · set: plain grey iron with a thin green stripe on the leather parts | `off_shield_wood.png` · **differs:** N21: red face, silver rim, gold sun, as in the Warrior's current sheets · catalog: wooden face, iron rim | redraw (same name) |
| 3 | `icon_gear_helm_iron.png` | Iron Helm · หมวกเหล็ก | head | common | `ironRecruit` | round grey iron helmet with a short nose guard · set: plain grey iron with a thin green stripe on the leather parts | `hat_helm_iron.png` | redraw (same name) |
| 4 | `icon_gear_armor_iron.png` | Iron Armor · เกราะเหล็ก | body | common | `ironRecruit` | grey iron breastplate with leather straps · set: plain grey iron with a thin green stripe on the leather parts | — | redraw (same name) · **N19:** start from `art/style-test/n19/styletest_armor_common.png`, add the set mark |
| 5 | `icon_gear_boots_iron.png` | Iron Boots · รองเท้าเหล็ก | feet | common | `ironRecruit` | grey iron-capped boots · set: plain grey iron with a thin green stripe on the leather parts | — | redraw (same name) |
| 6 | `icon_gear_greatsword_iron.png` | Iron Greatsword · ดาบใหญ่เหล็ก | right hand, two-handed | common | `ironRecruit` | two-handed plain iron greatsword, wide blade, long grip · set: plain grey iron with a thin green stripe on the leather parts | `wpn_greatsword_iron.png` | redraw (same name) |
| 7 | `icon_gear_sword_knight.png` | Knight Sword · ดาบอัศวิน | right hand | rare | `caravanGuard` | straight steel sword with a gold crossguard and a blue-wrapped grip · set: polished steel with gold trim, a yellow plume and tabard, a round sun gem with a wagon-wheel badge, faint warm sparkles | `wpn_sword_knight.png` | new |
| 8 | `icon_gear_shield_tower.png` | Tower Shield · โล่หอคอย | left hand | rare | `caravanGuard` | tall rectangular steel shield with a gold rim and a blue cross-band · set: polished steel with gold trim, a yellow plume and tabard, a round sun gem with a wagon-wheel badge, faint warm sparkles | `off_shield_tower.png` | new |
| 9 | `icon_gear_helm_caravan.png` | Caravan Guard Helm · หมวกองครักษ์เกวียน | head | rare | `caravanGuard` | steel guard helmet with a short yellow plume and a wagon-wheel badge · set: polished steel with gold trim, a yellow plume and tabard, a round sun gem with a wagon-wheel badge, faint warm sparkles | `hat_helm_caravan.png` · **differs:** N21: bronze-brown helmet with a blue band · catalog: steel, yellow plume, wagon-wheel badge | redraw (same name) |
| 10 | `icon_gear_armor_caravan.png` | Caravan Guard Armor · เกราะองครักษ์เกวียน | body | epic | `caravanGuard` | steel guard armour with a yellow tabard and a wagon-wheel badge · set: polished steel with gold trim, a yellow plume and tabard, a round sun gem with a wagon-wheel badge, faint warm sparkles | — | redraw (same name) |
| 11 | `icon_gear_boots_caravan.png` | Caravan Guard Boots · รองเท้าองครักษ์เกวียน | feet | rare | `caravanGuard` | steel-capped boots with yellow cuffs · set: polished steel with gold trim, a yellow plume and tabard, a round sun gem with a wagon-wheel badge, faint warm sparkles | — | redraw (same name) |
| 12 | `icon_gear_greatsword_sun.png` | Sun Greatsword · ดาบใหญ่อาทิตย์ | right hand, two-handed | legendary | `caravanGuard` | golden greatsword with a sun emblem on the guard and a faint warm glow · set: polished steel with gold trim, a yellow plume and tabard, a round sun gem with a wagon-wheel badge, faint warm sparkles | `wpn_greatsword_sun.png` | new |
| 13 | `icon_gear_sword_slime.png` | King Slime's Jelly Sword · ดาบเจลลี่ราชาสไลม์ | right hand | rare | — (boss/stage single) | jelly-green sword with slime drips | `wpn_sword_slime.png` | redraw (same name) |
| 14 | `icon_gear_club_chief.png` | Bandit Chief's Club · กระบองหัวหน้าโจร | right hand, two-handed | rare | — (boss/stage single) | heavy spiked wooden club wrapped with red cloth | `wpn_club_chief.png` · **differs:** N21: round iron studs instead of spikes (all ages); follow N21 | redraw (same name) |

## Preview
`docs/art-previews/n24-gear-icons-meadow-warrior.png` and `docs/art-previews/n24-gear-icons-meadow-warrior.md`, laid out as in prompt 33 (one row per set at ×4 on rarity slots, old → new for the 11 redrawn icons, everything at ×1 and ×2).

## Steps
Follow "Steps for Codex" in prompt 33. Status lines use the code N24. Push every 5–8 icons.

## After the files arrive (Claude does this)
Claude merges, runs `npm run art`, records group N24 in `art/asset-selection.json` (the redrawn icons keep their names and get a new revision), and checks the icons in the bag, the drop pop-up and the reward screen.
