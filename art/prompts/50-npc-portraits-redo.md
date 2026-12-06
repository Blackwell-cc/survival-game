# วาดรูปหน้า NPC 8 ตัวใหม่ ให้ตรงกับตัว NPC ชุดใหม่ (สำหรับ Codex · งาน N40)

> เจ้าของสั่ง 2026-12-05: "หน้า NPC ตอนคุยกันยังเป็นหน้าเดิม อยากให้อัปเดตเป็นหน้าใหม่ให้หมด" · รูปหน้าในกล่องคุยตอนนี้ (N14) วาดตามตัว NPC ชุดเก่าก่อนวาดใหม่ใน N17 เลยยังมีหน้าปากเป็ด หัวเหลี่ยม และแบนกว่าตัวในหมู่บ้าน · **วาดใหม่ทับชื่อไฟล์เดิมทั้ง 8 ไฟล์** เกมโหลดเองไม่ต้องแก้โค้ด

## What is wrong now
- The 8 portraits (`portrait_npc_*.png`, N14, 48×48) copy the **old** village sprites: the nose and mouth stick out like a beak, the head is a flat box, eyes are slanted lines, 2-tone flat shading. See the left column of `docs/art-previews/n14-npc-portraits.png`.
- The village sprites were redrawn in N17 (`art/incoming/npc_*_idle_2f.png`, preview `docs/art-previews/n17-npc-sprites-redo.png`): round heads, big friendly eyes, 3–4 shades per material, the same style as the heroes. The portraits must now look like **those** people, drawn bigger and with more care than a sprite.

## What we want
- Same person as their N17 sheet in every detail: hair shape and colour, skin tone, clothes and colours, hat, apron, beard, held item (spear, potion bottle, hammer, mug, staff…). Put both side by side while drawing.
- A **bust** (head and shoulders, cut flat at the bottom row), three-quarter view facing **right** (toward the dialog text), a warm friendly expression with a little personality per job (the guard alert and proud, the apothecary gentle, the trainer stern but kind, the blacksmith cheerful, the stylist playful, the merchant salesman grin, the elder wise and calm, the innkeeper welcoming). All ages, modest clothes.
- Quality bar: the hero art and the N17 sprites. Round shapes, big readable eyes with a white catch-light, a soft 3–4 tone ramp per material lit from the **top-left**, a 1 px dark outline (`#1c1725`-ish cool near-black, coloured inner lines allowed), no muddy dithering. The face is the focus: about 28–34 px wide.
- Transparent background outside the character (the game puts the portrait on its own framed panel; N41 will reskin that panel).

## Technical rules
- Exact pixel grid **64×64**, blown up **×12** → **768×768** PNG in `art/incoming/`, same filenames as now. (The grid grows from 48 to 64 so the face can carry more detail; the game shows it at 88–132 px, so nothing else changes.)
- Up to 32 colours per portrait, alpha 0 or 255 only, no text, no glow.
- Check each file with `npm run art -- --out=<scratch folder> art/incoming/<file>`: it must print `exact x12 pixel grid -> 64x64`.

## List (same files, replaced in place)
| # | File | Person (match this N17 sheet) | Mood |
|---|---|---|---|
| 1 | `portrait_npc_guard.png` | gate guard, `npc_guard_idle_2f.png`: round steel cap, blue tunic with the gold sun emblem, spear | alert, proud, a small confident smile |
| 2 | `portrait_npc_apothecary.png` | potion seller, `npc_apothecary_idle_2f.png`: long teal-green hair, purple dress, white apron, small potion bottle | gentle, kind eyes |
| 3 | `portrait_npc_trainer.png` | class trainer, `npc_trainer_idle_2f.png`: grey hair, short beard, red coat with steel shoulder guards, arms crossed | stern but kind, one raised eyebrow |
| 4 | `portrait_npc_blacksmith.png` | blacksmith, `npc_blacksmith_idle_2f.png`: ginger hair, rolled sleeves, brown leather apron, hammer on the shoulder | cheerful grin, a little soot on one cheek |
| 5 | `portrait_npc_stylist.png` | wardrobe stylist, `npc_stylist_idle_2f.png`: pink ponytail, pink-and-cream outfit with gold buttons | playful, a wink or a bright smile |
| 6 | `portrait_npc_merchant.png` | market merchant, `npc_merchant_idle_2f.png`: green cap, moustache, green vest, coin purse | friendly salesman grin |
| 7 | `portrait_npc_elder.png` | village elder, `npc_elder_idle_2f.png`: long white hair and beard, cream robe, wooden staff | wise and calm, soft smile |
| 8 | `portrait_npc_innkeeper.png` | innkeeper, `npc_innkeeper_idle_2f.png`: brown hair in a bun, brown dress, white apron, mug | warm, welcoming |

If a detail above disagrees with the N17 sheet, **the sheet wins**.

## Preview
`docs/art-previews/n40-npc-portraits-redo.png` on a cream panel (`#f6e7c1`):
1. Each portrait at ×3 next to its N17 idle frame 0 at ×4 (so the sizes are comparable), and the old N14 portrait at ×2 (left, small, marked "old").
2. All 8 at ×2 in a row, the size the game shows them on a phone.
Plus `docs/art-previews/n40-npc-portraits-redo.md` (colours per file, anything you bent) and `docs/art-previews/n40-npc-portraits-redo.json` with one entry per file: `{ "file": "portrait_npc_guard.png", "grid": [64, 64], "scale": 12, "colors": n }` (bare filename, no folder).

## Steps for Codex
1. Work in `D:\UPCLASS-CODEX` on `codex/night-art`: `git fetch origin`, merge `origin/auto/v0.2.0`.
2. Read `AGENTS.md`, `docs/01-art-bible.md`, `docs/art-previews/n17-npc-sprites-redo.md` and this file.
3. Draw the 8 portraits, check each with `npm run art -- --out=<scratch>`, make the preview, `.md` and `.json`.
4. Don't edit `art/asset-selection.json`, `src/`, `tools/`, `public/assets/` or `docs/tasks.md`.
5. Add "start" and "done" lines with the code N40 in `coord/codex-status.md`, commit and push `codex/night-art`.

## After the files arrive (Claude does this)
Claude merges, runs `npm run art`, replaces the 8 canonical portraits (group N14 → N40 in `art/asset-selection.json`), and checks every NPC's talk box in the village.
