# N56 — A/B palette choice boards

**PartA ready for OWNER PALETTE choice only; owner has not chosen A/B. No PartB or runtime claim.**

- [A — elemental colours](n56-board-a.png)
- [B — unified pink / magenta / violet](n56-board-b.png)

Meteor now uses actual corrected **V2 impact phase1** (native ground[128,204], draw.75, camera1.6875), not the superseded sharp meteor. The separate existing Head neon-crack concept is placed with the same world ground as the new impact. No board colour grade is applied to these Head variants.

The other **eight rows are palette-only / legacy geometry / NOT final soft style**. They illustrate colour selection and do not claim that their shapes meet the latest rounded/borderless direction.

Both backgrounds are actual dark-lair stone and public/assets/tile_grass_a.png with NORMAL blending. Unchanged Mage reference126.5625screenpx; content pixels are translated at1:1, not shrunk. Board size: [1920, 5022].

| Skill | Actual source peak | Scope |
| --- | --- | --- |
| magicBolt | batch01 tick6: mage-magicbolt-projectile:2 | Palette-only legacy geometry |
| fireball | batch02 tick13: mage-fireball-explosion:1 | Palette-only legacy geometry |
| frostRing | batch04 tick4: mage-frostring-loop:2, mage-frostring-spikes:2, mage-frostring-hit:0 | Palette-only legacy geometry |
| chainLightning | batch04 tick5: mage-chainlightning-segment:1, mage-chainlightning-segment:2, mage-chainlightning-node:0, mage-chainlightning-hit:0, mage-chainlightning-node:1, mage-chainlightning-hit:0 | Palette-only legacy geometry |
| meteor | batchN56-V2 tick33: n56-v2-meteor-impact:1, head-neon-ground-crack-concept:0 | Corrected V2 meteor |
| manaShield | batch07 tick4: mage-manashield-loop:2, mage-manashield-hit:0 | Palette-only legacy geometry |
| blink | batch07 tick10: mage-blink-arrive:1 | Palette-only legacy geometry |
| iceLance | batch10 tick9: mage-icelance-trail:3, mage-icelance-flight:1 | Palette-only legacy geometry |
| thunderStorm | batch08 tick10: mage-thunderstorm-field:1, mage-thunderstorm-strike:1, mage-thunderstorm-impact:0 | Palette-only legacy geometry |

Meteor motion examples (existing Head proofs, not new board animations): [A](n56-meteor-a.gif) / [B](n56-meteor-b.gif). Exact peak time1.32s, impactphase1.

[Source bindings, exact native frame hashes, origins, board crops, colour/alpha witnesses and scope](n56-boards.json). Previous sharp meteor and palette-only checkpoints remain in Git history. Two old meteor witness files are retained as unused history only. Head controls publication and the owner palette-choice prompt.
