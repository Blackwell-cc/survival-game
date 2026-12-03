# ทดสอบอาร์ตชุดแรก (สำหรับ Codex หรือ ChatGPT)

> สถานะ: เสร็จแล้ว (Pull Request #1) · ตัวในเกมชุดใช้งานจริงตอนนี้คือแผ่นเฟรม Shorter (ช่อง 64×64 ตัวสูง 46 px) คำสั่งชุดถัดไปให้ใช้ขนาดใน docs/01-art-bible.md

## ข้อความสำหรับวางใน Codex (เจ้าของคัดลอกไปวางได้เลย)
```
อ่าน AGENTS.md และ docs/01-art-bible.md ก่อน แล้วทำงานตาม art/prompts/01-art-test.md ข้อ 1–7
สร้างภาพทีละข้อ บันทึกลง art/incoming/ ด้วยชื่อไฟล์ที่กำหนด อัปเดตแถว "ทดสอบอาร์ตชุดแรก" ใน docs/tasks.md
แล้วเปิด Pull Request ชื่อ "Art test: Novice, Warrior, slimes"
ถ้าสร้างภาพเองไม่ได้ ให้บอกผมตรงๆ ห้ามวาดภาพด้วยโค้ดหรือใช้ภาพจากที่อื่นแทน
```

## ขั้นตอนสำหรับ Codex
1. Read `AGENTS.md`, then `docs/01-art-bible.md`, including "ภาพอ้างอิงแบบคำบรรยาย", because `art/references/` is not in the repo.
2. Generate items 1–7 below in order. For items that say "แนบภาพข้อก่อน", use your own output from that item as the reference so the character stays the same person.
3. Save each result to `art/incoming/` with the exact file name in the heading.
4. If you cannot generate images yourself, stop and tell the owner. Don't substitute code-drawn sprites, stock images or anything from another game.
5. Update the "ทดสอบอาร์ตชุดแรก" row in `docs/tasks.md`: status, and which files you produced.
6. Open a pull request to `main` titled "Art test: Novice, Warrior, slimes", and list anything that came out off-spec.

## วิธีใช้ (ถ้าสร้างภาพเองใน ChatGPT)
1. เปิด Codex (หรือ ChatGPT) แล้วส่งคำสั่งทีละข้อ โดยวาง **บล็อกสไตล์กลาง** ไว้ก่อนคำสั่งของแต่ละข้อเสมอ
2. แนบภาพจาก `art/references/` ได้ เพื่อให้เห็นความรู้สึก (ใช้เป็นแรงบันดาลใจเท่านั้น)
3. ข้อที่บอกว่า "แนบภาพข้อก่อน" ให้แนบผลลัพธ์ของข้อนั้น เพื่อให้เป็นตัวละครคนเดียวกัน
4. บันทึกผลลง `art/incoming/` ด้วยชื่อไฟล์ที่ระบุ แล้วอัปเดต `docs/tasks.md`
5. ภาพไม่ต้องเป๊ะเรื่องขนาดพิกเซล สคริปต์ของเราจะแปลงให้เป็นพิกเซลจริงอีกที แต่ต้องสวย ชัด และเป็นตัวเดียวกันทั้งชุด

## บล็อกสไตล์กลาง (วางก่อนทุกข้อ)
```
Pixel art game sprite. Crisp hard-edged square pixels on a uniform grid, no anti-aliasing, no blur, no soft gradients, no noisy dithering. Limited palette, at most 16 colors for this sprite. A 1-pixel dark outline around the whole silhouette, using a dark shade of the main color (not pure black). Light comes from the top-left. Front three-quarter view, facing right. Cute but cool, all-ages, modest outfit. Transparent background; if transparency is not possible, use a flat solid #FF00FF magenta background. One character only, centered, full body, nothing cropped. No text, no watermark, no frame, no ground scenery.
```

## ข้อ 1 · Novice ภาพโชว์ → `hero_novice_default_showcase.png`
```
Draw it on a 128x128 pixel grid and upscale each pixel to an exact 8x8 block (1024x1024 output).
Character: a young beginner adventurer of the "Novice" class. Short messy chestnut-brown hair, big bright eyes, a simple cream tunic with a brown belt, brown boots, a small leather pouch, holding a wooden practice sword. Cheerful, determined pose. Slender anime proportions, about 5 heads tall. Main colors: cream and brown.
```

## ข้อ 2 · Novice ตัวในเกม → `hero_novice_default_ingame.png` (แนบภาพข้อ 1)
```
Draw it on a 64x64 pixel grid and upscale each pixel to an exact 16x16 block (1024x1024 output).
The same Novice character as the attached image, redrawn as a small in-game sprite: chibi proportions about 2.5 heads tall, the character about 44 pixels tall on the 64-pixel grid. Very simple shapes, bold readable silhouette, keep the hair shape, cream tunic, brown belt and wooden sword so it is clearly the same person. Neutral standing pose.
```

## ข้อ 3 · Warrior ภาพโชว์ → `hero_warrior_default_showcase.png` (แนบภาพข้อ 1)
```
Draw it on a 128x128 pixel grid and upscale each pixel to an exact 8x8 block (1024x1024 output).
The same person as the attached Novice, now promoted to the Warrior class: red and silver plate armor, sturdy shoulder guards, a short red cape, a large broadsword, and a round shield with a simple golden sun emblem (a circle with 8 short rays). Confident heroic stance. Slender anime proportions, about 5 heads tall. Main colors: red and silver.
```

## ข้อ 4 · Warrior ตัวในเกม → `hero_warrior_default_ingame.png` (แนบภาพข้อ 3)
```
Draw it on a 64x64 pixel grid and upscale each pixel to an exact 16x16 block (1024x1024 output).
The same Warrior as the attached image, redrawn as a small in-game sprite: chibi proportions about 2.5 heads tall, the character about 44 pixels tall on the 64-pixel grid. Very simple shapes, bold readable silhouette, keep the red armor, cape, broadsword and sun-emblem shield.
```

## ข้อ 5 · สไลม์เขียว → `mon_slime_green.png`
```
Draw it on a 32x32 pixel grid and upscale each pixel to an exact 32x32 block (1024x1024 output).
A round, cute green slime monster with a wobbly jelly shape, a glossy highlight at the top-left, two simple dot eyes and a small mischievous mouth. It should fill about 26 pixels of the 32-pixel width.
```

## ข้อ 6 · สไลม์พิษ → `mon_slime_poison.png` (แนบภาพข้อ 5)
```
Draw it on a 32x32 pixel grid and upscale each pixel to an exact 32x32 block (1024x1024 output).
The same slime body as the attached image, as a poison variant: darker purple-green tint, small toxic bubbles on the surface, a little green vapor puff rising from the top, and a slightly grumpy face.
```

## ข้อ 7 · บอสราชาสไลม์ → `boss_slime_king.png` (แนบภาพข้อ 5)
```
Draw it on a 128x128 pixel grid and upscale each pixel to an exact 8x8 block (1024x1024 output).
A giant king version of the attached green slime, about 100 pixels wide on the 128-pixel grid, wearing a small tilted golden crown, with angry eyebrows and heavier shading. Intimidating but still cute.
```
