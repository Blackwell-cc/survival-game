# N54 dragon finale — source delivery, 2026-12-06

Ultimate six poses and hurt two poses complete the W2 portion of the already authorized 40-body-frame dragon. These are source candidates for Head review. No incoming, registry, game code, external fire or combat balance is changed by this batch.

## Files and contract

- `art/source/n54/boss-production-finale/inspection/boss_lair_dragon_ultimate_6f.png`: 2304×384, six square384 cells in one row.
- `art/source/n54/boss-production-finale/inspection/boss_lair_dragon_hurt_2f.png`: 768×384, two square384 cells in one row.
- `art/source/n54/boss-production-finale/manifest.json`: actual frame crops, source paths/SHA, fixed sampling, bounds, cleanup, actual rig, generation and preview bindings.
- `n54-boss-production-finale-contract.json`: bound copy for Head review.
- `n54-boss-production-finale-qa.json`: full source/rig/decoded-GIF audit.

Selected original A is the THREE-headed heavy purple/gold dragon, original SHA `ee034bc6ddf8befd7aa97e1235dfdcced86d8819705006759fceb7d8d385d37d`. Cells remain384, drawScale1, groundOrigin[192,352], normalized origin[.5,11/12]. Same exact X1 frozen64-RGB palette; alpha0/255; two-pixel minimum margins. The whole beast is not fitted or shrunk to each pose's bounding box. A single uniform scale and common ground transform is used per authored source state. The crouch/rear naturally changes its visible height. Neutral body330.9world is the comparison reference, not a requirement to stretch every bounding box to331.

## Motion and actual rig

Ultimate sequence: gather-braced → rear-charge → peak-ready → forward-release-body → follow-through → recover. Inspection timing proposals are180/180/240/160/160/180ms. Proposed release is frame3 at its three actual logical mouth apertures/directions. These are art timing proposals; they do not set damage, cooldowns, range or AI. External fire is not baked into these eight body drawings and stays with W1's separate FX.

Hurt is recoil → brace/recover,140/180ms proposals, with no release or damage event. The poses have actual changed anatomy, not a still image translated or a damage-flash blank.

All eight frames retain three separately identifiable heads and four limbs. Each of24 logical mouth apertures records actual pixel alpha and makes no opaque claim. Opaque lower lip and nose, four claw centres, visible wing tips and tail base/blade are measured on the final native PNGs. Narrow nearest-opaque adjustments are limited to3px and recorded.110 opaque samples passed. Both wing roots are obscured by shoulder/neck plates in each pose and are null with reasons. The far wing tip is also hidden in ultimate3/4 and is null, rather than substituted with a neck horn.18 hidden features have explicit reasons.

Mirror point pixels with383−x, continuous anchors with384−x, boxes with[384−x1,y0,384−x0,y1], and0-up clockwise angle with(360−angle)%360. Anatomical head IDs do not swap. Bounds are visual bounds, not collision boxes.

## Generation and corrections retained

Four built-in image calls are retained byte-for-byte with literal prompts, generatedAbsolutePath, originalSHA and actual reference roles in `generation-finale.json`:

1. Original ultimate six-pose output had an unwanted pale plate and no alpha0. It is rejected history, never used by the packer. No white-color-key mask was used to disguise it as true transparency.
2. A built-in alpha extraction produced true-transparent ultimate source. Its frames0/3/4/5 remain active; frames1/2 initially left an old foreleg below the chest while both foreclaws were raised.
3. A true-transparent hurt two-pose drawing is active.
4. A targeted built-in anatomical correction removes only the duplicate old far foreleg in ultimate1/2. Only those two corrected frames are adopted. The diagnostic rectangles are on a separate guide; no anatomy was procedurally painted into the source.

Packing is technical uniform resampling, binary-alpha cleanup and quantization to the existing palette. Counts are recorded per frame. Source crops are actual1536×1024 or1774×887 layouts, not assumed1254-square crops.

## Review evidence and conversion limitation

The native atlas, actual anchor overlay, all8 native and all8 FHD decoded GIF frames were opened by the producer. Four actual GIFs are decoded and their frame counts/durations/RGBA hashes audited. FHD proof uses unchanged accepted legendary Mage150×.5×camera1.6875=126.5625screenpx and unchanged lair floor. Boss drawScale1 uses the same camera, yielding neutral558.39screenpx. Mirrored FHD stills show the same ground. These are source art compositions, not game captures or a combat test.

Full source sheet assembly matches all1,179,648 native pixels /4,718,592 RGBA bytes. Source palette, margins, alpha, rig, originals, frozen references and74 file bindings pass. **The actual npm conversion does not pass yet:** local tools reject the correct2304×384 and768×384 sheets because supported cells stop at256. Exact stdout/stderr/returnCode1 is in `pipeline-check.json`. No tool edit, disguised filename, smaller fallback or nine-piece dragon was used. Head must rerun conversion when upstream384 support arrives.

Reproduce source outputs in order using Python with Pillow and NumPy: `pack.py`, `rig.py`, `provenance.py`, `pipeline.py`, `preview.py`, `audit.py`. The pipeline step deliberately records actual failure rather than halting source delivery. Do not rerun prompt preparation as a substitute for the retained literal prompts. HeadAccepted=false, CodeIntegrated=false, runtimeCapture=false, newCanonical=0 in this source delivery.
