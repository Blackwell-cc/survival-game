# HERO5 — approved walk rollout, ready for code integration

เจ้าของตอบในแชท support ว่าเดิน Mage v2 **ผ่านแล้ว** ให้ทำตัวละครอื่นทั้งหมด จากนั้นแจ้งฝั่งโค้ดให้นำเข้า อัปโหลด และเล่นในเกมได้จริง ไม่ต้องขออนุมัติรูปแบบการเดินอีกครั้ง

Current manifest: **`docs/art-previews/hero5-runtime-v2.json`**. It lists the current35 image paths and SHA-256 values, all5 class rigs and exact timings. This supersedes the idle4/run8 movement entries in the older `hero5-runtime.json`/old plan. Existing attack6/cast6/hurt2/death6/showcases25PNG are unchanged and hash checked. The old8-frame strides and Mage v1 are rejected versions, not selectable alternatives.

| Property | Current contract |
|---|---|
| Classes | warrior, archer, assassin, cleric, mage |
| Native cell | 192×192 |
| Draw scale | **0.5**, not64/cell |
| Ground origin | **[96,169]**, originY169/192; lowest contact pixel row168 |
| Walk | `hero_<class>_default_run_4f.png`,4 timeline frames,160ms each (**6.25fps**) |
| Walk pose order | A→passing→B→passing,3 drawn keys; passing repeated deliberately |
| Idle | `hero_<class>_default_idle_2f.png`,2 identical copies of HERO5 neutral0,1fps |
| Other states | attack6/cast6 at15fps, hurt2/death6 at10fps; death holds last |
| Palette/alpha | <=64 RGB shared per class, alpha0/255 |
| FullHD neutral height | about127screenpx at1.6875 camera scale |

Movement files are actual current canonical paths in `art/incoming/`, not prototype siblings. Mage walk PNG is byte-for-byte the owner-approved candidate (`81445d51d1c00ead85cf88dcd5902cde86636b7d88b7c791dda5d6a05ff84521`). The other four follow the same approved keys and timing. Idle is intentionally static; no body sway should be added by a procedural tween.

## Code integration requested by owner

1. Take the current35 from the manifest and convert them through the existing art pipeline into the game's assets. Load the new run4/idle2 paths and use their192px frame sizes. Do not load the superseded idle4/run8 or reject repeated passing/idle frames as an error.
2. Use the192px sprite at0.5 scale and origin169/192 consistently in character menus, town, adventure and remote players. The current64/cell formula would shrink this art. Keep the new Warrior/Mage identity when attacking or taking damage as well; do not fall back to N51's old attack3/hurt1 identity.
3. **Do not apply old128px N51 base, appearance masks, equipment/recolour maps or rig to these192px bodies.** Use the delivered default-body artwork. New cover/gear work needs its own matching masks. Movement anchors are measured from the actual new15 walking keys, not copied from Archer or old N51. Each fist contains its own grip; staff angle uses gem-centre axis while the outer ornament tip stays separate.
4. Preserve existing gameplay/balance. Cover all5 identities in the renderer and test every class that is actually playable. If any of Archer/Assassin/Cleric game logic is still unavailable, report that separately; do not claim all5 are playable just because5 image sets load. Follow the existing class design if additional implementation is required; do not silently use Warrior mechanics while displaying another class name.
5. Test move→stop, left/right flip, standing still for several seconds, attack→walk recovery, town/adventure transitions and visible foot alignment. Check the walking cadence against actual movement speed so the feet do not skate. Start from the owner-approved6.25fps timing; no old10/12fps fallback. Flip cell-local hand/emitter points consistently with facing.
6. Publish through the code-owned normal branch/deployment flow. Return the code commit, actual playable URL, asset SHA match and a runtime screenshot/clip or concrete playtest result. A composition GIF and art push do not constitute game integration or deployment.

Head also has a separate owner-approved legendary Warrior/Mage look being produced by X1 (`legend-heroes` namespace) for maximum-level full-body covers/animatedFX. **Updated source contract:**256px square, **groundOrigin[128,192], normalized origin[0.5,0.75], foot pixel row191**, body150, draw0.5. This replaces the earlier proposed cover origin[128,169]: the extra23px of headroom keeps the selected large sword inside the attack cells without shrinking it. The source body and origin move down together, so its world foot position/body size match the base. **Base heroes remain192px with groundOrigin[96,169], foot row168.** Code technical acknowledgement/adapter verification is still pending; this is not a claim that Claude has approved or integrated the covers. Read cell/origin/rig per look from its eventual manifest rather than hardcoding a64/cell scale. Do not regenerate it or use the old shield on the legendary Warrior (the selected legendary reference has no shield), and do not activate2static images before the cover poses/FX are ready. That separate delivery must not delay the approved base movement import.

## Art checks completed

Fresh npm art10/10 COPY192, PNG bytes and1,105,920RGBA pixels exact. Other25 retain the previous pipeline evidence and current SHA. Current35 share <=64colours per class.15 walking keys,20 timeline slots and5 held idle poses; there are130 timeline animation slots /120 distinct animated poses across all six states, plus5showcases. No claim of160 new unique poses after the intentional simpler walk/static idle change.

`art/source/hero5/motion-v2/delivery.json` contains checks and source bindings. `build.py` reconstructs the10movement images/previews from saved built-in ImageGen outputs; `manifest.py` combines their measured rig with the unchanged25 evidence. All15 new walking keys and anchor overlays were visually inspected; a misplaced Assassin final-key grip was corrected before delivery. New artwork, source prompts and old selection history are retained under `art/source/hero5/motion-v2/`.

- [All5 walking, detail](hero5-walk-v2-party.gif)
- [All5 walking, game scale composition](hero5-walk-v2-game-scale.gif) — **not runtime capture**
- [All15 keys](hero5-walk-v2-native-keys.png)
- [Measured anchors](hero5-walk-v2-anchors.png)

Status at art handoff: **art complete/published separately; code integration and deployment pending verification.**
