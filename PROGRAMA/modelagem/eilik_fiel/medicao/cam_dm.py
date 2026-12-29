import numpy as np,json,cv2,sys,types
from scipy.optimize import least_squares
from scipy.spatial import cKDTree,ConvexHull
from scipy.spatial.transform import Rotation as Ro
from corpo_uv import CAM,C0,RB
M=json.load(open('medidas_eilik.json'));Z=np.load('/tmp/fx/cont_dm.npz');W=H=800
vc=Z['v'][::4].astype(float);b=Z['b'].astype(float)
b=b[(b[:,1]>655)&~((b[:,0]>470)&(b[:,1]<685))&(b[:,0]<681)]          # aro e borda de baixo, sem a tomada
f=np.linspace(0,2*np.pi,240,endpoint=False);rv=sum(a*np.cos(k*f) for k,a in enumerate(M['v']))
V3=np.c_[rv*np.sin(f),M['yv']+rv*np.cos(f),M['zf']+M['kf']*rv*np.cos(f)]
R2,h=M['R2'],M['hb'];B3=np.concatenate([np.c_[r*np.sin(f),0*f+y,r*np.cos(f)] for r,y in((R2-1,0),(R2,1),(R2,h-1),(R2-1,h))])
ys=M['sensor_y'];S3=np.array([[0,ys,float(RB(ys))]])
c0=CAM['dq'];print('dq',c0.round(3),'C0',C0)
def proj(P,c):
    R=Ro.from_euler('xz',[c[0],c[1]]).as_matrix();Y=(P-C0)@R.T;d=c[4]-Y[:,2];F=np.exp(c[5]);return np.c_[(Y[:,0]+c[2])/d*F+W/2,-(Y[:,1]+c[3])/d*F+H/2]
def ry(a):return Ro.from_euler('y',a).as_matrix()
def head(P,c):return P@Ro.from_euler('yxz',[c[6],c[7],c[8]]).as_matrix().T
def res(c):
    v=proj(head(V3,c),c);t=cKDTree(np.concatenate([v+(np.roll(v,-1,0)-v)*k for k in(0,.25,.5,.75)]));e1=t.query(vc)[0]
    q=proj(B3,c);q=q[ConvexHull(q).vertices];l=np.concatenate([q+(np.roll(q,-1,0)-q)*k for k in np.linspace(0,1,12,endpoint=False)]);e2=cKDTree(l).query(b[::4])[0]
    s=proj(S3@ry(c[9]).T,c)[0]-[361,482]
    return np.r_[e1,e2*1.0,s*6,(c[7:9])*60,(c[5]-c0[5]-np.log(800/505))*8,c[1]*60]
x0=np.r_[c0,np.radians(-24.4)];x0[5]+=np.log(800/480)
if __name__=='__main__':
    best=None
    for dy in(-.1,.1):
        x=x0.copy();x[6]+=dy;r=least_squares(res,x,diff_step=1e-5,x_scale=[.05,.02,3,3,40,.1,.1,.05,.05,.1],max_nfev=200)
        if best is None or r.cost<best.cost:best=r
    c=best.x;e=res(c);n=len(vc);print('custo',best.cost,'visor med/max',e[:n].mean().round(2),e[:n].max().round(2),'base',e[n:n+len(b[::4])].mean().round(2),e[n:n+len(b[::4])].max().round(2));print(c.round(4),'yaw',np.degrees(c[9]))
    np.save('cam_dm.npy',c)
