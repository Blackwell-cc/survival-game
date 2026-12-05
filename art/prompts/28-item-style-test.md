# ทดสอบสไตล์ไอคอนไอเทมแบบใหม่ 8 ชิ้น (สำหรับ Codex · งาน N19)

> เจ้าของสั่ง 2026-12-05: ภาพไอเทมทุกชิ้นต้องดูเท่และดูแพงแบบเกม RPG มืออาชีพ สไตล์เดียวกันทั้งเกม · ของธรรมดาเรียบ ของพิเศษมีสี เอฟเฟกต์ และประกาย · งานนี้คือ **ภาพทดสอบ 8 ชิ้น** ให้เจ้าของดูและอนุมัติสไตล์ก่อน แล้วค่อยวาดไอเทมทั้งเกมตามแคตตาล็อก · กติกาเต็มอยู่ใน `docs/01-art-bible.md` หัวข้อ "ไอคอนไอเทม (สไตล์ใหม่ 2026-12-05)"

## Reference images
The owner may attach six reference pictures to this chat (`ref_item_weapons_colorful`, `ref_item_weapons_dark_set`, `ref_item_swords_themes`, `ref_item_treasures`, `ref_item_spellbook_rare`, `ref_class_costume_tiers`). They are other people's art: use them only to judge the level of detail, shading and "expensive" feel. **Never trace or copy a shape, and never commit or push them.** `ref_class_costume_tiers` is an ad for another game; take nothing from it except the idea that gear gets grander with tier. Everything you need is also written below, so the task works without the pictures.

## The style in words (what changed)
Our current icons (`icon_gear_sword_iron.png`, `icon_gear_staff_oak.png`, `icon_mat_jelly_green.png`) are clean but flat: 6–8 colours, one shade per material, no shine. The new style looks like a polished commercial pixel RPG:
- **Outline:** a 1 px outer outline in one near-black cool dark (about `#1c1725`, not pure black), the same on every icon. On the bottom-right (shadow) side, add a second dark tone just inside the outline so the edge reads bold.
- **Shading:** 3–4 tones per material with light from the top-left: highlight, base, shadow, deep shadow. Metal gets a bright 1 px specular line along the blade or rim. Gems go dark → mid → bright, with one white pixel of shine.
- **Colour:** saturated accent colours (ruby red, sapphire blue, violet, emerald, gold) on slightly muted base materials, so the item pops on every slot colour.
- **Shape:** chunky, instantly readable silhouette at 32 px. No long one-pixel lines that vanish.
- **Pose:** weapons sit diagonally at 45°, the blade or head toward the top-right and the grip toward the bottom-left. Armour, helmets, rings and materials face the viewer at a slight three-quarter angle, centred.
- **Fanciness follows the item's rarity** (the "rarity ladder"):
  - **common:** plain iron, wood, leather or cloth in natural muted colours. No gem, no glow, no sparkle, but still fully shaded and crisp.
  - **good:** common plus one coloured wrap, trim or cloth band (class or set colour). Still no glow.
  - **rare:** plus gold or silver fittings (guard, rim, rivets) and one gem. Brighter highlights, no particles.
  - **epic:** plus glowing parts (gem, runes or blade edge in a vivid colour, with lighter 1 px halo pixels next to the glowing part) and 2–4 small sparkle or particle pixels around the item (single pixels or 3×3 plus shapes).
  - **legendary:** a strong glow over the whole item, an elemental effect wrapped around it (fire, ice, light or spores), and a halo of 5–8 sparkles inside the frame. The richest palette of the ladder.
- **Sets:** every piece of a set shares one palette and one motif, so a set reads as one family (e.g. meadow set: wheat gold + our 8-ray sun emblem; mushroom set: purple-brown + glowing teal spores + cap shapes).
- **All ages:** no skulls, bones, blood, demon faces or real religious symbols. Use our sun emblem (a circle with 8 short rays) when a holy mark is needed.

## Technical rules
- Draw each icon on a **32×32 pixel grid** and save it as an exact **×32 blow-up (1024×1024 PNG)**, every pixel a 32×32 block. Check with `npm run art -- --out=<scratch> <file>`; it must print `exact x32 pixel grid -> 32x32`.
- Keep every pixel, sparkles included, inside rows and columns 2–29 (2 px clear at every edge, like the current icons).
- Real transparent background (alpha 0 or 255 only). A magenta background is not keyed out for exact grids, so clean it to transparent before saving. No frame, no circle behind the item, no text, letters or numbers, no anti-aliasing, no soft gradients.
- At most 20 colours per icon, 24 for the legendary one.

### Style block to paste before each item if you use an image generator
```
Pixel art RPG item icon in a polished commercial style. Crisp hard-edged square pixels on a uniform 32x32 grid, every pixel upscaled to an exact 32x32 block (1024x1024 output), no anti-aliasing, no blur, no soft gradients. One chunky, instantly readable object, centred, filling about 26-28 of the 32 pixels with a 2-pixel empty margin. Bold 1-pixel near-black cool outline (#1c1725) with a second dark tone inside the outline on the bottom-right side. 3-4 tone shading per material, light from the top-left, bright 1-pixel specular lines on metal, gems with a white shine pixel. Saturated accent colours on slightly muted base materials. Weapons diagonal at 45 degrees, blade or head to the top-right, grip to the bottom-left. Cute but cool, all-ages fantasy. Transparent background. No frame, no border, no circle behind the object, no text, no letters, no numbers, no watermark.
```

