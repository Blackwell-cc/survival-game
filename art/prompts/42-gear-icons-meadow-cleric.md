# ไอคอนของสวมใส่ ทุ่งหญ้า · นักบวช (เตรียมไว้) · 11 ชิ้น (สำหรับ Codex · งาน N32)

> ชุดงาน N32 จาก 12 ชุดของแคตตาล็อก `docs/06-items-economy.md` ("ชุดเซตและแคตตาล็อกของ") · ใหม่ 11 ชิ้น · วาดใหม่ทับไฟล์เดิม 0 ชิ้น · **ยังห้ามเริ่มจนแถว N32 ในคิวเป็น "พร้อม"** (รอเจ้าของอนุมัติสไตล์ N19)

## Dawn Meadow · Cleric (prep)
**Read `art/prompts/33-gear-icons-style.md` first.** Style, rarity ladder, poses, technical rules, the preview layout and the steps are there and are the same for every batch; this file only lists the items. Each description below is the catalog text: shape and colours, then the set mark after "set:".

## Sets in this batch
- **`chapelAcolyte`** ชุดผู้ช่วยโบสถ์ · normal set (common/good) · ทุ่งหญ้า · set mark: cream linen and light wood with a small yellow wheat-ear or sun detail · 5 pieces here
- **`sunriseCleric`** ชุดนักบวชรุ่งอรุณ · **special set** (rare and up) · ทุ่งหญ้า · set mark: white cloth with gold trim, the gold sun emblem, warm glowing gems and soft sparkles · 6 pieces here

## Icons (11)
| # | File | Item | Slot | Look | Set | Description (catalog) | On hero (N21) | Now |
|---|---|---|---|---|---|---|---|---|
| 1 | `icon_gear_mace_wood.png` | Oak Mace · กระบองไม้โอ๊ก | right hand | common | `chapelAcolyte` | short oak club with a round studded head and a thin gold ring below the head · set: cream linen and light wood with a small yellow wheat-ear or sun detail | `wpn_mace_wood` later (this icon sets the design) | new |
| 2 | `icon_gear_buckler_sun.png` | Sun Buckler · โล่เล็กตราอาทิตย์ | left hand | common | `chapelAcolyte` | small round white-and-wood buckler with a simple gold sun emblem in the middle · set: cream linen and light wood with a small yellow wheat-ear or sun detail | `off_buckler_sun` later (this icon sets the design) | new |
| 3 | `icon_gear_hood_acolyte.png` | Acolyte Cowl · ฮู้ดผู้ช่วยโบสถ์ | head | common | `chapelAcolyte` | cream linen hood with a yellow trim and a tiny wheat-ear emblem · set: cream linen and light wood with a small yellow wheat-ear or sun detail | — | new |
| 4 | `icon_gear_robe_linen.png` | Linen Robe · เสื้อคลุมผ้าลินิน | body | common | `chapelAcolyte` | plain cream linen robe with a gold rope belt and wide sleeves · set: cream linen and light wood with a small yellow wheat-ear or sun detail | — | new |
| 5 | `icon_gear_boots_acolyte.png` | Acolyte Sandals · รองเท้าแตะผู้ช่วยโบสถ์ | feet | common | `chapelAcolyte` | cream cloth sandals with thin brown leather straps · set: cream linen and light wood with a small yellow wheat-ear or sun detail | — | new |
| 6 | `icon_gear_mace_iron.png` | Iron Mace · กระบองเหล็ก | right hand | rare | `sunriseCleric` | iron mace with a flanged head and a white-wrapped handle · set: white cloth with gold trim, the gold sun emblem, warm glowing gems and soft sparkles | `wpn_mace_iron` later (this icon sets the design) | new |
| 7 | `icon_gear_shield_holy.png` | Holy Shield · โล่ศักดิ์สิทธิ์ | left hand | rare | `sunriseCleric` | round white shield with a gold rim and a bright gold sun emblem · set: white cloth with gold trim, the gold sun emblem, warm glowing gems and soft sparkles | `off_shield_holy` later (this icon sets the design) | new |
| 8 | `icon_gear_hood_sun.png` | Sun Hood · ฮู้ดตราอาทิตย์ | head | rare | `sunriseCleric` | white hood with gold trim and a small sun emblem on the brow · set: white cloth with gold trim, the gold sun emblem, warm glowing gems and soft sparkles | `hat_hood_sun.png` | new |
| 9 | `icon_gear_robe_holy.png` | Holy Robe · เสื้อคลุมศักดิ์สิทธิ์ | body | epic | `sunriseCleric` | white robe with gold borders, a sun emblem on the chest and wide sleeves · set: white cloth with gold trim, the gold sun emblem, warm glowing gems and soft sparkles | — | new |
| 10 | `icon_gear_boots_priest.png` | Sunrise Priest Boots · รองเท้านักบวชรุ่งอรุณ | feet | rare | `sunriseCleric` | white boots with gold trim and a small gold sun emblem on top of the foot · set: white cloth with gold trim, the gold sun emblem, warm glowing gems and soft sparkles | — | new |
| 11 | `icon_gear_hammer_sun.png` | Sunforge Hammer · ค้อนหลอมอาทิตย์ | right hand, two-handed | legendary | `sunriseCleric` | golden war hammer with a glowing sun emblem on the head and warm light leaking from the seams · set: white cloth with gold trim, the gold sun emblem, warm glowing gems and soft sparkles | `wpn_hammer_sun` later (this icon sets the design) | new |

## Preview
`docs/art-previews/n32-gear-icons-meadow-cleric.png` and `docs/art-previews/n32-gear-icons-meadow-cleric.md`, laid out as in prompt 33 (one row per set at ×4 on rarity slots, everything at ×1 and ×2).

## Steps
Follow "Steps for Codex" in prompt 33. Status lines use the code N32. Push every 5–8 icons.

## After the files arrive (Claude does this)
Claude merges, runs `npm run art`, records group N32 in `art/asset-selection.json`, and checks the icons in the bag, the drop pop-up and the reward screen.
