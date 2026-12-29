"""Câmera do hexápode preto. Unidade: pé do meio a 100 do centro; y=0 é a mesa; frente = +z."""
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Ro
W,Hh=515,388
def R_(c):return Ro.from_euler('yxz',[c[1],c[0],c[6]]).as_matrix() if 0 else (Ro.from_euler('z',c[6])*Ro.from_euler('x',c[0])*Ro.from_euler('y',c[1])).as_matrix()
def proj(P,c):
    Y=(np.atleast_2d(np.asarray(P,float))-[0,20,0])@R_(c).T;d=c[4]-Y[:,2];F=c[5];return np.c_[(Y[:,0]-c[2])/d*F+W/2,-(Y[:,1]-c[3])/d*F+Hh/2]
def un(px,n,k,c):
    F=c[5];v=np.array([(px[0]-W/2)/F,-(px[1]-Hh/2)/F,-1.])@R_(c);o=np.array([c[2],c[3],c[4]])@R_(c)+[0,20,0];n=np.array(n,float);return o+v*(k-o@n)/(v@n)
OBS=dict(pfe=(126,361),pfd=(400,357),pme=(40.5,241),pmd=(467,241),pbe=(137,126),pbd=(357,139),tfe=(218,209),tfd=(290,209),tme=(192,171),tmd=(313,172),tbe=(217,141),tbd=(286,141),cme=(168,187),cmd=(343,189),cbe=(208,143),cbd=(299,143))
def pts(g):
    xf,zf,H,a,b,cc,pc,hc,az,xb,zb=g;s,k=np.sin(az),np.cos(az)
    return dict(pfe=(-xf,1,zf),pfd=(xf,1,zf),pme=(-100,1,0),pmd=(100,1,0),pbe=(-xb,1,-zb),pbd=(xb,1,-zb),tfe=(-a,H,b),tfd=(a,H,b),tme=(-cc,H,0),tmd=(cc,H,0),tbe=(-a,H,-b),tbd=(a,H,-b),cme=(-pc,hc,0),cmd=(pc,hc,0),cbe=(-pc*s,hc,-pc*k),cbd=(pc*s,hc,-pc*k))
PES=dict(pbe=.5,pbd=.5)
def res(q):
    c,g=q[:7],q[7:];P=pts(g);r=[(proj(P[n],c)[0]-OBS[n])*PES.get(n,1) for n in OBS];return np.r_[np.concatenate(r),np.log(c[5]/560)*1.5,(g[5]/g[3]-2)*4,(g[4]/g[3]-1.73)*4,(np.hypot(g[0],g[1])-100)*.15,(np.hypot(g[9],g[10])-100)*.15,(g[8]-np.radians(35))*4]
if __name__=='__main__':
    b=None
    for f in (450,560,700):
        for p in (.4,.6):
            r=least_squares(res,[p,0,0,0,300,f,0,55,83,45,17,30,34,45,35,.55,55,83],x_scale=[.05,.05,3,3,30,50,.02]+[5]*8+[.1,5,5])
            if b is None or r.cost<b.cost:b=r
    q=b.x;c=q[:7];np.save('cam_hexa.npy',q);print('cam',c.round(3));print('g',dict(zip('xf zf H a b cc pc hc az xb zb'.split(),q[7:].round(2))),b.cost)
    P=pts(q[7:]);print({n:(proj(P[n],c)[0]-OBS[n]).round(1).tolist() for n in OBS})
    U=lambda n,px,k:print(n,un(px,(1,0,0),k,c).round(1),un(px,(0,0,1),0,c).round(1))
    for n,px in dict(joelho_e=(131,173),joelho_topo_e=(133,137),femur_canto=(123,205),quadril_e=(135,231),base_e=(135,243),ped=(378,173),topo_d=(372,135),quadril_d=(365,205),coxa_e=(148,186)).items():print(n,un(px,(0,0,1),0,c).round(1),un(px,(0,0,1),12,c).round(1))
    for n,px in dict(ant_b=(254,140),ant_t=(253,100)).items():print(n,un(px,(0,0,1),-22,c).round(1))
    for n,px in dict(faixa_e=(222,208),f240_e=(222,240),f240_d=(283,240),base=(240,274),fenda=(262,256),txt0=(233,216),txt1=(273,222)).items():print(n,[un(px,(0,0,1),z,c).round(1).tolist() for z in(q[11],q[11]+5)])
