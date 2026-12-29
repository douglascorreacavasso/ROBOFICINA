"""robô inteiro na câmera da foto oficial (dq_main), para conferir braços e ferramentas"""
import numpy as np,json,glob,os,base64,cv2,sys
_a=sys.argv;sys.argv=['x','7.1','3','3']
from cam_dm import proj as pj,head,ry,C0
import arma_fit as af
sys.argv=_a
from scipy.spatial.transform import Rotation as Ro
c=np.load('cam_dm.npy');Rm=Ro.from_euler('xz',[c[0],c[1]]).as_matrix();M=json.load(open('medidas_eilik.json'));o=np.array([0,M['braco']['py'],M['braco']['pz']])
_,C=af.unp(np.load('arma_fit.npy'));RA=Ro.from_rotvec(C[0][:3]).as_matrix();TA=C[0][3:5]
def arma_corpo(V,z=0.):
    """arma (medidas próprias) -> corpo do robô, na posição da foto; z = quanto chegar para perto da câmera (escala junto)"""
    d0=af.D0-1.5;Y=V@RA.T+[TA[0],TA[1],0];d1=c[4]-z;k=d1/d0;Y=np.c_[Y[:,:2]*k,(Y[:,2])*k+z]
    P=(Y-[c[2],c[3],0])@Rm+C0;return P@ry(c[9])
def le(n,p='pecas_dq'):
    d=json.load(open(f'{p}/{n}.visor.json'));return np.frombuffer(base64.b64decode(d['posicoes']),'<f4').reshape(-1,3).astype(float),np.frombuffer(base64.b64decode(d['indices']),'<u4').reshape(-1,3)
def cor(n):
    if n.startswith('desgaste') or 'beirada' in n:return (200,205,210)
    if 'vermelho' in n:return(60,60,230)
    if 'preto' in n:return(20,20,25)
    if 'viseira' in n:return(15,15,15)
    if 'marrom' in n or n in('gola','topete','base','cava_e','cava_d','orelha_miolo_e','orelha_miolo_d') or 'lado_verde' in n:return(60,75,100)
    if n in('pescoco','pe_escuro','sensor'):return(30,30,30)
    return(20,140,240)
def gira(v,a):a=np.radians(a);q=v-o;return o+np.c_[q[:,0],q[:,1]*np.cos(a)-q[:,2]*np.sin(a),q[:,1]*np.sin(a)+q[:,2]*np.cos(a)]
def cena(be=0,bd=0,extra=None,sem=()):
    R=[]
    for f in sorted(glob.glob('pecas_dq/*.visor.json')):
        n=os.path.basename(f)[:-11]
        if any(n.startswith(s) and n.endswith(t) for s,t in sem):continue
        v,t=le(n)
        if n[:5]in('braco','ferra'):v=gira(v,be if n.endswith('_e') else bd)
        if n in('cabeca','costas_cabeca','topete','viseira','viseira_beirada','desgaste_viseira') or n.startswith('orelha'):v=head(v,c)
        elif n not in('base','desgaste_base'):v=v@ry(c[9]).T
        R.append((n,v,t))
    for n,v,t in extra or []:R.append((n,v@ry(c[9]).T,t))
    return R
def pinta(R,k=2.,fundo=None):
    T=[];co=[];z=[];L=np.array([-.35,.6,.72])
    for n,v,t in R:
        Y=(v-C0)@Rm.T;u=pj(v,c)*k;N=np.cross(Y[t[:,1]]-Y[t[:,0]],Y[t[:,2]]-Y[t[:,0]]);N/=np.linalg.norm(N,axis=1)[:,None]+1e-12;s=N[:,2]>-.02
        T.append(u[t[s]]);z.append(Y[t[s]][:,:,2].mean(1));co.append(np.outer(.35+.65*np.clip(N[s]@L,0,1),cor(n)))
    T,z,co=map(np.concatenate,(T,z,co));r=np.full((int(800*k),int(800*k),3),255,'u1');P=np.round(T*16).astype(int)
    for j in np.argsort(z):cv2.fillConvexPoly(r,P[j],co[j].tolist(),0,4)
    return r
def lado(R,nome,box=(80,40,640,720),k=2.):
    r=pinta(R,k);f=cv2.resize(cv2.imread('/tmp/fx/pub/dq_main.jpg'),None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC);x,y,w,h=[int(a*k) for a in box];r,f=r[y:y+h,x:x+w],f[y:y+h,x:x+w]
    g=f.copy();g[cv2.Canny(r,50,130)>0]=(255,0,200);cv2.imwrite(nome,np.hstack([f,r,g]),[1,90])
if __name__=='__main__':
    import arma
    be,bd,z=map(float,_a[1:4]);X=[]
    for n,f in arma.PARTES.items():
        v,t=arma.malha(f);X.append(('ferramenta_'+n+'_e',arma_corpo(v,z),t))
    V=np.concatenate([v for _,v,_ in X]);print('arma no corpo',V.min(0).round(1),V.max(0).round(1));v,_=le('braco_e');v=gira(v,be);print('braco',v.min(0).round(1),v.max(0).round(1))
    lado(cena(be,bd,X,[('ferramenta','_e')]),'/tmp/fx/S.jpg')
