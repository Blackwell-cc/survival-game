#!/usr/bin/env python3
"""Normalize original image_gen pose guides into native N45 game sheets (Pillow)."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from functools import lru_cache
import json,hashlib,sys
R=Path(__file__).resolve().parents[2];O=R/'docs/art-previews';O.mkdir(exist_ok=True)
S=json.loads((R/'art/source/n45-generation-inputs.json').read_text(encoding='utf-8'))
P={'sticky':['#0f3340','#195966','#23808f','#4fc9c4','#86e4dc','#c6fff6','#effffb','#a2edda'],
   'boom':['#4a1608','#7d2713','#c8461e','#eb6429','#ff8a3d','#ffad55','#ffe0a0','#fff7d4','#ffe85d','#ebbc6e']}
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def rgb(h):return tuple(bytes.fromhex(h[1:]))
@lru_cache(None)
def mapped(c,kind):return min((rgb(h) for h in P[kind]),key=lambda q:sum((q[i]-c[i])**2 for i in range(3)))
manifest=[]
for spec in S:
    src=Image.open(spec['source']).convert('RGBA');n=spec['frames'];cell=spec['cell'];out=Image.new('RGBA',(cell*n,cell));bounds=[]
    for i,(w,h) in enumerate(spec['sizes']):
        col=i%spec['cols'];row=i//spec['cols'];x0=round(col*src.width/spec['cols']);y0=round(row*src.height/spec['rows']);x1=round((col+1)*src.width/spec['cols']);y1=round((row+1)*src.height/spec['rows'])
        frame=src.crop((x0,y0,x1,y1));frame.putalpha(frame.getchannel('A').point(lambda v:255 if v>=240 else 0));bb=frame.getbbox();assert bb,(spec['file'],i)
        frame=frame.crop(bb).resize((w,h),Image.Resampling.NEAREST)
        if spec['palette'] in P:frame.putdata([mapped(p[:3],spec['palette'])+(255,) if p[3] else (0,0,0,0) for p in frame.getdata()])
        # Art is drawn at the feet row even for airborne poses; the renderer supplies lift/shadow.
        x=(cell-w)//2;y=spec['feet']+1-h
        out.alpha_composite(frame,(i*cell+x,y));bounds.append([x,y,x+w-1,y+h-1])
    colors=sorted(set(p[:3] for p in out.getdata() if p[3]));limit=16 if cell==48 and spec['file'].startswith('mon_') else 24
    assert len(colors)<=limit,(spec['file'],len(colors));assert set(out.getchannel('A').getdata())<={0,255}
    target=R/'art/incoming'/spec['file'];out.save(target)
    manifest.append({'file':spec['file'],'grid':[cell,cell],'size':list(out.size),'frames':n,'scale':1,'colors':len(colors),'palette':['#%02x%02x%02x'%p for p in colors],'feetRow':spec['feet'],'boundsByFrame':bounds,'sourceGuideSha256':digest(Path(spec['source'])),'sha256':digest(target),'sourceMode':'Original built-in image_gen poses, alpha>=240, nearest native pixels, fixed shared material palette; no stock art'})
    print('NATIVE',spec['file'],out.size,len(colors),'colors')
(O/'n45-slime-sticky-boom-fx.json').write_text(json.dumps({'task':'N45','date':'2026-12-05','status':'in progress' if len(S)<12 else 'art complete','required':12,'delivered':len(S),'integrated':False,'assets':manifest},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
try:font=ImageFont.truetype('C:/Windows/Fonts/consola.ttf',14)
except OSError:font=ImageFont.load_default()
height=sum(a['grid'][1]*4+32 for a in manifest)+32;width=max(a['size'][0]*4 for a in manifest)+24
preview=Image.new('RGB',(width,height),'#7aa05a');d=ImageDraw.Draw(preview);d.text((10,6),'N45 / NATIVE x4 / '+str(len(S))+'/12',font=font,fill='#182e22');y=32
for a in manifest:
    im=Image.open(R/'art/incoming'/a['file']).convert('RGBA');d.text((10,y),a['file'],font=font,fill='#182e22');y+=24
    big=im.resize((im.width*4,im.height*4),Image.Resampling.NEAREST);preview.paste(big,(12,y),big);d.line((12,y+a['feetRow']*4+3,12+big.width-1,y+a['feetRow']*4+3),fill='#35592f');y+=big.height+8
preview.save(O/'n45-slime-sticky-boom-fx.png')
gif=[];gifheight=sum(a['grid'][1]*4+28 for a in manifest)+30
for tick in range(24):
    frame=Image.new('RGB',(480,gifheight),'#7aa05a');d=ImageDraw.Draw(frame);d.text((12,6),'N45 / 100 ms / NATIVE x4',font=font,fill='#182e22');y=30
    for a in manifest:
        d.text((12,y),a['file'],font=font,fill='#182e22');y+=24;cell=a['grid'][0];i=tick%a['frames'];im=Image.open(R/'art/incoming'/a['file']).convert('RGBA').crop((i*cell,0,(i+1)*cell,cell));im=im.resize((cell*4,cell*4),Image.Resampling.NEAREST);frame.paste(im,(12,y),im);d.line((12,y+a['feetRow']*4+3,12+cell*4-1,y+a['feetRow']*4+3),fill='#35592f');y+=cell*4+4
    gif.append(frame)
gif[0].save(O/'n45-slime-sticky-boom-fx.gif',save_all=True,append_images=gif[1:],duration=100,loop=0,optimize=False,disposal=2)
