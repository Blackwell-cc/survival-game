# N56 — The legendary Mage's skills in a neon look (prologue)

Owner request, 2026-12-06 (Claude main builder chat), translated:

> "Make the Mage's skills, the meteor and the others, a neon colour theme. Keep them as smooth as the meteor. The meteor is already good: when I played it, there were cracks on the ground and so on, it was beautiful. I want it like that, and keep the quality."
>
> "For visual effects like these I'd rather Codex looks after them, and Claude puts them in the game."

## Where this sits

The prologue's legendary Mage (scene 1, the dragon's lair gate) uses 27 painted skill sheets from N54. You delivered them on `codex/night-art` (37d8f42). The list and anchors are in `docs/art-previews/n54-legend-skills-runtime.json`:

| Skill | Sheets (all `art/incoming/…_4f.png`, 4 frames, cell 256, 1024×256) |
|---|---|
| Magic bolt | `fx_legend_mage_magicbolt_charge`, `_projectile`, `_impact` |
| Fireball | `fx_legend_mage_fireball_charge`, `_flight`, `_explosion` |
| Frost ring | `fx_legend_mage_frostring_loop`, `_spikes`, `_hit` |
| Chain lightning | `fx_legend_mage_chainlightning_segment`, `_node`, `_hit` |
| Meteor | `fx_legend_mage_meteor_warning`, `_fall`, `_impact` |
| Mana shield | `fx_legend_mage_manashield_loop`, `_hit`, `_break` |
| Blink | `fx_legend_mage_blink_depart`, `_trail`, `_arrive` |
| Ice lance | `fx_legend_mage_icelance_flight`, `_trail`, `_shatter` |
| Thunderstorm | `fx_legend_mage_thunderstorm_field`, `_strike`, `_impact` |

The Mage's body auras (`fx_legend_mage_halo_ribbons_4f`, `_crystals_4f`, `_book_4f`, `_staff_flame_4f`) are **not** part of this task. Leave them as they are.

## What the owner likes and dislikes (read first)

- **Likes your N54 painting quality.** In the same session the owner rejected two code-drawn replacements for your N54 dragon-spirit aura and asked for your painted one back ("GPT's is sharper and prettier"). Keep that level of painting: detail, layered motion, debris and crisp edges.
- **Likes the meteor impact most:** the layered flame burst, rock debris flying, the **cracks radiating across the ground** and the ring fading out. Every skill should feel that smooth and that rich.
- **Likes the neon colours** of a cartoon witch game the owner showed as a reference. They may attach it in the Codex chat; it is someone else's game, so take only the colour and light treatment, never a shape. In that reference:
  - bold, rounded light shapes;
  - a white-hot core inside saturated pink, magenta and violet;
  - a thin deep-violet rim line around the light;
  - a soft glow around everything;
  - small four-point sparkles.
- The Warrior's legend skills were just redone in this neon look in code (magenta `#cc3ff3`, pink `#ff86f1`, white core `#fff4ff`, rim `#7c27d8`, ink `#3b0f70`), and the owner liked them. The Mage should feel like the same world.
- **Dislikes:**
  - "Chinese brush-stroke" effects;
  - sharp, thin, spiky slashes ("not so sharp");
  - pale washes or fog disks that hide the hero (the N52c lesson);
  - effects that cover the hero's body.

## The target

Keep each skill's **design, timing, silhouette, debris and ground detail** from N54. Change the **colour and light treatment** to neon:

- Saturated neon colours with a white-hot core, a thin deep-violet/indigo rim line around light shapes, and soft glow painted into the alpha (fading to 0, never a flat low-alpha fill).
- Four-point sparkles instead of round specks, where sparkles are used.
- Rock and debris (meteor, frost shards) stay solid and dark (deep violet/indigo), with a neon edge light.
- **Ground cracks stay and become glowing neon cracks** (white core, neon body, violet rim), radiating from the impact like the current meteor.
- The middle of anything that sits on the hero (frost ring loop, mana shield, blink) stays clear, so the hero's body shows.

## Part A — pilot for the owner (do now)

Make previews only. Do not touch the canonical files in `art/incoming/`.

