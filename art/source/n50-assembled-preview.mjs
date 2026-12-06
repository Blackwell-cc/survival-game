#!/usr/bin/env node
// X1 compositor only. Read canonical N50/N49 + approved N47; never generate buildings.
// node art/source/n50-assembled-preview.mjs [--camera=auto|fountain|market|homes]
//   [--final] [--views=scratch] [--output=art/.scratch/n50-assembled/custom.png]
// --final exits nonzero while ANY of the 55 assets/anchors are missing or invalid.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

const ROOT=process.cwd(),PREFIX='docs/art-previews/',OUT=PREFIX+'n50-village-assembled-gameview.png';
const JSON_OUT=PREFIX+'n50-assembled-view.json',MD_OUT=PREFIX+'n50-assembled-view.md';
const args=Object.fromEntries(process.argv.slice(2).map(x=>x.replace(/^--/,'').split('=')));
const SCREEN=[1920,1080],DENSITY=2,WORLD_SCALE=1080/640,HD_SCALE=WORLD_SCALE/2;
const NATIVE=[Math.ceil(SCREEN[0]/HD_SCALE),1280],SHADOW_ALPHA=.2;
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const json=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const git=(...a)=>execFileSync('git',a,{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();
const planFile='art/source/n50-plan.json',kitFile=PREFIX+'n50-village-kit.json';
const groundFile=PREFIX+'n49-town-ground.json',conceptFile=PREFIX+'n48-village-concept.json';
const plan=json(planFile),kit=json(kitFile),ground=json(groundFile),concept=json(conceptFile);
assert.equal(plan.assets.length,55,'N50 contract is 55 named PNGs, not the approximate queue count');
const inputs=new Map(),sources=new Map(),available=new Map(),missing=[],invalid=[],deferred=[];
const previous=fs.existsSync(JSON_OUT)?json(JSON_OUT):null;
const record=(file,role)=>{if(!inputs.has(file))inputs.set(file,{file,sha256:sha(file),role});return inputs.get(file);};
for(const f of [planFile,kitFile,groundFile,conceptFile])record(f,'metadata only');
record('art/source/n50-assembled-preview.mjs','exact compositor source');
// Reuse only the read-only project PNG codec. No tools modification or CLI invocation.
const codecFile='tools/pixelate.mjs',codec=fs.readFileSync(codecFile,'utf8').replace(
  'main(); // last, so every constant above is initialized first','export {readPng,writePng};');
assert(codec.includes('export {readPng,writePng};'));
const {readPng,writePng}=await import('data:text/javascript;base64,'+Buffer.from(codec).toString('base64'));
record(codecFile,'read-only PNG codec dependency');
const image=(w,h)=>({width:w,height:h,rgba:new Uint8Array(w*h*4)});
const save=(f,p)=>{fs.mkdirSync(path.dirname(f),{recursive:true});writePng(f,p.width,p.height,p.rgba);};
const rgbaHash=p=>crypto.createHash('sha256').update(p.rgba).digest('hex');
function crop(p,x,y,w,h){assert(x>=0&&y>=0&&x+w<=p.width&&y+h<=p.height);const q=image(w,h);for(let j=0;j<h;j++)q.rgba.set(p.rgba.subarray(((y+j)*p.width+x)*4,((y+j)*p.width+x+w)*4),j*w*4);return q;}
function native(file,grid,factor,expectedHash){
  const rec=record(file,'canonical pixel input'),raw=readPng(file);
  if(expectedHash)assert.equal(rec.sha256,expectedHash,`${file}: manifest SHA-256`);
  assert.equal(raw.width,grid[0]*factor,`${file}: raw width`);assert.equal(raw.height,grid[1]*factor,`${file}: raw height`);
  const q=image(...grid);
  for(let y=0;y<q.height;y++)for(let x=0;x<q.width;x++){const i=(y*q.width+x)*4,k=(y*factor*raw.width+x*factor)*4;q.rgba.set(raw.rgba.subarray(k,k+4),i);}
  // Check every source block once per hash. Reuse only successful matching snapshots.
  const old=previous?.canonical?.find(a=>a.file===file&&a.sha256===rec.sha256&&a.grid?.join()===grid.join()&&a.scale===factor&&a.exactBlocks);
  const colors=new Set();let black=0,opaque=0;
  for(let i=0;i<q.rgba.length;i+=4){const a=q.rgba[i+3];assert(a===0||a===255,`${file}: native binary alpha`);if(a){opaque++;colors.add(Buffer.from(q.rgba.subarray(i,i+3)).toString('hex'));if(q.rgba[i]===0&&q.rgba[i+1]===0&&q.rgba[i+2]===0)black++;}}
  if(!old){
    const r32=new Uint32Array(raw.rgba.buffer,raw.rgba.byteOffset,raw.rgba.byteLength/4),n32=new Uint32Array(q.rgba.buffer);
    for(let y=0;y<raw.height;y++)for(let x=0;x<raw.width;x++)if(r32[y*raw.width+x]!==n32[Math.floor(y/factor)*q.width+Math.floor(x/factor)])throw Error(`${file}: nonuniform source block ${x},${y}`);
  }
  sources.set(file,{file,sha256:rec.sha256,grid,scale:factor,exactBlocks:true,blockCheck:old?'reused identical successful hash':'full source RGBA',colors:colors.size,blackPixels:black,opaquePixels:opaque,nativeRGBA:rgbaHash(q)});
  return q;
}
for(const a of plan.assets){
  const m=kit.assets.find(x=>x.file===a.file),file='art/incoming/'+a.file;
  if(!m||!fs.existsSync(file)){missing.push({key:a.key,file,reason:!m?'not delivered in N50 manifest':'canonical PNG absent'});continue;}
  try{
    assert.deepEqual(m.worldSize,a.worldSize,`${a.key}: world size changed`);assert.deepEqual(m.grid,a.grid);assert.equal(m.scale,a.scale);
    const p=native(file,a.grid,a.scale,m.sha256);assert(sources.get(file).colors<=a.colorLimit,`${a.key}: color budget`);
    const frames=Number(a.file.match(/_(\d+)f\.png$/)?.[1]||1),fw=p.width/frames;
    assert.equal(fw,a.worldSize[0]*2);assert.equal(p.height,a.worldSize[1]*2);
    if(frames>1)assert.equal(fw,p.height,'animation cells must be square');
    const anchors=m.anchors;
    assert(anchors&&Array.isArray(anchors.origin),`${a.key}: no inspected native origin`);
    assert(anchors.origin[0]>=0&&anchors.origin[0]<fw&&anchors.origin[1]>=0&&anchors.origin[1]<p.height,`${a.key}: origin out of first cell`);
    const first=crop(p,0,0,fw,p.height),body=image(fw,p.height),shadow=image(fw,p.height);
    for(let i=0;i<first.rgba.length;i+=4)if(first.rgba[i+3]){
      const black=first.rgba[i]===0&&first.rgba[i+1]===0&&first.rgba[i+2]===0;
      (black?shadow:body).rgba.set(black?[0,0,0,Math.round(255*SHADOW_ALPHA)]:first.rgba.subarray(i,i+4),i);
    }
    available.set(a.key,{...a,meta:m,anchors,body,shadow,frames,frameWidth:fw,file});
  }catch(e){invalid.push({key:a.key,file,reason:e.message});}
}
// N49 images are the ONLY floor raster inputs, normalized from their actual canonical files.
const floors=new Map();
function floorAsset(key){
  if(!floors.has(key)){
    const a=ground.assets.find(x=>x.key===key);assert(a,`N49 missing ${key}`);
    const p=native('art/incoming/'+a.file,a.grid,a.scale,a.sha256);
    floors.set(key,key==='water_3f'?crop(p,0,0,128,128):p);
  }
  return floors.get(key);
}
const heroFile='art/style-test/n47/hero_warrior_default_idle_2f.png';
record(heroFile,'owner-approved N47 first frame, never replaced by N51 or a painted concept');
const heroSheet=readPng(heroFile);assert.equal(heroSheet.height,128);assert.equal(heroSheet.width,256);
const hero=crop(heroSheet,0,0,128,128);let heroMin=128,heroMax=-1;
for(let y=0;y<128;y++)for(let x=0;x<128;x++)if(hero.rgba[(y*128+x)*4+3]){heroMin=Math.min(heroMin,y);heroMax=Math.max(heroMax,y);}
assert.equal(heroMax,108,'approved N47 foot row');

// All major anchors come from the shared plan/pins, NEVER from measuring concept pixels.
const placements=[];
function place(key,x,y,extra={}){assert(plan.assets.some(a=>a.key===key),`unplanned prop ${key}`);placements.push({id:key+'-'+placements.length,key,worldAnchor:[x,y],...extra});}
for(const a of plan.assets)if(a.conceptWorldAnchor&&!a.key.startsWith('camp_'))place(a.key,...a.conceptWorldAnchor,{layoutSource:'n50-plan.conceptWorldAnchor',pin:a.pin});
// Multiple pieces in a single pin need documented offsets to avoid exact overlap.
place('camp_tent',1120,2020,{pin:23,layoutSource:'pin23 plus -80,0'});
place('camp_stall',1290,1990,{pin:23,layoutSource:'pin23 plus +90,-30'});
place('campfire_3f',1210,2040,{pin:23,layoutSource:'pin23 plus +10,+20'});
// Town wall x300..2100, base y300..1620: the 1800x1400 planning envelope.
// Keep the entire gate construction and the river arch clear of wall repeats.
const gateWallJoins={};
function gateJoin(key,fallback){
  const a=available.get(key),anchor=plan.assets.find(p=>p.key===key)?.conceptWorldAnchor;
  if(!a?.anchors.gatePassage||!anchor)return fallback;
  const hole=a.anchors.gatePassage,base=a.anchors.frontBaseRow,origin=a.anchors.origin;
  const left=[],right=[];
  for(let y=Math.max(0,base-120);y<base-10;y++){
    let lo=null,hi=null;
    for(let x=0;x<hole.x;x++)if(a.body.rgba[(y*a.body.width+x)*4+3]){lo=x;break;}
    for(let x=a.body.width-1;x>=hole.x+hole.width;x--)if(a.body.rgba[(y*a.body.width+x)*4+3]){hi=x;break;}
    if(lo!==null)left.push(lo);if(hi!==null)right.push(hi);
  }
  assert(left.length&&right.length,'inspected gate-pier silhouettes for wall join');
  const pair=[anchor[0]+(Math.max(...left)+2-origin[0])/2,anchor[0]+(Math.min(...right)-2-origin[0])/2];
  gateWallJoins[key]={worldWallEnds:pair,nativeBand:[base-120,base-10],basis:'actual nonblack lower-pier silhouettes; one-world-pixel overlap, wall behind gate'};
  return pair;
}
for(const y of [300,1620]){
  const [left,right]=gateJoin(y===300?'gate_north':'gate_south',y===300?[1070,1330]:[1080,1320]);
  const segments=[[300,left],[right,1932],[2028,2100]]; // Keep the river open at both walls.
  for(const [left,right] of segments)for(let x=left;x<right;x+=64)
    place('wall_h',x+32,y,{layoutSource:'64world repeat clipped at gate/river construction, never scaled',clipWorld:[left,-100,right,2300]});
}
for(const x of [300,2100])for(let y=396;y<=1596;y+=96)place('wall_v',x,y,{layoutSource:'96world repeat'});
for(const x of [300,2100])for(const y of [300,1620])place('wall_corner',x,y,{layoutSource:'wall envelope corner'});
place('wall_water',1980,300,{layoutSource:'east river north-wall entry'});
place('wall_water',1980,1620,{layoutSource:'east river south-wall exit'});
const clusters={
 tree_oak:[[990,850],[1460,855],[970,1130],[1490,1210]],
 tree_mushroom:[[180,1880],[2080,1920],[400,2080],[2250,180],[160,230]],
 tree_pine:[[220,680],[2180,730],[240,1300],[2200,1430],[820,1920],[1530,2030]],
 lamp_post:[[1060,780],[1370,800],[1020,1060],[1450,1090],[1880,1040],[2060,1040],[1110,1590],[1290,1590]],
 bench:[[1000,880],[1440,895],[1020,1120]],planter:[[1035,870],[1400,895],[1430,1160],[1490,947]],
 flower_bed:[[510,610],[665,610],[1510,570],[1740,570],[1070,1410]],
 herb_garden_bed:[[675,1110],[675,1170],[675,1230]],
 barrel_group:[[730,890],[1740,565],[1450,1405]],crate_group:[[750,840],[1860,950],[1350,2030]],
 sacks:[[650,960],[1820,1180]],hay_bale:[[1740,1530],[1920,1500]],hand_cart:[[1860,1160]],
 training_dummy:[[520,650],[600,650],[680,650]],weapon_rack:[[460,650]],anvil:[[700,930]],
 vegetable_patch:[[1750,1490],[1815,1490]],chicken_coop:[[1900,1515]],
 inn_table_set:[[1050,1470],[1210,1480]],market_rug:[[1560,950],[1690,950],[1820,950]],
 signpost:[[1295,1700]],lantern_string:[[1621,884.5]],
 fence_h:[[485,710],[545,710],[605,710],[665,710],[1750,1545],[1810,1545],[1870,1545]],
 fence_v:[[450,660],[450,600],[1930,1490]],
 rock_group:[[1875,1235],[2075,1360],[370,1900],[2000,1860]],
};
for(const [key,list]of Object.entries(clusters))for(const p of list)place(key,...p,{layoutSource:'district cluster around approved pins; no concept pixel measurement'});
const flatKeys=new Set(['market_rug','vegetable_patch','herb_garden_bed','flower_bed']);
function worldPoint(point,anchor,origin){return Array.isArray(point)&&point.length===2?point.map((v,i)=>anchor[i]+(v-origin[i])/2):null;}
function worldFootprint(f,p,origin){
  if(!f||f.blocking===false)return null;
  const source=f.boxes||[f],boxes=source.map(b=>{
    assert(Number.isFinite(b.x)&&Number.isFinite(b.y)&&Number.isFinite(b.width)&&Number.isFinite(b.depth),'inspected footprint box required');
    let x=p.worldAnchor[0]+(b.x-origin[0])/2,y=p.worldAnchor[1]+(b.y-origin[1])/2,right=x+b.width/2,bottom=y+b.depth/2;
    if(p.clipWorld){x=Math.max(x,p.clipWorld[0]);y=Math.max(y,p.clipWorld[1]);right=Math.min(right,p.clipWorld[2]);bottom=Math.min(bottom,p.clipWorld[3]);}
    return {x,y,width:Math.max(0,right-x),depth:Math.max(0,bottom-y)};
  }).filter(b=>b.width>0&&b.depth>0);
  return {kind:f.kind||'box',boxes,...(f.ellipse?{ellipse:{centre:worldPoint([f.ellipse.cx,f.ellipse.cy],p.worldAnchor,origin),rx:f.ellipse.rx/2,ry:f.ellipse.ry/2}}:{})};
}
function worldAnchors(a,p,origin){
  const q={};for(const key of ['doorCentre','doorBase','chimneyTop','interaction','spout','spoutPoint','groundBasinCenter','basinWaterCenter','upperBowlWaterCenter','waterOverlayOrigin','bellCentre','sunCentre'])if(a[key])q[key]=worldPoint(a[key],p.worldAnchor,origin);
  for(const key of ['lanterns','windowLights','doorLeafCentres'])if(a[key])q[key]=a[key].map(x=>worldPoint(x,p.worldAnchor,origin));
  if(a.gatePassage){const b=a.gatePassage;q.gatePassage={x:p.worldAnchor[0]+(b.x-origin[0])/2,y:p.worldAnchor[1]+(b.y-origin[1])/2,width:b.width/2,height:b.height/2,openingTopWorld:p.worldAnchor[1]+(b.openingTop-origin[1])/2};assert.equal(q.gatePassage.width,104,'gate must retain the 104world passage');}
  if(a.wallConnections)q.wallConnections=Object.fromEntries(Object.entries(a.wallConnections).map(([k,v])=>[k,worldPoint(v,p.worldAnchor,origin)]));
  for(const k of ['walkableDeck','deckEntryPoints','mooringPoints','attachments','attachmentPoints'])if(Array.isArray(a[k]))q[k]=a[k].map(v=>Array.isArray(v)?worldPoint(v,p.worldAnchor,origin):v);
  if(a.railCollisions)q.railCollisions=a.railCollisions.map(v=>({...v,points:v.points.map(t=>worldPoint(t,p.worldAnchor,origin)),radius:v.radius/2}));
  if(a.postCollisions)q.postCollisions=a.postCollisions.map(v=>({...v,centre:worldPoint(v.centre,p.worldAnchor,origin),radius:v.radius/2}));
  for(const k of ['boatCentre','boatBow','dockEntry'])if(a[k])q[k]=worldPoint(a[k],p.worldAnchor,origin);
  return q;
}
const drawn=[];
for(const p of placements){
  const a=available.get(p.key);if(!a)continue;
  const origin=a.anchors.origin,base=a.anchors.frontBaseRow??origin[1];
  drawn.push({...p,a,originNative:origin,depthWorld:p.worldAnchor[1]+(base-origin[1])/2,
    topLeftNative:[Math.round(p.worldAnchor[0]*2-origin[0]),Math.round(p.worldAnchor[1]*2-origin[1])],
    blockingFootprintWorld:worldFootprint(a.anchors.blockingFootprint,p,origin),anchorsWorld:worldAnchors(a.anchors,p,origin),layer:a.anchors.noGroundFoot||(a.anchors.groundOrigin===null&&a.anchors.overheadBounds)?'overhead':flatKeys.has(p.key)?'floor-prop':'body'});
}
// Water must attach to BOTH inspected spout anchors. Never guess a nozzle.
const water=available.get('fountain_water_3f'),fountain=drawn.find(p=>p.key==='fountain');
if(water){
  const a=fountain?.a.anchors.spoutPoint??fountain?.a.anchors.spout,b=water.anchors.spoutPoint??water.anchors.spout;
  if(fountain&&Array.isArray(a)&&Array.isArray(b)){
    const top=[fountain.topLeftNative[0]+a[0]-b[0],fountain.topLeftNative[1]+a[1]-b[1]];
    if(fountain.a.anchors.waterOverlayOrigin)assert.deepEqual(top.map((v,i)=>v-fountain.topLeftNative[i]),fountain.a.anchors.waterOverlayOrigin,'static/water spout alignment must match inspected overlay origin');
    drawn.push({id:'fountain-water-overlay',key:water.key,a:water,originNative:b,worldAnchor:[(top[0]+b[0])/2,(top[1]+b[1])/2],topLeftNative:top,depthWorld:fountain.depthWorld+.01,layer:'water-overlay',layoutSource:'actual static/water spout anchors'});
  }else deferred.push({key:water.key,reason:'needs delivered fountain AND inspected static/water spoutPoint (or legacy spout) anchors'});
}
const footprintCentre=p=>{const b=p.blockingFootprintWorld?.boxes[0];return b?[b.x+b.width/2,b.y+b.depth/2]:[1200,930];};
const mosaicWorld=fountain?(worldPoint(fountain.a.anchors.groundBasinCenter,fountain.worldAnchor,fountain.originNative)??footprintCentre(fountain)):[1200,930];
const cameras={
 north:{centre:[1150,390],heroFoot:[1220,405],purpose:'partial town frame, exact gate/tower scale and depth'},
 south:{centre:[1200,1540],heroFoot:[1200,1690],purpose:'south gate and home edge, same true game scale'},
 fountain:{centre:[1200,900],heroFoot:[1280,1020],purpose:'plaza/fountain; exact world camera, not painted concept framing'},
 market:{centre:[1780,1060],heroFoot:[1860,1100],purpose:'market and bridge; hero stays on market apron, not a simulated rail crossing'},
 homes:{centre:[1530,1295],heroFoot:[1570,1400],purpose:'partial red-house scale proof at pin17 without placeholders'},
};
const requested=args.camera||'auto',cameraName=requested==='auto'?(available.has('fountain')?'fountain':available.has('gate_north')&&available.has('bell_tower')?'north':'homes'):requested;
assert(cameras[cameraName],`unknown camera ${cameraName}`);
const viewReports=[];
function over(dst,src,dx,dy,opacity=1){
  dx=Math.round(dx);dy=Math.round(dy);const x0=Math.max(0,-dx),y0=Math.max(0,-dy),x1=Math.min(src.width,dst.width-dx),y1=Math.min(src.height,dst.height-dy);
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
    const k=(y*src.width+x)*4,j=((dy+y)*dst.width+dx+x)*4,a=src.rgba[k+3]/255*opacity;if(a===0)continue;
    for(let c=0;c<3;c++)dst.rgba[j+c]=Math.round(src.rgba[k+c]*a+dst.rgba[j+c]*(1-a));dst.rgba[j+3]=255;
  }
}
const mod=(x,n)=>(x%n+n)%n;
function tilePixel(p,x,y){return (mod(y,p.height)*p.width+mod(x,p.width))*4;}
function materialAt(wx,wy){
  if(wx>=1932&&wx<2028&&wy>=240&&wy<=1710)return 'water_3f';
  if(wx>=2038&&wx<=2088&&wy>=320&&wy<=1620)return 'cobble_a'; // N48 east-bank walkway connects the actual bridge deck entry.
  if(((wx-600)/200)**4+((wy-625)/135)**4<1)return 'sand_a';
  if(((wx-605)/210)**4+((wy-1040)/270)**4<1)return 'dirt_a';
  if(((wx-1700)/250)**4+((wy-1000)/155)**4<1)return 'cobble_warm_a';
  if(wx>1690&&wx<1930&&wy>1430&&wy<1540)return 'soil_a';
  if(((wx-1200)/230)**2+((wy-950)/165)**2<1)return 'cobble_a';
  return ['grass_a','grass_b','grass_c'][mod(Math.floor(wx/64)*7+Math.floor(wy/64)*11,3)];
}
function groundLayer(nativeOrigin){
  const d=image(...NATIVE),matNames=['grass_a','grass_b','grass_c','sand_a','dirt_a','cobble_a','cobble_warm_a','soil_a','water_3f'];
  const mats=Object.fromEntries(matNames.map(n=>[n,floorAsset(n)]));
  for(let y=0;y<d.height;y++)for(let x=0;x<d.width;x++){
    const gx=nativeOrigin[0]+x,gy=nativeOrigin[1]+y,p=mats[materialAt(gx/2,gy/2)],i=tilePixel(p,gx,gy),k=(y*d.width+x)*4;
    d.rgba.set(p.rgba.subarray(i,i+4),k);d.rgba[k+3]=255;
  }
  const stamp=(key,x,y,opacity=1)=>{const p=floorAsset(key);over(d,p,x*2-nativeOrigin[0]-p.width/2,y*2-nativeOrigin[1]-p.height/2,opacity);};
  // Actual N49 road stamps have irregular transparent rims. Keep their phase in WORLD space.
  let i=0;
  for(let y=310;y<=1650;y+=44)for(const ox of [-38,0,38])stamp('road_stamp_'+['a','b','c'][i++%3],1200+ox,y);
  for(let x=520;x<1930;x+=44)for(const oy of [-36,0,36])stamp('road_stamp_'+['a','b','c'][i++%3],x,985+oy);
  for(let y=1660;y<=2040;y+=32)stamp('path_stamp_'+(i++%2?'a':'b'),1200+Math.sin(y/100)*12,y);
  stamp('plaza_mosaic',...mosaicWorld);
  for(const [x,y] of [[705,913],[735,900]])stamp('patch_soot',x,y,.65);
  for(const [x,y] of [[1070,1090],[1450,1180],[1340,1450]])stamp('patch_worn',x,y,.65);
  // Rotate the existing north/south bank strip so its grass lip follows the vertical river.
  const bank=floorAsset('bank_a'),rot=image(bank.height,bank.width);
  for(let y=0;y<bank.height;y++)for(let x=0;x<bank.width;x++)rot.rgba.set(bank.rgba.subarray((y*bank.width+x)*4,(y*bank.width+x)*4+4),(x*rot.width+bank.height-1-y)*4);
  const flipped=image(rot.width,rot.height);
  for(let y=0;y<rot.height;y++)for(let x=0;x<rot.width;x++)flipped.rgba.set(rot.rgba.subarray((y*rot.width+x)*4,(y*rot.width+x)*4+4),(y*rot.width+rot.width-1-x)*4);
  for(let y=250;y<1710;y+=64){
    over(d,rot,1932*2-nativeOrigin[0]-rot.width/2,y*2-nativeOrigin[1]);
    over(d,flipped,2028*2-nativeOrigin[0]-rot.width/2,y*2-nativeOrigin[1]);
  }
  return d;
}
function smoothOpaque(p){
  const q=image(...SCREEN),s=HD_SCALE;
  for(let y=0;y<q.height;y++)for(let x=0;x<q.width;x++){
    const fx=(x+.5)/s-.5,fy=(y+.5)/s-.5,ix=Math.floor(fx),iy=Math.floor(fy),tx=fx-ix,ty=fy-iy;
    const x0=Math.max(0,ix),y0=Math.max(0,iy),x1=Math.min(p.width-1,ix+1),y1=Math.min(p.height-1,iy+1);
    const a=(y0*p.width+x0)*4,b=(y0*p.width+x1)*4,c=(y1*p.width+x0)*4,e=(y1*p.width+x1)*4,k=(y*q.width+x)*4;
    for(let ch=0;ch<3;ch++)q.rgba[k+ch]=Math.round((p.rgba[a+ch]*(1-tx)+p.rgba[b+ch]*tx)*(1-ty)+(p.rgba[c+ch]*(1-tx)+p.rgba[e+ch]*tx)*ty);
    q.rgba[k+3]=255;
  }
  return q;
}
function render(name,out){
  const c=cameras[name],origin=[Math.round(c.centre[0]*2-NATIVE[0]/2),Math.round(c.centre[1]*2-640)];
  const canvas=groundLayer(origin),visible=drawn.filter(p=>{
    const [x,y]=p.topLeftNative;return x+p.a.body.width>origin[0]&&x<origin[0]+NATIVE[0]&&y+p.a.body.height>origin[1]&&y<origin[1]+NATIVE[1];
  });
  const clipped=p=>{
    if(!p.clipWorld)return p.a;
    const q={body:{...p.a.body,rgba:p.a.body.rgba.slice()},shadow:{...p.a.shadow,rgba:p.a.shadow.rgba.slice()}};
    for(let y=0;y<q.body.height;y++)for(let x=0;x<q.body.width;x++){
      const wx=(p.topLeftNative[0]+x)/2,wy=(p.topLeftNative[1]+y)/2;
      if(wx<p.clipWorld[0]||wx>=p.clipWorld[2]||wy<p.clipWorld[1]||wy>=p.clipWorld[3]){
        q.body.rgba[(y*q.body.width+x)*4+3]=0;q.shadow.rgba[(y*q.body.width+x)*4+3]=0;
      }
    }
    return q;
  };
  const visibleRaster=new Map(visible.map(p=>[p.id,clipped(p)]));
  for(const p of visible.filter(p=>p.layer==='floor-prop'))over(canvas,visibleRaster.get(p.id).body,p.topLeftNative[0]-origin[0],p.topLeftNative[1]-origin[1]);
  // ALL cast shadows go onto the floor first; none can tint a building in front.
  for(const p of visible)over(canvas,visibleRaster.get(p.id).shadow,p.topLeftNative[0]-origin[0],p.topLeftNative[1]-origin[1]);
  const blob=floorAsset('shadow_blob'),hs=image(48,18);
  for(let y=0;y<hs.height;y++)for(let x=0;x<hs.width;x++){
    const i=(Math.floor(y*blob.height/hs.height)*blob.width+Math.floor(x*blob.width/hs.width))*4,k=(y*hs.width+x)*4;
    hs.rgba[k+3]=Math.round(blob.rgba[i+3]*.18);
  }
  over(canvas,hs,c.heroFoot[0]*2-24-origin[0],c.heroFoot[1]*2-9-origin[1]);
  const queue=visible.filter(p=>p.layer!=='floor-prop').map(p=>({depth:p.layer==='overhead'?10000:p.depthWorld,id:p.id,tie:p.key==='wall_h'||p.key==='wall_v'?0:p.key==='wall_corner'?1:2,p:visibleRaster.get(p.id).body,x:p.topLeftNative[0],y:p.topLeftNative[1]}));
  queue.push({depth:c.heroFoot[1],id:'approved-N47-warrior',tie:3,p:hero,x:c.heroFoot[0]*2-64,y:c.heroFoot[1]*2-108});
  queue.sort((a,b)=>a.depth-b.depth||a.tie-b.tie||a.id.localeCompare(b.id));
  for(let i=1;i<queue.length;i++)assert(queue[i-1].depth<=queue[i].depth,'front-base depth order');
  for(const p of queue)over(canvas,p.p,p.x-origin[0],p.y-origin[1]);
  const final=smoothOpaque(canvas);
  for(let i=3;i<final.rgba.length;i+=4)assert.equal(final.rgba[i],255,'flattened preview must be opaque');
  save(out,final);
  const info={name,file:out,sha256:sha(out),screen:SCREEN,worldScale:WORLD_SCALE,hdArtScale:HD_SCALE,
    nativeOrigin:origin,worldBounds:[origin[0]/2,origin[1]/2,SCREEN[0]/WORLD_SCALE,640],purpose:c.purpose,
    heroFootWorld:c.heroFoot,heroBodyScreenHeight:(heroMax-heroMin+1)*HD_SCALE,heroFootScreen:[(c.heroFoot[0]*2-origin[0])*HD_SCALE,(c.heroFoot[1]*2-origin[1])*HD_SCALE],
    visibleInstances:visible.map(p=>p.id),visibleUniqueAssets:[...new Set(visible.map(p=>p.key))],depthOrder:queue.map(p=>({id:p.id,depthWorld:p.depth})),
    heroFootInsideBlockingBoxes:visible.filter(p=>(p.blockingFootprintWorld?.boxes||[]).some(b=>c.heroFoot[0]>=b.x&&c.heroFoot[0]<b.x+b.width&&c.heroFoot[1]>=b.y&&c.heroFoot[1]<b.y+b.depth)).map(p=>p.id),
    emptyPlannedAssetsInView:placements.filter(p=>!available.has(p.key)&&Math.abs(p.worldAnchor[0]-c.centre[0])<700&&Math.abs(p.worldAnchor[1]-c.centre[1])<450).map(p=>p.id)};
  viewReports.push(info);return info;
}
const output=args.output||OUT;
assert(output.endsWith('.png')&&(output===OUT||path.resolve(output).startsWith(path.resolve('art/.scratch')+path.sep)),'custom PNG output must stay in art/.scratch');
const main=render(cameraName,output);
if(!args.output)render('market',PREFIX+'n50-village-assembled-market.png');
if(args.views==='scratch')for(const name of Object.keys(cameras))if(name!==cameraName)render(name,'art/.scratch/n50-assembled/'+name+'.png');
const required=plan.assets.map(a=>a.key),instanced=new Set(drawn.map(p=>p.key));
const unplaced=required.filter(k=>available.has(k)&&!instanced.has(k));
const complete=available.size===55&&invalid.length===0&&deferred.length===0&&unplaced.length===0;
// Independent compositing fixtures: 20% exact-black shadow and a fully opaque body.
const fixture=image(1,1),mask=image(1,1),front=image(1,1);
fixture.rgba.set([200,160,120,255]);mask.rgba.set([0,0,0,51]);front.rgba.set([210,90,45,255]);
over(fixture,mask,0,0);assert.deepEqual([...fixture.rgba],[160,128,96,255]);
over(fixture,front,0,0);assert.deepEqual([...fixture.rgba],[210,90,45,255]);
assert(![...inputs.keys()].some(f=>/n48-village.*\.png$/i.test(f)),'concept raster cannot be a compositing input');
record('art/source/n50-assembled-preview.mjs','renderer source');
const report={task:'N50',role:'X1 independent actual-asset compositor; does not author canonical assets',schemaVersion:1,
  gitSnapshot:git('rev-parse','HEAD'),state:complete?'assembled-all-assets-awaiting-visual-review':'PARTIAL-NOT-A-COMPLETE-VILLAGE',
  final:complete?'full':'partial',complete,delivered:available.size,expected:55,missing,invalid,deferred,unplaced,notRuntimeCapture:true,ownerApproval:'N48 direction and N47 hero only; no N50 approval inferred',
  camera:{screen:SCREEN,worldHeight:640,worldScale:WORLD_SCALE,hdArtScale:HD_SCALE,native:NATIVE,originQuantizationWorldPx:.5,finalSampling:'bilinear after opaque ground/body and alpha-shadow compositing; no source image rescaling'},
  shadow:{blackReservedRGB:[0,0,0],opacity:SHADOW_ALPHA,renderOrder:'floor then exact-black cast-shadow masks, then y-sorted nonblack bodies/hero',softness:'hard native mask; smooth final display resample; no opaque black body pixels'},
  hero:{file:heroFile,sha256:sha(heroFile),frame:0,cell:[128,128],density:2,sourceBodyHeight:heroMax-heroMin+1,worldBodyHeight:(heroMax-heroMin+1)/2,screenBodyHeight:(heroMax-heroMin+1)*HD_SCALE,feet:[64,108]},
  canonical:[...sources.values()],inputs:[...inputs.values()],main,views:viewReports,
  planning:{mapWorld:concept.mapWorldSize,walledTownWorld:concept.walledTownWorldSize,placementBasis:'N50 plan conceptWorldAnchor/pins and documented district-cluster offsets; no concept raster was loaded',mosaicWorld,
    placements:drawn.map(({a,...p})=>({...p,file:a.file,sha256:sha(a.file),nativeOrigin:p.originNative,frontBaseNative:a.anchors.frontBaseRow??p.originNative[1],anchorsNative:a.anchors})),
    plannedInstances:placements,missingInstanceCount:placements.filter(p=>!available.has(p.key)).length,
    referenceOnly:plan.references.filter(x=>/n48-village/.test(x.path)),gateWallJoins,eastBankWalkwayWorld:[2038,320,50,1300],riverWorld:[1932,240,96,1470],
    cameraCaveat:'Approved N48 close paintings approximate geometry. Numeric pin/table sizes take priority: not all landmarks fit the same exact 640world-high camera. Offscreen props are not shrunk or moved to imitate a painting.'},
  checks:{blackShadowAlphaFixture:'PASS: [200,160,120] -> [160,128,96] at opacity0.2',bodyRemainsOpaqueFixture:'PASS',previewAlpha:'all255',sourceConceptRasterLoaded:false,depthSort:'ascending inspected front-base with stable per-instance ties'},
  limitations:[
    ...(complete?[]:[`${available.size}/55 canonical assets delivered: missing props are omitted, never placeholders; this is not the finished town.`]),
    'No runtime playtest, walk/collision test, NPC conversion or N50 art approval claimed.',
    'Bridge is a single canonical sprite: hero stands on the market apron. Front-rail traversal requires runtime occlusion logic or inspected masks.',
    'No smoke/lantern glow invented. Door/chimney/light positions are preserved as metadata for Claude; no game systems modified.',
    'X1 publishes the compositor, fountain/main and market PNGs, JSON and MD. Other camera exports remain in scratch.',
  ]};
const reportJson=args.output?output.replace(/\.png$/,'.json'):JSON_OUT;
const reportMd=args.output?output.replace(/\.png$/,'.md'):MD_OUT;
fs.mkdirSync(path.dirname(reportJson),{recursive:true});fs.writeFileSync(reportJson,JSON.stringify(report,null,2)+'\n');
const rows=plan.assets.map(a=>`| ${a.file} | ${a.worldSize.join('×')} | ${available.has(a.key)?'พร้อมประกอบ':'ยังไม่ส่ง/ยังใช้ไม่ได้'} |`).join('\n');
const md=`# N50 — ภาพเมืองจากชิ้นจริง (X1)\n\nสถานะ: **${complete?'มีชิ้นครบ รอตรวจภาพ':'ภาพตรวจบางส่วน '+available.size+'/55 — เมืองยังไม่ครบ'}** · มุมหลัก ${cameraName} · ไม่ใช่ภาพจับจากเกม\n\n![ภาพประกอบจาก canonical จริง](n50-village-assembled-gameview.png)\n\n![ตลาดและสะพานจากชิ้นจริง](n50-village-assembled-market.png)\n\nภาพนี้อ่านเฉพาะ N50 ที่มี PNG และ SHA ตรง manifest, พื้น N49 ปัจจุบัน และ Warrior N47 ที่เจ้าของผ่าน ไม่มีตึกเก่า/ตึก placeholder และไม่เปิดภาพแนวคิด N48 เป็น raster input เพื่อคัดพิกเซล\n\n## สเกลและชั้นภาพ\n\n1920×1080 โลกสูง640px จึง world×1.6875 / HD×0.84375; ฮีโร่เซลล์128 เท้า64,108 ตัวสูง${heroMax-heroMin+1}native = ${(heroMax-heroMin+1)/2}world = ${(heroMax-heroMin+1)*HD_SCALE}screen px ขนาดตึกยึด plan ตารางเท่านั้น origin/front-base/footprint ใช้ค่าที่ผู้ผลิตตรวจจริง\n\nแยกพิกเซล #000000 ออกจาก body เป็นเงาดำ opacity0.2 วาดบนพื้นก่อนทุก body แล้วเรียง body/hero ตาม front-base โลก สีโปร่งใสถูกประกอบกับพื้นก่อนย่อแบบ bilinear จึงไม่แปะดำทึบและไม่สร้างขอบดำจาก RGB โปร่งใส ภาพสุดท้ายทึบ alpha255\n\n## การวางตามแบบ\n\nใช้ conceptWorldAnchor ของ plan ตาม pins01–24; หลายชิ้นใช้ pin23 จึงแยกเต็นท์/แผง/กองไฟในกลุ่มเดียวกัน กำแพงและของย่อยใช้ตำแหน่งซ้ำ/กลุ่มที่บันทึกใน JSON ทุก instance ขนาดจริงไม่ย่อให้ลงกรอบภาพ N48 เป็นแบบทิศและอารมณ์ที่ผ่านแล้ว แต่ภาพใกล้ประมาณเรขาคณิต จึงมีบาง landmark อยู่นอกกล้องจริงเมื่อยึดพิกัดตาราง ไม่เลื่อนตึกเงียบๆ เพื่อให้เหมือนภาพวาด\n\n## สร้างซ้ำ\n\n- \`node art/source/n50-assembled-preview.mjs\` เลือกมุมน้ำพุเมื่อชิ้นน้ำพุมาแล้ว; ระหว่างยังไม่มีใช้มุมเหนือเมื่อมีประตูและหอระฆัง มิฉะนั้นใช้บ้านแดง pin17\n- \`--camera=fountain\`, \`--camera=market\` หรือ \`--camera=homes\` รวม --camera=north และ --camera=south เลือกกล้องจริง โดยยังใช้ขนาดจอ/สเกลเดิม\n- \`--views=scratch\` สร้างภาพโซนอื่น1920×1080ที่ \`art/.scratch/n50-assembled/\` เพื่อให้หัวหน้าตรวจหรือประกอบท้ายแผ่นหลัก ภาพโซนที่ยังขาดชิ้นเป็น partial ตาม JSON เช่นกัน\n- \`--final\` จะ exit1 ถ้ายังขาดแม้1ไฟล์/anchor หรือมีไฟล์ผิดhash/grids ไม่แสดง PASS ครบ55\n- \`--output=art/.scratch/n50-assembled/custom.png\` ส่งภาพมุมที่เลือกไป scratch โดยไม่เขียนทับ PNG หลัก\n\n## ไฟล์ที่มีและที่รอ\n\n| canonical | ขนาดโลก | สถานะ |\n|---|---|---|\n${rows}\n\nพบ invalid ${invalid.length}, overlayรอanchor ${deferred.length}, มีไฟล์แต่ยังวางไม่ได้ ${unplaced.length} รายละเอียด/ตำแหน่งจริง/hash/front-base/footprint/depth order และภาพกล้องอยู่ใน [JSON](n50-assembled-view.json)\n\n${report.limitations.map(x=>'- '+x).join('\n')}\n\nX1 เขียนเฉพาะ compositor และ preview5ไฟล์นี้ ไม่แก้ art/incoming, main n50-village-kit.*, source ของผู้ผลิต, coord, registry, src, tools หรือ public/assets ผู้ผลิต n34 ทำ PNG ต่อ รองหัวหน้าจัดสถานะกลาง และ Claude ลงทะเบียน/นำเข้าเกม\n`;
fs.writeFileSync(reportMd,args.output?md.replace('](n50-village-assembled-gameview.png)',']('+path.basename(output)+')'):md);
console.log(JSON.stringify({state:report.state,available:available.size,missing:missing.length,invalid,deferred,unplaced,camera:cameraName,output,visible:main.visibleUniqueAssets,sha256:main.sha256},null,2));
if(Object.hasOwn(args,'final')&&!complete)process.exitCode=1;
