# N52b — เอฟเฟกต์จอมเวทรอบ2

ส่งแล้ว 25/25 PNG: รายการตามตารางด้านล่าง สร้างทุกแผ่นด้วย built-in image_gen เฟรมอยู่ในภาพเดียวกัน จากนั้น crop ลง native cell / packแถวเดียว / quantizeไม่เกิน64RGB / snapalpha0,64,128,192,255. ไม่มีการสร้างตัวผลึก ไฟ หรือควันจากpolygonในสคริปต์

![Native atlasและMax gameview](n52-mage-vfx-frost.png)

![GIFโคจร3ระดับ](n52-mage-vfx-frost.gif)

![เฟรมที่decodeจากGIFจริง](n52-mage-vfx-frost-decoded.png)

| ไฟล์ | cell×เฟรม | RGB | kind | peak |
|---|---:|---:|---|---:|
| `fx_frost_shard_8f.png` | 64×8 | 63 | solid | 3 |
| `fx_frost_shard_big_8f.png` | 96×8 | 63 | solid | 3 |
| `fx_frost_lance_max_8f.png` | 128×8 | 63 | solid | 3 |
| `fx_frost_aura_8f.png` | 192×8 | 9 | light | 0 |
| `fx_cast_circle_frost_1f.png` | 128×1 | 63 | light | 0 |
| `fx_cast_circle_fire_1f.png` | 128×1 | 63 | light | 0 |
| `fx_cast_orb_frost_8f.png` | 64×8 | 63 | light | 7 |
| `fx_cast_orb_fire_8f.png` | 64×8 | 63 | light | 7 |
| `fx_cast_burst_frost_12f.png` | 192×12 | 64 | light | 2 |
| `fx_cast_burst_fire_12f.png` | 192×12 | 36 | normal + separate core glow | 2 |
| `fx_frost_trail_8f.png` | 96×8 | 63 | light | 3 |
| `fx_frost_halo_max_8f.png` | 256×8 | 63 | light | 3 |
| `fx_frost_summon_12f.png` | 192×12 | 63 | light | 3 |
| `fx_frost_shatter_12f.png` | 96×12 | 63 | solid + light mix | 2 |
| `fx_frost_freeze_8f.png` | 96×8 | 63 | solid | 4 |
| `fx_frost_sparkle_6f.png` | 48×6 | 62 | light | 2 |
| `fx_fireball_8f.png` | 128×8 | 63 | solid | 3 |
| `fx_fireball_explode_14f.png` | 256×14 | 63 | solid | 4 |
| `fx_fireball_max_8f.png` | 160×8 | 63 | solid | 3 |
| `fx_fireball_max_explode_16f.png` | 256×16 | 63 | solid | 7 |
| `fx_fire_smoke_8f.png` | 128×8 | 63 | solid | 3 |
| `fx_fire_glow_8f.png` | 128×8 | 62 | light | 3 |
| `fx_fire_ember_6f.png` | 48×6 | 62 | light | 2 |
| `fx_fire_ground_8f.png` | 128×8 | 63 | solid | 4 |
| `fx_fire_scorch_1f.png` | 128×1 | 63 | solid | 0 |

## ขอบเขตที่ส่ง

GIFแสดงโคจรจริง3/6/8+10ชิ้น วงนอกหมุนสวน ใช้เฉพาะtextureที่สร้างจริงตามจำนวนส่ง ยังไม่ใช้ภาพวาดสคริปต์ปลอมแทนชิ้นที่ไม่มา; frost/castครบ16: ชาร์จ0–7 ปล่อย8–19 summon12–23 โคจร20–87 พุ่งชน48/54 แตก12เฟรม และMaxแช่แข็ง2ตัว fire9ครบแล้ว รวม25PNGตามตารางA2

