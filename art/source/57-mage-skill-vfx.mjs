// N52 original, code-drawn HD pixel VFX. Canonical pixels are binary-alpha;
// smooth scaling / additive blending below belong only to review composites.
// Run: node art/source/57-mage-skill-vfx.mjs --group=cast|frost-a|frost-b|fire|all
// --preview-only rebuilds review files from the current manifest without redrawing art.
import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const codec=fs.readFileSync('tools/pixelate.mjs','utf8').replace(/main\(\); \/\/ last[^\n]*/,'export {readPng,writePng};');
const {readPng,writePng}=await import('data:text/javascript;base64,'+Buffer.from(codec).toString('base64'));
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const hex=h=>[...h.replace('#','').match(/../g).map(x=>parseInt(x,16)),255];
const ICE=['#142a5c','#1d4f8f','#2f86c8','#5cc8f0','#a8ecff','#e6fbff','#ffffff'];
const FIRE=['#5a1e1e','#b8301e','#f05a28','#ff9a2e','#ffd34d','#fff3b0','#ffffff'];
const LIGHT={frost:['#5cc8f0','#a8ecff','#e6fbff','#ffffff'],fire:['#ff9a2e','#ffd34d','#fff3b0','#ffffff'],arcane:['#b9a6ff','#e8ddff','#ffffff'],storm:['#ffd34d','#fff27a','#fffbd0','#ffffff']};
class Pixels{
 constructor(w,h,c){this.width=w;this.height=h;this.rgba=Buffer.alloc(w*h*4);if(c)this.rect(0,0,w,h,c);}
 put(x,y,c){x=Math.round(x);y=Math.round(y);if(x>=0&&y>=0&&x<this.width&&y<this.height)this.rgba.set(typeof c==='string'?hex(c):c,(y*this.width+x)*4);}
 rect(x,y,w,h,c){for(let yy=Math.ceil(y);yy<y+h;yy++)for(let xx=Math.ceil(x);xx<x+w;xx++)this.put(xx,yy,c);}
 ellipse(cx,cy,rx,ry,c){for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++)if(((x-cx)/rx)**2+((y-cy)/ry)**2<=1)this.put(x,y,c);}
 line(x0,y0,x1,y1,c,w=1){const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0));for(let i=0;i<=Math.ceil(n);i++){const t=n?i/Math.ceil(n):0,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t;if(w<=1)this.put(x,y,c);else this.ellipse(x,y,w/2,w/2,c);}}
 polygon(points,c){let minY=Math.min(...points.map(p=>p[1])),maxY=Math.max(...points.map(p=>p[1]));for(let y=Math.ceil(minY);y<=maxY;y++)for(let x=Math.floor(Math.min(...points.map(p=>p[0])));x<=Math.max(...points.map(p=>p[0]));x++){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const [a,b]=points[i],[u,v]=points[j];if((b>y)!==(v>y)&&x<(u-a)*(y-b)/(v-b)+a)inside=!inside;}if(inside)this.put(x,y,c);}}
 ring(cx,cy,r,c,w=1,ry=r,start=0,end=Math.PI*2){for(let y=Math.floor(cy-ry-w);y<=cy+ry+w;y++)for(let x=Math.floor(cx-r-w);x<=cx+r+w;x++){const dx=(x-cx)/r,dy=(y-cy)/ry,dist=Math.sqrt(dx*dx+dy*dy),a=(Math.atan2(dy,dx)+Math.PI*2)%(Math.PI*2);if(Math.abs(dist-1)<=w/(2*r)&&a>=start&&a<=end)this.put(x,y,c);}}
}
const crop=(p,x,y,w,h)=>{const d=new Pixels(w,h);for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){const i=((y+yy)*p.width+x+xx)*4;d.put(xx,yy,p.rgba.subarray(i,i+4));}return d;};
function blit(d,s,dx,dy,k=1,mode='normal',opacity=1,ky=k){for(let y=0;y<Math.round(s.height*ky);y++)for(let x=0;x<Math.round(s.width*k);x++){const i=(Math.min(s.height-1,Math.floor(y/ky))*s.width+Math.min(s.width-1,Math.floor(x/k)))*4,a=s.rgba[i+3]/255*opacity,xx=Math.round(dx+x),yy=Math.round(dy+y);if(!a||xx<0||yy<0||xx>=d.width||yy>=d.height)continue;const j=(yy*d.width+xx)*4;if(mode==='add'){for(let c=0;c<3;c++)d.rgba[j+c]=Math.min(255,d.rgba[j+c]+s.rgba[i+c]*a);d.rgba[j+3]=255;}else if(opacity<1&&d.rgba[j+3]){for(let c=0;c<3;c++)d.rgba[j+c]=Math.round(d.rgba[j+c]*(1-a)+s.rgba[i+c]*a);d.rgba[j+3]=255;}else d.rgba.set(s.rgba.subarray(i,i+4),j);}}
function scaled(p,k){const d=new Pixels(p.width*k,p.height*k);blit(d,p,0,0,k);return d;}
function diamond(p,cx,cy,rx,ry,c){p.polygon([[cx,cy-ry],[cx+rx,cy],[cx,cy+ry],[cx-rx,cy]],c);}
function sparkle(p,x,y,r,c){p.line(x-r,y,x+r,y,c);p.line(x,y-r,x,y+r,c);if(r>3)diamond(p,x,y,2,2,c);}
function spoke(p,cx,cy,r,a,c,w=1){p.line(cx,cy,cx+Math.cos(a)*r,cy+Math.sin(a)*r,c,w);}
function snowflake(p,cx,cy,r,c,w=1){for(let i=0;i<6;i++){const a=i*Math.PI/3,ex=cx+Math.cos(a)*r,ey=cy+Math.sin(a)*r;p.line(cx,cy,ex,ey,c,w);for(const t of [.52,.78])for(const side of [-1,1]){const bx=cx+Math.cos(a)*r*t,by=cy+Math.sin(a)*r*t;p.line(bx,by,bx+Math.cos(a+side*2.1)*r*.19,by+Math.sin(a+side*2.1)*r*.19,c,w);}}}
function star(p,cx,cy,r,n,c,inner=.42,rotation=-Math.PI/2){const pts=[];for(let i=0;i<n*2;i++){const rr=i%2?r*inner:r,a=rotation+i*Math.PI/n;pts.push([cx+Math.cos(a)*rr,cy+Math.sin(a)*rr]);}p.polygon(pts,c);}
function drawCastCircle(element){const p=new Pixels(128,128),r=LIGHT[element],cx=64,cy=64;p.ring(cx,cy,57,r[1],1.2);p.ring(cx,cy,39,r[0],1);for(let i=0;i<12;i++){const a=i*Math.PI/6;const x=cx+Math.cos(a)*47,y=cy+Math.sin(a)*47;if(i%2)diamond(p,x,y,2,3,r.at(-1));else{p.line(cx+Math.cos(a)*44,cy+Math.sin(a)*44,cx+Math.cos(a)*50,cy+Math.sin(a)*50,r[1]);p.ring(cx,cy,53,r[0],1,53,(a+.04)%(Math.PI*2),Math.min(Math.PI*2,a+.25));}}
 if(element==='frost'){snowflake(p,cx,cy,24,r[1]);diamond(p,cx,cy,6,8,r.at(-1));}
 if(element==='fire'){for(let i=0;i<3;i++){const x=49+i*15;p.polygon([[x-6,77],[x-7,65],[x,52-i%2*7],[x-1,64],[x+7,68],[x+6,77]],r[0]);p.polygon([[x-3,76],[x,62],[x+4,73],[x+2,78]],r[2]);}}
 if(element==='arcane'){star(p,cx,cy,25,8,r[0],.22);star(p,cx,cy,14,4,r[2],.25);for(let i=0;i<4;i++)diamond(p,cx+Math.cos(i*Math.PI/2)*28,cy+Math.sin(i*Math.PI/2)*28,2,2,r[1]);}
 if(element==='storm'){p.polygon([[68,39],[48,66],[61,65],[55,87],[80,57],[66,58]],r[1]);p.line(68,42,56,62,r[3]);for(let i=0;i<4;i++)sparkle(p,46+i%2*35,46+Math.floor(i/2)*35,3,r[2]);}
 return p;}
