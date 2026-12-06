# ส่งต่อ Claude Code — N54 ฉากบทนำ / มังกร / รัง / ไฟ

## ล่าสุด: Warrior ตำนานเปลี่ยนสไตล์และเพิ่มพลังจากการเล่นจริง

เจ้าของไม่ผ่านพลัง/coverageของWarriorที่มอนธรรมดายังเข้าถึงจนเสียเลือด และไม่ชอบริ้วแหลมคมเดิม. อาร์ตใหม่9static512mastersครบแล้ว ครอบคลุม9Warriorskills ใช้เส้นหนาโค้งมนแกนขาวชมพู/ม่วงตามเรฟที่เลือก คงMageและตัวละครเดิม. รับ [Warrior-v3 handoff](n54-warrior-v3-code-handoff.md), [runtime9](n54-warrior-v3-runtime.json), [HeadQA](n54-warrior-v3-head-qa.json) และคลิป [Whirl](n54-warrior-v3-whirl-60fps.mp4)/[Sky](n54-warrior-v3-sky-60fps.mp4). HeadCOPY9/fullRGBA9,437,184bytesผ่าน; 60fps204samples×2/decodedGIF170frames/9profilelayoutตรวจแล้ว เป็นartstudyไม่ใช่เกมจริง. ทะเบียน832/62เลือกWarrior9ใหม่แทนold22พร้อมเก็บoldsourcebytes+19used/3deferredhistory; Mage27ไม่เปลี่ยน.

Codeเพิ่มactualradius/damage/tick/targetcoverageควบคู่ภาพ โดยเฉพาะWhirlกว้างเร็ว/ดาบตกimpact+realAoE. Radius280world/5rpsเป็นproposal ไม่ใช่ผลปรับเกมแล้ว. ต้องทำatomicadapterจากold4fถึงnewstatic512/continuousmotion และรายงานordinarypackก่อนหลังHP/killtime/powerจริงพร้อมbossยังสูสี. ไม่ต้องรอboss384หรือTownAเพื่อแก้Warrior. NewrevisionCodeACK/runtimeIntegrated/deployedยังfalse; scene1reportเก่าไม่รับรองงานแก้นี้.

## งานที่รับทราบแล้ว: ฉาก1

เจ้าของส่งCODE ACKของClaude commits `ee8652b` + `fd86f11`: LEGEND20/20, MINIONS20/20 และ LEGEND-SKILLS41/49ใช้งานแล้ว. Warrior/Mageชนะปากทางรัง75วินาที ไม่พบerror ตามรายงานClaude; Headไม่ได้ทดลองเล่นซ้ำ. บันทึก `CodeACK=true`, `runtimeIntegrated=true` **เฉพาะฉาก1**, `deployed=false`, ยังไม่มีURLเปิดเล่น. รายงานรายไฟล์อยู่ `art/source/n54/integration/scene1-code-ack-20261206.json`.

8sheetเก็บไว้เพราะเกมยังไม่มีevent ไม่ต้องวาดใหม่: magicbolt_charge, fireball_charge, swordwave_charge, warcry_aura, manashield_loop, manashield_break, bladeorbit_hit, icelance_trail. รองหัวหน้ารับคำสั่งแก้ความไหลลื่น/ความอลังการสกิลตำนานแยกอีกงานแล้ว อย่านับคำสั่งแก้นี้เป็นการปฏิเสธ8ไฟล์ที่ยังไม่มีevent.

## สิ่งที่ให้ Code ทำต่อ

