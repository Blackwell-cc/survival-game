#!/usr/bin/env python
"""Read-only actual-asset compositor. No canonical writes or generated visual bodies.
Run from repo root: <python> art/source/map-scene/render.py [--final]
Partial only: --partial-tex-commit=abeb76f (explicit committed G3 snapshot).
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageChops,ImageSequence
import argparse,json,hashlib,subprocess,io,math,random,re,sys
import numpy as np
from hash_policy import digest,utf8_lf,TEXT_POLICY,BINARY_POLICY
ROOT=Path.cwd();OUT=ROOT/'docs/art-previews';SOURCE=ROOT/'art/source/map-scene';WORLD=1.6875;HD=WORLD*.5;SCREEN=(1920,1080)
args=argparse.ArgumentParser();args.add_argument('--final',action='store_true');args.add_argument('--partial-tex-commit');args.add_argument('--partial-poi-commit');args.add_argument('--stills-only',action='store_true');ARGS=args.parse_args()
def font(size):
 for file in ['C:/Windows/Fonts/arial.ttf','DejaVuSans.ttf']:
  try:return ImageFont.truetype(file,size)
  except OSError:pass
 return ImageFont.load_default()
FONT=font(21);SMALL=font(15)
def sha(b):return digest(b,BINARY_POLICY)
def text_sha(b):return digest(b,TEXT_POLICY)
CODE_PATHS=['art/source/map-scene/render.py','art/source/map-scene/geometry.py','art/source/map-scene/handoff.py','art/source/map-scene/hash_policy.py','art/source/map-scene/audit.py']
CODE_SNAPSHOT={path:text_sha((ROOT/path).read_bytes()) for path in CODE_PATHS}
def gitblob(rev,path):return subprocess.check_output(['git','show',f'{rev}:{path}'],stderr=subprocess.DEVNULL)
def readjson(path):return json.loads((ROOT/path).read_text(encoding='utf-8-sig'))
def title(im,text,sub=''):
 d=ImageDraw.Draw(im);d.rectangle((0,0,1920,69),fill='#1a1526');d.text((22,10),text,font=FONT,fill='#f4e7ce');d.text((22,40),sub,font=SMALL,fill='#d1c8bc')
TEX=[f'tile_town_{f}_{v}.png' for f in ['grass','cobble'] for v in 'abc']+['tile_town_patch_moss_edge.png','tile_town_patch_leaf_litter.png','prop_env_ruined_wall_moss.png','prop_env_broken_pillar_moss.png']+[f'tile_town_road_stamp_{v}.png' for v in 'abc']+[f'tile_town_patch_grass_over_{v}.png' for v in 'ab']+['tile_town_patch_shade.png']
POI=['prop_town_quest_board.png','prop_town_fountain.png','prop_town_fountain_water_3f.png','prop_env_wave_gate.png','fx_env_wave_gate_idle_8f.png','fx_env_wave_gate_open_12f.png','prop_env_waystone.png','fx_env_waystone_8f.png']
issues=[];inputs=[];images={};specs={};snapshots={};N50=readjson('docs/art-previews/n50-village-kit.json');PLAN=readjson('art/source/n50-plan.json');assert len(PLAN['assets'])==55
metadata={}
for family,path,contract in [('TEX','docs/art-previews/map-tex-kit.json',TEX),('POI','docs/art-previews/map-poi-kit.json',POI)]:
 data=(ROOT/path).read_bytes();m=json.loads(data.decode('utf-8-sig'));metadata[family]=m;inputs.append(dict(path=path,sha256=text_sha(data),hashPolicy=TEXT_POLICY,role='current authoritative metadata'))
 snapshot=ARGS.partial_tex_commit if family=='TEX' else ARGS.partial_poi_commit
 if snapshot:
  if ARGS.final:raise SystemExit('--final cannot use any committed partial snapshot')
  data=gitblob(snapshot,path);m=json.loads(data.decode('utf-8-sig'));metadata[family]=m;inputs.append(dict(path=f'git:{snapshot}:{path}',sha256=text_sha(data),hashPolicy=TEXT_POLICY,role='explicit partial-only committed snapshot'))
 if len(m['assets'])!=len(contract) or not m.get('complete',False):issues.append(f'{family} metadata incomplete: {len(m["assets"])}/{len(contract)}')
 for name in contract:
  a=next((a for a in m['assets'] if a['file']==name),None)
  if not a:issues.append('missing metadata '+name);continue
  specs[name]=a
  if snapshot:snapshots[name]=snapshot
for a in N50['assets']:
 if a['file'] not in specs:specs[a['file']]=a

def load(name,required=False):
 if name in images:return images[name]
 a=specs.get(name)
 if not a:
  if required:issues.append('absent '+name)
  return None
 path='art/incoming/'+name;data=(ROOT/path).read_bytes() if (ROOT/path).exists() else None;source=path
 if data is None or sha(data)!=a.get('sha256'):
  rev=snapshots.get(name)
  if rev:
   data=gitblob(rev,path);source=f'git:{rev}:{path}';issues.append('pending current publication '+name)
  else:
   if required:issues.append('missing or SHA mismatch '+name)
   return None
 if sha(data)!=a.get('sha256'):raise ValueError('Snapshot SHA mismatch '+name)
 im=Image.open(io.BytesIO(data)).convert('RGBA');grid=a['grid'];scale=a.get('scale',1)
 if im.size!=tuple(v*scale for v in grid):raise ValueError('wrong source dimensions '+name)
 native=im.resize(grid,Image.Resampling.NEAREST);arr=np.asarray(native)
 if scale>1 and not np.array_equal(np.asarray(im),np.repeat(np.repeat(arr,scale,axis=0),scale,axis=1)):raise ValueError('noninteger grid '+name)
 visible=arr[:,:,3]>0;colors=len({tuple(p) for p in arr[visible,:3]});alpha=sorted(set(map(int,arr[:,:,3].flat)));isfx=name.startswith('fx_env_');cap=64 if isfx else (32 if name in TEX and not name.startswith('prop_') else 48)
 if colors>cap or not set(alpha)<=({0,64,128,192,255} if isfx else {0,255}):raise ValueError('palette/alpha contract '+name)
 match=re.search(r'_(\d+)f\.png$',name)
 if match and native.width!=native.height*int(match.group(1)):raise ValueError('invalid native sheet frame grid '+name)
 images[name]=native;inputs.append(dict(path=source,file=name,sha256=sha(data),hashPolicy=BINARY_POLICY,nativeGrid=grid,integerEnlargement=scale,exactGrid=True,nativeRgbaSha256=sha(arr.tobytes()),colors=colors,alphaSteps=alpha,role='MAP canonical' if name in TEX+POI else 'read-only N50 reuse'))
 return native
for name in TEX+POI:load(name,True)
if load('prop_env_wave_gate.png') is not None:
 gateRect=specs['prop_env_wave_gate.png']['anchors']['gatePassage']['rect'];a=np.asarray(load('prop_env_wave_gate.png'));gx,gy,gw,gh=[gateRect[k] for k in ['x','y','width','height']];assert gw>=200 and (a[gy:gy+gh,gx:gx+gw,3]==0).all(),'actual gate transparent passage'
# Strict final guard binds every current PNG and manifest to freshly fetched night, not a stale worker snapshot.
if ARGS.final:
 for path in ['docs/art-previews/map-tex-kit.json','docs/art-previews/map-poi-kit.json']:
  if text_sha((ROOT/path).read_bytes())!=text_sha(gitblob('origin/codex/night-art',path)):issues.append('stale current manifest '+path)
 for name in TEX+POI:
  path='art/incoming/'+name
  try:
   if not (ROOT/path).exists() or sha((ROOT/path).read_bytes())!=sha(gitblob('origin/codex/night-art',path)):issues.append('not current night SHA '+name)
  except subprocess.CalledProcessError:issues.append('not published '+name)
 if issues:raise SystemExit('FINAL GUARD REJECTED:\n'+'\n'.join(sorted(set(issues))))
HEROES={}
hero_runtime=readjson('docs/art-previews/hero5-runtime-v2.json')
assert hero_runtime['display']['cell']==192 and hero_runtime['display']['groundOrigin']==[96,169] and hero_runtime['display']['drawScale']==.5
for cls in ['warrior','archer','assassin','cleric','mage']:
 state=hero_runtime['classes'][cls]['states']['idle'];path=state['file'];data=(ROOT/path).read_bytes();assert sha(data)==state['sha256'];im=Image.open(io.BytesIO(data)).convert('RGBA');cell=state['cell'];assert cell==192 and len(state['frames'])==2 and im.size==(cell*2,cell);HEROES[cls]=im.crop((0,0,cell,cell));inputs.append(dict(path=path,sha256=sha(data),hashPolicy=BINARY_POLICY,role='current v2 quiet neutral idle frame0 held; approved walk is separate',nativeGrid=list(im.size),cell=cell,frameIndex=0))
for path in ['art/prompts/59-map-texture-and-landmarks.md','art/prompts/60-map-assembled-proof.md','art/source/map-refresh/owner-brief.json','docs/art-previews/n50-village-kit.json','art/source/n50-plan.json','docs/art-previews/hero5-runtime-v2.json']:
 inputs.append(dict(path=path,sha256=text_sha((ROOT/path).read_bytes()),hashPolicy=TEXT_POLICY,role='read-only requirements/current anchors'))

def origin(name):
 a=specs[name];return a.get('groundOrigin') or a.get('origin') or a.get('anchors',{}).get('origin') or [a['grid'][0]/2,a['grid'][1]-2]
def parts(im):
 aa=np.asarray(im).copy();black=(aa[:,:,:3]==0).all(axis=2)&(aa[:,:,3]>0);body=aa.copy();body[black]=0;sh=np.zeros_like(aa);sh[black,3]=51;return Image.fromarray(body),Image.fromarray(sh)
def disp(im):return im.resize((round(im.width*HD),round(im.height*HD)),Image.Resampling.BILINEAR)
def over(im,src,x,y):im.alpha_composite(src,(round(x),round(y)))
def additive(im,src,x,y):
 x,y=round(x),round(y);x0,y0=max(0,x),max(0,y);x1,y1=min(1920,x+src.width),min(1080,y+src.height)
 if x1<=x0 or y1<=y0:return
 a=np.asarray(src.crop((x0-x,y0-y,x1-x,y1-y))).astype(float);b=np.asarray(im.crop((x0,y0,x1,y1))).copy();b[:,:,:3]=np.minimum(255,b[:,:,:3]+a[:,:,:3]*(a[:,:,3:4]/255));im.paste(Image.fromarray(b),(x0,y0))
TERRAIN={v:{} for v in ['plaza','gate']};GROUND_PLACEMENTS={v:[] for v in ['plaza','gate']}
def ground(family='grass',seed=1,view=None):
 im=Image.new('RGBA',SCREEN);rng=random.Random(seed);rows=[]
 for y in range(0,1080,108):
  row=[]
  for x in range(0,1920,108):
   v=rng.choice('abc');row.append(v);over(im,load(f'tile_town_{family}_{v}.png').resize((108,108),Image.Resampling.BILINEAR),x,y)
  rows.append(''.join(row))
 if view:TERRAIN[view][family]=dict(seed=seed,worldTopLeft=[0,0],tileWorldSize=[64,64],variantRows=rows,filePattern=f'tile_town_{family}_{{variant}}.png',clipToScreen=True)
 return im

def make_layout(view):
 ps=[]
 def p(name,x,y,role='scenery'):ps.append(dict(id=view+'-'+str(len(ps)),file=name,screenAnchor=[x,y],worldAnchor=[x/WORLD,y/WORLD],role=role))
 if view=='plaza':
  for n,x,y in [('inn',330,440),('house_blue',940,340),('potion_shop',1530,470),('house_green',1730,955)]:p('prop_town_'+n+'.png',x,y,'building front')
  for n,x,y in [('stall_red',220,805),('stall_blue',410,815),('market_rug',225,830),('market_rug',425,845),('crate_group',120,800),('barrel_group',510,800),('sacks',95,845),('hand_cart',505,875),('inn_table_set',520,555),('bench',1175,460),('bench',1280,860),('planter',180,470),('planter',535,465),('planter',1405,500),('planter',1660,500),('flower_bed',1170,475),('flower_bed',1280,880),('lamp_post',590,490),('lamp_post',1245,470),('lamp_post',1420,820)]:p('prop_town_'+n+'.png',x,y,'grouped market/rest detail')
  for n,x,y in [('herb_garden_bed',1650,575),('vegetable_patch',1750,575),('chicken_coop',1820,570),('fence_h',1660,620),('fence_h',1760,620),('planter',1640,970),('planter',1820,970),('bench',430,1010),('flower_bed',415,1020),('lamp_post',330,1020),('barrel_group',1825,915),('signpost',1325,520)]:p('prop_town_'+n+'.png',x,y,'edge garden/rest group')
  p('prop_town_fountain.png',970,755,'landmark');p('prop_town_quest_board.png',1350,805,'landmark')
  for n,x,y in [('oak',70,390),('pine',180,290),('pine',80,130),('oak',1240,245),('pine',1300,200),('pine',1840,195),('oak',650,350),('pine',735,360),('mushroom',1190,360),('pine',1840,435),('oak',1760,620),('mushroom',90,1050),('pine',260,1060),('oak',1920,1100),('pine',1900,1090)]:p('prop_town_tree_'+n+'.png',x,y,'mature tree group')
  p('prop_env_ruined_wall_moss.png',1550,950,'planted edge');p('prop_env_broken_pillar_moss.png',600,1020,'planted edge')
  heroes=[('warrior',715,815),('assassin',610,565),('archer',1460,650),('cleric',975,965),('mage',1220,970)]
 else:
  p('prop_env_wave_gate.png',1130,550,'zone gate');p('prop_env_waystone.png',850,735,'route marker')
  # Three asymmetric depth islands, not evenly spaced independent tree/wall specimens.
  for n,x,y in [('oak',690,190),('mushroom',780,300),('oak',120,365),('oak',425,305),('pine',595,430),('mushroom',275,490),('pine',90,550),('pine',225,665),('oak',430,680),('pine',625,625),('pine',900,215),('oak',1370,285),('mushroom',1675,505),('pine',1470,485),('oak',1560,685),('pine',1795,665),('pine',1870,530),('mushroom',105,1100),('pine',375,1075),('oak',255,1160),('oak',1880,1085),('pine',1685,1150)]:p('prop_town_tree_'+n+'.png',x,y,'asymmetric layered grove island')
  for n,x,y in [('rock_group',620,685),('rock_group',505,740),('rock_group',1410,740),('rock_group',1565,830),('rock_group',1730,985),('rock_group',425,1035),('bench',720,855),('lamp_post',660,865),('flower_bed',725,875)]:p('prop_town_'+n+'.png',x,y,'clustered grove edge/rest detail')
  p('prop_env_ruined_wall_moss.png',725,575,'left grove ruin core');p('prop_env_ruined_wall_moss.png',1510,785,'right grove ruin core');p('prop_env_broken_pillar_moss.png',545,770,'left lower ruin fragment')
  heroes=[('warrior',1130,550),('archer',1320,705),('mage',1040,885)]
 for cls,x,y in heroes:ps.append(dict(id=view+'-hero-'+cls,hero=cls,screenAnchor=[x,y],worldAnchor=[x/WORLD,y/WORLD],frame=0,role='stationary neutral scale reference'))
 return ps
LAYOUTS={v:make_layout(v) for v in ['plaza','gate']};PLACEMENTS={};ground_cache={};scene_cache={}
def floor(view):
 if view in ground_cache:return ground_cache[view].copy()
 im=ground(seed=21 if view=='plaza' else 49,view=view);cobble=ground('cobble',71,view=view);mask=Image.new('L',SCREEN);d=ImageDraw.Draw(mask)
 if view=='plaza':
  d.polygon([(450,460),(770,415),(1070,420),(1320,465),(1440,615),(1470,850),(1270,1080),(670,1080),(540,910),(445,675)],fill=255)
  for points,width in [([(310,440),(345,530),(610,600)],140), ([(940,340),(940,460)],140), ([(1530,470),(1480,540),(1350,600)],140), ([(400,820),(590,800)],160), ([(1270,1005),(1730,1005)],110)]:d.line(points,fill=255,width=width,joint='curve')
 else:d.line([(900,1160),(940,950),(1010,770),(1130,550),(1190,360),(1200,60)],fill=255,width=250,joint='curve')
 im=Image.composite(cobble,im,mask).convert('RGBA');rng=random.Random(76)
 # Border is covered by actual authored stamps/grass overlays; polygons only choose placement of real tile rasters.
 if view=='plaza':
  edge=[(275,465),(330,540),(360,590),(420,550),(460,510),(885,365),(1005,370),(865,420),(1030,425),(1450,500),(1580,485),(1480,580),(1560,550),(450,500),(450,620),(500,800),(570,940),(720,1030),(920,1050),(1200,1030),(1370,930),(1420,790),(1420,650),(1350,520),(1170,450),(1020,430),(800,445),(650,465)]
 else:edge=[(x+side*130,y) for y,x in [(1060,925),(910,950),(760,1015),(600,1100),(430,1180),(270,1200),(120,1200)] for side in [-1,1]]
 marr=np.asarray(mask);boundary=(marr>0)&((np.roll(marr,1,0)==0)|(np.roll(marr,-1,0)==0)|(np.roll(marr,1,1)==0)|(np.roll(marr,-1,1)==0));edge=[]
 for by in range(70,1080,84):
  for bx in range(0,1920,84):
   ey,ex=np.where(boundary[by:by+84,bx:bx+84])
   if len(ex):edge.append((bx+int(np.median(ex)),by+int(np.median(ey))))
 for j,(x,y) in enumerate(edge):
  for file,dx,dy in [(f'tile_town_road_stamp_{"abc"[j%3]}.png',0,0),(f'tile_town_patch_grass_over_{"ab"[j%2]}.png',(-35 if x<960 else 35),0)]:
   a=load(file)
   if a:
    img=disp(a);over(im,img,x+dx-img.width/2,y+dy-img.height/2);GROUND_PLACEMENTS[view].append(dict(file=file,worldCentre=[(x+dx)/WORLD,(y+dy)/WORLD],originNative=[a.width/2,a.height/2],layer='ground decoration; no collider'))
 if view=='plaza':
  for j,p in enumerate(LAYOUTS[view]):
   if p.get('hero'):continue
   name=p['file'];x,y=p['screenAnchor']
   if 'tree_' in name or 'ruin' in name or 'pillar' in name:
    for file,dx,dy in [('tile_town_patch_shade.png',0,-10),('tile_town_patch_moss_edge.png',0,-2),('tile_town_patch_leaf_litter.png',35,8)]:
     a=load(file)
     if a:
      img=disp(a);over(im,img,x+dx-img.width/2,y+dy-img.height/2);GROUND_PLACEMENTS[view].append(dict(file=file,worldCentre=[(x+dx)/WORLD,(y+dy)/WORLD],originNative=[a.width/2,a.height/2],layer='ground decoration; no collider'))
 else:
  patches=[('shade',300,560,0),('shade',485,615,90),('shade',650,540,180),('moss_edge',510,670,90),('leaf_litter',645,705,90),('leaf_litter',380,745,180),('moss_edge',205,640,270),('shade',1560,590,90),('shade',1710,690,0),('moss_edge',1425,745,180),('leaf_litter',1625,845,0),('leaf_litter',1770,730,90),('moss_edge',1665,545,270),('shade',180,1025,0),('moss_edge',370,1040,90),('leaf_litter',420,1080,180),('shade',1830,1060,90),('moss_edge',1705,1010,270),('leaf_litter',1770,1000,0)]
  for kind,x,y,rotation in patches:
   name='tile_town_patch_'+kind+'.png';raw=load(name)
   if raw is None:continue
   img=disp(raw).rotate(rotation,Image.Resampling.BICUBIC,expand=True);over(im,img,x-img.width/2,y-img.height/2);GROUND_PLACEMENTS[view].append(dict(file=name,worldCentre=[x/WORLD,y/WORLD],originNative=[raw.width/2,raw.height/2],rotationDegrees=rotation,layer='ground-only island dressing; no collider'))
 for p in LAYOUTS[view]:
  if p.get('hero'):continue
  if p['file']=='prop_town_market_rug.png':
   raw=load(p['file']);o=origin(p['file']);x,y=p['screenAnchor'];over(im,disp(raw),x-o[0]*HD,y-o[1]*HD);continue
  raw=load(p['file'])
  if raw is None:continue
  body,shadow=parts(raw);o=origin(p['file']);x,y=p['screenAnchor'];over(im,disp(shadow),x-o[0]*HD,y-o[1]*HD)
 # Actual selected N49 shadow raster, opacity reduced; no hero body changes.
 shspec=next(a for a in readjson('docs/art-previews/n49-town-ground.json')['assets'] if a['file']=='tile_town_shadow_blob.png');name=shspec['file'];specs[name]=shspec;shadow=load(name)
 if shadow:
  shadow=shadow.resize((56,20),Image.Resampling.BILINEAR);aa=np.asarray(shadow).copy();aa[:,:,3]=(aa[:,:,3]*.18).astype('uint8');shadow=Image.fromarray(aa)
  for p in LAYOUTS[view]:
   if p.get('hero'):x,y=p['screenAnchor'];over(im,shadow,x-28,y-9)
 ground_cache[view]=im.copy();return im

def frame_for(name,time_ms):
 a=specs[name];im=load(name);n=int(re.search(r'_(\d+)f\.png$',name).group(1)) if re.search(r'_(\d+)f\.png$',name) else 1;cell=im.height;dur=a.get('timingsMs',[120]*n);phase=time_ms%sum(dur);fr=0
 for j,duration in enumerate(dur):
  if phase<duration:fr=j;break
  phase-=duration
 return im.crop((fr*cell,0,(fr+1)*cell,cell)),fr

def render(view,tick=0):
 im=floor(view);draws=[]
 # Additive layers are authored light sprites only, beneath actors and normal solid bodies.
 for p in LAYOUTS[view]:
  if p.get('hero'):continue
  effects=[]
  if p['file']=='prop_env_wave_gate.png':effects=[('fx_env_wave_gate_open_12f.png' if 960<=tick<2130 else 'fx_env_wave_gate_idle_8f.png')]
  # Waystone glint is attached above its stone body below actors, not hidden below the stone.
  for fx in effects:
   if load(fx) is None:continue
   raw,fr=frame_for(fx,tick-960 if 'open_12' in fx else tick);a=specs[fx];fo=specs[p['file']]['anchors']['fxOverlay'];offset=fo['origin'];po=origin(p['file']);x,y=p['screenAnchor'];additive(im,disp(raw),x+(offset[0]-po[0])*HD,y+(offset[1]-po[1])*HD)
 for p in sorted(LAYOUTS[view],key=lambda p:p['screenAnchor'][1]):
  x,y=p['screenAnchor']
  if p.get('hero'):raw=HEROES[p['hero']];over(im,disp(raw),x-96*HD,y-169*HD);continue
  if p['file']=='prop_town_market_rug.png':continue
  raw=load(p['file'])
  if raw is None:continue
  body,_=parts(raw);o=origin(p['file']);top=[x-o[0]*HD,y-o[1]*HD];over(im,disp(body),*top)
  if p['file']=='prop_env_waystone.png' and load('fx_env_waystone_8f.png') is not None:
   light,phase=frame_for('fx_env_waystone_8f.png',tick);fo=specs[p['file']]['anchors']['fxOverlay']['origin'];additive(im,disp(light),top[0]+fo[0]*HD,top[1]+fo[1]*HD)
  if p['file']=='prop_town_fountain.png' and load('prop_town_fountain_water_3f.png') is not None:
   water,fr=frame_for('prop_town_fountain_water_3f.png',tick);ov=specs[p['file']]['anchors']['waterOverlayOrigin'];assert ov==[136,64];over(im,disp(water),top[0]+136*HD,top[1]+64*HD)
 status='FINAL INPUTS / art composition only' if ARGS.final else 'PARTIAL / '+str(len(set(issues)))+' pending input issues'
 title(im,'MAP-SCENE | '+view.upper()+' | '+status,'Actual assets; stationary HERO5 neutral frame0; normal bodies + authored ADD lights; not runtime or owner-approved layout')
 if issues:
  text='Missing/pending: '+', '.join(sorted(set(q.split()[-1] for q in issues)));ImageDraw.Draw(im).rectangle((0,1030,1920,1080),fill='#1a1526');ImageDraw.Draw(im).text((18,1041),text[:220],font=SMALL,fill='#f0bf91')
 return im

def contact():
 im=Image.new('RGBA',(1920,1200),'#1a1526')
 for i,name in enumerate(TEX+POI):
  x=i%6*320;y=i//6*300;raw=load(name);label=name.replace('tile_town_','').replace('prop_town_','').replace('prop_env_','').replace('fx_env_','');ImageDraw.Draw(im).text((x+5,y+5),label,font=SMALL,fill='#f4e7ce')
  if raw:
   # Contact of every authored frame in the cell, never duplicate a still as animation coverage.
   n=int(re.search(r'_(\d+)f\.png$',name).group(1)) if re.search(r'_(\d+)f\.png$',name) else 1
   if n==1:
    f=raw;sc=min(1,310/f.width,250/f.height);f=f.resize((round(f.width*sc),round(f.height*sc)),Image.Resampling.NEAREST);over(im,f,x+(320-f.width)/2,y+37)
   else:
    cell=raw.height;cols=4 if n>3 else 3;ss=min(72,310//cols);rows=math.ceil(n/cols)
    for j in range(n):f=raw.crop((j*cell,0,(j+1)*cell,cell)).resize((ss,ss),Image.Resampling.NEAREST);over(im,f,x+5+(j%cols)*(ss+3),y+42+(j//cols)*(ss+3))
    ImageDraw.Draw(im).text((x+5,y+272),f'all{n} frames; native{cell}; contact reduced for layout',font=SMALL,fill='#d1c8bc')
  else:ImageDraw.Draw(im).text((x+12,y+110),'MISSING CURRENT INPUT\nNo substitute rendered',font=FONT,fill='#f0bf91')
 im.save(OUT/'map-scene-contact24.png')
 atlas=Image.new('RGBA',(3072,1600),'#1a1526')
 for i,name in enumerate(TEX+POI):
  raw=load(name);x=i%6*512;y=i//6*400;ImageDraw.Draw(atlas).text((x+6,y+4),name,font=SMALL,fill='#f4e7ce')
  if raw is None:continue
  n=int(re.search(r'_(\d+)f\.png$',name).group(1)) if re.search(r'_(\d+)f\.png$',name) else 1;first=raw.crop((0,0,raw.height,raw.height)) if n>1 else raw;over(atlas,first,x+(512-first.width)/2,y+38)
  if n>1:
   cell=raw.height;cols=min(4,n);sheet=Image.new('RGBA',(cols*cell,math.ceil(n/cols)*cell),'#1a1526')
   for j in range(n):over(sheet,raw.crop((j*cell,0,(j+1)*cell,cell)),j%cols*cell,j//cols*cell)
   sheet.save(OUT/f'map-scene-native-frames-{name}');ImageDraw.Draw(atlas).text((x+6,y+375),f'frame0 native1x; all{n} in native-frames contact',font=SMALL,fill='#d1c8bc')
 atlas.save(OUT/'map-scene-contact24-native.png')

def save_gif(view):
 if view=='plaza':times=[0,120,240,360]
 else:
  events={0,4800};events.update(range(0,4801,150));events.update(t for t in range(0,4801,120) if not 960<t<2130);acc=960
  for d in specs.get('fx_env_wave_gate_open_12f.png',{}).get('timingsMs',[80]*12):events.add(acc);acc+=d
  events.add(acc);times=sorted(events)
 frames=[render(view,t).convert('RGB').resize((960,540),Image.Resampling.BILINEAR) for t in times[:-1]];durations=[b-a for a,b in zip(times,times[1:])];pal=frames[0].quantize(colors=256,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE);enc=[im.quantize(palette=pal,dither=Image.Dither.NONE) for im in frames];path=OUT/f'map-scene-{view}.gif';enc[0].save(path,save_all=True,append_images=enc[1:],duration=durations,loop=0,optimize=False);assert path.stat().st_size<=8*1024*1024
 for legacy in OUT.glob(f'map-scene-{view}-decoded-*.png'):
  assert legacy.resolve().parent==OUT.resolve() and legacy.name.startswith(f'map-scene-{view}-decoded-');legacy.unlink()
 gif=Image.open(path);decoded=[];capture=[0,120,240] if view=='plaza' else [0,840,960,1300,1600,1900,2130,4740];actualTime=0
 for i,im in enumerate(ImageSequence.Iterator(gif)):
  duration=im.info.get('duration');decoded.append(dict(frame=i,timeMs=actualTime,durationMs=duration,rgbaSha256=sha(im.convert('RGBA').tobytes())))
  if any(actualTime<=want<actualTime+duration for want in capture):im.convert('RGB').save(OUT/f'map-scene-{view}-decoded-{i}.png')
  actualTime+=duration
 assert actualTime==times[-1]
 return dict(path=path.relative_to(ROOT).as_posix(),sha256=sha(path.read_bytes()),hashPolicy=BINARY_POLICY,sizeBytes=path.stat().st_size,displaySize=[960,540],totalDurationMs=actualTime,sourceSchedule=times,decodedFrames=decoded,stationaryHeroes=True,gateOpenIntervalMs=[960,2130] if view=='gate' else None)
def fx_contexts():
 proof=Image.new('RGBA',(960,930),'#1a1526')
 for row,name in enumerate(['fx_env_wave_gate_idle_8f.png','fx_env_wave_gate_open_12f.png','fx_env_waystone_8f.png']):
  raw=load(name)
  if raw is None:continue
  cell=raw.height;peak=specs[name].get('peakFrame',0);piece=raw.crop((peak*cell,0,(peak+1)*cell,cell))
  for col,mode in enumerate(['grass NORMAL','grass ADD','dark ADD']):
   x,y=col*320,row*310
   if col<2:
    tile=load('tile_town_grass_a.png');bg=Image.new('RGBA',(320,310))
    for ty in range(0,310,128):
     for tx in range(0,320,128):over(bg,tile,tx,ty)
    over(proof,bg,x,y)
   px,py=x+(320-cell)/2,y+40
   if col==0:over(proof,piece,px,py)
   else:additive(proof,piece,px,py)
   ImageDraw.Draw(proof).rectangle((x,y,x+320,y+32),fill='#1a1526');ImageDraw.Draw(proof).text((x+5,y+4),name.replace('fx_env_','')+f' peak{peak}',font=SMALL,fill='#f4e7ce');ImageDraw.Draw(proof).text((x+5,y+288),mode,font=SMALL,fill='#f4e7ce')
 proof.save(OUT/'map-scene-fx-contexts.png')
fx_contexts()
for v in ['plaza','gate']:render(v).convert('RGB').save(OUT/f'map-scene-{v}.png')
from geometry import geometry
GEOMETRY=geometry(LAYOUTS,specs,origin,WORLD,OUT)
if ARGS.final:
 assert all(not g['laneViolations'] and all(a['diagnosticRadius12Clear'] for a in g['actors']) and all(a['destinationOutsideAllBlockers'] for a in g['approaches']) for g in GEOMETRY.values()),'final clearance guard'
contact();gifs={} if ARGS.stills_only else {v:save_gif(v) for v in ['plaza','gate']}
assert CODE_SNAPSHOT=={path:text_sha((ROOT/path).read_bytes()) for path in CODE_PATHS},'Compositor source changed during build'
for path in CODE_PATHS:inputs.append(dict(path=path,sha256=CODE_SNAPSHOT[path],hashPolicy=TEXT_POLICY,role='frozen compositor/audit source'))
report=dict(task='MAP-SCENE',hashPolicies={TEXT_POLICY:'Strict UTF-8; remove optional BOM; CRLF/CR to LF; encode UTF-8 without BOM; retain whitespace and EOF newline exactly',BINARY_POLICY:'Exact original byte stream; PNG/GIF/native RGBA never text-normalized'},sourceCodeStableAcrossBuild=True,sourceCodeCommit=subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip(),nightReference=subprocess.check_output(['git','rev-parse','origin/codex/night-art'],text=True).strip(),partialSnapshots=dict(tex=ARGS.partial_tex_commit,poi=ARGS.partial_poi_commit),finalGuard=ARGS.final,complete=not issues,inputIssues=sorted(set(issues)),expectedMapAssets24=TEX+POI,availableMapAssets=len([n for n in TEX+POI if n in images]),sources=inputs,camera=dict(screen=SCREEN,worldScale=WORLD,artDrawScale=.5,nativeToScreen=HD,worldHeight=640,worldOrigin=[0,0],displaySampling='bilinear only; native inputs unchanged'),hero=dict(frameIndex=0,animated=False,reason='current v2 quiet idle0 held for environment inspection; owner-approved walk remains separate',runtimeManifest='docs/art-previews/hero5-runtime-v2.json',bodyNative=150,bodyWorld=75,bodyScreen=126.5625,originNative=[96,169]),placements=LAYOUTS,terrainVariantMaps=TERRAIN,groundPlacements=GROUND_PLACEMENTS,geometry=GEOMETRY,contacts=dict(native24='docs/art-previews/map-scene-contact24-native.png',overview24='docs/art-previews/map-scene-contact24.png',fxContexts='docs/art-previews/map-scene-fx-contexts.png',animatedNativeContacts=['docs/art-previews/map-scene-native-frames-'+n for n in TEX+POI if '_3f.' in n or '_8f.' in n or '_12f.' in n]),animations=gifs,water=dict(bodyLocalOverlayOrigin=[136,64],bodyLocalRimSpouts=[[148,116],[252,116]],bodyLocalImpacts=[[142,180],[258,180]],centralEmitter=None,blend='NORMAL',timingMs=[120,120,120]),layers=['actual grass/cobble and ground stamps','separate pureblack prop-shadow masks opacity0.2 and hero shadow0.18','authored additive lights','y-sorted NORMAL solid props / attached NORMAL fountainwater / stationary hero frame0','waystone attached ADD sun-glint above own stone below actors'],reusedN50Placed=sorted({p['file'] for ps in LAYOUTS.values() for p in ps if 'file' in p and p['file'] in {a['file'] for a in N50['assets']}}),unplacedN50=sorted({a['file'] for a in N50['assets']}-{p['file'] for ps in LAYOUTS.values() for p in ps if 'file' in p}-{'prop_town_fountain_water_3f.png'}),runtimeIntegrationClaimed=False,ownerLayoutApprovalClaimed=False)
from handoff import write_handoff
write_handoff(report,OUT)
(OUT/'map-scene-kit.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8');print(json.dumps(dict(complete=report['complete'],issues=report['inputIssues'],available=report['availableMapAssets'],gifs={k:v['sizeBytes'] for k,v in gifs.items()}),indent=2))
