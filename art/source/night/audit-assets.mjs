// Independent full-pixel handoff audit. Read-only, separate from art generation.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const code=fs.readFileSync('tools/pixelate.mjs','utf8').replace(/main\(\); \/\/ last[^\n]*/,'export {readPng};');
const {readPng}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
let total=0;
for(const file of process.argv.slice(2)){
 const m=JSON.parse(fs.readFileSync(file,'utf8'));
 for(const a of m.assets){
  assert.equal(path.basename(a.file),a.file,'canonical basename');
  const p=readPng('art/incoming/'+a.file),[w,h]=a.grid??a.size,k=a.scale??1;
  assert.equal(p.width,w*k,a.file+' width');assert.equal(p.height,h*k,a.file+' height');
  const colors=new Set();
  for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++){
   const i=(y*p.width+x)*4,j=(Math.floor(y/k)*k*p.width+Math.floor(x/k)*k)*4;
   assert(p.rgba[i+3]===0||p.rgba[i+3]===255,a.file+' binary alpha');
   if(p.rgba[i+3]||p.rgba[j+3])for(let c=0;c<4;c++)assert.equal(p.rgba[i+c],p.rgba[j+c],a.file+' exact uniform square block');
   if(x%k===0&&y%k===0&&p.rgba[i+3])colors.add(p.rgba.subarray(i,i+4).join(','));
  }
  if(a.colors!==undefined)assert.equal(colors.size,a.colors,a.file+' reported palette');
  if(a.baseline!==undefined){const cell=a.cell??w,count=w/cell;assert(Number.isInteger(count));for(let f=0;f<count;f++){let bottom=-1;for(let y=0;y<h;y++)for(let x=0;x<cell;x++)if(p.rgba[((y*k)*p.width+(f*cell+x)*k)*4+3])bottom=y;assert.equal(bottom,a.baseline,a.file+' frame'+f+' baseline');}}
  total++;
 }
 console.log(path.basename(file)+': '+m.assets.length+' full-pixel checks passed');
}
console.log(total+' assets audited.');
