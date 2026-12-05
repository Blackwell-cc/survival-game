#!/usr/bin/env node
// N8 — original image_gen terrain and native pixel-authored map UI/symbols.
// Run from the repository root. --limit=8 emits the first checkpoint only.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const library=fs.readFileSync('tools/pixelate.mjs','utf8').replace(/main\(\); \/\/ last[^\n]*/,'export {readPng,writePng,quantize};');
const {readPng,writePng,quantize}=await import('data:text/javascript;base64,'+Buffer.from(library).toString('base64'));
const rgba=c=>typeof c==='string'?[...c.slice(1).match(/../g).map(v=>parseInt(v,16)),255]:c;
class Pix{
 constructor(w,h,fill=null){this.width=w;this.height=h;this.rgba=new Uint8Array(w*h*4);if(fill)this.rect(0,0,w,h,fill);}
 set(x,y,c){if(x>=0&&y>=0&&x<this.width&&y<this.height)this.rgba.set(rgba(c),(y*this.width+x)*4);}
 get(x,y){return this.rgba.slice((y*this.width+x)*4,(y*this.width+x)*4+4);}
 rect(x,y,w,h,c){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)this.set(i,j,c);}
 poly(points,c,border=null){const mask=new Uint8Array(this.width*this.height);for(let y=0;y<this.height;y++)for(let x=0;x<this.width;x++){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const[a,b]=points[i],[d,e]=points[j];if((b>y+.5)!==(e>y+.5)&&x+.5<(d-a)*(y+.5-b)/(e-b)+a)inside=!inside;}if(inside)mask[y*this.width+x]=1;}const has=(x,y)=>x>=0&&y>=0&&x<this.width&&y<this.height&&mask[y*this.width+x];for(let y=0;y<this.height;y++)for(let x=0;x<this.width;x++)if(has(x,y)){const edge=!has(x-1,y)||!has(x+1,y)||!has(x,y-1)||!has(x,y+1);this.set(x,y,border&&edge?border:typeof c==='function'?c(x,y):c);}}
 disk(cx,cy,rx,ry,c){for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++)if(((x+.5-cx)/rx)**2+((y+.5-cy)/ry)**2<=1)this.set(x,y,typeof c==='function'?c(x,y):c);}
 line(x0,y0,x1,y1,c,w=1){let dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1,err=dx+dy;for(;;){this.rect(x0,y0,w,w,c);if(x0===x1&&y0===y1)break;const e=2*err;if(e>=dy){err+=dy;x0+=sx;}if(e<=dx){err+=dx;y0+=sy;}}}
 clone(){const p=new Pix(this.width,this.height);p.rgba.set(this.rgba);return p;}
}
const C={ink:'#352a3b',brown:'#513731',wood:'#80512f',tan:'#bc8043',goldDark:'#b27b29',gold:'#e0ae48',cream:'#fff0ba',white:'#f9f4dd',silver:'#bec8c8',steel:'#778b9b',blue:'#3b577b',red:'#c44c4f',redDeep:'#7a1f2b',green:'#69b957',greenDark:'#36724d',indigo:'#241d38'};
const countColors=p=>new Set(Array.from({length:p.width*p.height},(_,i)=>p.rgba[i*4+3]?p.rgba.slice(i*4,i*4+4).join(','):null).filter(Boolean)).size;
function bounds(p){const b=[p.width,p.height,-1,-1];for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++)if(p.rgba[(y*p.width+x)*4+3]){b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y);}return b;}
function scale(p,f){const q=new Pix(p.width*f,p.height*f);for(let y=0;y<q.height;y++)for(let x=0;x<q.width;x++)q.set(x,y,p.get(Math.floor(x/f),Math.floor(y/f)));return q;}
function blit(dst,src,ox,oy,w=src.width,h=src.height){for(let y=0;y<h;y++)for(let x=0;x<w;x++){const c=src.get(Math.floor((x+.5)*src.width/w),Math.floor((y+.5)*src.height/h));if(c[3])dst.set(ox+x,oy+y,c);}}
const stages=[
 {id:1,point:[44,168],theme:'slime'}, {id:2,point:[88,146],theme:'survive'}, {id:3,point:[132,168],theme:'escort'}, {id:4,point:[172,142],theme:'defend'}, {id:5,point:[214,168],theme:'boss',boss:true},
 {id:6,point:[262,134],theme:'wolves'}, {id:7,point:[222,104],theme:'raid'}, {id:8,point:[170,86],theme:'escort'}, {id:9,point:[116,64],theme:'survive'}, {id:10,point:[184,32],theme:'boss',boss:true},
];
function medallion(boss=false){const n=boss?32:24,p=new Pix(n,n),cx=n/2,cy=n/2+(boss?1:0),r=boss?13:11;
 if(boss){p.poly([[6,10],[5,3],[11,6],[13,1],[16,6],[21,1],[22,6],[28,3],[27,11]],C.gold,C.brown);p.rect(7,4,1,3,C.cream);p.rect(13,3,1,3,C.cream);p.rect(21,3,1,3,C.cream);}
 p.disk(cx,cy,r+1,r+1,C.brown);p.disk(cx,cy,r,r,(x,y)=>x+y<cx+cy-1?C.cream:y>cy+4?C.goldDark:C.gold);p.disk(cx,cy,r-3,r-3,C.brown);p.disk(cx,cy,r-4,r-4,boss?C.redDeep:C.indigo);
 if(boss){p.poly([[13,28],[16,26],[19,28],[19,30],[16,32],[13,30]],C.gold,C.brown);p.poly([[15,27],[18,28],[17,30],[15,30]],C.red);p.rect(15,28,1,1,C.cream);}
 return p;
}
function icon(kind){const p=new Pix(32,32),poly=(pts,c)=>p.poly(pts,c,C.ink),line=(...args)=>p.line(...args);
 if(kind==='survive'){
  poly([[7,5],[11,6],[24,21],[20,24],[6,10]],C.steel);poly([[8,6],[11,7],[23,21],[21,22],[8,9]],C.silver);line(9,7,21,20,C.white);
  poly([[24,5],[26,9],[12,24],[8,21],[21,6]],C.steel);poly([[23,6],[25,8],[11,22],[10,20],[22,7]],C.silver);line(23,7,11,20,C.white);
  poly([[5,20],[8,18],[14,24],[11,27]],C.gold);poly([[18,24],[24,18],[27,21],[21,27]],C.gold);line(7,22,5,25,C.wood,2);line(24,22,25,25,C.wood,2);p.rect(5,24,2,2,C.gold);p.rect(25,24,2,2,C.gold);
 }
 if(kind==='escort'){
  line(24,21,26,21,C.wood,2);poly([[6,18],[25,18],[25,24],[6,24]],C.tan);p.rect(7,20,17,2,C.wood);
  poly([[6,18],[6,12],[9,8],[21,8],[25,12],[25,18]],C.cream);p.rect(7,13,17,4,C.white);p.rect(11,10,1,8,C.tan);p.rect(18,10,1,8,C.tan);p.rect(7,17,17,1,C.tan);
  p.disk(10,24,4,4,C.ink);p.disk(10,24,3,3,C.wood);p.rect(9,22,1,4,C.tan);p.rect(8,23,4,1,C.tan);p.rect(9,23,2,2,C.gold);
  p.disk(22,24,4,4,C.ink);p.disk(22,24,3,3,C.wood);p.rect(21,22,1,4,C.tan);p.rect(20,23,4,1,C.tan);p.rect(21,23,2,2,C.gold);
 }
 if(kind==='raid'){
  poly([[23,15],[27,12],[27,16],[24,19],[27,21],[27,25],[22,20]],C.redDeep);
  poly([[5,11],[10,8],[21,8],[25,11],[24,20],[19,24],[11,24],[6,21]],C.blue);p.poly([[7,11],[12,10],[21,10],[23,12],[21,14],[9,14]],C.steel);p.poly([[8,16],[12,14],[14,15],[12,18],[8,18]],C.ink);p.poly([[17,15],[21,14],[23,17],[20,18],[17,18]],C.ink);p.rect(11,16,1,1,C.white);p.rect(20,16,1,1,C.white);p.rect(8,20,12,1,C.indigo);p.rect(22,16,3,3,C.red);p.rect(24,17,2,2,C.redDeep);
 }
 if(kind==='wolves'){
  poly([[6,6],[13,10],[19,10],[26,6],[25,18],[23,23],[18,27],[13,27],[7,23],[6,18]],C.steel);poly([[8,8],[12,12],[8,15]],C.redDeep);poly([[24,8],[21,12],[24,15]],C.redDeep);p.poly([[11,10],[20,10],[24,17],[22,23],[18,25],[13,25],[9,22],[8,17]],C.silver);p.poly([[11,18],[15,16],[19,17],[23,20],[18,25],[13,25]],C.white);line(9,15,13,16,C.ink);line(19,16,23,15,C.ink);p.rect(11,17,2,2,C.gold);p.rect(20,17,2,2,C.gold);poly([[13,20],[20,20],[18,23],[15,23]],C.ink);line(16,23,16,25,C.steel);line(12,24,14,25,C.steel);line(19,25,22,23,C.steel);
 }
 if(kind==='defend'){
  p.rect(6,13,21,3,C.ink);p.rect(6,14,21,1,C.tan);p.rect(6,20,21,3,C.ink);p.rect(6,21,21,1,C.tan);
  for(const x of [6,15,23]){poly([[x,10],[x+2,7],[x+4,10],[x+4,27],[x,27]],C.wood);p.rect(x+1,11,1,14,C.tan);}
  p.disk(15,18,10,10,C.ink);p.disk(15,18,9,9,C.goldDark);p.disk(15,18,7,7,C.wood);for(const x of [11,15,19])line(x,12,x,24,C.tan);p.disk(15,18,3,3,C.ink);p.disk(15,18,2,2,C.silver);p.rect(14,16,1,2,C.white);p.rect(8,16,1,1,C.cream);p.rect(20,20,1,1,C.cream);
 }
 if(kind==='slime'){
  poly([[5,22],[6,17],[9,12],[13,9],[19,8],[23,11],[26,18],[27,23],[24,26],[8,26]],C.greenDark);p.poly([[7,21],[8,17],[11,13],[15,11],[20,11],[24,17],[25,22],[22,24],[10,24]],C.green);p.poly([[10,14],[14,11],[18,11],[17,14],[12,16],[9,16]],C.cream);p.rect(11,18,2,3,C.ink);p.rect(20,18,2,3,C.ink);p.rect(11,18,1,1,C.white);p.rect(20,18,1,1,C.white);line(15,22,18,22,C.ink);p.rect(16,23,1,1,C.ink);
 }
 if(kind==='boss'){
  poly([[5,9],[11,14],[16,6],[21,14],[27,9],[25,24],[7,24]],C.goldDark);p.poly([[7,11],[11,16],[16,8],[21,16],[25,11],[23,22],[9,22]],C.gold);p.poly([[9,14],[11,17],[15,11],[14,16],[11,20],[9,19]],C.cream);p.rect(8,22,16,3,C.brown);p.rect(9,22,14,1,C.cream);p.poly([[14,17],[16,15],[18,17],[16,20]],C.red,C.redDeep);p.rect(15,16,1,1,C.white);p.rect(9,20,2,2,C.red);p.rect(21,20,2,2,C.red);p.rect(15,7,2,2,C.cream);
 }
 if(kind==='locked'){
  p.disk(16,14,8,8,C.ink);p.disk(16,14,6,6,C.gold);p.disk(16,14,3,3,[0,0,0,0]);p.rect(8,13,3,6,C.goldDark);p.rect(21,13,3,6,C.goldDark);poly([[7,15],[25,15],[26,18],[26,25],[23,28],[9,28],[6,25],[6,18]],C.gold);p.rect(8,17,15,2,C.cream);p.rect(8,23,16,3,C.goldDark);p.disk(16,21,2,2,C.brown);p.rect(15,22,2,3,C.brown);p.rect(9,20,1,3,C.cream);
 }
 if(kind==='cleared'){
  const pts=[];for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?5:11;pts.push([16+Math.round(Math.cos(a)*r),16+Math.round(Math.sin(a)*r)]);}poly(pts,C.goldDark);p.poly(pts.map(([x,y])=>[16+(x-16)*.8,16+(y-16)*.8]),(x,y)=>x+y<31?C.cream:C.gold);p.rect(13,11,2,4,C.white);p.rect(11,13,5,1,C.white);
 }
 return p;
}
function map(){
 const guide=readPng('art/source/n8-zone-meadow-guide.png'),p=new Pix(320,200);
 // Exact native samples, then one palette quantization. No interpolation or dithering.
 for(let y=0;y<200;y++)for(let x=0;x<320;x++){const sx=Math.min(guide.width-1,Math.floor((x+.5)*guide.width/320)),sy=Math.min(guide.height-1,Math.floor((y+.5)*guide.height/200));p.set(x,y,guide.rgba.slice((sy*guide.width+sx)*4,(sy*guide.width+sx)*4+4));}
 // Natural, unoutlined quiet grass aprons keep every marker unobstructed.
 for(const s of stages){const[cx,cy]=s.point;for(let y=cy-16;y<=cy+16;y++)for(let x=cx-16;x<=cx+16;x++){const d=Math.hypot(x+.5-cx,y+.5-cy),a=Math.atan2(y-cy,x-cx),radius=14+Math.sin(a*3+s.id)*1.2;if(d<=12)p.set(x,y,'#a2b957');else if(d<radius)p.set(x,y,d<radius-1?'#a2b957':'#91ad4d');}}
 // Catmull-Rom cream route through all ten canonical points; hidden behind node clearings.
 const points=stages.map(s=>s.point),route=[];
 for(let i=0;i<points.length-1;i++){const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];for(let k=0;k<=120;k++){const t=k/120,t2=t*t,t3=t2*t;route.push([.5*(2*b[0]+(-a[0]+c[0])*t+(2*a[0]-5*b[0]+4*c[0]-d[0])*t2+(-a[0]+3*b[0]-3*c[0]+d[0])*t3),.5*(2*b[1]+(-a[1]+c[1])*t+(2*a[1]-5*b[1]+4*c[1]-d[1])*t2+(-a[1]+3*b[1]-3*c[1]+d[1])*t3)]);}}
 for(const[cx,cy]of route)for(let y=Math.floor(cy-2);y<=cy+2;y++)for(let x=Math.floor(cx-2);x<=cx+2;x++)if(Math.hypot(x+.5-cx,y+.5-cy)<=1.8&&!stages.some(s=>Math.hypot(x+.5-s.point[0],y+.5-s.point[1])<12))p.set(x,y,'#fff1c3');
 // Seven-pixel parchment rim in the same brass/brown family as N2 and X9.
 for(let y=0;y<200;y++)for(let x=0;x<320;x++){const d=Math.min(x,y,319-x,199-y);if(d===0)p.set(x,y,'#513731');else if(d===1)p.set(x,y,'#bc8043');else if(d<=6)p.set(x,y,'#eed39d');}
 quantize(p.rgba,32);
 // Stage 5 needs an unmistakable native-scale lair beside its quiet marker circle.
 // Reuse only existing quantized map colors, leaving the land cliff and other nodes intact.
 const palette=[...new Map(Array.from({length:320*200},(_,i)=>[p.rgba.slice(i*4,i*4+3).join(','),p.rgba.slice(i*4,i*4+4)])).values()];
 const near=hex=>{const c=rgba(hex);return palette.reduce((best,v)=>!best||[0,1,2].reduce((s,k)=>s+(v[k]-c[k])**2,0)<[0,1,2].reduce((s,k)=>s+(best[k]-c[k])**2,0)?v:best,null);};
 const pondInk=near('#23372e'),pondDark=near('#26494e'),pondGreen=near('#336e55'),grass=near('#436832'),jellyShade=near('#7b9829'),jelly=near('#8eaf4d'),shine=near('#a2b957'),cream=near('#f9ecd6'),gold=near('#e2d84a'),goldShade=near('#bf7a37');
 p.poly([[231,173],[233,169],[237,168],[240,165],[246,166],[250,164],[255,166],[261,166],[265,169],[269,171],[269,175],[266,179],[260,180],[255,182],[249,181],[242,182],[238,180],[234,180]],grass);
 p.poly([[233,174],[235,171],[241,170],[243,168],[249,169],[253,167],[258,169],[263,169],[267,172],[266,176],[262,179],[255,180],[249,179],[242,180],[237,178]],pondGreen,pondDark);
 p.line(239,176,246,177,shine);p.line(254,177,261,176,shine);p.line(237,173,241,172,jelly);p.line(259,171,263,172,jelly);
 // A rounded jelly mound, shaded bottom/right, with a tiny three-point gold crown.
 p.poly([[240,169],[242,163],[245,159],[248,157],[253,157],[257,160],[259,164],[260,170],[257,173],[244,173]],jellyShade,pondInk);
 p.poly([[242,168],[244,163],[247,160],[251,159],[254,160],[257,164],[258,169],[255,171],[245,171]],jelly);
 p.poly([[245,162],[247,160],[251,160],[250,162],[247,163],[244,164]],shine);p.rect(246,160,2,1,cream);
 p.rect(247,165,1,2,pondInk);p.rect(254,165,1,2,pondInk);p.rect(249,168,4,1,pondInk);p.rect(250,169,2,1,pondInk);
 p.poly([[245,151],[248,154],[250,150],[253,154],[256,151],[255,157],[246,157]],goldShade,pondInk);
 p.poly([[247,153],[249,155],[250,152],[252,155],[254,153],[254,156],[247,156]],gold);p.rect(247,155,2,1,cream);
 for(const s of stages){const[cx,cy]=s.point,c=p.get(cx,cy);for(let y=cy-12;y<cy+12;y++)for(let x=cx-12;x<cx+12;x++)if(Math.hypot(x+.5-cx,y+.5-cy)<12)assert.deepEqual(p.get(x,y),c,'flat radius-12 clearing '+s.id);}
 return p;
}
// Exact blow-ups bypass automatic 28px icon fitting and preserve the small medallion symbols.
const definitions=[['ui_zonemap_meadow.png',()=>map(),3],['ui_stage_node.png',()=>medallion(),32],['ui_stage_node_boss.png',()=>medallion(true),24],...['survive','escort','raid','wolves','defend','slime','boss','locked','cleared'].map(kind=>['icon_stage_'+kind+'.png',()=>icon(kind),32])];
const arg=process.argv.find(a=>a.startsWith('--limit=')),limit=arg?Number(arg.split('=')[1]):12,assets=[],native=new Map();
fs.mkdirSync('art/incoming',{recursive:true});fs.mkdirSync('docs/art-previews',{recursive:true});
for(const[file,draw,f]of definitions.slice(0,limit)){const p=draw(),colors=countColors(p),nativeBounds=bounds(p);assert(colors<=(file==='ui_zonemap_meadow.png'?32:16),file+' palette');for(let i=3;i<p.rgba.length;i+=4)assert(p.rgba[i]===0||p.rgba[i]===255,file+' alpha');if(file.startsWith('icon_')){const longest=Math.max(nativeBounds[2]-nativeBounds[0]+1,nativeBounds[3]-nativeBounds[1]+1);assert(longest>=18&&longest<=22,file+' medallion-center footprint');}const q=scale(p,f);writePng('art/incoming/'+file,q.width,q.height,q.rgba);native.set(file,p);assets.push({file,grid:[p.width,p.height],scale:f,output:[q.width,q.height],colors,nativeBounds});}
// Preview always illustrates all stage themes, even checkpoint symbols not yet exported.
const composed=native.get('ui_zonemap_meadow.png').clone();
for(const s of stages){const boss=!!s.boss,n=boss?32:24,[x,y]=s.point;blit(composed,medallion(boss),x-n/2,y-n/2);const sym=icon(s.theme);blit(composed,sym,x-n/2,y-n/2,n,n);}
const preview=new Pix(1000,584,'#1c3029');blit(preview,composed,12,16);blit(preview,scale(composed,2),348,16);
// A complete, unscaled asset strip below the map makes native symbols easy to inspect.
blit(preview,medallion(),26,450);blit(preview,medallion(true),82,446);for(const[i,kind]of ['survive','escort','raid','wolves','defend','slime','boss','locked','cleared'].entries()){blit(preview,icon(kind),154+i*88,448);blit(preview,scale(icon(kind),2),138+i*88,496);}
writePng('docs/art-previews/n8-zone-meadow.png',preview.width,preview.height,preview.rgba);
const manifest={date:'2026-12-05',selected:true,method:'Original built-in image_gen terrain guide; native coordinate clearings, cream route and stage-5 jelly lair; exact pixel medallions and symbols; palette quantization without dithering',assets,stages:stages.map(s=>({...s,clearRadius:12,nodeSize:s.boss?32:24,symbolDisplaySize:s.boss?32:24})),stage5Lair:{pondCenter:[250,174],moundCenter:[250,166],crownTop:[250,150],method:'Original native pixels using only the existing 32-color map palette'},preview:{file:'docs/art-previews/n8-zone-meadow.png',mapAt:[12,16],map2xAt:[348,16],stageSymbols:'Overlay only: no runtime nodes or symbols are baked into map'},guide:{file:'art/source/n8-zone-meadow-guide.png',sha256:crypto.createHash('sha256').update(fs.readFileSync('art/source/n8-zone-meadow-guide.png')).digest('hex')},limitations:[]};
fs.writeFileSync('docs/art-previews/n8-zone-meadow.json',JSON.stringify(manifest,null,2)+'\n');
console.log('N8: '+assets.length+' assets, exact native grids, binary alpha; map 32 colors, nodes/symbols <=16; 10 clear radius-12 stage positions.');
