import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const plan=read('art/source/hero5/plan.json'),rig=read('docs/art-previews/hero5-runtime.json'),visual=read('docs/art-previews/hero5-visual-review.json');
const reports=['hero5-archer-deputy-qa.json','hero5-assassin-cleric-deputy-qa.json','hero5-core-deputy-qa.json'].map(f=>'docs/art-previews/'+f);
const tests=reports.flatMap(f=>read(f).assets),byFile=new Map(tests.map(x=>[x.file,x])),views=new Map(visual.assets.map(x=>[x.file,x]));
assert(plan.assets.length===35&&new Set(plan.assets.map(x=>x.file)).size===35);
assert(rig.metadataPass&&rig.allFiveClassesPresent&&rig.errors.length===0,'All measured rigs must pass');
const baseline=new Map(read('art/source/hero5/original-baseline.json').files.map(x=>[path.basename(x.file),x.sha256]));
let sourcePixels=0,nativePixels=0,animationPoses=0;const assets=[];
for(const p of plan.assets){
 const file='art/incoming/'+p.file,current=sha(file),test=byFile.get(p.file),review=views.get(p.file);
 assert(test&&test.technicalPass&&test.errors.length===0&&test.pipelineExactRGBA,'Raster/pipeline evidence missing '+p.file);
 assert(test.sha256===current,'Stale raster evidence '+p.file);
 assert(review?.sha256===current&&review.identityPass&&review.motionPass,'Stale visual evidence '+p.file);
 assert(current!==baseline.get(p.file),'Old identity retained '+p.file);
 if(p.state!=='showcase'){
  const s=rig.classes[p.classId]?.states[p.state];
  assert(s?.sha256===current&&s.frames.length===p.poses,'Rig mismatch '+p.file);
  assert(review.semanticAnchorsReviewed,'Semantic point review missing '+p.file);
  animationPoses+=p.poses;
 }
 sourcePixels+=p.output[0]*p.output[1];nativePixels+=p.grid[0]*p.grid[1];
 assets.push({file,sha256:current,classId:p.classId,state:p.state,poses:p.poses,pipelineExactRGBA:true,visualReview:true});
}
assert(animationPoses===160&&nativePixels===6082560&&sourcePixels===10506240);
for(const cls of plan.classes){const m=rig.classes[cls];assert(sha(m.sourceManifest)===m.sourceManifestSha256,'Producer metadata changed '+cls);}
let partyProof=null;
if(process.argv.includes('--require-party')){
 const file='docs/art-previews/hero5-party-animations.json',p=read(file);
 assert(p.final===true&&p.validCanonicalPngs===35&&p.validAnimationPoses===160&&p.missingOrInvalid.length===0,'Party proof not final');
 for(const v of [...p.sourceSnapshots,...p.outputFiles])assert(sha(v.file)===v.sha256,'Party snapshot mismatch '+v.file);
 assert(sha('art/source/hero5/party-preview.py')===p.compositorSha256,'Party script hash mismatch');
 // Bind the current verified canonical set directly. The compositor regenerates
 // its report and does not preserve a producer's manually appended inspection.
 const canonicalSet=assets.map(({file,sha256})=>({file,sha256})).sort((a,b)=>a.file.localeCompare(b.file));
 const inputSetSha256=crypto.createHash('sha256').update(JSON.stringify(canonicalSet)).digest('hex');
 partyProof={file,sha256:sha(file),canonicalInputs:35,animationPoses:160,outputFiles:p.outputFiles,inputSetSha256,inputSetEncoding:'SHA-256 of JSON array of {file,sha256}, sorted by file',notRuntimeCapture:true};
}
const output={task:'HERO5',phase:partyProof?'checked complete art delivery':'art assets checked and ready for final party preview/code handoff',artPass:true,canonicalPNGCount:35,animationPoses,showcases:5,classes:plan.classes,display:plan.display,alpha:[0,255],maxColorsPerClass:64,sourcePixelsValidated:sourcePixels,nativeConvertedRGBAPixelsCompared:nativePixels,rasterReports:reports.map(file=>({file,sha256:sha(file)})),measuredRig:{file:'docs/art-previews/hero5-runtime.json',sha256:sha('docs/art-previews/hero5-runtime.json'),poses:160,pass:true},visualReview:{file:'docs/art-previews/hero5-visual-review.json',sha256:sha('docs/art-previews/hero5-visual-review.json'),assets:35},partyProof,assets,integration:{status:'pending code lead verification',runtimePlaytestClaimed:false,newMotionOwnerApprovalClaimed:false},notAssessed:['Runtime class availability and animation event integration','Equipment/appearance masks for the new bodies']};
fs.writeFileSync('docs/art-previews/hero5-deputy-qa.json',JSON.stringify(output,null,2)+'\n');
console.log(JSON.stringify({artPass:true,canonicalPNGCount:35,animationPoses,nativePixels,sourcePixels,sourceAndEvidenceHashes:'all current'}));
