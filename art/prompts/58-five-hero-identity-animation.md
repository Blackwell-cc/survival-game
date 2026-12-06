# HERO5 — owner-selected five heroes, 2026-12-05

The owner explicitly requests the exact five characters in the newly attached party image as the new main-character identities, with the same clothing, colours, proportions and textured pixel finish. The owner also explicitly selected the larger in-game size of the second reference, approximately120–130screen pixels tall on Full HD. This replaces the previous red-armour Warrior / old Mage identity and the old78screen-pixel height for this task. This is an art/animation request; it does not invent combat balance for the three classes not implemented yet.

## Sources and precedence

- `art/source/hero5/references/owner-five-heroes.png`: authoritative character identity, one character per class, left to right Warrior / Archer / Assassin / Cleric / Mage. Owner selected these characters themselves, not just their general style. Preserve faces, dark plum hair, silhouettes, costume construction, material highlights, trim, weapons and ornamental crests. Do not use old N47/N51 characters as identity references.
- `art/source/hero5/references/owner-gameplay-scale.png`: scale, readability and environment/character coherence. It is a still-image reference, not evidence of runtime animation.
- Generate new animation poses from these references using built-in image_gen. Never turn animation into a repeated still translated/rotated across cells. Do not paste the reference border, labels, ground shadow or UI into delivered assets.
- The current owner instruction supersedes older reference restrictions for these two newly supplied files. Other `art/references/` files remain read-only/style-only.

## Character locks

| Class | Required identity |
|---|---|
| Warrior | Dark plum hair; floppy indigo/gold cap; polished silver plate over indigo clothes; gold trim; indigo cape/tabard; straight silver sword with gold hilt; angular indigo shield with gold crest; brown boots. No old red cape or round red shield. |
| Archer | Forest-green feathered cap with pale feather; dark hair; green scarf/cape and leather green/brown outfit; belt pouches, back quiver and arrows; elegant wood/gold bow; brown boots. |
| Assassin | Deep plum pointed hood with gold decoration; dark hair; burgundy/red scarf flowing behind; dark purple fitted leather outfit and gold trim; two silver daggers; brown boots. |
| Cleric | White/indigo/gold mitre; white and indigo robes with gold edging and ornamental crest; dark hair; long staff with gold framing and blue gem; open book; modest full robe. |
| Mage | Wide floppy indigo wizard hat with gold spiral/trim; dark hair; indigo coat/robe with gold piping, belt and brown boots; wood staff with a purple gem enclosed by gold flame-shaped framing. |

**Sacred symbols (hard rule in AGENTS.md and `docs/01-art-bible.md`, overrides the reference image):** no crosses and no real religious symbols. The reference shows crosses on the Warrior's shield crest, on the Cleric's tall hat, robe panels and book cover, and on the background banners. Replace **every** one with the game's own **sun emblem**: a circle with 8 short rays, in gold. Keep everything else about those pieces: the Cleric keeps the tall white/indigo/gold hat shape, and the shield keeps its angular indigo shape with a gold crest, now a sun. The background banners are not delivered.

## Deliverable contract

**Owner approval / rollout:** The owner has now approved Mage v2 walking and explicitly instructed the other four classes to use it, then hand the completed set to the code side for integration/upload and actual playability. The one-character gate is satisfied. Current contract is `docs/art-previews/hero5-walk-v2-handoff.md` and `hero5-runtime-v2.json`: idle2 held neutral, run4 A-pass-B-pass at160ms, unchanged attack6/cast6/hurt2/death6. Source foot row168 and world ground origin edge169 are explicitly distinguished. Do not ask for the already-approved walking style again or return to old8run/v1. Record artwork publication and verified game integration separately.

### Owner playtest correction — 2026-12-06, supersedes earlier run/idle motion guidance

The owner played the game and rejected the walk/run motion for **all five characters**: steps are much too long and unnatural. Use small, low, compact alternating footsteps below the hips. Idle sway is too strong; only a tiny movement or a completely still idle is permitted. Earlier deputy/head visual checks do not constitute owner acceptance of this motion.

**First send one character as an animated test before rolling out all five**, as explicitly requested by the owner. The deputy's first test is Mage, under `art/source/hero5/motion-test/mage-v1/`, with comparison GIFs `docs/art-previews/hero5-motion-test-mage-*`. It is a review candidate, not an active canonical replacement. Keep the existing character identity, texture, native192 cell,150px body and approved display scale. The prototype uses8 short-step poses at10fps and the original neutral idle frame held still. These numbers and the choice of Mage are production choices, not numbers/classes specified by the owner. For this request, a static idle is valid and does not require four distinct breathing poses. Do not redraw the other four or activate this test before the owner sees the example.

**Latest owner response: Mage v1 is rejected.** The walk still looks unnatural. The owner supplied two new walking sprite references and a Pinterest link, asking for another one-character test. New reference originals are in `art/source/hero5/motion-test/references/`; use them for leg support, passing poses and arm counter-swing only, not their characters/costumes/pixels. Do not keep v1 as an awaiting-approval option. Mage v2 lives in `art/source/hero5/motion-test/mage-v2/`: three generated walking keys played A→passing→B→passing at160ms per timeline frame. This classic RPG timing, more side-facing walking angle and frame count are deputy production choices for a test, not additional owner decisions. Allow small natural weight/shoulder/arm changes while walking; the v1 request to lock the whole upper body is not an owner requirement. Idle may remain static. V2 still needs the owner's motion feedback before rollout or activation.

