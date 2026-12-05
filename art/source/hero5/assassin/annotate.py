"""Manual landmarks located visually on delivered 192px art, not reused from other classes."""
from pathlib import Path
from PIL import Image
import json,math
ROOT=Path(__file__).resolve().parents[4];SOURCE=Path(__file__).resolve().parent
# head including hood, brim row, primary grip/tip, secondary grip/tip
ROWS={
'idle':[
([60,19,136,78],50,[65,111],[48,150],[138,110],[160,145]),([60,19,136,78],50,[66,110],[48,148],[138,108],[157,142]),([59,19,136,78],50,[65,109],[48,146],[139,108],[160,140]),([60,19,136,78],50,[65,111],[48,150],[138,110],[159,145])],
'run':[
([72,19,148,80],50,[70,107],[48,134],[136,107],[157,127]),([72,20,148,81],51,[70,108],[47,134],[136,109],[156,127]),([74,19,148,80],50,[71,104],[50,132],[139,101],[155,120]),([72,18,148,79],49,[70,102],[48,128],[140,97],[157,118]),([72,19,148,80],50,[69,109],[46,140],[138,103],[160,120]),([72,20,148,81],51,[70,109],[48,137],[138,105],[157,110]),([74,19,148,80],50,[75,105],[61,126],[139,102],[155,119]),([72,18,148,79],49,[70,103],[48,128],[139,99],[158,118])],
'attack':[
([68,46,145,108],79,[55,137],[38,163],[143,137],[168,162]),([64,21,140,84],51,[51,62],[18,82],[144,102],[176,128]),([60,26,139,89],56,[140,88],[183,89],[120,115],[134,100]),([61,22,140,86],52,[71,110],[94,128],[140,86],[185,87]),([67,19,143,84],49,[64,99],[88,121],[146,85],[173,117]),([76,19,149,85],50,[75,119],[52,148],[144,118],[166,146])],
'cast':[
([85,40,159,106],72,[109,121],[148,106],[140,128],[107,141]),([71,19,143,80],49,[102,101],[138,73],[130,101],[99,72]),([57,19,130,80],49,[52,106],[22,133],[142,105],[171,129]),([59,27,133,88],56,[36,113],[18,139],[139,85],[180,85]),([78,38,151,104],70,[91,124],[112,155],[145,125],[132,152]),([63,19,137,81],50,[66,114],[48,146],[137,111],[160,142])],
'hurt':[
([49,19,124,85],51,[96,112],[116,79],[142,93],[122,76]),([72,35,151,100],65,[66,134],[91,150],[137,117],[169,94])],
'death':[
([53,19,131,82],50,[68,105],[38,140],[143,107],[169,127]),([67,39,143,105],72,[61,130],[35,157],[145,140],[162,157]),([76,51,150,118],86,[65,153],[31,165],[150,165],None),([86,59,164,132],96,[79,155],[46,168],[141,153],[168,161]),([107,84,170,151],120,[99,158],[62,168],[136,158],[170,164]),([107,84,170,151],120,[99,158],[62,168],[136,158],[170,164])],
'showcase':[([55,10,142,78],44,[69,119],[43,160],[144,119],[168,157])]
}
# Fingers refined on the 2x attack/cast strips.
CORRECTIONS={'run':{4:{0:[75,19,148,79],1:49,2:[64,105],3:[53,128],4:[135,107],5:[155,126]},5:{0:[75,20,148,80],1:50,2:[70,105],3:[60,125],4:[134,106],5:[154,124]},6:{0:[73,19,150,80],1:49,2:[71,99],3:[54,121],4:[137,96],5:[157,116]},7:{0:[72,18,149,79],1:48,2:[70,97],3:[53,117],4:[140,94],5:[159,111]}},'hurt':{0:{4:[140,86]},1:{4:[135,106]}},'attack':{0:{4:[142,132]},2:{4:[114,115]},3:{2:[68,102],4:[145,84]},5:{2:[73,111],4:[138,111]}},'cast':{3:{2:[41,109]},5:{2:[66,109],4:[136,108]}}}
for state,frames in CORRECTIONS.items():
 for i,fields in frames.items():
  row=list(ROWS[state][i])
  for index,value in fields.items():row[index]=value
  ROWS[state][i]=tuple(row)

