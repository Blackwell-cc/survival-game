# HERO5 party animation proof

Status: **FINAL**. Actual canonical PNGs35/35; animation poses160/160. No old N51 art, reference painting, legacy showcase, missing-art substitute, UI or runtime screenshot is rendered.

The Full HD still/GIF show Warrior, Archer, Assassin, Cleric and Mage left to right, on the actual selected N49 town grass. Native192 cells draw at0.5 world scale, camera1.6875, hence162px screen cells and about126.56px neutral bodies. Black ground shadows are separate opacity0.2 layers; output is opaque. GIF uses one shared256-colour display palette; source PNGs are unchanged.

The additional `hero5-party-detail.png/.gif` are explicitly **detail x2**, not actual game size:192-native cells enlarge by exact nearest-neighbour2x to384px, making neutral bodies300px tall. The1920x460 dark-indigo strip has five columns, small class/phase labels and the identical44-frame six-state timeline. It is for inspecting texture and animation in chat. The FHD game-scale proof stays at127px body height.

GIF sequence: idle(two loops), run(two loops), attack, cast, hurt, death with1.2-second last-frame hold. Timing uses cumulative10ms rounding to preserve the intended6/12/15/15/10/10fps cadence. JSON records every source frame, placement, duration, hash, metadata binding and input snapshot.

Native atlas: five class bands in the same order, each3rows x11cells. Read each band left-to-right: idle4, run8, attack6, cast6, hurt2, death6, showcase1. Each cell is original192px; showcases are reduced by their exact integer5 scale. It contains all160 animation poses and five showcases only when FINAL.

Run from this clone: `py -3.11 art/source/hero5/party-preview.py --source-root D:/UPCLASS-SUPPORT --final`. `--final --audit-only` performs the strict audit without writing. Default/`--partial` is explicit partial mode. Final refuses missing files, hash/rig mismatch, old identities, incorrect pixels/grids/palettes and missing hash-bound deputy visual reviews. The source repository is read-only; only party-prefixed previews are written here.

This is a composition proof, not gameplay capture, integration verification or playtest.
