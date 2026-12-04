#!/usr/bin/env node
// N3 original native-grid monster animation. No external imagery, fonts or dependencies.
// Run from repo root: node art/source/12-mushroom-monsters.mjs
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import assert from 'node:assert/strict';

const color=c=>c===null?[0,0,0,0]:[...c.slice(1).match(/../g).map(v=>parseInt(v,16)),255];
class Raster{
  constructor(w,h,c=null){this.width=w;this.height=h;this.rgba=new Uint8Array(w*h*4);this.rect(0,0,w,h,c);}
  get(x,y){return this.rgba.slice((y*this.width+x)*4,(y*this.width+x)*4+4);}
  put(x,y,c){assert(Number.isInteger(x)&&Number.isInteger(y));if(x<0||y<0||x>=this.width||y>=this.height)return;this.rgba.set(typeof c==='string'||c===null?color(c):c,(y*this.width+x)*4);}
  rect(x,y,w,h,c){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)this.put(i,j,c);}
  mask(m,fill,outline=null,width=1){const has=(x,y)=>x>=0&&y>=0&&x<this.width&&y<this.height&&m[y*this.width+x];for(let y=0;y<this.height;y++)for(let x=0;x<this.width;x++)if(has(x,y)){let edge=false;if(outline)for(let d=1;d<=width;d++)if(!has(x+d,y)||!has(x-d,y)||!has(x,y+d)||!has(x,y-d))edge=true;this.put(x,y,edge?outline:typeof fill==='function'?fill(x,y):fill);}}
  ellipse(cx,cy,rx,ry,fill,outline=null,width=1){const m=new Uint8Array(this.width*this.height);for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++)if(x>=0&&y>=0&&x<this.width&&y<this.height&&((x-cx)/rx)**2+((y-cy)/ry)**2<=1)m[y*this.width+x]=1;this.mask(m,fill,outline,width);}
  polygon(points,fill,outline=null,width=1){const m=new Uint8Array(this.width*this.height);for(let y=0;y<this.height;y++)for(let x=0;x<this.width;x++){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const[xi,yi]=points[i],[xj,yj]=points[j];if((yi>y+.5)!==(yj>y+.5)&&x+.5<(xj-xi)*(y+.5-yi)/(yj-yi)+xi)inside=!inside;}if(inside)m[y*this.width+x]=1;}this.mask(m,fill,outline,width);}
  line(x0,y0,x1,y1,c,width=1){let dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1,e=dx+dy;for(;;){for(let y=0;y<width;y++)for(let x=0;x<width;x++)this.put(x0+x,y0+y,c);if(x0===x1&&y0===y1)break;const q=e*2;if(q>=dy){e+=dy;x0+=sx;}if(q<=dx){e+=dx;y0+=sy;}}}
}
function paste(dst,src,x,y){for(let j=0;j<src.height;j++)for(let i=0;i<src.width;i++){const c=src.get(i,j);if(c[3])dst.put(x+i,y+j,c);}}
function scale(p,n){const o=new Raster(p.width*n,p.height*n);for(let y=0;y<o.height;y++)for(let x=0;x<o.width;x++)o.put(x,y,p.get(Math.floor(x/n),Math.floor(y/n)));return o;}
function sheet(frames){const o=new Raster(frames[0].width*frames.length,frames[0].height);frames.forEach((p,i)=>paste(o,p,i*p.width,0));return o;}

