import fs from 'node:fs';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';
const beforeCommit='bd8f0d9',files=[];
for(const c of ['warrior','mage'])for(const suffix of ['showcase','idle_2f','run_4f','attack_3f','hurt_1f']){
 const file=`art/incoming/hero_${c}_default_${suffix}.png`;
 const r=spawnSync('git',['show',`${beforeCommit}:${file}`]);
 if(r.status!==0)throw Error('Missing original baseline '+file);
 files.push({file,sha256:crypto.createHash('sha256').update(r.stdout).digest('hex')});
}
fs.writeFileSync('art/source/hero5/original-baseline.json',JSON.stringify({beforeCommit,meaning:'Identity before the owner-requested HERO5 replacement. New modern showcases and legacy derivatives must not leave these old identities active.',files},null,2)+'\n');
console.log(JSON.stringify({baselineFiles:files.length,beforeCommit}));
