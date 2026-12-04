#!/usr/bin/env node
// N15: our original Wolf Alpha pose guides -> shared-palette native pixel art.
// Run from repo root: node art/source/24-wolf-alpha.mjs
import fs from 'node:fs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const code=fs.readFileSync('tools/pixelate.mjs','utf8').replace(/main\(\); \/\/ last[^\n]*/,'export {readPng,writePng,solidBounds};');
const{readPng,writePng,solidBounds}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const get=(p,x,y)=>p.rgba.slice((y*p.width+x)*4,(y*p.width+x)*4+4);
function put(p,x,y,c){assert(Number.isInteger(x)&&Number.isInteger(y));assert(x>=0&&y>=0&&x<p.width&&y<p.height,`pixel ${x},${y} in ${p.width}x${p.height}`);p.rgba.set(c,(y*p.width+x)*4);}
function canvas(w,h,c=[0,0,0,0]){const p={width:w,height:h,rgba:new Uint8Array(w*h*4)};for(let i=0;i<w*h;i++)p.rgba.set(c,i*4);return p;}
const rgba=hex=>[...hex.match(/../g).map(x=>parseInt(x,16)),255];
const palette=[
 // All 11 original N3 wolf colors, followed by extra boss material steps.
 '2c3b4a','43576c','6d849a','99a9b8','c0c6c8','e7dbbf','bcb49d','f8edcf','26323d','e1b95a','8c7a89',
 '53667c','7c8b9d','abb6c2','d9ded9','928b7b','a16c2d','ffd46c','155962','208a8c','53c9bd','b6f4d8','f0c5a0','321f35',
].map(rgba),ink=palette[0],cache=new Map();
function nearest(r,g,b){const key=(r<<16)|(g<<8)|b;if(cache.has(key))return cache.get(key);let best=0,score=Infinity;for(let i=0;i<palette.length;i++){const c=palette[i],d=(r-c[0])**2+(g-c[1])**2+(b-c[2])**2;if(d<score){score=d;best=i;}}cache.set(key,best);return best;}
function crop(p,x,y,w,h){const o=canvas(w,h);for(let j=0;j<h;j++)for(let i=0;i<w;i++)put(o,i,j,get(p,x+i,y+j));return o;}
function scale(p,n){const o=canvas(p.width*n,p.height*n);for(let y=0;y<o.height;y++)for(let x=0;x<o.width;x++)put(o,x,y,get(p,Math.floor(x/n),Math.floor(y/n)));return o;}
function paste(dst,src,x,y){for(let j=0;j<src.height;j++)for(let i=0;i<src.width;i++){const c=get(src,i,j);if(c[3])put(dst,x+i,y+j,c);}}
function bounds(p){const b=solidBounds(p);return{x:b.x,y:b.y,w:b.w,h:b.h,bottom:b.y+b.h-1};}
function line(p,x0,y0,x1,y1,c,width=1){let dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1,e=dx+dy;for(;;){for(let y=0;y<width;y++)for(let x=0;x<width;x++)put(p,x0+x,y0+y,c);if(x0===x1&&y0===y1)break;const q=e*2;if(q>=dy){e+=dy;x0+=sx;}if(q<=dx){e+=dx;y0+=sy;}}}
// Shared camera lattice, not a different fit-to-frame scale for each pose.
// Normalize the guides' canvas dimensions only (one is 1568x1003), then use
// identical x/y sampling steps so the head/mane stay the same scale throughout.
const scaleX=150/1452,scaleY=110/925;
function nativeGuide(file){
 const p=readPng(file);for(let i=0;i<p.rgba.length;i+=4){p.rgba[i+3]=p.rgba[i+3]>=200?255:0;if(!p.rgba[i+3])p.rgba.fill(0,i,i+3);}
 const b=solidBounds(p);assert(b);const w=Math.min(150,Math.round(b.w*1536/p.width*scaleX)),h=Math.round(b.h*1024/p.height*scaleY),small=canvas(w,h);
 // Area-majority of palette materials; no averaging alpha, AA or dithering.
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const x0=Math.floor(b.x+x*b.w/w),x1=Math.ceil(b.x+(x+1)*b.w/w),y0=Math.floor(b.y+y*b.h/h),y1=Math.ceil(b.y+(y+1)*b.h/h),votes=new Uint32Array(24);let opaque=0;
  for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){const k=(j*p.width+i)*4;if(p.rgba[k+3]){opaque++;votes[nearest(p.rgba[k],p.rgba[k+1],p.rgba[k+2])]++;}}
  if(opaque<(x1-x0)*(y1-y0)*.28)continue;let winner=0;for(let k=1;k<24;k++)if(votes[k]>votes[winner])winner=k;put(small,x,y,palette[winner]);
 }
 // Re-ink the exterior in the exact N3 slate tone, retaining internal fur lines.
 const original=small.rgba.slice();for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(original[(y*w+x)*4+3]){if([[x-1,y],[x+1,y],[x,y-1],[x,y+1]].some(([u,v])=>u<0||v<0||u>=w||v>=h||!original[(v*w+u)*4+3]))put(small,x,y,ink);}
 const b2=bounds(small),trim=crop(small,b2.x,b2.y,b2.w,b2.h),out=canvas(160,160);paste(out,trim,Math.floor((160-trim.width)/2),155-trim.height);return out;
}
function soundArcs(p){
 // Three small clear waves directed above/right of the skyward muzzle.
 for(const[r,c]of[[10,palette[21]],[17,palette[14]],[24,palette[20]]]){
  let previous;for(let a=-65;a<=-18;a+=3){const t=a*Math.PI/180,q=[Math.round(126+r*Math.cos(t)),Math.round(46+r*Math.sin(t))];if(previous)line(p,...previous,...q,c);previous=q;}
 }
}
function contacts(p){const groups=[];for(let x=0;x<160;x++)if(get(p,x,154)[3]){const last=groups.at(-1);if(last&&last[1]===x-1)last[1]=x;else groups.push([x,x]);}return groups;}
const frames=['move-0','move-1','howl-0','howl-1'].map(k=>nativeGuide('art/source/n15-guides/'+k+'.png'));
const anatomyBounds=frames.map(bounds);
// Reassert the tiny pale scar at native resolution: majority sampling should
// never turn this identity mark into a normal fur highlight. No red or wound.
const scars=[[[126,85],[129,81]],[[130,85],[133,81]],[[117,130],[121,126]],[[114,52],[112,48]]];
for(let f=0;f<4;f++)line(frames[f],...scars[f][0],...scars[f][1],palette[22]);
// Flatten only the planted near forepaw's contact, without copying a leg between
// poses. Existing pad/claw texture above stays intact. Other paws may be lifted.
const soles=[[138,149],[91,107],[94,104],[95,104]];
for(let f=0;f<4;f++)for(let x=soles[f][0];x<=soles[f][1];x++){assert(get(frames[f],x,153)[3]||get(frames[f],x,152)[3],'sole belongs to the existing paw');put(frames[f],x,154,ink);}
soundArcs(frames[3]);
const sets=[['boss_wolf_alpha_move_2f',frames.slice(0,2)],['boss_wolf_alpha_howl_2f',frames.slice(2,4)]],assets=[];
for(const[name,poses]of sets){
 const p=canvas(320,160),colors=new Set(),info=poses.map((q,i)=>{const b=bounds(q);assert.equal(b.bottom,154);assert(b.x>0&&b.y>0&&b.x+b.w<160);paste(p,q,i*160,0);return b;});
 for(let i=0;i<p.rgba.length;i+=4){assert([0,255].includes(p.rgba[i+3]));if(p.rgba[i+3])colors.add(p.rgba.slice(i,i+3).join(','));}assert(colors.size<=24);assert(!Buffer.from(poses[0].rgba).equals(Buffer.from(poses[1].rgba)));
 const start=name.includes('_move_')?0:2;
 writePng('art/incoming/'+name+'.png',320,160,p.rgba);assets.push({file:name+'.png',size:[320,160],cell:160,frames:info,colors:colors.size,baseline:154,groundContacts:poses.map(contacts),plantedForepaws:poses.map((_,i)=>({x:soles[start+i],row:154,flatContactPixels:soles[start+i][1]-soles[start+i][0]+1})),bodyBounds:poses.map((_,i)=>anatomyBounds[start+i]),scarStrokes:poses.map((_,i)=>scars[start+i]),earNotchReviewAreas:poses.map((_,i)=>[[118,61,7,10],[122,60,7,11],[110,107,8,10],[99,45,9,10]][start+i])});
}
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),refs=['art/incoming/mon_wolf_move_2f.png','art/incoming/boss_bandit_chief_move_2f.png'];
fs.mkdirSync('docs/art-previews',{recursive:true});fs.writeFileSync('docs/art-previews/n15-wolf-alpha.json',JSON.stringify({date:'2026-12-05',task:'N15',method:'Original built-in image_gen pose guides, fixed shared N3-family 24-color palette, area-majority native pixel sampling, slate contour ink and native sound arcs',palette:palette.map(c=>'#'+Buffer.from(c.slice(0,3)).toString('hex')),references:refs.map(file=>({file,sha256:sha(fs.readFileSync(file))})),assets},null,2)+'\n');
const letters={A:'010101111101101',B:'110101110101110',C:'111100100100111',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'111100101101111',H:'101101111101101',I:'111010010010111',K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'101111111111101',O:'010101101101010',P:'110101110100100',R:'110101110101101',S:'111100111001111',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',Y:'101101010010010','0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','8':'111101111101111','/':'001001010100100'};
const bg=rgba('34483f'),fg=rgba('ecebd9');
function label(p,s,x,y,n=3){for(const ch of s){const a=letters[ch];if(a)for(let j=0;j<5;j++)for(let i=0;i<3;i++)if(a[j*3+i]==='1')for(let yy=0;yy<n;yy++)for(let xx=0;xx<n;xx++)put(p,x+i*n+xx,y+j*n+yy,fg);x+=4*n;}}
const wolf=readPng(refs[0]),chief=readPng(refs[1]),wolf0=crop(wolf,0,0,64,64),chief0=crop(chief,0,0,160,160),preview=canvas(1800,1220,bg);
label(preview,'N15 / WOLF ALPHA / NATIVE 160 / SAME SCALE 3X',24,20);
for(let row=0;row<2;row++){const y=80+row*570;for(let f=0;f<2;f++){label(preview,(row?['CROUCH','HOWL']:['REACH','GATHER'])[f],24+f*480,y-22);paste(preview,scale(frames[row*2+f],3),24+f*480,y);}paste(preview,scale(chief0,3),1020,y);paste(preview,scale(wolf0,3),1540,y+(154-58)*3);label(preview,'BANDIT CHIEF',1020,y-22);label(preview,'N3 WOLF',1540,y-22);for(let x=24;x<1776;x++)if(x%8<4)put(preview,x,y+155*3,rgba('829b7a'));label(preview,'BASELINE 154 / SAME GROUND',24,y+496);}
writePng('docs/art-previews/n15-wolf-alpha.png',preview.width,preview.height,preview.rgba);
function gif(file,poses){const colors=[],ids=new Map();for(const p of poses)for(let i=0;i<p.rgba.length;i+=4){const k=p.rgba.slice(i,i+3).join(',');if(!ids.has(k)){ids.set(k,colors.length);colors.push(p.rgba.slice(i,i+3));}}const bits=Math.max(2,Math.ceil(Math.log2(colors.length))),table=Buffer.alloc((1<<bits)*3);assert(bits<=8);colors.forEach((c,i)=>table.set(c,i*3));const screen=Buffer.alloc(7);screen.writeUInt16LE(poses[0].width,0);screen.writeUInt16LE(poses[0].height,2);screen[4]=0xf0|(bits-1);const chunks=[Buffer.from('GIF89a'),screen,table,Buffer.from([33,255,11]),Buffer.from('NETSCAPE2.0'),Buffer.from([3,1,0,0,0])];for(const p of poses){chunks.push(Buffer.from([33,249,4,4,25,0,0,0]));const d=Buffer.alloc(10);d[0]=44;d.writeUInt16LE(p.width,5);d.writeUInt16LE(p.height,7);chunks.push(d,Buffer.from([bits]));const clear=1<<bits,end=clear+1,width=bits+1,max=clear-4,bytes=[];let pending=0,used=0,count=0;const emit=c=>{pending|=c<<used;used+=width;while(used>=8){bytes.push(pending&255);pending>>>=8;used-=8;}};emit(clear);for(let i=0;i<p.rgba.length;i+=4){if(count===max){emit(clear);count=0;}emit(ids.get(p.rgba.slice(i,i+3).join(',')));count++;}emit(end);if(used)bytes.push(pending&255);const b=Buffer.from(bytes);for(let i=0;i<b.length;i+=255){const q=b.subarray(i,i+255);chunks.push(Buffer.from([q.length]),q);}chunks.push(Buffer.from([0]));}chunks.push(Buffer.from([59]));fs.writeFileSync(file,Buffer.concat(chunks));}
const anim=[0,1,2,3].map(i=>{const p=canvas(1100,620,bg);label(p,'MOVE / REACH AND GATHER',24,24);label(p,'HOWL / CROUCH AND CALL',568,24);paste(p,scale(frames[i%2],3),24,90);paste(p,scale(frames[2+Math.floor(i/2)],3),568,90);for(let x=24;x<1076;x++)if(x%8<4)put(p,x,90+155*3,rgba('829b7a'));label(p,'NATIVE 160 / BASELINE 154',24,590);return p;});gif('docs/art-previews/n15-wolf-alpha.gif',anim);
console.log(JSON.stringify(assets,null,2));
