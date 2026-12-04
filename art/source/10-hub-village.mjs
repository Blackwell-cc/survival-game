#!/usr/bin/env node
// Night N1a: original image_gen guides -> exact native grids with the project's own
// read-only pixel normalization functions. Does not write game code or public/assets.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import path from 'node:path';
const code=fs.readFileSync('tools/pixelate.mjs','utf8').replace(/main\(\); \/\/ last[^\n]*/,'export {readPng,writePng,removeBackground,removeSpecks,solidBounds,sampleCells,addOutline,quantize};');
const {readPng,writePng,removeBackground,removeSpecks,solidBounds,sampleCells,addOutline,quantize}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const spec=JSON.parse(fs.readFileSync('art/source/night/hub-specs.json','utf8'));
const take=process.argv.find(a=>a.startsWith('--only='))?.slice(7).split(',');
const get=(p,x,y)=>p.rgba.slice((y*p.width+x)*4,(y*p.width+x)*4+4);
const put=(p,x,y,c)=>{if(x>=0&&y>=0&&x<p.width&&y<p.height)p.rgba.set(c,(y*p.width+x)*4);};
function canvas(w,h,c=[0,0,0,0]){const p={width:w,height:h,rgba:new Uint8Array(w*h*4)};for(let i=0;i<w*h;i++)p.rgba.set(c,i*4);return p;}
function resized(p,w,h){const out=canvas(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)put(out,x,y,get(p,Math.min(p.width-1,Math.floor((x+.5)*p.width/w)),Math.min(p.height-1,Math.floor((y+.5)*p.height/h))));return out;}
function blit(dst,src,x,y){for(let j=0;j<src.height;j++)for(let i=0;i<src.width;i++){const c=get(src,i,j);if(c[3])put(dst,x+i,y+j,c);}}
function palette(p){const colors=new Map();for(let i=0;i<p.rgba.length;i+=4)if(p.rgba[i+3])colors.set(p.rgba.subarray(i,i+4).join(','),Array.from(p.rgba.subarray(i,i+4)));return [...colors.values()];}
function nearestColor(p,rgb){return palette(p).sort((a,b)=>a.slice(0,3).reduce((s,v,i)=>s+(v-rgb[i])**2,0)-b.slice(0,3).reduce((s,v,i)=>s+(v-rgb[i])**2,0))[0];}
function chimneyTop(p){const b=solidBounds(p);let lo=p.width,hi=-1;for(let y=b.y;y<Math.min(b.y+5,p.height);y++)for(let x=0;x<p.width;x++)if(get(p,x,y)[3]){lo=Math.min(lo,x);hi=Math.max(hi,x);}return [(lo+hi)/2,b.y];}
function alignChimney(p,target){const source=chimneyTop(p),dx=target[0]-source[0];if(Math.abs(dx)<.5)return p;const out=canvas(p.width,p.height);for(let y=0;y<p.height;y++){const shift=Math.round(dx*Math.max(0,1-(y-source[1])/68));for(let x=0;x<p.width;x++)if(x-shift>=0&&x-shift<p.width)put(out,x,y,get(p,x-shift,y));}return out;}
function alignFountain(p){
 // Remap the generated guide to the effect anchors; flat source pixels are copied,
 // never interpolated. Upper water/rim lands at y68, basin water at y112.
 const out=canvas(p.width,p.height),knots=[[0,0,1],[40,40,.8],[68,59,.8],[87,95,1],[92,103,1.06],[112,114,1.06],[132,126,1.06],[161,161,1.06]];
 for(let y=0;y<p.height;y++){
  const i=Math.max(0,knots.findIndex((k,j)=>j<knots.length-1&&y>=k[0]&&y<=knots[j+1][0]));
  const a=knots[i],b=knots[i+1],t=(y-a[0])/(b[0]-a[0]);
  const sy=Math.round(a[1]+t*(b[1]-a[1])),sxScale=a[2]+t*(b[2]-a[2]);
  for(let x=0;x<p.width;x++){const sx=Math.round(94+(x-95)/sxScale);if(sx>=0&&sx<p.width)put(out,x,y,get(p,sx,sy));}
 }
 return out;
}
const assets=[],native=[];
for(const entry of spec.assets){
 const file='art/source/night/hub-guides/'+entry.name+'.png';if(!fs.existsSync(file))continue;
 const [w,h]=entry.grid,outFile='art/incoming/'+entry.name+'.png';
 if(take&&!take.includes(entry.name)){if(fs.existsSync(outFile)){const raw=readPng(outFile);native.push([entry,resized(raw,w,h)]);}continue;}
 const raw=readPng(file);removeBackground(raw);removeSpecks(raw);const box=solidBounds(raw);assert(box);
 const margin=entry.anchor?.chimney?.[1]??2,cell=Math.max(box.w/(w-2),box.h/(h-margin));
 let cells=sampleCells(raw,box,cell),small={width:cells.w,height:cells.h,rgba:cells.rgba};
 const b=solidBounds(small),cropped=canvas(b.w,b.h);for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++)put(cropped,x,y,get(small,b.x+x,b.y+y));
 small=entry.anchor?.chimney?resized(cropped,cropped.width,h-margin):cropped;
 let out=canvas(w,h);blit(out,small,Math.floor((w-small.width)/2),h-small.height);
 if(entry.anchor?.chimney)out=alignChimney(out,entry.anchor.chimney);
 if(entry.name==='prop_hub_fountain')out=alignFountain(out);
 // The passable lower corridor has the exact 104px width expected by hub collisions.
 if(entry.name==='prop_hub_gate'){
  const dark=nearestColor(out,[55,57,68]),stone=nearestColor(out,[136,135,145]);
  for(let y=145;y<h;y++){for(let x=70;x<174;x++)put(out,x,y,[0,0,0,0]);for(const x of [68,69,174,175])put(out,x,y,x===69||x===174?dark:stone);}
 }
 cells={w,h,rgba:out.rgba};addOutline(cells);quantize(out.rgba,24);
 const colors=palette(out).length;assert(colors<=24);assert.equal(solidBounds(out).y+solidBounds(out).h,h,entry.name+' ground row');
 for(let i=3;i<out.rgba.length;i+=4)assert(out.rgba[i]===0||out.rgba[i]===255);
 const expanded=resized(out,w*entry.scale,h*entry.scale);writePng(outFile,expanded.width,expanded.height,expanded.rgba);
 assets.push({file:entry.name+'.png',grid:[w,h],scale:entry.scale,output:[w*entry.scale,h*entry.scale],colors,groundRow:h-1,...(entry.anchor?{anchors:{requested:entry.anchor,...(entry.anchor.chimney?{measuredChimneyTop:chimneyTop(out)}:{})}}:{})});native.push([entry,out]);
 console.log('N1a '+entry.name+': '+w+'x'+h+' x'+entry.scale+', '+colors+' colors'+(entry.anchor?.chimney?', chimney '+chimneyTop(out).join(','):''));
}
// Preserve earlier checkpoint manifest entries when generating a subset.
const manifestFile='docs/art-previews/n1a-hub-buildings.json';
const previous=fs.existsSync(manifestFile)?JSON.parse(fs.readFileSync(manifestFile,'utf8')).assets:[];
const all=[...previous.filter(a=>!assets.some(b=>a.file===b.file)),...assets].sort((a,b)=>spec.assets.findIndex(s=>s.name+'.png'===a.file)-spec.assets.findIndex(s=>s.name+'.png'===b.file));
fs.mkdirSync('docs/art-previews',{recursive:true});fs.writeFileSync(manifestFile,JSON.stringify({date:'2026-12-05',task:'N1a',method:'Original built-in image_gen cottage-family guides, read-only project native sampling/outline/24-color quantization, exact integer upscale',partial:all.length!==14,assets:all},null,2)+'\n');
const preview=canvas(1680,660,[74,140,58,255]),font={'0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001010010010','8':'111101111101111','9':'111101111001111'};
function label(s,x,y){for(const ch of s){const bits=font[ch];if(bits)for(let j=0;j<5;j++)for(let i=0;i<3;i++)if(bits[j*3+i]==='1')for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++)put(preview,x+i*2+dx,y+j*2+dy,[255,243,212,255]);x+=8;}}
let x=12,row=0;const heroRaw=readPng('art/incoming/hero_warrior_default_idle_2f.png'),hero=canvas(64,64);for(let y=0;y<64;y++)for(let j=0;j<64;j++)put(hero,j,y,get(heroRaw,j,y));
for(const[entry,p]of native.sort((a,b)=>a[0].n-b[0].n)){
 if(x+p.width+85>1680){x=12;row++;}const baseline=row?488:246;blit(preview,p,x,baseline-p.height+1);label(String(entry.n).padStart(2,'0'),x+2,baseline+8);x+=p.width+18;
}
blit(preview,hero,1592,246-54);blit(preview,hero,1592,488-54);
const npcs=['guard','apothecary','trainer','blacksmith','stylist','merchant','elder','innkeeper'];
for(let i=0;i<npcs.length;i++){const file='art/incoming/npc_'+npcs[i]+'_idle_2f.png';if(fs.existsSync(file)){const p=readPng(file);blit(preview,p,12+i*170,620-54);label(String(i+26),16+i*170,632);}}
writePng('docs/art-previews/n1a-hub-buildings.png',preview.width,preview.height,preview.rgba);
writePng('docs/art-previews/hub-village.png',preview.width,preview.height,preview.rgba);
