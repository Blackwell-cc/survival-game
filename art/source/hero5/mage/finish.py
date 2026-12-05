"""HERO5: only crop/resize/quantize/pack generated raster poses; no procedural artwork."""
from pathlib import Path
from PIL import Image
import json, hashlib, math, sys
from collections import deque

ROOT=Path(__file__).resolve().parents[4]
CLASS=Path(__file__).parent.name
BASE=ROOT/'art/source/hero5'/CLASS
PREVIEW=ROOT/'docs/art-previews'
CELL=192; BASELINE=168; BODY=150
def sha(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def components(mask,w,h):
    seen=bytearray(w*h); groups=[]
    for i,v in enumerate(mask):
        if not v or seen[i]: continue
        q=[i]; seen[i]=1; out=[]
        for j in q:
            out.append(j); x=j%w; y=j//w
            for k in ((j-1 if x else -1),(j+1 if x<w-1 else -1),(j-w if y else -1),(j+w if y<h-1 else -1)):
                if k>=0 and mask[k] and not seen[k]: seen[k]=1;q.append(k)
        groups.append(out)
    return sorted(groups,key=len,reverse=True)
def clean(im):
    im=im.convert('RGBA'); w,h=im.size; pix=list(im.get_flattened_data());mask=[c[3]>=180 for c in pix]
    cs=components(mask,w,h); assert cs
    keep=set(cs[0]); out=Image.new('RGBA',im.size)
    out.putdata([(*c[:3],255) if i in keep else (0,0,0,0) for i,c in enumerate(pix)])
    return out
def facebox(im):
    w,h=im.size; p=list(im.get_flattened_data());m=[]
    for i,(r,g,b,a) in enumerate(p):
        y=i//w;m.append(a and y<h*.66 and r>140 and .55<g/max(r,1)<.87 and .44<b/max(r,1)<.76 and r>g>b)
    cs=components(m,w,h)
    if not cs: return (int(w*.4),int(h*.2),int(w*.6),int(h*.4))
    q=cs[0];return (min(i%w for i in q),min(i//w for i in q),max(i%w for i in q)+1,max(i//w for i in q)+1)
def geometry(im):
    b=im.getbbox(); assert b; fb=facebox(im);fc=(fb[0]+fb[2])/2
    p=im.load(); ys=[]
    for y in range(max(0,fb[1])):
        for x in range(max(0,int(fc-(fb[2]-fb[0])*1.8)),min(im.width,int(fc+(fb[2]-fb[0])*1.8)+1)):
            r,g,bl,a=p[x,y]
            if a and bl>g*1.15 and bl>r*.85 and r<190: ys.append(y)
    top=min(ys) if ys else b[1]
    return b,fb,fc,top
def palette():
    path=BASE/'palette.json'
    if path.exists(): return json.loads(path.read_text())
    data=json.loads((BASE/'idle-generation.json').read_text(encoding='utf8')); raw=Image.open(ROOT/data['raw']).convert('RGBA')
    px=[c[:3] for c in raw.get_flattened_data() if c[3]>=180]
    rgb=Image.new('RGB',(len(px),1));rgb.putdata(px)
    q=rgb.quantize(colors=64,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
    pal=q.getpalette()[:192]; colors=[pal[i:i+3] for i in range(0,192,3)]
    path.write_text(json.dumps(colors,indent=2)+'\n'); return colors
def quantize(im,pal):
    pi=Image.new('P',(1,1)); flat=sum(pal,[]);pi.putpalette(flat+pal[0]*(256-len(pal)))
    rgb=im.convert('RGB').quantize(palette=pi,dither=Image.Dither.NONE).convert('RGB'); alpha=im.getchannel('A').point(lambda a:255 if a>=128 else 0)
    out=Image.merge('RGBA',(*rgb.split(),alpha)); p=out.load(); src=out.copy().load()
    def nearest(c): return tuple(min(pal,key=lambda q:sum((q[k]-c[k])**2 for k in range(3))))
    for y in range(im.height):
        for x in range(im.width):
            c=src[x,y]
            if not c[3]:p[x,y]=(0,0,0,0);continue
            if any(xx<0 or yy<0 or xx>=im.width or yy>=im.height or not src[xx,yy][3] for xx,yy in ((x-1,y),(x+1,y),(x,y-1),(x,y+1))):
                dark=nearest(tuple(int(v*.55) for v in c[:3]));p[x,y]=(*dark,255)
    return out
def nearest_point(im,xy):
    if xy is None:return None
    x,y=map(round,xy); p=im.load()
    for d in range(15):
        for yy in range(max(0,y-d),min(im.height,y+d+1)):
            for xx in range(max(0,x-d),min(im.width,x+d+1)):
                if p[xx,yy][3]:return [xx,yy]
    return list(min(((xx,yy) for yy in range(im.height) for xx in range(im.width) if p[xx,yy][3]),key=lambda q:(q[0]-x)**2+(q[1]-y)**2))
def finish(state):
    data=json.loads((BASE/f'{state}-generation.json').read_text(encoding='utf8'));raw=Image.open(ROOT/data['raw']).convert('RGBA');n=data['frames'];cols=data['cols'];rows=data['rows'];pal=palette()
    frames=[]; records=[]; scale_first=None; baseline=185 if state=='showcase' else BASELINE; body_target=176 if state=='showcase' else BODY
    for i in range(n):
        srcspec=data.get('frameSources',[{}]*n)[i]
        active=Image.open(ROOT/srcspec['raw']).convert('RGBA') if srcspec else raw
        ac=srcspec.get('cols',cols);ar=srcspec.get('rows',rows);ai=srcspec.get('index',i);col=ai%ac;row=ai//ac
        nominal=(round(col*active.width/ac),round(row*active.height/ar),round((col+1)*active.width/ac),round((row+1)*active.height/ar));pad=32 if state!='showcase' else 0
        box=(max(0,nominal[0]-pad),max(0,nominal[1]-pad),min(active.width,nominal[2]+pad),min(active.height,nominal[3]+pad));origin_offset=[nominal[0]-box[0],nominal[1]-box[1]]
        source=clean(active.crop(box));b,fb,fc,top=geometry(source)
        factor=body_target/max(1,b[3]-top) if state in ('idle','showcase') else body_target/(source.height*.759)
        if 'sourceScaleOverride' in data:factor=data['sourceScaleOverride']
        if 'factor' in srcspec:factor=srcspec['factor']
        # Uniform scale of actual source drawing. No pose geometry is created here.
        assert (b[2]-b[0])*factor<=CELL-4,('pose too wide at locked body scale',state,i)
        cut=source.crop(b);size=(max(1,round(cut.width*factor)),max(1,round(cut.height*factor)))
        cut=cut.resize(size,Image.Resampling.LANCZOS);cut=quantize(cut,pal)
        bob=([0,0,-1,0][i%4] if state=='idle' else [0,1,-1,-2,0,1,-1,-2][i%8] if state=='run' else 0)
        x=round((CELL-size[0])/2) if state=='death' else round(96-(fc-b[0])*factor);y=baseline+bob-size[1]+1
        x=max(2,min(x,CELL-2-size[0]))
        assert x>=2 and x+size[0]<=CELL-2 and y>=2 and y+size[1]<=CELL-2,(state,i,x,y,size,b,fb)
        canvas=Image.new('RGBA',(CELL,CELL));canvas.paste(cut,(x,y));actual=canvas.getbbox();frames.append(canvas)
        transform=lambda pt:[round(x+(pt[0]-b[0])*factor),round(y+(pt[1]-b[1])*factor)]
        head=[*transform([fb[0],top]),*transform([fb[2],fb[3]])]
        # Native semantic points are visually reviewed and can be overridden per sheet/frame.
        hand=nearest_point(canvas,[131,94]);off=nearest_point(canvas,[61,121]);tip=nearest_point(canvas,[143,32])
        override=BASE/f'{state}-landmarks.json'
        lm=json.loads(override.read_text())[i] if override.exists() else {}
        if lm.get('coordinateSpace')=='source-cell':
            oldtransform=transform
            transform=lambda pt:oldtransform([pt[0]+origin_offset[0],pt[1]+origin_offset[1]])
            lm=lm.copy()
            for k in ['grip','offhand','weaponTip','emitter','gemCentre']:
                if lm.get(k) is not None:lm[k]=transform(lm[k])
            for k in ['fist','offhandFist','headBoxBrim']:
                if lm.get(k) is not None:lm[k]=transform(lm[k][:2])+transform(lm[k][2:])
            if 'brimY' in lm:lm['brimY']=round(y+(lm['brimY']+origin_offset[1]-b[1])*factor)
        seed=lm.get('brimY',round(head[1]+(head[3]-head[1])*.45))
        hb=lm.get('headBoxBrim',head);gold=[]
        for yy in range(max(0,hb[1]),min(CELL,hb[3])):
            for xx in range(max(0,hb[0]),min(CELL,hb[2])):
                rr,gg,bb,aa=canvas.getpixel((xx,yy))
                if aa and rr>gg*1.1 and gg>bb*1.3 and gg>70:gold.append((xx,yy))
        brimpoint=min(gold,key=lambda q:(abs(q[1]-seed),abs(q[0]-(hb[0]+hb[2])/2))) if gold else None
        brimrow=brimpoint[1] if brimpoint else seed
        hand=nearest_point(canvas,lm.get('grip',hand));off=nearest_point(canvas,lm.get('offhand',off));tip=nearest_point(canvas,lm.get('weaponTip',tip));head=lm.get('headBoxBrim',head)
        emitter=nearest_point(canvas,lm.get('emitter',tip));gem=nearest_point(canvas,lm.get('gemCentre',tip))
        angle=math.degrees(math.atan2(tip[0]-hand[0],hand[1]-tip[1]))%360
        duration=round(1000/({'idle':6,'run':12,'attack':15,'cast':15,'hurt':10,'death':10,'showcase':1}[state]))
        records.append({'cell':i,'durationMs':duration,'groundPivot':[96,baseline],'bodyBounds':list(actual),'headBoxBrim':head,'headBoxIncludingHat':head,'brimY':brimrow,'brimPoint':list(brimpoint) if brimpoint else None,'boxConvention':'x0,y0 inclusive; x1,y1 exclusive','grip':hand,'fist':lm.get('fist',[max(0,hand[0]-4),max(0,hand[1]-5),min(CELL,hand[0]+5),min(CELL,hand[1]+6)]),'offhand':off,'offhandFist':lm.get('offhandFist'),'offhandReason':lm.get('offhandReason'),'weaponTip':tip,'emitter':emitter,'gemCentre':gem,'emitters':[{'kind':'staffGem','point':gem,'onOpaquePixel':True}]+([{'kind':'palm','point':off,'onOpaquePixel':True}] if state=='cast' and i in (2,3) else []),'emitterOnOpaquePixel':True,'weaponAngleDeg':round(angle,2),'angleDegrees':round(angle,2),'angleConvention':'0=up,90=right; clockwise','sourceCellBox':list(box),'sourceNominalCellBox':list(nominal),'sourceOriginOffset':origin_offset,'sourceAsset':srcspec.get('raw',data['raw']),'sourceBodyBox':list(b),'sourceHatTop':top,'uniformScale':factor,'placement':[x,y],'bodyHeightNative':round((b[3]-top)*factor),'bob':bob,'release':state in ('attack','cast') and i in (2,3)})
    sheet=Image.new('RGBA',(CELL*n,CELL))
    for i,im in enumerate(frames):sheet.paste(im,(i*CELL,0))
    target=ROOT/(f'art/incoming/hero_{CLASS}_default_showcase.png' if state=='showcase' else f'art/incoming/hero_{CLASS}_default_{state}_{n}f.png');export=sheet.resize((960,960),Image.Resampling.NEAREST) if state=='showcase' else sheet;export.save(target)
    PREVIEW.mkdir(exist_ok=True,parents=True);preview=PREVIEW/f'hero5-{CLASS}-{state}-native.png';sheet.save(preview)
    enlarged=[im.resize((CELL*3,CELL*3),Image.Resampling.NEAREST) for im in frames]
    gif=[]
    for im in enlarged:
        bg=Image.new('RGBA',im.size,(82,100,58,255));bg.alpha_composite(im);gif.append(bg.convert('RGB'))
    gif[0].save(PREVIEW/f'hero5-{CLASS}-{state}.gif',save_all=True,append_images=gif[1:],duration=[r['durationMs'] for r in records],disposal=2,**({'loop':0} if state in ('idle','run') else {}))
    game=Image.new('RGBA',(1920,1080),(82,100,58,255));f=frames[0].resize((162,162),Image.Resampling.NEAREST);game.alpha_composite(f,(879,459));game.save(PREVIEW/f'hero5-{CLASS}-{state}-game-scale.png')
    colors=set(c[:3] for c in sheet.get_flattened_data() if c[3]);assert len(colors)<=64;assert all(c[3] in (0,255) for c in sheet.get_flattened_data())
    changes=[sum(a!=b for a,b in zip(frames[i].get_flattened_data(),frames[(i+1)%n].get_flattened_data())) for i in range(n)];assert n==1 or all(c>50 for c in changes),changes
    metadata={'class':CLASS,'state':state,'file':str(target.relative_to(ROOT)).replace('\\','/'),'sha256':sha(target),'grid':[export.width,export.height],'nativeGrid':[sheet.width,sheet.height],'scale':5 if state=='showcase' else 1,'cell':[192,192],'neutralBodyTarget':body_target,'baseline':baseline,'paletteLimit':64,'palette':pal,'opaqueColors':len(colors),'alpha':'0/255','loop':state in ('idle','run'),'holdLast':state=='death','releaseFrames':[2,3] if state in ('attack','cast') else [],'frames':records,'successiveChangedPixels':changes,'raw':data['raw'],'rawSha256':sha(ROOT/data['raw']),'tool':'builtin-imagegen','scaleStatus':'Owner selected larger gameplay scale: HD192/body150, worldScale0.5, screenScale0.84375','semanticAnchorsReviewed':override.exists(),'status':'created; local commit only; not integrated'}
    (BASE/f'{state}-finishing.json').write_text(json.dumps(metadata,indent=2)+'\n')
    doc=PREVIEW/f'hero5-{CLASS}.json';m=json.loads(doc.read_text()) if doc.exists() else {'class':CLASS,'sheets':[]};m['sheets']=[s for s in m['sheets'] if s['state']!=state]+[metadata];doc.write_text(json.dumps(m,indent=2)+'\n')
    print(json.dumps({'class':CLASS,'state':state,'grid':metadata['grid'],'colors':len(colors),'changes':changes,'rawSize':raw.size}))
if __name__=='__main__':
    for state in sys.argv[1:]:finish(state)
