# กติการ่วมของไอคอนของสวมใส่ทั้งแคตตาล็อก (สำหรับ Codex · ใช้กับงาน N24–N35)

> แคตตาล็อกของ 144 ชิ้นอยู่ใน `docs/06-items-economy.md` หัวข้อ "ชุดเซตและแคตตาล็อกของ" (30 เซต) · ไอคอนใหม่ 114 ชิ้น + วาดใหม่ทับไอคอนเดิม 30 ชิ้นให้เป็นสไตล์เดียวกัน · แบ่งเป็น 12 ชุดงาน (ไฟล์ `34`–`45`) · ไฟล์นี้คือกติกาที่ใช้เหมือนกันทุกชุด ส่วนไฟล์ของแต่ละชุดมีแค่รายการของ
>
> **ยังห้ามเริ่มชุดไหนจนกว่าแถวของชุดนั้นในคิว `coord/codex-queue.md` เป็น "พร้อม"** · ทุกชุดรอเจ้าของอนุมัติภาพทดสอบสไตล์ N19 (`docs/art-previews/n19-item-style-test.png`) ก่อน

## Owner's N19 verdict
**Waiting for the owner.** Claude fills this section in (what to keep, what to change) and sets the batches to พร้อม after the owner answers. If this line still says "waiting", don't start.

## Where the style comes from
1. `docs/01-art-bible.md`, section "ไอคอนไอเทม (สไตล์ใหม่ 2026-12-05)": the owner's rule. It replaces rule 4 of `art/prompts/08-gear-icons.md` and the catalog's older line "สไตล์ภาพทุกชิ้นตาม 08-gear-icons.md ... ไม่ย้อมสีตามความหายาก": icons now do get fancier with rarity.
2. The approved N19 preview: match its outline, shading and level of detail.
3. This file. Everything is written in words, so the work does not need the owner's reference pictures. If the owner attaches them, use them only to judge detail and "expensive" feel: never trace or copy a shape, never commit or push them.

## The style in words
- **Outline:** a 1 px outer outline in one near-black cool dark (about `#1c1725`, not pure black), the same on every icon. On the bottom-right (shadow) side, a second dark tone just inside the outline so the edge reads bold.
- **Shading:** 3–4 tones per material, light from the top-left: highlight, base, shadow, deep shadow. Metal gets a bright 1 px specular line along the blade or rim. Gems go dark → mid → bright with one white shine pixel.
- **Colour:** saturated accents (ruby red, sapphire blue, violet, emerald, gold) on slightly muted base materials, so the item pops on every slot colour.
- **Shape:** chunky and readable at 32 px. No long one-pixel lines that vanish when shrunk.
- **All ages:** no skulls, bones, blood, demon faces or real religious symbols. A holy mark is always our sun emblem: a circle with 8 short rays. "Fang", "claw" and "spike" details are rounded and cartoony.

## Rarity ladder (what the catalog rarity means for the drawing)
Each catalog row has a rarity. Draw the look of that rarity. The game also colours the slot behind the icon, so the preview puts every icon on its slot.

| Catalog rarity | Draw this look | Preview slot |
|---|---|---|
| ธรรมดา/ดี (common/good) | **common**: plain iron, wood, leather or cloth in natural muted colours, fully shaded and crisp. No gem, no glow, no sparkle. The set mark from the catalog (usually one thin stripe, wrap or small leaf in the set colour) is allowed; that is the only colour accent. | `ui_item_slot_common.png` |
| หายาก (rare) | **rare**: gold or silver fittings (guard, rim, rivets) and one gem. Brighter highlights. No particles. | `ui_item_slot_rare.png` |
| มหากาพย์ (epic) | **epic**: a glowing part (gem, rune line or edge in a vivid colour, with lighter 1 px halo pixels next to it) and 2–4 small sparkles around the item (single pixels or 3×3 plus shapes). | `ui_item_slot_epic.png` |
| ตำนาน (legendary) | **legendary**: a strong glow over the whole item, an effect wrapped around it that fits the item (sun light, jelly, spores, star dust) and 5–8 sparkles inside the frame. The richest palette. | `ui_item_slot_legendary.png` |

A special set's zone sparkles (Meadow: warm yellow stars · Mushroom: teal spore dots) appear only on its **epic and legendary** pieces. Its rare pieces show the set's gold or silver rim and gem but no floating sparkles, so the ladder stays readable.

## Sets: one family look
Every piece of a set shares one palette and one motif (the text after "ลายชุด:" in its catalog row), so a set reads as a family when its pieces sit side by side. Each batch file lists its sets and their marks.

| Zone | Main colours | Zone motif | Normal sets (common/good) | Special sets (rare and up) |
|---|---|---|---|---|
| Dawn Meadow (zone 1) | sun yellow `#ffd24a` · grass green `#7ccf5a` · cream · warm brown · iron grey | small round sun + wheat ears | plain iron, leather, cloth, wood with a little green-yellow (a stripe, rim or wrap), no sparkle | gold rims, round sun-shaped gems, faint warm yellow sparkles on epic/legendary |
| Mushroom Forest (zone 2) | moss green `#4f8a4a` · dusk purple `#7a4fa3` · glow teal `#6fe3d6` · wolf grey `#8a8f99` · bat-wing purple | spotted mushroom cap + spore dust | muted hide, cloth and wood (moss, grey, brown) with a little purple, no sparkle | gold or silver rims, glowing blue-pink gems, 3–4 spore light dots on epic/legendary |

