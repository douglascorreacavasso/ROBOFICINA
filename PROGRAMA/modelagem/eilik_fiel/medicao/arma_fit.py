"""Mede a arma do DQ em 3 fotos ao mesmo tempo (pontos marcados), com a câmera da foto principal já conhecida."""
import numpy as np,json
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Ro
cm=np.load('cam_dm.npy');F0=np.exp(cm[5]);D0=cm[4]
g1=lambda *p:(90+p[0]/5.5,298+p[1]/5.5);g2=lambda *p:(570+p[0]/4,1060+p[1]/4);g3=lambda *p:(650+p[0]/4,1330+p[1]/4);w2=lambda *p:(650+(p[0]-827)/1.875,1330+p[1]/1.875)
# nome:(lado do trilho) e = esquerda da foto, d = direita
L=dict(trFe=[g1(485,430),g2(815,272),g3(650,628)],trFd=[g1(588,430),g2(930,272),g3(762,668)],trTe=[g1(605,68),g2(1045,57),g3(855,122)],trTd=[g1(712,68),g2(1165,57),None],
 dgTe=[g1(503,467),g2(838,312),g3(655,645)],dgTd=[g1(583,470),g2(915,312),g3(740,680)],dgFe=[g1(462,583),g2(800,342),g3(590,805)],dgFd=[g1(538,587),g2(850,362),g3(675,843)],
 plTe=[g1(195,1082),g2(300,553),w2(948,697)],plTd=[g1(265,1082),g2(375,553),None],plFe=[g1(125,1203),g2(183,578),w2(912,777)],plFd=[g1(195,1205),g2(262,578),w2(947,785)],plBe=[g1(135,1226),g2(185,618),None],plBd=[g1(207,1228),g2(265,624),None],
 abTe=[g1(298,945),g2(460,537),g3(370,1275)],abTd=[g1(368,948),g2(535,537),g3(450,1300)],abFd=[g1(332,1033),g2(480,580),g3(408,1415)],
 rbe=[g1(245,915),g2(410,497),None],rbd=[g1(415,915),g2(583,505),g3(515,1290)],P1=[g1(650,1138),g2(800,918),g3(712,1438)],V=[g1(540,1110),g2(672,810),None],LB=[g1(672,1290),g2(775,1095),None])
B=[[g1(*p) for p in((92,1335),(160,1287),(250,1310),(330,1370),(378,1430),(290,1495),(200,1460),(130,1405))],[g2(*p) for p in((93,830),(225,700),(330,765),(392,900),(350,1010),(270,1045),(170,990),(110,900))]]
SZ=[(800,800),(2000,2000),(2000,2000)]
nomes='wt_ yt_ zF zT ws ys zsT zsF wp yp zpF zpT hp wa ya zaT zaF wq yq zq P1x P1y P1z Vx Vy Vz Lx Ly Lz yn rb zn ytT ypT ysF'.split()
x0=dict(wt_=2.6,yt_=10.5,zF=-14,zT=-31,ws=2,ys=9,zsT=-14,zsF=-9,wp=1.8,yp=9.8,zpF=21,zpT=15,hp=1,wa=1.8,ya=9,zaT=9,zaF=13,wq=4.5,yq=9.5,zq=7,P1x=9,P1y=-5,P1z=8,Vx=8,Vy=-2,Vz=9,Lx=7,Ly=-10,Lz=9,yn=0,rb=6,zn=23,ytT=10.5,ypT=9.8,ysF=9)
def pts(q):
    P={}
    for s,k in((-1,'e'),(1,'d')):
        P['trF'+k]=(s*q['wt_'],q['yt_'],q['zF']);P['trT'+k]=(s*q['wt_'],q['ytT'],q['zT']);P['dgT'+k]=(s*q['ws'],q['ys'],q['zsT']);P['dgF'+k]=(s*q['ws'],q['ysF'],q['zsF'])
        P['plF'+k]=(s*q['wp'],q['yp'],q['zpF']);P['plT'+k]=(s*q['wp'],q['ypT'],q['zpT']);P['plB'+k]=(s*q['wp'],q['yp']-q['hp'],q['zpF']);P['abT'+k]=(s*q['wa'],q['ya'],q['zaT']);P['abF'+k]=(s*q['wa'],q['ya'],q['zaF']);P['rb'+k]=(s*q['wq'],q['yq'],q['zq'])
    for a,b in(('P1','P1'),('V','V'),('LB','L')):P[a]=tuple(q[b+c] for c in 'xyz')
    return P
