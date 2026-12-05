// N50 shops-plaza support: normalize only our NEW raster guides into native candidates.
// No canonical writes. n34 remains responsible for accepting/importing art/incoming.
import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {Raster,read,write,scale,color,paste} from './n50-raster.mjs';
import {area,nearest,bounds,materialPalettes} from './n50-normalize.mjs';

const ROOT='art/source/n50-g3-pixels', META='art/source/n50-g3-candidates.json';
const SCRATCH='art/.scratch/n50-g3';
const guides=JSON.parse(fs.readFileSync('art/source/n50-g3-generation.json','utf8'));
const plan=JSON.parse(fs.readFileSync('art/source/n50-plan.json','utf8')).assets;
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const hex=c=>'#'+Array.from(c.slice(0,3),v=>v.toString(16).padStart(2,'0')).join('');
const copy=p=>{const q=new Raster(p.width,p.height);q.rgba.set(p.rgba);return q;};
const roofRed=['#7d3328','#9b3f2a','#b94e2d','#cf6032','#df773b','#ec9149','#f0ac60'];
const roofBlue=['#293650','#3b4f79','#4c6393','#617cb0','#7893bf','#9bb0ce','#c5d1db'];
const purple=['#452d4e','#62355f','#7f417c','#9a519b','#b36ab2','#ca86c4','#e2add9'];
const mirror=['#285766','#427e93','#69a5bb','#8fc9d5','#c9e8e7'];
const boards=['#392925','#572a29','#625650','#8b7059','#553b29','#75502f','#916334','#ad7839','#c4934a','#d7aa60','#b28f6b','#caa47c','#dcba92','#e8cda8','#f2ddbd','#744325','#b87121','#e7a52d','#f5cb54','#fae69c','#7d3328','#b94e2d','#df773b'];
function paletteFor(a){
 let p=[...materialPalettes.houseRed];
 if(a.key==='potion_shop')p=p.filter(c=>!roofRed.includes(c)).concat(purple.slice(0,6),mirror.slice(0,4));
 if(a.key==='class_hall'||a.key==='stall_blue')p=p.filter(c=>!roofRed.includes(c)).concat(roofBlue);
 if(a.key==='wardrobe_tent')p=p.filter(c=>!roofRed.includes(c)&&!['#536733','#71853c','#91a451','#adba64','#bb527c','#dd7599','#ef9daf','#f3d4cc'].includes(c)).concat(purple,mirror);
 if(a.key==='stall_green')p=p.filter(c=>!roofRed.includes(c)).concat(['#34482c','#49612d','#637b32','#80933c','#a0ad50','#bdc36b','#d6d89a']);
 if(a.colorLimit===24)p=[...boards];
 assert(p.length+1<=a.colorLimit,`${a.key} palette reserve for black shadow`);
 return p.map(c=>Array.from(color(c).slice(0,3)));
}