const M={edge:'#672c3b',redDark:'#9f394e',red:'#cf5560',redHi:'#e27b75',cream:'#f4e1ba',light:'#fff2d0',shade:'#c5ab84',stemEdge:'#785e4d',face:'#3d3436',foot:'#8a6c58',spotShade:'#d9c58e'};
function mushroom(frame){
 const p=new Raster(48,48);
 // Grounded feet remain on row 45, while the cap bobs independently.
 if(!frame){p.ellipse(20,43,5,2,M.foot,M.stemEdge);p.ellipse(31,43,5,2,M.foot,M.stemEdge);}
 else{p.ellipse(17,43,6,2,M.foot,M.stemEdge);p.ellipse(31,42,4,2,M.foot,M.stemEdge);}
 p.polygon([[18,27],[32,27],[35,40],[31,43],[19,42],[16,38]],(x,y)=>x<24?M.light:x>31?M.shade:M.cream,M.stemEdge);
 p.line(21,29,19,36,M.cream);p.line(33,35,33,39,M.shade);
 const cap=new Raster(48,48);
 cap.polygon([[5,27],[7,21],[12,16],[20,12],[28,12],[35,15],[40,20],[43,27],[41,30],[31,32],[16,31],[7,30]],(x,y)=>y>26?M.redDark:x+y<41?M.redHi:M.red,M.edge);
 cap.ellipse(24,28,18,3,M.redDark,M.edge);
 cap.polygon([[8,24],[10,20],[14,17],[20,14],[25,14],[19,16],[14,20],[11,24]],M.redHi);
 for(const[cx,cy,rx,ry]of[[16,20,4,3],[29,17,3,2],[35,25,3,2],[9,27,2,1]]){cap.ellipse(cx,cy,rx,ry,M.spotShade);cap.ellipse(cx-1,cy-1,Math.max(1,rx-1),Math.max(1,ry-1),M.light);}
 if(!frame)paste(p,cap,0,0);else{
  // Reduce only the dome height by two rows; the underside stays in place.
  for(let y=14;y<=32;y++)for(let x=0;x<48;x++){const sy=12+Math.floor((y-14)*20/18),c=cap.get(x,Math.min(32,sy));if(c[3])p.put(x,y,c);}
 }
 // Angry but cute, looking to the right beneath the overhanging cap.
 p.line(24,33,27,34,M.face);p.line(31,34,33,33,M.face);p.rect(25,35,2,3,M.face);p.rect(31,35,2,3,M.face);
 p.put(26,35,M.light);p.put(32,35,M.light);p.line(28,39,31,39,M.stemEdge);p.put(30,38,M.stemEdge);
 return p;
}
const B={edge:'#30283f',dark:'#453e61',purple:'#63518b',light:'#8b73ad',wing:'#594778',wingHi:'#77649e',body:'#646a9d',belly:'#8c8bba',ear:'#a57eab',yellow:'#f0c95c',glint:'#fff0a4',ivory:'#fff2d0',eye:'#292738'};
function bat(frame){
 const p=new Raster(48,48);
 if(!frame){
  p.polygon([[21,25],[17,18],[12,13],[8,11],[8,18],[6,25],[12,24],[13,30],[18,29],[22,31]],(x,y)=>y<21?B.wingHi:B.wing,B.edge);
  p.polygon([[28,25],[32,18],[37,13],[41,12],[40,20],[42,26],[36,25],[35,30],[30,30],[27,31]],(x,y)=>x+y<57?B.wingHi:B.wing,B.edge);
  p.line(10,16,20,27,B.purple);p.line(38,17,29,27,B.purple);
 }else{
  p.polygon([[21,27],[15,29],[9,29],[7,33],[10,35],[11,39],[16,36],[20,38],[23,33]],(x,y)=>y<34?B.wingHi:B.wing,B.edge);
  p.polygon([[28,27],[34,29],[39,28],[42,32],[39,35],[38,39],[34,36],[30,37],[26,33]],(x,y)=>y<34?B.wingHi:B.wing,B.edge);
  p.line(10,31,21,30,B.purple);p.line(38,31,28,30,B.purple);
 }
 p.polygon([[17,26],[17,15],[20,12],[24,23]],B.purple,B.edge);p.polygon([[26,23],[29,13],[33,17],[32,27]],B.purple,B.edge);
 p.polygon([[19,22],[19,16],[21,17],[22,23]],B.ear);p.polygon([[28,23],[30,17],[31,19],[30,24]],B.ear);
 p.ellipse(25,30,9,10,(x,y)=>x<23&&y<30?B.light:x>29?B.dark:B.body,B.edge);
 p.ellipse(27,34,5,5,B.belly);
 // Offset the face towards the near (right) cheek for the shared 3/4 view.
 p.line(22,26,25,27,B.edge);p.line(29,27,32,26,B.edge);
 p.rect(23,28,3,3,B.eye);p.rect(30,28,3,3,B.eye);p.rect(24,28,2,2,B.yellow);p.rect(31,28,2,2,B.yellow);p.put(24,28,B.glint);p.put(31,28,B.glint);
 p.line(27,33,32,33,B.edge);p.put(28,34,B.ivory);p.put(31,34,B.ivory);
 p.line(21,39,23,40,B.edge);p.line(28,39,30,40,B.edge);
 return p;
}
const W={edge:'#2c3b4a',back:'#43576c',fur:'#6d849a',light:'#99a9b8',shine:'#c0c6c8',cream:'#e7dbbf',creamShade:'#bcb49d',creamHi:'#f8edcf',nose:'#26323d',eye:'#e1b95a',ear:'#8c7a89'};
function wolf(frame){
 const p=new Raster(64,64);
 p.polygon(frame?[[21,38],[14,35],[7,27],[5,30],[8,41],[17,46],[25,44]]:[[21,39],[14,37],[7,30],[5,32],[8,43],[17,47],[25,45]],(x,y)=>y<36?W.light:W.back,W.edge);
 // Far paws, then two near legs in alternating stretched / gathered poses.
 if(!frame){
  p.polygon([[25,43],[29,44],[26,54],[21,56],[19,54]],W.back,W.edge);p.polygon([[41,44],[45,44],[46,53],[51,54],[51,56],[43,56]],W.back,W.edge);
  p.polygon([[23,45],[27,46],[22,54],[17,56],[17,58],[11,58],[11,55],[17,52]],W.fur,W.edge);
  p.polygon([[40,44],[45,44],[48,53],[53,55],[53,58],[45,58],[44,55]],W.light,W.edge);
  p.rect(12,56,5,2,W.cream);p.rect(46,56,6,2,W.cream);p.line(11,58,17,58,W.edge);p.line(45,58,53,58,W.edge);
 }else{
  p.polygon([[24,44],[27,43],[31,53],[29,56],[24,56]],W.back,W.edge);p.polygon([[40,44],[45,44],[42,54],[37,56],[35,54]],W.back,W.edge);
  p.polygon([[25,44],[30,44],[33,54],[33,58],[26,58],[25,55]],W.fur,W.edge);
  p.polygon([[39,43],[43,43],[40,53],[41,56],[40,58],[34,58],[34,55]],W.light,W.edge);
  p.rect(27,56,5,2,W.cream);p.rect(35,56,5,2,W.cream);p.line(26,58,32,58,W.edge);p.line(34,58,40,58,W.edge);
 }
 p.ellipse(33,40,18,10,(x,y)=>y<35?W.back:x<29?W.fur:W.light,W.edge);
 p.polygon([[21,43],[31,47],[42,46],[46,42],[45,48],[37,51],[27,49]],W.creamShade);
 p.line(25,46,37,48,W.cream);
 // Large cheek, pointed ears, and a readable right-facing cream muzzle.
 p.polygon([[40,35],[40,23],[43,17],[47,24],[51,19],[54,27],[53,38],[47,43],[40,41]],(x,y)=>x+y<76?W.shine:x>49?W.fur:W.light,W.edge);
 p.polygon([[42,25],[43,21],[45,25]],W.ear);p.polygon([[49,26],[51,23],[52,27]],W.ear);
 p.polygon([[46,34],[53,32],[57,35],[57,39],[52,42],[46,40]],W.cream,W.edge);
 p.rect(54,34,3,3,W.nose);p.line(49,39,54,39,W.edge);
 p.line(46,29,50,30,W.edge,2);p.rect(48,31,3,2,W.eye);p.put(50,31,W.creamHi);
 p.polygon([[34,31],[39,29],[42,33],[38,35]],W.back);p.line(21,34,29,32,W.light);
 return p;
}
const Q={edge:'#3b284f',capShade:'#64365f',cap:'#963d80',pink:'#bf5795',capHi:'#dd7da8',tealDark:'#25716e',teal:'#4ebdb2',tealHi:'#9de1c8',stemEdge:'#655667',stemShade:'#b4a0a8',stem:'#e5d5bf',stemHi:'#fff0cf',gillShade:'#795272',gill:'#ad7b98',gillHi:'#d7a6b6',leafEdge:'#285950',leaf:'#418c72',leafHi:'#7ec7a4',goldDark:'#75502b',gold:'#dfac46',goldHi:'#fff0a4',eye:'#41384f',glow:'#d2fff1'};
function queenCap(cast,frame){
 const p=new Raster(160,160);
 p.polygon([[11,82],[15,67],[27,52],[47,40],[67,33],[83,32],[104,36],[126,47],[141,62],[149,79],[146,88],[129,95],[101,99],[73,98],[43,94],[20,89]],(x,y)=>y>82?Q.capShade:x+y<126?Q.capHi:y>64?Q.cap:Q.pink,Q.edge,2);
 p.polygon([[18,78],[25,63],[39,51],[58,41],[76,36],[89,37],[67,42],[46,52],[32,65],[25,79]],Q.capHi);
 p.ellipse(80,87,67,12,Q.capShade,Q.edge,2);
 p.polygon([[19,84],[45,89],[80,93],[114,91],[143,83],[138,92],[110,99],[75,100],[40,95]],Q.gillShade);
 // Broad glowing cap spots, with hard stepped colors rather than soft alpha halos.
 for(const[cx,cy,rx,ry]of[[34,67,8,5],[56,49,7,5],[87,43,6,4],[113,54,9,6],[132,73,7,5],[78,69,10,7]]){
  p.ellipse(cx,cy,rx,ry,Q.tealDark);p.ellipse(cx-1,cy-1,rx-2,ry-1,cast?Q.tealHi:Q.teal);p.ellipse(cx-2,cy-2,Math.max(1,rx-4),Math.max(1,ry-3),cast?Q.glow:Q.tealHi);
 }
 // Tiny asymmetrical leaf crown: three rounded points and no borrowed emblem.
 p.polygon([[78,31],[75,22],[82,25],[86,16],[91,24],[99,19],[100,31],[94,35],[83,35]],Q.gold,Q.goldDark);
 p.line(80,30,96,30,Q.goldHi,2);p.rect(85,22,3,4,Q.goldHi);p.put(96,24,Q.goldHi);
 if(!cast&&frame){
  const out=new Raster(160,160);for(let y=0;y<160;y++)for(let x=0;x<160;x++){const c=p.get(x,y);if(c[3])out.put(x,y+Math.round((x-80)*.035),c);}return out;
 }
 return p;
}
function queen(cast,frame){
 const p=new Raster(160,160);
 // Leafy root feet are grounded at row 154 in all four poses.
 p.ellipse(68,150,18,4,Q.stemShade,Q.stemEdge,1);p.ellipse(105,150,20,4,Q.stemShade,Q.stemEdge,1);
 p.polygon([[64,82],[103,81],[110,113],[119,143],[111,151],[97,151],[85,147],[72,153],[58,151],[56,143],[64,115]],(x,y)=>x<77?Q.stemHi:x>103?Q.stemShade:Q.stem,Q.stemEdge,2);
 p.line(70,111,65,139,Q.stemHi,2);p.line(109,128,115,143,Q.stemShade,2);
 if(!cast){
  const sway=frame?2:0;
  p.polygon([[66,116],[55,111+sway],[42,113+sway],[34,119+sway],[40,123+sway],[51,124+sway],[65,121]],Q.leaf,Q.leafEdge,2);
  p.line(40,119+sway,61,118,Q.leafHi);
  p.polygon([[105,115],[117,108-sway],[131,107-sway],[140,110-sway],[136,118-sway],[124,122],[109,121]],Q.leaf,Q.leafEdge,2);
  p.line(112,117,134,111-sway,Q.leafHi);
 }else if(frame===0){
  p.polygon([[66,119],[53,107],[41,91],[38,79],[33,73],[28,82],[31,95],[42,111],[59,126]],Q.leaf,Q.leafEdge,2);
  p.line(34,83,60,118,Q.leafHi,2);
  p.polygon([[104,115],[118,99],[128,83],[137,77],[142,86],[138,99],[124,117],[108,124]],Q.leaf,Q.leafEdge,2);
  p.line(109,117,136,87,Q.leafHi,2);
 }else{
  p.polygon([[65,116],[53,117],[43,111],[34,113],[33,122],[42,130],[56,131],[69,125]],Q.leaf,Q.leafEdge,2);
  p.line(40,120,61,122,Q.leafHi,2);
  p.polygon([[104,116],[121,115],[138,117],[149,124],[148,132],[136,136],[117,130],[106,126]],Q.leaf,Q.leafEdge,2);
  p.line(114,122,141,127,Q.leafHi,2);
 }
 // Ring of pleated gills beneath the brim, gently moving like a skirt.
 const frill=new Raster(160,160);
 for(let i=0;i<10;i++){
  const x=29+i*11,drop=8+((i+frame)%3)*2;
  frill.polygon([[x-7,90],[x+6,90],[x+8,96+drop],[x+3,101+drop],[x-4,98+drop]],i%2?Q.gill:Q.gillHi,Q.gillShade);
  frill.line(x,94,x+1,98+drop,Q.gillHi);
 }
 paste(p,frill,0,0);paste(p,queenCap(cast,frame),0,0);
 // The calm, right-facing gaze sits below the brim and stays readable.
 p.line(82,115,91,117,Q.eye,2);p.line(101,117,111,114,Q.eye,2);
 p.ellipse(88,121,3,4,cast?Q.tealHi:Q.eye);p.ellipse(106,120,3,4,cast?Q.tealHi:Q.eye);
 p.put(88,119,cast?Q.glow:Q.stemHi);p.put(106,118,cast?Q.glow:Q.stemHi);
 p.line(94,132,101,132,Q.stemEdge);p.put(102,131,Q.stemEdge);p.line(100,127,102,128,Q.stemShade);
 if(cast&&frame===1){
  // A one-frame cap-spore puff, fully inside the 160x160 cell.
  for(const[x,y,r]of[[12,52,3],[18,38,2],[30,30,2],[135,35,5],[145,43,6],[150,56,4],[152,66,2],[8,69,2],[143,25,2]]){
   p.ellipse(x,y,r,r,Q.tealDark);p.ellipse(x,y,r-1,r-1,Q.teal);p.put(x-1,y-1,Q.glow);
  }
  p.line(141,55,146,52,Q.tealHi);p.line(15,61,19,63,Q.tealHi);
 }
 return p;
}

