from pathlib import Path
from PIL import Image
O=Path(__file__).resolve().parent
P={'lair_prop_broken_pillar_tall':[[790,1441],[800,1430],[760,1470]],'lair_prop_broken_pillar_stump':[[1295,825],[1250,860],[1000,925]],'lair_prop_dragon_statue_ruined':[[1005,1228],[995,1235],[940,1260]],'lair_prop_fallen_statue_wing':[[1160,800],[820,829],[600,846]],'lair_prop_treasure_gold_pile':[[1335,663],[1200,710],[930,750]]}
for k,ps in P.items():
 im=Image.open(O/'raw'/f'{k}.png').convert('RGBA');print(k,[(p,im.getpixel(tuple(p))) for p in ps])
