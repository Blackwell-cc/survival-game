# N54 — Prologue dragon lair: concept options first (Part A), production later (Part B)

Owner request, 2026-12-06 (Claude main builder chat). New work for the prologue; it does not replace HERO5, N53, MAP-TEX or MAP-POI. Part A is ready now. **Part B must not start until the owner has chosen from Part A** and Claude has marked Part B ready in `coord/codex-queue.md`.

## The story this art serves (owner-approved plan)

When a new player creates a character, a short prologue plays before stage 1:

1. A few story frames: long ago a dragon scorched the land.
2. The player controls a **legendary, max-level hero of the class they just picked** inside the dragon's lair. Waves of the dragon's guardians charge in, chests give over-the-top "legend form" skills, and the screen fills with effects.
3. The dragon boss fights back hard and summons more guardians. At 30% HP a cutscene plays: the dragon unleashes its ultimate attack and the hero dissolves into light (all ages: no blood, no corpse).
4. The dragon stays free. Years later the hero is reborn at level 1, and the game starts at stage 1. The dragon waits at the last stage of the game; defeating it is the long-term goal.

## What the owner asked for (their words, translated)

- **Not stage 1.** The prologue needs its own map that looks like a late-game, boss area: legendary, like a dragon's nest.
- **Lots of minions**, but they must look strong, cool and expensive, like an elite guard protecting the dragon. Not cheap fodder.
- **The boss must be awe-inspiring.**
- Codex designs and creates these characters.

This scene must read as clearly above the meadow and mushroom zones: richer materials, gold, glow, scale. It is also likely to become a promotional clip, so first impressions matter.

## Hard rules (AGENTS.md, docs/01-art-bible.md)

- **Original IP only.** No dragon, minion or place that resembles another game or film (for example nothing like Smaug, Alduin, Deathwing, Bahamut, Monster Hunter elder dragons, Ragnarok monsters). `art/references/` is mood only, never traced or shipped.
- **All ages.** No gore, no blood, no corpses or skull piles. Defeated things break into light or particles. Use treasure, broken armour, ancient statues and scorch marks for drama instead.
- **No real religious symbols.** The game's own sun emblem (circle with 8 short rays) is the only holy symbol. Guardians are not priests or cultists.
- Pixel art per the art bible: 3/4 front view facing right, light from the top left, 1 px outline in a dark shade of the main colour (not pure black), crisp pixels, no anti-aliasing in canonical files. Readable on a phone screen.
- Hero scale for proofs: use the delivered **HERO5** sprites at true in-game size (native192, body150, drawScale 0.5, origin 169/192; about 126 px neutral body at Full HD), the same convention as prompt 59. The game camera always shows 640 world px of height.

## Part A — concept options (ready now)

Preview images only. **Nothing in Part A is canonical art**: no files in `art/incoming/`, `public/assets/` or the selection registry.

### A1. `docs/art-previews/n54-dragon-options.png` — three dragon bosses

Three original designs, labelled A, B, C. For each:

- a full-body pose at true game scale beside a HERO5 hero, and a larger detail view;
- a small thumbnail of its **ultimate pose** (rearing up, charging a world-ending attack) so the 30% cutscene can be judged;
- palette swatches and a one-line concept.

Scale: an end-game dragon, far bigger than the 160×160 stage bosses. Aim for a body about 4–5 times the hero's height (roughly 200–260 world px long), so it dominates the arena without leaving the screen. Show it in the 640 px tall camera frame once.

Directions to explore (make them clearly different from each other):

- **A:** an ancient ember dragon: obsidian scales, molten-gold seams, a crown of horns.
- **B:** a storm dragon: dark slate and indigo, violet lightning running through the wing membranes.
- **C:** your own direction that contrasts with A and B (for example pale moon crystal).

### A2. `docs/art-previews/n54-guardian-options.png` — dragon guardians, three roles × two options

Six designs (roles 1–3, options a/b). Each must look premium: quality armour, gold trim, glowing gems or eyes, a clear silhouette. They come in large numbers, so each must stay readable at its in-game size, shown beside a HERO5 hero:

1. **Melee guard:** an armoured dragon-knight (halberd or greatsword). In-game body about 52 px in a 64 cell, plus a captain variant at about 80 px in a 96 cell.
2. **Swarm:** a small winged drake that rushes in numbers. In-game body about 36 px in a 48 cell.
3. **Ranged:** an ember warden that throws fire from a staff or brazier (not a priest). In-game body about 52 px in a 64 cell.

Tie their colours and materials to the dragon options, so any guard set can sit beside any dragon. Note which dragon each set suits best.

### A3. `docs/art-previews/n54-lair-mood.png` — two arena moods in the real game camera

Each is a 16:9 frame in the game's top-down 3/4 camera, with a HERO5 hero at true scale in the centre, a few guardians and part of the dragon:

- **A:** a volcanic obsidian hall: a gold hoard, glowing lava cracks, giant dragon statues and pillars.
- **B:** a ruined temple on a mountain peak: storm sky, broken colossal stairs or bridge, wind-torn banners with the sun emblem or plain patterns.

The walkable middle must stay calm and readable (hundreds of monsters and full-screen effects will sit on it). Put the detail at the edges. It must feel like the final area of the game.

### A4. `docs/art-previews/n54-concept.md`

One short paragraph per option, original name suggestions for the dragon and the guardians, and a list of what Part B would produce for each choice.

### Part A process

1. Make A1–A3, check them yourself at 100% and at phone size, and write A4.
2. Publish the previews to GitHub (`codex/night-art`, the head's normal flow) and report the three image links to the owner in Thai, in simple words: "เลือกมังกร A/B/C · องครักษ์แต่ละบทบาท a/b · บรรยากาศ A/B (ผสมได้)".
3. **Stop and wait.** Record only the owner's actual choice. If they ask for changes, revise the chosen option. Never guess a choice.

## Part B — production (draft, waits for the owner's choice)

Claude confirms exact cell sizes and converter support before this is marked ready: `tools/pixelate.mjs` accepts sheet cells up to 256 today, and a double-density dragon of about 256 world px needs 512 cells, so Claude changes the converter first. Draft scope:

- **Dragon boss sheets:** hover/idle 4f, move 4f, claw or bite 4f, breath charge 4f, ultimate (rear up and charge) 6f, hurt 2f. Double pixel density like HERO5.
- **Guardians:** each chosen role with move 4f and attack 4f, plus the melee captain variant. Death is a burst of light done in code.
- **Lair map:** ground tiles at double density (128 cells, tileable) and 12–16 edge props (pillars, statues, treasure piles, lava-crack decals, braziers) with the floor-shadow convention of MAP-TEX.
- **Later, separate tasks:** the dragon's ultimate VFX, the hero dissolving into light, and the story frames (after the owner approves the story text).

## Work boundaries

- Own only `art/source/n54/*` and `docs/art-previews/n54-*`.
- Do not edit `src/`, `tools/`, `public/assets/`, `art/incoming/`, `docs/tasks.md`, the selection registry or another task's files. The head updates queue/status and publishes.
- Preview sheets may carry labels (A/B/C, a/b, short captions). Canonical art in Part B carries no text.
