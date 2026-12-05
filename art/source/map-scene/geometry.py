"""Art-placement clearance only, not gameplay movement/collision tuning."""
import math
from PIL import Image,ImageDraw

def geometry(layouts,specs,origin,WORLD,OUT):
 report={}
 def dist(p,c):
  x,y=p
  if c['shape']=='ellipse':
   dx,dy=abs(x-c['cx']),abs(y-c['cy']);rx,ry=c['rx'],c['ry'];q=(dx/rx)**2+(dy/ry)**2
   if q<=1:return -1
   lo,hi=0,max(rx*dx,ry*dy,rx*rx,ry*ry)*2
   for _ in range(48):
    mid=(lo+hi)/2;v=(rx*dx/(mid+rx*rx))**2+(ry*dy/(mid+ry*ry))**2
    if v>1:lo=mid
    else:hi=mid
   lam=(lo+hi)/2;return math.hypot(dx-rx*rx*dx/(lam+rx*rx),dy-ry*ry*dy/(lam+ry*ry))
  return math.hypot(max(c['x']-x,0,x-c['x']-c['w']),max(c['y']-y,0,y-c['y']-c['h'])) if not(c['x']<=x<=c['x']+c['w'] and c['y']<=y<=c['y']+c['h']) else -1
 for view,placements in layouts.items():
  blockers=[]
  for p in placements:
   if p.get('hero'):continue
   a=specs.get(p['file'])
   if not a:continue
   o=origin(p['file']);p['originNative']=o;p['topLeftWorld']=[p['worldAnchor'][i]-o[i]*.5 for i in [0,1]];p['layer']='ground-only NORMAL below all actors' if p['file']=='prop_town_market_rug.png' else 'NORMAL solid / y-sort by ground foot'
   an=a.get('anchors',{});opening=(an.get('gatePassage') or {}).get('rect')
   if opening:p['walkableOpeningWorld']=dict(x=p['topLeftWorld'][0]+opening['x']*.5,y=p['topLeftWorld'][1]+opening['y']*.5,width=opening['width']*.5,height=opening['height']*.5,transparent=True,noMiddleCollider=True)
   boxes=an.get('colliders');b=an.get('blockingFootprint') or a.get('collider')
   if boxes is None and b and b.get('blocking',True):boxes=b.get('boxes') or [b.get('ellipse',b)]
   boxes=boxes or [];p['collidersWorld']=[]
   for b in boxes:
    if b.get('kind')=='ellipse':c=dict(shape='ellipse',cx=p['topLeftWorld'][0]+b['cx']*.5,cy=p['topLeftWorld'][1]+b['cy']*.5,rx=b['rx']*.5,ry=b['ry']*.5)
    else:
     if 'x' not in b or 'width' not in b:continue
     c=dict(shape='rect',x=p['topLeftWorld'][0]+b['x']*.5,y=p['topLeftWorld'][1]+b['y']*.5,w=b['width']*.5,h=b.get('height',b.get('depth',0))*.5)
    c['sourcePlacement']=p['id'];c['file']=p['file'];blockers.append(c);p['collidersWorld'].append(c)
  actors=[]
  for p in placements:
   if not p.get('hero'):continue
   nearby=[dict(id=b['sourcePlacement'],distance=round(dist(p['worldAnchor'],b),3)) for b in blockers];nearby.sort(key=lambda x:x['distance']);actors.append(dict(id=p['id'],foot=p['worldAnchor'],closestBlockers=nearby[:3],footInsideAny=any(n['distance']<=0 for n in nearby),diagnosticRadius12Clear=all(n['distance']>=12 for n in nearby)))
  if view=='plaza':
   lanes=[dict(id='main traversal',points=[[975,1080],[760,945],[740,790],[745,600],[840,515]],halfWidthScreen=28),dict(id='board approach',points=[[1220,1000],[1350,920],[1350,865]],halfWidthScreen=22),dict(id='inn approach',points=[[740,600],[500,610],[312,505]],halfWidthScreen=22),dict(id='potion approach',points=[[1370,700],[1460,575],[1460,530]],halfWidthScreen=22)]
  else:lanes=[dict(id='gate clear centre',points=[[960,1080],[1040,900],[1100,700],[1130,550],[1190,360],[1200,100]],halfWidthScreen=28)]
  violations=[]
  for lane in lanes:
   lane['pointsWorld']=[[x/WORLD,y/WORLD] for x,y in lane['points']];lane['halfWidthWorld']=lane['halfWidthScreen']/WORLD
   for aa,bb in zip(lane['pointsWorld'],lane['pointsWorld'][1:]):
    length=math.dist(aa,bb);n=max(1,math.ceil(length))
    for i in range(n+1):
     pt=[aa[k]+(bb[k]-aa[k])*i/n for k in [0,1]]
     for block in blockers:
      if dist(pt,block)<lane['halfWidthWorld']:violations.append(dict(lane=lane['id'],blocker=block['sourcePlacement'],point=pt));break
  # Doors and board anchors express proximity targets; actor destinations are outside blockers.
  approaches=[]
  for p in placements:
   if p.get('hero'):continue
   a=specs.get(p['file'],{});an=a.get('anchors',{});point=an.get('interactionApproach',{});point=point.get('point') if isinstance(point,dict) else None
   if point is None:point=an.get('interaction')
   if point is None and p['role']=='building front':point=an.get('doorBase')
   if not point:continue
   if 'fountain' in p['file']:destination=[p['screenAnchor'][0],p['screenAnchor'][1]+80]
   elif 'board' in p['file']:destination=[p['screenAnchor'][0],p['screenAnchor'][1]+70]
   else:destination=[(p['topLeftWorld'][0]+point[0]*.5)*WORLD,p['screenAnchor'][1]+65]
   destinationWorld=[v/WORLD for v in destination];approaches.append(dict(placement=p['id'],proximityAnchorWorld=[p['topLeftWorld'][k]+point[k]*.5 for k in [0,1]],movementDestinationWorld=destinationWorld,proximityIsNotMovementDestination=True,destinationOutsideAllBlockers=all(dist(destinationWorld,b)>12 for b in blockers),frontApronScreenSize=[100,70]))
  img=Image.open(OUT/f'map-scene-{view}.png').convert('RGBA');d=ImageDraw.Draw(img)
  for b in blockers:
   if b['shape']=='rect':box=[b['x']*WORLD,b['y']*WORLD,(b['x']+b['w'])*WORLD,(b['y']+b['h'])*WORLD];d.rectangle(box,outline='#ff8877',width=2)
   else:box=[(b['cx']-b['rx'])*WORLD,(b['cy']-b['ry'])*WORLD,(b['cx']+b['rx'])*WORLD,(b['cy']+b['ry'])*WORLD];d.ellipse(box,outline='#ff8877',width=2)
  for lane in lanes:d.line(lane['points'],fill='#78d4f2',width=3)
  for a in actors:x,y=[v*WORLD for v in a['foot']];d.ellipse((x-12*WORLD,y-12*WORLD,x+12*WORLD,y+12*WORLD),outline='#9aff91' if a['diagnosticRadius12Clear'] else '#ff3333',width=3)
  for a in approaches:x,y=[v*WORLD for v in a['movementDestinationWorld']];d.rectangle((x-8,y-8,x+8,y+8),outline='#f8e994',width=3)
  img.save(OUT/f'map-scene-{view}-geometry.png');report[view]=dict(blockers=blockers,actors=actors,lanes=lanes,laneViolations=violations,approaches=approaches,artDiagnosticRadiusWorld=12,diagnosticIsNotGameplayRadius=True,colliderPolicy='current manifest physical core only; foliage/shadow excluded; two gate piers with no middle rectangle',proposedForegroundOcclusion='y-sort actual front body; optional foreground fade only a proposal, not implemented runtime')
 return report

