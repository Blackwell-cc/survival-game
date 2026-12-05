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
function radialLine(p,cx,cy,r0,r1,a,c,w=1){p.line(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0,cx+Math.cos(a)*r1,cy+Math.sin(a)*r1,c,w);}
function radialDiamond(p,cx,cy,r,a,len,width,c){const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r,ux=Math.cos(a),uy=Math.sin(a),vx=-uy,vy=ux;p.polygon([[x+ux*len,y+uy*len],[x+vx*width,y+vy*width],[x-ux*len,y-uy*len],[x-vx*width,y-vy*width]],c);}
function drawFrostRune(level,inner=false){const n=inner?256:384,p=new Pixels(n,n),c=n/2,r=inner?112:174,blue='#5cc8f0',pale='#a8ecff',white='#e6fbff',gold='#ffd34d';
 if(level===1){p.ring(c,c,r,pale,1.5);p.ring(c,c,r-5,blue,1);for(let i=0;i<24;i++){const a=i*Math.PI/12;radialLine(p,c,c,r-12,i%2?r-8:r-4,a,i%2?blue:white,i%2?1:2);}for(let i=0;i<6;i++)radialDiamond(p,c,c,r-20,i*Math.PI/3,4,2,white);return p;}
 if(level===3&&!inner){p.ring(c,c,r,pale,2);p.ring(c,c,r-13,blue,1);for(let i=0;i<6;i++){const a=i*Math.PI/3;radialLine(p,c,c,83,r-16,a,pale,2);for(const rr of [110,132,151])for(const s of [-1,1]){const x=c+Math.cos(a)*rr,y=c+Math.sin(a)*rr;p.line(x,y,x+Math.cos(a+s*2.2)*17,y+Math.sin(a+s*2.2)*17,white);}radialDiamond(p,c,c,r-4,a,11,4,white);}for(let i=0;i<36;i++)radialLine(p,c,c,r-7,r-3,i*Math.PI/18,white);return p;}
 if(level===3&&inner){p.ring(c,c,r,white,1.5);p.ring(c,c,r-10,blue,1);for(let i=0;i<12;i++){const a=i*Math.PI/6;radialDiamond(p,c,c,r-20,a,4,2,pale);if(i%2===0){radialLine(p,c,c,48,r-32,a,blue);radialDiamond(p,c,c,60,a,5,3,white);}}return p;}
 if(!inner){p.ring(c,c,r+3,white,2);p.ring(c,c,r-9,blue,1);p.ring(c,c,r-28,pale,1.5);for(let i=0;i<6;i++){const a=i*Math.PI/3;radialLine(p,c,c,72,r-35,a,white,2);for(const rr of [96,120,140])for(const s of [-1,1]){const x=c+Math.cos(a)*rr,y=c+Math.sin(a)*rr;p.line(x,y,x+Math.cos(a+s*2.18)*18,y+Math.sin(a+s*2.18)*18,pale,2);}radialDiamond(p,c,c,r+4,a,12,5,white);radialDiamond(p,c,c,r+6,a,6,2,'#ffffff');}
  for(let i=0;i<36;i++){const a=i*Math.PI/18;radialDiamond(p,c,c,r-18,a,3,i%3?1:2,i%3?white:gold);if(i%3===1)radialLine(p,c,c,r-35,r-31,a,white);}
  for(let i=0;i<12;i++){const a=i*Math.PI/6+.26;radialDiamond(p,c,c,r-42,a,4,2,white);if(i%2===0)radialDiamond(p,c,c,r+4,a,3,2,gold);}
 }else{p.ring(c,c,r,white,2);p.ring(c,c,r-12,blue,1);p.ring(c,c,64,pale,1);for(let i=0;i<6;i++){const a=i*Math.PI/3;radialLine(p,c,c,40,81,a,white);for(const s of [-1,1]){const x=c+Math.cos(a)*68,y=c+Math.sin(a)*68;p.line(x,y,x+Math.cos(a+s*2.2)*12,y+Math.sin(a+s*2.2)*12,pale);}radialDiamond(p,c,c,89,a,10,4,pale);radialDiamond(p,c,c,106,a+Math.PI/6,5,2,gold);}for(let i=0;i<24;i++)radialLine(p,c,c,r-6,r-3,i*Math.PI/12,white);}
 return p;}
