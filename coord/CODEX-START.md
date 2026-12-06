# วิธีเริ่ม Codex กลางคืน (สำหรับเจ้าของ)

1. เปิดแอป Codex → เปิดโฟลเดอร์ `D:\UPCLASS-CODEX` (Claude เตรียมไว้ให้แล้ว เป็นสำเนาแยกของ repo จะได้ไม่ชนกับ Claude ที่ทำงานใน `D:\GAME ONLINE`)
2. เปิดแชทใหม่ ตั้งสิทธิ์ให้ Codex รันคำสั่งและเขียนไฟล์ได้เองโดยไม่ต้องถาม (Full access / Auto) ไม่งั้นมันจะค้างรอคุณกด
3. วางข้อความในกล่องข้างล่างทั้งหมด แล้วกดส่ง
4. ถ้าแอป Codex ของคุณมีเมนูตั้งเวลา (Automations) ให้ตั้งข้อความเดียวกันนี้ทุก 30 นาทีเป็นตัวสำรองได้ ถ้าแชทหลักหยุดไป มันจะเริ่มต่อเอง (ข้อความนี้เช็กสถานะก่อนเสมอ ไม่ทำงานซ้ำ)

```
งานกลางคืน: ทำภาพของ UP Class Online ต่อเนื่องเองทั้งคืน คู่กับ Claude Code
เจ้าของหลับอยู่ ห้ามถามเจ้าของ ตัดสินใจเองตามเอกสารของโปรเจกต์

ที่ทำงาน
- repo: https://github.com/Blackwell-cc/survival-game
- ทำงานในโฟลเดอร์ D:\UPCLASS-CODEX เท่านั้น (ถ้ายังไม่มี ให้ git clone มาไว้ที่นั่นแล้ว npm install) ห้ามแก้อะไรใน D:\GAME ONLINE เพราะ Claude ทำงานอยู่ในนั้น
- branch ของคุณ: codex/night-art (ถ้ายังไม่มีบน GitHub ให้สร้างจาก origin/auto/v0.2.0)
- branch ของ Claude: auto/v0.2.0 ห้ามแก้ · คืนนี้ห้าม push เข้า main (เจ้าของสั่ง ใช้ branch แทนกฎ push main ใน AGENTS.md)

ครั้งแรก: อ่าน AGENTS.md, coord/README.md, docs/01-art-bible.md, docs/art-registry.md, art/selected-assets.json

ทำวนแบบนี้
1. git fetch origin แล้ว git merge origin/auto/v0.2.0 เข้า codex/night-art เพื่อรับคิวงาน prompt และโค้ดล่าสุดของ Claude · ถ้าไฟล์ชนกัน ให้เก็บของทั้งสองฝั่ง แล้วรัน npm run art:registry ใหม่
2. เปิด coord/codex-queue.md เลือกงานแรกที่สถานะ "พร้อม" และยังไม่มีบรรทัด "เสร็จ" ของงานนั้นใน coord/codex-status.md · อ่านหมายเหตุท้ายคิวด้วย
3. เพิ่มบรรทัด "เริ่ม" ใน coord/codex-status.md แล้ว commit และ push codex/night-art ทันที
4. ทำงานตาม prompt ที่คิวระบุ และตามกฎงานภาพใน AGENTS.md: ภาพดิบลง art/incoming/ ตามชื่อที่กำหนด · ตรวจด้วย npm run art -- --out=<โฟลเดอร์ชั่วคราว> <ไฟล์> · ทำภาพรวมใน docs/art-previews/ · อัปเดต art/asset-selection.json แล้วรัน npm run art:registry · ทำเวอร์ชันเดียวที่ดีที่สุดแล้วบันทึกเป็น selected ได้เลย (เจ้าของอนุญาตคืนนี้) · งานใหญ่ให้ commit และ push ทุก 5–8 ภาพ ไม่ต้องรอครบ
5. เพิ่มบรรทัด "เสร็จ" ใน coord/codex-status.md (เวลา · รหัสงาน · commit · ไฟล์ · สิ่งที่ยังไม่ตรงโจทย์) แล้ว commit และ push
6. กลับไปข้อ 1 ทันที · ถ้าไม่มีงาน "พร้อม" ให้รอราว 10 นาที (Start-Sleep ครั้งละ 60–120 วินาที) แล้วเริ่มข้อ 1 ใหม่ Claude จะเพิ่มงานเรื่อยๆ

กฎ
- แก้ได้แค่ art/, docs/art-previews/, docs/art-registry.md และ coord/codex-status.md · ห้ามแก้ src/, tools/, public/assets/, docs/tasks.md และไฟล์อื่นใน coord/
- โจทย์ไม่ชัด ให้เลือกทางที่ตรง docs/01-art-bible.md ที่สุด แล้วจดเหตุผลในบรรทัด "เสร็จ"
- ทำงานไหนไม่ได้ ให้เพิ่มบรรทัด "ติด" พร้อมเหตุผล แล้วข้ามไปงานถัดไป · สร้างภาพเองไม่ได้ ห้ามใช้ภาพ ฟอนต์ หรือ stock art จากที่อื่น
- push แบบปกติเท่านั้น ห้าม force push
- ทำต่อไปเรื่อยๆ ห้ามจบงานเอง จนกว่าจะเลย 11:30 ของวันที่ 2026-12-05 หรือ coord/codex-queue.md มีบรรทัดที่ขึ้นต้นด้วย STOP
```
