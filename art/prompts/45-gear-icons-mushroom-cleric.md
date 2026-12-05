# ไอคอนของสวมใส่ ป่าเห็ด · นักบวช (เตรียมไว้) · 11 ชิ้น (สำหรับ Codex · งาน N35)

> ชุดงาน N35 จาก 12 ชุดของแคตตาล็อก `docs/06-items-economy.md` ("ชุดเซตและแคตตาล็อกของ") · ใหม่ 11 ชิ้น · วาดใหม่ทับไฟล์เดิม 0 ชิ้น · **ยังห้ามเริ่มจนแถว N35 ในคิวเป็น "พร้อม"** (รอเจ้าของอนุมัติสไตล์ N19)

## Mushroom Forest · Cleric (prep)
**Read `art/prompts/33-gear-icons-style.md` first.** Style, rarity ladder, poses, technical rules, the preview layout and the steps are there and are the same for every batch; this file only lists the items. Each description below is the catalog text: shape and colours, then the set mark after "set:".

## Sets in this batch
- **`mossHealer`** ชุดผู้เยียวยามอส · normal set (common/good) · ป่าเห็ด · set mark: pale-green linen with moss edges and a tiny white mushroom · 5 pieces here
- **`glowSaint`** ชุดนักบุญแสงสปอร์ · **special set** (rare and up) · ป่าเห็ด · set mark: white and silver cloth with gold trim, glowing cyan mushroom gems and floating spores · 6 pieces here

## Icons (11)
| # | File | Item | Slot | Look | Set | Description (catalog) | On hero (N21) | Now |
|---|---|---|---|---|---|---|---|---|
| 1 | `icon_gear_mace_moss.png` | Mossy Mace · กระบองมอส | right hand | common | `mossHealer` | wooden mace with a moss-covered round head and a thin green ribbon · set: pale-green linen with moss edges and a tiny white mushroom | — | new |
| 2 | `icon_gear_buckler_moss.png` | Mossy Buckler · โล่เล็กมอส | left hand | common | `mossHealer` | small round wooden buckler covered in green moss with a little mushroom in the middle · set: pale-green linen with moss edges and a tiny white mushroom | — | new |
| 3 | `icon_gear_hood_healer.png` | Healer's Cowl · ฮู้ดผู้เยียวยา | head | common | `mossHealer` | pale-green hood with a mossy edge and a tiny white mushroom emblem · set: pale-green linen with moss edges and a tiny white mushroom | — | new |
| 4 | `icon_gear_robe_healer.png` | Healer's Robe · เสื้อคลุมผู้เยียวยา | body | common | `mossHealer` | pale-green linen robe with a rope belt and small herb pouches · set: pale-green linen with moss edges and a tiny white mushroom | — | new |
| 5 | `icon_gear_boots_healer.png` | Healer's Sandals · รองเท้าผู้เยียวยา | feet | common | `mossHealer` | grey-green cloth sandals with brown straps · set: pale-green linen with moss edges and a tiny white mushroom | — | new |
| 6 | `icon_gear_mace_glow.png` | Glowlight Mace · กระบองแสงสปอร์ | right hand | rare | `glowSaint` | silver mace with a glowing cyan mushroom-shaped head, gold ring below it and floating spores · set: white and silver cloth with gold trim, glowing cyan mushroom gems and floating spores | — | new |
| 7 | `icon_gear_shield_glow.png` | Glowlight Shield · โล่แสงสปอร์ | left hand | rare | `glowSaint` | white-and-silver round shield with a glowing cyan mushroom emblem, gold rim and spores · set: white and silver cloth with gold trim, glowing cyan mushroom gems and floating spores | — | new |
| 8 | `icon_gear_circlet_silver.png` | Silver Circlet · มงกุฎเงินเล็ก | head | rare | `glowSaint` | thin silver band with a small blue gem in the centre, slightly pointed at the front · set: white and silver cloth with gold trim, glowing cyan mushroom gems and floating spores | `hat_circlet_silver.png` | new |
| 9 | `icon_gear_robe_glow.png` | Glowlight Robe · เสื้อคลุมแสงสปอร์ | body | epic | `glowSaint` | white robe with gold trim, glowing cyan mushroom embroidery and a few floating spores · set: white and silver cloth with gold trim, glowing cyan mushroom gems and floating spores | — | new |
| 10 | `icon_gear_boots_glow.png` | Glowlight Boots · รองเท้าแสงสปอร์ | feet | rare | `glowSaint` | white boots with silver trim and a soft cyan glow at the heel · set: white and silver cloth with gold trim, glowing cyan mushroom gems and floating spores | — | new |
| 11 | `icon_gear_hammer_holy.png` | Holy Hammer · ค้อนศักดิ์สิทธิ์ | right hand, two-handed | epic | `glowSaint` | big steel war hammer with a gold-banded head and a white-wrapped long handle · set: white and silver cloth with gold trim, glowing cyan mushroom gems and floating spores | `wpn_hammer_holy` later (this icon sets the design) | new |

## Preview
`docs/art-previews/n35-gear-icons-mushroom-cleric.png` and `docs/art-previews/n35-gear-icons-mushroom-cleric.md`, laid out as in prompt 33 (one row per set at ×4 on rarity slots, everything at ×1 and ×2).

## Steps
Follow "Steps for Codex" in prompt 33. Status lines use the code N35. Push every 5–8 icons.

## After the files arrive (Claude does this)
Claude merges, runs `npm run art`, records group N35 in `art/asset-selection.json`, and checks the icons in the bag, the drop pop-up and the reward screen.
