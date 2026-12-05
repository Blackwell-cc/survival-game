> รุ่นพื้นหลักปัจจุบันเปลี่ยน6ไฟล์ด้วย MAP-TEX ตามคำสั่งเจ้าของ2026-12-06 ดู `map-tex-kit.json` และ `map-tex-native.png` รายงานเดิมด้านล่างเป็นหลักฐานการส่ง N49 ก่อนเปลี่ยนพื้น (29ไฟล์ที่เหลือยังไบต์เดิม) ขอบทาง/ปื้นหญ้าที่เข้ากับพื้นใหม่กำลังทำในG3 ยังไม่อ้างว่าผังแมพใหม่เสร็จหรือเข้าเกมแล้ว

# N49 พื้นหมู่บ้าน HD

สร้างและตรวจครบ **35 PNG (37 รายการเมื่อแยกน้ำ3เฟรม)** จาก builtin image_gen แยกต่อasset/variant ทั้ง37ครั้ง ไม่มีstock ไม่มีการแก้runtime/registry งานเผยแพร่ดู coord/codex-status.md; ภาพนี้ไม่ใช่หลักฐานว่าเกมโหลดแล้ว

## ดูภาพ

- [ภาพรวม](n49-town-ground.png): วัสดุ3×3กริด1× + gameview1920×1080 + เทียบold/new1920×1080
- [ผสมวัสดุ3×3](n49-town-ground-tilemix.png): สุ่มvariantseed17+137ต่อวัสดุ รวมกริดน้ำแต่ละเฟรม
- [Atlasกริดจริง](n49-town-ground-atlas.png): ทุกชิ้น1×; เงาดำมีพื้นหลังเทาเพื่อมองรูปทรง
- [New game view](n49-town-ground-gameview.png) / [ซ้ายพื้นเดิม ขวาใหม่](n49-town-ground-compare.png) / [น้ำ3เฟรม](n49-town-ground-water.gif)
- [แก้9ไฟล์ก่อน/หลัง](n49-town-ground-revision9.png): ผสมrandom3×3seed17/7919/65537

## สเกลและการวาง

กล้องแสดงโลกสูง640px ภาพ1920×1080 =world×1.6875; ประกอบพื้นHDบนnative2276×1280แล้วsample×0.84375แบบbilinear ไม่ขยายตัวใหญ่ผิดสเกล ใช้Warriorจาก N47pilot (เจ้าของผ่านแล้ว2026-12-05 20:20 แต่ยังไม่อ้างว่าแผ่นHDใช้ในruntime) frameแรก128×128 ตัว92native=46world=77.625screen px เท้าแถว108ตรงnativey838 เงาอยู่baselineเดียวกัน Propsเก่ามีความหนาแน่น1× (ขยาย2บนnativecanvasแล้วแสดง×1.6875จากกริดเดิม) ใช้เพียงบริบท/ขนาด ไม่ใช่ดีไซน์ตึกN50 ภาพเทียบใช้กล้องตำแหน่งhero/propsชุดเดียวกัน ขวาครึ่งหนึ่งRGBAตรงกับnewviewทุกพิกเซล

ถนนปั๊มroadstampจริงบนแนวโค้งทุก44worldpx (88native) 3แนวข้างกันเพื่อถนนหลักกว้างขึ้น; ทางดินทุก32worldpx (64native) เปิดภาพจริงแล้วไม่มีวงขอบดำหรือcutedgeแข็ง ใช้grassoverทำขอบทางและมุมตลาด มีโมเสกหน้าลาน ดินเขม่าใกล้โรงตีเหล็ก หญ้าใต้ร่ม แองน้ำ เศษใบไม้ แม่น้ำกับbankคร่อมขอบจริง เงากำแพงใช้blackshapeที่opacity0.21ในpreview

## ผลตรวจ

ทุกPNGใช้alpha0/255 พาเลตสูงสุด24สี (≤32) ไฟล์ส่งจริงรวม10,100,224พิกเซลตรวจRGBAทุกบล็อกแล้วตรงกริด ทุกคู่variantวัสดุต่อLR/TBได้ ทุกคู่bankต่อLRได้ เงาดำล้วน#000000 wallแถวบนทึบ ทุกเฟรมน้ำต่อทุกคู่LR/TBได้ แอนิเมชันต่างกัน86/64/112จาก16,384nativepixelsต่อtransition จึงขยับเบาๆ

**ผลpipelineปัจจุบัน:** 32canonicalผ่านexactgrid และshadow2ไฟล์ผ่านด้วยmin-grid32/48ตามรายการ น้ำส่งnative384×128ตามprompt56ที่Claudeปรับในคิว19:52 จึงCOPY3frames128×128ผ่านจากcanonicalโดยตรง รวม35/35ไฟล์ส่งจริงผ่าน ไม่มีconverter blockerค้าง ไม่แก้toolsหรือruntime. ผลทดสอบ1536×512ที่เคยติดเก็บในประวัติGitและcoord/codex-status.mdเป็นหลักฐานก่อนปรับโจทย์

```powershell
npm run art -- --out=art/.scratch/n49/check <ไฟล์canonicalทั่วไป>
npm run art -- --min-grid=32 --out=art/.scratch/n49/check art/incoming/tile_town_shadow_wall.png
npm run art -- --min-grid=48 --out=art/.scratch/n49/check art/incoming/tile_town_shadow_blob.png
npm run art -- --out=art/.scratch/n49/check art/incoming/tile_town_water_3f.png # COPY PASS native384x128
node art/source/n49-audit.mjs
```

## รอบแก้9ไฟล์ (Claudeตรวจผ่านแล้ว5599504 ตามคิว19:52)

