"""Extract the supplied nebula's flowing silhouette and RGB into XYZ particles."""
from pathlib import Path
from PIL import Image,ImageFilter,ImageDraw
import numpy as np
source=Image.open(r'C:\Users\nabis\AppData\Local\Temp\codex-clipboard-a63201d6-8efc-4fc8-96a5-310b0a8a3cb9.png').convert('RGB')
rgb=np.asarray(source);a=rgb.astype(float);bright=a.max(2);sat=bright-a.min(2)
mask=(bright>27)&(sat>24)
# Recover luminous white cores only where they touch colored cloud material.
near=np.asarray(Image.fromarray((mask*255).astype('uint8')).filter(ImageFilter.MaxFilter(7)))>0
mask|=(bright>140)&near
region=np.zeros_like(mask);region[655:1280,18:790]=True;mask&=region
# Exclude captions and detached annotation marks; these remain HTML, not cloud data.
for x0,y0,x1,y1 in [(0,655,270,705),(0,715,198,800),(664,862,814,940),(0,1071,205,1150),(625,1090,814,1175)]:mask[y0:y1,x0:x1]=False
# Remove all four annotation endpoints and their leader lines from the particle mask.
annotations=Image.new('L',source.size);draw=ImageDraw.Draw(annotations)
for points in [[(177,758),(207,758),(272,857)],[(662,899),(639,899),(590,986)],[(185,1100),(207,1100),(233,1140)],[(633,1127),(605,1127),(558,1193)]]:
 draw.line(points,fill=255,width=5);x,y=points[-1];draw.ellipse((x-7,y-7,x+7,y+7),fill=255)
mask &= np.asarray(annotations)==0
ys,xs=np.where(mask);weights=(bright[ys,xs]/255)**.75;weights/=weights.sum();rng=np.random.default_rng(1226);indices=rng.choice(len(xs),140000,replace=True,p=weights)
x=xs[indices]+rng.uniform(-.5,.5,len(indices));y=ys[indices]+rng.uniform(-.5,.5,len(indices));colors=a[ys[indices],xs[indices]]/255
xyz=np.column_stack(((x-404)/772*14,-(y-967.5)/772*14,rng.normal(0,.04,len(indices)),colors))
Path('public/particles/nebula.bin').write_bytes(xyz.astype('<f4').tobytes())
print('Reference nebula:',len(indices),'particles; bounds',int(xs.min()),int(ys.min()),int(xs.max()),int(ys.max()))
