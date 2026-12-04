# ไอคอนสกิลใหม่ 4 ท่า (เลเวลตัวละคร 8 และ 10) · สำหรับ Codex · งาน N12 ในคิวกลางคืน

> เจ้าของขอ 2026-12-05 (คืนทำงานเอง): อยากให้มีสกิลมากขึ้น เล่นได้ยาวขึ้น · ชุดสกิลคลาสแรกเพิ่มจาก 6 เป็น 8 ท่า (docs/02-classes.md) · ตอนนี้เกมใช้ไอคอนชั่วคราวที่โค้ดวาด (src/render/pendingSkillIcons.ts) รอภาพจริงชุดนี้

## ขั้นตอนสำหรับ Codex
1. Read `AGENTS.md` and `art/prompts/03-icons.md` (the X2 skill icons). Follow its style block and steps exactly so these 4 sit next to the 14 existing skill icons without standing out: same painted look, same framing, same light from the top-left, same background treatment.
2. Look at `public/assets/icon_skill_*.png` (the selected X2 icons) side by side while drawing.
3. Save to `art/incoming/` with the names below. Check each with `npm run art -- --out=<scratch> <file>` (skill icons are shrunk smoothly to 96, like X2).
4. Preview `docs/art-previews/n12-skill-icons.png`: the 4 new icons next to the 7 icons of the same class at the in-game size (about 60 px) and at ×2.
5. No text, letters or numbers. Original designs only.

## รายการ
| ข้อ | ไฟล์ | คลาส · ปลดที่ | สิ่งที่ต้องเห็น |
|---|---|---|---|
| 1 | `icon_skill_blade_orbit.png` | Warrior · Lv 8 | **Spinning Blades:** three short steel swords circling in a ring (motion arcs), blades pointing along the circle, a faint silver-blue glow. Warrior colours (steel, warm gold trim). |
| 2 | `icon_skill_sky_blades.png` | Warrior · Lv 10 | **Sky Swords:** one giant golden-hilted sword plunging straight down from bright clouds, speed lines, a small burst of cracked ground at the bottom. |
| 3 | `icon_skill_ice_lance.png` | Mage · Lv 8 | **Ice Lance:** a long sharp crystal lance of pale blue ice flying diagonally (bottom-left to top-right), frost particles trailing. Mage palette (blue, violet accents). |
| 4 | `icon_skill_thunder_storm.png` | Mage · Lv 10 | **Thunderstorm:** a dark purple storm cloud with two bright yellow-white lightning bolts striking down, small sparks. |

## หลังได้ภาพ (Claude ทำ)
ลบ id ทั้ง 4 ออกจาก `PENDING_SKILL_ICONS` ใน src/render/pendingSkillIcons.ts แล้วเกมจะโหลดไฟล์จริงแทนภาพชั่วคราวเอง
