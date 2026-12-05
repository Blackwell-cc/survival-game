# บอสประจำด่าน ป่าเห็ด 8 ตัว (สำหรับ Codex · งาน N23)

> ต่อจาก N22 (`art/prompts/31-stage-bosses-meadow.md`) · บอสท้ายด่าน 8 ตัวของ **ป่าเห็ด (โซน 2)** ด่าน 1–4 และ 6–9 · ตอนนี้เกมใช้มอนต้นแบบขยายใหญ่ย้อมสีแทน ไฟล์ไหนมาเกมใช้ไฟล์นั้นเอง · ข้อมูลบอสอยู่ใน `docs/03-stages-monsters.md` ข้อ 6

## Spec
**Exactly the same spec as prompt 31** (read its "Spec" section): `boss_<id>_move_2f.png`, 320×160, two 160×160 frames, true pixels, facing right, lowest pixel on row 154 in both frames, ≤ 24 colours, no ground shadow, no text, body size about the listed value (±10 %), a bigger and fancier version of the base monster that does not look like a zone boss, original and all ages.

Zone 2 setting: purple-brown wood, mossy greens, teal caps with glowing spots, warm lantern yellow (`tile_forest_a.png`, `prop_mf_*`). Glows are bright pixels and small halo pixels, not soft gradients. Bosses that leave spore puddles (#1, #3, #4, #8) can show a few spore dots around the cap inside the frame.

## Mushroom forest stage bosses (8)
| # | File | Stage · boss | Base monster (look at it first) | Body size | Description and frames |
|---|---|---|---|---|---|
| 1 | `boss_elder_mushroom_move_2f.png` | Mushroom 1 · Elder Mushroom (`elderMushroom`, slows with spore puddles) | `mon_mushroom_move_2f.png` | ~114×102 | A very old mushroom: wide faded peach-tan cap (`#ffd9ae` direction) with pale worn spots and a few lichen patches, a long droopy moss beard, bushy white eyebrows, a gnarled twig walking stick held in a little stalk-arm. Wise and grumpy, not scary. **Frame 0:** hop down, cap squashed, leaning on the stick. **Frame 1:** hop up, cap lifting. |
| 2 | `boss_bat_matriarch_move_2f.png` | Mushroom 2 · Bat Matriarch (`batMatriarch`, calls bats) | `mon_bat_move_2f.png` | ~122×102 | A big lavender mother bat (`#d7a8ff` direction): fluffy cream chest ruff, very large rounded ears, warm protective eyes, a string of small glowing teal spore beads around the neck. **Frame 0:** wings up. **Frame 1:** wings down. Lowest pixel row 154 in both (the game lifts it). |
| 3 | `boss_sporekeeper_move_2f.png` | Mushroom 3 · Sporekeeper (`sporekeeper`, spore puddles, calls mushrooms) | `mon_mushroom_move_2f.png` | ~122×109 | A sky-blue mushroom (`#9fd2ff` direction) whose cap rim carries a ring of round spore pods with glowing pale dots, a mossy satchel strap across the stalk, small spore puffs (dots) floating above the cap. Calm, watchful eyes. **Frames:** hop down and up like the base. |
| 4 | `boss_glow_guardian_move_2f.png` | Mushroom 4 · Glow Guardian (`glowGuardian`, big slam, spore puddles, calls bats) | `mon_mushroom_move_2f.png` | ~129×116 | A sturdy mint-green mushroom (`#bfff9f` direction) with brightly glowing spots, a crest of three small glowing mushrooms on top of the cap, a round bark shield on one stalk-arm, a firm protective face. **Frames:** heavy hop down and up, the shield bobbing. |
| 5 | `boss_shadow_wolf_move_2f.png` | Mushroom 6 · Shadow Wolf (`shadowWolf`, calls wolves) | `mon_wolf_move_2f.png` | ~130×103 | The wolf in deep dusk blue-violet (`#7a7aa6` direction): soft fur tufts trailing off the back and tail like wisps (fur, not smoke), a few tiny pale star-speckles in the fur, glowing pale-violet eyes, cream belly darkened to lilac. Mysterious, not scary. No mane mushrooms, no scar. **Frame 0:** stretched run. **Frame 1:** gathered step. |
| 6 | `boss_nightwing_move_2f.png` | Mushroom 7 · Nightwing (`nightwing`, calls bats) | `mon_bat_move_2f.png` | ~130×108 | A large purple night bat (`#8a66b4` direction): very wide wings whose membrane has tiny star-like light dots, a pale crescent-moon mark on the chest, glowing yellow eyes, a little tuft on the head. **Frame 0:** wings up. **Frame 1:** wings down. |
| 7 | `boss_packmaster_move_2f.png` | Mushroom 8 · Packmaster (`packmaster`, big slam, calls wolves) | `mon_wolf_move_2f.png` | ~140×111 | A big ginger-orange wolf (`#ffc789` direction): a thick fluffy neck ruff, a braided leather band with wooden beads round the neck, a bushy tail, a strong jaw and confident amber eyes, cream belly. Different from the grey Wolf Alpha. **Frames:** heavy run and gathered step. |
| 8 | `boss_giant_mushroom_move_2f.png` | Mushroom 9 · Giant Mushroom (`giantMushroom`, the biggest slam, spore puddles, calls mushrooms) | `mon_mushroom_move_2f.png` | ~152×136 | A towering mushroom with a huge rosy-red cap (`#ffa5a5` direction) and big cream spots, a thick sturdy stalk with root-like feet, two small mushrooms growing from its shoulders, moss on the cap edge, a stern face. The largest stage boss; keep it inside the 160 frame with a few pixels to spare. No crown. **Frames:** big hop down (squash) and up. |

## Preview
`docs/art-previews/n23-stage-bosses-mushroom.png` at ×3 on `#3e5a3a`: each boss frame 0 next to its base monster frame 0 at the same scale, plus the Mushroom Queen frame 0 at one end for size. GIF `n23-stage-bosses-mushroom.gif` (300 ms per frame) and a short `.md` with colours and body sizes.

## Steps for Codex
1. Work on `codex/night-art` in `D:\UPCLASS-CODEX`: `git fetch origin`, merge `origin/auto/v0.2.0`. Do N22 first if it is still open.
2. Same reading, checks and rules as prompt 31 (`2 frames of 160x160, copied unchanged`, lowest row 154).
3. Don't edit `art/asset-selection.json`, `src/`, `tools/`, `public/assets/` or `docs/tasks.md`.
4. Add your "start" and "done" lines in `coord/codex-status.md`, commit and push `codex/night-art` (in two halves is fine: mushrooms, then bats and wolves).

Manifest note: in the JSON, give every asset `file`, `size` ([320, 160]), `cell` (160) and a `frames` array, one entry per frame: `{ "name": "move-0", "baseline": 154, "bounds": { "x0", "x1", "y0", "y1" } }` (inclusive). The registry needs `frames`; Claude added it to the N22 file on 2026-12-05.

## After the files arrive (Claude does this)
Claude merges, runs `npm run art`, registers group N23 and checks a few bosses in their stages.
