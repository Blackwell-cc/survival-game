# N50 ชุดตึกหมู่บ้าน HD — Style anchor 1/55

บ้านแดง prop_town_house_red.png สร้างใหม่ด้วยbuiltin image_gen1ครั้ง ใช้N48overviewหมุด17กับmarketเป็นidentityreferenceเท่านั้น ไม่ได้crop/pasteconceptมาเป็นasset N48สามภาพเจ้าของผ่านแล้ว; WarriorN47ผ่าน20:20 ใช้frame128×128จริงเป็นตัวเทียบสเกล ส่วนN50บ้านนี้ส่งให้rootตรวจstyleก่อนผลิตชิ้นอื่น ยังไม่อ้างเข้าเกม/ownerอนุมัติN50

ตาราง55Bมีรายชื่อจริง55PNG ไม่ใช่56 (คิวใช้คำว่าราว56): anchor1+townframe12+shops11+riverhomes10+small21 รายชื่อworld/grid/scale/colorLimit/anchorsplannedครบใน art/source/n50-plan.json ไม่เติมของที่ไม่ได้สั่ง

## ตัวตั้งสไตล์

บ้านครีมโครงไม้เข้มสองชั้น (ชั้นล่าง+ชั้นใต้จั่ว) หลังคากระเบื้องterracottaแดงส้ม ปล่องหินซ้าย ประตูไม้โค้ง หน้าต่างอุ่น กระบะดอกไม้ตามhouse17 วาดใหม่เป็นHDกริด300×320 ครอบโลก150×160 ขยายcanonical×3=900×960 รักษาaspectของguide ไม่มีoutlineขาว/พื้นติดมา แสงซ้ายบน 1pxoutlineเฉดเข้มของวัสดุ ไม่ใช้blackบนตัวตึก

สีจริง44/48รวมblack เงาพื้นเป็น#000000ล้วนเฉพาะขวาล่าง มี495nativepixelsที่มองเห็นหลังวางbody (bodyBlack=0) shadowboundsจริง 242,284,285,317 อยู่ในcanvasและจบก่อนfrontbase bodybounds 14,31,283,318 แถวฐานหน้า318ซึ่งอยู่ท้าย2แถว ตัวอย่างบนN49grassเปลี่ยนblackเป็นopacity0.2ให้เห็นทิศแสง; canonicalยังblackทึบเพื่อให้rendererคุมopacity

## ภาพเทียบสเกล

[native1×คู่Warrior](n50-house-red-scale.png): บ้านวาง50,30 ฐาน318+30=348; Heroวาง420,240 เท้า108+240=348 ไม่มีการขยายฮีโร่ให้ดูเด่นเกินจริง

[FullHDgameview](n50-house-red-gameview.png): แสดงโลกสูง640px world×1.6875/HD×0.84375 ตัวHeroสูง92native=46world=77.625screenpx แสดงบนN49grassและถนนเพื่อดูฐาน/เงาเท่านั้น ไม่ใช่ภาพเมืองN48ที่rebuildครบแล้ว (จะทำเมื่อครบkit)

## Anchors (nativegridpixels)

- origin150,318; doorcentre88,266; doorbase88,311; interaction88,318
- chimneytop82,37; lantern123,238; windowlights149,159และ185,241
- blockingfootprint x38,y267,width220,depth52,bottom319 (world110×26); ไม่รวมหลังคายื่น/เงา

Prompt/guideSHA/canonicalSHA/palette/anchorsจริงอยู่JSON พร้อมsource art/source/n50-house_red-guide.png, n50-normalize.mjs, n50-house-red-finishing.json ภาพpreviewประกอบซ้ำด้วย node art/source/n50-preview.mjs ไม่แก้runtime/registry
