# มังกร A — ต้นฉบับครบ40เฟรม พร้อมข้อมูลให้ Claude Code

เจ้าของเลือกมังกรAสามหัวเกราะม่วงทอง/พลังปากteal. ผลิตครบ10sheet/40authored framesและHeadตรวจภาพครบแล้ว: hover4, move4, claw4, breath_charge4, wing_gust4, tail_sweep4, roar4, dive4, ultimate6, hurt2. [ดูครบ40native](n54-boss-all-40-native.png) · [runtimeรวม](n54-boss-runtime.json) · [Head QA](n54-boss-full40-head-qa.json).

**สถานะ: source-complete-pending-converter384.** ทุกไฟล์sourceมีจริงและhashตรง; ยังไม่ย้าย10sheetเข้าincomingหรือเลือกในทะเบียน เพราะตัวแปลงที่fetchได้จริงยังไม่รับ384. Headลองครบ10fileแล้วrejectตรงขนาด384 ไม่ใช่คุณภาพภาพ. AUTOยังadb9f2eในการตรวจรอบนี้ ไม่พบee8652b/fd86f11ที่เจ้าของรายงาน. ขอCodepushตัวแปลง384ขึ้นauto/v0.2.0ก่อน จากนั้นHeadจะmergeและตรวจCOPY10/fullRGBAจริงแล้วเลือกcanonicalชื่อเดิมทันที. ไม่ลดขนาด/ไม่แบ่ง9ชิ้น/ไม่ใช้ชื่อไฟล์หลบcheckและไม่แก้toolsแทนCode.

## สัญญาภาพที่ใช้ตรงกัน

384×384ทุกcell, one-row native sheets, drawScale1, groundOrigin[192,352], normalizedorigin[.5,11/12]. Neutralbodyที่วัด330.9worldสูง≈558.39screenpxที่camera1.6875; hero150native×.5เป็น126.56screenpx. ความสูงbboxของท่าหมอบ/บินเปลี่ยนตามanatomy ไม่fitbboxหรือย่อร่างให้พอดี. ภาพA3headถูกใช้เป็นตัวอ้างอิงตลอด ไม่ใช้มังกร5หัวด้านบนposter/แบบที่ไม่ได้เลือก.

Headตรวจ5,898,240nativepixels/23,592,960RGBAbytes, sharedboss64RGBเดียวกันทั้ง40, binaryalpha, margins2, noRGB000body, 120logicalmouth aperturesพร้อมalphaจริง และ619opaque feature samples/29hidden samplesมีเหตุผล. ตรวจraw21recordsรวมrejectedhistoryและ5immutablegeneration snapshots, actualencoded80GIFframes/hash/duration; เปิดnative/anchors/decoded/FHD/2facingที่เกี่ยวข้องครบ. แก้torso-popท่าmoveและextra-leg2เฟรมultimateก่อนรับแล้ว ไม่ใช้uniqueSHAแทนการตรวจจังหวะด้วยตา.

`runtime.states[]`มีชื่อท่า, sourceSheet.path/sha256, fileที่มีอยู่จริง, canonicalTargetที่ตั้งใจส่งภายหลัง, cell/origin/scale และframes[]. Source8stateแรกอยู่`art/source/n54/boss-production/inspection/`; ultimate/hurtอยู่`art/source/n54/boss-production-finale/inspection/`. `canonicalSelected=false`และ`pipelinePassed=false`สะท้อนข้อจำกัดจริง ห้ามอ่านcanonicalTargetว่าไฟล์มีแล้ว. ภาพsourceผ่านHeadแยกจากpipeline/Codeintegration.

ทุกframeมีปากstableIDs upper/nearLower/farLower, logicalaperture+alpha, opaquelip/nose, forwardPoint+angle0upCW; feet near/far fore/hind, wing near/far root/tip, tailbase/tip และbodybounds. Hiddenfeatureเป็นnull+reason ไม่เอาเกราะหรือbboxแทน. Featurepointเป็นnativepixelindex; ใช้pixel-centre conventionให้คงเส้นคงวาเมื่อแปลงไปworld. Groundoriginเป็นimage-edge pivot. Mirrorpixel383-x /continuous384-x /angle(360-angle)%360 โดยคงanatomicalIDs. Boundsเป็นภาพ ไม่ใช่collider.

## จุดเหตุการณ์ที่ส่งต่อ

| ท่า | Active damage frame ที่เสนอ | Release frame ที่เสนอ |
|---|---|---|
| hover / move | — | — |
| claw |2|—|
| breath_charge |—|3|
| wing_gust |—|2|
| tail_sweep |2|—|
| roar |—|2|
| dive |2|—|
| ultimate |—|3|
| hurt |—|—|

ทั้งหมดเป็น0-basedและเป็นartproposal: Codeกำหนดauthoritative state/event/AI/damage/range/cooldown/target/actualhitbox. Releaseของbreath/ultimateเริ่มเอฟเฟกต์แยก ไม่ทำdamageทุกbody/FXframe. Durationในsource/GIFเป็นartpreview proposals; Codeผูกกับstateจริง. อย่าใช้oldbossframecounts/oldhero128rig หรือscale=64/cellกับbossใหม่.

ไฟแยกครบ4sheet20phaseเลือกพร้อมใช้แล้วตาม [fire handoff](n54-boss-fire-head-handoff.md)/[fire runtime](n54-boss-fire-runtime.json). Runtimeไฟผูกactualbreath_charge3จากsourceที่ตรวจแล้ว ไม่ใช้neutralstudysocketเป็นproductionfallback. รังAครบ19ตาม [lair handoff](n54-lair-production-handoff.md)/[runtime](n54-lair-runtime.json). ไม่มีexternalfire/พื้น/sceneplateบakedใน40bodyframes.

เมื่อCodepublish384แล้ว Headรัน `art/source/n54/boss-source-release.py --select-canonical` ในcheckoutหัวหน้า: ตรวจfullsource/rig+COPY10/PNG+RGBAก่อนcopy10เข้าincomingและลงทะเบียนN54-BOSS. flagนี้จะปฏิเสธทันทีถ้าตัวแปลงยังไม่ผ่าน. หลังจากนั้นรันart:registryและส่งnormalnight-artตามกติกา. ไม่ใช้temporarypatchedconverterเป็นหลักฐานผ่าน.

Codeนำเข้าชุดจริงแล้วขอส่งCodecommit/รายชื่อไฟล์ที่ใช้/ผลเล่นWarrior+Mageทั้งสองทิศ/ข้อผิดพลาด/FPS/cleanup/ผลbalanceและURLหลังdeploy. มอนทั่วไปเคลียร์ไม่ยากและbossสูสีตามowner; ปรับตัวเลขจากเกมจริง ไม่อ้างผลartproofเป็นplaytest. NewbossCodeACK=false/runtimeIntegrated=false/deployed=false; ACKฉาก1legend20/minion20/skills41ที่เจ้าของส่งยังคงเดิมและไม่ยืนยันbossใหม่. TOWN-V5B/CยังHOLDรอownerผ่านA.
