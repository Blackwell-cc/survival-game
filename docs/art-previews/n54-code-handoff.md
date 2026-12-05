# N54 selected legendary set: code handoff

The owner selected the two exact Warrior/Mage identities in `art/source/n54/owner-selected-legendary.png`, including weapons and animated FX, for maximum-level legendary gear. Do not ask for A5 a/b choice again. Creature/guardian/lair Part B remains separate and unselected.

Current delivery:20/20 checked canonical sheets (12body/52timeline frames plus8FX/32authored phases), selected in groupN54-LEGEND. Head inspected every pose, actual GIF and measured anchors; independent W2 review passes movement and all40combat poses. All20 converterCOPY checks and exact source/converted RGBA checks pass across batches. Read n54-legend-runtime.json for exact filenames, per-look origin, timings, releaseframes and every measured pose rig. All art is ready for code integration; Code acknowledgement, actual runtime verification and deployment evidence are still pending.

## Required renderer contract

- The base remains192square, body150, drawScale0.5, groundOrigin[96,169], normalized origin[0.5,169/192]. Read current deputy `hero5-runtime-v2.json`; ignore rejected old8-run/4-idle and N51/128 masks.
- The selected Warrior greatsword extends beyond192 when body150 is preserved. Final art-source delivery contract: legendary cover cell256square, groundOrigin[128,192], footPixelRow191, normalized origin[0.5,0.75], drawScale0.5. Body remains75world /126.5625FHDscreen pixels; do not shrink whole weapon bounding box to192. Converter already supports256square.
- Use manifest cell, pivot, drawScale and measured rig per pose. Do not use64/cell scaling or old shield anchors. Selected Warrior has a greatsword and no shield.
- Match base state counts idle2 identical held neutral at1fps; walk/run4 timeline A/pass/B/pass at160ms per frame; attack6, cast6, hurt2, death6. Full covers must visibly move with these states. Do not derive base/default classes again.
- Head chose256/ground192 from measured raised-sword bounds: origin169 would place selected sword tip at y≈-13; adding23px of headroom preserves sword length and body size. X1 prepares source pose batches while the code adapter/technical acknowledgement is pending; do not claim code acceptance or activate before integration. Static first proofs used ground169 and remain historical sources. No owner approval is needed for this implementation choice.

## Ready FX source loops

| Layer | Source | Cell | Frames | Delay |
|---|---|---:|---:|---:|
| warrior-dragon-spirit | `art/source/n54/legend-heroes/warrior-dragon-spirit-4f.png` | 256 | 4 | 140ms |
| ground-fire | `art/source/n54/legend-heroes/ground-fire-4f.png` | 256 | 4 | 140ms |
| mage-halo-ribbons | `art/source/n54/legend-heroes/mage-halo-ribbons-4f.png` | 256 | 4 | 140ms |
| mage-book | `art/source/n54/legend-heroes/mage-book-4f.png` | 128 | 4 | 140ms |
| warrior-weapon-flame | `art/source/n54/legend-heroes/warrior-weapon-flame-4f.png` | 128 | 4 | 140ms |
| mage-staff-flame | `art/source/n54/legend-heroes/mage-staff-flame-4f.png` | 128 | 4 | 140ms |
| mage-crystals | `art/source/n54/legend-heroes/mage-crystals-4f.png` | 256 | 4 | 140ms |
| embers | `art/source/n54/legend-heroes/embers-4f.png` | 256 | 4 | 140ms |

All8 share a palette of at most64 opaque RGB per sheet and alpha0/64/128/192/255, have2px margins and4distinct authored phases. Head scratch converterCOPY8/fullRGBA1,507,328/source bytes pass; see `n54-legend-hero-fx-head-qa.json`. Source names use `-4f` and are not canonical names; choose valid `_4f.png` incoming names when publishing actual usable set.

Ground circle draws below actors; dragon spirit/halo behind body; book/crystals/embers have separate layers. Weapon flame/staff glow require measured current cover weapon/gem attachment per pose. Current source placement is neutral-preview calibration, not final dynamic rig. Violet artwork must preserve colour on grass using NORMAL; add only explicitly isolated hot-core/light overlays if desired. Do not render whole violet sheetADD and wash it out.