function drawOrb(element,fi){const p=new Pixels(64,64),r=LIGHT[element],cx=32,cy=32;const phase=['drifting sparks','converging streams','broken orbit and seed','condensed elemental core','peak gathering aura','release flash'][fi];
 const angles=[-.8,.5,1.8,2.8,4.0,5.0];
 if(fi<3){for(let i=0;i<6;i++){const a=angles[i]+fi*.22,rr=[25,21,17][fi],x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr;if(fi===0)diamond(p,x,y,i%2?1:2,i%2?2:1,r[1]);else{p.line(x+Math.cos(a+.5)*7,y+Math.sin(a+.5)*7,x,y,r[0]);diamond(p,x,y,2,2,r[2]);}}}
 if(fi===1){sparkle(p,cx,cy,4,r[1]);}
 if(fi===2){p.ring(cx,cy,11,r[1],1,10,.25,2.7);p.ring(cx,cy,14,r[0],1,14,3.4,5.8);diamond(p,cx,cy,6,8,r[2]);diamond(p,cx-1,cy-2,2,3,r.at(-1));}
 if(fi===3){if(element==='frost'){star(p,cx,cy,13,6,r[0],.58);diamond(p,cx,cy,8,10,r[1]);diamond(p,cx-2,cy-3,4,5,r[3]);snowflake(p,cx,cy,18,r[1]);}else{p.polygon([[20,42],[18,31],[26,17],[25,28],[33,14],[35,28],[43,23],[45,37],[38,45],[27,46]],r[0]);p.polygon([[25,40],[27,28],[32,23],[37,34],[35,42]],r[2]);p.ellipse(31,36,3,5,r[3]);}for(let i=0;i<4;i++){const a=i*Math.PI/2+.3;diamond(p,cx+Math.cos(a)*23,cy+Math.sin(a)*23,2,3,r[1]);}}
 if(fi===4){if(element==='frost'){star(p,cx,cy,21,6,r[0],.28);p.ring(cx,cy,25,r[1],1,25,.2,1.7);p.ring(cx,cy,24,r[1],1,24,3.3,5.7);diamond(p,cx,cy,11,15,r[2]);diamond(p,cx-2,cy-3,6,8,r[3]);}else{for(let i=0;i<5;i++){const a=i*Math.PI*2/5-1.4,x=cx+Math.cos(a)*13,y=cy+Math.sin(a)*13;p.polygon([[cx,cy],[x+Math.cos(a+1.2)*7,y+Math.sin(a+1.2)*7],[cx+Math.cos(a+.3)*26,cy+Math.sin(a+.3)*26],[x+Math.cos(a-1.2)*6,y+Math.sin(a-1.2)*6]],r[0]);}p.ellipse(cx,cy,12,14,r[1]);p.ellipse(cx-2,cy-3,8,10,r[2]);p.ellipse(cx-3,cy-4,4,6,r[3]);}}
 if(fi===5){star(p,cx,cy,28,8,r[1],.17);star(p,cx,cy,19,4,r[2],.3,.35);diamond(p,cx,cy,9,12,r[3]);for(let i=0;i<6;i++){const a=i*Math.PI/3+.2;diamond(p,cx+Math.cos(a)*26,cy+Math.sin(a)*26,1,2,r[2]);}}
 return {p,phase};}
