# โลโก้เกมและตราประจำคลาส (สำหรับ Codex)

> งาน X7 ใน docs/tasks.md · สถานะ: รอ · ตอนนี้หน้าล็อกอินและหน้าเลือกตัวละครใช้โลโก้ที่เป็นตัวหนังสือธรรมดา และตราคลาสเป็นไอคอนเส้น ภาพชุดนี้ทำให้หน้าเมนูดูเป็นเกมจริงขึ้น ใช้กับหน้าเว็บและแท็บเบราว์เซอร์ด้วย

## ข้อความสำหรับวางใน Codex (เจ้าของคัดลอกไปวางได้เลย)
```
อ่าน AGENTS.md และ docs/01-art-bible.md ก่อน แล้วทำงานตาม art/prompts/07-logo-emblems.md ข้อ 1–7
บันทึกลง art/incoming/ ด้วยชื่อไฟล์ที่กำหนด อัปเดตแถว X7 ใน docs/tasks.md
แล้วเปิด Pull Request ชื่อ "Art: logo and class emblems"
ถ้าสร้างภาพเองไม่ได้ ให้บอกผมตรงๆ ห้ามใช้ภาพจากที่อื่นแทน
```

## ขั้นตอนสำหรับ Codex
1. Read `AGENTS.md`, then `docs/01-art-bible.md` ("สีประจำคลาส" and "เนื้อหา": our own sun emblem, never real religious symbols).
2. Make item 1 (the logo) first. Make item 2 (the sun) next and use it as the style reference for items 3–7, so the emblems look like one set.
3. Draw on the pixel grid in the "ตาราง" column, then upscale every pixel to an exact square block by the given factor (for example a 32×32 grid at ×32 becomes 1024×1024). The import script rejects `ui_` images that are not an exact whole-number blow-up, so check with `npm run art -- art/incoming/<file>`.
4. The logo text must read exactly `UP CLASS` and `ONLINE`, in capital Latin letters, nothing else. If a letter comes out wrong or extra marks appear, make it again; never hand in a misspelled logo.
5. Save each result to `art/incoming/` with the exact file name.
6. Update row X7 in `docs/tasks.md`: status and the files you produced. Add one preview to `docs/art-previews/` with the logo on a dark green background and the six emblems in a row under it.
7. Work on your own branch and open a pull request to `main` titled "Art: logo and class emblems". List anything that came out off-spec.
8. If you cannot make the images, stop and tell the owner. Don't use stock art, fonts copied from other games, or anything from another game.

## บล็อกสไตล์ (วางก่อนทุกข้อ)
```
Pixel art for a cute-but-cool fantasy RPG, all ages. Crisp hard-edged square pixels on a uniform grid, no anti-aliasing, no blur, no soft gradients, no noisy dithering. At most 16 colors. A 1-pixel dark outline around every shape, using a dark shade of its main color (not pure black). Light from the top-left. Warm gold, cream and deep brown as the base colors, like an old adventurer's guild sign. Transparent background; if transparency is not possible, use a flat solid #FF00FF magenta background. Centered, nothing cropped. No watermark, no signature.
```

## รายการ
| ข้อ | ไฟล์ | ตาราง → ขยาย | คำบรรยาย (วางต่อท้ายบล็อกสไตล์) |
|---|---|---|---|
| 1 | `ui_logo.png` | 240×96 → ×4 (960×384) | A game title logo. Top line: the word "UP CLASS" in large chunky gold block letters with a dark brown outline, a bright top-left highlight and a darker lower half, slightly arched. Bottom line: the word "ONLINE" in smaller cream letters on a short dark brown ribbon banner. A small eight-ray sun emblem sits above the gap between "UP" and "CLASS". No other words or letters. |
| 2 | `ui_emblem_sun.png` | 32×32 → ×32 (1024) | Our game's sun emblem: a round gold disc with eight short, evenly spaced triangular rays and a small warm highlight. Simple and bold. Also used as the browser tab icon, so it must read at 16 px. |
| 3 | `ui_class_warrior.png` (แนบภาพข้อ 2) | 32×32 → ×32 | A shield-shaped crest badge with a gold rim, filled with deep red. On it: a silver sword standing upright in front of a small round silver shield. |
| 4 | `ui_class_mage.png` (แนบภาพข้อ 3) | 32×32 → ×32 | The same crest badge shape and gold rim, filled with deep blue-violet. On it: a short wooden staff with a glowing pale-blue crystal star at the top. |
| 5 | `ui_class_archer.png` (แนบภาพข้อ 3) | 32×32 → ×32 | The same crest badge, filled with forest green. On it: a brown wooden bow with an arrow nocked, pointing up-right. |
| 6 | `ui_class_assassin.png` (แนบภาพข้อ 3) | 32×32 → ×32 | The same crest badge, filled with dark purple-black. On it: two crossed short daggers with silver blades. |
| 7 | `ui_class_cleric.png` (แนบภาพข้อ 3) | 32×32 → ×32 | The same crest badge, filled with white and soft cream. On it: the gold eight-ray sun emblem from item 2, with a small gold hammer head below it. No cross or other religious symbol. |

