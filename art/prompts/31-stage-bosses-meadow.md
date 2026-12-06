# บอสประจำด่าน ทุ่งหญ้า 8 ตัว (สำหรับ Codex · งาน N22)

> แชต world-zones เพิ่มบอสท้ายด่านให้ทุกด่านที่ไม่ใช่ด่านบอสโซน (ด่าน 5 และ 10) รวม 16 ตัว · ตอนนี้เกมใช้มอนต้นแบบขยายใหญ่ย้อมสีแทนไปก่อน (`makeMiniBossArt` ใน `src/render/zoneArt.ts`) · ไฟล์ไหนมา เกมใช้ไฟล์นั้นแทนเองโดยไม่ต้องแก้โค้ด · งานนี้คือ 8 ตัวของ **ทุ่งหญ้า (โซน 1)** · ป่าเห็ดอยู่ที่ `art/prompts/32-stage-bosses-mushroom.md` (N23) · ข้อมูลบอสทั้งหมดอยู่ใน `docs/03-stages-monsters.md` ข้อ 6 "บอสประจำด่านทั้ง 16 ตัว"

## Spec (same for all 16)
- `boss_<id>_move_2f.png`: **320×160, two 160×160 frames** of the walk/move cycle, one row, left to right, **true pixels** (not blown up), transparent background (alpha 0 or 255 only), **facing right** (the game flips for left).
- **Lowest pixel on row 154 in both frames** (the game stands it at origin y 155/160). Flying bosses too: the game lifts them.
- At most 24 colours per file. 1 px dark outline in a dark shade of the neighbouring colour, light from the top-left, 3–4 tones per material, no anti-aliasing, no ground shadow (the game draws it), no text.
- **Size:** about the "body size" in the list (width × height of the painted pixels). That is the base monster times the boss scale the game uses now, so the hit box and the warning circles keep fitting. ±10 % is fine. For comparison the zone bosses are 125–150 px wide and 110–138 px tall.
- **Each boss is a bigger, fancier version of a monster from its stage.** Keep the base monster's species, shape language, eye style and outline so players recognise it, then add the boss's own features below. Same level of detail and shading as the zone bosses (`boss_bandit_chief_move_2f.png`, `boss_wolf_alpha_move_2f.png`, `boss_slime_king_move_2f.png`, `boss_mushroom_queen_move_2f.png`).
- **Must not look like the zone bosses:** no crown on a slime (that's the Slime King), no red coat with a feathered wide hat or a loot sack (the Bandit Chief), no teal mushrooms in a wolf's mane or a torn ear and scar (the Wolf Alpha), no crown on a mushroom (the Mushroom Queen).
- Original designs, cute but cool, all ages: no blood, gore, skulls, bones or scary faces.
- Only the move cycle is needed. The game shows the slam and call attacks by squashing and stretching this picture, and draws hits, deaths and the called minions itself.

## Meadow stage bosses (8)
| # | File | Stage · boss | Base monster (look at it first) | Body size | Description and frames |
|---|---|---|---|---|---|
| 1 | `boss_big_slime_move_2f.png` | Meadow 1 · Big Green Slime (`bigSlime`) | `mon_slime_green_move_2f.png` | ~122×88 | A huge green slime in the same lime-to-teal colours, glossy, with a lighter inner core where a few swallowed meadow things float (a pebble, a leaf, a tiny daisy), determined eyebrows over the slime's usual eyes, a fat shine highlight top-left, a wobbly darker skirt on the grass. No crown. **Frame 0:** squashed wide and low. **Frame 1:** stretched taller and narrower, mid-hop. |
| 2 | `boss_toxic_slime_move_2f.png` | Meadow 2 · Toxic Slime (`toxicSlime`, leaves poison puddles, calls poison slimes) | `mon_slime_poison_move_2f.png` | ~122×109 | A big purple poison slime with the same green underside and a taller sprout of three leaves on top, a few round green bubbles rising inside and two on its surface, droopy sleepy-grumpy eyes, small green spots on the purple. Bubbles, not drips. **Frames:** squash and stretch like #1. |
| 3 | `boss_warden_slime_move_2f.png` | Meadow 3 · Warden Slime (`wardenSlime`, guards the road, calls green slimes) | `mon_slime_green_move_2f.png` | ~115×83 | A cool sky-blue slime (the green slime shifted to blue, `#8fb4ff` direction) wearing an old mossy stone ring around its middle like a waystone collar, a small flat stone cap with a moss tuft on top, calm stern eyes. **Frames:** squash and stretch, the stone ring tilting a little. |
| 4 | `boss_glutton_slime_move_2f.png` | Meadow 4 · Glutton Slime (`gluttonSlime`) | `mon_slime_poison_move_2f.png` | ~130×115 | A plump orange-peach slime (`#ffb872` direction) with puffed cheeks and a wide happy open mouth (rounded, no teeth), an apple core, a carrot and a few crumbs visible inside its jelly, a smaller leaf sprout on top. Greedy but cute. **Frames:** a heavy squash, then a stretch with the mouth open wider. |
| 5 | `boss_bristle_wolf_move_2f.png` | Meadow 6 · Bristle Wolf (`bristleWolf`, calls wolves) | `mon_wolf_move_2f.png` | ~120×94 | The blue-grey wolf grown big and silver-grey (`#c4c4dc` direction): a ridge of stiff, spiky fur tufts from the head down the back to the tail (fur, not metal), heavy shoulders, cream belly like the base, sharp pale-blue eyes. **Frame 0:** stretched run, front paws reaching. **Frame 1:** gathered step, back arched, bristles standing up. |
| 6 | `boss_bandit_captain_move_2f.png` | Meadow 7 · Bandit Captain (`banditCaptain`, calls bandits) | `mon_bandit_move_2f.png` | ~94×99 | The hooded bandit promoted: hood pushed back to show a red-orange bandana (`#ff9d8a` direction), the same green scarf mask, a riveted brown leather vest, a red sash, a short red half-cape, a curved cartoon short sword in the front hand, a brass whistle on a cord. Lean and quick, not the stocky Bandit Chief. **Frames:** a confident stride like the base bandit's two frames. |
| 7 | `boss_bandit_ambusher_move_2f.png` | Meadow 8 · Bandit Ambusher (`banditAmbusher`, calls archers) | `mon_bandit_archer_move_2f.png` | ~67×91 | The bandit archer as a hidden sniper: a wheat-coloured camouflage cloak with grass and wheat tufts sewn on (`#ffe69a` direction), the hood low, a leaf-patterned face scarf, a tall longbow, a full quiver. **Frame 0:** sneaking step, bow held low. **Frame 1:** the other step, cloak swaying. |
| 8 | `boss_bandit_brute_move_2f.png` | Meadow 9 · Bandit Brute (`banditBrute`, big slam, calls bandits) | `mon_bandit_move_2f.png` | ~108×114 | A huge broad-shouldered bandit in brown (`#cfa27e` direction): the same hood and green scarf mask, a thick padded leather jerkin, leather bracers, a big wooden mallet made from a log with iron bands resting on the shoulder. Heavy and slow, friendly-tough rather than scary, clothed. **Frame 0:** heavy step, mallet on the shoulder. **Frame 1:** the other step, body dipping. |

## Preview
`docs/art-previews/n22-stage-bosses-meadow.png` at ×3 on `#7aa05a`: each boss frame 0 next to its base monster frame 0 at the same scale, plus the Bandit Chief frame 0 at one end for size. Also a GIF of all 8 loops (`n22-stage-bosses-meadow.gif`, 300 ms per frame), and a short `.md` with colours and body sizes per file.

## Steps for Codex
1. Work on `codex/night-art` in `D:\UPCLASS-CODEX`: `git fetch origin`, merge `origin/auto/v0.2.0`.
2. Read `AGENTS.md`, `docs/01-art-bible.md` ("ขนาดในเกม", "แอนิเมชัน") and item 6 of the stage-boss section in `docs/03-stages-monsters.md`.
3. Draw the 8 sheets into `art/incoming/`, check each with `npm run art -- --out=<scratch> art/incoming/<file>` (must print `2 frames of 160x160, copied unchanged`), measure the lowest row and body size, and make the preview.
4. Don't edit `art/asset-selection.json`, `src/`, `tools/`, `public/assets/` or `docs/tasks.md`.
5. Add your "start" and "done" lines in `coord/codex-status.md`, commit and push `codex/night-art`. You may push in two halves (slimes, then wolf and bandits).

Manifest note: in the JSON, give every asset `file`, `size` ([320, 160]), `cell` (160) and a `frames` array, one entry per frame: `{ "name": "move-0", "baseline": 154, "bounds": { "x0", "x1", "y0", "y1" } }` (inclusive). The registry needs `frames`; Claude added it to the N22 file on 2026-12-05.

## After the files arrive (Claude does this)
Claude merges `codex/night-art`, runs `npm run art` into `public/assets/`, registers group N22, and checks a few bosses in their stages. The game picks each file up by name instead of its stand-in.
