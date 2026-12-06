// Native x1 overlap QA for N43 generated road stamps and FX, not a game screenshot.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const codec=fs.readFileSync('tools/pixelate.mjs','utf8').replace(/main\(\); \/\/ last[^\n]*/,'export {readPng,writePng};');
const {readPng,writePng}=await import('data:text/javascript;base64,'+Buffer.from(codec).toString('base64'));
const m=JSON.parse(fs.readFileSync('docs/art-previews/n43-stage-kit.json','utf8')),map=new Map(m.assets.map(a=>[a.file,a])),F=new Set(m.forestFringePalette);
const C=(w,h)=>({width:w,height:h,rgba:new Uint8Array(w*h*4)}),hex=c=>'#'+Buffer.from(c.slice(0,3)).toString('hex');
function native(f){const a=map.get(f),p=readPng('art/incoming/'+f),n=C(...a.grid);for(let y=0;y<n.height;y++)for(let x=0;x<n.width;x++){const i=(y*a.scale*p.width+x*a.scale)*4;n.rgba.set(p.rgba.subarray(i,i+4),(y*n.width+x)*4);}return n;}
function paste(d,s,dx,dy,phase=-1,fx=false,fy=false,addAlpha=0){for(let y=0;y<s.height;y++)for(let x=0;x<s.width;x++){const i=((fy?s.height-1-y:y)*s.width+(fx?s.width-1-x:x))*4,c=[...s.rgba.subarray(i,i+4)],xx=dx+x,yy=dy+y;if(xx<0||yy<0||xx>=d.width||yy>=d.height||!c[3]||(phase>=0&&F.has(hex(c))!==(phase===0)))continue;const j=(yy*d.width+xx)*4;if(addAlpha){for(let k=0;k<3;k++)d.rgba[j+k]=Math.min(255,Math.round(d.rgba[j+k]+c[k]*addAlpha));d.rgba[j+3]=255;}else d.rgba.set(c,j);}}
const out=C(960,540),floor=readPng('public/assets/tile_forest_a.png');for(let y=0;y<540;y+=64)for(let x=0;x<960;x+=64)paste(out,floor,x,y);
const roads=['a','b','c'].map(v=>native('tile_road_mf_'+v+'.png'));
for(const p of roads){for(const y of [31,32]){let n=0;for(let x=0;x<64;x++)if(p.rgba[(y*64+x)*4+3]&&!F.has(hex(p.rgba.slice((y*64+x)*4,(y*64+x)*4+4))))n++;assert(n>=36,'narrow dirt section '+n);}for(let y=29;y<=35;y++)for(let x=24;x<=40;x++)assert.equal(hex(p.rgba.slice((y*64+x)*4,(y*64+x)*4+4)),'#453e34');}
const stamps=[];for(let k=0,x=-32;x<=992;k++,x+=36)stamps.push([roads[(k*7+Math.floor(k/3))%3],x,Math.round(4*Math.sin(x/120)),k%2===0,k%3===0]);
for(const[p,x,j,fx,fy]of stamps)paste(out,p,x,70+j,-1,fx,fy);
for(const phase of [0,1])for(const[p,x,j,fx,fy]of stamps)paste(out,p,x,250+j,phase,fx,fy);
for(const[k,f]of ['tile_decal_mf_shrooms_tiny.png','tile_decal_mf_spores.png','tile_decal_mf_twigs.png','tile_decal_mf_pebbles_moss.png'].entries())paste(out,native(f),120+k*200,385);
paste(out,native('tile_fx_mf_lightshaft.png'),790,385,-1,false,false,.3);
writePng('docs/art-previews/n43-road-stamp-check.png',out.width,out.height,out.rgba);
console.log('PASS: three road common centres17x7; dirt sections≥36px both centre rows; native roadcheck first row whole-stamp, second row2pass, bottom decals and30%ADD light.');
