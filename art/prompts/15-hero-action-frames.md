# ท่าโจมตีและท่าโดนตีของ Warrior และ Mage (สำหรับ Codex · งาน N6 ในคิวกลางคืน)

> ตอนนี้ตัวละครมีแค่ท่ายืน 2 เฟรมกับท่าวิ่ง 4 เฟรม ตอนโจมตีตัวไม่ขยับเลย ดูแข็ง · ชุดนี้เพิ่มท่าโจมตีและท่าโดนตี ให้เกมดูมีชีวิต

## ขั้นตอนสำหรับ Codex
1. Read `AGENTS.md` and `docs/01-art-bible.md` (Master Plan proportions, "ภาพตัวละคร 2 ระดับ", "แอนิเมชัน"). The current selected sheets are the model and must not change: `art/incoming/hero_warrior_default_idle_2f.png`, `hero_warrior_default_run_4f.png`, `hero_mage_default_idle_2f.png`, `hero_mage_default_run_4f.png` (check `art/selected-assets.json` for the exact canonical names). Same character, same colors, same outline, same head, same weapon.
2. True pixels at the final size, one row of 64×64 frames, transparent background, no upscaling, no anti-aliasing. Body about 46 px tall, **lowest foot pixel on row 54** in every frame, three-quarter view facing right. Weapon swings may reach outside the body area but must stay inside the 64×64 cell.
3. Check each sheet with `npm run art -- --out=<scratch> art/incoming/<file>` (must print `COPY ... copied unchanged`).
4. Preview `docs/art-previews/n6-hero-action-frames.png` (each sheet ×4, frames side by side, next to idle frame 0) and a GIF `docs/art-previews/n6-hero-action-frames.gif` (idle → attack → idle, and hurt).

## รายการ
| ข้อ | ไฟล์ | ขนาด | เฟรม |
|---|---|---|---|
| 1 | `hero_warrior_default_attack_3f.png` | 192×64 | 0: wind-up, sword raised back over the shoulder, shield forward. 1: mid-swing, sword horizontal in front, body twisted forward, a short pale swoosh arc (2–3 px, part of the frame). 2: follow-through, sword low in front, weight on the front foot. |
| 2 | `hero_warrior_default_hurt_1f.png` | 64×64 | Recoiling backwards (to the left), eyes squeezed shut, shield raised, one foot lifted. Feet still end on row 54 for the planted foot. |
| 3 | `hero_mage_default_attack_3f.png` | 192×64 | 0: staff pulled back, free hand gathering a small glowing orb. 1: staff thrust forward, crystal flashing bright, robe flaring. 2: recovery, staff still forward, small sparkle fading. |
| 4 | `hero_mage_default_hurt_1f.png` | 64×64 | Recoiling backwards, hat tilted, eyes squeezed shut, staff held across the body. |

## หลังได้ภาพ (Claude ทำ)
`npm run art` คัดลอกไป `public/assets/` แล้วเกมเล่นท่าโจมตีตอนโจมตีปกติและใช้สกิล ท่าโดนตีตอนเสียเลือด (ร่วมกับการกระพริบขาวเดิม)
