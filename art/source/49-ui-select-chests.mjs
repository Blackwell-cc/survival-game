#!/usr/bin/env node
// N39 original code-native selection UI and five reward-chest tiers. No external artwork.
// Run from repository root: node art/source/49-ui-select-chests.mjs [explicit asset names]
// Shared lossless raster primitives follow our editable X9/native-art sources.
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

const C={ink:'#1c1725',inner:'#33283f',dark:'#241d38',empty:'#1a1526',gold:'#ffd166',goldHi:'#fff0b5',goldMid:'#e4af49',goldShade:'#b8862a',goldDeep:'#725029',wood:'#6b4426',woodHi:'#a77740',woodShade:'#493023',cream:'#fbf3e2',paper:'#dbc5a2',blue:'#65c8e2',blueHi:'#e0fbff'};
const scratch='art/.scratch/n39/';fs.mkdirSync(scratch,{recursive:true});
const hex=c=>'#'+Buffer.from(c.slice(0,3)).toString('hex'),sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
function rounded(p,d,c,cut=2){const w=p.width-d*2,h=p.height-d*2;for(let y=0;y<h;y++){const n=y<cut?cut-y:y>=h-cut?cut-(h-1-y):0;p.rect(d+n,d+y,w-n*2,1,c);}}
function sun(p,cx,cy,rx,ry,fill,stroke){p.ellipse(cx,cy,rx,ry,fill,stroke);for(let i=0;i<8;i++){const a=i*Math.PI/4,x=Math.round(cx+Math.cos(a)*(rx+2)),y=Math.round(cy+Math.sin(a)*(ry+1));p.put(x,y,stroke);}}
function pedestal(){const p=new Raster(96,32),stone=['#3c4056','#596279','#79889b','#9dabb8','#c0c9cb'];
 p.ellipse(47.5,19,45,11,C.ink);p.ellipse(47.5,18,44,10,stone[0]);p.ellipse(47.5,15,45,11,stone[1],C.ink);p.ellipse(47.5,14,44,10,stone[2]);p.ellipse(47.5,13,43,9,stone[3]);
 // Bottom bevel and discrete cut-stone seams remain attached to the stone.
 p.line(12,25,23,28,stone[0]);p.line(72,27,82,24,stone[0]);for(const[x,y]of [[17,23],[34,27],[58,27],[78,23]])p.line(x,y,x,y+2,stone[0]);
 p.ellipse(47.5,13,39,8,C.goldShade);p.ellipse(47.5,12,38,7,C.goldHi);p.ellipse(47.5,13,37,6,stone[2]);p.ellipse(47.5,12,36,5,stone[3]);p.line(21,7,38,5,stone[4]);
 sun(p,48,12,7,3,C.goldShade,C.gold);p.ellipse(46,11,3,1,C.goldHi);return p;}
function card(mode){const p=new Raster(48,24);rounded(p,0,C.ink,3);if(mode==='empty'){
 rounded(p,1,C.empty,2);for(let x=4;x<44;x++)if(x%4<2){p.put(x,1,C.goldShade);p.put(x,22,C.goldDeep);}for(let y=4;y<20;y++)if(y%4<2){p.put(1,y,C.goldShade);p.put(46,y,C.goldDeep);}for(const[ox,oy,sx,sy]of [[0,0,1,1],[47,0,-1,1],[0,23,1,-1],[47,23,-1,-1]]){for(const[x,y]of [[2,2],[3,2],[2,3]])p.put(ox+sx*x,oy+sy*y,C.gold);}return p;}
 rounded(p,1,C.woodShade,2);p.rect(3,1,42,1,C.woodHi);p.rect(1,3,1,18,C.woodHi);rounded(p,2,mode==='on'?C.gold:C.wood,1);rounded(p,3,mode==='on'?C.goldHi:C.paper,0);rounded(p,4,C.cream,0);p.rect(4,19,40,1,C.paper);p.rect(43,4,1,16,C.paper);
 for(const[ox,oy,sx,sy]of [[0,0,1,1],[47,0,-1,1],[0,23,1,-1],[47,23,-1,-1]]){const put=(x,y,c)=>p.put(ox+sx*x,oy+sy*y,c);for(let k=2;k<7;k++){put(k,2,C.gold);put(2,k,C.goldShade);}put(3,3,C.goldHi);put(6,3,C.goldShade);put(3,6,C.goldShade);if(mode==='on'){put(5,4,C.goldDeep);put(4,5,C.goldDeep);put(5,5,C.blue);put(6,5,C.blue);put(5,6,'#2885a4');put(5,4,C.blueHi);}}
 return p;}