หินcobble3/warm2ใช้offsettorusจากgeneratedbitmapเดิมและminimum-error rasterquiltingซ่อมแนวตัดด้วยเนื้อก้อนหินจริง ไม่มีlinear-averageบดเป็นstripeที่ขอบ ใช้templateขอบร่วมกับinteriorแต่ละvariant หินตลาดลดชมพูเป็นbeigeเทาอุ่นตามtitleBG ดิน/ทราย4ไฟล์ลบlow-frequencyvaluefieldsแล้วBมีhistogramสีเท่าAทั้งภาพ: meanDirtA/B145.3728843872, SandA/B191.4294071777 บน0–255 ต่างกัน<1e-10 เก็บsourceก่อนแก้9ภาพเพื่อเทียบ และอีก19ภาพคงhashทุกไบต์ หลังfinal7เข้ามา28ภาพก่อนหน้านี้ยังคงhashทุกไบต์

ตราโมเสกเป็นcircle+8SHORT rays~18nativepxนอกวง n49-mosaic-sun.mjsเติมปลายรังสีด้วยเนื้อหินจากภาพเดียวกัน คงวงแหวน/palette ไม่มีตราศาสนาจริง

## แหล่งภาพและประกอบซ้ำ

PromptครบและSHA256guide/canonicalอยู่ในJSONนี้กับ art/source/n49-prompts.json / n49-generation.json ภาพต้นทางแต่ละชิ้นอยู่art/source/n49-*-guide.png ไม่อยู่ในselectedregistry ทุกassetผ่านarea samplingลงnativegridและpaletteร่วมแบบbinaryalpha ไม่ใช่64pxขยาย2เท่า

1. node art/source/n49-normalize.mjs <keyชุดแรก28ตามprompts>
2. node art/source/n49-revision9.mjs
3. node art/source/n49-last-normalize.mjs
4. รันpipelineตามด้านบน แล้ว node art/source/n49-audit.mjs
5. node art/source/n49-gameview.mjs แล้ว node art/source/n49-preview.mjs

| ไฟล์ | native → scale | สี | wrap |
|---|---|---|---|
| tile_town_grass_a.png | 128×128 ×4 | 5 | all variant pairs LR+TB exact RGBA edges |
| tile_town_grass_b.png | 128×128 ×4 | 7 | all variant pairs LR+TB exact RGBA edges |
| tile_town_grass_c.png | 128×128 ×4 | 9 | all variant pairs LR+TB exact RGBA edges |
| tile_town_cobble_a.png | 128×128 ×4 | 10 | all variant pairs LR+TB exact RGBA edges |
| tile_town_cobble_b.png | 128×128 ×4 | 10 | all variant pairs LR+TB exact RGBA edges |
| tile_town_cobble_c.png | 128×128 ×4 | 10 | all variant pairs LR+TB exact RGBA edges |
| tile_town_cobble_warm_a.png | 128×128 ×4 | 9 | all variant pairs LR+TB exact RGBA edges |
| tile_town_cobble_warm_b.png | 128×128 ×4 | 9 | all variant pairs LR+TB exact RGBA edges |
| tile_town_dirt_a.png | 128×128 ×4 | 5 | all variant pairs LR+TB exact RGBA edges |
| tile_town_dirt_b.png | 128×128 ×4 | 5 | all variant pairs LR+TB exact RGBA edges |
| tile_town_sand_a.png | 128×128 ×4 | 5 | all variant pairs LR+TB exact RGBA edges |
| tile_town_sand_b.png | 128×128 ×4 | 5 | all variant pairs LR+TB exact RGBA edges |
| tile_town_soil_a.png | 128×128 ×4 | 4 | all variant pairs LR+TB exact RGBA edges |
| tile_town_plaza_mosaic.png | 384×384 ×2 | 24 | none |
| tile_town_road_stamp_a.png | 128×128 ×4 | 10 | none |
| tile_town_road_stamp_b.png | 128×128 ×4 | 13 | none |
| tile_town_road_stamp_c.png | 128×128 ×4 | 10 | none |
| tile_town_path_stamp_a.png | 96×96 ×5 | 6 | none |
| tile_town_path_stamp_b.png | 96×96 ×5 | 7 | none |
| tile_town_patch_grass_over_a.png | 192×192 ×4 | 6 | none |
| tile_town_patch_grass_over_b.png | 192×192 ×4 | 7 | none |
| tile_town_patch_soot.png | 192×192 ×4 | 6 | none |
| tile_town_patch_worn.png | 192×192 ×4 | 9 | none |
| tile_town_patch_shade.png | 192×192 ×4 | 6 | none |
| tile_town_puddle.png | 64×64 ×8 | 13 | none |
| tile_town_decal_leaves.png | 48×48 ×10 | 8 | none |
| tile_town_decal_petals.png | 48×48 ×10 | 5 | none |
| tile_town_decal_hay.png | 48×48 ×10 | 6 | none |
| tile_town_decal_cracks.png | 48×48 ×10 | 12 | none |
| tile_town_decal_pebbles.png | 48×48 ×10 | 12 | none |
| tile_town_shadow_wall.png | 128×32 ×4 | 1 | left-right exact RGBA edges |
| tile_town_shadow_blob.png | 96×48 ×5 | 1 | none |
| tile_town_bank_a.png | 128×64 ×4 | 16 | left-right exact RGBA edges |
| tile_town_bank_b.png | 128×64 ×4 | 20 | left-right exact RGBA edges |
| tile_town_water_3f.png | 384×128 ×1 | 6 | each frame LR+TB, compatible edges between all frames |
