// Recreate the exact read-only MAP-TEX snapshot if W1 has moved to another task.
// No source or canonical asset in W1 / lead worktrees is modified.
import fs from 'node:fs';
import cp from 'node:child_process';
export const textureCommit='abeb76f';
export const textureSnapshot='art/.scratch/map-poi/map-tex-snapshot/';
fs.mkdirSync(textureSnapshot,{recursive:true});
const paths=cp.execFileSync('git',['ls-tree','-r','--name-only',textureCommit,'--','art/source/map-tex/native'],{encoding:'utf8'}).trim().split(/\r?\n/);
for(const f of paths)fs.writeFileSync(textureSnapshot+f.split('/').at(-1),cp.execFileSync('git',['show',textureCommit+':'+f]));
