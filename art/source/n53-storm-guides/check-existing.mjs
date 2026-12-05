import fs from 'node:fs';import cp from 'node:child_process';
const file=process.argv[2];if(!file)throw Error('target required');
cp.execFileSync('git',['fetch','origin'],{stdio:'pipe'});
const producer='C:/Users/Phanu/.codex/worktrees/x5a-code-review/survival-game/art/source/n53-generation-inputs.json';
const current=JSON.parse(fs.readFileSync(producer)),remote=JSON.parse(cp.execFileSync('git',['show','origin/codex/night-art:art/source/n53-generation-inputs.json'],{encoding:'utf8'}));
const checks=[{where:'producer worktree',row:current.assets.find(a=>a.file===file)},{where:'origin/codex/night-art',row:remote.assets.find(a=>a.file===file)}];
for(const x of checks)if(x.row?.source){console.log(JSON.stringify({skip:true,...x}));process.exit(3);}
console.log(JSON.stringify({file,sourceMissingBoth:true,remote:cp.execFileSync('git',['rev-parse','origin/codex/night-art'],{encoding:'utf8'}).trim(),producer}));
