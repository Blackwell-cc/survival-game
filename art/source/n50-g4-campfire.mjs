// Original native campfire candidate, G4 namespace only. No generated guide or foreign source.
// Deputy completed the saved helper draft; the front stone sets the native ground row to 62.
import fs from 'node:fs';import crypto from 'node:crypto';import assert from 'node:assert/strict';
import {Raster,read,write,paste,scale} from './n50-raster.mjs';import {bounds} from './n50-normalize.mjs';
const OUT='art/source/n50-g4-pixels/prop_town_campfire_3f.png', META='art/source/n50-g4-campfire-candidate.json', SCR='art/.scratch/n50-g4-campfire';
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'),rh=p=>crypto.createHash('sha256').update(p.rgba).digest('hex');
const pal=['#000000','#392925','#4c4447','#625650','#817166','#9c8b7a','#b7a38d','#cbb69f','#e8cda8','#553b29','#744325','#916334','#c4934a','#7d3328','#9b3f2a','#b94e2d','#cf6032','#df773b','#ec9149','#f0ac60','#e7a52d','#f5cb54','#fae69c','#f5edc9'];
const phases=[
{phase:'rising left curl; centre tongue; detached left/right sparks',outer:[[22,53],[18,48],[18,42],[21,37],[20,29],[23,32],[26,34],[27,28],[26,22],[29,25],[31,21],[33,14],[36,18],[35,25],[39,29],[39,34],[43,38],[46,45],[44,51],[39,55],[28,55]],middle:[[24,51],[22,46],[24,40],[26,42],[29,37],[30,29],[33,33],[35,27],[36,34],[40,39],[42,46],[39,51],[34,53]],core:[[28,51],[26,47],[29,41],[31,44],[33,38],[35,43],[38,47],[36,51]],sparks:[[21,20],[42,27],[35,8]],smokeTop:[33,12]},
{phase:'rightward split crest; taller right tongue; middle sparks',outer:[[22,54],[18,48],[20,42],[22,39],[23,33],[26,38],[29,34],[30,28],[34,31],[36,25],[35,18],[38,13],[41,12],[40,18],[42,25],[39,32],[42,37],[45,39],[47,45],[45,51],[40,55],[28,56]],middle:[[25,52],[22,47],[25,41],[27,43],[32,36],[32,32],[35,35],[38,29],[38,36],[42,41],[43,47],[38,52]],core:[[29,52],[27,48],[31,42],[33,45],[35,41],[38,47],[37,51],[33,53]],sparks:[[26,22],[46,29],[34,7]],smokeTop:[39,10]},
{phase:'left tall flame; open split right curl; sparse offset sparks',outer:[[22,54],[18,49],[18,44],[21,41],[22,35],[20,30],[23,31],[25,29],[25,22],[28,25],[29,20],[28,14],[31,10],[34,15],[33,23],[35,29],[37,33],[39,29],[42,24],[43,31],[41,37],[45,41],[46,47],[43,53],[38,56],[28,56]],middle:[[25,52],[22,47],[25,42],[27,43],[29,36],[28,29],[31,33],[33,29],[34,36],[38,39],[40,35],[41,42],[42,48],[37,53]],core:[[28,52],[26,48],[29,44],[31,46],[32,40],[35,44],[38,48],[36,52],[32,54]],sparks:[[20,22],[40,16],[47,34]],smokeTop:[31,8]}
];
const rockData=[[15,47,7,6],[23,44,9,6],[33,43,9,6],[43,45,8,6],[51,48,7,6],[11,52,7,7],[54,53,7,7],[15,57,9,7],[24,59,10,7],[35,61,10,6],[45,59,10,7],[52,57,8,6]];
function rock(p,[cx,cy,w,h],front){
 const x=cx-Math.floor(w/2),y=cy-Math.floor(h/2),points=[[x+2,y],[x+w-3,y],[x+w-1,y+2],[x+w-1,y+h-3],[x+w-3,y+h-1],[x+1,y+h-1],[x,y+h-3],[x,y+2]];
 p.polygon(points,front?'#9c8b7a':'#b7a38d','#625650',1);
 p.line(x+2,y+1,x+w-4,y+1,'#e8cda8');if(w>7)p.line(x+2,y+2,x+w-4,y+2,'#cbb69f');
 p.line(x+1,y+3,x+1,y+h-4,'#b7a38d');p.line(x+w-2,y+3,x+w-2,y+h-3,'#817166');
 if(front)p.line(x+3,y+h-2,x+w-3,y+h-2,'#817166');
}
function wood(p){
 p.polygon([[17,49],[20,46],[46,54],[47,57],[44,59],[18,52]],'#744325','#392925',1);
 p.line(21,48,44,55,'#c4934a');p.line(20,50,42,57,'#916334');p.ellipse(45,56,2,2,'#c4934a','#553b29',1);p.put(45,56,'#916334');
 p.polygon([[20,55],[21,52],[42,44],[46,46],[44,49],[23,58]],'#916334','#392925',1);
 p.line(24,53,42,46,'#c4934a');p.line(24,56,42,49,'#744325');p.ellipse(22,55,3,2,'#c4934a','#553b29',1);p.put(22,55,'#916334');
}
function frame(i){
 const p=new Raster(64,64),body=new Raster(64,64),shadow=new Raster(64,64),f=phases[i];
 // Short consistent down-right floor projection. Exact black never enters the body.
 shadow.polygon([[37,52],[52,53],[59,57],[61,59],[60,61],[43,61],[37,57]],'#000000');
 body.ellipse(32,52,22,8,'#4c4447','#625650',1);
 rockData.slice(0,7).forEach(r=>rock(body,r,false));
 // Irregular glowing coal chips preserve a warm local-dark pit, without pureblack voids.
 for(const [x,y,c] of [[21,51,'#7d3328'],[27,50,'#b94e2d'],[36,52,'#9b3f2a'],[43,51,'#cf6032'],[28,54,'#7d3328'],[39,55,'#b94e2d']])body.rect(x,y,2,1,c);
 wood(body);
 body.polygon(f.outer,'#cf6032','#9b3f2a',1);
 body.polygon(f.middle,'#e7a52d','#df773b',1);
 body.polygon(f.core,'#fae69c','#f5cb54',1);
 body.polygon([[30,51],[30,48],[32,45],[34,48],[35,51],[33,53]],'#f5edc9');
 // Distinct crisp tongues/sparks, never scaled copies of the adjacent frame.
 f.sparks.forEach(([x,y],j)=>{body.put(x,y,'#df773b');body.put(x,y+1,j%2?'#fae69c':'#f5cb54');if(j===0)body.put(x+1,y+1,'#ec9149');});
 if(i===0){body.line(22,37,23,40,'#f0ac60');body.put(34,19,'#ec9149');}
 if(i===1){body.line(39,20,38,24,'#f0ac60');body.put(24,36,'#ec9149');}
 if(i===2){body.line(30,17,31,21,'#f0ac60');body.put(42,29,'#ec9149');}
 rockData.slice(7).forEach(r=>rock(body,r,true));
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){if(shadow.get(x,y)[3])p.put(x,y,'#000000');if(body.get(x,y)[3])p.put(x,y,body.get(x,y));}
 return {p,body,shadow};
}
function paletteAndAlpha(p){
 const colours=new Set();let partial=0,black=0;for(let i=0;i<p.rgba.length;i+=4){if(p.rgba[i+3]!==0&&p.rgba[i+3]!==255)partial++;if(p.rgba[i+3]){const hex='#'+Buffer.from(p.rgba.slice(i,i+3)).toString('hex');colours.add(hex);if(hex==='#000000')black++;}}return {colours:[...colours],count:colours.size,partial,black};
}
function preview(sheet){
 const out=new Raster(900,420,'#c9c6a8'),tent=read('art/source/n50-g4-pixels/prop_town_camp_tent.png'),stall=read('art/source/n50-g4-pixels/prop_town_camp_stall.png'),hs=read('art/style-test/n47/hero_warrior_default_idle_2f.png'),hero=new Raster(128,128);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++)hero.put(x,y,hs.get(x,y));
 const put=(p,dx,dy)=>{for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++){const c=p.get(x,y);if(!c[3])continue;if(c[0]===0&&c[1]===0&&c[2]===0){const under=out.get(x+dx,y+dy);out.put(x+dx,y+dy,[...under.slice(0,3).map(v=>Math.round(v*.8)),255]);}else out.put(x+dx,y+dy,c);}};
 const base=360;out.rect(0,base+1,900,2,'#817166');put(tent,15,base-198);put(stall,285,base-158);put(sheet,515,base-62);put(hero,745,base-108);
 write(SCR+'/native-size-review.png',out);write(SCR+'/three-frame-zoom.png',scale(sheet,5));
}
function make(){
 fs.mkdirSync(SCR,{recursive:true});const staticMeta='art/source/n50-g4-candidates.json',statics=JSON.parse(fs.readFileSync(staticMeta));
 const snapshot={manifest:staticMeta,manifestSHA256:sha(staticMeta),assets:statics.assets.map(e=>({nativePath:e.nativePath,sha256:sha(e.nativePath)}))};
 const sheet=new Raster(192,64),frames=[];
 for(let i=0;i<3;i++){const {p,body}=frame(i);paste(sheet,p,i*64,0);const png=SCR+'/frame-'+i+'.png';write(png,p);const qc=paletteAndAlpha(p),bb=bounds(body),shadowBounds=bounds(p,c=>c[3]&&c[0]===0&&c[1]===0&&c[2]===0);
 assert.equal(qc.partial,0);assert(qc.count<=24);assert.equal(bb[3],62);
 let bodyBlack=0;for(let k=0;k<body.rgba.length;k+=4)if(body.rgba[k+3]&&!body.rgba[k]&&!body.rgba[k+1]&&!body.rgba[k+2])bodyBlack++;
 assert.equal(bodyBlack,0);
 frames.push({index:i,cell:[i*64,0,64,64],phase:phases[i].phase,sha256:sha(png),rgbaSHA256:rh(p),bodyBounds:bb,visibleBounds:bounds(p),visibleShadowBounds:shadowBounds,anchors:{units:'nativeCellPixels',origin:[32,62],frontBaseRow:62,fireLight:[32,45],smokeTop:phases[i].smokeTop,blockingFootprint:{x:8,y:40,width:49,depth:23,bottom:63}},qa:{alpha:'0/255',colours:qc.count,bodyBlackPixels:0,visibleBlackFloorShadowPixels:qc.black}});
 }
 fs.mkdirSync('art/source/n50-g4-pixels',{recursive:true});write(OUT,sheet);const qc=paletteAndAlpha(sheet);assert(qc.count<=24);assert.equal(qc.partial,0);
 const diffs=[];for(let i=0;i<3;i++)for(let j=i+1;j<3;j++){let pixels=0;for(let y=0;y<64;y++)for(let x=0;x<64;x++){const a=sheet.get(i*64+x,y),b=sheet.get(j*64+x,y);if(a.some((v,k)=>v!==b[k]))pixels++;}assert(pixels>50);diffs.push({pair:[i,j],differentPixels:pixels});}
 const spec={task:'N50',group:'river-homes',expectedCount:1,status:'native candidate only; n34 owns canonical import',assets:[{key:'campfire_3f',file:'prop_town_campfire_3f.png',status:'native-candidate',nativePath:OUT,plannedTarget:'art/incoming/prop_town_campfire_3f.png',sha256:sha(OUT),grid:[192,64],worldSize:[32,32],world:[32,32],scale:1,colorLimit:24,cell:64,frameCount:3,frameGrid:[64,64],tool:'original script-drawn native pixels',sourceScript:'art/source/n50-g4-campfire.mjs',referenceRole:'Own G4 camp tent/stall and N50 warm timber/stone material identity only; no copied image pixels or foreign reference',bodyBounds:bounds(sheet,c=>c[3]&&(c[0]||c[1]||c[2])),visibleShadowBounds:bounds(sheet,c=>c[3]&&!c[0]&&!c[1]&&!c[2]),anchors:{units:'nativeCellPixels',origin:[32,62],frontBaseRow:62,fireLight:[32,45],smokeTop:[32,8],smokeTopByFrame:frames.map(f=>f.anchors.smokeTop),blockingFootprint:{x:8,y:40,width:49,depth:23,bottom:63}},frames,qa:{dimensions:[192,64],alpha:'0/255 only',colours:qc.count,palette:qc.colours,frameUniqueness:{status:'PASS',distinctFullFrameRGBAHashes:new Set(frames.map(f=>f.rgbaSHA256)).size,pairwiseDiffPixels:diffs},roundTrip:'pending',visualReview:'pending'},createdAt:new Date().toISOString()}],static9UnchangedSnapshot:snapshot};
 fs.writeFileSync(META,JSON.stringify(spec,null,2)+'\n');preview(sheet);console.log(JSON.stringify({file:OUT,sha256:sha(OUT),colours:qc.count,frames:frames.map(f=>({index:f.index,bodyBounds:f.bodyBounds,shadow:f.visibleShadowBounds,colours:f.qa.colours})),differentPixels:diffs}));
}
function verify(){
 const m=JSON.parse(fs.readFileSync(META)),e=m.assets[0],input=read(OUT),file=SCR+'/roundtrip/prop_town_campfire_3f.png',out=read(file);assert.deepEqual([out.width,out.height],[192,64]);assert.deepEqual(input.rgba,out.rgba);assert.equal(sha(file),sha(OUT));assert.deepEqual(fs.readFileSync(file),fs.readFileSync(OUT));assert.equal(sha(m.static9UnchangedSnapshot.manifest),m.static9UnchangedSnapshot.manifestSHA256);for(const e of m.static9UnchangedSnapshot.assets)assert.equal(sha(e.nativePath),e.sha256);
 e.qa.roundTrip={status:'PASS',command:'npm run art -- --out='+SCR+'/roundtrip '+OUT,fullRGBA:true,exactNativePNGBytes:true,sha256:sha(file),dimensions:[192,64],copiedSquareCells:[64,64,64],checkedAt:new Date().toISOString()};m.static9UnchangedCheck='PASS static9 native hashes and manifest bytes unchanged';fs.writeFileSync(META,JSON.stringify(m,null,2)+'\n');console.log('PASS fullRGBA, native bytes/SHA, 3x64 copy, unchanged static9');
}
if(process.argv.includes('--verify'))verify();else make();