ตรา Archer, Assassin และ Cleric ทำไว้เลยเพราะหน้าสร้างตัวละครแสดงทั้ง 5 คลาส (3 คลาสขึ้นว่า "เร็วๆ นี้") ทำทีเดียวสีและทรงจะเข้าชุดกัน

## หลังได้ภาพ (Claude ทำ)
`npm run art` ย่อกลับเป็นตารางเดิม (`ui_logo` 240×96 · ตรา 32×32) แล้วใส่ในหน้าเมนู `src/ui/` แทนโลโก้ตัวหนังสือและไอคอนเส้นในตราคลาส · ใช้ `ui_emblem_sun` เป็นไอคอนแท็บเบราว์เซอร์ใน `index.html`

## ขอบเขตรอบแก้ล่าสุด — เจ้าของสั่ง 2026-12-05

แทนที่เฉพาะ `ui_logo.png` และ `ui_class_cleric.png` ตามชื่อเดิม รุ่นก่อนแก้อยู่ใน Git history ไม่สร้างไฟล์รุ่นเก่าชื่อใหม่

- โลโก้: UP CLASS หนาอ้วน เส้นหลักอย่างน้อย 6 px มุมมนเล็กน้อย เรียงชิด ขอบน้ำตาลเข้ม 2 px ชั้นนูนใต้ตัวอักษร 3–4 px ไฮไลต์ครีมซ้ายบน ครึ่งล่างทองเข้ม โค้งกลางขึ้นเล็กน้อย A ชัดและมีขีดกลาง S ทั้งสองเหมือนกัน ดวงอาทิตย์เหนือช่อง UP/CLASS ขนาด 20–24 px ONLINE สีครีมบนริบบิ้นน้ำตาลเข้มปลายพับหางแฉก มีเพียงสองข้อความนี้
- Cleric: พื้นครีมและทรงโล่/ขอบทองเดิม ดวงอาทิตย์ใหญ่ขึ้น มีขอบน้ำตาลเข้มชัดและนับแฉกได้ 8 แฉก ไม่ใส่ค้อนตามตัวเลือกที่อนุญาต ห้ามสัญลักษณ์ศาสนาจริง
- **คงห้าภาพที่ผ่านแล้ว:** Warrior รุ่นดาบซ้อนหน้าโล่และ Mage รุ่นคทารูปดาวที่เจ้าของเลือก รวมถึง sun, Archer และ Assassin ห้ามเปลี่ยนภาพหรือสคริปต์ออกแบบของห้าภาพนี้
- ภาพรวมบนพื้นเขียวเข้มแสดงตราหกอันทั้งที่ 32 px และขยาย 2 เท่า ตรวจภาพที่แก้ผ่าน pipeline ไปยังโฟลเดอร์ชั่วคราวเท่านั้น ห้ามแก้ public/assets, tools หรือโค้ดเกม
- อัปเดตทะเบียนและแถว X7 ดึง main ล่าสุดก่อน commit และ push แบบ fast-forward ตามสิทธิ์งานภาพ ห้าม force push และห้ามนำ PR #13 ทั้งชุดมารวมเพราะมี Warrior คนละรุ่น