Class colours are each set's second colour: Warrior iron/red · Mage blue/purple · Archer green/brown · Assassin dark purple/black · Cleric white/gold (our sun emblem only). Boss and stage pieces (no set) follow their own description.

## Match the in-hand art (N21) where it exists
Some items also have an in-hand or on-head picture from N21 (`art/incoming/wpn_<look>.png`, `hat_<look>.png`, `off_<look>.png`). The batch tables name it in the "On hero" column. The player sees both, so **the icon is a close-up of the same object: same shape, same main colours, same gem colour.** Use the catalog text for details the N21 picture doesn't show (trim, set mark). Where the two disagree, the row says so; follow the N21 picture unless Claude's note in "Owner's N19 verdict" says otherwise. If the N21 file isn't drawn yet, draw the icon from the catalog text and list it in the preview `.md`.

## Redrawing a current icon
"Redraw" in the "Now" column means `public/assets/<file>` already exists in the older flat style. Draw it again in the new style **under the same filename** in `art/incoming/` (it replaces the old raw file; Git keeps the old one). Keep the same object so players recognise it. The preview shows old → new side by side. Don't keep the old version under a second name.

An "N19" note means the style test drew this item. If the owner approved that test icon, Claude marks the row "skip" before the batch goes พร้อม and promotes the test file itself.

## Pose by slot
- **Weapons (right hand, one- or two-handed):** diagonal at 45°, blade or head toward the top-right, grip toward the bottom-left. Two-handed weapons (greatswords, battle axes, long staffs, bows, hammers) run corner to corner inside the margin.
- **Bows:** diagonal, string toward the bottom-right. **Quivers:** diagonal, arrow fletchings to the top-right.
- **Left hand:** shields and bucklers face the viewer at a slight three-quarter angle; spellbooks and tomes closed, cover facing the viewer at a slight angle; parrying and throwing knives diagonal like weapons (a small bundle for throwing knives).
- **Head:** helmet, hat, hood, headband or circlet at a slight three-quarter angle, as if on an invisible head, no face.
- **Body:** armour, robe, vest, cloak or coat front-on at a slight angle, shoulders up, no body inside.
- **Legs:** trousers or greaves front-on, both legs.
- **Feet:** a pair of boots side-on at three-quarters, one boot slightly behind the other.
- **Ring:** one ring at a slight angle, setting toward the top.

## Technical rules (same as N19)
- Draw on a **32×32 grid**, save as an exact **×32 blow-up (1024×1024 PNG)**, every pixel a 32×32 block, into `art/incoming/<file>`.
- Check each file with `npm run art -- --out=<scratch folder> art/incoming/<file>`; it must print `exact x32 pixel grid -> 32x32`.
- Every pixel, sparkles included, inside rows and columns 2–29 (2 px clear at every edge).
- Transparent background, alpha 0 or 255 only (clean any magenta to transparent before saving). No frame, no circle behind, no text, letters or numbers, no anti-aliasing, no soft gradients.
- At most 20 colours per icon, 24 for legendary.

### Style block to paste before each item if you use an image generator
```
Pixel art RPG item icon in a polished commercial style. Crisp hard-edged square pixels on a uniform 32x32 grid, every pixel upscaled to an exact 32x32 block (1024x1024 output), no anti-aliasing, no blur, no soft gradients. One chunky, instantly readable object, centred, filling about 26-28 of the 32 pixels with a 2-pixel empty margin. Bold 1-pixel near-black cool outline (#1c1725) with a second dark tone inside the outline on the bottom-right side. 3-4 tone shading per material, light from the top-left, bright 1-pixel specular lines on metal, gems with a white shine pixel. Saturated accent colours on slightly muted base materials. Weapons diagonal at 45 degrees, blade or head to the top-right, grip to the bottom-left. Cute but cool, all-ages fantasy. Transparent background. No frame, no border, no circle behind the object, no text, no letters, no numbers, no watermark.
```
Then add the rarity look line (from the ladder above), the set mark and the item description from the batch table.

## Preview for every batch
`docs/art-previews/<code>-gear-icons-<batch>.png` (the batch file gives the name) on the bag panel colour `#24202c`:
1. **One row per set at ×4:** the set's pieces side by side, each on its rarity slot, so the family look can be judged. Boss and stage pieces get their own row.
2. **Old → new at ×4** for every "redraw" row: the current `public/assets/` icon on its slot next to the new one.
3. **Every new icon at ×1 and ×2** on its slot, the size players really see.
4. A short `.md` next to it: per icon the colour count and any rule you bent (and why), plus any N21 picture that was missing or that you didn't match.

## Steps for Codex (every batch)
1. Work on `codex/night-art` in `D:\UPCLASS-CODEX`: `git fetch origin`, merge `origin/auto/v0.2.0`, then re-read the queue and this file (the N19 verdict may have changed it).
2. Read `AGENTS.md`, the art-bible section above and the catalog rows of your batch in `docs/06-items-economy.md`.
3. Draw the icons, check each with `npm run art -- --out=<scratch>`, make the preview.
4. Don't edit `art/asset-selection.json`, `src/`, `tools/`, `public/assets/` or `docs/tasks.md`. Don't change filenames: the game finds each icon by name.
5. Add your "start" and "done" lines in `coord/codex-status.md`. Commit and push `codex/night-art` every 5–8 icons so Claude can bring them in while you continue.

## After the files arrive (Claude does this)
Claude merges `codex/night-art`, runs `npm run art` into `public/assets/`, records the batch in `art/asset-selection.json` (redrawn icons keep their names and get a new revision), checks the icons in the bag, drop pop-up and reward screen, and updates `docs/tasks.md`.