const manifestPath='docs/art-previews/n52-mage-vfx.json';
let manifest=fs.existsSync(manifestPath)?JSON.parse(fs.readFileSync(manifestPath,'utf8')):{task:'N52',status:'pilot for owner review',source:'art/source/57-mage-skill-vfx.mjs',method:'original code-drawn pixel shapes; no external image sources',targetFileCount:28,numberingNote:'Prompt has26 numbered entries plus unnumbered frost_hit and frost_ground =28files.',assets:[]};
function save(file,frames,{grid,scale=1,kind,element,group,phases,peakFrame=0,notes=''}={}){const sheet=frames.length>1;const p=sheet?new Pixels(frames[0].width*frames.length,frames[0].height):scaled(frames[0],scale);if(sheet)frames.forEach((f,i)=>blit(p,f,i*f.width,0));const path='art/incoming/'+file;writePng(path,p.width,p.height,p.rgba);const colors=new Set(),meta=[];for(let i=0;i<p.rgba.length;i+=4){assert(p.rgba[i+3]===0||p.rgba[i+3]===255);if(p.rgba[i+3])colors.add('#'+p.rgba.subarray(i,i+3).toString('hex'));}assert(colors.size<=32);for(const [index,f]of frames.entries()){let count=0,b=[f.width,f.height,-1,-1];for(let y=0;y<f.height;y++)for(let x=0;x<f.width;x++)if(f.rgba[(y*f.width+x)*4+3]){count++;b=[Math.min(b[0],x),Math.min(b[1],y),Math.max(b[2],x),Math.max(b[3],y)];}meta.push({index,phase:phases?.[index]||'static',opaquePixels:count,bounds:b,rgbaSha256:crypto.createHash('sha256').update(f.rgba).digest('hex')});}const a={file,path,kind,element,group,grid:sheet?[p.width,p.height]:grid||[frames[0].width,frames[0].height],scale:sheet?1:scale,cell:sheet?frames[0].width:null,frameCount:frames.length,frames:meta,peakFrame,colors:colors.size,palette:[...colors],size:[p.width,p.height],sha256:sha(path),notes};manifest.assets=manifest.assets.filter(x=>x.file!==file);manifest.assets.push(a);console.log('N52 '+file+' '+p.width+'x'+p.height+' '+colors.size+'colors '+kind);}
const arg=process.argv.find(x=>x.startsWith('--group='))?.slice(8)||'all';
if(!process.argv.includes('--preview-only')&&(arg==='cast'||arg==='all')){
 for(const e of ['frost','fire','arcane','storm'])save('fx_cast_circle_'+e+'.png',[drawCastCircle(e)],{grid:[128,128],scale:4,kind:'light',element:e,group:'cast',notes:'Thin ring, abstract marks, element-specific centre motif; additive at runtime.'});
 for(const e of ['frost','fire']){const frames=Array.from({length:6},(_,i)=>drawOrb(e,i));save('fx_cast_orb_'+e+'_6f.png',frames.map(x=>x.p),{kind:'light',element:e,group:'cast',phases:frames.map(x=>x.phase),peakFrame:5,notes:'Convergence streams, elemental condensation, release star are separately drawn poses, not scaled copies.'});}
}
// Additional frost and fire groups are added below as separate production batches.

