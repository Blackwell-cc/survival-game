# N55 · ไอคอนความสามารถติดตัว (พาสซีฟ) ใหม่ 3 อัน

> เจ้าของสั่ง 2026-12-06 ("เขียนโจทย์เลย") หลังเล่นรอบ 7 · เกมเพิ่มพาสซีฟจาก 7 เป็น 10 อย่าง (เลือกได้ 5 ช่องต่อรอบ) · ตอนนี้ 3 อย่างใหม่ยืมไอคอนอุปกรณ์ไปก่อน (โล่ไม้ แหวนทับทิม หนังสือเวท) ซึ่งดูเหมือนของสวมใส่ ไม่ใช่ความสามารถ · งานนี้วาดไอคอนของตัวเองให้เข้าชุดกับ 7 อันเดิม (งาน X3)

## ใช้ที่ไหนในเกม
- การ์ดเลเวลอัปกรอบฟ้า (ไอคอนในกรอบ ขยายเป็นจำนวนเต็มเท่า)
- วงล้อการ์ดตอนหมุน
- แถวช่องพาสซีฟ 5 ช่องเหนือแถบสกิล (ช่องเล็กราว 30–36 px บนจอ ต้องอ่านออกที่ขนาดนี้)
- หน้าพัก (รายการสกิลและพาสซีฟที่มี)

## ต้องเข้าชุดกับของเดิม
ดูไอคอนเดิม 7 อันก่อนเริ่ม: `art/incoming/icon_passive_vitality.png` `icon_passive_swift.png` `icon_passive_power.png` `icon_passive_haste.png` `icon_passive_reach.png` `icon_passive_magnet.png` `icon_passive_regen.png` และภาพรวม `docs/art-previews/x3-passive-item-icons.png` · ของใหม่ต้องดูเป็นชุดเดียวกัน: เส้นขอบหนาเท่ากัน แสงจากซ้ายบน สีสดแบบเดียวกัน สัญลักษณ์เดียวกลางภาพ ไม่มีกรอบ · **ห้ามแก้หรือวาดทับ 7 อันเดิม**

## บล็อกสไตล์ (วางก่อนคำบรรยายทุกอัน · เหมือน X3 ทุกคำ)
```
Pixel art game icon. Crisp hard-edged square pixels on a uniform grid, no anti-aliasing, no blur, no soft gradients, no noisy dithering. Draw it on a 32x32 pixel grid and upscale each pixel to an exact 32x32 block (1024x1024 output). One bold, simple symbol, centered, filling about 28 of the 32 pixels, easy to read at small size. A 1-pixel dark outline around the symbol, using a dark shade of its main color (not pure black). Light from the top-left. At most 12 colors. Cute but cool, all-ages. Transparent background; if transparency is not possible, use a flat solid #FF00FF magenta background. No frame, no border, no circle behind the symbol, no text, no letters, no numbers, no watermark.
```

## ไฟล์ที่ต้องทำ
| ข้อ | ไฟล์ | ความหมายในเกม | คำบรรยาย (วางต่อท้ายบล็อกสไตล์) |
|---|---|---|---|
| 1 | `icon_passive_guard.png` | เกราะแกร่ง: ป้องกัน (DEF) เพิ่ม โดนตีเจ็บน้อยลง | A sturdy round steel buckler seen from the front, teal-blue enamel face with a polished silver rim and four rivets, a small golden sun emblem with eight short rays in the middle, and a soft pale-blue protective glow rim around its edge. No cross, no sword. |
| 2 | `icon_passive_focus.png` | สายตาคม: โอกาสคริติคอลเพิ่ม | A sharp stylized eye shape in gold with a bright crimson-red diamond-shaped pupil, two short crossing white glint lines at the top-right like a sparkle, and a thin red crosshair ring behind the eye. Alert and keen, not scary, no blood, no veins. |
| 3 | `icon_passive_wisdom.png` | ใฝ่รู้: EXP ในรอบนี้เพิ่ม เลเวลขึ้นไวขึ้น | An open purple book with cream pages seen from the front, a small glowing cyan-blue diamond gem (the game's EXP gem) floating above the pages, and two tiny golden sparkles rising from the book. |

- สีหลักต่างกันชัด 3 แบบ (ฟ้าเงิน · ทองแดง · ม่วง) และไม่ซ้ำกับ 7 อันเดิม เพื่อให้แยกออกในช่องเล็ก
- ตราดวงอาทิตย์บนโล่ใช้ตราของเกมเรา (วงกลมกับรัศมีสั้น 8 แฉก) ห้ามใช้ไม้กางเขนหรือสัญลักษณ์ศาสนาจริง
- ภาพเพชร EXP ให้ดูเหมือนเพชรในเกม `art/incoming/icon_item_big_gem.png` แต่เล็กกว่า

## ขั้นตอน
1. อ่าน `AGENTS.md` แล้ว `docs/01-art-bible.md` หัวข้อไอคอน และ `docs/art-registry.md` (ดูว่า X3 เป็นไฟล์ชุดไหน)
2. ทำข้อ 1 ก่อน วางคู่กับไอคอนเดิม 7 อันแล้วเทียบ ถ้าเข้าชุดแล้วค่อยทำข้อ 2–3
3. บันทึกภาพดิบ 1024×1024 (หรือใหญ่กว่า เป็นกริดจัตุรัสเท่ากัน) ที่ `art/incoming/` ด้วยชื่อไฟล์ตามตาราง · ห้ามวางไฟล์ใน `public/assets/` ห้ามแก้ `tools/` `src/`
4. ตรวจด้วย `node tools/pixelate.mjs --out=<โฟลเดอร์ชั่วคราวนอก repo> art/incoming/icon_passive_guard.png art/incoming/icon_passive_focus.png art/incoming/icon_passive_wisdom.png` แล้วดูผล 32×32 ว่าอ่านออก สัญลักษณ์ไม่โดนตัด
5. ทำภาพตรวจ `docs/art-previews/n55-passive-icons.png`: แถวบนไอคอนเดิม 7 อัน แถวล่างอันใหม่ 3 อัน ขนาด 32×32 ขยาย 4 เท่า บนพื้นสีเข้ม `#1d1a2b` และอีกแถวที่ขนาดจริง 1 เท่า
6. ถ้าสร้างภาพเองไม่ได้ ให้บอกตรงๆ ห้ามใช้ไอคอนจากที่อื่นหรือจากเกมอื่น

## หลังได้ภาพ (Claude ทำ ไม่ใช่ Codex)
แปลงเข้า `public/assets/` · ลบ `icon` ที่ยืมไว้ใน `src/data/passives.ts` (guard focus wisdom) ให้เกมใช้ `icon_passive_<id>` เอง · เพิ่ม 3 ไฟล์ในกลุ่ม X3 หรือกลุ่ม N55 ใหม่ใน `art/asset-selection.json` แล้วรัน `npm run art:registry`