const sets=[
 ['mon_mushroom_move_2f',[mushroom(0),mushroom(1)],45,16],
 ['mon_bat_move_2f',[bat(0),bat(1)],40,16],
 ['mon_wolf_move_2f',[wolf(0),wolf(1)],58,16],
 ['boss_mushroom_queen_move_2f',[queen(false,0),queen(false,1)],154,24],
 ['boss_mushroom_queen_cast_2f',[queen(true,0),queen(true,1)],154,24],
];

const crcTable=Uint32Array.from({length:256},(_,n)=>{let c=n;for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function chunk(name,data){const p=Buffer.alloc(data.length+12);p.writeUInt32BE(data.length,0);p.write(name,4);data.copy(p,8);let c=0xffffffff;for(const b of p.subarray(4,data.length+8))c=crcTable[(c^b)&255]^(c>>>8);p.writeUInt32BE((c^0xffffffff)>>>0,data.length+8);return p;}
function write(file,p){fs.mkdirSync(path.dirname(file),{recursive:true});const head=Buffer.alloc(13);head.writeUInt32BE(p.width,0);head.writeUInt32BE(p.height,4);head[8]=8;head[9]=6;const raw=Buffer.alloc((p.width*4+1)*p.height);for(let y=0;y<p.height;y++)raw.set(p.rgba.subarray(y*p.width*4,(y+1)*p.width*4),y*(p.width*4+1)+1);fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]));}
function read(file){
 const b=fs.readFileSync(file);let at=8,w,h,type;const blocks=[];while(at<b.length){const n=b.readUInt32BE(at),name=b.toString('ascii',at+4,at+8),q=b.subarray(at+8,at+8+n);if(name==='IHDR'){w=q.readUInt32BE(0);h=q.readUInt32BE(4);assert.equal(q[8],8);type=q[9];}if(name==='IDAT')blocks.push(q);at+=n+12;}assert.equal(type,6);
 const raw=zlib.inflateSync(Buffer.concat(blocks)),p=new Raster(w,h),stride=w*4,paeth=(a,b,c)=>{const z=a+b-c,da=Math.abs(z-a),db=Math.abs(z-b),dc=Math.abs(z-c);return da<=db&&da<=dc?a:db<=dc?b:c;};
 for(let y=0;y<h;y++)for(let x=0;x<stride;x++){const f=raw[y*(stride+1)],a=x>=4?p.rgba[y*stride+x-4]:0,b=y?p.rgba[(y-1)*stride+x]:0,c=y&&x>=4?p.rgba[(y-1)*stride+x-4]:0;p.rgba[y*stride+x]=(raw[y*(stride+1)+x+1]+[0,a,b,Math.floor((a+b)/2),paeth(a,b,c)][f])&255;}return p;
}
function bounds(p){let x0=p.width,y0=p.height,x1=-1,y1=-1;for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++)if(p.get(x,y)[3]){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}return{x:x0,y:y0,w:x1-x0+1,h:y1-y0+1,bottom:y1};}
const manifest=[];
for(const[name,frames,ground,maxColors]of sets){
 const colors=new Set(),info=[];
 for(const p of frames){const box=bounds(p);assert.equal(box.bottom,ground,name+' ground');assert(box.x>0&&box.y>0&&box.x+box.w<p.width&&box.y+box.h<p.height,name+' uncropped');info.push(box);for(let i=0;i<p.rgba.length;i+=4){assert([0,255].includes(p.rgba[i+3]));if(p.rgba[i+3])colors.add(p.rgba.subarray(i,i+4).join(','));}}
 assert(colors.size<=maxColors,name+' colors '+colors.size);
 const p=sheet(frames);write('art/incoming/'+name+'.png',p);manifest.push({file:name+'.png',size:[p.width,p.height],cell:frames[0].width,frames:info,colors:colors.size,baseline:ground});
}
fs.mkdirSync('docs/art-previews',{recursive:true});fs.writeFileSync('docs/art-previews/n3-mushroom-monsters.json',JSON.stringify({date:'2026-12-05',task:'N3',method:'Original script-authored native pixel art; no external imagery or fonts',assets:manifest},null,2)+'\n');

