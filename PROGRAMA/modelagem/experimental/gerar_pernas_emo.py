"""EMO lower-limb geometric study; approximate external geometry only, not OEM parts."""
import argparse, math, json, struct, hashlib, base64
from pathlib import Path
import numpy as np

N=96
PIVOT=(12.,11.) # Y,Z mm; proposed external-model axis, not measured OEM axle
PIN_R=1.5
BORE_R=1.7
PLATE=np.array([[8.,10.],[8.,15.],[11.,17.8],[42.,17.8],[46.,12.],[46.,-15.],[42.,-19.],[25.,-19.],[15.,3.]],float)
# coordinates y,z, polygon convex hull enforced by scipy
def hull(points):
    p=sorted(map(tuple,points))
    def half(seq):
        h=[]
        for q in seq:
            while len(h)>1 and (h[-1][0]-h[-2][0])*(q[1]-h[-2][1])-(h[-1][1]-h[-2][1])*(q[0]-h[-2][0])<=0:h.pop()
            h.append(q)
        return h
    return np.array(half(p)[:-1]+half(p[::-1])[:-1])
PLATE=hull(PLATE)

def extrude(poly, x0,x1, center=None, radius=None):
    """Convex prism, optionally annular, using radial exact polygon/ray intersections."""
    poly=np.array(poly,float)
    if center is None: center=poly.mean(axis=0)
    center=np.array(center,float)
    angles=np.arange(N)*2*math.pi/N
    # include every corner angle so polygon boundary is exact.
    angles=np.sort(np.unique(np.round(np.r_[angles,np.mod(np.arctan2(*(poly-center)[:,::-1].T),2*math.pi)],12)))
    dirs=np.c_[np.cos(angles),np.sin(angles)]
    outer=[]
    for u in dirs:
        ts=[]
        for a,b in zip(poly,np.roll(poly,-1,axis=0)):
            e=b-a
            if abs(np.linalg.det(np.c_[u,-e]))<1e-10: continue
            t,s=np.linalg.solve(np.c_[u,-e],a-center)
            if t>=0 and -1e-7<=s<=1+1e-7:ts.append(t)
        outer.append(center+min(ts)*u)
    outer=np.array(outer); n=len(outer)
    if radius is None:
        v=np.vstack([np.c_[np.full(n,x0),outer],np.c_[np.full(n,x1),outer],np.r_[x0,center],np.r_[x1,center]])
        faces=[]
        for i in range(n):
            j=(i+1)%n
            faces.extend([(i,j,n+j),(i,n+j,n+i),(2*n,j,i),(2*n+1,n+i,n+j)])
    else:
        inner=center+radius*dirs
        assert np.min(np.linalg.norm(outer-center,axis=1))>radius
        v=np.vstack([np.c_[np.full(n,x0),outer],np.c_[np.full(n,x1),outer],
                     np.c_[np.full(n,x0),inner],np.c_[np.full(n,x1),inner]])
        faces=[]
        for i in range(n):
            j=(i+1)%n
            faces.extend([(i,j,n+j),(i,n+j,n+i),(2*n+i,3*n+i,3*n+j),(2*n+i,3*n+j,2*n+j),
             (i,2*n+i,2*n+j),(i,2*n+j,j),(n+i,n+j,3*n+j),(n+i,3*n+j,3*n+i)])
    f=np.array(faces,np.uint32)
    # force positive signed volume
    if np.sum(np.einsum('ij,ij->i',v[f[:,0]],np.cross(v[f[:,1]],v[f[:,2]])))<0:f=f[:,::-1]
    return v,f

def box(x0,x1,y0,y1,z0,z1):
    return extrude([[y0,z0],[y1,z0],[y1,z1],[y0,z1]],x0,x1)

def disk(x0,x1,r,bore=None):
    a=np.linspace(0,2*math.pi,N,endpoint=False)
    p=np.array(PIVOT)+r*np.c_[np.cos(a),np.sin(a)]
    return extrude(p,x0,x1,PIVOT,bore)

def merged(parts):
    v=[]; f=[]; off=0
    for p,t in parts:v.append(p);f.append(t+off);off+=len(p)
    return np.vstack(v),np.vstack(f)

def mirror(mesh):
    v,f=mesh; v=v.copy();v[:,0]*=-1
    return v,f[:,::-1]

def make():
    # Side ears remain outside moving column. Neither the external plate nor the ears
    # imply the geometry of the factory servo or original internal mechanism.
    leg=extrude(PLATE,6.9,20.7,PIVOT,BORE_R)
    sole=box(4.6,41.4,0,4.6,-21.65,17.45)
    rear=box(4.85,36.15,4.6,6.0,-19.6,0)
    rear_outer=box(21.2,36.15,6,16,-19.6,5)
    rear_inner=box(4.85,6.4,6,16,-19.6,5)
    ear_i=disk(4.85,6.4,4.0,BORE_R)
    ear_o=disk(21.2,36.15,4.0,BORE_R)
    # two independent risers; outside the moving plate in X
    riser_i=box(4.85,6.4,4.6,8.0,7,15)
    riser_o=box(21.2,36.15,4.6,8.0,7,15)
    base=merged([rear,rear_outer,rear_inner,ear_i,ear_o,riser_i,riser_o])
    pin=disk(4.85,36.15,PIN_R)
    result={}
    for side in ['d','e']:
        for name,m in [('perna',leg),('pe_base',base),('pe_sola',sole),('pino_estudo',pin)]:
            result[f'{name}_{side}']=m if side=='d' else mirror(m)
    return result

