# ไอคอนของสวมใส่ ทุ่งหญ้า · นักธนู (เตรียมไว้) · 11 ชิ้น (สำหรับ Codex · งาน N30)

> ชุดงาน N30 จาก 12 ชุดของแคตตาล็อก `docs/06-items-economy.md` ("ชุดเซตและแคตตาล็อกของ") · ใหม่ 11 ชิ้น · วาดใหม่ทับไฟล์เดิม 0 ชิ้น · **ยังห้ามเริ่มจนแถว N30 ในคิวเป็น "พร้อม"** (รอเจ้าของอนุมัติสไตล์ N19)

## Dawn Meadow · Archer (prep, class not playable yet)
**Read `art/prompts/33-gear-icons-style.md` first.** Style, rarity ladder, poses, technical rules, the preview layout and the steps are there and are the same for every batch; this file only lists the items. Each description below is the catalog text: shape and colours, then the set mark after "set:".

## Sets in this batch
- **`meadowScout`** ชุดสอดแนมทุ่งหญ้า · normal set (common/good) · ทุ่งหญ้า · set mark: plain brown and olive leather with green laces · 5 pieces here
- **`sunfeather`** ชุดนักล่าขนอาทิตย์ · **special set** (rare and up) · ทุ่งหญ้า · set mark: green leather with gold trim, long yellow feathers, a small sun gem and warm sparkles · 6 pieces here

## Icons (11)
| # | File | Item | Slot | Look | Set | Description (catalog) | On hero (N21) | Now |
|---|---|---|---|---|---|---|---|---|
| 1 | `icon_gear_bow_short.png` | Short Bow · ธนูสั้น | right hand | common | `meadowScout` | small curved wooden bow, plain brown string, light-brown wood · set: plain brown and olive leather with green laces | `wpn_bow_short` later (this icon sets the design) | new |
| 2 | `icon_gear_quiver_leather.png` | Leather Quiver · กระบอกธนูหนัง | left hand | common | `meadowScout` | brown leather tube quiver with three feathered arrows sticking out, shoulder strap · set: plain brown and olive leather with green laces | `off_quiver_leather` later (this icon sets the design) | new |
| 3 | `icon_gear_hood_leather.png` | Leather Hood · ฮู้ดหนัง | head | common | `meadowScout` | soft brown leather hood with a pointed tip and a small stitched seam · set: plain brown and olive leather with green laces | `hat_hood_leather.png` | new |
| 4 | `icon_gear_vest_scout.png` | Scout Vest · เสื้อกั๊กสอดแนม | body | common | `meadowScout` | olive-green leather vest with a cross strap for a quiver and a small belt pouch · set: plain brown and olive leather with green laces | — | new |
| 5 | `icon_gear_boots_scout.png` | Scout Boots · รองเท้าสอดแนม | feet | common | `meadowScout` | short light-brown leather boots with green laces · set: plain brown and olive leather with green laces | — | new |
| 6 | `icon_gear_bow_hunter.png` | Hunter's Bow · ธนูนักล่า | right hand | rare | `sunfeather` | recurved bow of pale wood with green wrappings and a carved tip · set: green leather with gold trim, long yellow feathers, a small sun gem and warm sparkles | `wpn_bow_hunter` later (this icon sets the design) | new |
| 7 | `icon_gear_quiver_hunter.png` | Hunter's Quiver · กระบอกธนูนักล่า | left hand | rare | `sunfeather` | green leather quiver with a gold buckle and red-fletched arrows · set: green leather with gold trim, long yellow feathers, a small sun gem and warm sparkles | `off_quiver_hunter` later (this icon sets the design) | new |
| 8 | `icon_gear_hat_feather.png` | Feathered Cap · หมวกขนนก | head | rare | `sunfeather` | green felt cap with a long red-and-white feather · set: green leather with gold trim, long yellow feathers, a small sun gem and warm sparkles | `hat_feather.png` | new |
| 9 | `icon_gear_vest_ranger.png` | Ranger Vest · เสื้อกั๊กเรนเจอร์ | body | epic | `sunfeather` | forest-green leather vest with a brown strap across the chest and a small leaf pin · set: green leather with gold trim, long yellow feathers, a small sun gem and warm sparkles | — | new |
| 10 | `icon_gear_boots_ranger.png` | Sunfeather Boots · รองเท้านักล่าขนอาทิตย์ | feet | rare | `sunfeather` | green leather boots with gold trim and one yellow feather tucked in each cuff · set: green leather with gold trim, long yellow feathers, a small sun gem and warm sparkles | — | new |
| 11 | `icon_gear_bow_feather.png` | Goldfeather Bow · ธนูขนทอง | right hand, two-handed | legendary | `sunfeather` | gold-and-white recurved bow with golden feathers along the limbs and a glowing string · set: green leather with gold trim, long yellow feathers, a small sun gem and warm sparkles | `wpn_bow_feather` later (this icon sets the design) | new |

## Preview
`docs/art-previews/n30-gear-icons-meadow-archer.png` and `docs/art-previews/n30-gear-icons-meadow-archer.md`, laid out as in prompt 33 (one row per set at ×4 on rarity slots, everything at ×1 and ×2).

## Steps
Follow "Steps for Codex" in prompt 33. Status lines use the code N30. Push every 5–8 icons.

## After the files arrive (Claude does this)
Claude merges, runs `npm run art`, records group N30 in `art/asset-selection.json`, and checks the icons in the bag, the drop pop-up and the reward screen.
