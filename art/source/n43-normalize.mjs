// N43: normalize original built-in image_gen outputs; never draws asset silhouettes.
// Run from repo: node art/source/n43-normalize.mjs [--only=bare-file,...]
import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const codec=fs.readFileSync('tools/pixelate.mjs','utf8').replace(/main\(\); \/\/ last[^\n]*/,'export {readPng,writePng};');
const {readPng,writePng}=await import('data:text/javascript;base64,'+Buffer.from(codec).toString('base64'));
const x8=fs.readFileSync('art/source/08-gear-icons.mjs','utf8'),g=x8.indexOf('const glyphs='),e=x8.indexOf('\nconst preview=',g);
const {glyphs}=await import('data:text/javascript;base64,'+Buffer.from(x8.slice(0,x8.indexOf('const items=['))+x8.slice(g,e)+'\nexport {glyphs};').toString('base64'));
const F=['#293f33','#2c4436','#2f4a3a','#35503e','#3b5742','#435d48'];
const M=['#355a45','#40634b','#456d50','#4e7754','#59825a','#62895e'];
const LEAF=['#443c35','#544237','#654b3c','#785a49','#493c48','#594352','#715566'];
const ROOT=['#332d36','#473946','#5c4351','#725462'];
const WATER=['#183b3d','#20494a','#2a5550','#3d7370'];
const GLOW=['#326964','#407f7d','#548c88'];
const DIRT=['#453e34','#554b3d','#625644'];
const STONE=['#3e504a','#52615c','#69736a'];
const PROP=['#182d2b','#33283a','#483444','#5d4050','#725458','#90636b','#b08783','#0e2e35','#153d42','#245256','#306564','#3b7670','#519783','#6cb591','#35503e','#668755','#90a662','#293e48','#3a4d58','#54606b','#727b80','#949d9d','#633d4d','#91545e','#bf7470','#baaa8d','#d5c6a1','#124c65','#16788a','#23b4c4','#6fe3d6','#c3ffff'];
const DARK=['#0b2029','#0b242d','#0e2e35','#153d42','#1c454a','#245256','#2a5c5f','#306564','#3b7670','#428276','#182d2b','#222535','#33283a','#403142','#483444','#574052','#654959','#725468','#293f33','#35503e','#45634c','#536d50','#293e48','#3a4d58','#54606b','#633d4d','#754758','#91545e','#4b6161','#587578'];
const entries=[
  [1,'tile_patch_mf_moss_a.png',128,128,6,110,104,'patch',[...F,...M]],
  [2,'tile_patch_mf_moss_b.png',128,128,6,120,80,'patch',[...F,...M]],
  [3,'tile_patch_mf_leaves_a.png',128,128,6,110,104,'patch',[...F,...M,...LEAF]],
  [4,'tile_patch_mf_roots_a.png',128,128,6,120,108,'patch',[...F,...M,...ROOT]],
  [5,'tile_patch_mf_glowmoss_a.png',128,128,6,90,88,'patch',[...F,...M,...GLOW]],
  [6,'tile_patch_mf_puddle_a.png',128,128,6,118,90,'patch',[...F,...M,...WATER,...LEAF]],
  [7,'tile_road_mf_a.png',64,64,8,56,52,'road',[...F,...DIRT]],
  [8,'tile_road_mf_b.png',64,64,8,56,52,'road',[...F,...DIRT,...STONE]],
  [9,'tile_road_mf_c.png',64,64,8,56,52,'road',[...F,...DIRT,...ROOT]],
  [10,'tile_decal_mf_shrooms_tiny.png',32,32,16,20,15,'decal',[...F,...WATER,...GLOW,'#647354','#83916d']],
  [11,'tile_decal_mf_spores.png',32,32,16,20,20,'decal',GLOW],
  [12,'tile_decal_mf_twigs.png',32,32,16,24,18,'decal',[...ROOT,...LEAF]],
  [13,'tile_decal_mf_pebbles_moss.png',32,32,16,24,18,'decal',[...F,...M,...STONE]],
  [14,'prop_mf_root_arch.png',128,128,8,110,90,'prop',PROP],
  [15,'prop_mf_shelf_stump.png',64,64,16,46,42,'prop',PROP],
  [16,'prop_mf_bush_dark.png',64,64,16,46,38,'prop',PROP],
  [17,'prop_mf_glow_reeds.png',48,48,20,34,40,'prop',PROP],
  [18,'prop_mf_rocks.png',96,96,10,76,60,'prop',PROP],
  [19,'prop_mf_ruin_pillar.png',64,64,16,34,56,'prop',PROP],
  [20,'prop_mf_ruin_wall.png',96,64,10,88,48,'prop',PROP],
  [21,'prop_mf_signpost.png',64,64,16,42,50,'prop',PROP],
  [22,'prop_mf_treeline_a.png',256,128,3,240,112,'prop',DARK],
  [23,'prop_mf_treeline_b.png',256,128,3,240,112,'prop',DARK],
  [24,'tile_fx_mf_lightshaft.png',64,128,6,60,120,'fx',['#9db5a7']],
].map(([order,file,w,h,scale,tw,th,kind,palette])=>({order,file,w,h,scale,tw,th,kind,palette}));
const inputs=JSON.parse(fs.readFileSync('art/source/n43-generation-inputs.json','utf8'));
const only=process.argv.find(s=>s.startsWith('--only='))?.slice(7).split(',');
const col=h=>[...h.slice(1).match(/../g).map(x=>parseInt(x,16)),255];
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const canvas=(w,h,c=null)=>({width:w,height:h,rgba:new Uint8Array(w*h*4).map((_,i)=>c?col(c)[i%4]:0)});
function nearest(p,pal){let best=pal[0],min=Infinity;for(const c of pal){const d=(c[0]-p[0])**2+(c[1]-p[1])**2+(c[2]-p[2])**2;if(d<min){min=d;best=c;}}return best;}
function luma(c){const a=c.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return a[0]*.2126+a[1]*.7152+a[2]*.0722;}
function down(p,w,h){const n=canvas(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const sx=Math.floor((x+.5)*p.width/w),sy=Math.floor((y+.5)*p.height/h);n.rgba.set(p.rgba.subarray((sy*p.width+sx)*4,(sy*p.width+sx)*4+4),(y*w+x)*4);}return n;}
function paste(d,s,dx,dy,k=1){for(let y=0;y<s.height*k;y++)for(let x=0;x<s.width*k;x++){const i=(Math.floor(y/k)*s.width+Math.floor(x/k))*4,xx=x+dx,yy=y+dy;if(xx>=0&&yy>=0&&xx<d.width&&yy<d.height&&s.rgba[i+3])d.rgba.set(s.rgba.subarray(i,i+4),(yy*d.width+xx)*4);}}
function normalize(a,src){
 const p=readPng(src),bounds=[p.width,p.height,-1,-1];
 for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++)if(p.rgba[(y*p.width+x)*4+3]>=240){bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],y);bounds[2]=Math.max(bounds[2],x);bounds[3]=Math.max(bounds[3],y);}
 const sw=bounds[2]-bounds[0]+1,sh=bounds[3]-bounds[1]+1,ox=Math.floor((a.w-a.tw)/2),oy=a.kind==='prop'?a.h-2-a.th:Math.floor((a.h-a.th)/2),n=canvas(a.w,a.h),pal=a.palette.map(col);
 for(let y=0;y<a.th;y++)for(let x=0;x<a.tw;x++){const sx=Math.min(bounds[2],Math.floor(bounds[0]+(x+.5)*sw/a.tw)),sy=Math.min(bounds[3],Math.floor(bounds[1]+(y+.5)*sh/a.th)),i=(sy*p.width+sx)*4;if(p.rgba[i+3]<240)continue;n.rgba.set(nearest([...p.rgba.subarray(i,i+4)],pal),((oy+y)*a.w+ox+x)*4);}
 // Technical fringe colour remap only; preserve generated silhouette and all interior geometry.
 const floor=F.map(col),before=new Uint8Array(n.rgba);
 if(['patch','road'].includes(a.kind))for(let y=0;y<a.h;y++)for(let x=0;x<a.w;x++){const i=(y*a.w+x)*4;if(!before[i+3])continue;let rim=false;for(let dy=-2;dy<=2&&!rim;dy++)for(let dx=-2;dx<=2;dx++){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=a.w||yy>=a.h||!before[(yy*a.w+xx)*4+3]){rim=true;break;}}if(rim)n.rgba.set(nearest([...before.subarray(i,i+4)],floor),i);}
 // Shared road overlap colour is a small technical cleanup, preserving the generated stamp mask.
 if(a.kind==='road')for(let y=29;y<=35;y++)for(let x=24;x<=40;x++){const i=(y*a.w+x)*4;assert(n.rgba[i+3]===255);n.rgba.set(col(DIRT[0]),i);}
 return n;
}
const manifestFile='docs/art-previews/n43-stage-kit.json';
const old=fs.existsSync(manifestFile)?JSON.parse(fs.readFileSync(manifestFile,'utf8')):{assets:[]};
const records=new Map(old.assets.map(a=>[a.file,a]));
for(const a of entries){
 const file='art/incoming/'+a.file,src=inputs[a.file];
 if(src&&(!only||only.includes(a.file))){const n=normalize(a,src),up=canvas(a.w*a.scale,a.h*a.scale);paste(up,n,0,0,a.scale);writePng(file,up.width,up.height,up.rgba);}
 if(!fs.existsSync(file))continue;
 const p=readPng(file),n=down(p,a.w,a.h),colors=new Set(),bounds=[a.w,a.h,-1,-1];let opaque=0,maxL=0;const fringe=new Set();
 for(let y=0;y<a.h;y++)for(let x=0;x<a.w;x++){const i=(y*a.w+x)*4,c=[...n.rgba.subarray(i,i+4)];assert([0,255].includes(c[3]));if(!c[3])continue;const hex='#'+Buffer.from(c.slice(0,3)).toString('hex');colors.add(hex);opaque++;maxL=Math.max(maxL,luma(c));bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],y);bounds[2]=Math.max(bounds[2],x);bounds[3]=Math.max(bounds[3],y);if(['patch','road'].includes(a.kind)&&[[x-1,y],[x+1,y],[x,y-1],[x,y+1]].some(([xx,yy])=>xx<0||yy<0||xx>=a.w||yy>=a.h||!n.rgba[(yy*a.w+xx)*4+3])){fringe.add(hex);assert(F.includes(hex),a.file+' wrong fringe '+hex);}}
 assert(colors.size<=32);if(['patch','road','decal'].includes(a.kind))assert(maxL<=.33);if(a.kind==='fx')assert.equal(colors.size,1);assert.equal(p.width,a.w*a.scale);assert.equal(p.height,a.h*a.scale);
 if(a.kind==='prop')assert.equal(n.rgba[((a.h-3)*a.w+Math.floor(a.w/2))*4+3],255,a.file+' foot centre must be opaque');
 for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++){const i=(y*p.width+x)*4,j=(Math.floor(y/a.scale)*a.w+Math.floor(x/a.scale))*4;for(let c=0;c<4;c++)assert.equal(p.rgba[i+c],n.rgba[j+c]);}
 records.set(a.file,{file:a.file,order:a.order,path:file,grid:[a.w,a.h],scale:a.scale,size:[p.width,p.height],kind:a.kind,colors:colors.size,palette:[...colors].sort(),bounds,opaquePixels:opaque,maxLuminance:maxL,fringePalette:[...fringe],alpha:[0,255],sha256:hash(file),sourceSha256:src?hash(src):records.get(a.file)?.sourceSha256,sourceMode:'Original built-in image_gen per asset; nearest-neighbour, palette and binary-alpha normalization; patch/road fringe remapped to actual forest tile palette; road centre overlap colour cleanup only',sourcePrompt:'art/prompts/52-stage-environment-kit.md Part B',pipeline:records.get(a.file)?.sha256===hash(file)?records.get(a.file)?.pipeline:'pending'});
}
for(const a of entries.filter(a=>a.kind==='prop'))if(records.has(a.file))Object.assign(records.get(a.file),{feet:[Math.floor(a.w/2),a.h-3],shadow:'single flattened opaque pixel oval included; disable any extra runtime shadow'});
const assets=[...records.values()].sort((a,b)=>a.order-b.order),preview=canvas(1680,Math.max(400,Math.ceil(assets.length/3)*340),'#f6e7c1');
function text(s,x,y){for(const ch of s.toUpperCase()){const rows=glyphs[ch];if(rows)for(let yy=0;yy<7;yy++)for(let xx=0;xx<5;xx++)if(rows[yy][xx]==='1')preview.rgba.set(col('#304a3a'),((y+yy)*preview.width+x+xx)*4);x+=6;}}
text('N43 MUSHROOM FOREST  NATIVE 2X  '+(assets.length===24?'COMPLETE ':'IN PROGRESS ')+assets.length+'/24',16,14);
for(let k=0;k<assets.length;k++){const a=assets[k],n=down(readPng('art/incoming/'+a.file),...a.grid),x=(k%3)*560,y=Math.floor(k/3)*340;text(a.file,x+16,y+42);paste(preview,n,x+Math.floor((560-n.width*2)/2),y+65,2);text(a.colors+' COLORS  '+a.grid.join('X')+'  SCALE '+a.scale,x+16,y+320);}
writePng('docs/art-previews/n43-stage-kit-sheet.png',preview.width,preview.height,preview.rgba);
fs.writeFileSync(manifestFile,JSON.stringify({...old,task:'N43',date:'2026-12-05',status:assets.length===24?'art complete; owner mockup review pending':'in progress',required:24,delivered:assets.length,selected:false,integrated:false,groundLuminanceCap:.33,expGemDimLightTone:'#d77cff',expGemDimLightLuminance:luma(col('#d77cff')),forestFringePalette:F,assets},null,2)+'\n');
fs.writeFileSync('docs/art-previews/n43-stage-kit.md','# N43 — ชุดฉากป่าเห็ด\n\nกำลังผลิต '+assets.length+'/24 · built-in image_gen แยกภาพต่อชิ้นตาม prompt52 ภาคB หลัง N42 ส่งครบแล้ว · ไม่มีภาพจากเกมอื่นและไม่แตะ runtime/ทะเบียน\n\n![ชิ้นส่วนที่กริดจริง×2](n43-stage-kit-sheet.png)\n\n| ไฟล์ | กริด / ขยาย | สีทึบ |\n|---|---|---:|\n'+assets.map(a=>'| '+a.file+' | '+a.grid.join('×')+' / ×'+a.scale+' | '+a.colors+' |').join('\n')+'\n\nใช้ nearest-neighbour เข้ากริดจริง binary alpha0/255 ลดพาเลตอย่างจำกัดโดยคงรูปร่างต้นฉบับ ขอบ2pxของชิ้นพื้นใช้สีพื้นป่าจริง '+F.join(' ')+' เพื่อไม่เกิดเส้นขอบ/ฮาโล; ไม่มีเส้นขอบดำบนพื้น ทุกสีพื้นมี relative luminance≤0.33 ต่ำกว่า EXP #d77cff L=0.3608. มอสเรืองใช้จุดสีทึบหม่น ไม่ใช่แสงขาวหรืออนุภาคของดรอป. ขอบนอกเป็นพาเลตพื้นเดิมทุกพิกเซลที่ติดโปร่งใส.\n\n## กติกาวาง (จะตรวจรวมภาพจำลองเมื่อครบ24)\n\n1. ชั้นพื้นเดิม → patch → roadสองpass → decal → propเรียงfeet → lightshaft.\n2. Patch4ต่อ512×512 (ช่วง3–5),ห้ามชนไฟล์เดียวกัน,กลับภาพได้ ไม่หมุน/ไม่สเกล.\n3. Anchor1+ชิ้นเล็ก2–5ในรัศมี80px,1กลุ่มต่อ400×400,เว้นช่องโล่งระหว่างกลุ่ม≥140px.\n4. ห้ามpropในรัศมี120pxจากจุดเริ่ม,48pxจากแนวกลางถนนและลานบอส; ใช้decalแบนได้.\n5. แนวป่านอกเขตเดินซ้อน40px,วงหลังtint0.78; propมีเงาในภาพจึงห้ามสร้างเงาซ้ำ.\n6. Roadเว้นศูนย์กลาง36pxและ32pxในโค้ง,jitter±2px; วาดfringeของทุกstampก่อนแล้วเนื้อดินทั้งหมดทับ เพื่อไม่เกิดวงมอสซ้ำ.\n\nยังไม่อ้างเข้าเกมหรือplaytest · pipelineและภาพจำลองรอครบชุด\n');
console.log(JSON.stringify({delivered:assets.length,assets:assets.map(a=>({file:a.file,colors:a.colors,bounds:a.bounds,maxL:a.maxLuminance}))},null,2));
