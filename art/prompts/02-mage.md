# อาร์ต Mage (สำหรับ Codex หรือ ChatGPT)

> งาน X1 ใน docs/tasks.md · สถานะ: เสร็จ · ขนาดตาม docs/01-art-bible.md · ตัวในเกมต้องเข้าชุดกับแผ่นเฟรม Shorter ที่เจ้าของอนุมัติแล้ว (PR #2) · เกมไม่มีคลาส Novice แล้ว ภาพรุ่นก่อนใช้เทียบสเกลเท่านั้น

## ข้อความสำหรับวางใน Codex (เจ้าของคัดลอกไปวางได้เลย)
```
อ่าน AGENTS.md และ docs/01-art-bible.md ก่อน แล้วทำงานตาม art/prompts/02-mage.md ข้อ 1–3
บันทึกลง art/incoming/ ด้วยชื่อไฟล์ที่กำหนด อัปเดตแถว X1 ใน docs/tasks.md
แล้วเปิด Pull Request ชื่อ "Art: Mage"
ถ้าสร้างภาพเองไม่ได้ ให้บอกผมตรงๆ ห้ามใช้ภาพจากที่อื่นแทน
```

## ขั้นตอนสำหรับ Codex
1. Read `AGENTS.md`, then `docs/01-art-bible.md`, including "ภาพอ้างอิงแบบคำบรรยาย", "สีประจำคลาส" and the Shorter note under "แอนิเมชัน".
2. Use the Shorter sprites for scale and grid only. The first-job Mage has an original adult face with dark umber skin, a notched brow, shaved sides and chunky silver twists wrapped in copper.
3. Items 2 and 3 must match the Novice and Warrior sheets exactly in format: 64×64 cells, frames left to right, no upscaling, the same body and head size, the lowest foot pixel on row 54 (counting from 0), facing right. The game uses these files as they are, without the pixelate script.
4. Save each result to `art/incoming/` with the exact file name in the heading.
5. If you cannot make the images, stop and tell the owner. Don't use stock images or anything from another game.
6. Update row X1 in `docs/tasks.md`: status, and which files you produced. Add a side-by-side preview of Warrior and Mage to `docs/art-previews/` like the earlier ones.
7. Work on your own branch and open a pull request to `main` titled "Art: Mage". List anything that came out off-spec.

## บล็อกสไตล์กลาง (วางก่อนทุกข้อ)
```
Pixel art game sprite. Crisp hard-edged square pixels on a uniform grid, no anti-aliasing, no blur, no soft gradients, no noisy dithering. Limited palette, at most 16 colors for this sprite. A 1-pixel dark outline around the whole silhouette, using a dark shade of the main color (not pure black). Light comes from the top-left. Front three-quarter view, facing right. Cute but cool, all-ages, modest outfit. Transparent background; if transparency is not possible, use a flat solid #FF00FF magenta background. No text, no watermark, no frame, no ground scenery.
```

## ลักษณะ Mage (ใช้ทุกข้อ)
```
A field mage in indigo work clothes, violet split mantle, copper bracers, field spellbook and brown boots. One side of the weathered hat brim folds up to reveal silver twists. The back hand holds a short forked copper staff around an icy crystal. The open forward hand compresses light. Tough, expressive and dressed for practical work. Save transformations and large sustained effects for advanced classes.
```

## ข้อ 1 · Mage ภาพโชว์ → `hero_mage_default_showcase.png`
```
Draw it on a 192x192 pixel grid and upscale each pixel to an exact 5x5 block (960x960 output). One character only, centered, full body, nothing cropped, about 176 pixels tall on the 192-pixel grid.
Powerful casting pose, adult proportions: rear leg braced, hips turned against the shoulders, palm thrust forward. Only one tight violet ring around the palm, bright against the dark costume.
```
ภาพนี้ผ่านสคริปต์ `npm run art` ตามปกติ

## ข้อ 2 · Mage ท่ายืน 2 เฟรม → `hero_mage_default_idle_2f.png` (128×64)
```
A horizontal sprite sheet of 2 frames, each frame a 64x64 cell, final size exactly 128x64 pixels, no upscaling. Compact tactical sprite with the adult face and firmly planted feet: matching the Shorter footprint, the character about 46 pixels tall, the lowest foot pixel on row 54 of each cell. The wide-brimmed hat may rise up to 6 pixels above the head. Idle breathing loop: frame 2 is frame 1 with the body 1 pixel lower and the robe hem slightly settled. Staff in back hand; the forward palm stays free.
```

## ข้อ 3 · Mage ท่าวิ่ง 4 เฟรม → `hero_mage_default_run_4f.png` (256×64)
```
A horizontal sprite sheet of 4 frames, each frame a 64x64 cell, final size exactly 256x64 pixels, no upscaling. The same Mage as item 2, walking to the right with short grounded alternating steps, one supporting boot under the hips on passing poses, the casting hand reaching and recoiling, and the rear hand steadying the forked staff (frames 1 and 3 are the stride frames, frames 2 and 4 the passing frames). The robe hem and cape swing with the steps, the hat brim bobs 1 pixel. Feet stay inside the cell and the lowest foot pixel stays on row 54.
```

## หลังได้ภาพ (Claude ทำ)
- รัน `npm run art` สำหรับภาพโชว์ · แผ่นเฟรมใช้ตามไฟล์เดิม (งาน C8 และ C9)
- เปลี่ยน `CLASS_LOOK.mage` ใน `src/render/looks.ts` จากภาพ Novice ย้อมสีเป็นแผ่นเฟรมของ Mage