1. Push `ee8652b` + `fd86f11` เข้า `auto/v0.2.0` ให้fetchได้จริง. ตอนตรวจล่าสุดAUTOยัง `adb9f2ee777c112696ac65b843f2edf06e2f2ea3`; toolsในnightที่fetchได้ยังไม่รับ384. ฝั่งภาพไม่แก้toolsและไม่ย่อbossเพื่อหลบข้อกำหนด.
2. รับรังAครบ19ชิ้นพร้อมตรวจแล้วตาม [lair handoff](n54-lair-production-handoff.md) และ [runtime](n54-lair-runtime.json): พื้น4/decals2/props12/ไฟกระถาง4เฟรม1sheet. ซุ้มคู่แยก2piercollider/ช่องกลางโปร่ง131.5world; ชาม[64,41]ผูกไฟorigin[64,112]+ริมบังจากbaseเดิม. ทดลองทางเดิน/collision/occlusionในสนามจริง โดยใช้ตำแหน่งและfootprintเป็นข้อมูลภาพ ไม่สร้างพื้นที่อันตรายจากรอยลาวาหรือไฟตกแต่งเอง.
3. มังกรA **ต้นฉบับครบ40frame/10sheetและHeadตรวจภาพครบแล้ว**: single384, drawScale1, ground[192,352], origin[0.5,11/12], ไม่แบ่ง9ชิ้นหรือย่อร่าง331world. รับตาม [full40 handoff](n54-boss-full40-handoff.md), [runtimeรวม40](n54-boss-runtime.json), [all40native](n54-boss-all-40-native.png) และ [HeadQA](n54-boss-full40-head-qa.json). มีactual120mouths/feet/tail/wings/anglesและactive/release indicesครบทุกframe. Sourcefileทุกsheetมีจริง; canonicalTargetยังไม่copyเข้าincoming/ไม่registeredเพราะnpm384ยังrejectตัวแปลงเดิม จึงคงpipelinePassed=false/canonicalSelected=falseตามจริง. ขอCodepublish384ตามข้อ1แล้วHeadจะตรวจCOPY10+เลือก10canonicalทันที ไม่ใช้neutralstudyแทน40animationหรือclaimpipelineผ่านล่วงหน้า.
4. ไฟมังกรใหม่เจ้าของเลือกแนวเส้น/แสงตาม `art/source/n54/boss-fire/references/owner-fire-line-light.png`: แกนสว่างม่วงชมพูและแสงเรืองแบบแฟนตาซี. **เลือกcanonicalครบ4sheet20phaseและผ่านHead/COPYแล้ว** ตาม [fire handoff](n54-boss-fire-head-handoff.md) และ [runtime](n54-boss-fire-runtime.json); ยังไม่มีCodeACKใหม่. Actualbreath_charge3ผูกปาก3และproof2facingให้แล้ว แยกจากneutralstudy; body384ยังรอCodeconverterแต่ไฟ128/192/256ผ่านpipelineจริง. วางระบบแยกlayer/softalpha/timelineตามactualmouth socketsและworld target, ใช้per-phase2pointattachment/tiptransformและmirrorครั้งเดียว. One-shotcharge/contactกับloopstream/particleembersแยกนาฬิกาและlifetime. Contactอยู่worldhitpointตอนspawn ไม่ตามเฟรมหลัง. ผูกdamageกับeventเกมหนึ่งครั้งตามdesign ไม่ตามจำนวนเฟรมFX. Scopeสี/ลายเส้นจากreference ไม่ใช้ตัวละครแมว/วงhexagram/ตัวหนังสือในreference.
5. เมื่อรับภาพจริงครบ ให้เล่นWarrior/Mageทั้งสองทิศ ตรวจemitter/contact/flip/scale/พื้นที่เตือน/FPS/errorและการเคลียร์wave. มอนทั่วไปควรเคลียร์ได้ไม่ยาก ส่วนbossสูสีตามowner; Codeปรับbalanceจากเกม ไม่ใช้bbox/จำนวนframeเป็นdamage. แยกการจบบทนำ/แพ้scripted/storyeventจากการแพ้ด้วยbug.
6. ส่ง Codecommit, รายชื่อภาพที่ใช้จริง/ที่ยังdeferred, ผลเล่นจริง, และURLหลังdeploy. อย่าใช้ลิงก์placeholderเป็นURLเปิดเล่น. จนมีหลักฐานdeploymentคง `deployed=false`.

แนวสกิลตำนานล่าสุดเจ้าของขอsoftglow/การไหลลื่น/วงกว้างและรอยค้างพื้นแทนความคมแข็งแบบเก่า รองหัวหน้าส่ง4masters+continuousmotionreferenceและmigrationtableครบ18ท่าแล้วที่ [n54-legend-smooth-code-handoff.md](n54-legend-smooth-code-handoff.md). นำเข้าadapterจริงตามนั้นก่อนถือว่า4ภาพใหม่นี้integrated; ไม่เปลี่ยน49ไฟล์เก่าหรือสืบscene1ACKให้กลุ่มใหม่โดยอัตโนมัติ. ตัวละครคงกรองภาพแบบเดิม แสงLINEARเฉพาะFX ไม่blurทั้งเกม.

TOWN-V5 **B/Cห้ามเริ่ม** จนเจ้าของผ่านpilotA. งานไฟ/มังกร/รังไม่ปลดล็อกเมืองโดยอ้อม. ไม่เปลี่ยนHERO5ที่เจ้าของผ่านหรือสเกลbody150/draw0.5ของPC/NPC.

ช่องประสานคือGitHub `coord/codex-status.md`/branchที่กำหนด. ไม่มีการส่งเข้าGUIClaudeหลังผู้ใช้กดEscape และไม่แก้privateworkspaceD:/GAME ONLINE. การลงrequestนี้ไม่ใช่หลักฐานว่าCodeได้รับหรือdeployแล้ว.