function plus(){const p=new Raster(12,12);p.rect(4,1,4,10,C.ink);p.rect(1,4,10,4,C.ink);p.rect(5,2,2,8,C.goldShade);p.rect(2,5,8,2,C.goldShade);p.rect(5,2,1,7,C.goldHi);p.rect(2,5,7,1,C.gold);p.put(5,5,C.goldHi);return p;}
const tiers={
 common:{body:['#493023','#795034','#a4774a','#d3a36b'],metal:['#3d4250','#697383','#a6b4bf','#d8e1e4'],inside:'#2d232a'},
 good:{body:['#493023','#795034','#a4774a','#d3a36b'],metal:['#5b3928','#986735','#c89b57','#eac585'],inside:'#2d232a',cloth:['#234b36','#38744b','#73a66b']},
 rare:{body:['#17385d','#285a8e','#4c88bd','#9dc8e8'],metal:['#40526c','#8ba5bf','#d5e5ec','#ffffff'],inside:'#102d4c',gem:['#143d80','#298ee0','#a3ecff'],light:'#6ed9f0'},
 epic:{body:['#3a205b','#694293','#9966c2','#d7a2f4'],metal:['#725029','#b8862a','#ffd166','#fff0b5'],inside:'#231330',gem:['#58238b','#b45cf1','#f9dbff'],light:'#c88cff'},
 legendary:{body:['#8a421e','#c88b2b','#edbc4b','#fff0a2'],metal:['#725029','#b8862a','#ffd166','#fff0b5'],inside:'#4e2818',gem:['#7b1837','#db3f59','#ffb2a8'],light:'#fff0b5'}
};
function diamond(p,x,y,c){p.polygon([[x,y-2],[x+2,y],[x,y+3],[x-2,y]],c[1],C.ink);p.put(x,y-1,c[2]);p.put(x,y+1,c[0]);}
function chest(tier,open){const t=tiers[tier],b=t.body,m=t.metal,p=new Raster(40,40),sparkles=[];
 // Exactly shared base and hinge geometry: broad front faces left, narrow side recedes right.
 const front=[[5,21],[25,25],[25,36],[5,31]],side=[[25,25],[35,19],[35,30],[25,36]];
 if(tier==='legendary'){p.polygon([[3,20],[14,13],[36,18],[37,31],[25,38],[3,32]],'#a66a28');}
 p.polygon(front,b[1],C.ink);p.polygon(side,b[0],C.ink);p.line(6,22,23,26,b[2]);p.line(26,26,33,22,b[1]);p.line(6,30,23,34,b[0]);p.line(27,33,33,30,b[2]);
 // Main front slats and side panels use broad, hard shading clusters.
 p.line(7,26,23,29,b[0]);p.line(7,29,23,32,b[2]);p.line(29,25,29,32,b[1]);p.line(32,23,32,31,b[1]);
 if(tier==='epic'){
   // Inset angular crystal facets deliberately replace oak-like horizontal grain.
   p.polygon([[12,25],[20,27],[20,33],[12,31]],b[1]);
   p.polygon([[12,25],[16,26],[20,33],[12,31]],b[2]);
   p.line(12,25,18,27,b[3]);p.line(13,30,19,32,b[0]);
   p.polygon([[27,26],[33,22],[33,30],[27,33]],b[1]);
   p.polygon([[28,26],[33,23],[31,30],[28,32]],b[2]);
   p.line(28,26,32,24,b[3]);
 }
 if(t.cloth){p.polygon([[6,23],[24,27],[24,30],[6,26]],t.cloth[1]);p.line(7,23,23,27,t.cloth[2]);p.line(27,26,33,22,t.cloth[1],2);}
 // Two metal straps continue down the front in the same location at every tier.
 for(const x of [8,21]){p.polygon([[x,22],[x+3,23],[x+3,33],[x,32]],m[1],m[0]);p.line(x+1,23,x+1,31,m[2]);p.put(x+1,29,m[3]);}p.line(34,21,34,29,m[1]);
 if(open){
   // Hollow mouth and tipped-back lid, hinge remains at x5..35 / y21..25.
   p.polygon([[5,21],[15,15],[35,19],[25,25]],m[1],C.ink);p.polygon([[8,21],[16,17],[32,20],[25,23]],t.inside);
   p.polygon([[7,8],[17,3],[34,8],[35,18],[25,22],[7,17]],b[0],C.ink);p.polygon([[9,9],[17,5],[32,9],[32,16],[25,19],[9,15]],b[1]);p.line(9,9,17,5,b[3]);p.line(18,5,31,9,b[2]);p.line(9,15,24,19,b[0]);
   for(const x of [11,26]){p.line(x,8,x,16,m[1],2);p.line(x,8,x,15,m[2]);p.put(x,9,m[3]);}
   if(t.cloth)p.line(15,7,15,16,t.cloth[1],2);
   if(t.light){p.polygon([[9,21],[16,17],[31,20],[25,23]],t.light);p.line(13,20,26,21,m[3]);if(tier!=='rare'){p.polygon([[14,20],[12,12],[16,16],[17,20]],t.light);p.polygon([[22,21],[24,12],[25,18],[25,22]],t.light);}}
 }else{
   p.polygon([[5,17],[8,13],[16,9],[32,13],[35,17],[25,23]],b[2],C.ink);p.polygon([[6,17],[25,22],[25,26],[5,22]],b[1],C.ink);p.polygon([[25,22],[35,17],[35,21],[25,26]],b[0],C.ink);p.line(9,14,16,10,b[3]);p.line(17,10,30,14,b[3]);p.line(7,17,24,21,b[3]);p.line(9,14,27,18,b[1]);
   for(const x of [9,22]){p.polygon([[x,15],[x+3,14],[x+4,21],[x+1,23]],m[1],m[0]);p.line(x+1,15,x+2,21,m[2]);p.put(x+1,16,m[3]);}
   if(t.cloth)p.polygon([[14,12],[17,11],[21,20],[18,20]],t.cloth[1]);
 }
 // Front lip, lock fitting and tier-defining ornament are readable in both poses.
 p.line(6,22,24,26,m[0]);p.line(6,21,24,25,m[2]);p.rect(15,24,5,6,m[0]);p.rect(16,24,3,5,m[2]);p.put(16,25,m[3]);p.rect(17,27,1,2,C.ink);
 if(t.gem)diamond(p,17,26,t.gem);
 if(tier==='epic'){p.put(16,25,'#ffffff');p.put(18,26,t.light);p.put(17,28,t.light);}
 if(tier==='legendary'){
   const cy=open?11:16;sun(p,21,cy,2,2,m[2],m[3]);for(const[x,y]of [[9,25],[22,29],[30,26]])p.put(x,y,t.gem[1]);
   // A hard one-pixel warm rim, not a translucent blur.
   p.line(6,30,23,34,t.light);p.line(27,34,34,30,m[2]);
 }
 if(tier==='epic'||tier==='legendary'){const coords=tier==='epic'?[[3,12],[36,11],[33,35]]:[[3,8],[10,2],[26,2],[37,14],[3,33],[35,36]];for(const[x,y]of coords){p.put(x,y,t.light);if(tier==='legendary'&&y===2){p.put(x-1,y,m[2]);p.put(x+1,y,m[2]);p.put(x,y-1,m[2]);p.put(x,y+1,m[2]);}sparkles.push({x,y,radius:tier==='legendary'&&y===2?1:0});}}
 return {p,sparkles,glow:!!t.light&&(open||tier==='epic'||tier==='legendary')};
}
const definitions=[['ui_select_pedestal',96,32,8,0,()=>({p:pedestal()})],['ui_select_card',48,24,16,8,()=>({p:card('normal')})],['ui_select_card_on',48,24,16,8,()=>({p:card('on')})],['ui_select_card_empty',48,24,16,8,()=>({p:card('empty')})],['ui_plus',12,12,32,0,()=>({p:plus()})]];
for(const tier of Object.keys(tiers))for(const open of [false,true])definitions.push(['ui_chest_'+tier+'_'+(open?'open':'closed'),40,40,16,0,()=>chest(tier,open)]);
const requested=new Set(process.argv.slice(2)),manifestPath=scratch+'manifest-draft.json',assets=fs.existsSync(manifestPath)?JSON.parse(fs.readFileSync(manifestPath)):[];
for(const[name,w,h,n,slice,draw]of definitions.filter(d=>!requested.size||requested.has(d[0]))){const {p,sparkles=[],glow=false}=draw();assert.deepEqual([p.width,p.height],[w,h]);const palette=[...new Set(Array.from({length:w*h},(_,i)=>p.rgba[i*4+3]?hex(p.rgba.slice(i*4,i*4+4)):null).filter(Boolean))];assert(palette.length<=(name.includes('chest')?24:16),name+' palette '+palette.length);const file=name+'.png',path='art/incoming/'+file;write(path,scale(p,n));write(scratch+'native-'+name+'.png',p);const meta={file,path,grid:[w,h],scale:n,output:[w*n,h*n],slice:slice?{left:slice,right:slice,top:slice,bottom:slice}:null,edgeMode:name==='ui_select_card_empty'?'tile repeating dashed edge':'stretch uniform edges',colors:palette.length,colorLimit:name.includes('chest')?24:16,palette,sparkles,glow,source:'art/source/49-ui-select-chests.mjs',sha256:sha(path)};if(name.includes('chest')){meta.bodyAnchor=[5,21,35,36];meta.baseline=36;meta.facing='three-quarter left';}if(name.includes('pedestal'))meta.heroFootAnchor=[48,12];const at=assets.findIndex(a=>a.file===file);if(at<0)assets.push(meta);else assets[at]=meta;console.log(file,palette.length+'colors');}
assets.sort((a,b)=>definitions.findIndex(d=>d[0]+'.png'===a.file)-definitions.findIndex(d=>d[0]+'.png'===b.file));fs.writeFileSync(manifestPath,JSON.stringify(assets,null,2)+'\n');
