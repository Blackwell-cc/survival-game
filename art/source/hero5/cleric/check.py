"""Independent delivered-art contract checks + landmark overlay. No artwork mutation."""
from PIL import Image,ImageDraw
from pathlib import Path
import json,hashlib
ROOT=Path(__file__).resolve().parents[4];CL=Path(__file__).resolve().parent.name
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def inside(p,b):return b[0]<=p[0]<b[2] and b[1]<=p[1]<b[3]
def main():
 p=ROOT/f'docs/art-previews/hero5-{CL}.json';doc=json.loads(p.read_text());checks=[];colours=set();allrows=[]
 for st,data in doc['states'].items():
  f=ROOT/data['file'];im=Image.open(f).convert('RGBA');assert sha(f)==data['sha256'],f'{st} hash'
  n=len(data['frames']);assert im.size==((960,960) if st=='showcase' else (192*n,192)),f'{st} dimensions'
  if st=='showcase':
   sm=im.resize((192,192),Image.Resampling.NEAREST);assert sm.resize((960,960),Image.Resampling.NEAREST).tobytes()==im.tobytes(),'showcase exactx5';im=sm
  pixels=set(im.get_flattened_data());assert {px[3] for px in pixels}<={0,255},f'{st} alpha';colours.update(px[:3] for px in pixels if px[3])
  overlay=Image.new('RGB',(1536,192),'#27383a');uni=set();gemstats=[]
  for i,m in enumerate(data['frames']):
   tile=im.crop((i*192,0,(i+1)*192,192));uni.add(tile.tobytes());bounds=tile.getbbox();assert list(bounds)==m['bodyBounds'],f'{st}:{i} bounds'
   assert bounds[0]>=2 and bounds[1]>=2 and bounds[2]<=190 and bounds[3]<=190,f'{st}:{i} margin'
   assert inside(m['grip'],m['fist']),f'{st}:{i} primary fist must contain primary grip'
   assert tile.getpixel(tuple(m['grip']))[3]==255,f'{st}:{i} opaque grip'
   assert m['headBoxIncludingBrim'][1]<=m['brim']<m['headBoxIncludingBrim'][3],f'{st}:{i} brim row'
   if m.get('secondaryGrip'):
    assert inside(m['secondaryGrip'],m['secondaryFist']),f'{st}:{i} secondary fist'
    assert tile.getpixel(tuple(m['secondaryGrip']))[3]==255,f'{st}:{i} opaque secondary grip'
   assert 0<=m['weaponAngleDegrees']<360
   for point in ['weaponTip','secondaryWeaponTip','gemLightCenter','bookPoint']:
    xy=m.get(point)
    if xy:assert tile.getpixel(tuple(xy))[3]==255,f'{st}:{i} {point} must be on rendered feature'
   if CL=='cleric':
    gx,gy=m['gemLightCenter'];blues=[]
    for x in range(max(0,gx-7),min(192,gx+8)):
     for y in range(max(0,gy-7),min(192,gy+8)):
      r,g,b,a=tile.getpixel((x,y))
      if a and b>r*1.3 and g>r*1.1 and b>100:blues.append([x,y])
    assert blues,f'{st}:{i} no blue facet near gem anchor'
    gemstats.append({'cellIndex':i,'blueFacetPixelCountNearGem':len(blues)})
   bg=Image.new('RGB',(192,192),'#27383a');bg.paste(tile,mask=tile.getchannel('A'));d=ImageDraw.Draw(bg)
   d.rectangle(m['headBoxIncludingBrim'],outline='#44aaff');d.line((m['headBoxIncludingBrim'][0],m['brim'],m['headBoxIncludingBrim'][2],m['brim']),fill='#ffe969')
   d.rectangle(m['fist'],outline='#ff4a67');d.ellipse((m['grip'][0]-1,m['grip'][1]-1,m['grip'][0]+1,m['grip'][1]+1),fill='#ff4a67')
   b=m.get('secondaryFist') or m.get('offhandFist')
   if b:d.rectangle(b,outline='#70e086')
   for point in ['weaponTip','secondaryWeaponTip','gemLightCenter']:
    if m.get(point):x,y=m[point];d.ellipse((x-1,y-1,x+1,y+1),fill='#54ffff')
   overlay.paste(bg,(i*192,0))
  assert len(uni)==n,f'{st} duplicated delivered frames'
  checks.append({'state':st,'file':data['file'],'sha256':data['sha256'],'frames':n,'uniqueFrames':len(uni),'boundsMarginsAlphaGripsBrim':'pass','gemChecks':gemstats})
  allrows.append(overlay)
 assert len(colours)<=64,f'shared palette has {len(colours)} colours'
 out=Image.new('RGB',(1536,len(allrows)*192),'#27383a')
 for i,row in enumerate(allrows):out.paste(row,(0,i*192))
 out.save(ROOT/f'docs/art-previews/hero5-{CL}-anchors.png')
 result={'class':CL,'passed':True,'canonicalPngCount':len(checks),'animationPoseCount':sum(c['frames'] for c in checks if c['state']!='showcase'),'sharedOpaqueColours':len(colours),'angleConvention':'0up90rightclockwise','checks':checks,'visualReviewIsSeparate':True,'runtimeClaim':False}
 (ROOT/f'docs/art-previews/hero5-{CL}-checks.json').write_text(json.dumps(result,indent=2)+'\n')
 print(json.dumps({k:v for k,v in result.items() if k!='checks'}))
if __name__=='__main__':main()
