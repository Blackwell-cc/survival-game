# ไอคอนของสวมใส่ ป่าเห็ด · นักรบ · 11 ชิ้น (สำหรับ Codex · งาน N26)

> ชุดงาน N26 จาก 12 ชุดของแคตตาล็อก `docs/06-items-economy.md` ("ชุดเซตและแคตตาล็อกของ") · ใหม่ 11 ชิ้น · วาดใหม่ทับไฟล์เดิม 0 ชิ้น · **เจ้าของอนุมัติสไตล์ N19 แล้ว 2026-12-05** · เริ่มเมื่อแถว N26 ในคิวเป็น "พร้อม" และทำตามลำดับแถวในคิว

## Mushroom Forest · Warrior
**Read `art/prompts/33-gear-icons-style.md` first.** Style, rarity ladder, poses, technical rules, the preview layout and the steps are there and are the same for every batch; this file only lists the items. Each description below is the catalog text: shape and colours, then the set mark after "set:".

## Style (approved N19 anchor)
- **Style anchor:** the owner approved the N19 style test on 2026-12-05. Match `docs/art-previews/n19-item-style-test.png` and its palette notes `docs/art-previews/n19-item-style-test.json` (the drafts are in `art/style-test/n19/`).
- **The owner attaches 6 style reference images in the chat; use them only as style inspiration, never copy shapes.** Never trace them, never commit or push them, and take no names or designs from the class-costume ad of another game.
- **The style in words:** a 1 px cool near-black outline (`#1c1725`) with a second dark tone inside it on the bottom-right; 3–4 tones per material lit from the top-left; a bright 1 px specular line on metal; gems dark → mid → bright with a white shine pixel; saturated accents (ruby, sapphire, violet, emerald, gold) on slightly muted materials; chunky shapes that read at 32 px; weapons at 45° with the head to the top-right. Common pieces stay plain (no gem, glow or sparkle); the ladder in prompt 33 adds gold and a gem at rare, a glowing part and 2–4 sparkles at epic, a full glow, a wrapped effect and 5–8 sparkles at legendary.
- **Special items (rare and up) a little flashier than N19:** on epic and legendary pieces make the glow brighter and the accent colour stronger than on the N19 epic sword, epic ring and legendary staff, with a clear 1 px halo. Keep it moderate: the sparkle counts of the ladder, the shape always readable, everything inside rows and columns 2–29. Rare pieces get crisp gold and a clean gem, no particles.
- **Redraws replace the canonical file:** a "redraw" row is saved under the same filename in `art/incoming/` and replaces the current icon. No second copy under another name.

## Sets in this batch
- **`wolfHide`** ชุดหนังหมาป่า · normal set (common/good) · ป่าเห็ด · set mark: grey wolf fur and plain iron with a tiny purple stitch · 5 pieces here
- **`alphaWarden`** ชุดผู้พิทักษ์จ่าฝูง · **special set** (rare and up) · ป่าเห็ด · set mark: dark-grey and silver plate with gold trim, wolf-head shapes, amber glowing gems and amber sparks · 6 pieces here