def snap(im,p):
 if im.getpixel(tuple(p))[3]:return p,0
 a=[(dx*dx+dy*dy,p[0]+dx,p[1]+dy) for dx in range(-8,9) for dy in range(-8,9) if 0<=p[0]+dx<192 and 0<=p[1]+dy<192 and im.getpixel((p[0]+dx,p[1]+dy))[3]]
 if not a:raise ValueError(('No opaque feature within8px',p))
 dist,x,y=min(a);return [x,y],round(dist**.5,2)
def main():
 p=SOURCE/'packing.json';cfg=json.loads(p.read_text());cl=SOURCE.name
 for st,rows in ROWS.items():
  n=len(rows);path=ROOT/'art/incoming'/f'hero_{cl}_default_{st}{"" if st=="showcase" else "_"+str(n)+"f"}.png';im=Image.open(path).convert('RGBA')
  if st=='showcase':im=im.resize((192,192),Image.Resampling.NEAREST)
  marks=[]
  for i,(head,br,g,t,g2,t2) in enumerate(rows):
   print(st,i);tile=im.crop((i*192,0,(i+1)*192,192));g,d=snap(tile,g);g2,d2=snap(tile,g2);t,dt=snap(tile,t)
   if t2 is not None:t2,dt2=snap(tile,t2)
   m={'headBoxIncludingBrim':head,'headBoxIncludesHat':True,'brim':br,'grip':g,'fist':[g[0]-4,g[1]-4,g[0]+5,g[1]+5],'offhand':g2,'secondaryGrip':g2,'secondaryFist':[g2[0]-4,g2[1]-4,g2[0]+5,g2[1]+5],'weaponTip':t,'secondaryWeaponTip':t2,'weaponAngleDegrees':round(math.degrees(math.atan2(t[0]-g[0],g[1]-t[1]))%360,2),'secondaryWeaponAngleDegrees':None if t2 is None else round(math.degrees(math.atan2(t2[0]-g2[0],g2[1]-t2[1]))%360,2),'emitter':t if st in ['attack','cast'] else None,'emitterRole':'primary blade tip' if st in ['attack','cast'] else None,'landmarksStatus':'visually located on delivered class art; nearest opaque snap','maxGripSnapDistance':max(d,d2)}
   m['activeBlade']=None
   if st=='attack' and i==2:m.update({'emitter':t,'emitterRole':'release from active primary blade tip','activeBlade':'primary'})
   if st=='attack' and i==3:m.update({'emitter':t2,'emitterRole':'release from active secondary rightward thrust blade','activeBlade':'secondary'})
   if st=='cast' and i==2:m.update({'emitter':None,'emitterRole':'charge only - no projectile release','chargePoints':[t,t2],'activeBlade':None})
   if st=='cast' and i==3:m.update({'emitter':t2,'emitterRole':'release from active secondary rightward thrust blade','activeBlade':'secondary'})
   if t2 is None:m['secondaryWeaponVisibility']='occluded by robe during braced fall; no visible tip anchor supplied'
   marks.append(m)
  cfg[st]['landmarks']=marks
 cfg['attack']['releaseFrames']=[2,3];cfg['cast']['releaseFrames']=[3]
 cfg['status']='art-complete-deputy-approved';cfg['knownLimits']=[]
 cfg['deputyVisualReview']='All7 artworks and corrected opposite stride approved 2026-12-05. Active-blade emitter review corrected as requested; primary hand anatomy unchanged.'
 p.write_text(json.dumps(cfg,indent=2)+'\n')
if __name__=='__main__':main()
