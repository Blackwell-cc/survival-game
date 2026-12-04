# UPclass Online

เกมเอาตัวรอดแนว survivors บนเว็บ ผสมระบบเปลี่ยนคลาสแบบ RPG · สถานะ: เฟส 0–1 (คอนเซปต์ / ต้นแบบ)

## เริ่มใช้งาน
ต้องมี Node.js 20 ขึ้นไป

```
npm install
npm run dev
```

แล้วเปิด http://localhost:5173

**วิธีเล่นต้นแบบ:** เดินด้วย WASD ปุ่มลูกศร หรือลากนิ้วบนจอ อาวุธโจมตีเอง เก็บเพชรเพื่ออัปเลเวล ถึงเลเวล 5 ได้เปลี่ยนคลาส รอดจนถึงราชาสไลม์ (นาทีที่ 9) แล้วล้มมันให้ได้ · พัก: Esc · เสียง: M

## ใช้บนคอมเครื่องอื่น
ติดตั้ง Node.js และ git ก่อน แล้วรัน:

```
git clone https://github.com/Blackwell-cc/survival-game.git
cd survival-game
npm install
npm run dev
```

กติกาเวลาใช้หลายเครื่อง: **ก่อนเริ่มทำงานให้ `git pull` ทุกครั้ง** และเมื่อทำเสร็จให้ commit แล้ว push ขึ้น GitHub เครื่องอื่นกับ Codex จะได้เห็นงานล่าสุด

ภาพอ้างอิงใน `art/references/` ไม่ขึ้น GitHub (เป็นงานของคนอื่น) เครื่องอื่นจะเห็นแค่ไฟล์ README ในโฟลเดอร์นั้น

## เอกสาร
| ไฟล์ | เนื้อหา |
|---|---|
| [docs/00-concept.md](docs/00-concept.md) | เกมนี้คืออะไร เสาหลัก ขอบเขต เรื่องที่ยังต้องตัดสินใจ |
| [docs/01-art-bible.md](docs/01-art-bible.md) | กติกาอาร์ต ขนาด สี เส้นขอบ การตั้งชื่อไฟล์ |
| [docs/02-classes.md](docs/02-classes.md) | ระบบคลาสและเลเวล |
| [docs/03-stages-monsters.md](docs/03-stages-monsters.md) | หมู่บ้านกลาง แผนที่โลก แมป และมอนสเตอร์ |
| [docs/04-gacha.md](docs/04-gacha.md) | กาชาสกินและรายได้ |
| [docs/05-tech.md](docs/05-tech.md) | เครื่องมือ สถาปัตยกรรม คำสั่ง |
| [docs/06-items-economy.md](docs/06-items-economy.md) | ของสวมใส่ ดรอป ตีบวก ตลาดกลาง |
| [docs/tasks.md](docs/tasks.md) | รายการงาน ใครทำอะไร |
| [docs/art-registry.md](docs/art-registry.md) | ทะเบียนภาพชุดปัจจุบัน ไฟล์ที่เลือก เวอร์ชันล่าสุด และสถานะนำเข้าเกม |

## ทำงานร่วมกับ AI
- **Codex:** เปิดโฟลเดอร์นี้ใน Codex แล้วมันจะอ่าน `AGENTS.md` เอง งานแรกของ Codex คือ `art/prompts/01-art-test.md`
- **Claude Code:** อ่าน `CLAUDE.md` (ซึ่งดึง `AGENTS.md` มาด้วย)
- **รายการงาน:** อยู่ใน `docs/tasks.md` อัปเดตทุกครั้งที่เริ่มหรือจบงาน
