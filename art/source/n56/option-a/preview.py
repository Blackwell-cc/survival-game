"""NORMAL static native/registration/size proofs. Final two-option GIF belongs to Head."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,hashlib
ROOT=Path(__file__).resolve().parents[4];OWN=Path(__file__).resolve().parent;DOC=ROOT/'docs/art-previews'
meta=json.loads((OWN/'manifest.json').read_text(encoding='utf8'));font=lambda n:ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf',n)
CAM=1.6875;BS=.5*CAM
floor=Image.open(ROOT/'art/source/n54/lair-ground/native/lair_tile_scorched_stone_a.png').convert('RGBA');grass=Image.open(ROOT/'public/assets/tile_grass_a.png').convert('RGBA')
body=Image.open(ROOT/'art/incoming/hero_mage_legendary_cast_6f.png').convert('RGBA').crop((512,0,768,256))
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rel(p):return Path(p).relative_to(ROOT).as_posix()
def bg(size,kind):
    out=Image.new('RGBA',size,(20,17,30,255));src=floor if kind=='lair' else grass;t=src.resize((108,108),Image.Resampling.BILINEAR)
    for y in range(0,size[1],108):
        for x in range(0,size[0],108):out.alpha_composite(t,(x,y))
    return out
def put(dst,im,anchor,point,scale):
    sz=[round(im.width*scale),round(im.height*scale)];q=im.resize(sz,Image.Resampling.BILINEAR);off=[round(point[i]-anchor[i]*scale) for i in [0,1]];dst.alpha_composite(q,off)
    return dict(nativeAnchor=anchor,screenPoint=point,uniformScreenScale=scale,topLeft=off,size=sz,blend='NORMAL',filter='BILINEAR')
native=Image.new('RGBA',(2048,1000),(19,16,28,255));overlay=Image.new('RGBA',(3072,1000),(19,16,28,255));nd=ImageDraw.Draw(native);od=ImageDraw.Draw(overlay)
nd.text((20,10),'N56 OPTION A / ORIGINAL RAW GEOMETRY + LEARNED ELEMENTAL NEON / NORMAL',font=font(27),fill='white');nd.text((20,50),'Each phase: actual lair floor then public/assets/tile_grass_a.png. Continuous alpha; no ADD, grey plate or old five-level alpha.',font=font(20),fill='#ebcce8')
od.text((20,10),'N56 OPTION A / OLD NATIVE - NEW CONTINUOUS RAW GEOMETRY - 50% REGISTRATION OVERLAY',font=font(29),fill='white');od.text((20,50),'Common scale230/627 and old semantic anchors. Overlay is a diagnostic, never an effect asset. Old native alpha was quantized; original RAW alpha is retained.',font=font(22),fill='#ebcce8')
previews=[]
for row,r in enumerate(meta['records']):
    new=Image.open(ROOT/r['nativePath']).convert('RGBA');old=Image.open(ROOT/r['baselinePath']).convert('RGBA')
    for n in range(4):
        a=new.crop((n*256,0,(n+1)*256,256));b=old.crop((n*256,0,(n+1)*256,256));y=105+row*292
        for k,kind in enumerate(['lair','grass']):
            tile=bg((256,256),kind);tile.alpha_composite(a);native.alpha_composite(tile,(n*512+k*256,y+26))
        nd.text((n*512+8,y),r['part']+' / '+str(n)+' / '+r['frames'][n]['phase'],font=font(18),fill='#ffe0b0')
        tiles=[]
        for label,im in [('old',b),('new',a),('overlay',Image.blend(b,a,.5))]:
            tile=Image.new('RGBA',(256,256),(20,17,30,255));tile.alpha_composite(im);tiles.append(tile)
        for k,t in enumerate(tiles):overlay.alpha_composite(t,(n*768+k*256,y+26))
        od.text((n*768+8,y),r['part']+' / '+str(n)+' / OLD | NEW | OVERLAY',font=font(20),fill='#ffe0b0')
for name,im in [('native-review',native),('old-new-overlay',overlay)]:
    p=DOC/('n56-option-a-'+name+'.png');im.convert('RGB').save(p);previews.append(dict(path=rel(p),sha256=sha(p),size=list(im.size),staticOnly=True))
for r in meta['records']:
    canvas=Image.new('RGBA',(1920,1080));placements=[];phase=2 if r['part']!='impact' else 1;fr=r['frames'][phase];sheet=Image.open(ROOT/r['nativePath']).convert('RGBA');f=sheet.crop((phase*256,0,(phase+1)*256,256));scale=r['drawScaleProposal']*CAM
    for col,kind in enumerate(['lair','grass']):
        p=bg((960,1080),kind);G=[240,650];target=[650,650]
        anchor=fr.get('leadingTipLowerEdge',fr.get('groundBase',fr['nativeOrigin']))
        fx=put(p,f,anchor,target,scale);hero=put(p,body,[128,192],G,BS);d=ImageDraw.Draw(p)
        d.rectangle((0,0,960,145),fill=(19,16,29,255));d.text((20,15),'OPTION A / '+r['part'].upper()+' / '+kind.upper(),font=font(28),fill='white');d.text((20,58),'NORMAL alpha / static phase'+str(phase)+' / original authored geometry',font=font(20),fill='#efd3e9');d.text((20,91),'Unchanged Mage draw0.5 x camera1.6875; nominal standing body126.56px.',font=font(18),fill='#efd3e9')
        d.rectangle((0,992,960,1080),fill=(19,16,29,255));d.text((20,1006),'ART SIZE / ALIGNMENT ONLY. Head composes warning -> fall -> impact GIF.',font=font(18),fill='#efd3e9');d.text((20,1036),'DrawScaleProposal '+str(r['drawScaleProposal'])+' unchanged. No Code / runtime / damage claim.',font=font(18),fill='#efd3e9')
        canvas.alpha_composite(p,(col*960,0));placements.append(dict(background=kind,hero=hero,effect=fx,targetGround=target,phase=phase))
    p=DOC/('n56-option-a-game-scale-'+r['part']+'.png');canvas.convert('RGB').save(p);previews.append(dict(path=rel(p),sha256=sha(p),size=[1920,1080],staticOnly=True,part=r['part'],placements=placements))
meta['previews']=previews;meta['producerVisualInspectionComplete']=False
for p in [OWN/'manifest.json',DOC/'n56-option-a-meteor.json']:p.write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
print(json.dumps([r['path'] for r in previews]))
