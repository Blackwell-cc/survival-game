import fs from 'node:fs';
import cp from 'node:child_process';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import{read,crop,inspect,hash,bounds}from'./lib.mjs';
const mp='docs/art-previews/map-poi-kit.json',m=JSON.parse(fs.readFileSync(mp)),out='art/.scratch/map-poi/final-all';
fs.mkdirSync(out,{recursive:true});
console.log(cp.execFileSync('npm.cmd',['run','art','--','--out='+out,...m.assets.map(a=>a.path)],{encoding:'utf8',shell:true}));
let incomingPixels=0,nativePixels=0,totalFrames=0;
const report=[];
for(const a of m.assets){
 const p=read(a.path),q=read(out+'/'+a.file),n=read('art/source/map-poi/native/'+a.key+'.png'),fx=a.file.startsWith('fx_'),stats=inspect(n,fx?64:48,fx?[0,64,128,192,255]:[0,255]);
 assert.equal(hash(a.path),a.sha256);assert.equal(hash(a.source),a.sourceSha256);assert.equal(stats.colors,a.colors);
 assert.deepEqual([p.width,p.height],a.grid.map(v=>v*a.scale));assert.deepEqual([q.width,q.height],a.grid);assert.deepEqual(q.rgba,n.rgba);
 for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++)for(let c=0;c<4;c++)assert.equal(p.rgba[(y*p.width+x)*4+c],n.rgba[(Math.floor(y/a.scale)*n.width+Math.floor(x/a.scale))*4+c]);
 if(a.scale===1)assert.equal(hash(a.path),hash(out+'/'+a.file));
 if(a.baseRow!=null){const b=read('art/source/map-poi/native/'+a.key+'-body.png'),s=read('art/source/map-poi/native/'+a.key+'-shadow.png');assert.equal(inspect(b,48).blackPixels,0);assert.equal(bounds(b).bottom,n.height-2);for(let i=0;i<s.rgba.length;i+=4){if(s.rgba[i+3])assert(s.rgba[i]===0&&s.rgba[i+1]===0&&s.rgba[i+2]===0);if(n.rgba[i+3]&&n.rgba[i]===0&&n.rgba[i+1]===0&&n.rgba[i+2]===0)assert(s.rgba[i+3]&&!b.rgba[i+3]);}}
 if(a.frames){const shas=[];for(let f=0;f<a.frameCount;f++){const cell=crop(n,f*a.cell,0,a.cell,a.cell);shas.push(crypto.createHash('sha256').update(cell.rgba).digest('hex'));if(fx)for(let y=0;y<a.cell;y++)for(let x=0;x<a.cell;x++){const c=cell.get(x,y);if(x<4||y<4||x>=a.cell-4||y>=a.cell-4)assert.equal(c[3],0);if(c[3])assert(Math.max(...c.slice(0,3))>=150);}}assert.equal(new Set(shas).size,a.frameCount);assert.deepEqual(shas,a.frames.map(f=>f.sha256));totalFrames+=a.frameCount;}
 incomingPixels+=p.width*p.height;nativePixels+=n.width*n.height;report.push({file:a.file,colors:stats.colors,alpha:stats.alpha,sha256:a.sha256,nativePixels:n.width*n.height,incomingPixels:p.width*p.height});
}
const b=JSON.parse(fs.readFileSync('art/source/map-poi/g1-baseline.json'));for(const a of b.assets)assert.equal(hash('art/incoming/'+a.file),a.sha256);
const gate=read('art/source/map-poi/native/gate.png');let clear=0;for(let y=136;y<=318;y++)for(let x=88;x<296;x++){assert.equal(gate.get(x,y)[3],0);clear++;}
const water=read('art/source/map-poi/native/water.png');for(let f=0;f<3;f++)assert.equal(water.get(f*128+64,8)[3],0,'no false central emitter exception');
const generation=JSON.parse(fs.readFileSync('art/source/map-poi/generation.json'));for(const c of generation.calls){assert(c.prompt.length>100);assert.equal(hash(c.raw),c.rawSha256);}
m.finalQa={allCanonical:8,incomingPixels,nativePixels,uniqueAnimationFrames:totalFrames,g1CanonicalBytePreserved:3,gateClearPixels:clear,sourceCallsVerified:generation.calls.length,report};
fs.writeFileSync(mp,JSON.stringify(m,null,2)+'\n');console.log(JSON.stringify(m.finalQa,null,2));