ประกอบภาพ1920×1080ด้วยworld1.6875 / HD0.84375เท่ากันทุกpanel แล้วexport0.5เป็น960×540แบบsmooth. Mageจากcanonical128เฟรมแรก, slimeจริง48. ADDแสงตามalpha ไม่ใส่darkoutlineแสง. Radiusworld60/75/Maxวงใน68วงนอก95. Atlasแสดงชิ้นnative1×บน#1a1526.

ตรวจpipelineCOPYและfullRGBA/hashครบ, border2px, frameunique, alpha5steps, RGBไม่เกิน64. ตรวจภาพatlasและdecodedGIFหลายเฟรมแล้ว ส่งให้หัวหน้าตรวจstyleต่อ

คิวเดิมเขียน30ไฟล์ แต่ตารางA2ระบุชื่อPNGจริง25 (frost/cast16 +fire9); Claudeแก้หัวคิวเป็น25ในea082ccแล้ว จึงจบข้อคลาดเคลื่อนโดยไม่สร้างเพิ่ม5เอง

เรฟภายนอก6ภาพที่ระบุเปิดดูอ่านอย่างเดียวเพื่อจังหวะ/พลัง/คุณภาพ ไม่trace/copy/commit/ส่งเข้าimage_gen และไม่เปิดlategame-density. Provenance/sourcehash/prompt/layoutและnormalizationของแต่ละไฟล์อยู่JSON. ไม่อ้างintegration; เจ้าของผ่านfrost16พร้อมแก้N52cและหัวหน้าตรวจเผยแพร่fireR2แล้วใน7d8e769/8609675

หลักฐานชุดนี้: 5479424 nativeRGBApixels / GIF96framesที่50msเท่ากัน / 2960858bytes (<8MB)

ลบN52รอบ1แล้ว: frost/cast22ไฟล์ +fire6ไฟล์; รายชื่อ/hashเดิมในart/source/n52b-replacements.json เก็บอดีตในGit ไม่แตะFXงานอื่น7ไฟล์ที่ตรวจhashซ้ำ

![ถอดGIFจริง: พุ่งชน แตก และแช่แข็ง2ตัว](n52-mage-vfx-frost-hits-decoded.png)

![ชุดไฟnative1xและMax gameframe](n52-mage-vfx-fire.png)

![GIFไฟ: ชาร์จ ปล่อย ยิง1/3/5 ระเบิด และควันลอยจาง](n52-mage-vfx-fire.gif)

![เฟรมที่ถอดจากGIFไฟจริง](n52-mage-vfx-fire-decoded.png)

ไฟ: ทุกbody/flame/smokeสร้างด้วยimage_genทั้งsheet ไม่มีpolygonfire/smokeในsource. วาดnormalalphaพร้อมlightADDเฉพาะtexturelight. สีควันอุ่นและalphaไม่เกิน192; phaseท้ายมีalphaEnvelopeเพื่อไม่ให้เทาเป็นก้อนค้าง. Maxระเบิดใช้จุดฐานที่0.5/0.9ของภาพในpreview เพราะร่างgenเป็นdome/pillar/ringตั้งบนฐานเดียวกัน;normalburstใช้centre0.5/0.5. รายละเอียดเวลาจริง/volleyและscaleอยู่JSON.

## ความต่อเนื่อง N52c R2 / G4

รักษา16PNGที่เผยแพร่ใน8609675 byteเดิมครบ รวมhalo/auraที่เป็นน้ำเงินโปร่งและfireburstR2ที่ล้างwash/แตกarcs/embers2–4px ไม่คืนlegacyหรือmanifestเก่า นำG4เดิม5PNGจากcheckpointe78415cกลับโดยSHAเดิมทุกไฟล์และสร้างfireGIFใหม่โดยวาดfireburstbodyNORMAL+coreADDแยก เก็บraw5พร้อมprompt/layout/hashในart/source/n52b-raw-g4 และgeneration-g4.json ไม่gen5ซ้ำ


## Final25 — G5 และขอบแสงสามเฟรมแรก

