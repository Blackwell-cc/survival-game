#!/usr/bin/env node
// N50 shared project Raster/PNG codec utilities, reused from original project pixel-art support.
// Utilities only: this module does not create or modify any hero artwork.
// Used by n50-normalize.mjs and n50-preview.mjs.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const color=c=>c===null?[0,0,0,0]:[...c.slice(1).match(/../g).map(v=>parseInt(v,16)),255];
class Raster{
 constructor(w,h,c=null){this.width=w;this.height=h;this.rgba=new Uint8Array(w*h*4);this.rect(0,0,w,h,c);}
 get(x,y){return this.rgba.slice((y*this.width+x)*4,(y*this.width+x)*4+4);}
 put(x,y,c){assert(Number.isInteger(x)&&Number.isInteger(y));assert(x>=0&&y>=0&&x<this.width&&y<this.height,`pixel ${x},${y} in ${this.width}x${this.height}`);this.rgba.set(typeof c==='string'||c===null?color(c):c,(y*this.width+x)*4);}
 rect(x,y,w,h,c){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)this.put(i,j,c);}
 mask(m,fill,outline=null,width=1){const has=(x,y)=>x>=0&&y>=0&&x<this.width&&y<this.height&&m[y*this.width+x];for(let y=0;y<this.height;y++)for(let x=0;x<this.width;x++)if(has(x,y)){let edge=false;if(outline)for(let d=1;d<=width;d++)if(!has(x+d,y)||!has(x-d,y)||!has(x,y+d)||!has(x,y-d))edge=true;this.put(x,y,edge?outline:typeof fill==='function'?fill(x,y):fill);}}
 ellipse(cx,cy,rx,ry,fill,outline=null,width=1){const m=new Uint8Array(this.width*this.height);for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++)if(x>=0&&y>=0&&x<this.width&&y<this.height&&((x-cx)/rx)**2+((y-cy)/ry)**2<=1)m[y*this.width+x]=1;this.mask(m,fill,outline,width);}
 polygon(points,fill,outline=null,width=1){const m=new Uint8Array(this.width*this.height);for(let y=0;y<this.height;y++)for(let x=0;x<this.width;x++){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const[xi,yi]=points[i],[xj,yj]=points[j];if((yi>y+.5)!==(yj>y+.5)&&x+.5<(xj-xi)*(y+.5-yi)/(yj-yi)+xi)inside=!inside;}if(inside)m[y*this.width+x]=1;}this.mask(m,fill,outline,width);}
 line(x0,y0,x1,y1,c,width=1){let dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1,e=dx+dy;for(;;){for(let y=0;y<width;y++)for(let x=0;x<width;x++)this.put(x0+x,y0+y,c);if(x0===x1&&y0===y1)break;const q=e*2;if(q>=dy){e+=dy;x0+=sx;}if(q<=dx){e+=dx;y0+=sy;}}}
}
function paste(dst,src,dx=0,dy=0){for(let y=0;y<src.height;y++)for(let x=0;x<src.width;x++){const c=src.get(x,y);if(c[3])dst.put(x+dx,y+dy,c);}}
function scale(p,n){const o=new Raster(p.width*n,p.height*n);for(let y=0;y<o.height;y++)for(let x=0;x<o.width;x++)o.put(x,y,p.get(Math.floor(x/n),Math.floor(y/n)));return o;}
const crcTable=Uint32Array.from({length:256},(_,n)=>{let c=n;for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function chunk(name,data){const b=Buffer.alloc(data.length+12);b.writeUInt32BE(data.length,0);b.write(name,4);data.copy(b,8);let c=0xffffffff;for(const v of b.subarray(4,data.length+8))c=crcTable[(c^v)&255]^(c>>>8);b.writeUInt32BE((c^0xffffffff)>>>0,data.length+8);return b;}
function write(file,p){fs.mkdirSync(path.dirname(file),{recursive:true});const head=Buffer.alloc(13);head.writeUInt32BE(p.width,0);head.writeUInt32BE(p.height,4);head[8]=8;head[9]=6;const raw=Buffer.alloc((p.width*4+1)*p.height);for(let y=0;y<p.height;y++)raw.set(p.rgba.subarray(y*p.width*4,(y+1)*p.width*4),y*(p.width*4+1)+1);fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]));}
const codec = fs.readFileSync('tools/pixelate.mjs','utf8').replace('main(); // last, so every constant above is initialized first','export {readPng};');
const {readPng} = await import('data:text/javascript;base64,'+Buffer.from(codec).toString('base64'));
function read(file){const q=readPng(file), p=new Raster(q.width,q.height);p.rgba.set(q.rgba);return p;}

export { Raster, read, write, paste, scale, color };
