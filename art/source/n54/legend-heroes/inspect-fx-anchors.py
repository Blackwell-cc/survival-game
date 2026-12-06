"""Measure transparent staff-core holes in authored FX, without changing artwork."""
from PIL import Image,ImageDraw
from collections import deque
from pathlib import Path
import json
im=Image.open(Path(__file__).parent/'raw/mage-staff-flame.png').convert('RGBA');w,h=im.size
found=[]
for n in range(4):
    frame=im.crop(((n%2)*w//2,(n//2)*h//2,((n%2)+1)*w//2,((n//2)+1)*h//2))
    holes=frame.getchannel('A').point(lambda a:255 if a<30 else 0)
    ImageDraw.floodfill(holes,(0,0),0)
    pix=holes.load();groups=[]
    for y in range(holes.height):
        for x in range(holes.width):
            if pix[x,y]!=255:continue
            q=deque([(x,y)]);pix[x,y]=0;points=[]
            while q:
                a,b=q.popleft();points.append((a,b))
                for c,d in [(a-1,b),(a+1,b),(a,b-1),(a,b+1)]:
                    if 0<=c<holes.width and 0<=d<holes.height and pix[c,d]==255:pix[c,d]=0;q.append((c,d))
            if len(points)>20:
                cx=sum(p[0] for p in points)/len(points);cy=sum(p[1] for p in points)/len(points)
                if .25*holes.width<cx<.75*holes.width and cy>.4*holes.height:groups.append({'area':len(points),'centre':[round(cx,2),round(cy,2)]})
    found.append(sorted(groups,key=lambda g:g['area'],reverse=True)[:6])
print(json.dumps(found))
