# N54 — Prologue dragon lair: concept options first (Part A), production later (Part B)

Owner request, 2026-12-06 (Claude main builder chat). New work for the prologue; it does not replace HERO5, N53, MAP-TEX or MAP-POI. Part A is ready now. **Round 2 update (same day):** the owner added the legendary hero's full-gear look (new **A5**) and raised the dragon's size and power. **A1 now waits for the owner's own dragon reference images** (see A1); A2, A3 and A5 go ahead. **Part B must not start until the owner has chosen from Part A** and Claude has marked Part B ready in `coord/codex-queue.md`.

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

Round 2, same day:

- The prologue hero is at the very top of the game: character level maxed (99, the game's cap) and every wearable slot filled with legendary gear at full enhancement. Nothing in the game is stronger.
- The gear must look over the top: fire on the ground under the hero, flames coming off the weapon and gear, an outfit wrapped in fire. Every skill is at its max (legend form) and must look huge.
- The dragon is level 100: as strong and as tough as the legendary hero, so the fight feels close. It is very big and uses many different attacks. Its HP must stand up to the hero's legendary damage (Claude tunes the numbers in code).
- The owner will provide reference images of the dragon they want.

This scene must read as clearly above the meadow and mushroom zones: richer materials, gold, glow, scale. It is also likely to become a promotional clip, so first impressions matter.

## Hard rules (AGENTS.md, docs/01-art-bible.md)

- **Original IP only.** No dragon, minion or place that resembles another game or film (for example nothing like Smaug, Alduin, Deathwing, Bahamut, Monster Hunter elder dragons, Ragnarok monsters). `art/references/` is mood only, never traced or shipped.
- **All ages.** No gore, no blood, no corpses or skull piles. Defeated things break into light or particles. Use treasure, broken armour, ancient statues and scorch marks for drama instead.
- **No real religious symbols.** The game's own sun emblem (circle with 8 short rays) is the only holy symbol. Guardians are not priests or cultists.
- Pixel art per the art bible: 3/4 front view facing right, light from the top left, 1 px outline in a dark shade of the main colour (not pure black), crisp pixels, no anti-aliasing in canonical files. Readable on a phone screen.
- Hero scale for proofs: use the delivered **HERO5** sprites at true in-game size (native192, body150, drawScale 0.5, origin 169/192; about 126 px neutral body at Full HD), the same convention as prompt 59. The game camera always shows 640 world px of height.

## Part A — concept options (ready now)

Preview images only. **Nothing in Part A is canonical art**: no files in `art/incoming/`, `public/assets/` or the selection registry.

### A1. `docs/art-previews/n54-dragon-options.png` — three dragon bosses (waits for the owner's references)

**Do not start A1 until the owner's dragon references exist** in `D:\GAME ONLINE\art\references\` named `ref_n54_dragon_*` (owner's main computer, read only; `art/references/README.md` lists what to take from each). If they are not there yet, do A2, A3 and A5 first and tell the owner in Thai that the dragon is waiting for their pictures. When they arrive, take only the overall feel (size, mood, kind of silhouette, colour direction). Never copy a design, face, horn layout, markings or pose. If a reference comes from another game or film, the result must not be recognisable as that creature.

Three original designs, labelled A, B, C, built from the owner's references and clearly different from each other. For each:

- a full-body pose at true game scale beside a HERO5 hero, and a larger detail view;
- a small thumbnail of its **ultimate pose** (rearing up, charging a world-ending attack) so the 30% cutscene can be judged;
- three small attack thumbnails from its move set (for example a fire-breath line, a wing gust, a tail sweep, fire raining from the sky, a diving charge, a roar that summons guardians);
- palette swatches and a one-line concept.

Scale and power: a level-100 end-game dragon, as strong as the legendary hero and far bigger than the 160×160 stage bosses. The body is about 4–5 times the hero's height, and with wings spread it fills about half of the 640 px tall camera frame (roughly 300–360 world px across), while the hero still has room to fight around it. Show it in that camera frame once.

If the references leave the direction open, use these (make them clearly different from each other):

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

