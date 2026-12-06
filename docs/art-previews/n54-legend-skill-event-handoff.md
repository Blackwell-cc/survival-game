# Legendary combatFX — actual event handoff

Owner update2026-12-06: every legendary/story skill should look spectacular, normal waves should clear comfortably, and the dragon duel should feel evenly matched. This document is a read-only integration check, not a code change or a claim that these effects already run.

Snapshot inspected: `origin/auto/v0.2.0` a41404c, with `src/data/skills.ts`, `src/sim/skills.ts` and `src/render/vfx.ts`. Code's uncommitted local changes were not inspected or modified. Check the current Code checkpoint before applying these notes; a newer implementation may already provide the events below.

## Separate visual mode and authoritative events

Choose the legendary presentation from the real prologue/selected-legendary context. Normal skillLv5 alone is not proof that the hero is wearing the selected legendary set or playing the prologue. Existing normal max-skill art remains valid in its normal context.

`src/sim/skills.ts` currently applies arc damage in `fireArc`, adds the arc effect, and emits the general cast event after `useSkill`. Projectiles are also created in `fireProjectiles` from the player's ground position. Therefore a newly authored four-phase windup cannot simply be played after the existing damage and be described as synchronized.

Code must bind anticipation, actual release, travel and hit effects to the real simulation events. If a new windup changes when damage happens, schedule it in the authoritative simulation rather than delaying damage only in the renderer. Preserve event identity so a cast is not duplicated by multiple visible arcs or frame updates.

The source-batch01 fourFXphases are authored visual phases, not a proposed damage timer. Selected legendary bodies already have six attack/cast poses and actual release mappings in `n54-legend-runtime.json`. Use those actual mappings and the real skill cadence; do not infer gameplay timings from an inspectionGIF.

## Two initial skill bindings

| Skill | Proposed source layers | Actual attachment/event |
|---|---|---|
| broadSlash | sweep4 +contact4 | Sweep follows the real greatsword grip/weapon direction for its release. Contact burst appears at an actual hit target/point, not automatically over the player on every render frame. |
| magicBolt | charge4 +projectile4 +impact4 | Charge uses the actual selected cast/freePalm socket. Projectile detaches at release, uses simulation world position/heading for travel and evolves its internal energy phases. Impact appears only on a real hit or an explicitly supported expiry event. |

Warrior's selected outfit has no physical shield. Do not draw an old shield underneath the replacement body or introduce one through `shieldBash` visual reuse. Mage's staff gem/corona and its actual cast/freePalm emitter are separate anchors.

## Geometry, layering and lifecycle

Use selected legendary256cells, drawScale.5, ground[128,192], and the current pose's measured rig. BaseHERO5 cells192/ground[96,169] and regularminion256/ground[128,224] are different contracts. Do not reuse the old18world-pixel lift or64/cell sizing as an assumed new emitter position.

Mirror the local body/emitter/effect offset together around the actor's common world ground. Rotate directional effects using the real shot/strike heading, not merely the last facing flag. The detached projectile's core stays at its world position while its tail shape animates; do not reset position from each phase's changing tail bounds.

Keep coloured gold/violet geometry on NORMAL blend. An isolated hot light layer may use ADD; the whole textured character/effect should not wash out against grass. Place rear energy behind the hero and keep face, target and boss warnings legible. Lifetime cleanup, pause, scene disposal and quality budgets must affect new effects as well as existing VFX.

Effects are decorative. Hit range, collision, damage, cooldown and enemyHP come from simulation data and real playtests. A large visible flourish does not itself define an enlarged hitbox. Preserve the ordinary skill-slot rules rather than enabling all18skills simultaneously solely for a preview.

## Evidence required before reporting working in game

For both selected legendary classes: show actual releases/hits, freePalm/greatsword alignment, both facings, moving/projectile targets, normal-wave clearing and the close boss duel. Check currently legal combined skills at the real dungeon close camera, including warning visibility and performance. Check pause/resume and scene transitions, plus the story transition toLv1. Return implementationSHA, build/tests, real gameplay captures and a verified playableURL. Source sheets and compositor GIFs remain art evidence only.