function components(mask,w,h){
 const labels=new Int32Array(w*h),queue=new Int32Array(w*h),counts=[0],boxes=[null];let id=0;
 for(let i=0;i<mask.length;i++)if(mask[i]&&!labels[i]){
  id++;let head=0,tail=0,count=0,x0=w,y0=h,x1=-1,y1=-1;labels[i]=id;queue[tail++]=i;
  while(head<tail){const j=queue[head++],x=j%w,y=Math.floor(j/w);count++;x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);
   for(const k of[x?j-1:-1,x<w-1?j+1:-1,y?j-w:-1,y<h-1?j+w:-1])if(k>=0&&mask[k]&&!labels[k]){labels[k]=id;queue[tail++]=k;}}
  counts[id]=count;boxes[id]=[x0,y0,x1,y1];
 }
 return {labels,counts,boxes};
}
function cleanSource(file){
 const p=read(file),w=p.width,h=p.height,n=w*h,mask=new Uint8Array(n);
 // Neutral charcoal is floor shadow. Dark coloured roof/timber pixels are retained.
 const neutralDark=c=>Math.max(c[0],c[1],c[2])<72&&Math.max(c[0],c[1],c[2])-Math.min(c[0],c[1],c[2])<27;
 for(let i=0;i<n;i++){const c=p.rgba.subarray(i*4,i*4+4);if(c[3]>=180&&!neutralDark(c))mask[i]=1;}
 const cs=components(mask,w,h);let main=0;for(let i=1;i<cs.counts.length;i++)if(cs.counts[i]>(cs.counts[main]||0))main=i;assert(main,'body component');
 const bm=new Uint8Array(n);for(let i=0;i<n;i++)if(cs.labels[i]===main)bm[i]=1;
 const outside=new Uint8Array(n),queue=new Int32Array(n);let head=0,tail=0;
 const push=i=>{if(!bm[i]&&!outside[i]){outside[i]=1;queue[tail++]=i;}};
 for(let x=0;x<w;x++){push(x);push((h-1)*w+x);}for(let y=0;y<h;y++){push(y*w);push(y*w+w-1);}
 while(head<tail){const i=queue[head++],x=i%w,y=Math.floor(i/w);if(x)push(i-1);if(x<w-1)push(i+1);if(y)push(i-w);if(y<h-1)push(i+w);}
 let cavities=0;for(let i=0;i<n;i++)if(!bm[i]&&!outside[i]){bm[i]=1;cavities++;}
 const bb=cs.boxes[main],bw=bb[2]-bb[0]+1,bh=bb[3]-bb[1]+1,sm=new Uint8Array(n);
 for(let y=Math.floor(bb[1]+bh*.72);y<Math.min(h,bb[3]+Math.ceil(bh*.06)+1);y++)for(let x=Math.floor(bb[0]+bw*.52);x<Math.min(w,bb[2]+Math.ceil(bw*.17)+1);x++){
  const i=y*w+x,c=p.get(x,y);if(outside[i]&&c[3]>=32&&neutralDark(c))sm[i]=1;}
 const sc=components(sm,w,h);let mainShadow=0;for(let i=1;i<sc.counts.length;i++)if(sc.counts[i]>(sc.counts[mainShadow]||0))mainShadow=i;
 let crop=[...bb];if(mainShadow){const sb=sc.boxes[mainShadow];crop=[Math.min(bb[0],sb[0]),Math.min(bb[1],sb[1]),Math.max(bb[2],sb[2]),Math.max(bb[3],sb[3])];}
 const cw=crop[2]-crop[0]+1,ch=crop[3]-crop[1]+1,body=new Raster(cw,ch),shadow=new Raster(cw,ch);
 for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){const sx=x+crop[0],sy=y+crop[1],i=sy*w+sx;if(bm[i]){const c=p.get(sx,sy);body.put(x,y,[c[0]||57,c[1]||41,c[2]||37,255]);}if(mainShadow&&sc.labels[i]===mainShadow)shadow.put(x,y,'#000000');}
 return {body,shadow,crop,sourceSize:[w,h],cleanup:{alphaThreshold:180,mainBodyPixels:cs.counts[main],enclosedDarkCavities:cavities,sourceShadowPixels:sc.counts[mainShadow]||0,discardedOtherComponents:true,lowAlphaMatteRemoved:true}};
}
function outline(p,pal){
 const q=copy(p),has=(x,y)=>x>=0&&y>=0&&x<p.width&&y<p.height&&p.get(x,y)[3];
 for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++){const c=p.get(x,y);if(!c[3])continue;
  if(!has(x-1,y)||!has(x+1,y)||!has(x,y-1)||!has(x,y+1)){
   const[r,g,b]=c,dark=b>r*1.12?'#293650':r>g*1.14&&b>g*1.15?'#452d4e':g>r*1.05?'#384c32':r>g*1.22&&g>b*1.1?'#572a29':Math.max(r,g,b)-Math.min(r,g,b)<35?'#625650':'#392925';
   q.put(x,y,nearest(color(dark),pal));
  }
 }
 return q;
}
const rawAnchors={
 inn:{doorCentre:[560,935],doorBase:[560,1040],chimneyTop:[300,91],lanterns:[[657,861]],windowLights:[[283,470],[610,488],[954,470],[284,857],[853,857]],footprint:[140,1010,1040,1105]},
 potion_shop:{doorCentre:[334,979],doorBase:[334,1130],chimneyTop:[308,113],lanterns:[[471,850]],windowLights:[[565,565]],footprint:[175,1060,1000,1190]},
 smithy:{doorCentre:[478,895],doorBase:[478,1030],chimneyTop:[343,102],lanterns:[[584,793]],windowLights:[[280,792]],forgeLight:[780,855],footprint:[147,967,1180,1060]},
 class_hall:{doorCentre:[639,921],doorBase:[639,1040],chimneyTop:[380,121],lanterns:[[479,839],[800,839]],windowLights:[[642,455],[574,606],[730,606],[231,685],[1066,685],[233,900],[1060,900]],footprint:[112,1000,1250,1092]},
 guild_house:{doorCentre:[584,950],doorBase:[584,1080],chimneyTop:[312,121],lanterns:[[411,871],[746,871]],windowLights:[],footprint:[110,1060,1090,1142]},
 wardrobe_tent:{doorCentre:[569,843],doorBase:[569,1015],chimneyTop:null,lanterns:[],windowLights:[],mirrorCentre:[835,900],footprint:[149,944,1073,1075]},
 stall_red:{doorCentre:null,doorBase:null,chimneyTop:null,lanterns:[[159,618]],windowLights:[],counterCentre:[656,844],footprint:[199,1030,1057,1114]},
 stall_blue:{doorCentre:null,doorBase:null,chimneyTop:null,lanterns:[],windowLights:[],counterCentre:[643,800],footprint:[252,955,1030,1043]},
 stall_green:{doorCentre:null,doorBase:null,chimneyTop:null,lanterns:[],windowLights:[],counterCentre:[600,856],footprint:[150,987,966,1080]},
 quest_board:{doorCentre:null,doorBase:null,chimneyTop:null,lanterns:[],windowLights:[],noticeCentre:[515,834],footprint:[181,1170,854,1289]},
 market_board:{doorCentre:null,doorBase:null,chimneyTop:null,lanterns:[],windowLights:[],noticeCentre:[494,668],footprint:[156,1118,940,1250]},
};
function mapAnchors(key,clean,fit,body){
 const r=rawAnchors[key];assert(r,`raw landmarks missing ${key}`);const[ox,oy]=fit.placement,[cx,cy]=clean.crop,f=fit.factor;
 const point=xy=>{if(!xy)return null;const x=Math.round((xy[0]-cx)*f+ox),y=Math.round((xy[1]-cy)*f+oy);assert(x>=0&&x<body.width&&y>=0&&y<body.height,`${key} anchor out of bounds`);
  if(body.get(x,y)[3])return[x,y];for(let d=1;d<9;d++)for(let yy=y-d;yy<=y+d;yy++)for(let xx=x-d;xx<=x+d;xx++)if(xx>=0&&yy>=0&&xx<body.width&&yy<body.height&&body.get(xx,yy)[3])return[xx,yy];throw Error(`${key} anchor not on body ${xy}`);};
 const fp=r.footprint,l=Math.round((fp[0]-cx)*f+ox),t=Math.round((fp[1]-cy)*f+oy),right=Math.round((fp[2]-cx)*f+ox),bottom=Math.min(body.height-1,Math.round((fp[3]-cy)*f+oy));
 const a={units:'nativeGridPixels',origin:[body.width/2,body.height-2],frontBaseRow:body.height-2,doorCentre:point(r.doorCentre),doorBase:point(r.doorBase),chimneyTop:point(r.chimneyTop),lanterns:(r.lanterns||[]).map(point),windowLights:(r.windowLights||[]).map(point),gatePassage:null,blockingFootprint:{x:l,y:t,width:right-l+1,depth:bottom-t+1,bottom:bottom+1,anchor:[body.width/2,body.height-2]},sourceLandmarks:r,method:'Manual landmarks visually located on new own raster, transformed into fitted native grid; light/door points verified opaque body pixels'};
 for(const k of ['forgeLight','mirrorCentre','counterCentre','noticeCentre'])if(r[k])a[k]=point(r[k]);a.interaction=[a.doorCentre?.[0]??a.counterCentre?.[0]??a.noticeCentre?.[0]??body.width/2,body.height-2];return a;
}
function stats(p){
 const colors=new Set();let black=0,opaque=0;for(let i=0;i<p.rgba.length;i+=4){const c=p.rgba.subarray(i,i+4);assert(c[3]===0||c[3]===255,'binary alpha');if(c[3]){opaque++;colors.add(hex(c));if(c[0]===0&&c[1]===0&&c[2]===0)black++;}else assert(c[0]===0&&c[1]===0&&c[2]===0,'transparent RGB zero');}
 return {colors:[...colors].sort(),colorCount:colors.size,blackPixels:black,opaquePixels:opaque,transparentPixels:p.width*p.height-opaque};
}
function converterQA(a,p){
 const input=`${SCRATCH}/expanded/${a.key}`,output=`${SCRATCH}/converted/${a.key}`;fs.mkdirSync(input,{recursive:true});write(`${input}/${a.file}`,scale(p,a.scale));
 const cmd=`npm run art -- --in=${input} --out=${output} --min-grid=${Math.min(...a.grid)}`;
 const run=spawnSync('cmd.exe',['/d','/s','/c',cmd],{encoding:'utf8'});assert.equal(run.status,0,run.stdout+'\n'+run.stderr);
 const q=read(`${output}/${a.file}`);assert.equal(q.width,a.grid[0]);assert.equal(q.height,a.grid[1]);assert.deepEqual(q.rgba,p.rgba,'converter native RGBA');
 const expanded=read(`${input}/${a.file}`);let checked=0;for(let y=0;y<expanded.height;y++)for(let x=0;x<expanded.width;x++){assert.deepEqual(expanded.get(x,y),p.get(Math.floor(x/a.scale),Math.floor(y/a.scale)));checked++;}
 return {command:cmd,exitCode:run.status,returnedGrid:[q.width,q.height],fullExpandedPixelsCompared:checked,pipelineRGBA:'identical to native candidate',exactWholeNumberExpansion:true,stdout:run.stdout.trim()};
}
export function finish(key){
 const a=plan.find(a=>a.key===key),g=guides.find(g=>g.key===key);assert(a&&g);assert.equal(hash(g.guide),g.guideSha256,'source guide hash');
 const clean=cleanSource(g.guide),[W,H]=a.grid,pal=paletteFor(a),f=Math.min((W-14)/clean.body.width,(H-5)/clean.body.height),w=Math.round(clean.body.width*f),h=Math.round(clean.body.height*f),small=area(clean.body,w,h),shade=area(clean.shadow,w,h),ox=Math.floor((W-w)/2);
 let lowest=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(small.get(x,y)[3]>=150)lowest=Math.max(lowest,y);assert(lowest>=0);
 const oy=H-2-lowest,body0=new Raster(W,H),shadow=new Raster(W,H);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const xx=x+ox,yy=y+oy;if(xx<0||yy<0||xx>=W||yy>=H)continue;if(small.get(x,y)[3]>=150)body0.put(xx,yy,nearest(small.get(x,y),pal));if(shade.get(x,y)[3]>=100&&yy<H-2)shadow.put(xx,yy,'#000000');}
 const body=outline(body0,pal),out=new Raster(W,H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(shadow.get(x,y)[3])out.put(x,y,'#000000');if(body.get(x,y)[3])out.put(x,y,body.get(x,y));}
 const fit={uniform:true,factor:f,placement:[ox,oy,w,h]},bb=bounds(body),sb=bounds(out,c=>c[3]&&!c[0]&&!c[1]&&!c[2]),proof=stats(out),bodyProof=stats(body);assert.equal(bodyProof.blackPixels,0);assert.equal(bb[3],H-2);assert(proof.colorCount<=a.colorLimit);assert(proof.blackPixels>0,`${key} needs floor shadow`);
 const nativePath=`${ROOT}/${a.file}`;write(nativePath,out);write(`${SCRATCH}/masks/${key}-body.png`,body);write(`${SCRATCH}/masks/${key}-shadow.png`,shadow);
 const record={key,status:'native-candidate',nativePath,plannedTarget:`art/incoming/${a.file}`,sha256:hash(nativePath),grid:a.grid,world:a.worldSize,scale:a.scale,colorLimit:a.colorLimit,pin:a.pin,anchors:mapAnchors(key,clean,fit,body),bodyBounds:bb,visibleShadowBounds:sb,visibleBlackShadowPixels:proof.blackPixels,bodyBlackPixels:0,frontBase:H-2,palette:proof.colors,colors:proof.colorCount,alpha:'0/255',provenance:{guide:g.guide,guideSha256:g.guideSha256,tool:'builtin-imagegen',freshRasterOnly:true,conceptPixelsUsed:false},sourceSize:clean.sourceSize,sourceCrop:clean.crop,sourceCleanup:clean.cleanup,fit,validation:converterQA(a,out),canonicalCountByHelper:0};
 const meta=fs.existsSync(META)?JSON.parse(fs.readFileSync(META,'utf8')):{task:'N50',group:'shops-plaza',expectedCount:11,status:'native-candidate',note:'Native pixel candidates only. n34 reviews, expands, imports and validates canonical assets in required group order.',assets:[]};meta.assets=meta.assets.filter(v=>v.key!==key).concat(record);meta.assets.sort((l,r)=>guides.findIndex(g=>g.key===l.key)-guides.findIndex(g=>g.key===r.key));fs.writeFileSync(META,JSON.stringify(meta,null,2)+'\n');
 console.log(JSON.stringify({key,grid:a.grid,colors:proof.colorCount,black:proof.blackPixels,bodyBounds:bb,shadowBounds:sb,sha256:record.sha256,qa:'PASS'}));return record;
}
export function review(){
 if(!fs.existsSync(META))return;const meta=JSON.parse(fs.readFileSync(META,'utf8')),entries=meta.assets.map(a=>({key:a.key,image:read(a.nativePath)}));
 const houseFull=read('art/incoming/prop_town_house_red.png'),house=new Raster(300,320);for(let y=0;y<320;y++)for(let x=0;x<300;x++)house.put(x,y,houseFull.get(x*3,y*3));
 const heroes=read('art/style-test/n47/hero_warrior_default_idle_2f.png'),hero=new Raster(128,128);for(let y=0;y<128;y++)for(let x=0;x<128;x++)hero.put(x,y,heroes.get(x,y));
 const cols=3,cw=1050,ch=540,out=new Raster(cw*cols,ch*Math.ceil(entries.length/cols),'#62704d');
 entries.forEach((a,i)=>{const col=i%cols,row=Math.floor(i/cols),base=row*ch+500;paste(out,a.image,col*cw+10,base-a.image.height+2);paste(out,house,col*cw+590,base-318);paste(out,hero,col*cw+910,base-108);});
 write('art/source/n50-g3-review.png',out);
}
if(process.argv[1]?.endsWith('n50-g3-finish.mjs')){for(const key of process.argv.slice(2))finish(key);review();}
