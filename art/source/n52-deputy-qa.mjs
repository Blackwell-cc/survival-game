// Independent read-only review of the N52 handoff; run from the repo root.
import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {read} from '../source/n49-raster.mjs';

const specs = [
  ...['frost','fire','arcane','storm'].map(e=>[`fx_cast_circle_${e}.png`,128,128,4]),
  ['fx_cast_orb_frost_6f.png',64,6],['fx_cast_orb_fire_6f.png',64,6],
  ...['lv1','lv3','max'].map(l=>[`fx_frost_rune_${l}.png`,384,384,2]),
  ...['lv3','max'].map(l=>[`fx_frost_rune_${l}_inner.png`,256,256,3]),
  ['fx_frost_crystal_small.png',32,48,8],['fx_frost_crystal_mid.png',48,72,6],
  ['fx_frost_spire_max.png',64,128,4],['fx_frost_gem_6f.png',48,6],
  ...['a','b','c'].map(l=>[`fx_frost_flake_${l}.png`,24,24,16]),
  ['fx_frost_spikes_6f.png',128,6],['fx_frost_freeze_4f.png',96,4],
  ['fx_frost_hit_6f.png',64,6],['fx_frost_ground.png',128,128,4],
  ['fx_fireball_4f.png',96,4],['fx_fireball_explode_8f.png',192,8],
  ['fx_fireball_max_4f.png',128,4],['fx_fireball_max_explode_10f.png',256,10],
  ['fx_fire_ground_4f.png',128,4],['fx_fire_scorch.png',128,128,4]
];
const results=[], inputRoot=process.argv.slice(2).find(a=>!a.startsWith('--'))||'.';
const selectedSpecs=process.argv.includes('--frost')?specs.slice(0,22):specs;
for(const [name,a,b,scale] of selectedSpecs){
  const file=`${inputRoot}/art/incoming/${name}`;
  if(!fs.existsSync(file)){results.push({file,status:'missing'});continue;}
  const p=read(file),sheet=scale===undefined,frames=sheet?b:1,w=sheet?a*b:a*scale,h=sheet?a:b*scale;
  assert.equal(p.width,w,`${name} width`);assert.equal(p.height,h,`${name} height`);
  const colors=new Set(),alpha=new Set(),frameStats=[],frameHashes=[];
  for(let f=0;f<frames;f++){
    const bytes=[],visibleColors=new Set();let visible=0,white=0,sumLuma=0;
    const cell=sheet?a:w;
    for(let y=0;y<h;y++)for(let x=0;x<cell;x++){
      const c=p.get(f*cell+x,y);bytes.push(...c);alpha.add(c[3]);
      assert(c[3]===0||c[3]===255,`${name} intermediate alpha`);
      if(!c[3])continue;
      const key=Buffer.from(c.subarray(0,3)).toString('hex');colors.add(key);visibleColors.add(key);visible++;
      if(c[0]>=230&&c[1]>=230&&c[2]>=230)white++;
      sumLuma+=.2126*c[0]+.7152*c[1]+.0722*c[2];
      if(!sheet){const anchor=p.get(Math.floor(x/scale)*scale,Math.floor(y/scale)*scale);assert.deepEqual(c,anchor,`${name} off-grid visible pixel`);}
    }
    frameStats.push({frame:f+1,visible,coverage:+(visible/(cell*h)).toFixed(4),colors:visibleColors.size,white,lumaMass:Math.round(sumLuma)});
    frameHashes.push(crypto.createHash('sha256').update(Buffer.from(bytes)).digest('hex'));
  }
  assert(colors.size<=32,`${name} ${colors.size} colours`);assert(alpha.has(0),`${name} no transparency`);
  if(sheet)assert.equal(new Set(frameHashes).size,frames,`${name} duplicate frames`);
  if(!sheet)for(let y=0;y<h;y++)for(let x=0;x<w;x++)assert.deepEqual(p.get(x,y),p.get(Math.floor(x/scale)*scale,Math.floor(y/scale)*scale),`${name} off-grid RGBA`);
  results.push({file,status:'pass',size:[w,h],nativeGrid:sheet?[a,a]:[a,b],frames,colors:colors.size,palette:[...colors],alpha:[...alpha],frameStats,sha256:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')});
}
fs.mkdirSync('art/.scratch/deputy-n52',{recursive:true});
fs.writeFileSync('art/.scratch/deputy-n52/review.json',JSON.stringify({results},null,2)+'\n');
console.log(JSON.stringify({passed:results.filter(r=>r.status==='pass').length,missing:results.filter(r=>r.status==='missing').map(r=>r.file)}));
assert(results.every(r=>r.status==='pass'),'N52 files are missing from the requested scope.');
