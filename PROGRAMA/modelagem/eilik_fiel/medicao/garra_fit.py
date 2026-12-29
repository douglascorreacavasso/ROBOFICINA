"""Mede a garra do DQ em 3 fotos: oficial de frente (câmera conhecida), oficial do deserto e a do Douglas."""
import sys;_a=sys.argv;sys.argv=['x','7.1','3','3']
from arma_fit import *
import arma_pose as ap
sys.argv=_a
a1=lambda X,Y:np.array([470+X/6,460+Y/6]);a2=lambda X,Y:np.array([1380+X/3.6,1370+Y/3.6]);a3=lambda X,Y:np.array([250+X/9,325+Y/9])
T=dict(a=((125,995),(135,1243),None),b=((200,1290),(160,1568),None),c=((310,1308),(268,1600),None),d=((425,550),(388,830),(625,490)),e=((340,828),(305,1115),(470,730)),f=((408,960),(362,1255),(515,870)),
 g=((275,535),(232,825),(470,435)),h=((68,995),(62,1250),(160,840)),i=((68,900),(62,1150),(180,720)),i2=((130,920),(140,1160),(245,765)),r=((582,950),(508,1290),None),
 p1=((65,1020),(72,1250),None),p2=((30,1040),(22,1290),None),p3=((150,1290),(100,1560),None),
 j1=((428,570),(393,855),(632,490)),j2=((580,470),(525,795),(808,480)),j3=((450,478),(390,798),None),j4=((672,710),(597,1065),(840,710)),j5=((585,942),(510,1288),(680,940)),j6=((460,635),(415,945),(645,585)),j7=((525,603),(480,918),(720,575)),j8=((597,775),(537,1095),(750,765)),j9=((548,880),(485,1212),(672,865)),
 k1=((690,150),(600,500),(965,195)),k2=((800,150),(725,505),(1080,205)),k3=((893,360),(803,740),(1140,400)),k4=((880,450),(795,825),(1080,550)),k5=((672,690),(597,1045),(843,710)),k6=((480,470),(410,792),None),
 s1=((790,262),(715,612),(1070,318)),s2=((845,385),(755,755),(1085,460)),s3=((783,475),(700,842),(1010,535)),s4=((735,350),(662,687),(985,385)),s5=((650,552),(585,900),(855,570)),s6=((668,440),(605,780),(897,460)),s7=((712,560),(638,918),(912,598)))
ks=list(T);n=len(ks);cd=np.load('cam_dm.npy');ESC=np.exp(np.load('arma_pose.npy')[5])
PL=[('a','b','c','d','e','f','i2'),('j1','j2','j4','j5','j6','j7','j8','j9'),('k2','k3','k4','k5','s1','s2','s3','s4','s5','s6','s7','j2')]
def cams(x):return x[3*n:3*n+7],x[3*n+7:]
def pj(X,i,x):
    A_,B_=cams(x)
    if i==0:return proj(X,np.r_[0,0,0,cd[2],cd[3]],0) if False else np.c_[(X[:,0]+0)/(cd[4]-X[:,2])*F0+400,-(X[:,1])/(cd[4]-X[:,2])*F0+400]
    if i==1:return proj(X,A_,2)
    q_=np.r_[B_[:3],B_[3:5],np.log(ESC)];return ap.pj(X,q_,36)
def res(x):
    X=x[:3*n].reshape(n,3);r=[]
    for i,(g,w) in enumerate(((a1,1),(a2,.4),(a3,1.4))):
        u=pj(X,i,x)
        for k,t in enumerate(ks):
            if T[t][i]:r+=list((u[k]-g(*T[t][i]))*w)
    for p in PL:
        Y=X[[ks.index(k) for k in p]];Y=Y-Y.mean(0);r+=list(Y@np.linalg.svd(Y)[2][2]*2)
    A_,B_=cams(x);return np.r_[r,(A_[6]-np.log(5000))*.5,(X[:,2]-X[:,2].mean())*.02,X[:,2].mean()-30]
def ini(ra):
    X=np.zeros((n,3));k0=(cd[4]-30)/F0
    for k,t in enumerate(ks):p=a1(*T[t][0]);X[k]=[(p[0]-400)*k0,-(p[1]-400)*k0,30]
    v=Ro.from_euler('y',.35).as_matrix();return np.r_[X.ravel(),ra,-0,-60,np.log(700),np.log(5000),Ro.from_euler('z',-15,degrees=True).as_rotvec(),0,0]
if __name__=='__main__':
    best=None
    for ra in([.25,.2,0],[-.25,.2,0],[.25,-.2,0],[-.25,-.2,0]):
        x=ini(ra)
        for loss in('soft_l1','linear'):r=least_squares(res,x,loss=loss,max_nfev=80,x_scale=np.r_[np.full(3*n,2),[.1]*3,5,5,.1,.1,[.1]*3,5,5]);x=r.x
        print(ra,r.cost,x[3*n:].round(2))
        if best is None or r.cost<best.cost:best=r
    x=best.x;X=x[:3*n].reshape(n,3)
    nn=[]
    for p in PL:Y=X[[ks.index(k) for k in p]];Y=Y-Y.mean(0);w=np.linalg.svd(Y)[2][2];w*=np.sign(w[2]);nn.append(w);print(w.round(2),abs(Y@w).max().round(2))
    print('angulos',np.degrees(np.arccos(nn[0]@nn[1])),np.degrees(np.arccos(nn[0]@nn[2])))
    for i,(g,_) in enumerate(((a1,0),(a2,0),(a3,0))):
        u=pj(X,i,x);e={t:round(float(np.hypot(*(u[k]-g(*T[t][i])))),1) for k,t in enumerate(ks) if T[t][i]};print(i,np.mean(list(e.values())).round(2),{a:b for a,b in e.items() if b>1.5})
    for t,p in zip(ks,X):print(t,p.round(1),end=' ')
    np.save('garra_fit.npy',x)
