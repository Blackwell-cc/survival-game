from pathlib import Path
from PIL import Image
from collections import deque
import json,sys
own=Path(__file__).resolve().parent
state=sys.argv[1] if len(sys.argv)>1 else 'attack'
for cls in ['warrior','mage']:
    im=Image.open(own/'raw'/f'{cls}-{state}.png').convert('RGBA');mask=im.getchannel('A').point(lambda a:255 if a>=230 else 0);p=mask.load();out=[]
    for y in range(mask.height):
        for x in range(mask.width):
            if not p[x,y]:continue
            p[x,y]=0;q=deque([(x,y)]);count=0;x0=x1=x;y0=y1=y
            while q:
                a,b=q.popleft();count+=1;x0=min(x0,a);x1=max(x1,a);y0=min(y0,b);y1=max(y1,b)
                for c,d in [(a-1,b),(a+1,b),(a,b-1),(a,b+1),(a-1,b-1),(a+1,b-1),(a-1,b+1),(a+1,b+1)]:
                    if 0<=c<mask.width and 0<=d<mask.height and p[c,d]:p[c,d]=0;q.append((c,d))
            if count>1500:out.append({'pixels':count,'box':[x0,y0,x1+1,y1+1]})
    print(json.dumps({'class':cls,'sourceSize':im.size,'components':out}))
