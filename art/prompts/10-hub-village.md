# อาร์ตหมู่บ้านกลาง: ตึก ของตกแต่ง และ NPC (สำหรับ Codex)

> งานอาร์ตหมู่บ้านใน docs/tasks.md (เฟส 2) · สถานะ: รอ · ยังไม่ได้ส่งให้ Codex
>
> ตอนนี้ตึกและของตกแต่งในหมู่บ้านวาดด้วยโค้ด (src/render/hubArt.ts) และ NPC ใช้ตัวละครคลาสเปลี่ยนสี ภาพชุดนี้มาแทนทีละชิ้นได้ ขนาดผืนตรงกับของเดิมทุกชิ้น เกมจึงวางทับได้โดยไม่ต้องย้ายตำแหน่งในผัง · ดูผังและหน้าตาหมู่บ้านใน docs/03-stages-monsters.md หัวข้อ "หมู่บ้านกลาง"

## ข้อความสำหรับวางใน Codex (เจ้าของคัดลอกไปวางได้เลย)
```
อ่าน AGENTS.md, docs/01-art-bible.md และ docs/03-stages-monsters.md หัวข้อ "หมู่บ้านกลาง" ก่อน
แล้วทำงานตาม art/prompts/10-hub-village.md ข้อ 1–33
บันทึกลง art/incoming/ ด้วยชื่อไฟล์ที่กำหนด อัปเดตแถว "อาร์ตหมู่บ้าน" ใน docs/tasks.md
แล้วทำตามกฎส่งงานอาร์ตใน AGENTS.md
ถ้าสร้างภาพเองไม่ได้ ให้บอกผมตรงๆ ห้ามใช้ภาพจากที่อื่นแทน
```