Five class packs. Each has one showcase plus six default-body sheets: **35 PNGs, 160 animation poses total**. Save fresh generation sources and full prompts under `art/source/hero5/<class>/`; save checked sheets under `art/incoming/` using the exact table. Save per-class metadata and previews under `docs/art-previews/hero5-<class>*`.

| File (replace `<class>`) | Native output | Poses | Motion |
|---|---:|---:|---|
| `hero_<class>_default_showcase.png` | 192×192 integer ×5 | 1 | Same new person/design as sheets, high-detail standing pose; body approximately176px, feet row185. |
| `hero_<class>_default_idle_4f.png` | 768×192 | 4 | Gentle breath; cloth/hair follow through; seamless loop. |
| `hero_<class>_default_run_8f.png` | 1536×192 | 8 | Two complete opposing leg steps, contact/down/pass/up for both sides; visible knees, arm counter-swing and cape/robe inertia; seamless loop. |
| `hero_<class>_default_attack_6f.png` | 1152×192 | 6 | Two anticipation, two contact/release, two recovery poses. Warrior sword/shield, Archer draw/release bow, Assassin alternating daggers, Cleric staff/book release, Mage staff release. |
| `hero_<class>_default_cast_6f.png` | 1152×192 | 6 | Charge→release→recover, class-appropriate gesture, clear emitter positions. Do not bake a large effect over the character. |
| `hero_<class>_default_hurt_2f.png` | 384×192 | 2 | Distinct recoil and guard/recovery; no palette-flash substitute. |
| `hero_<class>_default_death_6f.png` | 1152×192 | 6 | Lose balance, kneel, collapse and settle; all ages, no blood. Last frame holds. |

Use `warrior`, `archer`, `assassin`, `cleric`, `mage`. Current runtime only implements Warrior/Mage and four old states. Keep smooth 4/8/6/2 sheets and cast/death as genuine art with metadata; do not claim the game already loads them. The deputy coordinates integration with the code lead. Do not alter runtime, tools, public/assets, registry, existing N51 metadata or other workers' files.

## Pixel and pose rules

- Square cells192×192, native sheet resolution, alpha only0/255, transparent background. No opaque backing, baked ellipse shadow, text, border or watermark. The existing pipeline already accepts192-square sheets.
- About150px tall in neutral pose; feet baseline168, x-centre96. Drawing at0.5 gives75world pixels; the640world-high Full HD camera gives126.5625screen pixels, matching the owner's explicit size choice. Weapons and hats must fit with at least2 transparent pixels to the cell edges. Run body may bob1–3px; retain an explicit ground pivot. Death art may be shorter/wider because the body lies down; ground pivot remains meaningful.
- Three-quarter front facing right. Same face, hat, costume, palette, body volume and weapon design throughout every class pack. Match the attached textured, finely shaded pixel finish; thin local dark outlines, no white halo or coarse old46px redraw.
- At most64 opaque colours per class pack, shared stable palette across its sheets. Preserve multiple tones per material; do not flatten the reference to toy-like blocks. Up to64 supersedes the old32-colour character limit for this owner-requested visual replacement.
- Use image_gen for the rendered pose artwork. Scripts may crop, pack, resize to the common grid, quantize consistently, derive metadata, validate and preview. They must not replace the requested artwork with procedural stick figures or simple geometric poses.
- Inspect loop playback and native/actual-screen size. Every successive animation frame must contain a meaningful pose/cloth change; source identity must not drift. Fix duplicated frames, body-size jumps, clipped weapons and the rear foot becoming a third leg.

## Metadata and handoff

Per frame: cell index, durationMs, groundPivot, bodyBounds, head box/brim, grip and fist, weapon angle, offhand, weaponTip/emitter (where applicable). Mark contact/release frame(s), loop/once and completion/hold behaviour. Derive bounds from actual delivered pixels; hand/emitter points must match the visible feature. Distinguish intentional empty emitter points beyond an arrow/staff tip from an opaque hand point.

Angle convention is0=up,90=right, clockwise. The primary `fist` is a4-value box around the **same hand as `grip`**, and contains that grip; put the other hand in a separate offhand/secondary-fist field. Include an actual numeric `brim` row, not just a head-box field whose name mentions brim. Declare whether box maxima are inclusive or exclusive. Head bounds including the hat/feather are not a face-paint mask. Intentionally absent points in a collapsed/death pose may be null with a reason; do not invent opacity by snapping to an unrelated pixel.

For a staff, angle follows the shaft toward the actual gem centre (`gemLightCenter` / `weaponAxisPoint`), while `weaponTip` can describe an off-axis decorative spike. Preserve both points; an ornament's outer corner is not the shaft direction. Arrow release and free-hand spell emission also remain separate from the bow's upper limb.

Suggested playback: idle6fps, run12fps, attack/cast15fps, hurt10fps, death10fps with hold-last. These are presentation values, not new combat cooldowns.

Each helper first sends the first idle/showcase identity check, then continues the class pack after deputy visual review (no extra owner approval gate). Check all delivered PNGs with `npm run art -- --out=<scratch> <files>`; inspect the resulting sprites and GIF playback. Commit only owned files. Deputy publishes batches normally to `codex/night-art`, merges latest auto branch, records delivered/published/integrated phases separately, and verifies remote commit.