function crystal(p,cx,base,w,h,{whiteLine=false,goldTip=false}={}){const shape=new Pixels(p.width,p.height),tip=base-h,points=[[cx,tip],[cx+w*.48,tip+h*.25],[cx+w*.35,base],[cx-w*.31,base],[cx-w*.5,tip+h*.3]];shape.polygon(points,ICE[3]);const inside=(x,y)=>x>=0&&y>=0&&x<shape.width&&y<shape.height&&shape.rgba[(y*shape.width+x)*4+3]>0;
 for(let y=Math.max(0,Math.floor(tip));y<=Math.min(p.height-1,base);y++)for(let x=Math.max(0,Math.floor(cx-w/2));x<=Math.min(p.width-1,cx+w/2);x++)if(inside(x,y)){const edge=!inside(x-1,y)||!inside(x+1,y)||!inside(x,y-1)||!inside(x,y+1);let col=edge?ICE[0]:x<cx-w*.17?ICE[4]:x<cx+w*.06?ICE[3]:ICE[2];if(!edge&&x<cx&&y<tip+h*.4)col=ICE[4];if(!edge&&Math.abs(x-(cx-w*.05))<Math.max(1,w*.07)&&y<base-2)col=ICE[6];p.put(x,y,col);}
 if(whiteLine)p.line(cx,tip+6,cx-1,base-6,ICE[6]);if(goldTip){p.line(cx-3,tip+2,cx+3,tip+2,'#fff3b0');p.line(cx,tip-1,cx,tip+7,'#ffd34d');p.put(cx,tip+2,'#ffffff');}}
