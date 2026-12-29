"""Junta arma e garra medidas nas fotos, já na posição do corpo do robô -> ferramentas_dq.npz (lido por eilik_dq.py)"""
import sys;_a=sys.argv;sys.argv=['x','7.1','3','3']
import garra_local as gl
from garra_fit import *
sys.argv=_a
import arma,garra,cv2,manifold3d as m3,fast_simplification as fs,trimesh
K=ap.K;R=np.array(K['R']);g=np.radians(K['giro']);cs,sn=np.cos(g),np.sin(g);Rg=np.array([[cs,0,sn],[0,1,0],[-sn,0,cs]]);olho=np.array([-K['tx'],-K['ty'],K['dist']])
corpo=lambda Y:(Y@R+[0,K['alvo'],0])@Rg
cam=lambda P:((P@Rg.T)-[0,K['alvo'],0])@R.T
def raio(Y,k):return olho+(Y-olho)*k        # chega ou afasta sem mudar nada na foto
pa=np.load('arma_pose.npy');xg=np.load('garra_fit.npy');B_=cams(xg)[1]
Tarma=lambda V:V*np.exp(pa[5])@Ro.from_rotvec(pa[:3]).as_matrix().T+[pa[3],pa[4],30]
Tgarra=lambda V:(V@gl.B.T+gl.O)*ESC@Ro.from_rotvec(B_[:3]).as_matrix().T+[B_[3],B_[4],36]
MM=json.load(open('medidas_eilik.json'))
def braco_ponta(l):
    import base64
    d=json.load(open(f'pecas_dq/braco_{l}.visor.json'));v=np.frombuffer(base64.b64decode(d['posicoes']),'<f4').reshape(-1,3).astype(float);o=np.array([0,MM['braco']['py'],MM['braco']['pz']]);q=v-o;a=np.degrees(np.arctan2(q[:,2],-q[:,1]));r=np.hypot(q[:,1],q[:,2]);s=np.argsort(-r)[:200];return cam(v[s].mean(0)[None])[0]
