# ไอคอนของสวมใส่ ป่าเห็ด · นักธนู (เตรียมไว้) · 11 ชิ้น (สำหรับ Codex · งาน N33)

> ชุดงาน N33 จาก 12 ชุดของแคตตาล็อก `docs/06-items-economy.md` ("ชุดเซตและแคตตาล็อกของ") · ใหม่ 11 ชิ้น · วาดใหม่ทับไฟล์เดิม 0 ชิ้น · **ยังห้ามเริ่มจนแถว N33 ในคิวเป็น "พร้อม"** (รอเจ้าของอนุมัติสไตล์ N19)

## Mushroom Forest · Archer (prep)
**Read `art/prompts/33-gear-icons-style.md` first.** Style, rarity ladder, poses, technical rules, the preview layout and the steps are there and are the same for every batch; this file only lists the items. Each description below is the catalog text: shape and colours, then the set mark after "set:".

## Sets in this batch
- **`mossTracker`** ชุดนักตามรอยมอส · normal set (common/good) · ป่าเห็ด · set mark: grey-green leather and moss patches, dark laces · 5 pieces here
- **`moonbow`** ชุดนักธนูแสงจันทร์ · **special set** (rare and up) · ป่าเห็ด · set mark: dark-blue leather with silver crescent trim, a pale-blue glow and floating spores · 6 pieces here

## Icons (11)
| # | File | Item | Slot | Look | Set | Description (catalog) | On hero (N21) | Now |
|---|---|---|---|---|---|---|---|---|
| 1 | `icon_gear_bow_moss.png` | Moss Shortbow · ธนูสั้นมอส | right hand | common | `mossTracker` | short wooden bow wrapped with green moss, plain brown string · set: grey-green leather and moss patches, dark laces | — | new |
| 2 | `icon_gear_quiver_moss.png` | Moss Quiver · กระบอกธนูมอส | left hand | common | `mossTracker` | brown leather quiver covered with moss patches, three grey-feathered arrows · set: grey-green leather and moss patches, dark laces | — | new |
| 3 | `icon_gear_hood_moss.png` | Moss Hood · ฮู้ดมอส | head | common | `mossTracker` | olive-green hood with moss growing along the edge · set: grey-green leather and moss patches, dark laces | — | new |
| 4 | `icon_gear_cloak_forest.png` | Forest Cloak · ผ้าคลุมป่า | body | common | `mossTracker` | green hooded cloak with a leaf-shaped clasp and a tattered hem · set: grey-green leather and moss patches, dark laces | — | new |
| 5 | `icon_gear_boots_tracker.png` | Tracker Boots · รองเท้านักตามรอย | feet | common | `mossTracker` | soft grey-green leather boots with dark laces and mud splashes · set: grey-green leather and moss patches, dark laces | — | new |
| 6 | `icon_gear_bow_moon.png` | Moonlit Bow · ธนูแสงจันทร์ | right hand | rare | `moonbow` | silver-white bow with a crescent-moon curve, gold trim and a faint pale-blue glow along the limbs · set: dark-blue leather with silver crescent trim, a pale-blue glow and floating spores | — | new |
| 7 | `icon_gear_quiver_moon.png` | Moonlit Quiver · กระบอกธนูแสงจันทร์ | left hand | rare | `moonbow` | dark-blue quiver with silver crescent decoration and glowing pale-blue arrow tips · set: dark-blue leather with silver crescent trim, a pale-blue glow and floating spores | — | new |
| 8 | `icon_gear_hat_moon.png` | Moonlit Hat · หมวกแสงจันทร์ | head | rare | `moonbow` | soft dark-blue hat with a silver crescent brooch, a white feather and a small cyan glow · set: dark-blue leather with silver crescent trim, a pale-blue glow and floating spores | — | new |
| 9 | `icon_gear_vest_moon.png` | Moonlit Vest · เสื้อกั๊กแสงจันทร์ | body | epic | `moonbow` | dark-blue leather vest with silver trim, a crescent clasp and tiny glowing spore dots · set: dark-blue leather with silver crescent trim, a pale-blue glow and floating spores | — | new |
| 10 | `icon_gear_boots_swift.png` | Swift Boots · รองเท้าว่องไว | feet | rare | `moonbow` | light brown boots with a small white wing on each ankle · set: dark-blue leather with silver crescent trim, a pale-blue glow and floating spores | — | new |
| 11 | `icon_gear_bow_long.png` | Longbow · ธนูยาว | right hand, two-handed | epic | `moonbow` | tall dark-wood longbow with a pale string and a leather grip · set: dark-blue leather with silver crescent trim, a pale-blue glow and floating spores | `wpn_bow_long` later (this icon sets the design) | new |

## Preview
`docs/art-previews/n33-gear-icons-mushroom-archer.png` and `docs/art-previews/n33-gear-icons-mushroom-archer.md`, laid out as in prompt 33 (one row per set at ×4 on rarity slots, everything at ×1 and ×2).

## Steps
Follow "Steps for Codex" in prompt 33. Status lines use the code N33. Push every 5–8 icons.

## After the files arrive (Claude does this)
Claude merges, runs `npm run art`, records group N33 in `art/asset-selection.json`, and checks the icons in the bag, the drop pop-up and the reward screen.
