// Check the selected registry against committed payload, preventing a concurrent
// generator from registering files that have not reached the delivery commit.
import fs from 'node:fs';
import cp from 'node:child_process';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const git=args=>cp.execFileSync('git',args,{encoding:'utf8',windowsHide:true}).trim();
assert.equal(git(['branch','--show-current']),'codex/night-art','night branch only');
const inventory=JSON.parse(fs.readFileSync('art/selected-assets.json','utf8'));
const tracked=new Set(git(['ls-tree','-r','--name-only','HEAD']).split('\n'));
for(const a of inventory.assets){
 assert(tracked.has(a.file),'selected asset is committed: '+a.file);
 const bytes=cp.execFileSync('git',['show','HEAD:'+a.file],{windowsHide:true,maxBuffer:16*1024*1024});
 assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),a.sha256,'registry hash matches committed payload: '+a.file);
}
const delta=git(['diff','--name-only','origin/auto/v0.2.0','HEAD']).split('\n').filter(Boolean);
for(const file of delta)assert(/^(art\/|docs\/art-previews\/)/.test(file)||file==='docs/art-registry.md'||file==='coord/codex-status.md','night scope: '+file);
console.log('Publication ready: '+inventory.assets.length+' selected assets exist in HEAD with matching hashes; branch and '+delta.length+' changed paths stay within night scope.');
