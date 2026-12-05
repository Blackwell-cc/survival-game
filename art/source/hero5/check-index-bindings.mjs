// Verify hashes against the actual staged Git bytes, including LF normalization.
// Run after git add, before the delivery commit. Does not change the index or files.
import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const cache=new Map();
function stagedSha(file){
 assert(typeof file==='string'&&!file.includes('..')&&!/^([a-z]:|\/)/i.test(file),'Repository-relative path required');
 if(!cache.has(file)){const b=execFileSync('git',['-c','core.commitGraph=false','show',':'+file],{maxBuffer:64*1024*1024});cache.set(file,crypto.createHash('sha256').update(b).digest('hex'));}
 return cache.get(file);
}
const audit=read('docs/art-previews/hero5-deputy-qa.json'),party=read('docs/art-previews/hero5-party-animations.json'),rig=read('docs/art-previews/hero5-runtime.json');
assert(audit.artPass&&audit.canonicalPNGCount===35&&party.final&&party.validCanonicalPngs===35&&rig.allFiveClassesPresent&&rig.metadataPass);
const evidence=[...audit.assets,...audit.rasterReports,audit.measuredRig,audit.visualReview,...party.sourceSnapshots,...party.outputFiles];
if(audit.partyProof)evidence.push(audit.partyProof);
for(const e of evidence)assert(stagedSha(e.file)===e.sha256,'Staged hash mismatch: '+e.file);
for(const c of Object.values(rig.classes))assert(stagedSha(c.sourceManifest)===c.sourceManifestSha256,'Staged producer metadata mismatch');
assert(stagedSha('art/source/hero5/party-preview.py')===party.compositorSha256,'Staged compositor differs');
const compat=read('art/source/hero5/compat-candidates/manifest.json');
for(const c of compat.assets){assert(stagedSha(c.candidate)===c.sha256,'Compatibility image mismatch');assert(stagedSha(c.derivedFrom)===c.sourceSha256,'Compatibility source mismatch');}
assert(compat.assets.length===8);
console.log(JSON.stringify({stagedFilesHashVerified:cache.size,canonicalPNG:35,animationPoses:160,compatibilityCandidates:8,textNormalization:'Git index bytes verified',runtimeClaimed:false}));
