"""Compare actual old visor silhouettes with generated candidate; local output only."""
import json, sys, base64
from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np
import gerar_pernas_emo as g
old=Path(sys.argv[1]); out=Path(sys.argv[2])
canvas=Image.new('RGB',(1060,650),'#14202b');d=ImageDraw.Draw(canvas)
d.text((22,15),'EMO | original visor vs geometric lower-limb candidate',fill='white',font_size=22)
def meshes():
 prev={}
 for s in ['d','e']:
  for n in ['perna','pe_base','pe_sola']:
   name=n+'_'+s;a=json.loads((old/(name+'.visor.json')).read_text())
   prev[name]=(np.frombuffer(base64.b64decode(a['posicoes']),dtype='<f4').reshape(-1,3),np.frombuffer(base64.b64decode(a['indices']),dtype='<u4').reshape(-1,3))
 return prev
for r,(label,m,pivot) in enumerate([('Original - existing visor',meshes(),(12,-2.1)),('Candidate - plate + coaxial pin study',g.make(),g.PIVOT)]):
 for col,axis in enumerate([0,2]):
  x=col*520+260;y=r*290+314
  d.rounded_rectangle((col*520+15,r*290+55,col*520+505,r*290+331),radius=10,fill='#213344')
  d.text((col*520+28,r*290+65),label+' | '+('front' if axis==0 else 'side'),fill='white',font_size=13)
  scale=4.4
  d.line((x-210,y,x+210,y),fill='#86a0a8',width=2)
  # Draw actual projected triangles ordered by depth; separate colors make overlap obvious.
  tris=[]
  for name,(v,f) in m.items():
   if axis==2 and name.endswith('_e'):continue
   color='#5cc2cb' if 'perna' in name else '#735ed0' if 'sola' in name else '#ffc36b' if 'pino' in name else '#7892aa'
   proj=np.c_[x+v[:,axis]*scale,y-v[:,1]*scale]
   far=2 if axis==0 else 0
   depths=v[f,far].mean(axis=1)
   tris.extend((float(z),tuple(map(tuple,proj[tri])),color) for z,tri in zip(depths,f))
  for _,pts,c in sorted(tris,key=lambda t:t[0]):d.polygon(pts,fill=c)
  for xx in ([x-13.8*scale,x+13.8*scale] if axis==0 else [x+pivot[1]*scale]):
   yy=y-pivot[0]*scale;d.ellipse((xx-5,yy-5,xx+5,yy+5),outline='#ffdd55',width=2)
d.text((25,632),'Cyan: leg | gray: foot | purple: sole | yellow: proposed pin/pivot. Orthographic mesh projections, not photographs.',fill='white',font_size=12)
canvas.save(out)