## ขั้นตอนสำหรับ Codex
1. Read `AGENTS.md`, `docs/01-art-bible.md` (Master Plan, "ฉากด่าน", file naming), `docs/art-registry.md` and `art/selected-assets.json`. The village must look like the same world as the selected slime-field props (`prop_tree_round`, `prop_fence`, `prop_crate`, `prop_barrel`) and the Warrior sheet (`hero_warrior_default_idle_2f.png`, 46 px tall).
2. Run the game (`npm run dev`, press "ออกผจญภัย") to see the current code-drawn village. Each item below replaces one code-drawn piece with the **same canvas size**, so keep the same layout: the door, chimney, lantern and fountain-bowl positions listed in the notes are used by the game for smoke, light and water effects.
3. Make item 1 first and use it as the style reference for every building. Make item 26 the reference for the other NPCs.
4. Draw every `prop_hub_` item on the exact pixel grid in the "ผืน" column, then upscale each pixel to an exact square block by the given factor. `npm run art` rejects `prop_` images that are not an exact whole-number blow-up. Check each file with a scratch run before publishing.
5. **Foot point:** every piece stands on the bottom-centre of its canvas. Draw the ground line of the building (bottom of the front wall, or the feet of a prop) on the last 1–2 rows, centred. Nothing below it.
6. No text, letters or numbers anywhere (signs use picture icons only). No real religious symbols: the only emblem is our sun emblem (`art/incoming/ui_emblem_sun.png`, X7).
7. Save each file to `art/incoming/` with the exact name. Add a preview `docs/art-previews/hub-village.png` showing the buildings in a row with the Warrior at true scale on grass (#4a8c3a), plus the NPC sheets.
8. Publish under the standing art rule in AGENTS.md (selection registry, `npm run art:registry`, task row, push). Record the set as "created/selected", not "integrated": Claude wires it into the game afterwards.

## บล็อกสไตล์ (วางก่อนทุกข้อ)
```
Pixel art building or prop for a cozy top-down action RPG village, seen from slightly above and in front (three-quarter view, front wall facing the viewer, roof visible from above), matching small chibi characters about 46 pixels tall. Crisp hard-edged square pixels on a uniform grid, no anti-aliasing, no blur, no soft gradients, no noisy dithering. Limited palette, at most 24 colors per image. A 1-pixel dark outline around the silhouette, using a dark shade of the neighbouring color (not pure black). Light from the top-left. Warm, friendly, hand-painted pixel feel: cream plaster, warm wood, grey stone, saturated roof colors, cute and all-ages. Transparent background; if transparency is not possible, use a flat solid #FF00FF magenta background. One object only, centered horizontally, standing on the bottom edge, nothing cropped. No cast shadow on the ground (the game draws shadows), no grass patch around the base, no text, no watermark.
```

## ตึก (ทุกหลังมีประตูหน้าตรงกลางค่อนล่าง เว้นแต่บอกไว้)
| ข้อ | ไฟล์ | ผืน → ขยาย | ใช้แทน | คำบรรยาย (วางต่อท้ายบล็อกสไตล์) |
|---|---|---|---|---|
| 1 | `prop_hub_house_red.png` | 152×160 → ×6 | บ้านชาวบ้าน หลังคาแดง | A small two-storey village cottage: cream plaster walls with dark wooden timber frame, a steep red tiled roof, a green wooden door in the middle of the front wall, two small windows with shutters, a stone base, a little stone chimney on the right side of the roof. **Chimney top at about 35 px right of centre, 156 px above the bottom.** |
| 2 | `prop_hub_house_blue.png` (แนบข้อ 1) | 152×160 → ×6 | บ้านหลังคาฟ้า | The same cottage with a blue slate roof and a red door. Same size, same outline, same chimney place. |
| 3 | `prop_hub_inn.png` (แนบข้อ 1) | 206×178 → ×5 | บ้านพัก (โรงเตี๊ยม) | A wider, welcoming two-storey inn: timber and cream plaster, a green roof, a double wooden door with a small porch roof, warm lit windows, a hanging wooden sign with a crescent moon icon, flower boxes under the windows. Chimney on the left: **top at about 63 px left of centre, 176 px above the bottom.** |
| 4 | `prop_hub_potion_shop.png` (แนบข้อ 1) | 164×176 → ×5 | ร้านยา | A cozy apothecary shop: purple roof, cream walls, a big front window full of colorful potion bottles (red, blue, green), a purple door, a hanging sign with a round red potion bottle icon, a few herb pots by the door. |
| 5 | `prop_hub_smithy.png` (แนบข้อ 1) | 214×178 → ×5 | โรงตีเหล็ก | A sturdy stone blacksmith workshop: grey stone walls, a dark slate roof, a wide open forge on the right side glowing orange, tools hanging on the wall, a hanging sign with an anvil icon, a big square stone chimney on the left: **top at about 72 px left of centre, 176 px above the bottom.** |
| 6 | `prop_hub_guild_hall.png` (แนบข้อ 1) | 270×218 → ×4 | หอฝึกอาชีพ | The grand class guild hall, the biggest building in town: a wide two-storey hall in cream plaster and timber on a stone base, a blue roof, a taller central tower with a round window showing the golden sun emblem, a large double wooden door, two red banners with the sun emblem on either side of the door. |
| 7 | `prop_hub_gate.png` | 244×214 → ×4 | ประตูเมือง (ใช้ทั้งประตูเหนือและใต้) | A friendly town gate seen from the front: two round grey stone towers with blue cone roofs, joined at the top by a stone walkway with battlements over an arch. The arch is open, with two wooden door leaves swung open against the towers, and a red banner with the sun emblem hanging in the middle of the arch. **The open passage in the middle must be 104 px wide** (the hero walks through it); each tower about 68 px wide. The bottom of the passage is open ground (transparent), not a wall. |
| 8 | `prop_hub_wardrobe_tent.png` | 140×128 → ×7 | เต็นท์ตู้แต่งตัว (กาชาสกิน) | A round festival tent with pink and cream vertical stripes, a pointed top with a little gold flag, the front flap tied open showing a standing mirror and a rack of colorful outfits inside. |
| 9 | `prop_hub_stall_red.png` | 106×88 → ×10 | แผงพ่อค้าผลไม้ | A wooden market stall with a red-and-cream striped awning on four posts, a counter with baskets of fruit (apples, oranges, grapes). |
| 10 | `prop_hub_stall_blue.png` (แนบข้อ 9) | 106×88 → ×10 | แผงขายยา | The same stall with a blue-and-cream awning, the counter holding rows of small potion bottles. |
| 11 | `prop_hub_stall_green.png` (แนบข้อ 9) | 106×88 → ×10 | แผงผ้า | The same stall with a green-and-cream awning, the counter holding folded colorful cloth and a roll of fabric. |
| 12 | `prop_hub_quest_board.png` | 80×92 → ×10 | กระดานเควส | A wooden notice board on two posts with a small shingled roof on top, several cream paper notes pinned to it (scribble lines only, no letters), one note with a red wax seal. |
| 13 | `prop_hub_market_board.png` (แนบข้อ 12) | 92×100 → ×9 | บอร์ดตลาดกลาง (ตลาดผู้เล่น) | A slightly bigger wooden board under a little striped awning, a big gold coin icon at the top, small picture cards pinned below (a sword, a potion, a helmet). |
| 14 | `prop_hub_fountain.png` | 190×162 → ×5 | น้ำพุลานกลาง (แลนด์มาร์ก) | The town's landmark fountain: a wide round stone basin full of blue water, a stone column rising from the middle with a smaller round bowl near the top, and a golden sun emblem on top. **Small bowl centre 94 px above the bottom (about 58 px wide); the basin water centred 50 px above the bottom (about 156 px wide, 40 px tall).** Water as flat bands of blue with a few light ripples; the game adds drips and sparkles. |

## ของตกแต่งในเมือง
| ข้อ | ไฟล์ | ผืน → ขยาย | ใช้แทน | คำบรรยาย |
|---|---|---|---|---|
| 15 | `prop_hub_wall.png` (แนบข้อ 7) | 64×56 → ×15 | รั้วเมืองด้านบนและล่าง | One segment of the town's wooden palisade wall: sharpened log posts side by side with a horizontal beam, seen from the front. **Tiles seamlessly left-to-right**: the left and right edges must join with a copy of itself. |
| 16 | `prop_hub_wall_post.png` (แนบข้อ 15) | 14×56 → ×16 | รั้วเมืองด้านข้าง | A single log post of the same palisade seen end-on, so the side walls read as a line of posts. The game repeats it every 10 px down the side. |
| 17 | `prop_hub_lamp.png` | 20×74 → ×12 | โคมไฟถนน | A dark iron street lamp post with a small glass lantern on top glowing warm yellow. **Lantern centre 63 px above the bottom.** |
| 18 | `prop_hub_bench.png` | 46×28 → ×20 | ม้านั่ง | A wooden park bench with a backrest, seen from the front. |
| 19 | `prop_hub_planter.png` | 42×26 → ×20 | กระบะดอกไม้ | A wooden flower box with small red, yellow and white flowers. |
| 20 | `prop_hub_dummy.png` | 32×50 → ×18 | หุ่นฝึก | A straw training dummy on a wooden pole with a cross-beam for arms and a sack head (no face). |
| 21 | `prop_hub_anvil.png` | 34×24 → ×25 | ทั่งตีเหล็ก | A dark iron anvil on a wooden stump. |
| 22 | `prop_hub_weapon_rack.png` | 46×44 → ×20 | ชั้นวางอาวุธฝึก | A wooden rack holding two wooden practice swords, a training staff and a round wooden shield. |
| 23 | `prop_hub_well.png` | 62×78 → ×12 | บ่อน้ำ | A round stone well with a small wooden roof on two posts, a rope and a wooden bucket. |
| 24 | `prop_hub_signpost.png` | 38×54 → ×17 | ป้ายบอกทาง | A wooden signpost with two arrow-shaped boards pointing different ways (no writing). |
| 25 | `prop_hub_hay.png` | 36×28 → ×25 | ฟางมัด | A round-cornered hay bale tied with two ropes. |

## NPC (แผ่นเฟรมยืน 2 เฟรม แบบเดียวกับตัวละครผู้เล่น)
ใช้ Master Plan ใน docs/01-art-bible.md: ช่องละ 64×64 ตัวสูงราว 46 px เท้าต่ำสุดแถว 54 หันขวา เฟรม 2 ขยับหายใจเล็กน้อย · ไฟล์ละ 128×64 (2 ช่องเรียงแนวนอน ไม่ขยาย) เหมือน `hero_warrior_default_idle_2f.png` · ชุดสุภาพทุกตัว ไม่มีอาวุธมีคม (ยกเว้นทหารยามถือหอกปลายทู่) · ชื่อในเกมดูที่ `hub.npc.*.role` ใน src/i18n/th.json

| ข้อ | ไฟล์ | NPC | คำบรรยาย |
|---|---|---|---|
| 26 | `npc_guard_idle_2f.png` | ทหารยามประตู (guard) | A cheerful town guard in a blue tabard with the small sun emblem, a round steel helmet, holding a tall blunt spear upright. Brown skin, short black hair. |
| 27 | `npc_apothecary_idle_2f.png` (แนบข้อ 26) | หมอยา (potion) | A young herbalist in a purple robe and apron with little potion bottles on the belt, long green hair. |
| 28 | `npc_trainer_idle_2f.png` (แนบข้อ 26) | ครูฝึกอาชีพ (trainer) | A veteran class trainer: older, short silver hair and beard, tan skin, a red coat over light armor, arms crossed. |
| 29 | `npc_blacksmith_idle_2f.png` (แนบข้อ 26) | ช่างตีเหล็ก (smith) | A strong blacksmith with a leather apron, rolled sleeves, short red hair, tan skin, a hammer resting on the shoulder. |
| 30 | `npc_stylist_idle_2f.png` (แนบข้อ 26) | ช่างแต่งตัว (wardrobe) | A stylish tailor in a pink and cream outfit with a measuring tape round the neck, pink ponytail. |
| 31 | `npc_merchant_idle_2f.png` (แนบข้อ 26) | พ่อค้า (merchant) | A friendly round merchant in a green vest and cap, a coin pouch on the belt, a small mustache. |
| 32 | `npc_elder_idle_2f.png` (แนบข้อ 26) | ผู้ใหญ่บ้าน (elder) | A kind village elder with long silver hair and beard, a cream robe and a wooden walking staff. |
| 33 | `npc_innkeeper_idle_2f.png` (แนบข้อ 26) | เจ้าของบ้านพัก (inn) | A smiling innkeeper with a white apron over a brown dress, hair in a bun, holding a wooden mug. |

## หลังได้ภาพ (Claude ทำ)
- รัน `npm run art` แล้วใน `src/scenes/HubScene.ts` โหลด `assets/prop_hub_*.png` ด้วยชื่อ texture เดิม `hub-<kind>` (เช่น `hub-house`, `hub-houseBlue`, `hub-gate`) ก่อน `makeHubArt` ทำงาน · ชิ้นที่ยังไม่มีภาพยังใช้ภาพจากโค้ดต่อไป
- NPC: โหลดแผ่นเฟรม `npc_*_idle_2f.png` แทนตัวละครคลาสเปลี่ยนสี (ตอนนี้ตั้งใน `HUB_SPOTS` ของ src/data/hub.ts)
- อัปเดต usage ใน `art/asset-selection.json`, รัน `npm run art:registry`, อัปเดตแถวใน docs/tasks.md
