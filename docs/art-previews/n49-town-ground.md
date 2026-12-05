# N49 พื้นเมือง HD — 28/35 PNG

35PNG =37รายการเมื่อแยกเฟรมน้ำ · ภาพด้านบนผสม variantวัสดุ 3×3 ที่กริดจริง1× เพื่อดูรอยต่อ พร้อมatlasชิ้นอื่นที่กริด1× · ยังไม่ต่อเข้าเกม

ทุกภาพสร้างจาก builtin image_gen แยกต่อvariant แล้ว area sample ลงกริดตามโจทย์ ใช้paletteวัสดุร่วม≤32สี alpha0/255 หินใช้offset torusและmin-error pixel quiltingจากเนื้อภาพเดิม (ไม่มีlinear-blendที่seam) ส่วนดิน/ทรายลบlow-frequency valuefieldและBใช้histogramสีเท่าAทุกสี ไม่มีกรอบสีเรียบ · canonicalขยายจำนวนเต็มแบบทุกบล็อกRGBAตรงกัน · patchesใช้fringeวัสดุเองไม่มีoutline

ตราลานกลางคุมเป็นวงกลมกับรังสีสั้น8อันยาว~18nativepxนอกวง; n49-mosaic-sun.mjs เติมเฉพาะปลายรังสีเดิมด้วยเนื้อหินจากภาพเดียวกัน คงวงแหวน/palette

รอบแก้9ไฟล์: ดู n49-town-ground-revision9.png เปรียบเทียบก่อน/หลังผสมrandom3×3 seed17/7919/65537; mean luminance dirtA/B=145.3728843872 และ sandA/B=191.4294071777 ต่างกันน้อยกว่า1e-10 ค่าบนสเกล0–255 หินตลาดเปลี่ยนเป็นbeigeเทาอุ่นตามtitleBG ไม่ชมพู ส่วน19ไฟล์อื่นคงhashเดิม · ยังรอClaudeตรวจรอบแก้

ดูprompt/guide/provenanceใน art/source/n49-* · แนะนำถนนปั๊มทุก44worldpx ทางดิน32worldpx; roadstamp3อันใช้centerRGBAเดียวกัน

ข้อจำกัดที่ทราบ: ตัวแปลงsheetของน้ำ_3fไม่รับcanonicalexpanded1536×512; เก็บcanonicalตามโจทย์และตรวจscratchnative384×128พร้อมเทียบทุกพิกเซลแทน ส่วนshadow_wallใช้ --min-grid=32 และshadow_blob --min-grid=48