ส่งครบ25PNG: frost/cast16 + fire9. G5เพิ่มglow8/ember6/ground8/scorch1ด้วยbuilt-in image_gen แผ่นเดียวครบเฟรมทุกชนิด พื้นไฟมีmatteขาวในร่างแรกจึงให้image_genแก้โปร่งใสก่อนnormalize ไม่ลบwhiteด้วยcode Groundฐานกลาง64,64 / scorchเป็นburntgrass / glowcore192 body128 edge64ตามalpha ไม่ใช่discทึบ

ขอบfireburstเฟรม1–3ทำตามClaude16e6bee: เปลี่ยนเฉพาะbrownpartialalphaRGBเป็นส้มอุ่น ไม่เปลี่ยนalpha/geometry/opaqueflare-rays Frames4–12คงR2ทุกpixel อีก15PNGและG4เดิม5SHAไม่เปลี่ยน รวมทั้งhalo+auraที่ผ่านแล้ว

![G5 nativeทุกเฟรม dark/grassตามblendจริง](n52-mage-vfx-fire-g5-proof.png)

![ขอบแสงก่อนหลังสามเฟรมแรกบนdark/grassNORMAL](n52-mage-vfx-fire-rim-proof.png)

FinalGIFไฟแสดงcharge→NORMALburst+separatecoreADD→volley1/3/5→normal14f/Max16f dome-pillar-ring→ถ่านไฟหลายสิบ→พื้นไฟ/รอยไหม้→ควันลอยจาง ใช้textureจริงครบทุกชิ้นและactualMage/slimeตามcontractเดิม

ลบlegacyincoming28ไฟล์แล้ว: frost/cast22+fire6 ตามwhitelist เก็บรายชื่อ/hashในsource ไม่แตะFXslime/king7ที่ตรวจSHAเดิมครบ FullCOPY25/25, RGBA/hash/alpha/64RGB/margin2/frameuniqueและGIF2ชุดuniform50msผ่าน รายละเอียดผลตรวจในn52-mage-vfx-final-qa.json

N52cR2Claudeผ่านแล้วตาม16e6bee; เจ้าของผ่านfire5แรกตาม5017208และคงโทนควัน ชุดสุดท้าย4ไฟล์กับrimcleanupส่งหัวหน้า/Claudeตรวจต่อ ตามคิวล่าสุด ไม่อ้างนำเข้าruntime N53คิวพร้อมหลังG5จบแล้ว แต่W1ยังไม่ได้ทำN53ในชุดนี้

## Preview floor/layers correction

แก้เฉพาะcompositor: scorchและgroundglowลงพื้นก่อนactors วัดfloorจากactualslimefeetrow45โดยใช้ตำแหน่งหลังrendererrounding (ประมาณhitY+23.44composepx) Lowfire/Maxpillar anchor0.5,0.9วางบนfloorนี้ คงvolley/normalexplosionhitcentreเดิม หลังsmokefade94ใบหน้าและgreen-purplebodyไม่ถูกdecalย้อม ยืนยันopaqueactorpixelsเปลี่ยน0เมื่อเปิด/ปิดscorch ต้นฉบับ25PNGกับfrostpreviewSHAเดิมครบ ไม่pipeline25ซ้ำ

![Actual before/after54และ94](n52-mage-vfx-fire-floor-proof.png)

![Max94 closeupจากGIFจริง](n52-mage-vfx-fire-floor-max94.png)

## N52d แก้แสงร้อน 2026-12-06

ทับเฉพาะ fx_fire_glow_8f.png อีก24ไฟล์ SHAเดิมครบ ภาพ/GIFไฟหลักใช้ไฟล์ใหม่แล้ว ส่ง Claude ตรวจและคง needs-revision จนตรวจผ่าน ดู [หลักฐานก่อนหลังสามพื้นทุกเฟรม](n52-mage-vfx-n52d.md) ผลตรวจ final-qa เก่าเป็น snapshot ก่อนแก้ ให้ใช้ n52-mage-vfx-n52d.json สำหรับแสงร้อนปัจจุบัน
