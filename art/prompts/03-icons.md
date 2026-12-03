# ไอคอนสกิล ความสามารถติดตัว และของในรอบ (สำหรับ Codex หรือ ChatGPT)

> งาน X2 (ข้อ 5–18) และ X3 (ข้อ 19–29) ใน docs/tasks.md · สถานะ: รอ · ใช้บนแถบสกิล การ์ดเลเวลอัป และของที่ตกบนพื้น

## ข้อความสำหรับวางใน Codex (เจ้าของคัดลอกไปวางได้เลย)
รอบแรก (X2):
```
อ่าน AGENTS.md และ docs/01-art-bible.md ก่อน แล้วทำงานตาม art/prompts/03-icons.md ข้อ 5–18
บันทึกลง art/incoming/ ด้วยชื่อไฟล์ที่กำหนด อัปเดตแถว X2 ใน docs/tasks.md
แล้วเปิด Pull Request ชื่อ "Art: skill icons"
ถ้าสร้างภาพเองไม่ได้ ให้บอกผมตรงๆ ห้ามใช้ภาพจากที่อื่นแทน
```
รอบสอง (X3): ส่งข้อความเดียวกัน เปลี่ยนเป็น "ข้อ 19–29" แถว X3 และชื่อ Pull Request "Art: passive and item icons"

## ขั้นตอนสำหรับ Codex
1. Read `AGENTS.md`, then `docs/01-art-bible.md`, especially "ไอคอนและของประกอบฉาก" and "สีประจำคลาส".
2. Make the icons in order. Make item 5 first and use it as the style reference for every other icon, so the whole set looks like one family (same outline weight, same shading, same level of detail).
3. Save each result to `art/incoming/` with the exact file name in the heading.
4. If you cannot make the images, stop and tell the owner. Don't use stock icons or anything from another game.
5. Update the matching row (X2 or X3) in `docs/tasks.md`: status and the files you produced. Add one preview image with all icons of the round in a grid to `docs/art-previews/`.
6. Work on your own branch and open a pull request to `main` with the title given above. List anything that came out off-spec.

## บล็อกสไตล์ไอคอนสกิล (ข้อ 5–18)
```
Create an original square hand-painted fantasy RPG skill icon. Use a large graphic silhouette, rounded flowing brushwork, three broad light/shadow planes, saturated jewel colors, deep corner shadows and a concentrated magical glow. Show the skill's force and direction with one dominant gesture. Keep the subject heroic and weighty, with simplified believable forms. Reduce scenery and tiny details. Match Broad Slash for lighting, finish and amount of detail. Preserve a detailed square source for cards, then check the full composition at 32×32 with at most 12 colors. Add one pale-cyan rounded-square frame with a subtle light upper-left rim, slate-blue lower-right edge and dark inner hairline. Keep the complete artwork within the frame, fill the interior with color and preserve transparent corners outside the rounded silhouette. Match the framed Broad Slash template. No gritty texture, photorealistic chrome, dense particles, pastel toy styling, letters or watermark. The frame is included in the skill artwork; the game adds only the cooldown overlay.
```

## บล็อกสไตล์ไอคอนความสามารถติดตัวและของในรอบ (ข้อ 19–29)
```
Pixel art game icon. Crisp hard-edged square pixels on a uniform grid, no anti-aliasing, no blur, no soft gradients, no noisy dithering. Draw it on a 32x32 pixel grid and upscale each pixel to an exact 32x32 block (1024x1024 output). One bold, simple symbol, centered, filling about 28 of the 32 pixels, easy to read at small size. A 1-pixel dark outline around the symbol, using a dark shade of its main color (not pure black). Light from the top-left. At most 12 colors. Cute but cool, all-ages. Transparent background; if transparency is not possible, use a flat solid #FF00FF magenta background. No frame, no border, no circle behind the symbol, no text, no letters, no numbers, no watermark.
```

## สกิล Novice: ยกเลิก ไม่ต้องทำ (เจ้าของเลิกใช้คลาส Novice 2026-12-03 · คงเลขข้อไว้เพื่อไม่ให้สับสน)
| ข้อ | ไฟล์ | คำบรรยาย (วางต่อท้ายบล็อกสไตล์) |
|---|---|---|
| 1 | `icon_skill_wood_sword.png` | A wooden practice sword pointing diagonally up-right, light brown wood with a cream cloth wrap on the handle. |
| 2 | `icon_skill_stone_throw.png` | A round grey stone flying to the right, with three short speed lines behind it. |
| 3 | `icon_skill_spin_slash.png` | A small wooden sword in the center with a circular cream-white swoosh arc spinning around it. |
| 4 | `icon_skill_dodge_roll.png` | A brown leather boot dashing to the right, with small dust puffs and a curved motion arrow behind it. |

