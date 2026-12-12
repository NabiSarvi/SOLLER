from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
im=Image.open(r'C:\Users\nabis\AppData\Local\Temp\codex-clipboard-a63201d6-8efc-4fc8-96a5-310b0a8a3cb9.png').convert('RGB');rgb=np.asarray(im);a=rgb.astype(float);bright=a.max(2);sat=bright-a.min(2)
poly=[(435,224),(435,253),(349,282),(269,329),(171,365),(88,405),(32,455),(10,506),(12,552),(35,590),(91,626),(180,657),(258,689),(318,736),(298,752),(234,708),(165,684),(78,648),(22,609),(0,557),(0,501),(12,451),(57,404),(155,350),(254,307),(343,264)]
m=Image.new('L',im.size);ImageDraw.Draw(m).polygon(poly,fill=255);mask=(np.asarray(m)>0)&(bright>23)&(sat>27);ys,xs=np.where(mask);rng=np.random.default_rng(814);p=(bright[ys,xs]/255)**.6;p/=p.sum();j=rng.choice(len(xs),26000,replace=True,p=p);data=np.column_stack((xs[j]+rng.uniform(-.5,.5,len(j)),ys[j]+rng.uniform(-.5,.5,len(j)),rng.random(len(j)),a[ys[j],xs[j]]/255));Path('public/particles/connection.bin').write_bytes(data.astype('<f4').tobytes());print('Reference ribbon:',len(j))