import sys
YA,WA=float(sys.argv[1]) if len(sys.argv)>1 else 7.3,float(sys.argv[2]) if len(sys.argv)>2 else 3
WT=float(sys.argv[3]) if len(sys.argv)>3 else 3
N=len(nomes);Lk=list(L)
def proj(X,c,i):
    R=Ro.from_rotvec(c[:3]).as_matrix();Y=np.asarray(X)@R.T+[c[3],c[4],0];d,f=(D0-1.5,F0) if i==0 else (np.exp(c[5]),np.exp(c[6]))
    d=d-Y[:,2];return np.c_[Y[:,0]/d*f+SZ[i][0]/2,-Y[:,1]/d*f+SZ[i][1]/2]
def unp(x):return dict(zip(nomes,x[:N])),[x[N:N+5],x[N+5:N+12],x[N+12:N+19]]
f=np.linspace(0,2*np.pi,200)
def res(x,full=False):
    q,C=unp(x);P=pts(q);X=np.array([P[k] for k in Lk]);r=[];det={}
    for i in range(3):
        u=proj(X,C[i],i);s=1 if i==0 else .33
        for k,uu in zip(Lk,u):
            o=L[k][i];e=(uu-o)*s if o else np.zeros(2);r+=list(e)
            if o:det[k,i]=np.hypot(*e).round(1)
    for i in(0,1):
        u=proj(np.c_[q['rb']*np.cos(f),q['yn']+q['rb']*np.sin(f),0*f+q['zn']],C[i],i);b=np.array(B[i]);d=np.hypot(*(b[:,None]-u[None]).transpose(2,0,1));r+=list(d.min(1)*(1 if i==0 else .33))
    r+=[(C[1][6]-np.log(5000))*.5,(C[2][6]-np.log(5000))*.5,q['yn']*.3,(q['ya']-YA)*WA,(q['ytT']-q['yt_'])*WT,(q['ypT']-q['yp'])*.3,(q['ysF']-q['ys'])*.3,(q['wa']-q['wp'])*.3]
    return det if full else np.array(r)
def rot(nz,up):
    # eixo z local e y local dados no sistema da câmera
    z=np.array(nz,float);z/=np.linalg.norm(z);y=np.array(up,float);y-=z*(y@z);y/=np.linalg.norm(y);return Ro.from_matrix(np.c_[np.cross(y,z),y,z]).as_rotvec()
R1,R2,R3=rot((-.33,-.75,.55),(-.45,.45,.6)),rot((-.6,-.35,.7),(-.1,.9,.35)),rot((-.35,-.8,.45),(-.3,.4,.8))
e1=D0/F0
c1=np.r_[R1,(168-400)*e1,-(440-400)*e1]
c2=np.r_[R2,0,0,np.log(5000*.115),np.log(5000)];e2=.115
c2[3]=(745-1000)*e2;c2[4]=-(1225-1000)*e2
c3=np.r_[R3,0,0,np.log(5000*.14),np.log(5000)];c3[3]=(775-1000)*.14;c3[4]=-(1590-1000)*.14
if __name__=='__main__':
    x=np.r_[[x0[n] for n in nomes],c1,c2,c3];best=None
    for loss in('soft_l1','linear'):
        r=least_squares(res,x,loss=loss,f_scale=2,max_nfev=120,x_scale=np.r_[np.full(N,2),[.1]*3,3,3,[.1]*3,5,5,.1,.1,[.1]*3,5,5,.1,.1]);x=r.x;print(loss,r.cost,r.nfev)
    q,C=unp(x);print({k:round(float(v),2) for k,v in q.items()});print([c.round(2).tolist() for c in C]);e=res(x);print('rms',np.sqrt((e**2).mean()));print({k:v for k,v in res(x,True).items() if v>1.2});np.save('arma_fit.npy',x)
