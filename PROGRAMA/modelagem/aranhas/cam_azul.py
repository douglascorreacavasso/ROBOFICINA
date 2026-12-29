import numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Ro
W=1024
N=dict(a=0,p=1,r=2,tx=3,ty=4,ld=5,lf=6, Rr=7,y1=8,y0=9,Rf=10, th=11,wh=12,hh=13,yh=14,zh=15,incl=16, Xe=17,ye=18,ze=19,Rc=20,Xg=21,Rg=22, yc=23,Rc1=24,zc=25,yt=26, ph=27)
def proj(P,c):
    R=Ro.from_euler('xz',[c[1],c[2]]).as_matrix()@Ro.from_euler('y',c[0]).as_matrix()
    Y=(np.asarray(P,float)-[0,80,0])@R.T;d=np.exp(c[5])-Y[:,2];F=np.exp(c[6]);return np.c_[(Y[:,0]+c[3])/d*F+W/2,-(Y[:,1]+c[4])/d*F+W/2]
def up(P,c):return np.asarray(P,float)@Ro.from_euler('y',c[11]).as_matrix().T
def circ(r,y,eixo='y',c0=(0,0,0),n=180):
    f=np.linspace(0,2*np.pi,n,endpoint=False);z=0*f
    q={'y':np.c_[r*np.sin(f),z,r*np.cos(f)],'x':np.c_[z,r*np.sin(f),r*np.cos(f)]}[eixo];return q+np.array(c0)+(np.array([0,y,0]) if eixo=='y' else 0)
def ext(q,d):  # ponto extremo na direcao
    return q[np.argmax(q@np.array(d,float))]
def yat(q,x,baixo=True):
    e=np.abs(q[:,0]-x);s=np.where(baixo,q[:,1],-q[:,1]);k=np.where(e<6)[0]
    if len(k)==0:k=np.argsort(e)[:2]
    m=k[np.argsort(-s[k])[:3]] ;return q[m[np.argmin(e[m])],1]
def sup(w,h,n,m=240):
    f=np.linspace(0,2*np.pi,m,endpoint=False);c,s=np.cos(f),np.sin(f);return w*np.sign(c)*abs(c)**(2/n),h*np.sign(s)*abs(s)**(2/n)
def rosto(c,w,h,n,dz=0):
    x,y=sup(w,h,n);t=c[16];return np.c_[x,c[14]+y*np.cos(t)-dz*np.sin(t),c[15]+y*np.sin(t)+dz*np.cos(t)]
def res(c,full=False):
    e=[]
    q=proj(circ(c[7],c[9]),c);e+=[ext(q,(-1,0))[0]-400,ext(q,(1,0))[0]-785,ext(q,(0,1))[1]-651,yat(q,480)-637,yat(q,700)-642]
    q=proj(circ(c[7],c[8]),c);e+=[ext(q,(0,1))[1]-596,yat(q,470)-586,yat(q,740)-580]
    F=proj([[c[10]*np.sin(np.radians(k)),0,c[10]*np.cos(np.radians(k))] for k in(-30,30,-90,90)],c);e+=list((F-[[423,983],[805,966],[262,882],[930,880]]).ravel()*.8)
    q=proj(up(rosto(c,c[12],c[13],3.0),c),c)
    e+=[ext(q,(-1,0))[0]-280,ext(q,(1,0))[0]-702,ext(q,(0,-1))[1]-128,ext(q,(0,1))[1]-412,ext(q,(-1,0))[1]-240,ext(q,(1,0))[1]-290]
    q=proj(up(circ(c[20],0,'x',(c[17],c[18],c[19])),c),c);e+=[ext(q,(0,-1))[1]-166,ext(q,(0,1))[1]-360,ext(q,(-1,0))[0]-748,ext(q,(1,0))[0]-850]
    q=proj(up(circ(c[22],0,'x',(c[21],c[18],c[19])),c),c);e+=[ext(q,(0,-1))[1]-218,ext(q,(0,1))[1]-303,ext(q,(-1,0))[0]-812,ext(q,(1,0))[0]-857]
    q=proj(up(circ(c[24],c[23],'y',(0,0,c[25])),c),c);e+=[ext(q,(-1,0))[0]-472,ext(q,(1,0))[0]-677,ext(q,(0,1))[1]-74]
    q=proj(up([[0,c[26],c[25]]],c),c)[0];e+=[q[1]-36,(q[0]-590)*.3]
    pr=[(c[2])*100,(c[6]-np.log(3000))*20,(c[26]-160)*5,c[27]]
    return np.r_[e,pr]
x0=np.zeros(28);x0[[0,1,5]]=[.05,.2,np.log(480)];x0[6]=np.log(3000);x0[3]=13;x0[7:11]=[32,68,58,50];x0[11:17]=[-.6,40,24,120,30,0];x0[17:23]=[42,118,-5,16,50,7];x0[23:27]=[152,17,-5,160]
if __name__=='__main__':
    r=least_squares(res,x0,x_scale=np.maximum(np.abs(x0),.05)*.1,max_nfev=300);r=least_squares(res,r.x,x_scale=np.maximum(np.abs(x0),.05)*.1,max_nfev=300,loss='soft_l1',f_scale=4)
    np.save('cam_azul.npy',r.x);print({k:round(float(r.x[i]),3) for k,i in N.items()});print(res(r.x).round(1))