1. Paint the **meteor's three sheets** (warning, fall, impact) in **two colour options**:
   - **a — neon per element:**
     - fire and meteor: white core → yellow → hot orange → hot pink, rim magenta;
     - ice: white → aqua → cyan → electric blue, rim indigo;
     - storm: white → electric blue → violet, rim indigo;
     - arcane: white → pink → magenta → violet, rim deep violet.
   - **b — one neon family:** every skill in the Warrior's magenta, pink and violet neon. The element shows only as an accent: a small orange heart in fire, cyan sparkles in ice, blue-white forks in storm.
2. One board per option with the **peak frame of all 9 skills** in that option, as concept paint over the current sheets (not finished files). The owner judges the theme across elements from these boards.
3. A preview GIF at game scale for each option. Use the legendary Mage body sprite at its in-game size. Show the meteor cast **warning → fall → impact** on the dark lair floor and once on meadow grass. Draw everything with **NORMAL** blending (see the technical rules).

Save to `art/source/n56/` and `docs/art-previews/n56-*` (for example `n56-meteor-a.gif`, `n56-meteor-b.gif`, `n56-board-a.png`, `n56-board-b.png`).

Then:

1. Push.
2. Tell the owner in Thai, with the links: "เลือกแบบ a (นีออนตามธาตุ) หรือ b (นีออนชมพูม่วงชุดเดียวกับนักดาบ)".
3. **Stop and wait.** Record only the owner's actual choice.

## Part B — production (wait until the queue row says ready)

Once the owner has chosen, Claude marks the row ready. Then:

- Repaint **all 27 sheets** in the chosen option. Keep the **same file names, 4 frames, cell 256, 1024×256, transparent RGBA**.
- **Replace the files in `art/incoming/` in place.** Leave no second version under another name; Git keeps the old ones.
- Keep each sheet's anchor (origin, ground point, travel direction) as `docs/art-previews/n54-legend-skills-runtime.json` records it. Check by overlaying the new frame on the old one. If an anchor has to move, update that file's entry and say so in the status line.
- Order of delivery: meteor → fireball → frost ring → ice lance → thunderstorm → chain lightning → magic bolt → mana shield → blink. Push every 2–3 skills, so Claude can put them in while you continue.
- Update `art/asset-selection.json`: N56 replaces the N54 Mage skill revisions, same file names, with new evidence. Then run `npm run art:registry`.
- Run `npm run art -- --out=<scratch folder> art/incoming/<file>` on every file. Each must report a valid sheet.

## Technical rules

- Smooth painted sheets, like N54: not pixel art, and no hard 0/255 alpha. The game draws them with smooth filtering at about a third to a half of their size.
- **Blending:** the game will draw every N56 sheet with **NORMAL** blending; Claude switches the code when integrating. Additive light turns neon into white over a bright floor. So paint the glow into the colours and alpha yourself.
- Before pushing, check each sheet over the dark lair floor and over meadow grass (`public/assets/tile_grass_a.png`) with NORMAL. It must keep its saturated colour on both: no pale wash, no grey or brown fog, no flat disk.
- Light that sits on the hero must not cover the hero's body: the middle stays clear or very faint.
- No text, letters or numbers. Runes are abstract: dots, arcs, diamonds, the game's own sun (a circle with 8 short rays). No real religious symbols, and no pentagram, hexagram or octagram.
- Original IP only. All ages.

## Work boundaries

- Part A: write only `art/source/n56/*` and `docs/art-previews/n56-*`.
- Part B: also the 27 files in `art/incoming/` above, their entries in `art/asset-selection.json`, and the generated registry files.
- Do not edit `src/`, `tools/`, `public/assets/` or `docs/tasks.md`. Write start, done and blocked lines in `coord/codex-status.md` as usual.
- Work in `D:\UPCLASS-CODEX` on `codex/night-art`, and push only there (normal fast-forward, never force). Never push `main`.

## After the art (Claude does)

- Copy the chosen sheets into the game.
- Switch the Mage's legend sheets to NORMAL blending.
- Check the prologue as the Mage at game speed.
- Send the owner screenshots.
