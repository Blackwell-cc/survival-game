"""Composite real edited fireburst pixels in NORMAL; only its central white core gets separate ADD."""
from PIL import Image,ImageDraw,ImageFont,ImageChops
from pathlib import Path
import json,subprocess,math
r=Path('.');d=r/'docs/art-previews';scratch=r/'art/.scratch/n52b/fire-r2-frames';scratch.mkdir(exist_ok=True)
before=Image.open(r/'art/source/n52c-fire-r2-before/fx_cast_burst_fire_12f.png').convert('RGBA');after=Image.open(r/'art/incoming/fx_cast_burst_fire_12f.png').convert('RGBA')
tile=Image.open('public/assets/tile_grass_a.png').convert('RGB');font=ImageFont.load_default(size=15)
def cell(sheet,k):return sheet.crop((k*192,0,(k+1)*192,192))
def bg(size,grass=True,step=64):
 im=Image.new('RGB',size,'#1a1526')
 if grass:
  tex=tile.resize((step,step),Image.Resampling.BILINEAR)
  for y in range(0,size[1],step):
   for x in range(0,size[0],step):im.paste(tex,(x,y))
 return im
def core_mask(src):
 out=src.copy();p=out.load()
 for y in range(192):
  for x in range(192):
   red,g,b,a=p[x,y]
   if math.dist((x,y),(96,96))>24 or not (red>=245 and g>=225 and b>=150):p[x,y]=(0,0,0,0)
   else:p[x,y]=(red,g,b,round(a*.28))
 return out
def add(dst,src,x,y):
 roi=dst.crop((x,y,x+src.width,y+src.height));energy=ImageChops.multiply(src.convert('RGB'),src.getchannel('A').convert('RGB'));dst.paste(ImageChops.add(roi,energy),(x,y))
proof=Image.new('RGB',(2304,6*216),'#1a1526');pd=ImageDraw.Draw(proof)
for row,(label,sheet,grass,glow) in enumerate([('BEFORE / DARK / NORMAL',before,False,False),('AFTER / DARK / NORMAL',after,False,False),('BEFORE / GRASS / NORMAL',before,True,False),('AFTER / GRASS / NORMAL',after,True,False),('AFTER / GRASS / NORMAL + SEPARATE CENTRAL CORE ADD',after,True,True),('AFTER / DARK / NORMAL + SEPARATE CENTRAL CORE ADD',after,False,True)]):
 y=row*216;pd.text((5,y+3),label,font=font,fill='white')
 for k in range(12):
  f=cell(sheet,k);frame=bg((192,192),grass);frame.paste(f,(0,0),f)
  if glow:add(frame,core_mask(f),0,0)
  proof.paste(frame,(k*192,y+24))
proof.save(d/'n52-mage-vfx-fire-r2-proof.png')
# Larger nearest view of every last ember frame makes its actual native footprint inspectable.
tail=Image.new('RGB',(1536,816),'#1a1526');td=ImageDraw.Draw(tail)
for j,k in enumerate(range(8,12)):
 for row,grass in enumerate([False,True]):
  f=cell(after,k);frame=bg((192,192),grass);frame.paste(f,(0,0),f);tail.paste(frame.resize((384,384),Image.Resampling.NEAREST),(j*384,row*408+24));td.text((j*384+4,row*408+4),'FRAME '+str(k+1)+' / 2x NEAREST / NORMAL',font=font,fill='white')
tail.save(d/'n52-mage-vfx-fire-r2-embers-2x.png')
mage=Image.open('public/assets/hero_mage_default_idle_2f.png').convert('RGBA').crop((0,0,128,128));slime=Image.open('public/assets/mon_slime_green_hop_8f.png').convert('RGBA')
def put(dst,src,x,y,scale,opacity=1):
 f=src.resize((round(src.width*scale),round(src.height*scale)),Image.Resampling.BICUBIC)
 if opacity<1:f.putalpha(f.getchannel('A').point(lambda a:round(a*opacity)))
 left=round(x-f.width/2);top=round(y-f.height/2);dst.paste(f,(left,top),f)
def render(t):
 k=min(11,t//2);opacity=1 if t<24 else max(0,(30-t)/6);f=cell(after,k)
 im=bg((1920,1080),True,108);dr=ImageDraw.Draw(im);dr.rectangle((0,0,639,1079),fill='#1a1526')
 for j,label in enumerate(['DARK / NORMAL / NATIVE 1x','GRASS / NORMAL / NATIVE 1x','GAME / NORMAL BODY + CORE ADD']):
  dr.rectangle((j*640,0,(j+1)*640-1,75),fill='#1a1526');dr.text((j*640+20,25),label,font=ImageFont.load_default(size=23),fill='#fff3b0')
 put(im,f,320,570,2,opacity);put(im,f,960,570,2,opacity)
 cx=1600;feet=650;put(im,mage,cx,feet+(64-108)*.84375,.84375)
 for j,(dx,dy) in enumerate([(-170,-80),(160,50),(-130,170)]):
  s=slime.crop((((t+j*2)%8)*48,0,(((t+j*2)%8)+1)*48,48));put(im,s,cx+dx,feet+dy,1.6875)
 x=cx+(32-64)*.84375;y=feet+(42-108)*.84375;put(im,f,x,y,.84375,opacity)
 core=core_mask(f).resize((162,162),Image.Resampling.BICUBIC)
 if opacity<1:core.putalpha(core.getchannel('A').point(lambda a:round(a*opacity)))
 add(im,core,round(x-81),round(y-81))
 dr=ImageDraw.Draw(im);dr.rectangle((0,1028,1919,1079),fill='#1a1526');dr.text((22,1042),f'N52c FIRE R2 / asset frame {k+1:02} / 12 / clear arcs -> breaking arcs -> bright 2-4px embers / opacity fade',font=ImageFont.load_default(size=23),fill='#fff3b0')
 return im.resize((960,540),Image.Resampling.LANCZOS)
for t in range(36):render(t).save(scratch/f'{t:03}.png')
gif=d/'n52-mage-vfx-fire-r2-burst.gif';subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-framerate','20','-i',str(scratch/'%03d.png'),'-filter_complex','[0:v]split[a][b];[a]palettegen=max_colors=256:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=3','-loop','0',str(gif)],check=True)
g=Image.open(gif);indices=[10,12,16,18,20,22];contact=Image.new('RGB',(1920,1620),'#1a1526')
for j,k in enumerate(indices):g.seek(k);contact.paste(g.convert('RGB'),((j%2)*960,(j//2)*540))
contact.save(d/'n52-mage-vfx-fire-r2-decoded.png')
mp=d/'n52-mage-vfx.json';m=json.loads(mp.read_text(encoding='utf-8'));m['preview']['fireBurstR2']=dict(gif=gif.as_posix(),frames=36,fps=20,uniformMs=50,sourceFrameDurationMs=100,bodyBlend='NORMAL',glowBlend='ADD of only source central r24 white-yellow core at28%alpha',composeSize=[1920,1080],size=[960,540],worldRenderScale=1.6875,hdRenderScale=.84375,exportScale=.5,decodedFrames=indices,actualMage='public/assets/hero_mage_default_idle_2f.png frame0 128x128',nativeProof='n52-mage-vfx-fire-r2-proof.png',bytes=gif.stat().st_size)
mp.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print(json.dumps(m['preview']['fireBurstR2'],indent=2))
