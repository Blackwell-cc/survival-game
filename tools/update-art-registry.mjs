#!/usr/bin/env node
// Refresh only explicitly selected canonical files; never choose by mtime or scan drafts.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';

const config=JSON.parse(fs.readFileSync('art/asset-selection.json','utf8'));
const dateArg=process.argv.slice(2).find(a=>a.startsWith('--date='));
const updatedOn=dateArg?dateArg.slice(7):new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
assert(/^\d{4}-\d{2}-\d{2}$/.test(updatedOn));
const assets=[],tasks=[],seen=new Set();
const shortStatus={
  'integrated-code-referenced':'โค้ดโหลด/อ้างอิงแล้ว',
  'integrated-user-reported':'ใช้แล้วตามรายงานจากผู้ใช้',
  'pending-c4':'รอ C4',
  'ready-to-integrate':'พร้อมให้ Claude นำเข้า',
  'deferred-phase-2':'เก็บไว้ขั้นที่ 2',
  'pending-c11':'รอ C11',
  'needs-revision':'รอแก้ตามที่ตรวจ',
};
for(const group of config.groups){
  const specs=group.manifest?JSON.parse(fs.readFileSync(group.manifest,'utf8')).assets:[];
  const counts={};
  assert(group.files.length>0,group.id+' has selected files');
  for(const filename of group.files){
    assert(path.basename(filename)===filename&&/^[a-z0-9_]+\.png$/.test(filename),'canonical PNG basename');
    const file=path.posix.join(config.canonicalRoot,filename);assert(!seen.has(file),'duplicate selected file '+file);seen.add(file);
    const data=fs.readFileSync(file);assert.equal(data.readUInt32BE(0),0x89504e47,file+' PNG signature');
    const sourceSize=[data.readUInt32BE(16),data.readUInt32BE(20)];
    const spec=specs.find(s=>s.file===filename);if(group.manifest)assert(spec,file+' in manifest');
    const nativeGrid=group.mode==='native-sheet'?spec.size:spec?.grid??group.nativeGrid;
    assert(nativeGrid?.length===2&&nativeGrid.every(n=>Number.isInteger(n)&&n>0),file+' native grid');
    if(group.mode==='exact-grid')assert.deepEqual(sourceSize,nativeGrid.map(n=>n*spec.scale),file+' exact-grid dimensions');
    if(group.mode==='native-sheet')assert.deepEqual(sourceSize,nativeGrid,file+' native sheet dimensions');
    const usage=group.usageOverrides?.[filename]??group.defaultUsage;assert(shortStatus[usage.status],file+' integration status');
    counts[usage.status]=(counts[usage.status]??0)+1;
    const runtimeTarget=path.posix.join('public/assets',filename);
    const runtime=fs.existsSync(runtimeTarget)?fs.readFileSync(runtimeTarget):null;
    assets.push({
      task:group.id,file,sha256:crypto.createHash('sha256').update(data).digest('hex'),sourceSize,nativeGrid,
      mode:group.mode,...(spec?.scale?{upscaleFactor:spec.scale}:{}),...(spec?.cell?{cellSize:spec.cell,frames:spec.frames.length}:{}),
      ...(spec?.slice?{slice:spec.slice}:{}),...(group.conversionArgs?{conversionArgs:group.conversionArgs}:{}),
      runtimeTarget,...(runtime?{runtimeSnapshot:{size:[runtime.readUInt32BE(16),runtime.readUInt32BE(20)],sha256:crypto.createHash('sha256').update(runtime).digest('hex')}}:{}),selection:'current-canonical',usage,
    });
  }
  for(const key of ['preview','animation','notes'])if(group[key])assert(fs.existsSync(group[key]),group[key]+' exists');
  tasks.push({id:group.id,title:group.title,phase:group.phase,count:group.files.length,sourcePR:'https://github.com/Blackwell-cc/survival-game/pull/'+group.pr,initialDeliveryCommit:group.initialDeliveryCommit,preview:group.preview,...(group.animation?{animation:group.animation}:{}),notes:group.notes,usageCounts:counts});
}
const inventory={schemaVersion:1,project:config.project,updatedOn,timezone:'Asia/Bangkok',canonicalRoot:config.canonicalRoot,selectionBasis:config.selectionBasis,replacementPolicy:config.replacementPolicy,totalSelectedFiles:assets.length,tasks,assets};
fs.writeFileSync('art/selected-assets.json',JSON.stringify(inventory,null,2)+'\n');
const link=(file)=>path.posix.relative('docs',file);
let md=`# ทะเบียนภาพปัจจุบัน — UP Class Online\n\nอัปเดต ${updatedOn} (Asia/Bangkok) · ${assets.length} ไฟล์ใน ${tasks.length} ชุดจากแชทนี้ · ไฟล์ที่เลือกใช้ส่งต่ออยู่ใน \`art/incoming/\` ตามชื่อเดิม\n\n`;
md+='ทะเบียนนี้อ่านร่วมกับ [tasks.md](tasks.md) และ [Art Bible](01-art-bible.md) ข้อมูลรายไฟล์สำหรับสคริปต์อยู่ใน [art/selected-assets.json](../art/selected-assets.json) ซึ่งมี SHA-256 ของไฟล์ปัจจุบันทุกภาพ\n\n';
md+='## ชุดที่เลือกส่งต่อ\n\n| งาน | จำนวน | ขั้น | สถานะนำเข้า | ภาพตัวอย่าง | PR ต้นทาง |\n|---|---:|---:|---|---|---|\n';
for(const t of tasks){const status=Object.entries(t.usageCounts).map(([s,n])=>`${n} ${shortStatus[s]}`).join(' / ');md+=`| ${t.id} ${t.title} | ${t.count} | ${t.phase} | ${status} | [ดูภาพ](${link(t.preview)})${t.animation?` · [GIF](${link(t.animation)})`:''} | [#${t.sourcePR.split('/').at(-1)}](${t.sourcePR}) |\n`;}
md+='\n## การเลือกเวอร์ชันและการใช้งาน\n\n';
for(const note of config.notes)md+='- '+note+'\n';
md+=`- ภาพแบบท่า image_gen, source วาดภาพ และภาพรวมใช้ตรวจงาน ไม่อยู่ในรายการภาพที่นำเข้าเกม ${assets.length} ไฟล์ รุ่นก่อนแก้เก็บในประวัติ Git ไม่ใช่ไฟล์คู่ขนานให้เกมเลือกเอง\n`;
md+='- ไฟล์ runtime ที่มีอยู่จะบันทึกขนาดและ hash แยกจากภาพดิบ การมีไฟล์ใน public/assets อย่างเดียวไม่ยืนยันการใช้งาน ให้ดูหลักฐานโค้ด/การทดสอบใน usage ของทะเบียน JSON และอัปเดตสถานะเมื่อมีหลักฐานใหม่\n\n';
md+='## รายการภาพปัจจุบัน\n\nขนาดกริดเป็นขนาดหลังแปลงเพื่อใช้ในเกม ส่วน SHA-256 ใช้แยกเนื้อหาเวอร์ชันล่าสุดโดยไม่ต้องตั้งชื่อ v2/v3\n\n';
for(const task of tasks){
  md+=`### ${task.id} — ${task.title}\n\n[ผลตรวจ/วิธีนำเข้า](${link(task.notes)})\n\n| ไฟล์ที่เลือก | กริด | SHA-256 ย่อ | สถานะ |\n|---|---|---|---|\n`;
  for(const a of assets.filter(a=>a.task===task.id))md+=`| [${path.posix.basename(a.file)}](${link(a.file)}) | ${a.nativeGrid.join('×')} | \`${a.sha256.slice(0,12)}\` | ${shortStatus[a.usage.status]} |\n`;
  md+='\n';
}
md+='## อัปเดตครั้งถัดไปโดยอัตโนมัติในงานภาพ\n\n';
md+='1. อ่านทะเบียนนี้ก่อน ใช้ไฟล์ canonical ที่ระบุ เมื่อเจ้าของสั่งทำใหม่ให้แทนที่ไฟล์ชื่อเดิมในขอบเขตที่สั่ง ถ้าสั่งหลายตัวเลือกให้ลงทะเบียนเฉพาะตัวที่เจ้าของเลือก\n';
md+='2. เมื่อเพิ่ม/เปลี่ยนชุดที่เลือกหรือสถานะนำเข้า ให้แก้ `art/asset-selection.json` จากหลักฐานจริง แล้วรัน `npm run art:registry` เพื่ออัปเดต hash และทะเบียนสองรูปแบบ\n';
md+='3. ตรวจภาพและ pipeline ที่ได้รับผลกระทบ อัปเดต `docs/tasks.md` แล้ว commit/push ขึ้น GitHub ตามสิทธิ์ถาวรใน `AGENTS.md` โดยไม่ต้องรอคำสั่งให้บันทึกซ้ำ ไม่รวมงานค้างอื่นของ Claude\n';
md+='4. ตรวจ remote main หลัง push ก่อนแจ้งว่าเข้ากลางแล้ว หากต้องผ่าน PR ให้บันทึกว่ายังรอ merge และส่งลิงก์จริง การแก้ภาพไม่ได้ยืนยันว่ามีการแก้โค้ดใช้ภาพแล้ว\n\n';
md+='ไฟล์นี้สร้างด้วย `tools/update-art-registry.mjs` ให้แก้ตัวเลือก/สถานะที่ `art/asset-selection.json` เพื่อไม่ให้ข้อมูลหายเมื่อสร้างทะเบียนใหม่\n';
fs.writeFileSync('docs/art-registry.md',md);
console.log(`Updated central registry: ${assets.length} selected canonical files across ${tasks.length} tasks.`);
