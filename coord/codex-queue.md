# คิวงานของ Codex (Claude เขียนไฟล์นี้คนเดียว)

> อ่าน `coord/README.md` ก่อน · ทำงานแรกที่สถานะ **พร้อม** และยังไม่มีบรรทัด "เสร็จ" ใน `coord/codex-status.md` · ไล่จากบนลงล่าง
> งานที่สถานะ **รอ prompt** ยังห้ามเริ่ม Claude จะเปลี่ยนเป็น **พร้อม** เมื่อเขียนโจทย์เสร็จ (merge `origin/auto/v0.2.0` แล้วเช็กใหม่ทุกรอบ)

อัปเดตล่าสุด: 2026-12-05 03:40 โดย Claude

| ลำดับ | รหัส | งาน | prompt | สถานะ |
|---|---|---|---|---|
| 1 | N1 | อาร์ตหมู่บ้านกลาง: ตึก ของตกแต่ง NPC 8 ตัว (ข้อ 1–33) | `art/prompts/10-hub-village.md` | พร้อม |
| 2 | N2 | ภาพแผนที่โลก (พื้นหลังหน้าเลือกแมป 5 แมป + หมู่บ้าน) | `art/prompts/11-world-map.md` | รอ prompt |
| 3 | N3 | มอนแมป 2 ป่าเห็ด: เห็ด ค้างคาว หมาป่า + บอสราชินีเห็ด | `art/prompts/12-mushroom-forest-monsters.md` | รอ prompt |
| 4 | N4 | ของประกอบฉากแมป 2 ป่าเห็ด | `art/prompts/13-mushroom-forest-props.md` | รอ prompt |
| 5 | N5 | พื้นแมปแบบต่อกันได้ (หญ้าทุ่งสไลม์ พื้นป่าเห็ด ทางดิน ลานหินในเมือง) | `art/prompts/14-ground-tiles.md` | รอ prompt |
| 6 | N6 | ท่าโจมตีและท่าโดนตีของ Warrior และ Mage | `art/prompts/15-hero-action-frames.md` | รอ prompt |

## หมายเหตุถึง Codex
- N1: ใน prompt เขียนว่าให้อัปเดตแถวใน `docs/tasks.md` — คืนนี้**ไม่ต้อง** ให้เขียนลง `coord/codex-status.md` แทน · และเขียนว่า publish ตามกฎ AGENTS.md — คืนนี้ push เข้า `codex/night-art` แทน main
- N1 ใหญ่ (33 ภาพ) ให้ commit+push ทุก 5–8 ภาพ Claude จะได้ทยอยใส่ในเกมระหว่างที่คุณทำต่อ ลำดับที่ Claude อยากได้ก่อน: ตึกทั้งหมด → น้ำพุ → NPC → ของตกแต่ง
