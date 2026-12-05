# วาด NPC หมู่บ้าน 8 ตัวใหม่ (ตัวเดินในหมู่บ้าน) (สำหรับ Codex · งาน N17)

> เจ้าของลองเล่น 2026-12-05 แล้วบอกว่า NPC ในหมู่บ้าน "ดูแปลกมาก" · รูปหน้าในกล่องคุย (N14) สวยแล้ว แต่ตัวที่ยืนในหมู่บ้าน (N1c) ดูเป็นคนละเกมกับฮีโร่ · งานนี้วาดใหม่ทั้ง 8 ตัว **ใช้ชื่อไฟล์เดิม ทับไฟล์เดิม** ไม่เก็บของเก่าไว้ใช้ภายใต้ชื่ออื่น (ของเก่าอยู่ในประวัติ Git แล้ว)

## What is wrong with the current sheets (Claude checked them at ×8)
- **The face reads as a side profile with a beak.** The nose and mouth are a separate outlined blob sticking out past the cheek on the right, and the only eye is a slanted closed line. At game size it looks like a duck bill.
- **The head is a flat box,** about 17 px wide with square corners. The hero's head is a rounder 21 px with big expressive eyes.
- **The body is stacked rectangles** with flat 2-tone colour and stiff stub arms. The hero has rounded shapes and 3–4 shades per material.
- **Frame 1 barely moves** (75–165 changed pixels; the hero's idle changes about 750), so the breathing is invisible.
- They were built from rectangles by `art/source/10-hub-npcs.mjs`. Don't reuse that approach or that script.

## What we want
Each NPC must look like it belongs in the same game as `hero_warrior_default_idle_2f.png` and `hero_mage_default_idle_2f.png`, and be clearly the same person as their N14 portrait (`art/incoming/portrait_npc_*.png`, prompt `23-npc-portraits.md`): same hair, skin, clothes, colours and personal item.

## Steps for Codex
1. Work on `codex/night-art` in `D:\UPCLASS-CODEX`. First `git fetch origin` and merge `origin/auto/v0.2.0` and `origin/main`: the hero sheets, portraits and this prompt are there.
2. Read `AGENTS.md`, `docs/01-art-bible.md` (Master Plan, "ภาพตัวละคร 2 ระดับ", "กติกาการวาด") and your N14 notes (`docs/art-previews/n14-npc-portraits.md`).
3. **Proportions from the hero, not from the old NPCs.** Put `hero_warrior_default_idle_2f.png` frame 0 on a grid and use only its body as the size guide (not its armour, cape, sword or face):
   - Top of the hair on row 9, chin on row 27: the head with hair is **about 19 px tall and 19–22 px wide, about 40% of the body height**, rounded, not square.
   - Neck/shoulder line around row 29, waist around rows 40–42, short legs, shoes on rows 52–54. **Lowest pixel on row 54 in both frames.** Body height 46 px (rows 9–54). A hat, helmet top, bun, spear or staff may rise above row 9, up to row 3 (like the Mage hat).
   - Stand the body around x = 32 in each 64 px cell, with nothing touching the cell edges.
4. **Face, three-quarter view facing right, like the hero and the N14 portraits:**
   - Both eyes visible. Near (right) eye about 2 px wide × 3 px tall, far eye 1–2 px wide, each dark with a 1 px light highlight near the top. Friendly, open eyes (no sleepy slanted lines).
   - Nose: at most one or two shaded skin pixels inside the face outline. **No nose, mouth or chin sticking out past the cheek line.** Mouth: 1–2 px, a small smile.
   - Cheek blush of 1–2 px is welcome. Beards and moustaches sit on the face, they don't stick out like a snout.
5. **Body:** rounded silhouette, small visible hands (2–3 px), arms that bend. 3 shades per material (light from the top-left, base, shadow), a 1 px dark outline in a dark shade of the neighbouring colour (not pure black), at most 16 colours per NPC, no anti-aliasing, transparent background (alpha 0 or 255 only), no ground shadow (the game draws it), no white sticker rim.
6. **Frame 1 = a visible breath:** head, shoulders, arms and the held item 1 px lower than frame 0; hair ends, ponytail, apron hem or beard tip swing 1 px. Feet stay on row 54. Aim for at least 250 changed pixels between the frames.
7. Each NPC needs its own silhouette so players tell them apart from far away (helmet and spear, round belly, long beard and staff, hammer on shoulder, ponytail, bun and mug). Keep the head size and feet row the same for all eight; only the elder may stoop 1–2 px lower.
8. True pixels at the final size: each file is **128×64** (two 64×64 frames left to right, not blown up), facing **right** (the game flips for left).
9. Check each file with `npm run art -- --out=<scratch> art/incoming/<file>`; it must print `2 frames of 64x64, copied unchanged`.
10. Preview `docs/art-previews/n17-npc-sprites-redo.png` on the hub grass colour `#7aa05a`, everything at **×4**:
    - row 1: Warrior idle frame 0, Mage idle frame 0, then the 8 new NPCs frame 0, all on the same ground line;
    - row 2: the same 8 NPCs frame 1;
    - row 3: each NPC's N14 portrait under them (×2 is fine there), so Claude can check they match;
    - plus a GIF of all 8 idle loops at ×4 (about 0.5 s per frame).
11. Delete `art/source/10-hub-npcs.mjs` (Git keeps it) so nobody regenerates the old sheets, and keep your new source as `art/source/26-npc-sprites.mjs` or similar.
12. Registry: record the redo in `art/asset-selection.json` so each of the 8 filenames appears once, pointing at this prompt and the N17 preview (move them out of the N1c group into a new N17 group). Run `npm run art:registry`. Mark them ready to integrate; Claude reports the in-game check.
13. Add your "start" and "done" lines in `coord/codex-status.md`, commit and push `codex/night-art`.

## List (same files, replaced in place)
| # | File | NPC | Look (match the N14 portrait) |
|---|---|---|---|
| 1 | `npc_guard_idle_2f.png` | gate guard | Brown skin, short black hair under a round steel helmet, blue tunic with gold buttons and the small 8-ray sun emblem on the chest, blue trousers, brown boots. Holds a tall spear upright in the front hand; the tip is rounded and blunt. A friendly grin. |
| 2 | `npc_apothecary_idle_2f.png` | potion seller | Young, long straight green hair to the waist, purple robe with a cream apron, a small blue potion bottle held at chest height in the front hand, two tiny bottles on the belt. |
| 3 | `npc_trainer_idle_2f.png` | class trainer | Older, tan skin, short silver hair and a short silver beard, red coat over light steel shoulder guards, brown belt, arms crossed over the chest, confident smile. |
| 4 | `npc_blacksmith_idle_2f.png` | blacksmith | Tan skin, short orange-red hair, cream shirt with rolled sleeves, brown leather apron to the knees, broad shoulders, an iron hammer resting on the back shoulder. |
| 5 | `npc_stylist_idle_2f.png` | wardrobe stylist | Pink ponytail with a gold tie swinging behind the head, pink and cream outfit, a gold measuring tape around the neck with both ends hanging (small tick marks, no numbers). |
| 6 | `npc_merchant_idle_2f.png` | market merchant | Round and cheerful, a green flat cap, small brown moustache, cream shirt, green vest over a round belly, a coin pouch held in the front hand or at the belt. |
| 7 | `npc_elder_idle_2f.png` | village elder | Long silver hair and a long silver beard down to the chest, cream robe, a wooden walking staff taller than the head held in the front hand, slight stoop, kind closed-smile eyes allowed only if the eyes still read as eyes (curved arcs, not slanted lines). No religious symbols. |
| 8 | `npc_innkeeper_idle_2f.png` | innkeeper | Brown hair in a round bun on top, brown dress, a long white-cream apron, holding a wooden mug in the front hand, warm smile. |

All ages and modest: no sharp weapons (only the guard's blunt spear), no revealing clothes.

## After the files arrive (Claude does this)
Claude merges `codex/night-art`, runs `npm run art` into `public/assets/`, checks them in the hub next to the hero (the dev server is restarted because optional art is detected at start), updates the usage in `art/asset-selection.json` and `docs/tasks.md`, and reports. `src/scenes/HubScene.ts` already loads these filenames, so no code change is needed.
