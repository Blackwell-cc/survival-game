"""Actual final-frame manual rig, narrow opaque snap; null hidden anatomy rather than guesses."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,hashlib,math
O=Path(__file__).resolve().parent;R=O.parents[3];OUT=R/'docs/art-previews';P='n54-boss-production-finale';m=json.loads((O/'manifest.json').read_text('utf8'));manual=json.loads((O/'rig-manual.json').read_text('utf8'));font=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',11);headIDs=['upper','nearLower','farLower'];rigsummary=[];overlay=Image.new('RGBA',(2304,840),'#262031');d=ImageDraw.Draw(overlay)
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def bind(p):return {'path':Path(p).relative_to(R).as_posix(),'sha256':sha(p)}
for row,rec in enumerate(m['records']):
 state=rec['state']
 for f in rec['frames']:
  i=f['index'];im=Image.open(R/f['png']['path']).convert('RGBA');alpha=im.getchannel('A');r=manual[state][i];points=[];x0=i*384;y0=row*420+30;overlay.alpha_composite(im,(x0,y0));d.text((x0+5,y0-25),f'{state}:{i} actual384 / mouth amber / opaque cyan',font=font,fill='#e5cfaa')
  def opaque(p,role,reason=None):
   if p is None:return {'point':None,'visibility':'occluded','reason':reason or 'Actual feature concealed by neck/shoulder armour in this authored pose; no substitute armour pixel.'}
   options=[(x,y) for y in range(max(0,p[1]-3),min(384,p[1]+4)) for x in range(max(0,p[0]-3),min(384,p[0]+4)) if alpha.getpixel((x,y))==255];assert options,(state,i,role,p,'needs actual semantic measurement correction');q=min(options,key=lambda v:math.dist(v,p));assert math.dist(q,p)<=3.01,(state,i,role,'snap exceeds3px',q,p);points.append((q,role));return {'point':list(q),'visibility':'visible','alpha':255,'manualProposal':p,'snapDelta':[q[0]-p[0],q[1]-p[1]],'maxSnapRadius':3}
  mouths=[]
  for j,h in enumerate(r['heads']):
   ap,fp,lip,nose,box=h;angle=math.degrees(math.atan2(fp[0]-ap[0],-(fp[1]-ap[1])))%360;assert box[0]<=ap[0]<box[2] and box[1]<=ap[1]<box[3];entry={'id':headIDs[j],'logicalAperture':{'point':ap,'alphaAtPoint':alpha.getpixel(tuple(ap)),'opaqueClaim':False},'opaqueLip':opaque(lip,f'{headIDs[j]}.lip'),'opaqueNose':opaque(nose,f'{headIDs[j]}.nose'),'forwardPoint':fp,'forwardPointIsLogicalDirectionNotHitbox':True,'angleDegreesCW0Up':angle,'faceBox':box};mouths.append(entry);d.line((x0+ap[0],y0+ap[1],x0+fp[0],y0+fp[1]),fill='#ffd16d',width=1);d.ellipse((x0+ap[0]-2,y0+ap[1]-2,x0+ap[0]+2,y0+ap[1]+2),outline='#ffd16d');d.text((x0+ap[0]-16,y0+ap[1]-14),headIDs[j],font=font,fill='#ffd16d')
  rootsReason='Wing root lies behind overlying shoulder/neck armour; no exposed root is visible, so no arbitrary plate point.';farTipReason='Far wing folded behind forward necks/torso during release/follow-through; separate far tip not visible.'
  rig={'mouths':mouths,'feet':{k:opaque(p,k) for k,p in r['feet'].items()},'wings':{side:{'root':opaque(None,side+'WingRoot',rootsReason),'tip':opaque(r['wingTips'][side],side+'WingTip',farTipReason if r['wingTips'][side] is None else None)} for side in ['near','far']},'tail':{k:opaque(p,'tail'+k) for k,p in r['tail'].items()},'groundOrigin':[192,352],'bodyBounds':f['bounds'],'boundsNotCollider':True,'angleConvention':'0 up,90 right clockwise; Y down','mirrorPixelPoint':'[383-x,y]','mirrorContinuousPoint':'[384-x,y]','mirrorBox':'[384-x1,y0,384-x0,y1]','mirrorAngle':'(360-angle)%360','stableAnatomicalIDsPreserved':True,'measurementStatus':'Manually measured actual final384 anatomy, documented opaque snap<=3px; Head pending'}
  f['rig']=rig
  for p,role in points:
   x=x0+p[0];y=y0+p[1];d.line((x-2,y,x+2,y),fill='#64e2ed');d.line((x,y-2,x,y+2),fill='#64e2ed')
  rigsummary.append({'state':state,'index':i,'mouths':3,'opaqueVisibleFeatures':len(points),'hiddenWingRoots':2,'hiddenFarWingTip':r['wingTips']['far'] is None})
m['rigSource']=bind(O/'rig-manual.json');m['rigBuilder']=bind(Path(__file__));m['rigSummary']=rigsummary;m['rigStatus']='actual manually measured eight-frame rig';m['status']='source candidates with actual rig, Head pending';(O/'manifest.json').write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n');overlay.convert('RGB').save(OUT/f'{P}-anchors.png');print(json.dumps({'frames':len(rigsummary),'logicalMouths':24,'opaqueSamples':sum(r['opaqueVisibleFeatures'] for r in rigsummary)}))
