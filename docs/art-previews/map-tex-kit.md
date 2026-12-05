> ปัจจุบัน MAP-TEXผลิตครบ16 PNG รวมG3ตามprompt59 ผล HeadแยกG1/G2/G3 รอภาพแมพรวม MAP-SCENEและการนำเข้าเกม เอกสารภาพrouteGIFเดิมใช้HERO5run8fเพื่อดูพื้นที่ทางเดินเท่านั้น เจ้าของขอแก้ก้าว/idleในงานmotion-testแยกแล้ว ภาพแมพรวมใหม่ใช้neutralframe0 ไม่ถือGIFนี้เป็นท่าเดินที่เจ้าของผ่าน

# MAP-TEX — production16/16, G3 pending lead review

Original10 plus authorized compatibility6 now produced. G1 six approved base tiles and G2 four additions remain byte-for-byte unchanged. G3 replaces three128 cobble stamps and three192 grass/shade overlays, exact4x, binaryalpha,27–30RGB, ground-only with no collider. Every new body uses builtinimagegen. First three road drafts had smaller pebbles; builtin edits enlarged stonefaces to the approved base grain, with all raw stages/prompt/sourcehashes retained.

G3 pipeline6/6 passes source/outputRGBA across2,555,904 incoming and159,744 native pixels. Full16 inventory6,345,216 incoming/446,976native pixels. Road visiblemean luma deltas from base: +0.178,-0.266,+0.103; eroded interior +0.329,+0.375,+1.110. Grassover visible deltas -0.134,-0.125; shade -3.182 intentionally cooler/darker. Exact frozen familypalette used for road/grass, shade32 derived cooler tones. These numbers support, rather than replace, visual review.

Opened native16atlas, all6overlays on each3grass/3cobblevariant, FullHD route and actual encoded walkingGIF decoded12. Road and grass grain blend with base; no pale mat or hardstraight path boundary. FullHD route comprises actual authored transparent road stamps and grassfringes over the approved grass; no procedurally drawn path/body or croppedreference. Actual HERO5 run8f sources/hashes are recorded, shown at native192 draw0.5 world1.6875/body126.5625px. GIF16frames100ms/2,543,847bytes uses a common palette for stable encoding. The original idle4phase GIF remains prior-batch10 review history; final walkingroute proof is map-tex-route-proof.gif.

Native: map-tex-native.png. Overlaydiagnostics: map-tex-g3-on-grass.png and map-tex-g3-on-cobble.png. FullHD map-tex-environment-partial.png filename retained for links, now shows the complete materialroute composition. Production completeness is distinct from integration and owner layout approval; this remains a labelled simulated art composition, not runtime. No registry/shared metadata/runtime edits by W1. Pending independent head QA/publication, then work is complete.

Manifest/provenance/palettes/replacements/anchors: map-tex-kit.json. G3 audit: map-tex-g3-qa.json. G1/G2 historical review notes follow.

# MAP-TEX — batch1, six replacement ground tiles

Native128×128, incoming exact4×512×512; ground world64×64 at drawScale0.5. Grass/cobble each use a common32RGB palette, opaque alpha255, no pureblack. Six raw surfaces were individually generated with built-in image_gen; exact prompts, raw files/hashes and texture-only reference roles are in tile-generation.json and map-tex-kit.json. Cleanup only reconciles illumination, palette and repeat boundaries; it synthesizes no decorative bodies.

Opened native6, random3×3 mixes at seeds19/72/143, native HERO5 comparison and FullHD partial environment. Interior luma spread grass0.177, cobble0.124; all9 pairwise edge/corner combinations per family exact. Detailed ground stays quieter than the actual HERO5 sprites. Sharp grass/stone path borders in this partial proof will receive the separately requested fringe patches in batch2. This composition is an art study, not runtime or an owner-approved map layout.

Pipeline6/6 passed exact4×→native128, source/outputRGBA verified across1,572,864 incoming pixels and98,304 output pixels. FullHD proof uses actual HERO5 idle4f192 sprites from support read-only, native body150×draw0.5×world1.6875=126.5625 screen pixels. Four actual authored idle phases are encoded at180ms and decoded for inspection. N50 house/trees are reused read-only. No registry/runtime edits or integration claim.

Pending four additions: transparent moss fringe, leaf litter, original ruined wall and broken pillar. Production6/10; publication pending lead review. Full metadata, anchors, replacements, colour count, SHA and diagnostics: map-tex-kit.json. Independent audit: map-tex-g1-qa.json.

## Batch2 — four additions, original request10/10

Added transparent native192 moss fringe and leaf litter (exact4x), native320x240 ruined wall and native160x240 broken roadside pier (exact3x). Moss initial draft contained unrequested masonry; built-in edit removed every stone and kept only authored foliage, with both raw stages/editprompt retained. All4 bodies come from individual builtinimagegen calls. Cleanup removes low-alpha haze/red antialias fringe, crops/resamples real generated texture, reduces palettes and aligns grids. No decorative geometry or new shadow shapes were scripted.

Ground overlays32RGB, props48RGB, all binaryalpha. Nativebody base row238 for both props. Pureblack restricted to raw contactshadow texels remapped at bottom-right (wall bounds144,233,306,239; pillar72,233,134,237). Material outlines remain coloured. Ground origins/bodybounds/shadowbounds/conservative blocker excluding foliage/shadow are in JSON. Ground patches have true alpha0 holes and no collider.

Pipeline4/4 exactgrid unchanged. FullRGBA2,216,448 incoming and188,928 native/output pixels audited; original6 tileSHA remain c751745exact. Opened all4 native assets plus all4 on actualgrass/cobble/dark, all10 nativecontact, FullHD composed art and actualencoded4phase idle GIF decoded3. Heroes stay legible; stone/foliage details fit HERO5. Canonical PNGs contain no text. Composition path uses only real generated tile pixels plus a simulated placement mask; it is not a runtime screenshot or owner-approved layout. Partial transition stamps will receive a separately authorized matching extension; no old N49 stamps are reused here.

Current production original request10/10, publication pending head. Extra6 compatibility replacements not begun before head prompt/claim. Source/provenance/hash exact in map-tex-kit.json, technical audit map-tex-g2-qa.json. No registry/runtime/shared metadata modified.
