#!/usr/bin/env node
// N14 — original native pixel portraits of the selected N1c villagers.
// Palette data lives in 23-npc-portrait-palettes.mjs (the old N1c generator was removed by N17).
// Run at repo root. --limit=6 emits the first checkpoint; omit for all eight.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const codec=fs.readFileSync('tools/pixelate.mjs','utf8').replace(/main\(\); \/\/ last[^\n]*/,'export {readPng,writePng};');
const {readPng,writePng}=await import('data:text/javascript;base64,'+Buffer.from(codec).toString('base64'));
const paletteData=fs.readFileSync('art/source/23-npc-portrait-palettes.mjs','utf8').match(/const palettes=(\{[\s\S]*?\n\});/);
assert(paletteData,'N1c palette data block');
const {palettes}=await import('data:text/javascript;base64,'+Buffer.from('export const palettes='+paletteData[1]+';').toString('base64'));
const rgba=c=>typeof c==='string'?[...c.slice(1).match(/../g).map(v=>parseInt(v,16)),255]:c;
class Pix{
 constructor(w,h,fill=null){this.width=w;this.height=h;this.rgba=new Uint8Array(w*h*4);if(fill)this.rect(0,0,w,h,fill);}
 set(x,y,c){if(x>=0&&y>=0&&x<this.width&&y<this.height)this.rgba.set(rgba(c),(y*this.width+x)*4);}
 get(x,y){return this.rgba.slice((y*this.width+x)*4,(y*this.width+x)*4+4);}
 rect(x,y,w,h,c){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)this.set(i,j,c);}
 poly(points,c,border=null){const mask=new Uint8Array(this.width*this.height);for(let y=0;y<this.height;y++)for(let x=0;x<this.width;x++){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const[a,b]=points[i],[d,e]=points[j];if((b>y+.5)!==(e>y+.5)&&x+.5<(d-a)*(y+.5-b)/(e-b)+a)inside=!inside;}if(inside)mask[y*this.width+x]=1;}const has=(x,y)=>x>=0&&y>=0&&x<this.width&&y<this.height&&mask[y*this.width+x];for(let y=0;y<this.height;y++)for(let x=0;x<this.width;x++)if(has(x,y)){const edge=!has(x-1,y)||!has(x+1,y)||!has(x,y-1)||!has(x,y+1);this.set(x,y,border&&edge?border:typeof c==='function'?c(x,y):c);}}
 line(x0,y0,x1,y1,c,w=1){let dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1,err=dx+dy;for(;;){this.rect(x0,y0,w,w,c);if(x0===x1&&y0===y1)break;const e=2*err;if(e>=dy){err+=dy;x0+=sx;}if(e<=dx){err+=dx;y0+=sy;}}}
}
const roles=['guard','apothecary','trainer','blacksmith','stylist','merchant','elder','innkeeper'];
function draw(role){const p=new Pix(48,48),c=palettes[role],r=(x,y,w,h,i)=>p.rect(x,y,w,h,c[i]),poly=(pts,i,b=0)=>p.poly(pts,c[i],b===null?null:c[b]),line=(x,y,a,b,i,w=1)=>p.line(x,y,a,b,c[i],w);
 const longHair=['apothecary','elder'].includes(role),old=['trainer','elder'].includes(role),round=role==='merchant';
 // Long hair, ponytail and bun are behind the head and shoulders.
 if(longHair){poly([[13,10],[18,5],[30,5],[36,11],[39,25],[38,44],[33,48],[11,48],[8,42],[9,24]],4);poly([[11,17],[15,12],[18,17],[16,38],[19,47],[12,47],[10,40]],5,null);line(12,23,12,40,6);line(15,29,16,43,6);}
 if(role==='stylist'){poly([[12,9],[7,10],[4,16],[5,27],[3,37],[7,45],[13,47],[16,43],[12,35],[12,27],[16,20],[17,13]],4);poly([[8,13],[11,12],[12,22],[9,29],[9,37],[12,43],[8,42],[6,36],[8,26]],5,null);line(7,17,7,25,6);line(8,31,8,39,6);r(11,11,5,3,13);r(11,11,3,1,12);}
 if(role==='innkeeper'){poly([[9,7],[12,3],[17,3],[21,7],[21,13],[17,18],[11,17],[7,13]],4);poly([[10,8],[13,5],[17,5],[19,8],[18,13],[13,15],[10,12]],5,null);line(11,8,14,6,6);line(14,6,17,7,6);}
 // Shoulders are intentionally cut by the flat bottom edge of a bust.
 poly([[19,32],[30,32],[36,35],[42,38],[46,48],[3,48],[5,41],[10,36]],8);poly([[10,37],[17,35],[22,41],[21,48],[5,48],[6,41]],9,null);poly([[34,36],[40,39],[43,48],[34,48],[30,41]],7,null);
 if(role==='blacksmith'){
  poly([[5,40],[11,36],[18,37],[19,45],[15,48],[3,48]],11);r(6,41,10,3,12);poly([[34,36],[40,38],[44,44],[42,48],[35,47]],11);r(36,41,6,3,12);
  line(37,47,43,24,0,2);line(38,46,44,24,14);poly([[37,19],[46,21],[47,24],[46,28],[40,28],[36,25]],15);line(38,20,44,22,12);r(42,26,4,1,4);
 }
 if(role==='guard'){
  r(44,11,2,37,0);r(44,12,1,36,14);poly([[44,3],[47,7],[47,11],[44,14],[41,11],[41,7]],15);r(42,7,1,4,6);r(42,13,5,2,13);
  poly([[14,36],[22,34],[31,35],[38,40],[37,48],[12,48]],8);line(15,38,15,46,9);line(16,37,17,46,9);r(24,40,3,3,13);for(const[dx,dy]of[[0,-4],[3,-3],[4,0],[3,3],[0,4],[-3,3],[-4,0],[-3,-3]])r(25+dx,41+dy,1,1,13);
  poly([[39,39],[43,39],[46,42],[44,45],[39,44]],2);r(40,40,3,1,3);
 }
 if(role==='apothecary'){
  poly([[15,36],[20,35],[30,35],[34,37],[36,48],[13,48]],11);r(17,38,14,10,12);r(17,36,3,6,11);r(29,36,3,7,11);r(18,43,12,1,10);
  // The same small blue vial from her utility belt, lifted into the portrait crop.
  r(38,37,6,8,0);r(39,38,4,6,15);r(40,38,1,4,12);r(39,35,4,3,14);r(39,35,3,1,13);poly([[36,42],[39,41],[41,44],[40,47],[36,46]],2);r(37,43,1,2,3);
 }
 if(role==='trainer'){
  poly([[7,37],[13,34],[19,37],[17,43],[8,43],[4,41]],15);line(8,37,14,36,12);poly([[33,35],[39,38],[41,43],[33,43]],15);r(35,38,3,1,12);
  poly([[8,44],[13,42],[36,46],[39,48],[17,48]],8);poly([[14,48],[12,45],[34,40],[39,42],[38,46],[31,48]],9);poly([[13,43],[18,43],[20,45],[18,47],[13,46]],2);r(14,43,3,1,3);
 }
 if(role==='stylist'){
  poly([[12,36],[19,34],[25,37],[31,34],[37,37],[36,43],[29,45],[17,43]],11);r(13,38,4,3,12);r(30,37,4,3,12);
  r(17,37,3,11,13);r(32,36,3,12,13);for(let y=39;y<48;y+=3){r(19,y,1,1,0);r(32,y,1,1,0);}r(24,44,4,4,8);
 }
 if(role==='merchant'){
  poly([[11,36],[18,34],[23,38],[21,48],[8,48]],11);poly([[29,35],[36,36],[40,48],[30,48]],7);r(23,38,6,10,8);r(25,40,2,2,13);r(25,45,2,2,13);
  poly([[37,39],[43,39],[46,43],[45,48],[34,48],[34,44]],14);r(37,41,6,2,13);r(38,43,4,1,6);poly([[34,41],[37,41],[39,44],[37,46],[34,45]],2);
 }
 if(role==='elder'){
  poly([[16,35],[21,36],[27,37],[33,35],[39,48],[10,48]],8);r(17,39,3,9,9);r(33,39,2,9,7);
  line(44,18,44,47,0,3);line(45,19,45,47,14);line(42,17,45,17,14,2);r(41,18,2,3,14);poly([[40,39],[43,38],[46,41],[45,44],[41,44]],2);r(42,40,2,1,3);
 }
 if(role==='innkeeper'){
  poly([[15,36],[21,35],[30,35],[35,38],[37,48],[12,48]],11);r(17,38,15,10,12);r(16,35,3,9,12);r(30,36,3,8,12);r(16,45,17,1,10);
  r(38,36,7,11,0);r(39,38,5,8,14);r(40,39,1,6,6);r(39,37,5,2,13);r(40,37,3,1,4);r(44,39,3,6,0);r(45,40,1,4,14);poly([[35,42],[38,41],[40,44],[38,47],[35,46]],2);r(36,43,2,1,3);
 }
 // Neck is modestly enclosed by a small linen collar.
 poly([[21,29],[29,29],[31,36],[27,39],[22,37],[19,34]],1);r(23,31,5,5,2);poly([[18,34],[23,36],[27,37],[31,34],[33,37],[28,40],[22,39]],11);r(21,36,3,1,12);
 // Three-quarter face: 26px wide including the nose, with a narrower far cheek.
 poly([[16,12],[20,9],[28,9],[33,12],[35,17],[35,22],[39,25],[37,28],[35,32],[30,35],[22,35],[17,32],[14,27],[13,20]],2);
 poly([[16,16],[20,12],[26,12],[28,17],[27,23],[23,27],[18,26],[15,22]],3,null);
 poly([[33,17],[35,20],[35,23],[38,25],[36,27],[34,28],[32,26],[32,22]],1,null);r(36,25,2,1,2);
 poly([[13,21],[16,22],[17,26],[15,29],[12,27],[11,24]],2);r(13,23,1,3,1);r(12,23,1,2,3);
 if(round){poly([[16,25],[20,25],[23,29],[30,29],[35,27],[35,32],[30,35],[22,35],[18,32]],2,null);}
 // Friendly eyes: bright catchlights and relaxed brows, no soft pixels or gradients.
 poly([[20,21],[22,20],[25,21],[25,24],[22,25],[20,23]],0,null);r(22,21,2,2,12);r(23,23,1,1,0);poly([[30,21],[32,20],[34,21],[34,24],[31,24]],0,null);r(31,21,1,1,12);
 line(20,18,24,18,old?4:0);r(19,19,1,1,old?4:0);line(30,18,33,19,old?4:0);
 line(29,30,32,30,0);r(32,29,1,1,0);r(30,31,2,1,1);if(old){r(18,27,2,1,1);r(27,14,3,1,1);r(32,27,1,1,1);}
 // Short hair follows the exact original material colors and parting direction.
 if(!longHair){poly([[13,20],[12,15],[14,9],[18,6],[26,5],[33,8],[36,13],[36,19],[32,18],[29,14],[25,17],[21,14],[17,18],[16,23],[13,24]],5);poly([[15,14],[17,10],[21,8],[27,8],[29,10],[23,10],[19,13]],6,null);r(14,18,2,5,4);}
 if(role==='guard'){
  r(13,16,3,8,0);poly([[12,17],[13,10],[17,5],[23,3],[29,4],[34,7],[37,13],[37,18],[33,20],[13,20]],5);poly([[15,12],[18,7],[24,5],[28,6],[31,9],[23,8],[18,12]],6,null);r(13,17,23,3,4);r(14,18,19,1,15);r(15,19,18,1,4);r(14,20,2,4,0);r(34,18,2,5,15);
 }
 if(longHair){poly([[12,20],[13,12],[16,7],[22,4],[29,5],[34,8],[37,14],[37,20],[34,20],[31,14],[28,17],[24,13],[20,16],[17,22],[16,33],[12,35]],5);poly([[15,12],[18,8],[23,6],[28,7],[30,9],[23,8],[19,12]],6,null);line(14,23,14,31,6);}
 if(role==='trainer'){
  poly([[17,29],[21,31],[27,32],[32,29],[35,27],[35,34],[31,39],[25,40],[20,36]],5);poly([[21,32],[26,34],[30,32],[32,32],[30,36],[25,37]],6,null);r(29,30,3,1,0);line(24,34,25,37,4);
 }
 if(role==='merchant'){
  poly([[12,16],[14,10],[19,6],[27,5],[34,9],[38,14],[37,19],[13,20]],8);poly([[16,12],[20,8],[26,7],[30,9],[33,12]],9,null);r(13,16,24,3,7);r(14,16,22,1,9);poly([[32,18],[39,18],[41,20],[39,22],[33,21]],7);r(37,19,3,1,13);
  poly([[24,29],[27,27],[30,29],[33,27],[36,28],[35,31],[31,32],[28,31],[25,32],[23,31]],4);r(25,29,2,1,5);r(32,29,2,1,5);r(29,32,3,1,0);
 }
 if(role==='elder'){
  poly([[17,29],[21,31],[26,32],[31,31],[35,28],[35,36],[32,42],[28,48],[24,48],[20,43],[18,37]],5);poly([[21,33],[24,35],[27,36],[31,33],[31,40],[27,46],[24,43],[22,39]],6,null);line(24,36,25,43,5);line(29,36,28,42,5);r(27,31,4,1,0);
 }
 // Color continues through the crop: remove only the artificial horizontal canvas-edge outline.
 for(let x=1;x<47;x++)if(p.get(x,47)[3]&&p.get(x,46)[3]&&p.get(x-1,47)[3]&&p.get(x+1,47)[3])p.set(x,47,p.get(x,46));
 // All busts cut flat at row 47; retain the dark side silhouette at their outside corners.
 return p;
}
function scale(p,f){const q=new Pix(p.width*f,p.height*f);for(let y=0;y<q.height;y++)for(let x=0;x<q.width;x++)q.set(x,y,p.get(Math.floor(x/f),Math.floor(y/f)));return q;}
function blit(dst,src,x,y){for(let j=0;j<src.height;j++)for(let i=0;i<src.width;i++){const c=src.get(i,j);if(c[3])dst.set(x+i,y+j,c);}}
function png(file){const d=readPng(file),p=new Pix(d.width,d.height);p.rgba.set(d.rgba);return p;}
const limitArg=process.argv.find(x=>x.startsWith('--limit=')),limit=limitArg?Number(limitArg.split('=')[1]):8;
const assets=[],portraits=[];
fs.mkdirSync('docs/art-previews',{recursive:true});
for(const role of roles.slice(0,limit)){const p=draw(role),file='portrait_npc_'+role+'.png',source='npc_'+role+'_idle_2f.png',colors=new Set();let minX=48,maxX=-1,minY=48,maxY=-1;for(let y=0;y<48;y++)for(let x=0;x<48;x++){const c=p.get(x,y);assert(c[3]===0||c[3]===255);if(c[3]){colors.add(c.join(','));minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}}assert(colors.size<=24);assert.equal(maxY,47,role+' bust bottom');assert(minX>0&&maxX<47&&minY>=0,role+' no side crop');const raw=scale(p,16);writePng('art/incoming/'+file,768,768,raw.rgba);assets.push({file,grid:[48,48],scale:16,output:[768,768],colors:colors.size,bounds:[minX,minY,maxX,maxY],faceWidth:26,bustCropRow:47,sourceNPC:{file:source,sha256:crypto.createHash('sha256').update(fs.readFileSync('art/incoming/'+source)).digest('hex')}});portraits.push(p);}
const preview=new Pix(860,Math.ceil(limit/2)*260+40,'#f1dfb8');
const font={A:'010101111101101',B:'110101110101110',C:'111100100100111',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'111100101101111',H:'101101111101101',I:'111010010010111',K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'101111111111101',O:'010101101101010',P:'110101110100100',R:'110101110101101',S:'111100111001111',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',Y:'101101010010010'};
function label(s,x,y){for(const ch of s.toUpperCase()){const a=font[ch];if(a)for(let j=0;j<5;j++)for(let i=0;i<3;i++)if(a[j*3+i]==='1')preview.rect(x+i*2,y+j*2,2,2,'#513a35');x+=8;}}
for(let i=0;i<limit;i++){const x=12+(i%2)*424,y=16+Math.floor(i/2)*260;preview.rect(x,y,412,252,'#b28f59');preview.rect(x+1,y+1,410,250,'#fff0cc');label(roles[i],x+18,y+15);blit(preview,scale(portraits[i],3),x+18,y+76);const raw=png('art/incoming/npc_'+roles[i]+'_idle_2f.png'),first=new Pix(64,64);for(let yy=0;yy<64;yy++)for(let xx=0;xx<64;xx++)first.set(xx,yy,raw.get(xx,yy));blit(preview,scale(first,3),x+199,y+55);}
writePng('docs/art-previews/n14-npc-portraits.png',preview.width,preview.height,preview.rgba);
fs.writeFileSync('docs/art-previews/n14-npc-portraits.json',JSON.stringify({date:'2026-12-05',task:'N14',selected:true,partial:assets.length!==8,method:'Original native-grid portrait drawing using the same N1c palette and identity; N1c generator is never executed',assets,preview:{file:'docs/art-previews/n14-npc-portraits.png',scale:3,background:'cream panel',comparison:'Each portrait beside the unchanged N1c idle frame 0 at x3'},limitations:[]},null,2)+'\n');
console.log('N14: '+assets.length+' original portraits, 48x48 exact x16, <=24 colors, 26px face, flat bust crop row47.');
