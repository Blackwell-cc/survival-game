import {Raster,read,write,crop,paste,label} from '../../../map-poi/lib.mjs';
const r=read('art/source/n54/selected-monsters/mounted/raw/move-correction-attempt-original.png'),p=new Raster(856,799);paste(p,crop(r,0,0,656,599),100,100);write('art/source/n54/selected-monsters/mounted/move-A-padded-reference.png',p);
function line(a,b,c,w=5){const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]));for(let j=0;j<=n;j++){const x=a[0]+(b[0]-a[0])*j/n+100,y=a[1]+(b[1]-a[1])*j/n+100;p.rect(Math.round(x)-w/2,Math.round(y)-w/2,w,w,c);}}
// Coloured pose annotation only, NOT a final body or procedural limb replacement.
const far=[[445,354],[487,419],[525,472],[541,493]],near=[[472,354],[441,418],[408,474],[399,493]];
for(let i=0;i<3;i++)line(far[i],far[i+1],'#ff8b39',6);
for(let i=0;i<3;i++)line(near[i],near[i+1],'#39f5ee',6);
for(const a of far)p.rect(a[0]+96,a[1]+96,9,9,'#ff8b39');for(const a of near)p.rect(a[0]+96,a[1]+96,9,9,'#39f5ee');
label(p,'POSE GUIDE ONLY - REMOVE ALL COLOUR LINES IN FINAL',20,20,2);
label(p,'CYAN NEAR LEG ON TOP -> LEFT HOOF',20,725,2,'#39f5ee');label(p,'ORANGE FAR LEG BEHIND -> RIGHT HOOF',20,755,2,'#ff8b39');
write('art/source/n54/selected-monsters/mounted/move-B-joint-guide.png',p);
