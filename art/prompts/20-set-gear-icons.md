# ไอคอนของชุดเซตและของแรร์ประจำด่าน โซน 1 (สำหรับ Codex · งาน N11 ในคิวกลางคืน)

> เจ้าของตัดสินใจ 2026-12-05 (docs/06-items-economy.md "ชุดเซต", "ความหายาก"): ของบางชิ้นเป็นเซต ใส่ครบได้ออปชันเสริม เพื่อให้คนสะสมและซื้อขาย · แต่ละด่านมีของแรร์ประจำด่าน · ชุดนี้ต่อจากงาน X8 (`art/prompts/08-gear-icons.md`) ใช้บล็อกสไตล์และขั้นตอนเดียวกันทุกอย่าง

## ขั้นตอนสำหรับ Codex
1. Read `art/prompts/08-gear-icons.md` and follow its steps 1–6 and its style block exactly (32×32 grid blown up to an exact ×32 block, natural material colors, **not** colored by rarity: the game shows rarity with the slot color).
2. Items of one set share a clear family look (the same colors, trim and emblem shape), so a player can tell they belong together at a glance.
3. Preview `docs/art-previews/n11-set-gear-icons.png`: all icons at ×2 on a dark background, grouped by set, each one on a rarity slot (`ui_item_slot_*` from N9 if it exists, else plain squares).

## รายการ
| ข้อ | ไฟล์ | กลุ่ม | คำบรรยาย |
|---|---|---|---|
| 1 | `icon_gear_helm_caravan.png` | เซตองครักษ์เกวียน | A sturdy round guard's helmet: steel with teal-blue cloth trim and a small brass wagon-wheel badge on the front. |
| 2 | `icon_gear_armor_caravan.png` | เซตองครักษ์เกวียน | A guard's padded chest armor: steel plates over teal-blue cloth, the same brass wagon-wheel badge on the chest. |
| 3 | `icon_gear_boots_caravan.png` | เซตองครักษ์เกวียน | Tall travelling boots: brown leather with steel toe caps and teal-blue straps, a tiny brass wheel buckle. |
| 4 | `icon_gear_dagger_bandit.png` | เซตโจรทุ่งหญ้า | A short curved dagger with a green-wrapped grip and a small mask-shaped guard. |
| 5 | `icon_gear_headband_bandit.png` | เซตโจรทุ่งหญ้า | A green cloth headband/mask tied with long trailing ends. |
| 6 | `icon_gear_ring_bandit.png` | เซตโจรทุ่งหญ้า | A dark bronze ring with a small green gem shaped like a mask. |
| 7 | `icon_gear_sword_slime.png` | ของแรร์ด่าน 5 (ราชาสไลม์) · Warrior | A short sword whose blade is translucent green slime jelly with a tiny gold crown on the crossguard. |
| 8 | `icon_gear_staff_slime.png` | ของแรร์ด่าน 5 (ราชาสไลม์) · Mage | A wooden staff topped with a wobbly green slime orb wearing a tiny gold crown. |
| 9 | `icon_gear_ring_wolf.png` | ของแรร์ด่าน 6 (หมาป่า) | A silver ring set with a white wolf fang. |
| 10 | `icon_gear_cloak_wagon.png` | ของแรร์ด่าน 8 (คุ้มกันเกวียน) | A traveller's cloak, cream canvas with a teal lining (worn as armor). |
| 11 | `icon_gear_club_chief.png` | ของแรร์ด่าน 10 (หัวหน้าโจร) · Warrior | A huge wooden club with iron bands and a red ribbon, like the Bandit Chief's. |
| 12 | `icon_gear_hat_chief.png` | ของแรร์ด่าน 10 (หัวหน้าโจร) | A wide-brimmed feathered hat with a gold band. |
| 13 | `icon_mat_slime_gel.png` | วัตถุดิบ | A wobbly cube of green slime jelly with a highlight. |
| 14 | `icon_mat_wolf_pelt.png` | วัตถุดิบ | A rolled grey wolf pelt tied with string. |
| 15 | `icon_mat_bandit_badge.png` | วัตถุดิบ | A bronze badge with a mask shape stamped on it. |
| 16 | `icon_mat_wagon_part.png` | วัตถุดิบ | A small wooden cart wheel with iron rim. |

## หลังได้ภาพ (Claude ทำ)
ลงทะเบียนในข้อมูลไอเทม (src/data/) ตามชื่อไฟล์ · ของเซตขึ้นชื่อเซตและจำนวนที่ใส่ในกล่องรายละเอียด · ของแรร์ประจำด่านขึ้นในตารางดรอปก่อนลงด่าน