def rot(v,a):
    q=v.copy(); y=q[:,1]-PIVOT[0];z=q[:,2]-PIVOT[1];s=math.sin(math.radians(a));c=math.cos(math.radians(a))
    q[:,1]=PIVOT[0]+y*c-z*s;q[:,2]=PIVOT[1]+y*s+z*c
    return q

def bounds(v):return [v.min(0).tolist(),v.max(0).tolist()]
def stl(path,v,f):
    with path.open('wb') as w:
        w.write(b'EMO GEOMETRIC STUDY ONLY'.ljust(80,b' '));w.write(struct.pack('<I',len(f)))
        for tri in v[f]:
            n=np.cross(tri[1]-tri[0],tri[2]-tri[0]);n=n/max(np.linalg.norm(n),1e-12)
            w.write(struct.pack('<12fH',*n,*tri.ravel(),0))

def glb(path, meshes):
    b=bytearray();views=[];access=[]; ms=[];nodes=[]
    def add(a,t,kind,target):
        while len(b)%4:b.append(0)
        off=len(b);raw=a.tobytes();b.extend(raw)
        vi=len(views);views.append(dict(buffer=0,byteOffset=off,byteLength=len(raw),target=target))
        i=len(access);ac=dict(bufferView=vi,componentType=t,count=len(a),type=kind)
        if kind=='VEC3': ac.update(min=a.min(0).tolist(),max=a.max(0).tolist())
        access.append(ac);return i
    for name,(v,f) in meshes.items():
        vi=add((v/1000).astype('<f4'),5126,'VEC3',34962);fi=add(f.astype('<u4').ravel(),5125,'SCALAR',34963)
        mi=len(ms);ms.append(dict(name=name,primitives=[dict(attributes={'POSITION':vi},indices=fi,material=0 if 'sola' not in name else 1)]))
        nodes.append(dict(name=name,mesh=mi))
    doc=dict(asset={'version':'2.0','generator':'EMO geometric study own recipe'},scene=0,scenes=[{'nodes':list(range(len(nodes)))}],nodes=nodes,meshes=ms,accessors=access,bufferViews=views,buffers=[{'byteLength':len(b)}],materials=[{'pbrMetallicRoughness':{'baseColorFactor':[.16,.18,.22,1],'metallicFactor':.1,'roughnessFactor':.7}},{'pbrMetallicRoughness':{'baseColorFactor':[.25,.2,.6,1],'metallicFactor':0,'roughnessFactor':.8}}])
    j=json.dumps(doc,separators=(',',':')).encode();j+=b' '*(-len(j)%4);b.extend(b'\0'*(-len(b)%4))
    path.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(b))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(b),b'BIN\0')+b)

def main():
    p=argparse.ArgumentParser();p.add_argument('out',type=Path);a=p.parse_args()
    a.out.mkdir(parents=True,exist_ok=True)
    m=make(); hashes={}
    for name,(v,f) in m.items():
        view=a.out/(name+'.visor.json')
        view.write_text(json.dumps(dict(nome=name,n_vertices=len(v),n_triangulos=len(f),posicoes=base64.b64encode(v.astype("<f4").tobytes()).decode(),indices=base64.b64encode(f.astype("<u4").tobytes()).decode())),encoding='utf8')
        stl(a.out/(name+'.stl'),v,f)
    glb(a.out/'pernas_estudo.glb',m)
    rig={'unidade':'mm','eixo_vertical':'Y','juntas':[], 'servos':[], 'aviso':'Representacao geometrica candidata, sem medicao interna OEM. Nao imprimir como componente funcional.'}
    for side,sign in [('d',1),('e',-1)]:
        for key,axis,pivot in [('quadril','y',[sign*13.8,45.7,-2.1]),('tornozelo','x',[sign*13.8,*PIVOT])]:
            jid=key+'_'+side;sid='servo_'+jid;rig['juntas'].append(dict(id=jid,pivo=pivot,eixo=axis,servoId=sid));rig['servos'].append(dict(id=sid,juntaId=jid))
    rig['juntas'].append(dict(id='cabeca_visual',visual=True))
    rig['pinos']=[dict(centro=[sign*20.5,*PIVOT],eixo='x',diametro=3,comprimento=31.3) for sign in [1,-1]]
    (a.out/'rig_candidato.json').write_text(json.dumps(rig,indent=2),encoding='utf8')
    for q in sorted(a.out.iterdir()):
        if q.is_file() and q.name!='SHA256.json':hashes[q.name]=hashlib.sha256(q.read_bytes()).hexdigest()
    (a.out/'SHA256.json').write_text(json.dumps(hashes,indent=2),encoding='utf8')
if __name__=='__main__':main()