## สกิล Warrior (สีแดง เงิน)
| ข้อ | ไฟล์ | คำบรรยาย |
|---|---|---|
| 5 | `icon_skill_broad_slash.png` | A large silver broadsword with a red hilt, swinging, with a wide white slash arc. |
| 6 | `icon_skill_whirl_slash.png` | A silver sword in the center surrounded by a full-circle white and red whirlwind of slashes. |
| 7 | `icon_skill_shield_bash.png` | An angular red-and-silver shield with beveled corners and a pointed base, bearing a golden sun with eight short rays. Its leading edge strikes to the right in a burst of golden light. |
| 8 | `icon_skill_war_cry.png` | A silver warrior helmet with orange curved shout waves bursting out from it to both sides. |
| 9 | `icon_skill_sword_wave.png` | A pale-blue crescent-shaped energy wave flying to the right, with a small silver sword tip behind it. |
| 10 | `icon_skill_charge.png` | A red-and-silver shoulder guard rushing to the right, with speed lines and a dust trail behind it. |
| 11 | `icon_skill_ground_slam.png` | A silver sword point striking brown ground, with orange impact cracks and small rocks flying up. |

## สกิล Mage (สีน้ำเงิน ม่วง)
| ข้อ | ไฟล์ | คำบรรยาย |
|---|---|---|
| 12 | `icon_skill_magic_bolt.png` | A small glowing violet magic orb flying to the right with a short sparkling tail. |
| 13 | `icon_skill_fireball.png` | An orange-red fireball flying to the right with a flame tail. |
| 14 | `icon_skill_frost_ring.png` | A ring of pale-blue ice crystals with a simple six-pointed snowflake in the center. |
| 15 | `icon_skill_chain_lightning.png` | A bright yellow lightning bolt that zigzags and splits into three branches. |
| 16 | `icon_skill_meteor.png` | A flaming rock falling diagonally from the top-right toward the bottom-left, with a fiery orange trail. |
| 17 | `icon_skill_mana_shield.png` | A translucent blue-violet hexagon-pattern bubble shield with a white glint on the top-left. |
| 18 | `icon_skill_blink.png` | A purple swirling portal with small star sparkles and a dashed arrow passing through it. |

## ความสามารถติดตัว (สีตามของ)
| ข้อ | ไฟล์ | คำบรรยาย |
|---|---|---|
| 19 | `icon_passive_vitality.png` | A plump red heart with a white shine and a small sparkle. No cross or plus sign. |
| 20 | `icon_passive_swift.png` | A brown boot with a small white wing on its side. |
| 21 | `icon_passive_power.png` | A silver armored fist with an orange power glow around it. |
| 22 | `icon_passive_haste.png` | A small golden hourglass with blue sand and a curved speed swoosh beside it. |
| 23 | `icon_passive_reach.png` | Three green concentric rings expanding outward, with four small arrows pointing out. |
| 24 | `icon_passive_magnet.png` | A red-and-silver horseshoe magnet pulling two small blue gems toward it. |
| 25 | `icon_passive_regen.png` | A sprouting green leaf pair with a soft glow and a tiny dew drop. |

## ของในรอบ (ใช้เป็นภาพของที่ตกบนพื้นด้วย)
| ข้อ | ไฟล์ | คำบรรยาย |
|---|---|---|
| 26 | `icon_item_potion.png` | A round glass flask with bright red liquid, a cork stopper and a white highlight. |
| 27 | `icon_item_bomb.png` | A round dark-blue cartoon bomb with a short lit fuse and a yellow spark. |
| 28 | `icon_item_big_gem.png` | A large faceted cyan-blue crystal gem with a bright white highlight. |
| 29 | `icon_item_bread.png` | A small golden-brown loaf of bread with a light crust highlight. |

แม่เหล็กที่ได้จากหีบใช้ภาพข้อ 24 ร่วมกัน

## หลังได้ภาพ (Claude ทำ)
รัน `npm run art` (หลังงาน C8 สคริปต์จะย่อไฟล์ `icon_` เป็น 32×32) สำหรับ `icon_skill_` ย่อทั้งช่องพร้อมกรอบฟ้ามุมมน คงความโปร่งใสเฉพาะมุมนอกกรอบ ห้ามลบสีฉากภายในกรอบ เติมขอบแบบสไปรต์ หรือวาดกรอบเกมซ้ำ แล้วผูกไอคอนกับสกิลใน `src/render/looks.ts`
