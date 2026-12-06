"""Technical transforms of generated masters only; no generated anatomy or painted FX.
Full-HD art studies, not captures of the game or evidence of damage/HP changes.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import json, math, hashlib, subprocess, argparse

ROOT=Path(__file__).resolve().parents[4]
OWN=Path(__file__).resolve().parent
DOC=ROOT/'docs/art-previews'
CAM=1.6875
SIZE=(1920,1080)
FFMPEG='C:/Users/Phanu/AppData/Local/Microsoft/WinGet/Links/ffmpeg.exe'
font=lambda n:ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf',n)
def sha(p):
    p=Path(p);data=p.read_bytes()
    if p.suffix in ['.json','.md','.txt','.mjs','.py']:data=data.decode('utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode('utf-8')
    return hashlib.sha256(data).hexdigest()
read=lambda p:json.loads(Path(p).read_text(encoding='utf-8-sig'))
def write(p,v):Path(p).write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
def clamp(x):return min(1,max(0,x))
def ease(x):x=clamp(x);return x*x*(3-2*x)

rt=read(DOC/'n54-warrior-v3-runtime.json')
assets={a['key']:a for a in rt['assets']}
images={k:Image.open(ROOT/v['nativePath']).convert('RGBA') for k,v in assets.items()}
legend=read(DOC/'n54-legend-runtime.json')['classes']['warrior']['states']
bodies={}
for state in ['idle','attack','cast','run']:
    sheet=Image.open(ROOT/legend[state]['file']).convert('RGBA')
    bodies[state]=[sheet.crop((i*256,0,(i+1)*256,256)) for i in range(legend[state]['frameCount'])]
floor=Image.open(ROOT/'art/source/n54/lair-ground/native/lair_tile_scorched_stone_a.png').convert('RGBA')
scar=Image.open(ROOT/'art/source/n54/legend-skills/smooth-v2/native/fx_legend_ground_scorch_fracture.png').convert('RGBA')
background=Image.new('RGBA',SIZE,(23,18,35,255))
tile=floor.resize((108,108),Image.Resampling.BILINEAR)
for y in range(0,1080,108):
    for x in range(0,1920,108):background.alpha_composite(tile,(x,y))

def raster(dst,im,at,origin,scale=1,angle=0,alpha=1,yscale=1):
    """Affine around measured native origin, cropped destination bounds; premultiplied LINEAR."""
    if scale<=.001 or alpha<=.001:return
    c,s=math.cos(angle),math.sin(angle)
    sx,sy=scale,scale*yscale
    corners=[]
    for x,y in [(0,0),(im.width,0),(im.width,im.height),(0,im.height)]:
        u,v=(x-origin[0])*sx,(y-origin[1])*sy
        corners.append((at[0]+c*u-s*v,at[1]+s*u+c*v))
    x0=max(0,math.floor(min(p[0] for p in corners)));y0=max(0,math.floor(min(p[1] for p in corners)))
    x1=min(dst.width,math.ceil(max(p[0] for p in corners)));y1=min(dst.height,math.ceil(max(p[1] for p in corners)))
    if x1<=x0 or y1<=y0:return
    # Inverse map output edge coordinates to original; transforms preserve all source alpha.
    dx,dy=x0-at[0],y0-at[1]
    matrix=(c/sx,s/sx,origin[0]+(c*dx+s*dy)/sx,-s/sy,c/sy,origin[1]+(-s*dx+c*dy)/sy)
    out=im.convert('RGBa').transform((x1-x0,y1-y0),Image.Transform.AFFINE,matrix,Image.Resampling.BILINEAR).convert('RGBA')
    if alpha<1:out.putalpha(out.getchannel('A').point(lambda x:round(x*clamp(alpha))))
    dst.alpha_composite(out,(x0,y0))

def fx(dst,key,at,worldscale,angle=0,alpha=1,yscale=1):
    a=assets[key];raster(dst,images[key],at,a['nativeOrigin'],worldscale*CAM,angle,alpha,yscale)

def actor(dst,at,state='idle',frame=0,facing=1):
    im=bodies[state][frame%len(bodies[state])];origin=(128,192)
    if facing<0:im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT);origin=(128,192)
    # Existing body sampling and geometry; FX filtering never blurs the actor.
    sz=(216,216);out=im.resize(sz,Image.Resampling.NEAREST)
    dst.alpha_composite(out,(round(at[0]-108),round(at[1]-162)))

def label(dst,title,sub):
    d=ImageDraw.Draw(dst);d.rectangle((0,0,1920,72),fill=(17,13,28,255))
    d.text((28,7),title,font=font(26),fill='white')
    d.text((28,42),sub,font=font(18),fill='#f0d0ed')
    d.rectangle((0,1038,1920,1080),fill=(17,13,28,255))
    d.text((28,1045),'ART MOTION STUDY / actual hero 126.56 px / Code owns real radius, damage, blade count and gameplay.',font=font(20),fill='#ecd5ed')

def whirl(t):
    out=background.copy();at=(900+95*ease((t-.8)/1.2),545)
    u=clamp(t/.18);turns=5*.18*(u**3-.5*u**4)+5*max(0,t-.18)
    grow=ease(t/.22);alpha=ease(t/.16)*(1-ease((t-2.55)/.35))
    radius=assets['whirl_rotor']['features']['brightCoreOuterRadiusNative']
    fx(out,'whirl_rotor',at,280/radius*grow,angle=2*math.pi*turns,alpha=alpha)
    state='run' if .8<t<2 else 'idle';frame=int(max(0,t-.8)/.16)%4 if state=='run' else 0
    actor(out,at,state,frame)
    label(out,'WARRIOR / WIDE CONTINUOUS WHIRL','5 revolutions/sec after 0.18 s ramp; bright rim 280 world is an art proposal. Field follows caster.')
    return out

def sky(t,facing=1):
    out=background.copy();hero=(650,720) if facing>0 else (1270,720)
    target=(1130,710) if facing>0 else (790,710)
    release=.55;hit=1.05;age=t-hit
    if age>=0:
        opacity=.8*(1-ease((age-.9)/1.3))
        raster(out,scar,target,(256,256),1.15*CAM,alpha=opacity)
    if 0<=t<release:fx(out,'sky_warning',target,1.05,alpha=ease(t/.15),yscale=.55)
    if release<=t<hit:
        u=clamp((t-release)/(hit-release));tip=(target[0],target[1]-480*(1-u*u))
        # Actual material tip, not glow bounds, must land exactly at target.
        fx(out,'sky_sword',tip,.9,alpha=1)
    if 0<=age<.6:
        a=1-ease(age/.6);fx(out,'sky_impact',target,.72+.18*ease(age/.2),alpha=a)
        rr=assets['pressure_wave']['features']['brightCoreOuterRadiusNative']
        fx(out,'pressure_wave',target,(70+175*ease(age/.5))/rr,alpha=.72*a,yscale=.65)
    if .12<t<.522:state='cast';frame=min(5,int((t-.12)/.067))
    elif 1.55<t<2.2:state='run';frame=int((t-1.55)/.16)%4
    else:state='idle';frame=0
    hero=(hero[0]+facing*90*ease((t-1.55)/.65),hero[1])
    actor(out,hero,state,frame,facing)
    label(out,'WARRIOR / HEAVY SKY SWORD + GROUND IMPACT','Tell -> actual leading tip lands -> impact/pressure -> world-fixed scorch fades. One blade is a study, not spawn tuning.')
    return out

def overview(skill):
    out=background.copy();hero=(750,700);target=(1190,700)
    if skill=='whirlSlash':return whirl(1.12)
    if skill=='skyBlades':return sky(1.13)
    if skill=='broadSlash':
        # Actual grip/axis, with a larger energy reach proposal independent of the steel blade.
        grip=legend['attack']['frames'][2]['grip'];tip=legend['attack']['frames'][2]['weaponTip']
        a=assets['crescent_sweep'];o=a['nativeOrigin'];p=a['features']['leadingCoreContact']['point']
        vx,vy=p[0]-o[0],p[1]-o[1];wx,wy=(tip[0]-grip[0])*.5,(tip[1]-grip[1])*.5
        scale=.9;angle=math.atan2(wy,wx)-math.atan2(vy,vx)
        at=(hero[0]+(grip[0]-128)*.5*CAM,hero[1]+(grip[1]-192)*.5*CAM)
        hit=(at[0]+scale*CAM*(math.cos(angle)*vx-math.sin(angle)*vy),at[1]+scale*CAM*(math.sin(angle)*vx+math.cos(angle)*vy))
        fx(out,'crescent_sweep',at,scale,angle=angle);fx(out,'contact_pop',hit,.35);actor(out,hero,'attack',2)
    elif skill=='shieldBash':
        fx(out,'pressure_wave',(950,700),.8,alpha=.8);fx(out,'contact_pop',(1000,700),.55);actor(out,hero,'attack',2)
    elif skill=='swordWave':
        fx(out,'sword_wave',target,.95);actor(out,hero,'cast',2)
    elif skill=='warCry':fx(out,'pressure_wave',hero,1.1,alpha=.8);actor(out,hero,'cast',3)
    elif skill=='charge':
        fx(out,'charge_trail',(1000,700),1);actor(out,(1000,700),'run',2)
    elif skill=='groundSlam':
        raster(out,scar,target,(256,256),1.1*CAM,alpha=.75);fx(out,'sky_impact',target,.85);actor(out,hero,'attack',2)
    elif skill=='bladeOrbit':
        # One source instance, no fabricated claim about final Code count.
        fx(out,'sky_sword',(1040,570),.7,angle=-.6);actor(out,hero,'cast',2)
    label(out,'WARRIOR / '+skill,'New soft masters applied to this profile. Static integration layout; not authoritative hit placement or gameplay.')
    return out

def encode(name,render,seconds=3.4):
    path=DOC/('n54-warrior-v3-'+name+'-60fps.mp4');n=round(seconds*60)
    proc=subprocess.Popen([FFMPEG,'-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1920x1080','-r','60','-i','-','-an','-c:v','libx264','-preset','veryfast','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart',str(path)],stdin=subprocess.PIPE)
    for i in range(n):proc.stdin.write(render(i/60).convert('RGB').tobytes())
    proc.stdin.close();assert proc.wait()==0
    gif=DOC/('n54-warrior-v3-'+name+'.gif')
    # Full-HD preserves actual 127px hero. GIF is a viewing derivative; MP4 is the60fps proof.
    cmd=[FFMPEG,'-hide_banner','-loglevel','error','-y','-i',str(path),'-vf','fps=25,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=none','-loop','0',str(gif)]
    subprocess.run(cmd,check=True)
    g=Image.open(gif);decoded=[];strip=Image.new('RGB',(1920*3,1080*2))
    for k,t in enumerate([0,.24,.8,1.12,2.1,3.32]):
        idx=min(g.n_frames-1,round(t*25));g.seek(idx);frame=g.convert('RGB');strip.paste(frame,((k%3)*1920,(k//3)*1080))
        decoded.append(dict(time=t,encodedFrame=idx,rgbaSHA256=hashlib.sha256(g.convert('RGBA').tobytes()).hexdigest()))
    stripPath=DOC/('n54-warrior-v3-'+name+'-decoded.png');strip.save(stripPath)
    still=DOC/('n54-warrior-v3-'+name+'-1920.png');render(1.12).convert('RGB').save(still)
    return dict(video=path.relative_to(ROOT).as_posix(),videoSHA256=sha(path),fps=60,samples=n,duration=n/60,size=list(SIZE),gif=gif.relative_to(ROOT).as_posix(),gifSHA256=sha(gif),encodedGIFFrames=g.n_frames,decoded=decoded,decodedAtlas=stripPath.relative_to(ROOT).as_posix(),still=still.relative_to(ROOT).as_posix(),runtimeCapture=False)

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--clips',action='store_true');p.add_argument('--sky-only',action='store_true');args=p.parse_args()
    pages=[]
    skills=list(rt['skills'])
    for start in range(0,9,3):
        page=Image.new('RGB',(1920,3240))
        for row,skill in enumerate(skills[start:start+3]):page.paste(overview(skill).convert('RGB'),(0,row*1080))
        path=DOC/f'n54-warrior-v3-skills-page{start//3+1:02d}.png';page.save(path)
        pages.append(dict(file=path.relative_to(ROOT).as_posix(),sha256=sha(path),skills=skills[start:start+3],eachViewUnscaledFHD=True))
    if args.clips and args.sky_only:
        previous=read(DOC/'n54-warrior-v3-motion-proof.json')
        clips=[previous['clips'][0],encode('sky',sky)]
    else:clips=[encode('whirl',whirl),encode('sky',sky)] if args.clips else []
    sky(1.13,-1).convert('RGB').save(DOC/'n54-warrior-v3-sky-left-1920.png')
    report=dict(task='N54-WARRIOR-V3-MOTION',masters=9,authoredAnimationFrames=0,pages=pages,clips=clips,heroScreenHeight=126.5625,camera=CAM,bodySHA256={s:sha(ROOT/legend[s]['file']) for s in bodies},runtimeManifestSHA256=sha(DOC/'n54-warrior-v3-runtime.json'),motionReference='art/source/n54/warrior-soft-v3/motion-reference.mjs',CodeACK=False,runtimeIntegrated=False,deployed=False,humanVisualReviewComplete=False)
    write(DOC/'n54-warrior-v3-motion-proof.json',report)
    print(json.dumps(dict(pages=len(pages),clips=len(clips),runtime=False)))