function drawCrystal(size){let p;if(size==='small'){p=new Pixels(32,48);crystal(p,8,43,12,22);crystal(p,24,45,12,18);crystal(p,17,46,16,41);}if(size==='mid'){p=new Pixels(48,72);crystal(p,10,66,14,34);crystal(p,37,69,15,39);crystal(p,27,70,19,64);crystal(p,19,70,12,28);}if(size==='max'){p=new Pixels(64,128);crystal(p,16,123,15,33);crystal(p,48,125,16,42);crystal(p,33,126,31,119,{whiteLine:true,goldTip:true});}return p;}
if(!process.argv.includes('--preview-only')&&(arg==='frost-a'||arg==='all')){
 save('fx_frost_rune_lv1.png',[drawFrostRune(1)],{grid:[384,384],scale:2,kind:'light',element:'frost',group:'frost-a',notes:'Single thin ring with small alternating ticks; empty centre.'});
 for(const lv of [3,'max'])for(const inner of [false,true])save('fx_frost_rune_'+(lv===3?'lv3':'max')+(inner?'_inner':'')+'.png',[drawFrostRune(lv,inner)],{grid:inner?[256,256]:[384,384],scale:inner?3:2,kind:'light',element:'frost',group:'frost-a',notes:inner?'Separate inner texture for counterrotation.':'Six-fold snowflake boughs; max adds crystal points, layered abstract marks and limited gold.'});
 for(const size of ['small','mid','max']){const name=size==='max'?'fx_frost_spire_max.png':'fx_frost_crystal_'+size+'.png',p=drawCrystal(size);save(name,[p],{grid:[p.width,p.height],scale:size==='small'?8:size==='mid'?6:4,kind:'solid',element:'frost',group:'frost-a',notes:'Standing faceted cluster, elemental1px outline; ground anchor bottom-centre at last2rows. Max gold-white tip glint.'});}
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
function atlas(assets,w=1920){const placements=[];let x=24,y=65,row=0;for(const a of assets){const p=a.frameCount>1?readPng(a.path):native(a),pw=Math.max(p.width,a.file.length*6+8);if(x+pw>w-24){x=24;y+=row+34;row=0;}placements.push({a,p,x,y});x+=pw+24;row=Math.max(row,p.height+23);}const d=new Pixels(w,y+row+28,'#1a1526');text(d,'N52 FROST AND CAST - EACH PIXEL AT NATIVE 1X',24,20,2);for(const {a,p,x,y}of placements){text(d,a.file.replace('fx_','').replace('.png','').replaceAll('_','-'),x,y,1);blit(d,p,x,y+18);}return d;}
function frostGameView(t=0){const d=new Pixels(1920,1080),base=readPng('public/assets/tile_grass_a.png');for(let y=0;y<1080;y+=108)for(let x=0;x<1920;x+=108)blit(d,base,x,y,1.6875);const mageSource=manifest.previewMage.path,mageCell=manifest.previewMage.cell,mage=crop(readPng(mageSource),0,0,mageCell,mageCell),mk=manifest.previewMage.scale,mageFeet=manifest.previewMage.feet;
 const find=f=>manifest.assets.find(x=>x.file===f),smallSlime=fs.existsSync('public/assets/mon_slime_green_hop_8f.png')?'public/assets/mon_slime_green_hop_8f.png':'public/assets/mon_slime_green_move_2f.png',slime=crop(readPng(smallSlime),0,0,48,48),gems=find('fx_frost_gem_6f.png'),flakeFiles=['fx_frost_flake_a.png','fx_frost_flake_b.png','fx_frost_flake_c.png'].map(find),spikes=find('fx_frost_spikes_6f.png'),freeze=find('fx_frost_freeze_4f.png');
 const levels=[{name:'LV 1 - FROST RING',lv:1,r:80,n:6,solid:'fx_frost_crystal_small.png'},{name:'LV 3 - DOUBLE SNOWFLAKE',lv:3,r:100,n:8,solid:'fx_frost_crystal_mid.png'},{name:'MAX - FROST DOMAIN',lv:'max',r:135,n:10,solid:'fx_frost_spire_max.png'}],panels=[];
 for(let panel=0;panel<3;panel++){const v=levels[panel],cx=panel*640+320,cy=565,r=v.r*1.6875,a=find('fx_frost_rune_'+(v.lv===1?'lv1':v.lv===3?'lv3':'max')+'.png'),inner=find('fx_frost_rune_'+(v.lv===3?'lv3':'max')+'_inner.png'),outerNative=v.lv===1?174:v.lv===3?185:190,rs=r/outerNative;
  if(panel)d.rect(panel*640,0,2,1080,'#283a35');text(d,v.name,panel*640+24,25,2,'#ffffff');text(d,'RADIUS '+v.r+' WORLD PX',panel*640+24,54,1,'#e6fbff');
  blit(d,native(a),cx-192*rs,cy-192*rs,rs,'add',v.lv===1?.52:.62);
  if(v.lv!==1&&inner){const is=rs*(v.lv===3?1.04:1.1);blit(d,native(inner),cx-128*is,cy-128*is,is,'add',.7);}
  const crystalAsset=find(v.solid),cp=native(crystalAsset),anchors=[];
  for(let i=0;i<v.n;i++){const angle=i*Math.PI*2/v.n+.19,px=cx+Math.cos(angle)*r,py=cy+Math.sin(angle)*r;anchors.push({px,py,angle});}
  const crystalAt=o=>blit(d,cp,o.px-cp.width*.84375/2,o.py-(cp.height-2)*.84375,.84375);
  anchors.filter(o=>Math.sin(o.angle)<0).forEach(crystalAt);
  const monsters=[[-52,35],[58,27],[-29,-67],[52,-53]];
  for(let mi=0;mi<monsters.length;mi++){const [wx,wy]=monsters[mi],mx=cx+wx*1.6875,my=cy+wy*1.6875;blit(d,slime,mx-24*1.6875,my-45*1.6875,1.6875);if(panel===2&&freeze&&mi<2)blit(d,native(freeze,1),mx-48*.84375,my-74*.84375,.84375,'normal',.62);}
  blit(d,mage,cx-mageFeet[0]*mk,cy-mageFeet[1]*mk,mk);
  anchors.filter(o=>Math.sin(o.angle)>=0).forEach(crystalAt);
  if(gems&&panel>0)for(let i=0;i<(panel===2?12:6);i++){const a=i*Math.PI*2/(panel===2?12:6)+.4+t*.055,rr=r-15,g=native(gems,(i+Math.floor(t/2))%6);blit(d,g,cx+Math.cos(a)*rr-24*.84375,cy+Math.sin(a)*rr-24*.84375,.84375);}
  if(panel===2&&spikes)for(const o of [anchors[1],anchors[3],anchors[7]])blit(d,native(spikes,Math.floor(t/3)%6),o.px-64*.84375,o.py-104*.84375,.84375);
  for(let i=0;i<(panel+1)*7;i++){const fa=flakeFiles[i%3];if(!fa)continue;const a=i*2.399+.1*t,rr=r*(.28+.65*((i*7)%13)/13),f=native(fa);blit(d,f,cx+Math.cos(a)*rr-12*.84375,cy+Math.sin(a)*rr-12*.84375-12,.84375,'add',.5);}
  text(d,panel===0?'THIN RUNE - 6 SMALL CRYSTALS':panel===1?'COUNTER RINGS - 8 CLUSTERS - GEMS':'LAYERED DOMAIN - SPIRES - GEMS - SPIKE PULSE',panel*640+24,917,1,'#ffffff');text(d,'SAME MAGE AND SAME FOUR SLIMES',panel*640+24,941,1,'#ffffff');text(d,'N47 APPROVED HD PILOT - REVIEW ONLY',panel*640+24,966,1,'#e6fbff');
  panels.push({level:v.lv,radiusWorld:v.r,screenRadius:r,outerRuneNativeRadius:outerNative,runeScale:rs,crystalCount:v.n,crystalFile:v.solid,mageScreenFeet:[cx,cy],monsterCount:4});
 }
 manifest.frostPreview={file:'docs/art-previews/n52-mage-vfx-frost-gameview.png',size:[1920,1080],worldScale:1.6875,hdArtScale:.84375,lightBlend:'additive',monstersSource:smallSlime,panels,notGameplayCapture:true};return d;}
function makeFrostPreview(){const current=manifest.assets.filter(x=>x.group!=='fire'),a=atlas(current),g=frostGameView(),d=new Pixels(1920,a.height+g.height+25,'#1a1526');blit(d,a,0,0);blit(d,g,0,a.height+25);writePng('docs/art-previews/n52-mage-vfx-frost.png',d.width,d.height,d.rgba);writePng('docs/art-previews/n52-mage-vfx-frost-atlas.png',a.width,a.height,a.rgba);writePng('docs/art-previews/n52-mage-vfx-frost-gameview.png',g.width,g.height,g.rgba);}
manifest.assets.sort((a,b)=>a.group.localeCompare(b.group)||a.file.localeCompare(b.file));
makeCastPreview();
if(manifest.assets.some(a=>a.file==='fx_frost_rune_lv1.png'))makeFrostPreview();
manifest.productionComplete=manifest.assets.length===28;
manifest.reviewState='owner approval pending; not integrated';
fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,2)+'\n');

