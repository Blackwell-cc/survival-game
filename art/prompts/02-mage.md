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
2. Follow the shared Master Plan in docs/01-art-bible.md for proportions. Compare the unadorned skull, waist, knees and soles before adding the hat. Use Shorter for the native frame grid and ground line. Keep faces distinctive by class.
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
Beginning Mage: short silver fringe, warm brown skin and focused eyes. A plain indigo felt hat, one natural crease, continuous brim and a simple brown leather band. An indigo split coat with a violet wrap, belt notebook, boots and a plain wooden staff with one bound blue crystal. One small violet spark above the open palm. Let the tilted silhouette and casting gesture carry the style.
```

## ข้อ 1 · Mage ภาพโชว์ → `hero_mage_default_showcase.png`
```
Draw it on a 192x192 pixel grid and upscale each pixel to an exact 5x5 block (960x960 output). One character only, centered, full body, nothing cropped, about 176 pixels tall on the 192-pixel grid.
Full body at the owner-approved master scale, about three heads excluding the hat; feet planted with soft knees. Tilt the brim to expose the eyes, keep the staff behind the leading shoulder and leave a small gap between the casting hand and robe.
```
ภาพนี้ผ่านสคริปต์ `npm run art` ตามปกติ

## ข้อ 2 · Mage ท่ายืน 2 เฟรม → `hero_mage_default_idle_2f.png` (128×64)
```
A horizontal sprite sheet of 2 frames, each frame a 64x64 cell, final size exactly 128x64 pixels, no upscaling. Compact tactical sprite with the Beginning Mage face and firmly planted feet: matching the Shorter footprint, the character about 46 pixels tall, the lowest foot pixel on row 54 of each cell. The wide-brimmed hat may rise up to 6 pixels above the head. Idle breathing loop: frame 2 is frame 1 with the body 1 pixel lower and the robe hem slightly settled. Staff in back hand; the forward palm stays free.
```

## ข้อ 3 · Mage ท่าวิ่ง 4 เฟรม → `hero_mage_default_run_4f.png` (256×64)
```
A horizontal sprite sheet of 4 frames, each frame a 64x64 cell, final size exactly 256x64 pixels, no upscaling. The same Mage as item 2, walking to the right with short grounded alternating steps, one supporting boot under the hips on passing poses, a gentle counter-swing and the rear hand steadying the plain wooden staff (frames 1 and 3 are the stride frames, frames 2 and 4 the passing frames). The robe hem and cape swing with the steps, the hat brim bobs 1 pixel. Feet stay inside the cell and the lowest foot pixel stays on row 54.
```

## หลังได้ภาพ (Claude ทำ)
- รัน `npm run art` สำหรับภาพโชว์ · แผ่นเฟรมใช้ตามไฟล์เดิม (งาน C8 และ C9)
- เปลี่ยน `CLASS_LOOK.mage` ใน `src/render/looks.ts` จากภาพ Novice ย้อมสีเป็นแผ่นเฟรมของ Mage
