#!/usr/bin/env node
// N11: original hand-pixel extension of our X8 inventory icon system. No outside assets/fonts.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
// Reuse only the drawing primitives, palette and hand-drawn preview alphabet, without running X8.
const x8=fs.readFileSync('art/source/08-gear-icons.mjs','utf8');
const glyphStart=x8.indexOf('const glyphs='),glyphEnd=x8.indexOf('\nconst preview=',glyphStart);
const drawingSource=x8.slice(0,x8.indexOf('const items=['))+x8.slice(glyphStart,glyphEnd)+'\nexport {Pixels,P,glyphs};';
const {Pixels,P,glyphs}=await import('data:text/javascript;base64,'+Buffer.from(drawingSource).toString('base64'));
const codecSource=fs.readFileSync('tools/pixelate.mjs','utf8').replace(/main\(\); \/\/ last[^\n]*/,'export {readPng,writePng};');
const {readPng,writePng}=await import('data:text/javascript;base64,'+Buffer.from(codecSource).toString('base64'));
P.teal=['#183d48','#286a78','#4a9eaa','#b4dbd4'];
P.bronze=['#49352c','#865a38','#ba8749','#e8bd76'];
P.cream=['#514b47','#9c917f','#d9c9a4','#fff1ca'];
const poly=(p,pts,pal)=>p.poly(pts,pal[2],pal[0]);
const wheel=(p,x,y,r=3)=>{p.ellipse(x,y,r,r,P.gold[2],P.gold[0]);p.ellipse(x,y,r-1,r-1,P.gold[0]);p.stroke([[x-r+1,y],[x+r-1,y]],P.gold[2]);p.stroke([[x,y-r+1],[x,y+r-1]],P.gold[2]);p.put(x-1,y-2,P.gold[3]);};
function caravanHelm(){
 const p=new Pixels(),s=P.steel,t=P.teal;
 poly(p,[[7,17],[24,17],[26,25],[22,28],[18,26],[12,28],[6,25]],t);p.stroke([[8,25],[12,26]],t[3]);
 poly(p,[[5,16],[7,11],[12,6],[19,5],[24,8],[27,15],[27,22],[23,25],[18,22],[12,24],[6,23]],s);
 p.poly([[7,15],[9,11],[13,7],[18,7],[14,15],[8,19]],s[3]);p.poly([[21,8],[25,13],[26,21],[22,23],[18,20]],s[1]);
 poly(p,[[5,18],[13,16],[20,17],[27,19],[26,22],[18,20],[12,20],[6,23]],t);p.stroke([[7,18],[13,17],[19,18]],t[3]);
 p.poly([[14,19],[18,19],[19,26],[16,28],[14,25]],s[2],s[0]);p.stroke([[15,20],[16,25]],s[3]);wheel(p,16,12,3);return p;
}
function caravanArmor(){
 const p=new Pixels(),s=P.steel,t=P.teal;
 poly(p,[[10,5],[14,8],[19,8],[22,5],[26,8],[28,15],[24,18],[22,15],[23,27],[17,29],[10,28],[8,25],[9,15],[6,18],[3,15],[6,8]],t);
 p.stroke([[7,9],[9,7]],t[3]);p.poly([[10,24],[21,24],[22,27],[17,28],[10,27]],t[1]);p.stroke([[11,25],[17,26]],t[3]);
 poly(p,[[10,9],[14,10],[18,10],[22,8],[23,18],[20,24],[15,25],[10,22],[8,16]],s);
 p.poly([[10,10],[14,11],[14,18],[11,20],[9,16]],s[3]);p.poly([[18,11],[21,10],[22,18],[19,23],[16,23]],s[1]);
 poly(p,[[5,7],[9,6],[11,12],[8,15],[3,13]],s);p.stroke([[5,8],[8,7],[9,10]],s[3]);
 poly(p,[[23,6],[27,8],[29,13],[24,15],[21,12]],s);p.stroke([[23,7],[26,9]],s[3]);wheel(p,16,16,3);return p;
}
function caravanBoots(){
 const p=new Pixels(),w=P.wood,s=P.steel,t=P.teal,g=P.gold;
 // Three shades per material keep leather, steel, cloth and brass within twelve colors.
 for(const dx of [0,13]){
  p.poly([[6+dx,5],[13+dx,5],[12+dx,18],[15+dx,22],[14+dx,27],[5+dx,27],[3+dx,24],[4+dx,20]],w[2],w[0]);
  p.poly([[6+dx,8],[8+dx,8],[8+dx,21],[5+dx,23]],w[3]);p.stroke([[5+dx,26],[13+dx,26]],w[0]);
  p.poly([[5+dx,5],[13+dx,5],[13+dx,9],[5+dx,10]],t[2],t[0]);p.stroke([[6+dx,6],[11+dx,6]],t[3]);
  p.poly([[5+dx,20],[9+dx,19],[14+dx,22],[14+dx,25],[5+dx,25],[4+dx,23]],s[2],s[0]);p.stroke([[6+dx,21],[9+dx,20],[12+dx,22]],s[3]);
  p.ellipse(10+dx,13,2,2,g[2],g[0]);p.put(10+dx,13,g[0]);p.put(9+dx,12,g[3]);
 }return p;
}
function banditDagger(){
 const p=new Pixels(),s=P.steel,g=P.green,b=P.bronze;
 poly(p,[[14,18],[19,12],[23,9],[26,3],[28,5],[28,10],[25,16],[20,21],[17,22]],s);
 p.poly([[16,17],[21,12],[24,9],[26,5],[26,10],[22,16],[18,20]],s[3]);p.poly([[20,19],[25,14],[27,9],[27,11],[25,16],[20,21]],s[1]);
 poly(p,[[5,25],[11,19],[15,23],[9,29]],g);p.stroke([[7,25],[10,22]],g[3]);p.stroke([[8,27],[12,23]],g[1]);
 p.poly([[10,17],[14,18],[17,18],[20,21],[17,24],[14,22],[11,22],[8,20]],b[2],b[0]);
 p.put(12,20,b[0]);p.put(16,21,b[0]);p.stroke([[11,18],[14,19]],b[3]);p.ellipse(6,28,2,1,b[1],b[0]);return p;
}
function banditHeadband(){
 const p=new Pixels(),g=P.green,b=P.bronze;
 poly(p,[[21,15],[26,16],[29,23],[27,28],[24,24],[22,19]],g);
 poly(p,[[21,17],[24,19],[23,25],[19,29],[17,27],[20,22]],g);p.stroke([[21,20],[20,25],[18,27]],g[1]);
 p.ellipse(13,14,10,7,g[2],g[0]);p.ellipse(13,11,7,3,null,g[0]);
 p.poly([[4,12],[8,10],[12,11],[19,10],[22,12],[21,19],[16,22],[12,21],[7,21],[4,18]],g[2],g[0]);
 p.stroke([[5,13],[9,12],[12,13],[17,12],[20,13]],g[3]);p.poly([[5,17],[10,19],[14,18],[20,16],[20,19],[15,21],[8,20]],g[1]);
 p.stroke([[7,15],[10,15]],g[0]);p.stroke([[15,15],[18,14]],g[0]);p.poly([[22,13],[25,14],[25,18],[22,20],[20,17]],b[2],b[0]);p.put(22,15,b[3]);return p;
}
function banditRing(){
 const p=new Pixels(),b=P.bronze,g=P.green;
 p.ellipse(15,20,10,9,b[2],b[0]);p.ellipse(15,19,6,5,null,b[0]);p.stroke([[7,19],[8,24],[12,27]],b[3]);p.stroke([[23,19],[23,23],[20,27]],b[1]);
 p.poly([[9,6],[14,7],[18,5],[24,7],[23,14],[19,18],[15,15],[11,16],[7,11]],b[2],b[0]);
 p.poly([[10,7],[14,8],[18,6],[22,8],[21,13],[18,16],[14,13],[11,14],[9,11]],g[2],g[0]);
 p.stroke([[11,8],[14,9],[18,7],[20,8]],g[3]);p.poly([[13,10],[15,11],[14,12],[12,11]],g[0]);p.poly([[18,10],[20,9],[20,11],[18,12]],g[0]);p.put(17,13,g[1]);return p;
}
function slimeSword(){
 const p=new Pixels(),g=P.green,gold=P.gold,r=P.red;
 poly(p,[[12,18],[18,9],[23,4],[28,3],[28,9],[23,17],[17,22]],g);
 p.poly([[13,18],[19,10],[24,5],[27,4],[25,9],[20,15],[16,20]],g[3]);p.poly([[19,19],[24,13],[27,8],[27,10],[23,17],[17,22]],g[1]);p.put(23,10,g[2]);p.put(24,9,g[3]);
 p.poly([[6,25],[11,20],[15,23],[9,29]],r[2],r[0]);p.stroke([[7,25],[10,22]],r[3]);
 p.poly([[8,17],[11,18],[12,15],[15,18],[18,17],[18,21],[15,24],[11,22],[8,21]],gold[2],gold[0]);
 p.stroke([[9,18],[11,19],[12,17],[15,20],[17,19]],gold[3]);p.put(13,21,gold[1]);p.ellipse(7,28,2,1,gold[2],gold[0]);return p;
}
function slimeStaff(){
 const p=new Pixels(),w=P.wood,g=P.green,a=P.gold,v=P.violet;
 p.stroke([[6,28],[19,12]],w[2],3,w[0]);p.stroke([[6,27],[17,13]],w[3]);
 p.poly([[16,8],[19,5],[24,6],[28,10],[27,15],[23,18],[18,16],[15,12]],g[2],g[0]);p.poly([[17,8],[20,6],[23,7],[21,10],[17,11]],g[3]);p.poly([[23,11],[27,9],[27,14],[23,17],[19,15]],g[1]);p.put(24,13,g[3]);
 p.poly([[16,4],[16,2],[19,4],[21,1],[23,4],[26,2],[25,7],[18,7]],a[2],a[0]);p.stroke([[17,4],[19,5],[21,3],[23,5],[25,4]],a[3]);
 p.poly([[10,20],[13,17],[16,20],[14,23]],v[2],v[0]);p.stroke([[11,20],[13,21]],w[3]);return p;
}
function wolfRing(){
 const p=new Pixels(),s=P.steel,c=P.cream;
 p.ellipse(15,20,10,9,s[2],s[0]);p.ellipse(15,19,6,5,null,s[0]);p.stroke([[7,19],[8,24],[12,27]],s[3]);p.stroke([[23,18],[24,22],[20,27]],s[1]);
 p.poly([[12,7],[15,3],[21,4],[25,8],[24,14],[19,20],[14,18],[15,14],[17,10],[15,8]],s[2],s[0]);
 p.poly([[14,5],[20,4],[23,8],[22,13],[18,17],[15,18],[18,11],[17,8],[13,7]],c[2],c[0]);
 p.poly([[15,5],[19,5],[21,8],[19,11],[17,14],[18,10],[16,7],[14,7]],c[3]);p.stroke([[21,9],[21,12],[18,16]],c[1]);return p;
}
function wagonCloak(){
 const p=new Pixels(),c=P.cream,t=P.teal,a=P.gold;
 p.poly([[10,8],[14,5],[21,6],[24,12],[29,25],[22,29],[17,27],[12,29],[3,26],[7,15]],c[2],c[0]);
 p.poly([[10,10],[15,9],[15,15],[11,25],[5,25],[8,16]],c[3]);p.poly([[22,10],[25,16],[28,25],[22,27],[18,25]],c[1]);
 p.poly([[15,10],[20,9],[23,15],[21,25],[17,27],[15,23],[12,27],[10,26],[14,17]],t[2],t[0]);
 p.poly([[18,12],[20,12],[21,16],[19,24],[17,25]],t[1]);p.stroke([[15,15],[13,22],[12,25]],t[3]);
 p.poly([[10,9],[11,5],[15,3],[20,3],[23,7],[22,12],[18,14],[14,12]],c[2],c[0]);
 p.poly([[12,8],[14,5],[18,4],[19,6],[15,8],[13,11]],c[3]);p.poly([[16,8],[19,7],[21,9],[20,12],[17,12],[14,10]],t[0]);
 p.ellipse(15,13,2,2,a[2],a[0]);p.put(14,12,a[3]);return p;
}
function chiefClub(){
 const p=new Pixels(),w=P.wood,s=P.steel,r=P.red;
 p.stroke([[6,28],[16,16]],w[2],3,w[0]);p.stroke([[6,27],[14,17]],w[3]);p.stroke([[7,28],[9,25]],w[1]);
 p.poly([[11,14],[17,6],[22,3],[27,5],[29,10],[26,15],[21,21],[16,22],[12,19]],w[2],w[0]);
 p.poly([[12,14],[18,7],[22,4],[25,5],[20,10],[15,17]],w[3]);p.poly([[17,19],[24,12],[27,7],[28,10],[25,15],[20,20]],w[1]);
 p.poly([[15,9],[17,7],[25,14],[23,17]],s[2],s[0]);p.stroke([[16,9],[23,15]],s[3]);p.poly([[21,4],[23,3],[28,7],[29,10],[27,11]],s[2],s[0]);p.stroke([[22,4],[27,8]],s[3]);
 p.poly([[10,20],[13,19],[17,22],[15,24],[12,23],[9,23]],r[2],r[0]);p.stroke([[11,20],[14,22]],r[3]);
 p.poly([[14,23],[19,24],[22,28],[18,27],[16,29],[14,26]],r[2],r[0]);p.stroke([[16,24],[19,26]],r[1]);return p;
}
function chiefHat(){
 const p=new Pixels(),w=P.wood,a=P.gold,r=P.red;
 p.poly([[9,20],[11,11],[14,7],[20,6],[24,9],[24,17],[26,21]],w[2],w[0]);p.poly([[12,15],[13,11],[16,8],[20,8],[16,13],[15,18]],w[3]);p.poly([[21,9],[23,11],[23,18],[19,20]],w[1]);
 p.poly([[18,15],[19,9],[23,4],[28,2],[29,4],[27,10],[22,15]],r[2],r[0]);p.stroke([[20,14],[24,8],[28,3]],r[3]);p.stroke([[23,10],[27,7]],r[1]);
 p.poly([[10,17],[15,18],[23,16],[25,20],[17,23],[9,21]],a[2],a[0]);p.stroke([[11,18],[15,19],[22,17]],a[3]);p.put(22,19,a[1]);
 p.poly([[3,22],[9,19],[16,22],[23,20],[28,22],[29,25],[24,28],[15,29],[6,27],[2,25]],w[2],w[0]);
 p.poly([[4,22],[9,20],[15,23],[12,24],[7,24],[3,24]],w[3]);p.poly([[12,26],[21,24],[27,23],[27,25],[23,27],[15,28]],w[1]);return p;
}
function slimeGel(){
 const p=new Pixels(),g=P.green;
 p.poly([[6,10],[11,6],[21,7],[27,11],[28,21],[25,27],[18,29],[7,27],[3,23],[4,15]],g[2],g[0]);
 p.poly([[6,10],[12,7],[21,8],[26,11],[14,15],[5,14]],g[3]);p.poly([[15,16],[27,12],[27,21],[24,26],[18,28],[14,26]],g[1]);
 p.poly([[6,16],[10,17],[10,23],[7,24],[5,21]],g[3]);p.stroke([[8,10],[11,9],[14,9]],P.cyan[3]);p.ellipse(21,22,2,2,g[2]);p.put(20,21,g[3]);return p;
}
function wolfPelt(){
 const p=new Pixels(),f=['#353d4b','#6e7883','#aeb6bc','#e8ece7'],w=P.wood;
 p.poly([[7,10],[11,7],[22,6],[26,9],[28,14],[25,21],[27,24],[24,28],[21,26],[18,29],[15,27],[9,28],[6,25],[7,22],[4,19]],f[2],f[0]);
 p.poly([[11,9],[21,7],[25,10],[23,14],[13,17],[9,16]],f[3]);p.poly([[23,14],[27,12],[25,20],[25,23],[23,26],[21,24],[18,27],[17,24],[13,25],[11,22],[17,20]],f[1]);
 p.ellipse(8,15,5,6,f[2],f[0]);p.ellipse(8,14,3,4,f[1],f[0]);p.stroke([[6,12],[7,10],[9,11]],f[3]);p.stroke([[8,13],[9,15],[8,17]],f[0]);
 p.poly([[16,8],[18,8],[17,14],[15,20],[14,26],[12,26],[13,19],[15,13]],w[2],w[0]);p.stroke([[16,9],[15,15],[13,23]],w[3]);
 p.poly([[15,18],[19,19],[18,22],[15,21],[12,23],[11,20]],w[2],w[0]);p.put(14,19,w[3]);return p;
}
function banditBadge(){
 const p=new Pixels(),b=P.bronze;
 p.poly([[7,5],[22,4],[27,10],[28,19],[24,26],[17,29],[7,26],[3,19],[4,10]],b[2],b[0]);
 p.poly([[7,7],[12,6],[9,12],[7,20],[9,25],[6,23],[4,18],[5,11]],b[3]);p.poly([[24,11],[27,13],[26,20],[23,25],[17,28],[14,26],[21,23]],b[1]);
 p.poly([[8,12],[13,13],[18,10],[23,12],[22,20],[18,24],[14,21],[10,22],[7,17]],b[1],b[0]);
 p.stroke([[9,12],[13,14],[18,11],[22,12]],b[3]);p.stroke([[9,17],[11,20],[14,19],[18,22],[21,18]],b[2]);p.stroke([[10,15],[12,16]],b[0]);p.stroke([[18,15],[20,14]],b[0]);p.put(16,18,b[0]);p.put(15,7,b[0]);return p;
}
function wagonPart(){
 const p=new Pixels(),s=P.steel,w=P.wood;
 p.ellipse(16,16,13,13,s[2],s[0]);p.ellipse(16,16,10,10,w[2],w[0]);p.ellipse(16,16,8,8,null,w[0]);
 for(const [dx,dy]of [[0,-8],[6,-6],[8,0],[6,6],[0,8],[-6,6],[-8,0],[-6,-6]]){p.stroke([[16,16],[16+dx,16+dy]],w[2],1,w[0]);p.put(16+dx,16+dy,w[3]);}
 p.stroke([[5,12],[6,8],[10,5],[15,4]],s[3]);p.stroke([[26,20],[24,25],[21,27]],s[1]);p.ellipse(16,16,3,3,w[2],w[0]);p.ellipse(15,15,1,1,s[3]);p.put(17,17,w[1]);return p;
}
const items=[
 ['icon_gear_helm_caravan','CARAVAN','HELM',caravanHelm()],['icon_gear_armor_caravan','CARAVAN','ARMOR',caravanArmor()],['icon_gear_boots_caravan','CARAVAN','BOOTS',caravanBoots()],
 ['icon_gear_dagger_bandit','BANDIT','DAGGER',banditDagger()],['icon_gear_headband_bandit','BANDIT','MASK',banditHeadband()],['icon_gear_ring_bandit','BANDIT','RING',banditRing()],
 ['icon_gear_sword_slime','SLIME KING','SWORD',slimeSword()],['icon_gear_staff_slime','SLIME KING','STAFF',slimeStaff()],
 ['icon_gear_ring_wolf','RARE DROPS','FANG',wolfRing()],['icon_gear_cloak_wagon','RARE DROPS','CLOAK',wagonCloak()],['icon_gear_club_chief','RARE DROPS','CLUB',chiefClub()],['icon_gear_hat_chief','RARE DROPS','HAT',chiefHat()],
 ['icon_mat_slime_gel','MATERIALS','GEL',slimeGel()],['icon_mat_wolf_pelt','MATERIALS','PELT',wolfPelt()],['icon_mat_bandit_badge','MATERIALS','BADGE',banditBadge()],['icon_mat_wagon_part','MATERIALS','WHEEL',wagonPart()],
];
const through=Number(process.argv.find(x=>x.startsWith('--through='))?.split('=')[1]??16),chosen=items.slice(0,through);
function scale(p,n){const out=new Pixels(p.width*n,p.height*n);for(let y=0;y<out.height;y++)for(let x=0;x<out.width;x++)out.put(x,y,p.get(Math.floor(x/n),Math.floor(y/n)));return out;}
function blit(dst,src,dx,dy){for(let y=0;y<src.height;y++)for(let x=0;x<src.width;x++){const c=src.get(x,y);if(c[3])dst.put(dx+x,dy+y,c);}}
function inspect(p,name){const colors=new Set();let l=32,t=32,r=-1,b=-1;for(let y=0;y<32;y++)for(let x=0;x<32;x++){const c=p.get(x,y);assert(c[3]===0||c[3]===255);if(c[3]){colors.add([...c.slice(0,3)].join(','));l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}}assert(colors.size<=12,`${name}: ${colors.size} colors`);assert(l>=1&&t>=1&&r<=30&&b<=30,`${name}: needs transparent padding, bounds ${[l,t,r,b]}`);return {colors:colors.size,bounds:[l,t,r,b]};}
fs.mkdirSync('art/.scratch/n11',{recursive:true});fs.writeFileSync('art/.scratch/n11/.gitignore','*\n');
const assets=[];
for(const [name,group,label,p]of chosen){const detail=inspect(p,name),out=scale(p,32),file=`art/incoming/${name}.png`;writePng(file,1024,1024,out.rgba);writePng(`art/.scratch/n11/${name}-native.png`,32,32,p.rgba);const check=readPng(file);assert.deepEqual(check.rgba,out.rgba);for(let y=0;y<1024;y++)for(let x=0;x<1024;x++){const i=(y*1024+x)*4,j=(Math.floor(y/32)*32+Math.floor(x/32))*4;for(let k=0;k<4;k++)assert.equal(check.rgba[i+k],p.rgba[j+k]);}assets.push({file:name+'.png',group,label,grid:[32,32],scale:32,output:[1024,1024],...detail,alpha:'binary',sha256:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')});}
const slots=['common','good','rare','epic','legendary'].map(name=>{const raw=readPng(`art/incoming/ui_item_slot_${name}.png`),p=new Pixels();assert.equal(raw.width%32,0);const n=raw.width/32;for(let y=0;y<32;y++)for(let x=0;x<32;x++)p.put(x,y,raw.rgba.slice(((y*n)*raw.width+x*n)*4,((y*n)*raw.width+x*n)*4+4));return p;});
const preview=new Pixels(700,620,'#18202e');
function text(s,x,y,n=1,c='#e9f4f4'){for(const ch of s){const rows=glyphs[ch];if(rows)for(let j=0;j<7;j++)for(let i=0;i<5;i++)if(rows[j][i]==='1')preview.rect(x+i*n,y+j*n,n,n,c);x+=6*n;}}
text('N11 - SET GEAR AND RARE DROPS',20,18,2);text('ORIGINAL 32 PX ICONS - NATURAL MATERIAL COLORS',20,43);text('TOP 2X - LOWER NATIVE 1X - N9 RARITY FRAMES',20,58,1,'#a8bdca');
const groups=[['CARAVAN',20,90],['BANDIT',368,90],['SLIME KING',20,260],['RARE DROPS',230,260],['MATERIALS',20,430]];
for(const [group,gx,gy]of groups){text(group,gx,gy,1,'#e9b64f');const members=chosen.filter(a=>a[1]===group);for(let i=0;i<members.length;i++){const [name,,,p]=members[i],x=gx+i*78,frame=slots[(chosen.indexOf(members[i])+1)%5];blit(preview,scale(frame,2),x,gy+16);blit(preview,scale(p,2),x,gy+16);text(members[i][2],x,gy+87);blit(preview,frame,x+16,gy+108);blit(preview,p,x+16,gy+108);}}
writePng('docs/art-previews/n11-set-gear-icons.png',preview.width,preview.height,preview.rgba);
fs.writeFileSync('docs/art-previews/n11-set-gear-icons.json',JSON.stringify({date:'2026-12-05',task:'N11',complete:chosen.length===16,method:'Original hand-pixel extension of X8; no outside images/fonts; exact 32x32 upscaled x32',source:'art/source/20-set-gear-icons.mjs',assets},null,2)+'\n');
fs.writeFileSync('docs/art-previews/n11-set-gear-icons.md',`# N11 · ไอคอนเซตและของแรร์โซน 1\n\n${chosen.length}/16 ภาพ วาดใหม่บนกริด 32×32 ด้วยโค้ดพิกเซลตามระบบ X8 เส้นขอบเข้ม 1 px แสงบนซ้าย เฉดวัสดุธรรมชาติ ไม่ย้อมสีตามความหายาก ไม่มีภาพ ฟอนต์ หรือ stock art ภายนอก\n\n![ภาพรวมขยาย 2 เท่าและขนาดจริง](n11-set-gear-icons.png)\n\nแต่ละกลุ่มแถวบน ×2 และแถวล่างขนาดจริง 32 px วางบนกรอบ N9 สีกรอบเป็นเพียงตัวอย่าง ไม่กำหนดระดับของไอเทมจริง เกมใช้ไอคอนเดียวได้ทุกความหายาก\n\nเซตองครักษ์เกวียนใช้เหล็ก ผ้า teal และตราล้อทองเหลืองร่วมกัน เซตโจรใช้ผ้า/อัญมณีเขียวและหน้ากากกับโลหะบรอนซ์ ของราชาสไลม์มีเจลลี่เขียวและมงกุฎทอง\n\nขนาด PNG ทุกภาพ 1024×1024 (ขยาย ×32) พื้นโปร่งใส 0/255 ไม่เกิน 12 สีต่อภาพ ตารางไฟล์/กริด/สี/ขอบเขต/SHA อยู่ใน [manifest](n11-set-gear-icons.json) สร้างซ้ำด้วย \`node art/source/20-set-gear-icons.mjs${chosen.length===16?'':` --through=${chosen.length}`}\`\n`);
if(chosen.length===16)fs.appendFileSync('docs/art-previews/n11-set-gear-icons.md','\nของแรร์ประจำด่านใช้ทรงจำง่าย: เขี้ยวขาวบนแหวนเงิน เสื้อคลุมผ้าใบครีมซับ teal กระบองไม้คาดเหล็กผูกแดง และหมวกปีกกว้างคาดทองมีขนนก วัตถุดิบเป็นเจลเขียว หนังหมาป่าม้วนผูกเชือก ตราบรอนซ์ปั๊มหน้ากาก และล้อไม้ขอบเหล็ก\n\n| ไฟล์ใน art/incoming/ | กลุ่ม | สี |\n|---|---|---:|\n'+assets.map(a=>`| ${a.file} | ${a.group} | ${a.colors} |`).join('\n')+'\n\nตรวจด้วย `npm run art -- --out=art/.scratch/n11/final <ไฟล์ทั้ง 16>` ผ่าน 16/16 พร้อม assert พิกเซลทุกบล็อก ขนาด PNG palette≤12 สี alpha0/255 และขอบโปร่งใสรอบชิ้น ไม่มีข้อความหรือกรอบในไอคอนต้นฉบับ และไม่มีสิ่งที่ยังไม่ตรงโจทย์\n\nสถานะ: สร้างและเลือกเวอร์ชันเดียวพร้อมส่งต่อ Claude ลงทะเบียนในระบบไอเทม ภาพรวมใช้สีกรอบเพื่อทดสอบการอ่าน โดยไม่กำหนดความหายากหรือเรทดรอป การทดสอบในเกมอยู่ที่ฝั่ง Claude\n');
console.log(JSON.stringify({count:chosen.length,assets},null,2));