console.log('N52 manifest '+manifest.assets.length+'/28; preview ready.');

function writeNotes(){const hasFrost=manifest.assets.some(a=>a.group==='frost-a'),hasFrostB=manifest.assets.some(a=>a.group==='frost-b'),hasFire=manifest.assets.some(a=>a.group==='fire');let out=`# N52 — เอฟเฟกต์จอมเวทนำร่อง

วาดพิกเซลต้นฉบับด้วยสคริปต์ art/source/57-mage-skill-vfx.mjs ส่งแล้ว **${manifest.assets.length}/28 ไฟล์** (promptนับ26รายการและมี frost hit/ground ที่ไม่ใส่เลขอีก2ไฟล์) ยังรอเจ้าของดู ไม่อ้างว่าใช้ในเกมแล้ว ไม่แก้ registry หรือ runtime

## ภาพตรวจงาน

- [Frost + cast รวม atlas และเกมจำลอง](n52-mage-vfx-frost.png)
${hasFrost?'- [Atlas พิกเซล native1×](n52-mage-vfx-frost-atlas.png)\n- [เกมจำลอง1920×1080 เปรียบเทียบ Lv1/Lv3/Max](n52-mage-vfx-frost-gameview.png)\n':''}${hasFire?'- [ลูกไฟ: native atlas และ charge→release→impact→aftermath](n52-mage-vfx-fire.png)\n':''}
ใช้ Mage จาก N47 ที่เจ้าของผ่านแล้ว2026-12-05 20:20 เป็นแผ่น128×128 วาด×0.84375เพื่อเทียบขนาดในภาพตรวจงาน การใช้ pilot ใน preview ไม่ใช่หลักฐานว่า HD sheets ถูกนำเข้า runtime แล้ว

## รูปทรงและการประกอบ

- Light: เฉพาะสีสว่างของธาตุ ไม่มีขอบมืด ใช้ ADD ในเกม วงเป็นเส้นโปร่ง ไม่ใช่จานทึบ รูปกลางวงชาร์จแยกเป็นเกล็ดหิมะ/เปลวไฟ/ดาว8แฉก/สายฟ้า ไม่มีอักษรรูนจริงหรือสัญลักษณ์ศาสนา
- Solid: ผลึก น้ำแข็ง ไฟ ควัน และพื้น มีเส้นขอบ1พิกเซลสีเข้มของธาตุ ภาพจริงมี alpha0/255 เท่านั้น ไม่มีblur/noise/dither การย่อเนียนหรือโปร่งบางในภาพเกมจำลองเป็นขั้นประกอบภาพ ไม่อยู่ในcanonical
- แสงหลักซ้ายบน ผลึกแต่ละก้อนวาดfacetซ้ายสว่าง/ขวามืด ลูกแสงชาร์จมี6keyposes: sparks→streams→seed/orbit→elemental core→charged aura→release flash ไม่ได้ย่อขยายภาพเดียว
- ${hasFrost?'Lv1 วงบางและผลึกเล็ก6กลุ่ม; Lv3 เพิ่มลายหิมะหกfold วงในแยกหมุนสวน ผลึก8กลุ่ม; Max มีวงหลายชั้น ลายผลึกและทองเล็กน้อย ยอดน้ำแข็งสูง10แท่ง':'วงน้ำแข็งและผลึกอยู่ในชุดส่งถัดไป'}
- ${hasFrostB?'เม็ดผลึกหมุน6มุม มีglintย้ายfacet, เกล็ดหิมะ3รูป, หนามพุ่ง/ค้าง/แตก, ก้อนแช่แข็งมีขอบและกลางโปร่ง, hitกับfrost groundครบ':'เม็ดผลึก เกล็ดหิมะ หนาม ก้อนแช่แข็ง hit และfrost groundยังอยู่ในชุดถัดไป ภาพMaxปัจจุบันเป็นขั้นประกอบระหว่างผลิต'}

${hasFrost?'เกมจำลองตั้งรัศมี80/100/135worldpx และworld×1.6875 แต่ละpanel640×1080 ใช้Mage/สไลม์4ตัวตำแหน่งเดียวกันเพื่อเทียบความชัด วงจูนจากรัศมีเส้นนอกในnativetextureให้ได้screenradiusเป้าหมาย (ไฟล์runeเองออกแบบให้ย่อขยายตามเลเวลได้) ผลึกHD×0.84375; ศูนย์วง/เท้าMageอยู่จุดเดียวกัน ไม่ใช่gameplaycapture\n':''}
## รายการไฟล์

| ไฟล์ | grid/cell | เฟรม | สี | light/solid | peak frame0-based |
|---|---|---:|---:|---|---:|
`;
 for(const a of manifest.assets)out+=`| ${a.file} | ${a.cell?'cell '+a.cell:a.grid.join('×')+' ×'+a.scale} | ${a.frameCount} | ${a.colors} | ${a.kind} | ${a.peakFrame} |\n`;
 out+='\nเฟรมเริ่มนับ0 และ phase/bounds/จำนวนพิกเซลของแต่ละเฟรม รวมทั้ง palette และSHA256 อยู่ใน [n52-mage-vfx.json](n52-mage-vfx.json) ไฟล์sheetเป็นnativeไม่ขยาย ส่วนsingleเป็นกริดขยายจำนวนเต็มตามตารางโจทย์\n\n## การตรวจ\n\n';
 for(const [name,b]of Object.entries(manifest.batches||{}))out+=`- ${name}: ${b.files}ไฟล์ / ${b.pipeline}; independentRGBA ${b.independentRgbaPixels}พิกเซล; ${b.visual}\n`;
 out+='\nทุกไฟล์ที่ส่งตรวจด้วย npm run art -- --out=art/.scratch/n52/<batch>-check เฉพาะไฟล์ชุดนั้น ตรวจRGBAต้นฉบับกับpipelineทุกพิกเซล alpha0/255 palette≤32/hash/uniqueframes เปิดดูatlasและภาพgameviewแล้ว การชาร์จเป็นภาพประกอบจังหวะ ไม่เปลี่ยนคูลดาวน์/ดาเมจ ไม่สร้างN53ก่อนคิวพร้อม\n';
 fs.writeFileSync('docs/art-previews/n52-mage-vfx.md',out);
}
writeNotes();