One short paragraph per option (A1, A2, A3 and A5), original name suggestions for the dragon and the guardians, and a list of what Part B would produce for each choice.

### A5. `docs/art-previews/n54-legend-hero.png` — the legendary hero look (Warrior and Mage)

The player plays the prologue as the class they just created, at max level in full legendary gear. Only Warrior and Mage are playable now; the other three classes get their legendary sets when they open.

For each class, two options (a, b):

- the hero in a complete legendary set on every visible slot: weapon, off-hand (Warrior shield; Mage book or orb, or none with a two-handed staff), helmet or hat, armour or robe, legs and boots. Rings are not shown on the body. Gold trim, glowing gems, rich materials: clearly above anything from stages 1–2 and at home in the dragon lair;
- **over-the-top fire effects, drawn as separate layers** so code can animate them: a burning rune circle on the ground under the feet, flames running along the weapon, a fire-wrapped mantle or outfit aura, and floating embers. Option a: gold-orange flame. Option b: a contrasting flame (for example white-gold with a blue core) that still reads as fire;
- shown at true in-game size beside the normal HERO5 hero of the same class (before and after), plus a 2× detail view, once on a dark lair floor and once on meadow grass.

Rules: the class stays recognisable (Warrior: heavy armour, sword and shield; Mage: robe and staff). Modest, all-ages outfits. The sun emblem is the only holy symbol. At phone size the effects must not hide the hero's body or the enemies around them, so keep the ground circle low in contrast at its centre.

Draw each set as one full-body cover over the HERO5 base (the same cover technique the game uses for gacha outfits, docs/06-items-economy.md), so no per-slot alignment is needed. This is power gear from play, not a gacha item. Claude confirms the exact sheet list before Part B.

### Part A process

1. Make A2, A3 and A5 now. Make A1 once the owner's dragon references are in `art/references/`. Check each at 100% and at phone size, and write A4.
2. Publish the previews to GitHub (`codex/night-art`, the head's normal flow). Batches are fine (for example A3 first). Report the image links to the owner in Thai, in simple words: "เลือกมังกร A/B/C · องครักษ์แต่ละบทบาท a/b · บรรยากาศ A/B · ชุดตำนาน Warrior a/b และ Mage a/b (ผสมได้)".
3. **Stop and wait.** Record only the owner's actual choice. If they ask for changes, revise the chosen option. Never guess a choice.

## Part B — production (draft, waits for the owner's choice)

Claude confirms exact cell sizes and converter support before this is marked ready: `tools/pixelate.mjs` accepts sheet cells up to 256 today. The round-2 dragon (about 300–360 world px across) is too large for one double-density sheet, so Claude picks single density, larger cells, or a dragon split into parts, and changes the converter first. Draft scope:

- **Dragon boss sheets:** hover/idle 4f, move 4f, claw or bite 4f, breath charge 4f, wing gust 4f, tail sweep 4f, roar/summon 4f, dive 4f, ultimate (rear up and charge) 6f, hurt 2f. Density and cells as Claude decides above.
- **Legendary hero sets (Warrior and Mage, the chosen options):** full-body covers matching the delivered HERO5 frames (idle 2f, run 4f, attack 3f, hurt 1f), plus looping aura sheets: ground fire circle, weapon flame, mantle flame, embers.
- **Guardians:** each chosen role with move 4f and attack 4f, plus the melee captain variant. Death is a burst of light done in code.
- **Lair map:** ground tiles at double density (128 cells, tileable) and 12–16 edge props (pillars, statues, treasure piles, lava-crack decals, braziers) with the floor-shadow convention of MAP-TEX.
- **Later, separate tasks:** the dragon's ultimate VFX, the hero dissolving into light, and the story frames (after the owner approves the story text).

## Work boundaries

- Own only `art/source/n54/*` and `docs/art-previews/n54-*`.
- Do not edit `src/`, `tools/`, `public/assets/`, `art/incoming/`, `docs/tasks.md`, the selection registry or another task's files. The head updates queue/status and publishes.
- Preview sheets may carry labels (A/B/C, a/b, short captions). Canonical art in Part B carries no text.
