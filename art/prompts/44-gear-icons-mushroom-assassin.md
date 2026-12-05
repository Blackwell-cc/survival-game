# ไอคอนของสวมใส่ ป่าเห็ด · นักฆ่า (เตรียมไว้) · 11 ชิ้น (สำหรับ Codex · งาน N34)

> ชุดงาน N34 จาก 12 ชุดของแคตตาล็อก `docs/06-items-economy.md` ("ชุดเซตและแคตตาล็อกของ") · ใหม่ 11 ชิ้น · วาดใหม่ทับไฟล์เดิม 0 ชิ้น · **ยังห้ามเริ่มจนแถว N34 ในคิวเป็น "พร้อม"** (รอเจ้าของอนุมัติสไตล์ N19)

## Mushroom Forest · Assassin (prep)
**Read `art/prompts/33-gear-icons-style.md` first.** Style, rarity ladder, poses, technical rules, the preview layout and the steps are there and are the same for every batch; this file only lists the items. Each description below is the catalog text: shape and colours, then the set mark after "set:".

## Sets in this batch
- **`batWing`** ชุดโจรปีกค้างคาว · normal set (common/good) · ป่าเห็ด · set mark: dark purple leather with small bat-wing shapes · 5 pieces here
- **`shadowFang`** ชุดเขี้ยวเงา · **special set** (rare and up) · ป่าเห็ด · set mark: black leather with silver fang shapes, a violet glow along edges and purple sparks · 6 pieces here

## Icons (11)
| # | File | Item | Slot | Look | Set | Description (catalog) | On hero (N21) | Now |
|---|---|---|---|---|---|---|---|---|
| 1 | `icon_gear_dagger_bat.png` | Batwing Dagger · กริชปีกค้างคาว | right hand | common | `batWing` | short dagger with a guard shaped like a small bat wing, dark purple grip · set: dark purple leather with small bat-wing shapes | — | new |
| 2 | `icon_gear_knife_bat.png` | Batwing Knife · มีดปีกค้างคาว | left hand | common | `batWing` | small dark knife with a bat-wing guard, held reversed · set: dark purple leather with small bat-wing shapes | — | new |
| 3 | `icon_gear_hood_bat.png` | Batwing Hood · ฮู้ดปีกค้างคาว | head | common | `batWing` | dark purple hood with two small bat-wing ears · set: dark purple leather with small bat-wing shapes | — | new |
| 4 | `icon_gear_vest_bat.png` | Batwing Vest · เสื้อกั๊กปีกค้างคาว | body | common | `batWing` | dark leather vest with a scalloped bat-wing hem and purple stitching · set: dark purple leather with small bat-wing shapes | — | new |
| 5 | `icon_gear_boots_bat.png` | Batwing Boots · รองเท้าปีกค้างคาว | feet | common | `batWing` | dark purple boots with a small bat-wing flap at each ankle · set: dark purple leather with small bat-wing shapes | — | new |
| 6 | `icon_gear_dagger_fang.png` | Shadow Fang Dagger · กริชเขี้ยวเงา | right hand | rare | `shadowFang` | black fang-shaped dagger with a violet glow along the edge, silver guard with gold trim · set: black leather with silver fang shapes, a violet glow along edges and purple sparks | — | new |
| 7 | `icon_gear_knife_shadow.png` | Shadow Fang Knife · มีดเขี้ยวเงา | left hand | rare | `shadowFang` | short black knife with a violet glow and a silver fang guard, held reversed · set: black leather with silver fang shapes, a violet glow along edges and purple sparks | — | new |
| 8 | `icon_gear_hood_shadow.png` | Shadow Hood · ฮู้ดเงา | head | rare | `shadowFang` | dark violet hood with a shadowed opening and a thin silver stitch line · set: black leather with silver fang shapes, a violet glow along edges and purple sparks | `hat_hood_shadow.png` | new |
| 9 | `icon_gear_vest_shadow.png` | Shadow Vest · เสื้อเงา | body | epic | `shadowFang` | close-fitting dark violet vest with crossed straps and silver buckles · set: black leather with silver fang shapes, a violet glow along edges and purple sparks | — | new |
| 10 | `icon_gear_boots_soft.png` | Soft Boots · รองเท้าเงียบเสียง | feet | rare | `shadowFang` | dark soft-soled boots wrapped with violet bands · set: black leather with silver fang shapes, a violet glow along edges and purple sparks | — | new |
| 11 | `icon_gear_dagger_twin.png` | Twin Fangs · กริชคู่เขี้ยว | right hand, two-handed | epic | `shadowFang` | a pair of curved fang-shaped daggers crossed, black handles, silver blades · set: black leather with silver fang shapes, a violet glow along edges and purple sparks | `wpn_dagger_twin` later (this icon sets the design) | new |

## Preview
`docs/art-previews/n34-gear-icons-mushroom-assassin.png` and `docs/art-previews/n34-gear-icons-mushroom-assassin.md`, laid out as in prompt 33 (one row per set at ×4 on rarity slots, everything at ×1 and ×2).

## Steps
Follow "Steps for Codex" in prompt 33. Status lines use the code N34. Push every 5–8 icons.

## After the files arrive (Claude does this)
Claude merges, runs `npm run art`, records group N34 in `art/asset-selection.json`, and checks the icons in the bag, the drop pop-up and the reward screen.
