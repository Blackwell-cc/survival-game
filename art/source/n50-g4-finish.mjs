// N50 G4 native candidates. Own fresh guides only; never writes art/incoming or shared manifests.
import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {Raster,read,write,scale,color} from './n50-raster.mjs';
import {area,nearest,bounds} from './n50-normalize.mjs';
const DIR='art/source/n50-g4-pixels', SCR='art/.scratch/n50-g4';
const plan=JSON.parse(fs.readFileSync('art/source/n50-plan.json')).assets;
const generated=JSON.parse(fs.readFileSync('art/source/n50-g4-generation.json'));
const order=generated.map(a=>a.key);
const candidateFile='art/source/n50-g4-candidates.json';
function readRows(){if(!fs.existsSync(candidateFile))return [];const m=JSON.parse(fs.readFileSync(candidateFile));return Array.isArray(m)?m:m.assets;}
function writeRows(assets){fs.writeFileSync(candidateFile,JSON.stringify({task:'N50',group:'river-homes',expectedCount:9,status:'native candidates only; n34 controls canonical import and batch order',assets},null,2)+'\n');}
const rgb=h=>color(h).slice(0,3),sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const dark=['#392925','#572a29','#625650','#4c4447'];
const wood=['#553b29','#744325','#75502f','#916334','#ad7839','#b87121','#c4934a','#d7aa60'];
const stone=['#817166','#9c8b7a','#b7a38d','#cbb69f','#deccb4','#e8cda8','#f2ddbd'];
const cream=['#f5edc9','#dcba92'];
const gold=['#e7a52d','#f5cb54','#fae69c','#f0ac60'];
const leaf=['#384c32','#536733','#71853c','#91a451','#adba64'];
const pink=['#bb527c','#dd7599','#ef9daf','#f3d4cc'];
const blue=['#263346','#34465f','#465b7b','#5b7394','#7792b0','#9bb0c7','#bed0d9'];
const terra=['#7d3328','#9b3f2a','#b94e2d','#cf6032','#df773b','#ec9149','#f0ac60'];
const cloth=['#8b7059','#b28f6b','#caa47c','#dcba92','#e8cda8','#f2ddbd','#f5edc9'];
const palettes={
house_blue:[...dark,...wood,...stone,...cream,...gold,...leaf,...pink,...blue,'#7d3328','#9b3f2a'],
house_green:[...dark,...wood,...stone,...cream,...gold,...leaf,...pink,'#8f9d36','#b6ba5a','#c8c878','#7d3328','#9b3f2a'],
bridge:[...dark,...wood,...stone,...cream,...gold,'#7d3328','#9b3f2a'],
dock:[...dark,...wood,...stone,...cream,...gold,'#7d3328','#9b3f2a'],
well:['#392925','#572a29','#625650','#4c4447','#553b29','#75502f','#916334','#c4934a','#d7aa60','#817166','#9c8b7a','#b7a38d','#cbb69f','#deccb4','#e8cda8','#f2ddbd','#7d3328','#9b3f2a','#b94e2d','#df773b','#f0ac60','#f5edc9','#dcba92'],
windmill:[...dark,...wood,...stone,...cream,...gold,...terra,...cloth],
camp_tent:[...dark,...wood,...cloth,'#7d3328','#9b3f2a','#b94e2d','#cf6032','#df773b','#ec9149','#f0ac60'],
camp_stall:[...dark,...wood,...stone,...cream,...cloth,...gold],
rock_group:['#4c4447','#625650','#75665c','#817166','#938273','#a39280','#b7a38d','#cbb69f','#deccb4','#ead9be','#384c32','#536733','#71853c','#91a451','#adba64','#858158','#9a9a6c','#b6ba5a','#392925','#8b7059','#b28f6b','#dcba92','#f2ddbd']
};
// All source pixel coordinates below were inspected on our fresh raster, not approved concept pixels.
const sourceAnchors={
house_blue:{doorCentre:[744,987],doorBase:[744,1162],chimneyTop:[840,54],lanterns:[[570,890]],windowLights:[[510,528],[345,946]]},
house_green:{doorCentre:[316,935],doorBase:[316,1080],chimneyTop:[668,250],lanterns:[[174,813]],windowLights:[[419,587],[579,896]],laundryLine:[[800,832],[1120,795]]},
bridge:{lanterns:[[290,244],[1161,244],[177,466],[1280,466]],walkableDeck:[[85,726],[280,465],[500,414],[720,400],[940,414],[1160,465],[1370,726],[1370,755],[1160,548],[940,490],[720,476],[500,490],[280,548],[85,755]],railCollisions:[[[290,376],[500,330],[720,310],[940,330],[1161,376]],[[177,676],[400,582],[720,557],[1040,582],[1280,676]]],deckEntryPoints:[[85,740],[1360,740]]},
dock:{boatCentre:[1250,580],boatBow:[1340,828],boatBounds:[1035,249,1475,876],dockEntry:[315,135],mooringPoints:[[287,301],[934,274],[296,600],[965,610]],walkableDeck:[[296,326],[925,326],[962,714],[283,714]]},
well:{bucketCentre:[584,945],lanterns:[],windowLights:[]},
windmill:{doorCentre:[499,1337],doorBase:[499,1443],windowLights:[[500,960]],sailCentre:[500,626],sailTips:[[88,183],[900,199],[88,1038],[882,1074]]},
camp_tent:{doorCentre:[505,832],doorBase:[506,1027],pennant:[601,145],guyRopePegs:[[74,1000],[1181,820],[907,1064]]},
camp_stall:{interaction:[700,1020],counterCentre:[700,889]},
rock_group:{}
};
const floorRules={
house_blue:[.78,.82,27],house_green:[.64,.77,28],bridge:[.70,.65,26],dock:[.34,.60,23],
well:[.72,.78,20],windmill:[.70,.81,30],camp_tent:[.58,.69,32],camp_stall:[.76,.74,27],rock_group:[.77,.75,20]
};
function components(mask,w,h){
 const labels=new Int32Array(w*h),stack=new Int32Array(w*h),counts=[0];let id=0;
 for(let i=0;i<mask.length;i++)if(mask[i]&&!labels[i]){id++;let a=0,b=0;stack[b++]=i;labels[i]=id;while(a<b){const j=stack[a++],x=j%w,y=Math.floor(j/w);for(const k of [x?j-1:-1,x<w-1?j+1:-1,y?j-w:-1,y<h-1?j+w:-1])if(k>=0&&mask[k]&&!labels[k]){labels[k]=id;stack[b++]=k;}}counts[id]=b;}
 return {labels,counts};
}
function clean(source,key){
 const p=read(source),w=p.width,h=p.height,n=w*h,mask=new Uint8Array(n),floor=new Uint8Array(n),r=floorRules[key];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,[R,G,B,A]=p.get(x,y);
 const isFloor=x>w*r[0]&&y>h*r[1]&&R-B<r[2]&&Math.abs(R-G)<35&&Math.abs(G-B)<35;
 if(isFloor&&A>=100)floor[i]=1;
 if(A>=200&&!isFloor)mask[i]=1;
 }
 const cc=components(mask,w,h),largest=Math.max(...cc.counts),min=Math.max(30,Math.floor(largest*.00010)),kept=new Uint8Array(n);
 for(let i=0;i<n;i++)if(cc.counts[cc.labels[i]]>=min&&cc.labels[i])kept[i]=1;
 const body=new Raster(w,h);let keptPixels=0,floorPixels=0;
 for(let i=0;i<n;i++){if(kept[i]){body.rgba.set(p.rgba.subarray(i*4,i*4+3),i*4);body.rgba[i*4+3]=255;keptPixels++;}if(floor[i])floorPixels++;}
 return {source:p,body,floor,bbox:bounds(body),cleanup:{alphaCutoff:200,sourceDimensions:[w,h],keptPixels,floorPixels,minimumComponentPixels:min,transparentOpenings:'preserved; never flood-fill alpha holes',floorRule:r}};
}
function localOutline(p,pal,key){
 const q=new Raster(p.width,p.height);q.rgba.set(p.rgba);
 for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++){const c=p.get(x,y);if(!c[3])continue;const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>x+dx<0||x+dx>=p.width||y+dy<0||y+dy>=p.height||!p.get(x+dx,y+dy)[3]);if(edge){let tone='#625650';if(c[2]>c[0]*1.12&&key==='house_blue')tone='#263346';else if(c[1]>c[0]*1.04)tone='#384c32';else if(c[0]>c[1]*1.22&&c[1]>c[2]*1.10)tone='#572a29';else if(c[0]>c[2]*1.35)tone='#392925';q.put(x,y,nearest(color(tone),pal));}}
 return q;
}
function transformPoint(v,t){return [Math.round((v[0]-t.crop[0])*t.factor+t.offset[0]),Math.round((v[1]-t.crop[1])*t.factor+t.offset[1])];}
function convertAnchors(value,t){
 if(Array.isArray(value)){if(value.length===2&&value.every(Number.isFinite))return transformPoint(value,t);if(value.length===4&&value.every(Number.isFinite))return [...transformPoint(value.slice(0,2),t),...transformPoint(value.slice(2),t)];return value.map(v=>convertAnchors(v,t));}
 return value;
}
function finish(key){
 const spec=plan.find(a=>a.key===key),gen=generated.find(a=>a.key===key),cleaned=clean(gen.guide,key),[W,H]=spec.grid,b=cleaned.bbox;
 const pal=[...new Set(palettes[key])].map(rgb);assert(pal.length+1<=spec.colorLimit);
 const cw=b[2]-b[0]+1,ch=b[3]-b[1]+1,crop=new Raster(cw,ch);
 for(let y=0;y<ch;y++)for(let x=0;x<cw;x++)crop.put(x,y,cleaned.body.get(x+b[0],y+b[1]));
 const margin=Math.max(12,Math.round(W*.07)),f=Math.min((W-margin-4)/cw,(H-6)/ch),w=Math.round(cw*f),h=Math.round(ch*f),small=area(crop,w,h);
 const body0=new Raster(W,H),shadow=new Raster(W,H),ox=Math.floor((W-w-margin*.30)/2);let lowest=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(small.get(x,y)[3]>=150)lowest=Math.max(lowest,y);
 const oy=H-2-lowest,transform={crop:b,factor:f,offset:[ox,oy],sampleSize:[w,h],uniform:true};
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const c=small.get(x,y),xx=x+ox,yy=y+oy;if(c[3]>=150&&xx>=0&&xx<W&&yy>=0&&yy<H)body0.put(xx,yy,nearest(c,pal));}
 let body=localOutline(body0,pal,key);
 // Only identified pixels from this asset's own floor shadow, mapped with the same uniform transform.
 for(let y=0;y<H-2;y++)for(let x=0;x<W-2;x++){
 const sx=Math.round((x-ox)/f+b[0]),sy=Math.round((y-oy)/f+b[1]);if(sx<0||sy<0||sx>=cleaned.source.width||sy>=cleaned.source.height)continue;
 if(cleaned.floor[sy*cleaned.source.width+sx]&&y>H*.76)shadow.put(x,y,'#000000');
 }
 // If the raw guide supplied no opaque shadow, project only its back-footprint ground contact.
 const bb=bounds(body);let visible=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(shadow.get(x,y)[3]&&!body.get(x,y)[3])visible++;
 if(visible<4){const dx=Math.max(5,Math.round(W*.055)),back=H-2-Math.max(4,Math.round(H*.055));for(let y=back;y<H-2;y++)for(let x=Math.floor(W*.52);x<bb[2];x++)if(body.get(x,y)[3]){const xx=Math.min(W-3,x+dx);shadow.put(xx,y,'#000000');}}
 const out=new Raster(W,H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(shadow.get(x,y)[3])out.put(x,y,'#000000');if(body.get(x,y)[3])out.put(x,y,body.get(x,y));}
 fs.mkdirSync(DIR,{recursive:true});fs.mkdirSync(SCR+'/expanded',{recursive:true});fs.mkdirSync(SCR+'/masks',{recursive:true});
 const target=DIR+'/'+spec.file;write(target,out);write(SCR+'/expanded/'+spec.file,scale(out,spec.scale));write(SCR+'/masks/'+key+'-body.png',body);write(SCR+'/masks/'+key+'-shadow.png',shadow);
 const anchors={units:'nativeGridPixels',origin:[Math.floor(W/2),H-2],frontBaseRow:H-2};
 for(const [k,v] of Object.entries(sourceAnchors[key]))anchors[k]=convertAnchors(v,transform);
 const bodyBounds=bounds(body),depth=Math.max(8,Math.round(H*(key==='bridge'?.15:key==='dock'?.24:key==='rock_group'?.25:.15)));
 anchors.blockingFootprint=key==='bridge'?null:{x:bodyBounds[0]+Math.round((bodyBounds[2]-bodyBounds[0])*.10),y:H-1-depth,width:Math.round((bodyBounds[2]-bodyBounds[0])*.80),depth,bottom:H-1};
 if(key==='house_blue')anchors.blockingFootprint={x:31,y:277,width:231,depth:42,bottom:319};
 if(key==='house_green'){anchors.blockingFootprint={x:20,y:247,width:163,depth:32,bottom:279};anchors.additionalBlockers=[{part:'laundry pole only; cloth is not a wall',x:235,y:260,width:9,depth:11}];}
 if(key==='camp_stall'){anchors.blockingFootprint={x:21,y:136,width:151,depth:23,bottom:159};anchors.interaction=[105,158];}
 if(key==='well')anchors.blockingFootprint={x:20,y:119,width:76,depth:20,bottom:139};
 if(key==='windmill')anchors.blockingFootprint={x:64,y:435,width:180,depth:44,bottom:479};
 if(key==='dock'){anchors.blockingFootprint=null;anchors.blockingFootprintNote='Deck is walkable; use mooring-post supports and separate boat bounds, not one filled rectangle across the deck.';anchors.postCollisions=anchors.mooringPoints.map(centre=>({shape:'circle',centre,radius:3}));anchors.boatPlacement={centre:anchors.boatCentre,bow:anchors.boatBow,bounds:anchors.boatBounds};}
 if(key==='bridge'){anchors.railCollisions=anchors.railCollisions.map(points=>({shape:'polyline',points,radius:3,blocksMovement:true}));anchors.blockingFootprintNote='No filled bridge-body rectangle. Use the two rail collision polygons only; walkableDeck stays open.';}
 const colors=new Set();let partial=0,black=0,bodyBlack=0;for(let i=0;i<out.rgba.length;i+=4){if(out.rgba[i+3]!==0&&out.rgba[i+3]!==255)partial++;if(out.rgba[i+3])colors.add('#'+Buffer.from(out.rgba.slice(i,i+3)).toString('hex'));if(out.rgba[i+3]&&out.rgba[i]===0&&out.rgba[i+1]===0&&out.rgba[i+2]===0)black++;if(body.rgba[i+3]&&body.rgba[i]===0&&body.rgba[i+1]===0&&body.rgba[i+2]===0)bodyBlack++;}
 assert.equal(partial,0);assert.equal(bodyBlack,0);assert(colors.size<=spec.colorLimit);assert.equal(bodyBounds[3],H-2);assert(black>0);
 const record={key,status:'native-candidate',candidateNote:'native candidate, not canonical',nativePath:target,candidate:target,plannedTarget:'art/incoming/'+spec.file,worldSize:spec.worldSize,world:spec.worldSize,grid:spec.grid,scale:spec.scale,colorLimit:spec.colorLimit,pin:spec.pin,guide:gen.guide,guideSHA256:gen.rawSHA256,sha256:sha(target),tool:'builtin-imagegen source + native pixel finishing',finishing:{sourceCleanup:cleaned.cleanup,uniformTransform:transform,localOutline:'exactly1 native inner silhouette pixel, local dark hue, body never pureblack',shadow:'Own guide floor shade classified only lower-right; exact black floor-only. Minimal silhouette-footprint projection if original alpha left no visible shadow.'},bodyBounds,visibleShadowBounds:bounds(out,c=>c[3]&&c[0]===0&&c[1]===0&&c[2]===0),anchors,qa:{nativeDimensions:[out.width,out.height],colors:colors.size,palette:[...colors],alpha:'0/255 only',bodyBlackPixels:bodyBlack,visibleBlackFloorShadowPixels:black,frontBase:H-2,roundTrip:'pending',visualReview:'pending'},createdAt:new Date().toISOString()};
 const file=candidateFile,all=readRows();
 const index=all.findIndex(e=>e.key===key);if(index>=0)all[index]=record;else all.push(record);all.sort((a,b)=>order.indexOf(a.key)-order.indexOf(b.key));writeRows(all);console.log(JSON.stringify({key,colors:colors.size,bodyBounds,visibleShadowBounds:record.visibleShadowBounds,transform}));
}
function verify(keys){
 const file=candidateFile,all=readRows();
 for(const key of keys){const e=all.find(x=>x.key===key),a=read(e.candidate),b=read(SCR+'/roundtrip/'+e.plannedTarget.split('/').at(-1));assert.equal(a.width,b.width);assert.equal(a.height,b.height);assert.deepEqual(a.rgba,b.rgba);e.qa.roundTrip={status:'PASS',command:'npm run art -- --min-grid='+Math.min(...e.grid)+' --out='+SCR+'/roundtrip '+SCR+'/expanded/'+e.plannedTarget.split('/').at(-1),exactRGBA:true,dimensions:[b.width,b.height],sourceScale:e.scale,checkedAt:new Date().toISOString()};console.log(key+' roundtrip PASS exactRGBA');}
 writeRows(all);
}
function preview(keys){
 const red=read('art/incoming/prop_town_house_red.png'),redN=area(red,300,320),heroSheet=read('art/style-test/n47/hero_warrior_default_idle_2f.png'),cols=3,cellW=850,cellH=560,out=new Raster(cellW*cols,cellH*Math.ceil(keys.length/cols),'#c9c6a8');
 const put=(p,dx,dy,opacity=1)=>{for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++){const c=p.get(x,y);if(!c[3])continue;const xx=dx+x,yy=dy+y;if(xx<0||yy<0||xx>=out.width||yy>=out.height)continue;if(c[0]===0&&c[1]===0&&c[2]===0){const under=out.get(xx,yy);out.put(xx,yy,[...under.slice(0,3).map(v=>Math.round(v*.8)),255]);}else out.put(xx,yy,[c[0],c[1],c[2],255]);}};
 const hero=new Raster(128,128);for(let y=0;y<128;y++)for(let x=0;x<128;x++)hero.put(x,y,heroSheet.get(x,y));
 keys.forEach((key,i)=>{const c=read(DIR+'/prop_town_'+key+'.png'),sx=(i%cols)*cellW,sy=Math.floor(i/cols)*cellH,base=sy+510;out.rect(sx,base+1,cellW,2,'#817166');put(redN,sx+12,base-318);put(c,sx+340,base-(c.height-2));put(hero,sx+700,base-108);});
 write(SCR+'/native-review-all9.png',out);console.log(SCR+'/native-review-all9.png order: '+keys.join(','));
}
const args=process.argv.slice(2),mode=args[0]?.startsWith('--')?args.shift():'finish',keys=args.length?args:order;
if(mode==='--verify')verify(keys);else if(mode==='--preview')preview(keys);else for(const key of keys)finish(key);
