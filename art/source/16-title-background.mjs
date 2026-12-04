#!/usr/bin/env node
// N7: normalize the original selected image_gen artwork to an exact native grid.
// Run at repo root: node art/source/16-title-background.mjs
// No external package, stock artwork, font, game-code or pipeline modification.
import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';

// Read-only reuse of the repository's RGBA8 PNG codec and deterministic median-cut palette.
// Suppress its CLI entry point so this authoring script never writes public/assets.
const pipeline=fs.readFileSync('tools/pixelate.mjs','utf8');
const library=pipeline.replace(/main\(\); \/\/ last[^\n]*/,'export {readPng, writePng, quantize};');
assert(library!==pipeline,'PNG library entry-point marker present');
const {readPng,writePng,quantize}=await import('data:text/javascript;base64,'+Buffer.from(library).toString('base64'));
const sourceFile='art/source/n7-title-scene.png';
const source=readPng(sourceFile),W=480,H=270,SCALE=4;
const cropRatio=W/H;
let cw=source.width,ch=source.height;
if(cw/ch>cropRatio)cw=Math.floor(ch*cropRatio);else ch=Math.floor(cw/cropRatio);
const ox=Math.floor((source.width-cw)/2),oy=Math.floor((source.height-ch)/2);
const rgba=new Uint8Array(W*H*4);
// Nearest centre sample on the exact native grid. No interpolation, edge smoothing or dither.
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
 const sx=Math.min(source.width-1,ox+Math.floor((x+.5)*cw/W));
 const sy=Math.min(source.height-1,oy+Math.floor((y+.5)*ch/H));
 const from=(sy*source.width+sx)*4,to=(y*W+x)*4;
 rgba.set(source.rgba.subarray(from,from+3),to);rgba[to+3]=255;
}
quantize(rgba,48);
const colors=new Set();for(let i=0;i<rgba.length;i+=4){assert.equal(rgba[i+3],255);colors.add(rgba.subarray(i,i+4).join(','));}
assert(colors.size<=48);
const expanded=new Uint8Array(W*SCALE*H*SCALE*4);
for(let y=0;y<H*SCALE;y++)for(let x=0;x<W*SCALE;x++){
 const from=(Math.floor(y/SCALE)*W+Math.floor(x/SCALE))*4;
 expanded.set(rgba.subarray(from,from+4),(y*W*SCALE+x)*4);
}
fs.mkdirSync('art/incoming',{recursive:true});fs.mkdirSync('docs/art-previews',{recursive:true});
writePng('art/incoming/ui_title_bg.png',W*SCALE,H*SCALE,expanded);
// Small exact-grid inspection companion. Native source stays inside source/, not runtime inventory.
writePng('art/source/n7-title-native.png',W,H,rgba);

const preview=new Uint8Array(rgba);
function composite(src,dx,dy,dw,dh){
 for(let y=0;y<dh;y++)for(let x=0;x<dw;x++){
  const sx=Math.min(src.width-1,Math.floor((x+.5)*src.width/dw));
  const sy=Math.min(src.height-1,Math.floor((y+.5)*src.height/dh));
  const si=(sy*src.width+sx)*4,di=((dy+y)*W+dx+x)*4,alpha=src.rgba[si+3]/255;
  for(let c=0;c<3;c++)preview[di+c]=Math.round(preview[di+c]*(1-alpha)+src.rgba[si+c]*alpha);
  preview[di+3]=255;
 }
}
// X7 logo is deliberately only in this composition preview, never the background asset.
composite(readPng('art/incoming/ui_logo.png'),160,8,160,64);
const menu={x:316,y:103,w:145,h:144};
for(let y=menu.y;y<menu.y+menu.h;y++)for(let x=menu.x;x<menu.x+menu.w;x++){
 const i=(y*W+x)*4,edge=x===menu.x||x===menu.x+menu.w-1||y===menu.y||y===menu.y+menu.h-1;
 const color=edge?[184,134,42]:[20,17,28],alpha=edge?.85:.77;
 for(let c=0;c<3;c++)preview[i+c]=Math.round(preview[i+c]*(1-alpha)+color[c]*alpha);
}
writePng('docs/art-previews/n7-title-background.png',W,H,preview);

const manifest={date:'2026-12-05',method:'Original built-in image_gen scene; targeted character scale edit; exact nearest native-grid normalization and 48-color median cut; no dither',
 assets:[{file:'ui_title_bg.png',grid:[W,H],scale:SCALE,output:[W*SCALE,H*SCALE],colors:colors.size,opaque:true}],
 source:{file:sourceFile,size:[source.width,source.height],sha256:crypto.createHash('sha256').update(fs.readFileSync(sourceFile)).digest('hex'),crop:[ox,oy,cw,ch]},
 preview:{file:'docs/art-previews/n7-title-background.png',grid:[W,H],logo:{file:'art/incoming/ui_logo.png',rect:[160,8,160,64]},menuRect:[menu.x,menu.y,menu.w,menu.h]},
 subjectScale:{warriorApproxHeight:44,mageApproxHeight:39,measurement:'Visual bounds on the 480x270 native scene; hat/weapon tips included approximately'},
 layout:{logo:'calm upper central sky',menu:'centre-right low-detail hills and valley',foreground:'lower-left travelers, signpost, flowers and hill',depthBands:['sky/sun/clouds','far purple mountains and mist','middle village/river/forest','foreground hill/travelers']},
 limitations:[]};
fs.writeFileSync('docs/art-previews/n7-title-background.json',JSON.stringify(manifest,null,2)+'\n');
console.log(`N7: ${W}x${H} exact x${SCALE} -> ${W*SCALE}x${H*SCALE}; ${colors.size} colors; opaque RGBA; native preview generated.`);
