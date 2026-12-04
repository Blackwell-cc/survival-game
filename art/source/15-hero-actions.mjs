#!/usr/bin/env node
// N6 action poses, original native pixel edits of the owner-approved identity sheets.
// Run from repository root: node art/source/15-hero-actions.mjs
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const color=c=>c===null?[0,0,0,0]:[...c.slice(1).match(/../g).map(v=>parseInt(v,16)),255];
class Raster{
 constructor(w,h,c=null){this.width=w;this.height=h;this.rgba=new Uint8Array(w*h*4);this.rect(0,0,w,h,c);}
 get(x,y){return this.rgba.slice((y*this.width+x)*4,(y*this.width+x)*4+4);}
 put(x,y,c){assert(Number.isInteger(x)&&Number.isInteger(y));assert(x>=0&&y>=0&&x<this.width&&y<this.height,`pixel ${x},${y} in ${this.width}x${this.height}`);this.rgba.set(typeof c==='string'||c===null?color(c):c,(y*this.width+x)*4);}
 rect(x,y,w,h,c){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)this.put(i,j,c);}
 mask(m,fill,outline=null,width=1){const has=(x,y)=>x>=0&&y>=0&&x<this.width&&y<this.height&&m[y*this.width+x];for(let y=0;y<this.height;y++)for(let x=0;x<this.width;x++)if(has(x,y)){let edge=false;if(outline)for(let d=1;d<=width;d++)if(!has(x+d,y)||!has(x-d,y)||!has(x,y+d)||!has(x,y-d))edge=true;this.put(x,y,edge?outline:typeof fill==='function'?fill(x,y):fill);}}
 ellipse(cx,cy,rx,ry,fill,outline=null,width=1){const m=new Uint8Array(this.width*this.height);for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++)if(x>=0&&y>=0&&x<this.width&&y<this.height&&((x-cx)/rx)**2+((y-cy)/ry)**2<=1)m[y*this.width+x]=1;this.mask(m,fill,outline,width);}
 polygon(points,fill,outline=null,width=1){const m=new Uint8Array(this.width*this.height);for(let y=0;y<this.height;y++)for(let x=0;x<this.width;x++){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const[xi,yi]=points[i],[xj,yj]=points[j];if((yi>y+.5)!==(yj>y+.5)&&x+.5<(xj-xi)*(y+.5-yi)/(yj-yi)+xi)inside=!inside;}if(inside)m[y*this.width+x]=1;}this.mask(m,fill,outline,width);}
 line(x0,y0,x1,y1,c,width=1){let dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1,e=dx+dy;for(;;){for(let y=0;y<width;y++)for(let x=0;x<width;x++)this.put(x0+x,y0+y,c);if(x0===x1&&y0===y1)break;const q=e*2;if(q>=dy){e+=dy;x0+=sx;}if(q<=dx){e+=dx;y0+=sy;}}}
}
function paste(dst,src,dx=0,dy=0){for(let y=0;y<src.height;y++)for(let x=0;x<src.width;x++){const c=src.get(x,y);if(c[3])dst.put(x+dx,y+dy,c);}}
function cut(p,pred){const o=new Raster(64,64);for(let y=0;y<64;y++)for(let x=0;x<64;x++)if(pred(x,y))o.put(x,y,p.get(x,y));return o;}
function warp(p,dx,dy=()=>0){const o=new Raster(64,64);for(let y=0;y<64;y++)for(let x=0;x<64;x++){const c=p.get(x,y);if(c[3])o.put(x+dx(x,y),y+dy(x,y),c);}return o;}
function scale(p,n){const o=new Raster(p.width*n,p.height*n);for(let y=0;y<o.height;y++)for(let x=0;x<o.width;x++)o.put(x,y,p.get(Math.floor(x/n),Math.floor(y/n)));return o;}
function sheet(frames){const o=new Raster(64*frames.length,64);frames.forEach((p,i)=>paste(o,p,64*i));return o;}
const crcTable=Uint32Array.from({length:256},(_,n)=>{let c=n;for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function chunk(name,data){const b=Buffer.alloc(data.length+12);b.writeUInt32BE(data.length,0);b.write(name,4);data.copy(b,8);let c=0xffffffff;for(const v of b.subarray(4,data.length+8))c=crcTable[(c^v)&255]^(c>>>8);b.writeUInt32BE((c^0xffffffff)>>>0,data.length+8);return b;}
function write(file,p){fs.mkdirSync(path.dirname(file),{recursive:true});const head=Buffer.alloc(13);head.writeUInt32BE(p.width,0);head.writeUInt32BE(p.height,4);head[8]=8;head[9]=6;const raw=Buffer.alloc((p.width*4+1)*p.height);for(let y=0;y<p.height;y++)raw.set(p.rgba.subarray(y*p.width*4,(y+1)*p.width*4),y*(p.width*4+1)+1);fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]));}
function read(file){const b=fs.readFileSync(file);let at=8,w,h;const blocks=[];while(at<b.length){const n=b.readUInt32BE(at),name=b.toString('ascii',at+4,at+8),q=b.subarray(at+8,at+8+n);if(name==='IHDR'){w=q.readUInt32BE(0);h=q.readUInt32BE(4);assert.equal(q[8],8);assert.equal(q[9],6);}if(name==='IDAT')blocks.push(q);at+=n+12;}const raw=zlib.inflateSync(Buffer.concat(blocks)),p=new Raster(w,h),stride=w*4,paeth=(a,b,c)=>{const z=a+b-c,da=Math.abs(z-a),db=Math.abs(z-b),dc=Math.abs(z-c);return da<=db&&da<=dc?a:db<=dc?b:c;};for(let y=0;y<h;y++)for(let x=0;x<stride;x++){const f=raw[y*(stride+1)],a=x>=4?p.rgba[y*stride+x-4]:0,b=y?p.rgba[(y-1)*stride+x]:0,c=y&&x>=4?p.rgba[(y-1)*stride+x-4]:0;p.rgba[y*stride+x]=(raw[y*(stride+1)+x+1]+[0,a,b,Math.floor((a+b)/2),paeth(a,b,c)][f])&255;}return p;}
function first(file){const p=read(file),o=new Raster(64,64);for(let y=0;y<64;y++)for(let x=0;x<64;x++)if(p.get(x,y)[3])o.put(x,y,p.get(x,y));return o;}
const refs={warrior:'art/incoming/hero_warrior_default_idle_2f.png',mage:'art/incoming/hero_mage_default_idle_2f.png'},idle=Object.fromEntries(Object.entries(refs).map(([k,f])=>[k,first(f)]));
const W={edge:'#391e24',red:'#941e2d',redDark:'#691d2c',redHi:'#ce313e',metal:'#a699ad',light:'#d0c7d4',dark:'#716374',white:'#fff8ed',gold:'#ffbf2d',skin:'#ffdfb9',skinShade:'#f4ae82'};
const spans={31:[17,24],32:[16,25],33:[15,26],34:[15,27],35:[14,28],36:[13,28],37:[13,28],38:[13,28],39:[13,28],40:[14,28],41:[14,28],42:[15,27],43:[16,26],44:[18,24],45:[19,24]};
const isShield=(x,y)=>spans[y]&&x>=spans[y][0]&&x<=spans[y][1],wShield=cut(idle.warrior,isShield),wHead=cut(idle.warrior,(x,y)=>y<=27&&x>=18&&x<=41);
const wBody=cut(idle.warrior,(x,y)=>y>=28&&!isShield(x,y)&&!(x>=39&&y<=41)&&!(x>=35&&y>=31&&y<=38));
function arm(p,a,b,cls){const c=cls==='warrior'?W:{edge:'#24172e',metal:'#4a3f66',light:'#695281',skin:'#aa6747',skinShade:'#794939'};p.line(...a,...b,c.edge,4);p.line(a[0]+1,a[1]+1,b[0]+1,b[1]+1,c.metal,2);p.put(a[0]+1,a[1],c.light);p.ellipse(b[0]+1,b[1]+1,2,2,c.skin,c.edge);p.put(b[0]+1,b[1],c.skinShade);}
function sword(p,grip,d){
 const n=Math.hypot(...d),u=[d[0]/n,d[1]/n],v=[-u[1],u[0]],pt=(s,t)=>[Math.round(grip[0]+u[0]*s+v[0]*t),Math.round(grip[1]+u[1]*s+v[1]*t)];
 const poly=(points,c,o)=>p.polygon(points.map(q=>pt(...q)),c,o);
 // Identical silver blade, gold guard, leather grip and pommel in each pose.
 poly([[4,-2],[19,-2],[23,0],[19,2],[4,2]],W.metal,W.edge);p.line(...pt(5,-1),...pt(20,-1),W.light);p.line(...pt(5,-2),...pt(17,-2),W.white);p.line(...pt(-3,0),...pt(3,0),W.edge,3);p.line(...pt(-2,0),...pt(2,0),W.redDark);p.line(...pt(3,-4),...pt(3,4),W.edge,2);p.line(...pt(3,-3),...pt(3,3),W.gold);p.ellipse(...pt(-3,0),1,1,W.gold,W.edge);
}
function warrior(f,hurt=false){
 const p=new Raster(64,64),lean=hurt?-3:f===1?3:f===2?2:0;
 const dx=(x,y)=>Math.round(lean*(54-y)/26),dy=(x,y)=>hurt&&x>=33&&y>=47?-3:0;
 const repair=new Raster(64,64);repair.polygon([[23,30],[31,30],[32,42],[22,43]],W.redDark,W.edge);paste(p,warp(repair,dx));paste(p,warp(wBody,dx,dy));
 const grip=hurt?[35,33]:f===0?[42,28]:f===1?[38,35]:[38,36],dir=hurt?[.7,.7]:f===0?[-.14,-.99]:f===1?[1,0]:[.84,.54];
 if(!hurt&&f===0)sword(p,grip,dir);
 let head=wHead;if(hurt){head=cut(wHead,()=>true);head.rect(29,22,2,3,W.skin);head.rect(35,22,2,3,W.skinShade);head.line(29,23,31,24,W.edge);head.line(35,24,36,23,W.edge);}
 paste(p,head,lean,hurt?0:f===0?1:0);
 arm(p,[34+lean,31],grip,'warrior');
 if(hurt||f!==0)sword(p,grip,dir);
 const shieldOffset=hurt?[8,-6]:f===0?[5,-3]:f===1?[6,-1]:[2,0];
 arm(p,[25+lean,31],[24+shieldOffset[0],36+shieldOffset[1]],'warrior');paste(p,wShield,...shieldOffset);
 if(!hurt&&f===1){for(const[a,b]of[[[45,27],[50,28]],[[50,28],[55,30]],[[55,30],[58,33]]])p.line(...a,...b,W.white,2);p.line(58,33,59,35,W.light);}
 return p;
}
const M={edge:'#24172e',robe:'#4a3f66',dark:'#352a49',robeHi:'#695281',woodDark:'#4b2b33',wood:'#794939',woodHi:'#aa6747',skinHi:'#d89269',crystal:'#9895aa',crystalHi:'#cfc6d5',blue:'#606fb6',glow:'#9de1ff',white:'#fff8ed'};
const isMStaff=(x,y)=>y>=17&&y<=21&&x>=13&&x<=18||y>=22&&y<=27&&x>=14&&x<=18||y>=28&&y<=32&&x>=15&&x<=20||y>=33&&y<=43&&x>=17&&x<=19;
const mHead=cut(idle.mage,(x,y)=>y<=20&&x>=19),mBody=cut(idle.mage,(x,y)=>y>=21&&!isMStaff(x,y)&&!(y>=22&&y<=33&&x>=38)&&!(y>=27&&y<=32&&x>=15&&x<=27));
function staff(p,grip,d,flash=false){
 const n=Math.hypot(...d),u=[d[0]/n,d[1]/n],pt=s=>[Math.round(grip[0]+u[0]*s),Math.round(grip[1]+u[1]*s)],a=pt(-15),b=pt(14),tip=pt(17);
 // Keep the long staff legible both below and above the hand, over the robe.
 p.line(...a,...b,M.edge,3);p.line(a[0]+1,a[1],b[0]+1,b[1],M.wood);p.line(...pt(-13),...pt(12),M.woodHi);p.line(...pt(-12),...pt(-8),M.skinHi);p.ellipse(...tip,2,3,flash?M.glow:M.crystal,M.edge);p.put(tip[0],tip[1]-1,flash?M.white:M.crystalHi);p.put(tip[0]+1,tip[1],flash?M.white:M.blue);p.line(b[0]-1,b[1]+1,b[0]+2,b[1]+1,M.woodDark);
 if(flash){p.line(tip[0]-4,tip[1],tip[0]-3,tip[1],M.glow);p.line(tip[0]+3,tip[1],tip[0]+4,tip[1],M.glow);p.line(tip[0],tip[1]-5,tip[0],tip[1]-4,M.white);p.line(tip[0],tip[1]+4,tip[0],tip[1]+5,M.glow);}
 return tip;
}
function mage(f,hurt=false){
 const p=new Raster(64,64),lean=hurt?-2:f===1?2:f===2?1:0,dx=(x,y)=>Math.round(lean*(54-y)/33)+(f===1&&!hurt&&y>=35&&y<=44?(x<24?-2:x>38?2:0):0);
 const repair=new Raster(64,64);repair.polygon([[21,27],[30,27],[31,40],[18,43],[16,37]],M.robe,M.edge);if(f===1&&!hurt){repair.polygon([[20,33],[24,35],[24,43],[18,46],[13,43],[14,38]],M.dark,M.edge);repair.polygon([[34,33],[40,33],[45,39],[47,43],[41,45],[36,42]],M.dark,M.edge);repair.line(40,39,44,43,M.robeHi);}paste(p,warp(repair,(x,y)=>Math.round(lean*(54-y)/33)));paste(p,warp(mBody,dx));
 let head=mHead;if(hurt){head=cut(mHead,()=>true);head.rect(29,15,2,2,M.woodHi);head.rect(35,15,2,2,M.woodHi);head.line(29,16,31,17,M.edge);head.line(34,17,36,16,M.edge);head=warp(head,(x,y)=>Math.round((20-y)*-.1));}
 paste(p,head,lean,0);
 const grip=hurt?[29,34]:f===0?[20,32]:f===1?[36,33]:[36,34],dir=hurt?[.83,-.56]:f===0?[-.28,-.96]:[.83,-.56];
 arm(p,[24+lean,29],grip,'mage');
 if(hurt)arm(p,[35+lean,30],[34,31],'mage');
 else{
  const hand=f===0?[44,28]:f===1?[45,30]:[43,31];arm(p,[36+lean,27],hand,'mage');
  if(f===0){p.ellipse(46,25,3,3,M.blue);p.ellipse(46,24,2,2,M.glow);p.put(45,23,M.white);p.put(42,24,M.glow);}
 }
 const tip=staff(p,grip,dir,!hurt&&f===1);p.ellipse(grip[0]+1,grip[1]+1,2,2,M.woodHi,M.edge);p.put(grip[0]+1,grip[1],M.skinHi);
 if(!hurt&&f===2){p.put(tip[0]+3,tip[1]-3,M.glow);p.put(tip[0]+3,tip[1]-4,M.crystalHi);p.put(tip[0]+2,tip[1]-3,M.crystalHi);}
 return p;
}
const attacks={warrior:[0,1,2].map(f=>warrior(f)),mage:[0,1,2].map(f=>mage(f))},hurts={warrior:warrior(0,true),mage:mage(0,true)};
const sets=[['hero_warrior_default_attack_3f',attacks.warrior],['hero_warrior_default_hurt_1f',[hurts.warrior]],['hero_mage_default_attack_3f',attacks.mage],['hero_mage_default_hurt_1f',[hurts.mage]]];
function bounds(p){let x0=64,y0=64,x1=-1,y1=-1;for(let y=0;y<64;y++)for(let x=0;x<64;x++)if(p.get(x,y)[3]){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}return{x:x0,y:y0,w:x1-x0+1,h:y1-y0+1,bottom:y1};}
const manifest=[];for(const[name,frames]of sets){const colors=new Set(),b=frames.map(p=>{const a=bounds(p);assert.equal(a.bottom,54);assert(a.x>0&&a.x+a.w<64&&a.y>0);for(let i=0;i<p.rgba.length;i+=4){assert([0,255].includes(p.rgba[i+3]));if(p.rgba[i+3])colors.add(p.rgba.slice(i,i+3).join(','));}return a;});assert(colors.size<=16);write('art/incoming/'+name+'.png',sheet(frames));manifest.push({file:name+'.png',size:[frames.length*64,64],cell:64,frames:b,colors:colors.size,baseline:54});}
fs.mkdirSync('docs/art-previews',{recursive:true});fs.writeFileSync('docs/art-previews/n6-hero-actions.json',JSON.stringify({date:'2026-12-05',task:'N6',method:'Original native pixel poses using exact approved head/shield/outfit pixels; no external art or fonts',references:Object.fromEntries(Object.entries(refs).map(([k,f])=>[k,{file:f,sha256:crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')}])),assets:manifest},null,2)+'\n');

const alphabet={A:'010101111101101',B:'110101110101110',C:'111100100100111',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'111100101101111',H:'101101111101101',I:'111010010010111',K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'101111111111101',O:'010101101101010',P:'110101110100100',R:'110101110101101',S:'111100111001111',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',Y:'101101010010010','0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','/':'001001010100100','-':'000000111000000'};
function label(p,s,x,y,n=2){for(const ch of s){const a=alphabet[ch];if(a)for(let j=0;j<5;j++)for(let i=0;i<3;i++)if(a[j*3+i]==='1')p.rect(x+i*n,y+j*n,n,n,'#f0edda');x+=4*n;}}
const bg='#40514b',preview=new Raster(1152,1340,bg);
for(let i=0;i<sets.length;i++){const[name,frames]=sets[i],cls=i<2?'warrior':'mage',y=60+i*320;label(preview,(cls+' / '+(i%2?'HURT':'ATTACK')+' / 64X64 / 4X').toUpperCase(),24,y-30);paste(preview,scale(idle[cls],4),24,y);frames.forEach((p,j)=>paste(preview,scale(p,4),320+j*256,y));label(preview,'APPROVED IDLE',24,y+266);if(i%2)label(preview,'RECOIL / EYES SHUT / FOOT 54',320,y+266);else['WINDUP','STRIKE','RECOVER'].forEach((s,j)=>label(preview,s,320+j*256,y+266));for(let x=24;x<1120;x++)if(x%8<4)preview.put(x,y+55*4,'#9eaa91');}
write('docs/art-previews/n6-hero-action-frames.png',preview);
function gif(file,frames,delays){const palette=[],ids=new Map();for(const p of frames)for(let i=0;i<p.rgba.length;i+=4){const k=p.rgba.slice(i,i+3).join(',');if(!ids.has(k)){ids.set(k,palette.length);palette.push(p.rgba.slice(i,i+3));}}const bits=Math.max(2,Math.ceil(Math.log2(palette.length))),table=Buffer.alloc((1<<bits)*3);assert(bits<=8);palette.forEach((c,i)=>table.set(c,i*3));const screen=Buffer.alloc(7);screen.writeUInt16LE(frames[0].width,0);screen.writeUInt16LE(frames[0].height,2);screen[4]=0xf0|(bits-1);const pieces=[Buffer.from('GIF89a'),screen,table,Buffer.from([33,255,11]),Buffer.from('NETSCAPE2.0'),Buffer.from([3,1,0,0,0])];for(let fi=0;fi<frames.length;fi++){const p=frames[fi];pieces.push(Buffer.from([33,249,4,4,delays[fi],0,0,0]));const d=Buffer.alloc(10);d[0]=44;d.writeUInt16LE(p.width,5);d.writeUInt16LE(p.height,7);pieces.push(d,Buffer.from([bits]));const clear=1<<bits,end=clear+1,width=bits+1,maxLiterals=clear-4,bytes=[];let pending=0,used=0,count=0;const emit=code=>{pending|=code<<used;used+=width;while(used>=8){bytes.push(pending&255);pending>>>=8;used-=8;}};emit(clear);for(let i=0;i<p.rgba.length;i+=4){if(count===maxLiterals){emit(clear);count=0;}emit(ids.get(p.rgba.slice(i,i+3).join(',')));count++;}emit(end);if(used)bytes.push(pending&255);const data=Buffer.from(bytes);for(let i=0;i<data.length;i+=255){const block=data.subarray(i,i+255);pieces.push(Buffer.from([block.length]),block);}pieces.push(Buffer.from([0]));}pieces.push(Buffer.from([59]));fs.writeFileSync(file,Buffer.concat(pieces));}
const sequence=cls=>[idle[cls],...attacks[cls],idle[cls],hurts[cls],idle[cls]],wa=sequence('warrior'),ma=sequence('mage');
const animated=wa.map((w,i)=>{const p=new Raster(720,410,bg);label(p,'WARRIOR',40,20,3);label(p,'MAGE',376,20,3);label(p,['IDLE','WINDUP','STRIKE','RECOVER','IDLE','HURT','IDLE'][i],280,56,2);paste(p,scale(w,5),24,80);paste(p,scale(ma[i],5),376,80);for(let x=24;x<696;x++)if(x%8<4)p.put(x,355,'#9eaa91');label(p,'NATIVE 64 / FOOT BASELINE 54',40,384);return p;});gif('docs/art-previews/n6-hero-action-frames.gif',animated,[40,18,12,18,40,26,40]);
console.log(JSON.stringify(manifest,null,2));