// Review bitmap labels reuse the project's own original tiny UI alphabet.
const art=fs.readFileSync('art/source/08-gear-icons.mjs','utf8'),gs=art.indexOf('const glyphs='),ge=art.indexOf('\nconst preview=',gs);
const {glyphs}=await import('data:text/javascript;base64,'+Buffer.from(art.slice(0,art.indexOf('const items=['))+art.slice(gs,ge)+'\nexport {glyphs};').toString('base64'));
function text(p,str,x,y,k=1,c='#e6fbff'){for(const ch of str.toUpperCase()){const a=glyphs[ch];if(a)for(let yy=0;yy<7;yy++)for(let xx=0;xx<5;xx++)if(a[yy][xx]==='1')p.rect(x+xx*k,y+yy*k,k,k,c);x+=6*k;}}
function native(a,frame=0){const p=readPng(a.path);if(a.frameCount>1)return crop(p,frame*a.cell,0,a.cell,a.cell);return cropScaled(p,a.grid[0],a.grid[1]);}
function cropScaled(p,w,h){const d=new Pixels(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(Math.floor(y*p.height/h)*p.width+Math.floor(x*p.width/w))*4;d.put(x,y,p.rgba.subarray(i,i+4));}return d;}
function floor(w,h){const d=new Pixels(w,h),p=readPng('public/assets/tile_grass_a.png');for(let y=0;y<h;y+=p.height)for(let x=0;x<w;x+=p.width)blit(d,p,x,y);return d;}
function makeCastPreview(){const d=new Pixels(1240,780,'#1a1526');text(d,'N52 CAST PIECES - NATIVE PIXELS',24,18,2);text(d,'LIGHT FILES - BRIGHT PALETTE - ADDITIVE IN GAME',24,44,1);let i=0;for(const e of ['frost','fire','arcane','storm']){const a=manifest.assets.find(x=>x.file==='fx_cast_circle_'+e+'.png');if(!a)continue;const x=30+i*200;text(d,e+' 128 PX',x,78,1);blit(d,native(a),x+10,101);i++;}for(const [e,y]of [['frost',274],['fire',390]]){const a=manifest.assets.find(x=>x.file==='fx_cast_orb_'+e+'_6f.png');if(!a)continue;text(d,e+' ORB - CHARGE TO RELEASE 6 X 64',30,y,1);for(let f=0;f<6;f++){blit(d,native(a,f),30+f*85,y+22);text(d,String(f+1),57+f*85,y+91,1);}}
 const scene=floor(1190,220),heroFile=fs.existsSync('art/style-test/n47/hero_mage_default_idle_2f.png')?'art/style-test/n47/hero_mage_default_idle_2f.png':'public/assets/hero_mage_default_idle_2f.png',pilot=heroFile.includes('style-test'),cell=pilot?128:64,h=crop(readPng(heroFile),0,0,cell,cell),k=pilot?.84375:1.6875,feet=pilot?[64,108]:[32,54];
 for(let j=0;j<4;j++){const e=['frost','fire','arcane','storm'][j],cx=140+j*290,cy=162,a=manifest.assets.find(x=>x.file==='fx_cast_circle_'+e+'.png');if(a)blit(scene,native(a),cx-54,cy-54,.84375,'add',.55);blit(scene,h,cx-feet[0]*k,cy-feet[1]*k,k);const orb=manifest.assets.find(x=>x.file==='fx_cast_orb_'+e+'_6f.png');if(orb)blit(scene,native(orb,4),cx-27-27,cy-60-27,.84375,'add',.8);text(scene,e,cx-35,189,1,'#ffffff');}
 blit(d,scene,24,531);text(d,pilot?'N47 APPROVED HD PILOT - REVIEW COMPOSITE':'CURRENT MAGE - SCALE 1.6875',24,510,1);writePng('docs/art-previews/n52-mage-vfx-frost.png',d.width,d.height,d.rgba);manifest.previewMage={path:heroFile,sha256:sha(heroFile),pilotUnapproved:false,pilotApproval:pilot?'owner-approved-2026-12-05-20:20':'not-applicable',runtimeIntegration:pilot?'HD pilot sheet runtime integration not asserted':'current runtime source',cell,scale:k,feet};}
