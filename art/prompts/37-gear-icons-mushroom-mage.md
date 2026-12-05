# ไอคอนของสวมใส่ ป่าเห็ด · จอมเวท · 11 ชิ้น (สำหรับ Codex · งาน N27)

> ชุดงาน N27 จาก 12 ชุดของแคตตาล็อก `docs/06-items-economy.md` ("ชุดเซตและแคตตาล็อกของ") · ใหม่ 11 ชิ้น · วาดใหม่ทับไฟล์เดิม 0 ชิ้น · **ยังห้ามเริ่มจนแถว N27 ในคิวเป็น "พร้อม"** (รอเจ้าของอนุมัติสไตล์ N19)

## Mushroom Forest · Mage
**Read `art/prompts/33-gear-icons-style.md` first.** Style, rarity ladder, poses, technical rules, the preview layout and the steps are there and are the same for every batch; this file only lists the items. Each description below is the catalog text: shape and colours, then the set mark after "set:".

## Sets in this batch
- **`glowcap`** ชุดหมวกเห็ดเรืองแสง · normal set (common/good) · ป่าเห็ด · set mark: muted green-brown cloth and twigs with tiny mushrooms and a purple accent · 5 pieces here
- **`sporeCourt`** ชุดราชสำนักสปอร์ · **special set** (rare and up) · ป่าเห็ด · set mark: purple and silver cloth with glowing cyan-pink mushroom gems and drifting spores · 6 pieces here

## Icons (11)
| # | File | Item | Slot | Look | Set | Description (catalog) | On hero (N21) | Now |
|---|---|---|---|---|---|---|---|---|
| 1 | `icon_gear_wand_twig.png` | Glowcap Twig Wand · คฑากิ่งหมวกเห็ด | right hand | common | `glowcap` | short twisted twig wand with a tiny red-capped mushroom growing at the tip · set: muted green-brown cloth and twigs with tiny mushrooms and a purple accent | — | new |
| 2 | `icon_gear_spellbook_moss.png` | Mossy Spellbook · สมุดเวทมอส | left hand | common | `glowcap` | small spellbook with a moss-covered green cover and a single pale mushroom on the front · set: muted green-brown cloth and twigs with tiny mushrooms and a purple accent | — | new |
| 3 | `icon_gear_cap_mushroom.png` | Mushroom Cap Hat · หมวกหัวเห็ด | head | common | `glowcap` | a real mushroom cap worn as a hat: red with white spots, brown inner rim · set: muted green-brown cloth and twigs with tiny mushrooms and a purple accent | `hat_cap_mushroom.png` | new |
| 4 | `icon_gear_robe_moss.png` | Moss Robe · เสื้อคลุมมอส | body | common | `glowcap` | muted green-brown robe with a moss patch on each shoulder and a rope belt · set: muted green-brown cloth and twigs with tiny mushrooms and a purple accent | — | new |
| 5 | `icon_gear_boots_moss.png` | Moss Slippers · รองเท้าแตะมอส | feet | common | `glowcap` | soft grey-green cloth slippers with a little moss tuft on top · set: muted green-brown cloth and twigs with tiny mushrooms and a purple accent | — | new |
| 6 | `icon_gear_wand_spore.png` | Spore Court Wand · คฑาราชสำนักสปอร์ | right hand | rare | `sporeCourt` | thin silver wand with a glowing pink-cyan mushroom cap crystal at the tip and drifting spores · set: purple and silver cloth with glowing cyan-pink mushroom gems and drifting spores | — | new |
| 7 | `icon_gear_tome_spore.png` | Spore Court Tome · สมุดเวทราชสำนักสปอร์ | left hand | rare | `sporeCourt` | purple book with silver corners, a glowing cyan mushroom clasp and tiny floating spores · set: purple and silver cloth with glowing cyan-pink mushroom gems and drifting spores | — | new |
| 8 | `icon_gear_hat_spore.png` | Spore Court Hat · หมวกราชสำนักสปอร์ | head | rare | `sporeCourt` | tall purple mushroom-shaped hat with silver trim, glowing cyan spots and a few floating spores · set: purple and silver cloth with glowing cyan-pink mushroom gems and drifting spores | — | new |
| 9 | `icon_gear_cloak_spore.png` | Spore Cloak · ผ้าคลุมสปอร์ | body | epic | `sporeCourt` | purple-brown cloak dusted with pale glowing spores, small mushrooms on the shoulders · set: purple and silver cloth with glowing cyan-pink mushroom gems and drifting spores | — | new |
| 10 | `icon_gear_boots_wind.png` | Wind Boots · รองเท้าสายลม | feet | rare | `sporeCourt` | teal boots with swirl patterns and a pale feather at each cuff · set: purple and silver cloth with glowing cyan-pink mushroom gems and drifting spores | — | new |
| 11 | `icon_gear_staff_arcane.png` | Arcane Staff · ไม้เท้าอาร์เคน | right hand, two-handed | epic | `sporeCourt` | tall twisted staff with a floating blue orb held in a silver claw · set: purple and silver cloth with glowing cyan-pink mushroom gems and drifting spores | `wpn_staff_arcane.png` · **differs:** N21: deep-blue shaft, gold prongs, violet gem · catalog: twisted staff, blue orb in a silver claw | new |

## Preview
`docs/art-previews/n27-gear-icons-mushroom-mage.png` and `docs/art-previews/n27-gear-icons-mushroom-mage.md`, laid out as in prompt 33 (one row per set at ×4 on rarity slots, everything at ×1 and ×2).

## Steps
Follow "Steps for Codex" in prompt 33. Status lines use the code N27. Push every 5–8 icons.

## After the files arrive (Claude does this)
Claude merges, runs `npm run art`, records group N27 in `art/asset-selection.json`, and checks the icons in the bag, the drop pop-up and the reward screen.
