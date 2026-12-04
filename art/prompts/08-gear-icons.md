# ไอคอนของสวมใส่ วัตถุดิบ และเหรียญ ชุดแรก (สำหรับ Codex)

> งาน X8 ใน docs/tasks.md · สถานะ: รอ · **ทำเตรียมไว้สำหรับขั้นที่ 2** (ของดรอป ตีบวก กระเป๋า) ภาพจะยังไม่ขึ้นในเกมจนกว่าระบบของสวมใส่จะเริ่ม · รายการของมาจาก docs/06-items-economy.md หัวข้อ "ชุดของเริ่มต้น" · ทำแค่ไอคอนในกระเป๋า ยังไม่ทำภาพของสวมบนตัวละคร (ดูท้ายไฟล์)

## ข้อความสำหรับวางใน Codex (เจ้าของคัดลอกไปวางได้เลย)
```
อ่าน AGENTS.md, docs/01-art-bible.md และ docs/06-items-economy.md ก่อน
แล้วทำงานตาม art/prompts/08-gear-icons.md ข้อ 1–24
บันทึกลง art/incoming/ ด้วยชื่อไฟล์ที่กำหนด อัปเดตแถว X8 ใน docs/tasks.md
แล้วเปิด Pull Request ชื่อ "Art: gear and material icons"
ถ้าสร้างภาพเองไม่ได้ ให้บอกผมตรงๆ ห้ามใช้ภาพจากที่อื่นแทน
```

## ขั้นตอนสำหรับ Codex
1. Read `AGENTS.md`, then `docs/01-art-bible.md` ("ขนาดในเกม", "ไอคอนและของประกอบฉาก", "สีประจำคลาส"), then `docs/06-items-economy.md` ("ช่องสวมใส่", "ความหายาก", "ชุดของเริ่มต้น").
2. If the passive and item icons of task X3 (`icon_passive_*`, `icon_item_*`) are already in `art/incoming/`, match their outline weight, shading and amount of detail, so all pixel icons look like one family. Otherwise make item 1 first and use it as the reference for the rest.
3. Draw each icon on a 32×32 pixel grid and upscale every pixel to an exact 32×32 block (1024×1024 output). Check with `npm run art -- art/incoming/<file>`: it should say the image is an exact ×32 grid.
4. Draw every item in its own natural material colors (iron is grey, oak is brown, gold is gold). Do **not** color items by rarity: the game shows rarity with the color of the slot frame and the item name, so one icon serves every rarity.
5. Items marked Warrior or Mage must hint their class at a glance (Warrior red and silver, Mage blue and violet, see "สีประจำคลาส"). Items marked "ทุกคลาส" stay neutral brown and grey.
6. Save each result to `art/incoming/` with the exact file name.
7. Update row X8 in `docs/tasks.md`: status and the files you produced. Add one preview to `docs/art-previews/` with all 24 icons in a grid at ×2 on a dark background, grouped as in the table.
8. Work on your own branch and open a pull request to `main` titled "Art: gear and material icons". List anything that came out off-spec.
9. If you cannot make the images, stop and tell the owner. Don't use stock icons or anything from another game.

## บล็อกสไตล์ (วางก่อนทุกข้อ · เหมือนไอคอนงาน X3)
```
Pixel art game icon. Crisp hard-edged square pixels on a uniform grid, no anti-aliasing, no blur, no soft gradients, no noisy dithering. Draw it on a 32x32 pixel grid and upscale each pixel to an exact 32x32 block (1024x1024 output). One bold, simple object, centered, filling about 28 of the 32 pixels, easy to read at small size, seen at a slight three-quarter angle. A 1-pixel dark outline around the object, using a dark shade of its main color (not pure black). Light from the top-left. At most 12 colors. Cute but cool, all-ages fantasy RPG. Transparent background; if transparency is not possible, use a flat solid #FF00FF magenta background. No frame, no border, no circle behind the object, no text, no letters, no numbers, no watermark.
```

## รายการ
### อาวุธ (มือขวา)
| ข้อ | ไฟล์ | ใช้ได้ | คำบรรยาย (วางต่อท้ายบล็อกสไตล์) |
|---|---|---|---|
| 1 | `icon_gear_sword_iron.png` | Warrior | A one-handed iron sword pointing up-right, plain grey blade, red leather grip, small silver crossguard. |
| 2 | `icon_gear_greatsword_iron.png` | Warrior (สองมือ) | A big two-handed iron greatsword pointing up-right, wide grey blade, long red-wrapped handle, heavy crossguard. Clearly bigger and broader than item 1. |
| 3 | `icon_gear_wand_oak.png` | Mage | A short oak wand pointing up-right with a small pale-blue crystal tip and a violet ribbon tied near the handle. |
| 4 | `icon_gear_staff_oak.png` | Mage (สองมือ) | A long oak staff standing diagonally, its top curled around a glowing blue crystal. Clearly longer than item 3. |