const bg='#1d2b26',fg='#dce7d0';
const font={A:'010101111101101',B:'110101110101110',C:'111100100100111',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'111100101101111',H:'101101111101101',I:'111010010010111',K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'101111111111101',O:'010101101101010',P:'110101110100100',Q:'010101101111011',R:'110101110101101',S:'111100111001111',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101','0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','6':'111100111101111','8':'111101111101111','/':'001001010100100'};
function label(p,s,x,y,n=3){for(const ch of s){const bits=font[ch];if(bits)for(let j=0;j<5;j++)for(let i=0;i<3;i++)if(bits[j*3+i]==='1')p.rect(x+i*n,y+j*n,n,n,fg);x+=4*n;}}
function firstCell(file,cell){const src=read(file),out=new Raster(cell,cell);for(let y=0;y<cell;y++)for(let x=0;x<cell;x++)out.put(x,y,src.get(x,y));return out;}
const king=firstCell('art/incoming/boss_slime_king_move_2f.png',160),hero=firstCell('art/incoming/hero_warrior_default_idle_2f.png',64);
const preview=new Raster(2288,2288,bg),rows=[52,300,572,916,1608];
for(let i=0;i<sets.length;i++){
 const[name,frames,ground]=sets[i],y=rows[i],title=['MUSHROOM / 48X48','BAT / 48X48','WOLF / 64X64','QUEEN MOVE / 160X160','QUEEN CAST / 160X160'][i];
 label(preview,title,24,y-24);paste(preview,scale(sheet(frames),4),24,y);
 const base=y+(ground+1)*4;for(let x=24;x<24+frames[0].width*8;x++)if(x%8<4)preview.put(x,base,'#6a8d65');
 if(i<3){paste(preview,scale(hero,4),732,y+(ground-54)*4);label(preview,'WARRIOR / 4X',724,base+8,2);}
 else{paste(preview,scale(king,4),1320,y);label(preview,'SLIME KING / 4X',1320,y-24);paste(preview,scale(hero,4),1992,y+(ground-54)*4);label(preview,'WARRIOR / 4X',1992,base+8,2);}
}
paste(preview,scale(king,4),1320,52);label(preview,'SLIME KING / 4X',1320,28);
write('docs/art-previews/n3-mushroom-forest-monsters.png',preview);

function gif(file,frames){
 const palette=[],ids=new Map();for(const p of frames)for(let i=0;i<p.rgba.length;i+=4){const k=p.rgba.subarray(i,i+3).join(',');if(!ids.has(k)){ids.set(k,palette.length);palette.push(p.rgba.slice(i,i+3));}}
 const bits=Math.max(2,Math.ceil(Math.log2(palette.length))),table=Buffer.alloc((1<<bits)*3);assert(bits<=8);palette.forEach((c,i)=>table.set(c,i*3));
 const screen=Buffer.alloc(7);screen.writeUInt16LE(frames[0].width,0);screen.writeUInt16LE(frames[0].height,2);screen[4]=0xf0|(bits-1);
 const pieces=[Buffer.from('GIF89a'),screen,table,Buffer.from([33,255,11]),Buffer.from('NETSCAPE2.0'),Buffer.from([3,1,0,0,0])];
 for(const p of frames){pieces.push(Buffer.from([33,249,4,4,30,0,0,0]));const d=Buffer.alloc(10);d[0]=44;d.writeUInt16LE(p.width,5);d.writeUInt16LE(p.height,7);pieces.push(d,Buffer.from([bits]));const clear=1<<bits,end=clear+1,width=bits+1,maxLiterals=clear-4,bytes=[];let pending=0,used=0,count=0;const emit=code=>{pending|=code<<used;used+=width;while(used>=8){bytes.push(pending&255);pending>>>=8;used-=8;}};emit(clear);for(let i=0;i<p.rgba.length;i+=4){if(count===maxLiterals){emit(clear);count=0;}emit(ids.get(p.rgba.subarray(i,i+3).join(',')));count++;}emit(end);if(used)bytes.push(pending&255);const data=Buffer.from(bytes);for(let i=0;i<data.length;i+=255){const block=data.subarray(i,i+255);pieces.push(Buffer.from([block.length]),block);}pieces.push(Buffer.from([0]));}
 pieces.push(Buffer.from([59]));fs.writeFileSync(file,Buffer.concat(pieces));
}
const animated=[0,1].map(f=>{const p=new Raster(1024,748,bg);label(p,'MUSHROOM',24,14,2);label(p,'BAT',208,14,2);label(p,'WOLF',392,14,2);label(p,'WARRIOR SCALE',716,14,2);paste(p,scale(sets[0][1][f],3),24,55);paste(p,scale(sets[1][1][f],3),208,70);paste(p,scale(sets[2][1][f],3),392,32);paste(p,scale(hero,3),716,45);label(p,'QUEEN MOVE',24,233,2);label(p,'QUEEN CAST',528,233,2);paste(p,scale(sets[3][1][f],3),24,252);paste(p,scale(sets[4][1][f],3),528,252);return p;});
gif('docs/art-previews/n3-mushroom-forest-monsters.gif',animated);
console.log(JSON.stringify(manifest,null,2));