## Activation and verification

Max-level/prologue legendary form uses the chosen set as requested; ordinary forms keep default looks. Preserve game rules and leave damage/balance/class unlocks to code. The other3 base classes are not permission to invent their combat logic.

When full covers/rig/canonical selection arrive: convert into runtime assets, load correct frame counts/scale/origin, verify both facing directions and idle/walk/attack/cast/hurt/death, keep swords/unobscured faces inside texture bounds, verify FX loops and per-pose attachments in actual game. Then publish/deploy via the existing code workflow and provide tested commit/URL evidence. Merely merging sources or viewing art GIFs does not mean integrated.

Head owns `n54-code-handoff.md`; X1 owns the legend-heroes source and n54-legend-hero preview namespace. Deputy owns base motion and coordinates Claude Code.

## Canonical batch1 — checked FX8, full set8/20

| Canonical filename | Source layer |
|---|---|
| `fx_legend_ground_circle_4f.png` | ground-fire |
| `fx_legend_warrior_dragon_spirit_4f.png` | warrior-dragon-spirit |
| `fx_legend_warrior_weapon_flame_4f.png` | warrior-weapon-flame |
| `fx_legend_mage_halo_ribbons_4f.png` | mage-halo-ribbons |
| `fx_legend_mage_crystals_4f.png` | mage-crystals |
| `fx_legend_mage_book_4f.png` | mage-book |
| `fx_legend_mage_staff_flame_4f.png` | mage-staff-flame |
| `fx_legend_embers_4f.png` | embers |

Registry: `N54-LEGEND`. Runtime handoff: `docs/art-previews/n54-legend-runtime.json`. Pipeline evidence: `n54-legend-batch1-head-qa.json`. These8files retain exact reviewed source bytes,64RGB/fivealpha/2pxmargins/32authoredphases. Batch2 adds6body sheets: hero_{warrior,mage}_legendary_idle_2f.png, run_4f.png and attack_6f.png. Head evidence:n54-legend-batch2-head-qa.json. Native cell256; runtime attack67ms/frame, releases2/3; inspectionGIF140ms is slower review only.


## Complete body delivery and measured FX proof

Both classes now provide idle2, run4, attack6, cast6, hurt2, death6 under canonical `hero_{warrior,mage}_legendary_{state}_{N}f.png`. The runtime manifest contains actual52 rigs and84 image phases across body/FX; body52 includes held idle and repeated passing keys. Do not interpret it as52 distinct new walk poses.

- Idle: identical held frames at1000ms; run: A/pass/B/pass at160ms.
- Attack/cast:67ms per frame, release2 and3; hurt:100ms×2; death:100ms×6, nonlooping and holdLast=true. Review GIFs at140ms are deliberately slower and must not set runtime timing.
- Mage cast emitter is the measured free palm. gemLightCenter remains the separate staff-corona anchor. Mage death4/5 offhand/fist/freePalm are null with occlusion reasons; do not create points on the robe.
- Head combat composition `n54-legend-combat-gameproof.gif` tests52poses×4FXphases=208 combinations for containment and rig transforms, and displays both facings on dark/grass at126.56FHD body pixels. GIF sampling20ms approximates67ms body boundaries only in this art proof; canonical runtime timing is unchanged.
- Weapon-flame placement follows actual blade midpoint plus rotated neutral calibration; staff corona rotates about measured sourceOrigin[64,84], not assumed centre[64,64], and follows gemLightCenter. Use the compositor and manifest as explicit attachment examples, not game renderer code.

The requested max-level form should use the existing game level cap and selected look/weapon/FX set. Preserve combat stats and existing gear rules; no new damage values or class unlocks are inferred from this art delivery. Replace the complete base body draw while legendary form is active, avoiding old shield/128masks or doubled body beneath the cover.

Final evidence: `n54-legend-batch3-head-qa.json`, `n54-legend-final-head-qa.json`, `n54-legend-independent-qa.json`. Code must return implementation commit, deployed URL, and actual playtest evidence before integrated/deployed status can be set. Source/composition PASS is not that evidence.
