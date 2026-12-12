"""Reference-derived XYZ/color particle sculptures. No source bitmap is shipped.
Same approach as TLDR's reference-headphone point sculpture: inclusive silhouette,
source shading, shallow assigned depth and perspective-compensated coordinates.
"""
from PIL import Image,ImageDraw
import numpy as np,json,random
from pathlib import Path
src=Path(r'C:\Users\nabis\AppData\Local\Temp\codex-clipboard-2c44b574-ba9a-4c26-b0b8-cb8f1a234855.png')
im=Image.open(src).convert('RGB');rgb=np.asarray(im).copy()
# Remove baked-in token identities; runtime extruded type supplies every ticker.
# Bilinear surface patches preserve the surrounding Solana material, not the lettering.
patches=[(491,952,620,992),(241,1080,317,1113),(497,1155,562,1177),(292,797,408,867)]
for x0,y0,x1,y1 in patches:
 left=rgb[y0:y1,x0-5:x0].mean(axis=1);right=rgb[y0:y1,x1:x1+5].mean(axis=1)
 for x in range(x0,x1):
  t=(x-x0)/(x1-x0);rgb[y0:y1,x]=(left*(1-t)+right*t).astype('uint8')

shapes={
'hero': [[(431,177),(490,120),(708,67),(736,91),(676,151),(459,198)],[(431,199),(639,161),(697,202),(652,242),(458,254)],[(361,318),(433,266),(697,232),(744,276),(685,339),(385,337)]],
'SOL': [[(104,883),(138,843),(337,786),(484,779),(515,798),(514,828),(565,833),(582,853),(563,876),(491,903),(428,921),(369,997),(309,1017),(249,975),(190,935),(120,925)]],
'JUP': [[(426,1003),(466,967),(542,943),(640,954),(687,986),(688,1009),(651,1033),(624,1079),(591,1099),(549,1076),(520,1050),(444,1033)]],
'JTO': [[(170,1133),(201,1112),(201,1100),(235,1073),(283,1070),(337,1081),(344,1108),(363,1118),(364,1134),(331,1148),(288,1188),(264,1196),(222,1171),(202,1159),(174,1150)]],
'USDC': [[(463,1173),(492,1151),(535,1148),(569,1160),(590,1170),(591,1185),(564,1198),(544,1228),(525,1225),(505,1204),(467,1188)]]}
rng=np.random.default_rng(705);out={}
for name,polygons in shapes.items():
 mask=Image.new('L',im.size);d=ImageDraw.Draw(mask)
 for poly in polygons:d.polygon(poly,fill=255)
 binary=np.asarray(mask)>0
 # Preserve dark internal faces as well as bright chrome, exclude nearly black voids.
 binary &= rgb.max(axis=2)>18
 if name=='hero':
  yy,xx=np.indices(binary.shape)
  # Cut the violet overspill beyond the lower slab's diagonal chrome bevel.
  binary &= ~((xx>650)&(yy>230)&((xx+yy)>1005))
 ys,xs=np.where(binary);bbox=(xs.min(),ys.min(),xs.max(),ys.max());w=bbox[2]-bbox[0];h=bbox[3]-bbox[1];cx=(bbox[0]+bbox[2])/2;cy=(bbox[1]+bbox[3])/2
 if name=='hero':bbox=(361,67,744,339);w=383;h=272;cx=552.5;cy=203
 count=110000 if name=='hero' else (85000 if name=='SOL' else 38000)
 idx=rng.choice(len(xs),size=count,replace=count>len(xs));x=xs[idx]+rng.uniform(-.45,.45,count);y=ys[idx]+rng.uniform(-.45,.45,count)
 # Tiny luminance-dependent relief; silhouette and perspective remain reference-exact.
 c=rgb[ys[idx],xs[idx]].astype(float)/255
 if name=='hero':
  bevel=(x>650)&(y>230)&((x+y)>980)
  silver=c[bevel]@np.array([.2126,.7152,.0722]);c[bevel]=silver[:,None]
 lum=c@np.array([.2126,.7152,.0722]);depth=(lum-.3)*.10+rng.normal(0,.008,count)
 arr=np.column_stack(((x-cx)/w,-(y-cy)/w,depth,c))
 Path('public/particles').mkdir(parents=True,exist_ok=True)
 arr.astype('<f4').tofile('public/particles/'+name+'.bin')
 out[name]={'aspect':float(h/w),'count':count}
 print(name,count,bbox)
Path('src/reference-points.json').write_text(json.dumps(out,separators=(',',':')))
