from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,hashlib
ROOT=Path(__file__).resolve().parents[5];OWN=Path(__file__).resolve().parent;DOC=ROOT/'docs/art-previews';m=json.loads((OWN/'manifest.json').read_text(encoding='utf8'))
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rel(p):return Path(p).relative_to(ROOT).as_posix()
font=lambda n:ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf',n)
body=Image.open(ROOT/'art/incoming/hero_mage_legendary_cast_6f.png').convert('RGBA').crop((512,0,768,256));CAM=1.6875;BS=.5*CAM
def put(dst,im,anchor,point,scale):
    sz=[round(im.width*scale),round(im.height*scale)];off=[round(point[i]-anchor[i]*scale) for i in [0,1]];dst.alpha_composite(im.resize(sz,Image.Resampling.BILINEAR),off);return dict(nativeAnchor=anchor,screenPoint=point,uniformScreenScale=scale,topLeft=off,size=sz,filter='BILINEAR',blend='NORMAL')
for r in m['records']:
    canvas=Image.new('RGBA',(1920,1080));placements=[];idx=2 if r['part']=='warning' else 1;f=r['frames'][idx];sheet=Image.open(ROOT/r['nativePath']).convert('RGBA');effect=sheet.crop((idx*256,0,(idx+1)*256,256))
    for col,kind in enumerate(['lair','grass']):
        path='art/source/n54/lair-ground/native/lair_tile_scorched_stone_a.png' if kind=='lair' else 'public/assets/tile_grass_a.png';tile=Image.open(ROOT/path).convert('RGBA').resize((108,108),Image.Resampling.BILINEAR);scene=Image.new('RGBA',(960,1080),(20,16,30,255))
        for y in range(0,1080,108):
            for x in range(0,960,108):scene.alpha_composite(tile,(x,y))
        anchor=f.get('groundBase',f['nativeOrigin']);fx=put(scene,effect,anchor,[650,650],r['drawScaleProposal']*CAM);actor=put(scene,body,[128,192],[235,650],BS);d=ImageDraw.Draw(scene)
        d.rectangle((0,0,960,150),fill=(20,16,30,255));d.text((20,12),'N56 V2 / '+r['part'].upper()+' / '+kind.upper(),font=font(29),fill='white');d.text((20,60),'New borderless graphic light / NORMAL / no outline or old-alpha lock',font=font(19),fill='#f1d1e9');d.text((20,94),'Unchanged Mage: draw0.5 x camera1.6875, nominal body126.56screenpx.',font=font(18),fill='#f1d1e9')
        d.rectangle((0,990,960,1080),fill=(20,16,30,255));d.text((20,1005),'PART A STATIC SOURCE PROOF ONLY. No owner palette choice or runtime claim.',font=font(18),fill='#f1d1e9');d.text((20,1036),'Head derives A/B colours and sequential meteor GIF from these same new shapes.',font=font(18),fill='#f1d1e9');canvas.alpha_composite(scene,(col*960,0));placements.append(dict(background=kind,phase=idx,effect=fx,body=actor))
    p=DOC/('n56-v2-ground-game-scale-'+r['part']+'.png');canvas.convert('RGB').save(p);m['previews'].append(dict(path=rel(p),sha256=sha(p),size=[1920,1080],part=r['part'],staticOnly=True,placements=placements))
for p in [OWN/'manifest.json',DOC/'n56-v2-ground.json']:p.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
print('Saved2 static NORMAL Mage-size proofs; no GIF generated')