manifest.assets.sort((a,b)=>a.group.localeCompare(b.group)||a.file.localeCompare(b.file));
makeCastPreview();
manifest.productionComplete=manifest.assets.length===28;
manifest.reviewState='owner approval pending; not integrated';
fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,2)+'\n');
fs.writeFileSync('docs/art-previews/n52-mage-vfx.md',`# N52 — Mage VFX pilot\n\nOriginal code-drawn pixel assets in \`art/source/57-mage-skill-vfx.mjs\`. Current delivery: ${manifest.assets.length}/28 files. Owner review pending; no runtime or registry change.\n\nLight pieces use only the bright elemental ramp, no dark outline, for additive blending. Solid ice/fire pieces follow the elemental dark-outline rule. All canonical files have binary alpha, native sheets or exact integer-scaled single images.\n\nThe first preview currently shows cast pieces at native1x and a charge composite using the project Mage (${manifest.previewMage.path.includes('style-test')?'N47 owner-approved HD pilot, review composite; HD sheet runtime integration not asserted':'current runtime sheet'}). Frost Lv1/Lv3/Max and fire sequences are added in the subsequent batches before final delivery.\n\nFor each file, grid/cell, frame poses, peak frame, colour count, palette and hashes are in [n52-mage-vfx.json](n52-mage-vfx.json).\n`);
console.log('N52 manifest '+manifest.assets.length+'/28; preview ready.');
