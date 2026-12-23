"""CPU visual proof from exported GLB bytes, not a UI screenshot or physical product."""
import struct,json,math,pathlib
from PIL import Image,ImageDraw,ImageFont
ROOT=pathlib.Path(__file__).resolve().parent
font=ImageFont.truetype(r"C:\Windows\Fonts\arial.ttf",16);title=ImageFont.truetype(r"C:\Windows\Fonts\arial.ttf",25);small=ImageFont.truetype(r"C:\Windows\Fonts\arial.ttf",12)
def read(name):
 raw=(ROOT/name).read_bytes();magic,ver,n=struct.unpack_from('<III',raw);assert magic==0x46546c67 and n==len(raw);jn,jt=struct.unpack_from('<II',raw,12);j=json.loads(raw[20:20+jn]);b=20+jn+8
 def access(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];offset=b+v.get('byteOffset',0)+a.get('byteOffset',0)
  if a['type']=='VEC3':return list(struct.iter_unpack('<fff',raw[offset:offset+a['count']*12]))
  return list(struct.unpack_from('<'+'I'*a['count'],raw,offset))
 meshes=[]
 for m in j['meshes']:
  p=m['primitives'][0];v=access(p['attributes']['POSITION']);i=access(p['indices']);c=j['materials'][p['material']]['pbrMetallicRoughness']['baseColorFactor'][:3];meshes.append((v,[i[k:k+3] for k in range(0,len(i),3)],c))
 return meshes

def drawpanel(im,rect,name,label):
 d=ImageDraw.Draw(im);x,y,w,h=rect;d.rounded_rectangle((x,y,x+w,y+h),radius=12,fill='#14253a',outline='#3f607d',width=2);d.text((x+16,y+10),label,font=title,fill='#e1f0fa');meshes=read(name);allv=[v for vs,fs,c in meshes for v in vs];lo=[min(v[i] for v in allv) for i in range(3)];hi=[max(v[i] for v in allv) for i in range(3)];ctr=[(a+b)/2 for a,b in zip(lo,hi)];scale=min(w,h)*.73/max(b-a for a,b in zip(lo,hi));ya=-.65;pi=.27
 def project(v):
  a,b,c=(v[i]-ctr[i] for i in range(3));X=math.cos(ya)*a+math.sin(ya)*c;Z=-math.sin(ya)*a+math.cos(ya)*c;Y=math.cos(pi)*b-math.sin(pi)*Z;return (x+w/2+X*scale,y+h*.54-Y*scale,math.sin(pi)*b+math.cos(pi)*Z)
 def sub(a,b):return tuple(x-y for x,y in zip(a,b))
 def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
 def unit(a):z=math.hypot(*a) or 1;return tuple(x/z for x in a)
 light=unit((.3,.8,.5));tris=[]
 for v,fs,c in meshes:
  p=[project(a) for a in v]
  for f in fs:
   a,b,cc=(v[k] for k in f);n=unit(cross(sub(b,a),sub(cc,a)));lit=.35+.65*abs(sum(x*y for x,y in zip(n,light)));poly=[p[k] for k in f];tris.append((sum(t[2] for t in poly)/3,[(t[0],t[1]) for t in poly],tuple(int(255*x*lit) for x in c)))
 for z,poly,col in sorted(tris,key=lambda t:t[0]):d.polygon(poly,fill=col)
 d.text((x+16,y+h-26),f'{len(meshes)} sólidos · {len(tris)} triângulos · geometria exportada GLB',font=small,fill='#b9d0e1')
im=Image.new('RGB',(1500,1000),'#0b1725');d=ImageDraw.Draw(im);d.text((25,16),'ROBOFICINA — laboratório virtual de miniatuadores',font=title,fill='#eff9ff');d.text((25,48),'Render CPU de GLB autoral · não é captura de interface nem prova de hardware',font=font,fill='#b9d0e1')
for x,name,label in [(20,'virtual-servo.glb','Servo: elos articulados'),(515,'virtual-tendon.glb','Tendões e discos'),(1010,'virtual-pneumatic.glb','Câmaras: representação')]:drawpanel(im,(x,90,470,430),name,label)
drawpanel(im,(20,540,720,430),'virtual-arm-bmo.glb','Braço: envelope BMO (referência)');drawpanel(im,(760,540,720,430),'virtual-legs-bmo.glb','Pernas: envelope e pés virtuais');im.save(ROOT/'prancha-geometria.png')
print(im.size)
