"""Manual feature measurements on actual384 candidates; no old actor rig/fallback."""
from PIL import Image,ImageDraw,ImageFont
import json,hashlib,math
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
# Upper central / lower near / lower far heads are stable IDs across every pose.
MOUTHS={
'hover':[[[254,76],[158,174],[330,198]],[[251,89],[152,176],[322,201]],[[258,62],[158,151],[334,171]],[[255,74],[159,164],[334,186]]],
'move':[[[259,83],[158,177],[338,204]],[[259,85],[158,180],[338,206]],[[259,82],[158,177],[338,203]],[[259,81],[158,176],[338,203]]]}
WINGS={
'hover':[[[174,194],[145,41],[260,183],[284,60]],[[175,199],[132,102],[263,191],[275,114]],[[178,184],[144,132],[266,177],[292,146]],[[175,189],[147,58],[262,181],[283,75]]],
'move':[[[187,216],[146,44],[263,205],[280,65]],[[187,218],[146,46],[263,207],[280,67]],[[187,215],[146,42],[263,204],[280,64]],[[187,214],[146,42],[263,203],[280,64]]]}
TAIL={
'hover':[[[244,261],[288,337]],[[241,267],[275,346]],[[244,244],[278,355]],[[245,253],[292,339]]],
'move':[[[262,267],[308,330]],[[262,269],[304,338]],[[262,266],[307,329]],[[262,265],[306,335]]]}
FEET={
'hover':[[[158,305],[258,308],[75,309],[196,294]],[[158,305],[248,308],[83,309],[188,294]],[[165,266],[252,285],[106,293],[199,279]],[[162,291],[259,300],[82,302],[199,286]]],
'move':[[[145,300],[290,344],[65,344],[215,311]],[[192,285],[245,342],[64,345],[150,300]],[[276,344],[170,308],[60,342],None],[[212,345],[246,285],[38,330],[155,293]]]}
HEADBOX={
'hover':[[[210,52,271,94],[131,150,178,186],[300,177,345,210]],[[210,64,267,108],[125,150,173,186],[293,179,340,214]],[[215,42,274,83],[128,126,176,165],[303,150,350,184]],[[211,51,271,95],[131,140,177,176],[304,165,351,199]]],
'move':[[[215,58,275,101],[130,151,177,190],[306,179,353,216]],[[215,60,275,103],[130,154,177,193],[306,181,353,218]],[[215,57,275,100],[130,151,177,190],[306,178,353,215]],[[215,56,275,99],[130,150,177,189],[306,178,353,215]]]}
def build_rigs(own,out,records):
 overlay=Image.new('RGB',(1536,828),'#211b2c');d=ImageDraw.Draw(overlay);font=ImageFont.load_default(size=12)
 summary=[]
 for row,rec in enumerate(records):
  state=rec['state'];sheet=Image.open(own/'inspection'/f'boss_lair_dragon_{state}_4f.png').convert('RGBA')
  for n,m in enumerate(rec['frames']):
   im=sheet.crop((n*384,0,(n+1)*384,384));alpha=im.getchannel('A');x=n*384;y=row*414+30;overlay.paste(im,(x,y),im);points=[]
   def visible(p,role):
    if p is None:return {'point':None,'visibility':'occluded','reason':'far hind claw hidden behind the nearer foreleg/belly in this authored contact pose; not guessed from old rig'}
    # At most4px adjustment to the same manually identified visible feature.
    cand=[(xx,yy) for yy in range(max(0,p[1]-4),min(384,p[1]+5)) for xx in range(max(0,p[0]-4),min(384,p[0]+5)) if alpha.getpixel((xx,yy))==255]
    if not cand:return {'point':None,'visibility':'not reliably measurable','reason':f'No opaque pixel within4px of manually proposed {role}; explicit unresolved point, no body-box fallback','manualProposal':p}
    q=min(cand,key=lambda q:(q[0]-p[0])**2+(q[1]-p[1])**2);points.append((q,'#75d6ff'));return {'point':q,'visibility':'visible','alpha':255,'manualProposal':p,'opaqueSnapRadius':4,'snapDelta':[q[0]-p[0],q[1]-p[1]]}
   heads=[]
   for j,(p,box) in enumerate(zip(MOUTHS[state][n],HEADBOX[state][n])):
    ids=['upper','nearLower','farLower'];logical={'point':p,'role':'logical mouth aperture / emission proposal, not a guaranteed opaque point','alphaAtPoint':alpha.getpixel(tuple(p))};points.append((p,'#ffc65c'));lip=visible([p[0]-3,p[1]+2],f'{ids[j]} mouth lower lip')
    forwardDeltas={'hover':[[[16,3],[15,5],[16,4]],[[16,3],[14,6],[17,5]],[[17,2],[15,5],[17,5]],[[17,3],[15,5],[16,5]]],'move':[[[17,3],[15,5],[17,4]],[[17,3],[15,5],[17,4]],[[17,3],[15,5],[17,4]],[[17,3],[15,5],[17,4]]]}
    dx,dy=forwardDeltas[state][n][j];forward=[p[0]+dx,p[1]+dy];angle=math.degrees(math.atan2(dx,-dy))%360;nose=visible([p[0]+5,p[1]-9],f'{ids[j]} nose/snout ridge')
    heads.append({'id':ids[j],'logicalAperture':logical,'opaqueLip':lip,'opaqueNose':nose,'faceBoxExcludingLongHorns':box,'mouthForwardPoint':forward,'forwardPointRole':'manual jaw-facing direction in air, not asserted opaque and not a damage endpoint','emissionAngleDegreesCW0Up':angle,'angleConvention':'0 up,90 right,180 down,270 left; screenY down'})
    d.line((x+p[0],y+p[1],x+forward[0],y+forward[1]),fill='#ffc65c')
    d.rectangle((x+box[0],y+box[1],x+box[2],y+box[3]),outline='#d49df1')
   w=WINGS[state][n];tail=TAIL[state][n];feet=[dict(id=id,**visible(p,id+' claw centre')) for id,p in zip(['nearFore','farFore','nearHind','farHind'],FEET[state][n])]
   chest={'hover':[[198,178,257,248],[192,185,251,255],[202,162,260,233],[202,175,259,244]],'move':[[212,187,270,259],[212,189,270,261],[212,186,270,258],[212,185,270,257]]}
   rig={'groundOrigin':[192,352],'logicalGroundRemainsStableWhenAirborne':state=='hover','mouths':heads,'chestPlateBox':chest[state][n],'wings':{'near':{'root':visible(w[0],'near wing root'),'tip':visible(w[1],'near wing tip')},'far':{'root':visible(w[2],'far wing root'),'tip':visible(w[3],'far wing tip')}},'tail':{'base':visible(tail[0],'tail base'),'tip':visible(tail[1],'tail blade tip')},'feet':feet,'actualAlphaBounds':m['bounds'],'alphaBoundsAreNotCollider':True,'mirror':{'pixelPoint':["383-x","y"],'continuousAnchor':["384-x","y"],'box':["384-x1","y0","384-x0","y1"],'angle':"(360-angle)%360",'stableAnatomicalIDsUnchanged':True},'measurementStatus':'manually located on actual candidate PNG; narrow opaque snap documented, Head review pending; no inherited hero/minion coordinates'}
   m['rig']=rig
   for p,col in points:d.line((x+p[0]-3,y+p[1],x+p[0]+3,y+p[1]),fill=col);d.line((x+p[0],y+p[1]-3,x+p[0],y+p[1]+3),fill=col)
   d.line((x+180,y+352,x+204,y+352),fill='#93ed8c');d.text((x+5,y-22),f'{state}:{n}  amber=logical mouth  cyan=visible feature',font=font,fill='#edd7b3');summary.append({'state':state,'frame':n,'mouthCount':3,'unresolvedVisibleFeatures':sum(v['point'] is None for v in feet if v['visibility']!='occluded'),'faceSizes':[[b[2]-b[0],b[3]-b[1]] for b in HEADBOX[state][n]]})
 overlay.save(out/'n54-boss-production-movement-anchors.png');return summary
