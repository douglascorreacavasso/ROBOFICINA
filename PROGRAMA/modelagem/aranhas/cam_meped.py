"""Câmera da foto do mePed (267 x 190 px). Unidade: mm; a escala vem do sensor HC-SR04 (olhos de 16 mm a 26 mm um do outro)."""
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Ro
W,H=267,190
def R_(c):return (Ro.from_euler('z',c[6])*Ro.from_euler('x',c[0])*Ro.from_euler('y',c[1])).as_matrix()
def proj(P,c):
    Y=(np.atleast_2d(np.asarray(P,float))-[0,50,0])@R_(c).T;d=c[4]-Y[:,2];F=c[5];return np.c_[(Y[:,0]-c[2])/d*F+W/2,-(Y[:,1]-c[3])/d*F+H/2]
def un(px,n,k,c):
    F=c[5];v=np.array([(px[0]-W/2)/F,-(px[1]-H/2)/F,-1.])@R_(c);o=np.array([c[2],c[3],c[4]])@R_(c)+[0,50,0];n=np.array(n,float);return o+v*(k-o@n)/(v@n)
NG='p yb rb L th s tt az1 az2 az3 az4 yp ze ye'.split();G0=dict(p=34,yb=62,rb=18,L=50,th=.75,s=16,tt=0,az1=-.8,az2=.8,az3=2.35,az4=-2.35,yp=76,ze=40,ye=88)
SG=[(-1,1),(1,1),(1,-1),(-1,-1)]
def perna(g,i):
    a=g[f'az{i+1}'];s,k=np.sin(a),np.cos(a);c0=np.array([SG[i][0]*g['p'],0,SG[i][1]*g['p']]);er=np.array([s,0,k]);et=np.array([k,0,-s]);return lambda r,y,t=0:c0+er*r+[0,y,0]+et*t
def pts(g):
    P={};c,s=np.cos(g['th']),np.sin(g['th'])
    for i in range(4):
        q=perna(g,i);rt=g['rb']+g['L']*c;yt=g['yb']+g['L']*s;P[f'b{i}']=q(rt,0,g['tt']);P[f't{i}']=q(rt,yt,g['tt']);P[f'u{i}']=q(rt,yt-g['s'],g['tt']);P[f'q{i}']=q(g['rb'],g['yb'],g['tt']);P[f'w{i}']=q(g['rb'],g['yb']-g['s'],g['tt']);P[f'p{i}']=q(0,g['yp'])
    for n,x in(('oe',-13),('od',13)):P[n]=np.array([x,g['ye'],g['ze']])
    P['oc']=np.array([13,g['ye']+8,g['ze']]);P['ob']=np.array([13,g['ye']-8,g['ze']]);return P
OBS=dict(b0=(43,140),t0=(40,58),u0=(41,73),q0=(71,86),w0=(72,98),b1=(193,175),t1=(200,89),b2=(229,101),t2=(237,32),u2=(238,45),t3=(116,20),p0=(82,76),p1=(173,90),p2=(204,58),p3=(130,46),oe=(116,60),od=(136,63.5),oc=(137,58),ob=(136,69),w1=(182,127))
PS=dict(t1=.6,w1=.4,p0=.4,p1=.4,p2=.4,p3=.4,t3=.6)
def res(q):
    c=q[:7];g=dict(zip(NG,q[7:]));P=pts(g);r=[(proj(P[n],c)[0]-OBS[n])*PS.get(n,1) for n in OBS];return np.r_[np.concatenate(r),np.log(c[5]/420)*1.5,c[6]*20,[(g[k]-G0[k])/v for k,v in dict(rb=12,tt=8,az1=.5,az2=.5,az3=.5,az4=.5,p=15,ze=15,s=5,L=20).items()]]
if __name__=='__main__':
    b=None
    for y in(-.6,-.4,-.2,.2,.5):
        for p in(.3,.6):
            r=least_squares(res,[p,y,0,0,400,420,0]+[G0[k] for k in NG],x_scale=[.1,.1,5,5,50,60,.05]+[5,5,5,5,.1,2,3,.1,.1,.1,.1,5,5,5],loss='soft_l1',max_nfev=400)
            if b is None or r.cost<b.cost:b=r;print(y,p,r.cost)
    q=b.x;np.save('cam_meped.npy',q);c=q[:7];g=dict(zip(NG,q[7:]));print(c.round(3));print({k:round(float(v),2) for k,v in g.items()});P=pts(g);print({n:(proj(P[n],c)[0]-OBS[n]).round(1).tolist() for n in OBS})
