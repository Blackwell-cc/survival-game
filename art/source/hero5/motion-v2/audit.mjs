// Current35 source/index/runtime binding audit. --runtime-dir=public/assets verifies a code import.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const indexed=process.argv.includes('--index');
const arg=process.argv.find(x=>x.startsWith('--runtime-dir='));
const bytes=f=>indexed?execFileSync('git',['-c','core.commitGraph=false','show',':'+f],{maxBuffer:64*1024*1024}):fs.readFileSync(f);
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const json=f=>JSON.parse(bytes(f).toString('utf8'));
const runtime=json('docs/art-previews/hero5-runtime-v2.json');
const delivery=json('art/source/hero5/motion-v2/delivery.json');
const registry=json('art/source/hero5/motion-v2/registry.json');
const expected=json('art/source/hero5/motion-v2/runtime-expected.json');
const selected=json('art/selected-assets.json').assets.filter(a=>a.task==='HERO5');
assert(runtime.metadataPass&&runtime.allFiveClassesPresent&&runtime.assets.length===35&&selected.length===35);
assert(delivery.pipeline.passed&&delivery.pipeline.freshPngCount===10&&delivery.pipeline.unchangedEvidencePng===25);
assert(hash(bytes(delivery.runtimeManifest.file))===delivery.runtimeManifest.sha256);
assert(hash(bytes(registry.runtimeManifest.file))===registry.runtimeManifest.sha256);
assert(hash(bytes(runtime.locomotionSourceManifest))===runtime.locomotionSourceManifestSha256);
assert(hash(bytes(runtime.measuredLandmarksSource.file))===runtime.measuredLandmarksSource.sha256);
assert(hash(bytes(runtime.locomotionDiagnosticOverlay.file))===runtime.locomotionDiagnosticOverlay.sha256);
for(const a of runtime.assets){
 const b=bytes(a.file),spec=registry.assets.find(s=>s.file===path.basename(a.file));
 assert(hash(b)===a.sha256,'Source mismatch '+a.file);
 assert(selected.find(s=>s.file===a.file)?.sha256===a.sha256,'Selection mismatch '+a.file);
 assert.equal(b.readUInt32BE(16),spec.grid[0]*spec.scale);assert.equal(b.readUInt32BE(20),spec.grid[1]*spec.scale);
 const e=expected.assets.find(e=>e.sourceFile===a.file);assert(e?.sourceSha256===a.sha256);
 if(arg){const p=path.join(arg.slice(14),path.basename(a.file)),actual=fs.readFileSync(p);assert(hash(actual)===e.expectedPngSha256,'Runtime PNG mismatch '+p);}
}
for(const [cls,c] of Object.entries(runtime.classes)){
 assert(hash(bytes(c.locomotionSourceManifest))===c.locomotionSourceManifestSha256);
 assert(c.states.run.frames.length===4&&c.states.run.fps===6.25&&c.states.idle.static&&c.states.idle.frames.length===2);
 for(const state of Object.values(c.states))for(const f of state.frames){
  assert.deepEqual(f.groundPivot,[96,169]);
  if(f.grip){const [x,y]=f.grip;assert(f.fist[0]<=x&&x<f.fist[2]&&f.fist[1]<=y&&y<f.fist[3],cls+' primary fist');}
 }
}
for(const p of delivery.outputs)assert(hash(bytes(p.file))===p.sha256,'Preview mismatch '+p.file);
for(const c of Object.values(delivery.classes))assert(hash(bytes(c.walk.raw))===c.walk.rawSha256,'Generated source changed '+c.walk.raw);
assert(hash(bytes('art/source/hero5/motion-v2/build.py'))===delivery.builderSha256);
assert(hash(bytes('art/source/hero5/motion-v2/manifest.py'))===delivery.manifestBuilderSha256);
console.log(JSON.stringify({currentAssets:35,freshLocomotion:10,unchangedEvidence:25,classes:5,sourceAndRigBindings:'PASS',gitIndexVerified:indexed,runtimePngVerified:arg?35:0,integrationClaimed:false}));
