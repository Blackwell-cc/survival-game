# อาวุธในมือ หมวก และโล่ ที่แสดงบนตัวฮีโร่ (สำหรับ Codex · งาน N21)

> ต่อจาก N20 (ตัวเปล่า `art/prompts/29-hero-base-sheets.md`) · เกมวางภาพเหล่านี้ทับตัวเปล่าตามของที่ผู้เล่นสวม: อาวุธที่มือขวา หมวกที่หัว โล่ที่มือซ้าย · ตอนนี้เกมใช้ภาพที่วาดด้วยโค้ดแทนไปก่อน ไฟล์ไหนมาก่อนเกมใช้ไฟล์นั้นทันที (ทีละไฟล์ได้) · สเปกเต็มใน `docs/06-items-economy.md` หัวข้อ "แสดงของที่สวมบนตัวละคร" ทุกอย่างที่ต้องใช้เขียนซ้ำไว้ด้านล่างแล้ว · ทำหลัง N20 ตามลำดับ: อาวุธ 13 → หมวก 16 → โล่ 2

## Style (all three kinds)
- Same pixel style as the hero sheets (`hero_warrior_default_*`, `hero_mage_default_*`): 1 px dark outline in a dark shade of the neighbouring colour, light from the top-left, 2–3 tones per material, crisp, no anti-aliasing, no soft gradients.
- At most 12 colours per file, transparent background (alpha 0 or 255 only), no ground shadow, **no glow and no sparkles** (the game adds enhancement glow itself later), no text, letters or numbers.
- Fanciness follows the item's value, without glow: **plain** = natural iron, wood, leather or cloth only · **trimmed** = plus one coloured wrap, band or small gem · **fancy** = plus gold or silver fittings and a clear gem · **grand** = the richest shape and palette, ornate fittings, a big gem or emblem.
- Original designs, all ages: no skulls, bones, blood or real religious symbols; our 8-ray sun emblem where a holy or sun mark is needed.
- These pictures define how each item looks on the hero. When the item icons are redrawn later (after the N19 style test), the icons follow these shapes. Where an icon `icon_gear_<name>.png` already exists, keep the same design idea and colours so the bag and the hero agree.