## The 8 test icons
These are a style test, not new game items yet. Save them in `art/style-test/n19/` (not `art/incoming/`, so `npm run art` without arguments doesn't put them into the game). Several match a real catalog item so the approved ones can be promoted later.

| # | File | Rarity look | Matches (catalog) | Description |
|---|---|---|---|---|
| 1 | `styletest_sword_common.png` | common | `icon_gear_sword_iron` (Iron Sword, Warrior) | A plain one-handed iron sword: grey steel blade with a 1 px bright edge line and a darker fuller groove, a simple flat iron crossguard, a brown leather-wrapped grip, a round iron pommel. No gem, no colour accents, no glow. |
| 2 | `styletest_sword_epic.png` | epic | (new design, Warrior) | A one-handed knight's sword of the meadow sun set: bright silver blade with a glowing warm-orange rune line running up the middle, a gold crossguard shaped like small wings with a round ruby in the centre, a red-wrapped grip, a gold pommel shaped like our 8-ray sun. 3 small sparkle pixels near the blade tip and guard. |
| 3 | `styletest_staff_good.png` | good | `icon_gear_staff_oak` (Oak Staff, Mage) | A plain oak staff, knotted head curling at the top, with a deep-blue cloth wrap around the middle and a small unpolished blue crystal tucked into the knot (not glowing). |
| 4 | `styletest_staff_legendary.png` | legendary | `icon_gear_staff_star` (Shooting-Star Staff, Mage) | A long gold staff with a silver spiral below the head, topped by a big glowing five-point star crystal in pale yellow and white, wrapped in a swirl of blue-violet arcane light, with a halo of 6–8 sparkles and a short trail of star dust inside the frame. |
| 5 | `styletest_helm_rare.png` | rare | `icon_gear_helm_horned` (Horned Helm, Warrior) | A round steel helmet with two short curved horns, a gold rim and gold rivets, a small red gem on the brow, and a short red plume stub on top. Strong specular highlight on the dome. No glow. |
| 6 | `styletest_armor_common.png` | common | `icon_gear_armor_iron` (Iron Armour, Warrior) | A plain iron breastplate with two rounded shoulder plates, brown leather straps and buckles, riveted edges. Only grey iron and brown leather. |
| 7 | `styletest_ring_epic.png` | epic | `icon_gear_ring_moon` (Moon Ring, all classes) | A chunky silver ring seen at a slight angle, a crescent moon setting holding a glowing pale-blue stone, light-blue halo pixels around the stone, and 3 small sparkles. |
| 8 | `styletest_mat_common.png` | common | `icon_mat_jelly_green` (Green Jelly, drop) | A wobbly blob of green slime jelly: translucent-looking green with a lighter inner core, a white shine highlight on the top-left, a darker green underside, one tiny bubble inside. Juicy and appealing but no glow or sparkles. |

## Preview (Claude and the owner judge the style from this)
`docs/art-previews/n19-item-style-test.png` on the bag panel colour `#24202c`:
- **Row 1 (×4):** the 8 test icons, each drawn over its rarity slot `ui_item_slot_<rarity>.png` (common, epic, good, legendary, rare, common, epic, common).
- **Row 2 (×4) before → after:** the current `icon_gear_sword_iron` / `icon_gear_staff_oak` / `icon_mat_jelly_green` in their slots, each next to its new test version (#1, #3, #8).
- **Row 3:** the 8 test icons on their slots at ×1 and ×2, so the owner sees them at real size.

## Steps for Codex
1. Work on `codex/night-art` in `D:\UPCLASS-CODEX`: `git fetch origin`, merge `origin/auto/v0.2.0`.
2. Read `AGENTS.md` and `docs/01-art-bible.md` (the new "ไอคอนไอเทม (สไตล์ใหม่ 2026-12-05)" section reaches `auto/v0.2.0` with Claude's next merge; everything in it is repeated above).
3. Draw the 8 icons, check each with `npm run art -- --out=<scratch> art/style-test/n19/<file>`, make the preview and a short `docs/art-previews/n19-item-style-test.md` (colours used per icon, anything off-spec).
4. **Don't add these to `art/asset-selection.json` yet:** they are a style test waiting for the owner. Claude records the decision after approval.
5. Add your "start" and "done" lines in `coord/codex-status.md`, commit and push `codex/night-art`. Don't edit `src/`, `tools/`, `public/assets/` or `docs/tasks.md`.

## After the files arrive (Claude does this)
Claude merges `codex/night-art`, re-checks the pipeline output, shows the preview to the main chat for the owner's approval, and records the result. After approval the same style is used for the catalog prompts (Warrior and Mage first, then shared accessories, then the Archer, Assassin and Cleric pieces, then materials and drops); approved test icons that match a catalog item become that item's canonical file.