## Icons (11)
| # | File | Item | Slot | Look | Set | Description (catalog) | On hero (N21) | Now |
|---|---|---|---|---|---|---|---|---|
| 1 | `icon_gear_sword_fang.png` | Wolf Fang Sword · ดาบเขี้ยวหมาป่า | right hand | common | `wolfHide` | slightly curved iron sword, grip wrapped in grey wolf fur, tip shaped like a fang · set: grey wolf fur and plain iron with a tiny purple stitch | `wpn_sword_fang.png` | new |
| 2 | `icon_gear_shield_hide.png` | Wolfhide Shield · โล่หนังหมาป่า | left hand | common | `wolfHide` | round wooden shield covered in grey wolf hide with metal studs and claw marks · set: grey wolf fur and plain iron with a tiny purple stitch | `off_shield_hide.png` | new |
| 3 | `icon_gear_helm_hide.png` | Wolfhide Helm · หมวกเหล็กหนังหมาป่า | head | common | `wolfHide` | round iron helm with grey wolf fur at the rim and two pointed wolf ears · set: grey wolf fur and plain iron with a tiny purple stitch | `hat_helm_hide.png` | new |
| 4 | `icon_gear_armor_hide.png` | Wolfhide Armor · เกราะหนังหมาป่า | body | common | `wolfHide` | grey-brown leather armour with an iron plate on the chest and a wolf-fur collar · set: grey wolf fur and plain iron with a tiny purple stitch | — | new |
| 5 | `icon_gear_boots_hide.png` | Wolfhide Boots · รองเท้าหนังหมาป่า | feet | common | `wolfHide` | grey fur-lined leather boots with small iron claw tips · set: grey wolf fur and plain iron with a tiny purple stitch | — | new |
| 6 | `icon_gear_sword_alpha.png` | Alpha's Fang Blade · ดาบเขี้ยวจ่าฝูง | right hand | rare | `alphaWarden` | thick silver-grey blade with an amber glow running along the spine, fur-wrapped grip, gold guard · set: dark-grey and silver plate with gold trim, wolf-head shapes, amber glowing gems and amber sparks | `wpn_sword_alpha.png` | new |
| 7 | `icon_gear_shield_alpha.png` | Alpha Warden's Shield · โล่ผู้พิทักษ์จ่าฝูง | left hand | rare | `alphaWarden` | polished silver shield shaped like a wolf head with two glowing amber gem eyes and a gold rim · set: dark-grey and silver plate with gold trim, wolf-head shapes, amber glowing gems and amber sparks | `off_shield_alpha.png` | new |
| 8 | `icon_gear_helm_horned.png` | Horned Helm · หมวกเหล็กมีเขา | head | rare | `alphaWarden` | round steel helmet with two short curved horns and a red plume stub · set: dark-grey and silver plate with gold trim, wolf-head shapes, amber glowing gems and amber sparks | `hat_helm_horned.png` · **differs:** N21: cream horns, thin gold rim · catalog adds the set's dark grey/silver, wolf shapes and amber gem | new · **N19:** start from `art/style-test/n19/styletest_helm_rare.png`, add the set mark |
| 9 | `icon_gear_armor_plate.png` | Plate Armor · เกราะเหล็กแผ่น | body | epic | `alphaWarden` | full steel breastplate with gold trim, shoulder plates and a red sash · set: dark-grey and silver plate with gold trim, wolf-head shapes, amber glowing gems and amber sparks | — | new |
| 10 | `icon_gear_boots_warden.png` | Alpha Warden Boots · รองเท้าผู้พิทักษ์จ่าฝูง | feet | rare | `alphaWarden` | dark-grey armoured boots with gold trim and amber claw tips · set: dark-grey and silver plate with gold trim, wolf-head shapes, amber glowing gems and amber sparks | — | new |
| 11 | `icon_gear_axe_battle.png` | Battle Axe · ขวานศึก | right hand, two-handed | epic | `alphaWarden` | broad double-bladed steel axe on a long wooden haft with a red grip · set: dark-grey and silver plate with gold trim, wolf-head shapes, amber glowing gems and amber sparks | `wpn_axe_battle.png` · **differs:** N21: one crescent head, leather-wrapped haft with brass rivets · catalog: double-bladed, red grip | new |

## Preview
`docs/art-previews/n26-gear-icons-mushroom-warrior.png` and `docs/art-previews/n26-gear-icons-mushroom-warrior.md`, laid out as in prompt 33 (one row per set at ×4 on rarity slots, everything at ×1 and ×2).

## Steps
Follow "Steps for Codex" in prompt 33. Status lines use the code N26. Push every 5–8 icons.

## After the files arrive (Claude does this)
Claude merges, runs `npm run art`, records group N26 in `art/asset-selection.json`, and checks the icons in the bag, the drop pop-up and the reward screen.
