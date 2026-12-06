import fs from 'node:fs';import crypto from 'node:crypto';
import{read,crop,write,Raster,paste,bounds,hash}from'../map-poi/lib.mjs';
const file='art/source/n53-storm-guides/generation.json',m=JSON.parse(fs.readFileSync(file));
for(const a of m){const p=read(a.source),[cols,rows]=a.layout;a.sourceSize=[p.width,p.height];a.sourceSha256=hash(a.source);a.frameCrops=[];a.sourceChecks=[];const preview=new Raster(p.width,p.height,'#1a1526');paste(preview,p,0,0);write(a.source.replace('.raw.png','.on-dark.png'),preview);
 for(let f=0;f<a.frames;f++){const x0=Math.round((f%cols)*p.width/cols),x1=Math.round((f%cols+1)*p.width/cols),y0=Math.round(Math.floor(f/cols)*p.height/rows),y1=Math.round((Math.floor(f/cols)+1)*p.height/rows),q=crop(p,x0,y0,x1-x0,y1-y0),b=bounds(q,c=>c[3]>=64);a.frameCrops.push([x0,y0,q.width,q.height]);let zero=0,opaque=0;for(let i=3;i<q.rgba.length;i+=4){if(!q.rgba[i])zero++;if(q.rgba[i]===255)opaque++;}a.sourceChecks.push({frame:f,boundsAlpha64:b,marginAlpha64:b?[b.x,b.y,q.width-1-b.right,q.height-1-b.bottom]:null,alpha0Fraction:zero/(q.width*q.height),opaqueFraction:opaque/(q.width*q.height),rgbaSha256:crypto.createHash('sha256').update(q.rgba).digest('hex')});}
 console.log(a.file,a.sourceSize,a.sourceChecks.map(x=>({f:x.frame,m:x.marginAlpha64,zero:x.alpha0Fraction.toFixed(3)})));}
fs.writeFileSync(file,JSON.stringify(m,null,2)+'\n');
