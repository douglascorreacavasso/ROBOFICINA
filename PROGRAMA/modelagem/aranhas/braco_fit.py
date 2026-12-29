from un import *
H=-.5
def dir_(s,q):
    a,b=q;return np.array([np.sin(b)*np.cos(a)*s,np.sin(a),np.cos(b)*np.cos(a)])   # a=elevacao, b=abre para fora
def base(s,q):
    w=dir_(s,q);u=np.cross([0,1,0],w);u/=np.linalg.norm(u);return u,np.cross(w,u),w
# x: X,Y,Z do pivo, desc(abaixo), L1, R1, L2, rn, fase_e, fase_d, elev_e, abre_e, elev_d, abre_d, rtip
def pts(x,s):
    q=x[[10,11]] if s<0 else x[[12,13]];u,v,w=base(s,q);o=np.array([s*x[0],x[1],x[2]])-v*x[3];C=o+w*x[4];f=x[8] if s<0 else x[9]
    aro=[C+x[5]*(u*np.cos(t)+v*np.sin(t)) for t in np.linspace(0,2*np.pi,72,endpoint=False)]
    b=[o+w*x[6]+x[7]*(u*np.cos(f+k*np.pi/2)+v*np.sin(f+k*np.pi/2)) for k in range(4)];return np.array(aro),np.array(b),o,(u,v,w)
G=lambda P:P@Ro.from_euler('y',H).as_matrix().T
import itertools
OB={-1:(np.array([(225,509),(268,526),(222,550),(261,565)]),(233,330,466,580)),1:(np.array([(640,428),(683,418),(643,477),(700,468)]),(626,751,405,530))}
def res(x):
    e=[]
    for s in(-1,1):
        a,b,o,_=pts(x,s);p=proj(G(b),c);t,(x0,x1,y0,y1)=OB[s];d=np.hypot(*(p[:,None]-t[None]).transpose(2,0,1))
        m=min(itertools.permutations(range(4)),key=lambda k:sum(d[k[j],j] for j in range(4)));e+=list((p[list(m)]-t).ravel())
        q=proj(G(a),c)
        if s>0:e+=[q[:,0].min()-x0]
        e+=[q[:,0].max()-x1,q[:,1].min()-y0,q[:,1].max()-y1]
    return np.r_[e,(x[1]-94)*3,(x[2]-0)*2,(x[3]-10)*.5,(x[0]-46)*1,x[11]*8,x[13]*8,(x[4]-22)*.5]
if __name__=='__main__':
    best=None
    for f1 in np.linspace(0,1.4,4):
        for f2 in np.linspace(0,1.4,4):
            r=least_squares(res,[46,94,0,10,22,12,34,6,f1,f2,-.3,0,.3,0],x_scale=[5,5,5,5,5,3,5,2,.3,.3,.2,.2,.2,.2],max_nfev=120)
            if best is None or r.cost<best.cost:best=r
    print(best.cost,best.x.round(3));print(best.fun.round(1));np.save('braco_azul.npy',best.x)
