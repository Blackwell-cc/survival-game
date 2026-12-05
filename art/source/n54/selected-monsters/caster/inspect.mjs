import {read,bounds,hash} from '../../../map-poi/lib.mjs';
for(const f of ['caster/raw/neutral-original.png','mounted/raw/neutral-original.png','caster/raw/neutral-flames-original.png']){
 const p='art/source/n54/selected-monsters/'+f,r=read(p),a=new Set();for(let i=3;i<r.rgba.length;i+=4)a.add(r.rgba[i]);
 console.log(JSON.stringify({file:p,size:[r.width,r.height],alphaCount:a.size,alphaRange:[Math.min(...a),Math.max(...a)],bounds:bounds(r),opaque128:bounds(r,c=>c[3]>=128),sha256:hash(p)}));
}
