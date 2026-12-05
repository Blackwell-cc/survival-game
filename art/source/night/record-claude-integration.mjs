// Refresh art records from a reviewed code-reference snapshot; never changes game files.
// To audit a later code revision, replace the evidence snapshot after inspecting loader/use chains.
import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';

const evidenceFile='art/source/night/integration-evidence.json';
const snapshot=JSON.parse(fs.readFileSync(evidenceFile,'utf8'));
const configFile='art/asset-selection.json';
const config=JSON.parse(fs.readFileSync(configFile,'utf8'));
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const selected=config.groups.flatMap(g=>g.files.map(file=>({task:g.id,file,group:g})));
assert.equal(snapshot.records.length,selected.length,'Every selected file needs an audit record');
const records=new Map(snapshot.records.map(r=>[r.task+'/'+r.file,r]));
assert.equal(records.size,selected.length,'No duplicate audit records');
for(const [path,sha256] of Object.entries(snapshot.sourceHashes)){
 assert.equal(hash(fs.readFileSync(path)),sha256,'Code changed since audit: '+path);
}
const counts={};
for(const {task,file,group} of selected){
 const record=records.get(task+'/'+file);
 assert(record,'Missing audit record: '+task+'/'+file);
 assert(record.evidence.length>0,'Missing evidence: '+file);
 for(const e of record.evidence){
  const line=fs.readFileSync(e.path,'utf8').split(/\r?\n/)[e.line-1];
  assert(line?.trim(),'Evidence line does not exist: '+e.path+':'+e.line);
 }
 const runtime='public/assets/'+file;
 assert.equal(fs.existsSync(runtime),record.runtimeExists,'Runtime presence changed: '+file);
 if(record.runtimeExists)assert.equal(hash(fs.readFileSync(runtime)),record.runtimeSha256,'Runtime changed: '+file);
 const integrated=record.referenceKind==='direct'||record.referenceKind==='dynamic';
 assert(!integrated||record.runtimeExists,'Code-referenced art requires runtime PNG: '+file);
 const status=integrated?'integrated-code-referenced':'ready-to-integrate';
 const refs=record.evidence.map(e=>e.path+':'+e.line).join(', ');
 group.usageOverrides??={};
 group.usageOverrides[file]={status,description:integrated?'ตรวจพบเส้นทางโหลดและใช้งานภาพในโค้ด พร้อมไฟล์ runtime ที่ revision อ้างอิง; Codex ไม่ได้ทดลองเล่นซ้ำ':record.notes,evidence:refs,integrationRevision:snapshot.revision,auditEvidence:evidenceFile,referenceKind:record.referenceKind,notes:record.notes};
 counts[status]=(counts[status]??0)+1;
}
const note='ตรวจทะเบียนเช้า 2026-12-05: หลักฐานโค้ดและ runtime รายไฟล์อ้าง revision '+snapshot.revision+' ใน art/source/night/integration-evidence.json และ docs/art-previews/night-integration-audit.md; แยก preload-only ออกจากภาพที่มีเส้นทางวาดจริง การตรวจนี้ไม่ใช่การทดลองเล่นโดย Codex';
config.notes=config.notes.filter(n=>!n.startsWith('ตรวจทะเบียนเช้า 2026-12-05:'));
config.notes.push(note);
fs.writeFileSync(configFile,JSON.stringify(config,null,2)+'\n');
console.log(JSON.stringify({revision:snapshot.revision,audited:selected.length,counts}));
