// Metadata only: never reads/writes raster pixels or regenerates previews.
import fs from 'node:fs';
import cp from 'node:child_process';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const published=cp.execFileSync('git',['rev-parse','a15755'],{encoding:'utf8'}).trim();
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const blob=(file)=>cp.execFileSync('git',['show',published+':'+file]);
let verified=0;
function bind(list){for(const x of list||[]){if(!(/^[A-Za-z]:\//.test(x.file)||x.file.includes('/.scratch/')))continue;
 const originalFile=x.file,canonical=x.file.includes('/map-tex-snapshot/')?'art/source/map-tex/native/'+x.file.split('/').at(-1):x.file.slice(x.file.indexOf('/art/')+1);
 assert(canonical.startsWith('art/'));assert.equal(sha(blob(canonical)),x.sha256,'published input must match original preview byte for byte: '+canonical);
 x.sourceSnapshot={...(x.sourceSnapshot||{}),originalFile,originalSha256:x.sha256,...(x.sourceCommit?{originalCommit:x.sourceCommit}:{}),publishedCommit:published,publishedFile:canonical,publishedSha256:x.sha256,byteIdenticalVerified:true};
 if(x.registry){x.sourceSnapshot.originalRegistry=x.registry;x.registry='art/selected-assets.json';}
 x.file=canonical;verified++;
}}
const mp='docs/art-previews/map-poi-kit.json',m=JSON.parse(fs.readFileSync(mp));
for(const a of m.assets)if(a.cell){a.sheetWorldExtent=a.grid.map(v=>v*.5);a.worldSize=[a.cell*.5,a.cell*.5];a.worldSizeMeaning='one native animation cell × drawScale0.5; sheetWorldExtent is storage extent only';}
bind(m.preview.inputs);bind(m.preview.gateInputs);
for(const [pathKey,infoKey,purpose]of[['gateCompactGif','gateCompactGifInfo','owner-primary'],['gateStagedGif','gateStagedGifInfo','diagnostic-fullhd'],['fxBlendGif','fxBlendGifInfo','diagnostic-blend-contexts']]){
 const file=m.preview[pathKey],data=fs.readFileSync(file),i=m.preview[infoKey];
 assert.equal(data.subarray(0,6).toString(),'GIF89a');assert.deepEqual([data.readUInt16LE(6),data.readUInt16LE(8)],i.size);assert.equal(data.length,i.bytes);
 Object.assign(i,{file,sha256:sha(data),frameTimingsMs:Array(i.frames).fill(i.delayMs),purpose});
}
m.preview.primaryForOwner=m.preview.gateCompactGif;
m.preview.diagnosticFullHd={file:m.preview.gateStagedGif,bytes:m.preview.gateStagedGifInfo.bytes,sha256:m.preview.gateStagedGifInfo.sha256,note:'32.6 MB diagnostic FullHD GIF; compact 3.3 MB GIF is primary for owner review'};
m.preview.inputBinding={publishedCommit:published,policy:'Inputs point to tracked repository files with byte-identical SHA verified against published git blobs; original absolute/scratch snapshot provenance retained per input.'};
fs.writeFileSync(mp,JSON.stringify(m,null,2)+'\n');
const bp='art/source/map-poi/g1-baseline.json',b=JSON.parse(fs.readFileSync(bp));bind(b.preview?.inputs);bind(b.preview?.gateInputs);fs.writeFileSync(bp,JSON.stringify(b,null,2)+'\n');
console.log({metadataOnly:true,inputsRebound:verified,published,frameWorldSizes:m.assets.filter(a=>a.cell).map(a=>({key:a.key,worldSize:a.worldSize,sheetWorldExtent:a.sheetWorldExtent})),compact:m.preview.gateCompactGifInfo});