### มือซ้าย
| ข้อ | ไฟล์ | ใช้ได้ | คำบรรยาย |
|---|---|---|---|
| 5 | `icon_gear_shield_wood.png` | Warrior | A round wooden shield with an iron rim and a red painted stripe across it. No emblem. |
| 6 | `icon_gear_spellbook.png` | Mage | A closed blue leather spellbook with gold corner caps and a small violet gem on the cover. |

### หมวก
| ข้อ | ไฟล์ | ใช้ได้ | คำบรรยาย |
|---|---|---|---|
| 7 | `icon_gear_helm_iron.png` | Warrior | A rounded iron helmet with a nose guard and a short red plume on top. |
| 8 | `icon_gear_hat_cloth.png` | Mage | A soft indigo cloth hat with a wide floppy brim and a pointed tip that bends to one side. |
| 9 | `icon_gear_headband_leather.png` | ทุกคลาส | A brown leather headband tied in a small knot, with two short tails. |

### เสื้อ
| ข้อ | ไฟล์ | ใช้ได้ | คำบรรยาย |
|---|---|---|---|
| 10 | `icon_gear_armor_iron.png` | Warrior | An iron chest plate with shoulder guards and a red cloth trim at the waist. |
| 11 | `icon_gear_robe_cloth.png` | Mage | A blue cloth robe with wide sleeves and a violet sash. |
| 12 | `icon_gear_tunic_leather.png` | ทุกคลาส | A brown leather tunic with a simple belt and stitched seams. |

### กางเกง
| ข้อ | ไฟล์ | ใช้ได้ | คำบรรยาย |
|---|---|---|---|
| 13 | `icon_gear_greaves_iron.png` | Warrior | A pair of iron leg guards with knee plates. |
| 14 | `icon_gear_pants_cloth.png` | ทุกคลาส | A pair of plain brown cloth trousers with a rope belt. |

### รองเท้า
| ข้อ | ไฟล์ | ใช้ได้ | คำบรรยาย |
|---|---|---|---|
| 15 | `icon_gear_boots_iron.png` | Warrior | A pair of heavy iron boots with red cloth at the top. |
| 16 | `icon_gear_boots_leather.png` | ทุกคลาส | A pair of brown leather boots with folded tops. |

### แหวน (ไม่แสดงบนตัวละคร มีแค่ไอคอน)
| ข้อ | ไฟล์ | ใช้ได้ | คำบรรยาย |
|---|---|---|---|
| 17 | `icon_gear_ring_ruby.png` | ทุกคลาส | A gold ring with a bright red faceted gem, seen at an angle. |
| 18 | `icon_gear_ring_sapphire.png` | ทุกคลาส | A silver ring with a bright blue faceted gem, seen at an angle. |

### วัตถุดิบ (ดรอปจากทุ่งสไลม์ ใช้ตีบวก)
| ข้อ | ไฟล์ | คำบรรยาย |
|---|---|---|
| 19 | `icon_mat_jelly_green.png` | A wobbly cube of translucent green slime jelly with a white shine. |
| 20 | `icon_mat_jelly_purple.png` | A wobbly cube of translucent purple slime jelly with a tiny green bubble rising from it. |
| 21 | `icon_mat_crown_shard.png` | A broken shard of a small gold crown with one red jewel, glinting. |
| 22 | `icon_mat_enhance_stone.png` | A rough chunk of grey ore with glowing pale-blue crystal veins. |

### เงินในเกม
| ข้อ | ไฟล์ | คำบรรยาย |
|---|---|---|
| 23 | `icon_coin.png` | A single round gold coin stamped with a simple eight-ray sun, shiny highlight on the top-left. |
| 24 | `icon_coin_pile.png` | A small pile of four or five gold coins like item 23, one standing on its edge. |

## ยังไม่ทำในรอบนี้: ภาพของสวมบนตัวละคร
ของที่แสดงบนตัว (อาวุธ หมวก เสื้อ กางเกง รองเท้า) ต้องวาดเป็นชั้นซ้อนบนแผ่นเฟรมยืนและวิ่งให้ตรงตำแหน่งทุกเฟรม ต้องมีแม่แบบตัวพื้นฐานและสคริปต์ตรวจตำแหน่งก่อน (docs/06-items-economy.md ข้อเสนอข้อ 3) Claude จะเขียนโจทย์แยกเมื่อเริ่มขั้นที่ 2

## หลังได้ภาพ (Claude ทำ)
`npm run art` ย่อกลับเป็น 32×32 · เก็บไว้ใน `public/assets/` ก่อน ใช้เมื่อทำกระเป๋า ของดรอป และช่างตีเหล็กในขั้นที่ 2