## Size and saving
| Kind | File | Grid | Anchor (pixel, from 0 at top-left) | Save as |
|---|---|---|---|---|
| Weapon | `wpn_<look>.png` | 24×48 | grip centre **(12, 30)** | exact ×4 blow-up, 96×192 |
| Hat | `hat_<look>.png` (don't double `hat_`: `helm_iron` → `hat_helm_iron.png`, `hat_cloth` → `hat_cloth.png`) | 32×32 | front brim centre **(16, 22)** | exact ×4 blow-up, 128×128 |
| Shield | `off_<look>.png` | 24×24 | shield centre **(12, 12)** | exact ×4 blow-up, 96×96 |

Save into `art/incoming/`. Check each with `npm run art -- --out=<scratch> art/incoming/<file>`: it must print `exact x4 pixel grid -> 24x48` (weapons), `-> 32x32` (hats) or `-> 24x24` (shields). True-size files are not accepted by the pipeline for these names, so always save the ×4 blow-up.

## Weapons (13) · `wpn_<look>.png`
Drawn **upright**: blade tip or staff head pointing straight up, handle down. The game rotates the picture around the grip pixel (12, 30) to each frame's angle and draws the hero's fist over the handle, so the handle must pass through (12, 30) and be 2–3 px wide there. Lengths in game pixels (whole weapon): sword ~22 · greatsword ~32 · axe ~28 · club ~26 · wand ~15 · staff ~30 (the hand holds the middle of the staff). Keep the weapon within columns 2–21 and centred on column 12.

| File | Item | Value | Description |
|---|---|---|---|
| `wpn_sword_iron.png` | Iron Sword (Warrior) | plain | **The sword in the Warrior's current sheets**, redrawn upright: grey steel blade with a light edge line, small gold guard, brown leather grip, round pommel. When this file exists it replaces that sword, so match it closely. |
| `wpn_sword_knight.png` | Knight Sword (Warrior) | trimmed | Bright silver-blue blade, gold crossguard, deep-blue wrapped grip, a small blue gem in the guard. |
| `wpn_sword_slime.png` | King Slime's Jelly Sword (Warrior, boss drop) | trimmed | Blade of firm green jelly (light green core, darker edge, one shine pixel), green-gold guard, dark brown grip, a small green gem. Cute, not dripping. |
| `wpn_greatsword_iron.png` | Iron Greatsword (Warrior, two-handed) | plain | Long broad dark-steel blade, plain iron crossguard, long leather grip with room for two hands. |
| `wpn_greatsword_sun.png` | Sun Greatsword (Warrior, two-handed) | grand | Gold-steel broad blade, crossguard shaped like short sun rays with our 8-ray sun emblem in the middle and an orange gem at its centre, red wrapped grip, gold pommel. |
| `wpn_axe_battle.png` | Battle Axe (Warrior, two-handed) | fancy | Wooden haft with dark leather wraps and brass rivets, a broad grey-steel crescent axe head on one side with a bright edge, a short rounded back. |
| `wpn_club_chief.png` | Bandit Chief's Club (Warrior, two-handed, boss drop) | trimmed | Thick knotted wooden club widening toward the top, two iron bands with round studs, dark wrapped handle. Rough but not cruel. |
| `wpn_wand_oak.png` | Oak Wand (Mage) | plain | Short oak wand, brass ferrule near the top, a small lavender-blue stone at the tip. |
| `wpn_wand_crystal.png` | Crystal Wand (Mage) | trimmed | Slim purple-grey handle with silver fittings, a long pale-blue crystal shard as the tip. |
| `wpn_staff_oak.png` | Oak Staff (Mage) | plain | **The staff in the Mage's current sheets**, redrawn upright: brown oak shaft, small knot head holding a lavender-blue stone. When this file exists it replaces that staff, so match it closely. |
| `wpn_staff_slime.png` | Crowned Slime Staff (Mage, boss drop) | trimmed | Green-tinted wooden shaft, topped by a round green jelly orb wearing a tiny gold crown. |
| `wpn_staff_arcane.png` | Arcane Staff (Mage) | fancy | Deep-blue shaft with gold bands, head of curved gold prongs holding a violet gem. |
| `wpn_staff_star.png` | Starfall Staff (Mage) | grand | Long gold staff with a silver spiral below the head, topped by a big five-point star crystal in pale yellow and white (no glow pixels; the shine comes from tone). |

## Hats (16) · `hat_<look>.png`
Seen from the same 3/4 front-right angle as the hero. The front brim centre (where the hat meets the forehead) is pixel (16, 22). A hat must cover the standard head of the Master Plan: about 22 px wide (columns 5–27) and 12 px tall above the brim (rows 10–22).

**Height limit (corrected 2026-12-05, read before drawing any hat):** every pixel of every hat, outline included, stays inside **rows 10–31** of the 32×32 canvas, at most 12 rows above the brim row 22. **Nothing in rows 0–9.** This is the same as the standard skull above (rows 10–22): the skull is also the ceiling. The N20 Mage head reaches the top of its 64×64 frame (brim on frame row 12), so anything in canvas rows 0–9 would be cut off on the Mage, and `hat_cloth` is the Mage's default hat.

**Keep the eyes clear:** the brim's lower edge across the forehead, outline included, stays at row 24 or above. The Mage's eyes start 3 rows below the brim point (the Warrior's too), so a brim that drops lower covers them. Hoods, veils and band tails hang at the sides and back of the head, not across the eyes. Because the skull fills the whole height:
- **Pointed hats** (`hat_cloth`, `hat_wizard`, `hat_spore`) don't rise: the soft tip folds back over the back of the head, toward the left, in about columns 2–10, rows 10–15.
- **Horns and feathers** (`hat_helm_horned`, `hat_feather`, `hat_moon`, the brimmed hats) sweep back, not up, and stay inside rows 10 and below. Crown points and the tiara stay short.
- Hoods, veils and band tails may still hang down to row 31.
The Warrior has more room above his head, but one hat set that fits both classes is simpler, so no per-class files are needed for height. The paper-doll chat is reshaping the code-drawn placeholder hats to the same limit. Hats that cover the head (helmets, hoods, the mushroom cap, pointed hats, the brimmed hat) hide the hair above the brim; the game erases that hair itself. Headbands, the circlet and the crown sit on the hair, so draw only the band or ring.

**One hat set for every class.** Every class has the same Master Plan head (the N20 Mage head is drawn at full size), so draw each hat once for that standard skull. Never shift or resize a hat in the art to suit one class: the game places it on each class's measured brim point (the paper-doll chat measures them from the base sheets), and code never scales hats because that breaks the 1 px outlines. If a hat still looks wrong on one class in the preview, redraw **only that one** as `hat_<look>_<class>.png` (same 32×32 canvas, brim centre (16, 22), ×4 blow-up), for example `hat_helm_iron_mage.png`. The game prefers that file for that class automatically, with no code change. Say in the notes which ones you made and why.

| File | Item | Value | Description |
|---|---|---|---|
| `hat_helm_iron.png` | Iron Helm (Warrior) | plain | Round grey iron helmet with short cheek guards and a row of rivets along the rim. |
| `hat_helm_horned.png` | Horned Helm (Warrior) | trimmed | Steel helmet with two short curved cream horns and a thin gold rim. If the N19 style test helm has been approved, follow its design. |
| `hat_helm_caravan.png` | Caravan Guard Helm (Caravan Guard set) | plain | Bronze-brown open helmet with a blue cloth band around it (the set's blue). |
| `hat_cloth.png` | Cloth Hat (Mage) | plain | **The purple pointed wizard hat in the Mage's current sheets**, redrawn on this grid (wide brim, soft point folded back over the back of the head within rows 10–15, brown band). It replaces that hat once N20 is in, so match it closely. |
| `hat_wizard.png` | Wizard Hat (Mage) | trimmed | Deep-blue pointed hat with a wide brim, a gold band and a small gold star buckle. |
| `hat_headband_leather.png` | Leather Headband (all) | plain | Brown leather band around the forehead, tied at the back with two short tails. |
| `hat_headband_bandit.png` | Meadow Bandit Headband (Meadow Bandit set) | plain | Moss-green cloth bandana tied at the back, knot and two tails. |
| `hat_circlet_silver.png` | Silver Circlet (all) | fancy | Thin silver ring around the forehead with a small blue gem at the front. |
| `hat_cap_mushroom.png` | Mushroom Cap Hat (all) | trimmed | Round red mushroom cap worn as a hat, cream spots, a cream rim underneath. |
| `hat_crown_slime.png` | King Slime's Crown (all, boss drop) | grand | Gold crown with rounded points topped by small green jelly gems, one bigger green gem at the front. |
| `hat_veil_queen.png` | Mushroom Queen's Veil (all, boss drop) | grand | Small gold tiara with a violet gem, and a soft pink-magenta veil hanging behind the head to the shoulders (modest; the face stays visible). |
| `hat_chief.png` | Bandit Chief's Hat (all, boss drop) | trimmed | Brown wide-brimmed hat with a red band, a small silver round badge (no skull) and a short red feather tucked into the band, swept back (inside rows 10 and below). The Thai item name is "feathered hat". |
| `hat_hood_leather.png` | Leather Hood (Archer, Assassin; prep) | plain | Brown leather hood framing the face, hanging to the neck. |
| `hat_hood_shadow.png` | Shadow Hood (Assassin; prep) | trimmed | Near-black hood with a violet trim line. Face stays visible. |
| `hat_hood_sun.png` | Sun Hood (Cleric; prep) | trimmed | Cream-white hood with gold trim and our small 8-ray sun emblem on the front. |
| `hat_feather.png` | Feathered Cap (Archer; prep) | trimmed | Green cap with a short brim and one red-orange feather sweeping back. |

## Shields (2) · `off_<look>.png`
Shield face toward the front-right at 3/4 like the hero, centre at (12, 12), at most about 16 px wide; it may be up to 22 px tall.
| File | Item | Value | Description |
|---|---|---|---|
| `off_shield_wood.png` | Wooden Shield (Warrior) | plain | **The round red shield in the Warrior's current sheets** (red face, silver rim, our gold sun emblem), redrawn on this grid. It replaces that shield once N20 is in, so match it. |
| `off_shield_tower.png` | Tower Shield (Warrior) | trimmed | Tall rounded-rectangle shield, blue-steel face, gold rim, a simple blue emblem (a plain diamond or our sun, no letters). |

## Added 2026-12-05 after the 30-set catalog round (8 now + 6 later)
The paper-doll chat added looks for the new Mushroom Forest Warrior and Mage sets (palettes in `WEAPON_LOOKS` / `HAT_LOOKS` / `OFFHAND_LOOKS` of `src/data/gearLooks.ts`, each marked with its set). **Same rules as above:** weapons 24×48 with the grip centre at (12, 30), hats 32×32 with the front brim centre at (16, 22), shields 24×24 centred at (12, 12), all delivered as exact ×4 blow-ups. If you already started N21, finish the original 31 first, then draw these in the same session and add them to the same preview (one extra row per kind). `dagger_iron` is gone (its item was removed); it was never in this list.

**Needed now (Warrior and Mage can wear them):**
| File | Item (set) | Value | Description |
|---|---|---|---|
| `wpn_sword_fang.png` | Wolf Fang Sword (Wolfhide) | plain | Slightly curved sword with a bone-grey blade (`#5e5a50` → `#f4f0e4`), dark hide-brown grip (`#3e2418`/`#86553a`), plain iron guard. |
| `wpn_sword_alpha.png` | Alpha Warden Sword (Alpha Warden) | trimmed | Silver blade (`#4a4f5e` → `#f4f6fa`), gold guard, deep-violet grip (`#2a1a4a`/`#4a2f80`), a small teal gem (`#2a9a90`/`#6fe3d6`) in the guard. |
| `wpn_wand_twig.png` | Twig Wand (Glowcap) | plain | A crooked twig wand in dark wood (`#3e2418` → `#ad7a55`), a mossy green wrap (`#24382a`/`#3a5a3a`), a tiny teal glowing bud at the tip (`#6fe3d6`). |
| `wpn_wand_spore.png` | Spore Wand (Spore Court) | trimmed | Twilight-purple wand (`#2a1640` → `#b48ad8`), gold bands, a pink gem tip (`#c04f86`/`#ffb0d8`). |
| `hat_helm_hide.png` | Wolfhide Helm (Wolfhide) | plain | Wolf-grey round helm (`#5e626e`/`#8a8f99`/`#c4c8d0`) with a brown hide trim band (`#3e2418`/`#86553a`). Rounded, friendly. |
| `hat_spore.png` | Spore Hat (Spore Court) | trimmed | Purple pointed hat (`#4a2f63`/`#7a4fa3`/`#b48ad8`) with a gold band and a small teal gem on the band. Same brim rule as `hat_wizard`. |
| `off_shield_hide.png` | Wolfhide Shield (Wolfhide) | plain | Round shield of hide brown (`#3e2418`/`#5f3825`/`#86553a`) with a grey metal rim (`#5e626e`/`#8a8f99`). |
| `off_shield_alpha.png` | Alpha Warden Shield (Alpha Warden) | trimmed | Round silver shield (`#4a4f5e`/`#8a8f99`/`#c4c8d0`), gold rim, a teal emblem (`#2a9a90`/`#6fe3d6`): a simple round mark or our sun, no letters. |

**Later (classes not playable yet): draw only if N21 is not running long; otherwise leave them and say so in the `.md`.**
| File | Item (set) | Value | Description |
|---|---|---|---|
| `hat_hood_bat.png` | Batwing Hood (Batwing) | plain | Near-black hood (`#1f1a26`/`#352d40`/`#4f4560`) with a purple trim (`#4a2f63`/`#7a4fa3`), two small rounded bat-ear points. Face visible. |
| `hat_hood_moss.png` | Moss Hood (Moss Tracker) | plain | Moss-green hood (`#24382a`/`#3a5a3a`/`#4f8a4a`) with brown trim (`#3e2418`/`#86553a`). |
| `hat_moon.png` | Moonbow Cap (Moonbow) | trimmed | Night-blue cap with a short brim (`#1a2040`/`#2c3a6e`/`#4a62a8`) and a pale moon-blue feather (`#9ab4e8`/`#ffffff`), like `hat_feather`'s shape. |
| `hat_hood_healer.png` | Moss Healer Hood (Moss Healer) | plain | Sage-green hood (`#5a6650`/`#8a9a78`/`#c4d0b0`) with leaf-green trim (`#3a5a3a`/`#86b870`). |
| `hat_hood_acolyte.png` | Acolyte Hood (Chapel Acolyte) | plain | Linen hood (`#8a8070`/`#b8b0a0`/`#e0d8c8`) with an ochre trim (`#8a5a1c`/`#c99232`). No religious symbol. |
| `hat_highway.png` | Highwayman Hat (Highwayman) | trimmed | Dark wide-brimmed hat (`#1f1c24`/`#35303e`/`#524a5e`) with a gold band (`#c97a1a`/`#ffd24a`) and a small red stone (`#962424`/`#cf3d2e`). No skull. |

## Preview
`docs/art-previews/n21-gear-overlays.png` at ×6 on `#7aa05a`:
- the 13 weapons upright in a row, each with its grip pixel marked by a small cyan cross;
- the 16 hats on the Warrior **and** on the Mage base idle frame 0 (the N20 sheets), each hat's (16, 22) placed on the class's brim point: Warrior 30,20 · **Mage 31,12** (measured on the N20 Mage idle frame 0 and corrected by the paper-doll chat so the brim clears the eyes). Draw the 64×64 frame edge in the preview so any hat pixel cut off on the Mage is visible. Show any `hat_<look>_<class>.png` next to its shared version;
- the 2 shields on the Warrior idle frame 0 at the shield centre (21.5, 37.5);
- one row with each weapon held in the Warrior or Mage idle frame 0: rotate the weapon by the frame's angle (Warrior 26°, Mage -4°, clockwise from up) around its grip and put the grip on the hand point (Warrior 42,36 · Mage 16,29), nearest-neighbour.
Plus a short `docs/art-previews/n21-gear-overlays.md` with colours per file, anything off-spec, and every class-specific hat you made and why.

Keep adding to `docs/art-previews/n21-gear-overlays.json`: every asset entry needs `file`, `grid` (logical size, e.g. [32, 32]) and `scale` (4). Claude added `"scale": 4` to the 13 weapon entries on 2026-12-05; keep it when you rewrite the file.

## Steps for Codex
1. Work on `codex/night-art` in `D:\UPCLASS-CODEX`: `git fetch origin`, merge `origin/auto/v0.2.0`.
2. Read `AGENTS.md` and `docs/01-art-bible.md`. Do N20 first if it is still open.
3. Draw in the order weapons → hats → shields; you may push each group when it passes its checks (one status line per group).
4. Don't edit `art/asset-selection.json`, `src/`, `tools/`, `public/assets/` or `docs/tasks.md`.
5. Add your "start" and "done" lines in `coord/codex-status.md`, commit and push `codex/night-art`.

## After the files arrive (Claude does this)
Claude merges `codex/night-art`, runs `npm run art` into `public/assets/`, registers group N21, and checks the hero in the hub with each weapon, hat and shield equipped. The game picks up each file by name (`heroGearArtFiles` in BootScene); no code change is needed.