kA=kG=1
if __name__=='__main__':
    for l,T,c_ in(('e',Tarma,[0,-19,-3]),('d',Tgarra,[-3.3,9.4,-8.3])):
        p=braco_ponta(l);q=T(np.array([c_],float))[0];k=(K['dist']-p[2]+float(_a[1] if len(_a)>1 else 0))/(K['dist']-q[2]);print(l,'ponta do braco',p.round(1),'cotovelo',q.round(1),'k',round(k,4),'->',raio(q[None],k)[0].round(1))
        if l=='e':kA=k
        else:kG=k
    S={}
    def poe(n_,v,t,T,k,alvo):
        # alisa a escadinha da grade e reduz os triângulos
        q=m3.Manifold(m3.Mesh(np.asarray(v,'f4'),np.asarray(t,'u4')))
        if q.is_empty():q=m3.Manifold(m3.Mesh(np.asarray(v,'f4'),np.asarray(t,'u4')[:,::-1]))
        assert not q.is_empty(),(n_,q.status())
        for tol in(.01,.015,.02,.03,.045):
            r=q.simplify(tol)
            if r.num_tri()<alvo:break
        me=r.to_mesh();V=np.asarray(me.vert_properties)[:,:3].astype(float);m=trimesh.Trimesh(V,np.asarray(me.tri_verts),process=False)
        V=corpo(raio(T(np.asarray(m.vertices,float)),k));S['v_'+n_]=V.astype('f4');S['t_'+n_]=np.asarray(m.faces,'u4');print(n_,len(m.faces),'tol',tol,'vol',round(r.volume(),1))
    def refina(f,v,h=.05):
        for _ in range(3):
            d=f(*v.T.reshape(3,-1,1,1)).ravel();G=np.stack([(f(*(v+e).T.reshape(3,-1,1,1))-f(*(v-e).T.reshape(3,-1,1,1))).ravel() for e in np.eye(3)*h],1)/(2*h);v=v-G*(d/np.maximum((G**2).sum(1),.25)).clip(-.15,.15)[:,None]
        return v
    for P_,T,k,s,CX in((arma.PARTES,Tarma,kA,'e',((-10,10),(-37,14),(-39,31))),(garra.PARTES,Tgarra,kG,'d',((-24,24),(-30,28),(-22,4)))):
        arma.CX=CX
        for n_,f in P_.items():v,t=arma.malha(f,.3);v=refina(f,v);poe(f'ferramenta_{n_}_{s}',v,t,T,k,9000)
    # letras: das fotos
    d=np.load('decal.npz')
    def mascara(I,C,b):
        g_=cv2.cvtColor(I,cv2.COLOR_BGR2GRAY).astype('f4');r=cv2.GaussianBlur(g_,(0,0),b);return ((g_<r*C)).astype('u1')
    def placa(m,h=.3):
        """imagem -> contornos -> peça fina, em pixels"""
        cs_,hi=cv2.findContours((cv2.resize(m*255,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC)>127).astype('u1'),cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE);L=[]
        for c_,h_ in zip(cs_,hi[0]):
            if cv2.contourArea(c_)<30:continue
            p=cv2.approxPolyDP(c_,.9,True)[:,0].astype(float)/2
            if len(p)<3:continue
            ar=np.sum(p[:,0]*np.roll(p[:,1],-1)-p[:,1]*np.roll(p[:,0],-1));L.append(p if (ar>0)==(h_[3]<0) else p[::-1])
        return m3.CrossSection(L)
    m=mascara(d['I'],.80,22);m2=mascara(d['I'],.93,6);S_,Z_=np.meshgrid(d['s'],d['z'],indexing='ij');fx=(S_<.35)&(S_>-2.6)&(Z_<-21.6)&(Z_>-33.9);m[fx]=m2[fx]*(mascara(d['I'],.97,14)[fx]);m[(S_<-4.3)|(S_>2.9)|(Z_>-18.2)|(Z_<-36.6)]=0
    M1=m.copy();cs1=placa(m);X=cs1.extrude(1.).refine_to_length(12).to_mesh();q=np.asarray(X.vert_properties)[:,:3]
    z=np.interp(q[:,0],np.arange(len(d['z'])),d['z']);a=np.interp(q[:,1],np.arange(len(d['s'])),d['s'])/7.1;r=-.25+q[:,2]*.32-(2.6-np.sqrt(np.maximum(2.6**2-np.clip(-34.6-z,0,2.5)**2,0)))
    v=np.c_[.4+(6.9+r)*np.cos(a),-1.8+(7.4+r)*np.sin(a),z];t=np.asarray(X.tri_verts)[:,::-1];poe('ferramenta_preto_marcas_e',v,t,Tarma,kA,10**9)
    # símbolos redesenhados com linhas limpas por cima do recorte da foto (pixels do recorte)
    h_=len(d['v']);m=np.zeros((h_*4,len(d['u'])*4),'u1');L=lambda p,w:cv2.polylines(m,[np.round(np.array(p,float)*4).astype(int)],False,1,int(w*4),cv2.LINE_8)
    a_,b_,c_,e_=map(np.array,((154.,47),(217,185),(165,275),(104,129)));L([a_,b_,c_,e_,a_,b_],7)
    for k_ in np.linspace(0,1,9)[1:-1]:L([e_+(c_-e_)*k_,a_+(b_-a_)*k_],5.5)
    L([(184,64),(203,73),(214,98),(212,134)],8);L([(104,184),(105,216),(119,249),(137,263)],8)
    L([(88,240),(104,268),(92,304),(74,309),(73,270),(86,262),(88,280)],8);cv2.fillPoly(m,[np.array([(38,232),(54,240),(54,342),(88,346),(105,374),(36,368)])*4],1)
    m=cv2.resize(m*255,(m.shape[1]//4,h_),interpolation=cv2.INTER_AREA);m=(m>110).astype('u1')[::-1].T;M2=m.copy()
    X=placa(m).extrude(1.).to_mesh();q=np.asarray(X.vert_properties)[:,:3];v=np.c_[np.interp(q[:,1],np.arange(len(d['u'])),d['u']),np.interp(q[:,0],np.arange(len(d['v'])),d['v']),-.3+q[:,2]*.38];poe('ferramenta_preto_simbolo_d',v,np.asarray(X.tri_verts)[:,::-1],Tgarra,kG,10**9)
    cv2.imwrite('/tmp/fx/D3.png',np.vstack([np.pad(255-255*M1[::-1,::-1],((0,0),(0,10))),np.pad(255-255*M2.T[::-1],((0,0),(0,640-M2.shape[0])))]))
    np.savez_compressed('ferramentas_dq.npz',**S)
