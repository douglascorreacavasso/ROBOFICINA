import numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Ro
CX=276.;W=554
def R_(c):return Ro.from_euler('x',c[0]).as_matrix()
def proj(P,c):
    Y=(np.asarray(P,float)-[0,40,0])@R_(c).T;d=c[2]-Y[:,2];F=c[3];return np.c_[Y[:,0]/d*F+CX,-(Y[:,1]+c[1])/d*F+W/2]
def un(px,n,k,c):
    """plano n.P=k"""
    F=c[3];v=np.array([(px[0]-CX)/F,-(px[1]-W/2)/F,-1.])@R_(c);o=np.array([0,-c[1],c[2]])@R_(c)+[0,40,0];n=np.array(n,float);return o+v*(k-o@n)/(v@n)
f=np.linspace(0,2*np.pi,240)
def circ(r,y):return np.c_[r*np.sin(f),0*f+y,r*np.cos(f)]
def res(c):
    q=proj(circ(80,0),c);e=[q[:,0].max()-512,q[:,1].max()-474,q[:,1].min()-262,q[q[:,0].argmax(),1]-352]
    q=proj(circ(c[4],-c[5]),c);e+=[q[:,0].max()-521.5,q[:,1].max()-522,q[q[:,0].argmax(),1]-390];q=proj(circ(c[4],-c[6]),c);e+=[q[:,1].max()-500,q[q[:,0].argmax(),1]-375];return np.r_[e,(np.log(c[3]/1500))*2]
if __name__=='__main__':
    r=least_squares(res,[.45,0,500,1500,84,14,7],x_scale=[.05,5,50,150,2,2,2]);c=r.x;np.save('cam_metal.npy',c);print(c.round(3),r.fun.round(1))
    for n,p in dict(FE=(138,430),FD=(413,428),SE=(75,350),SD=(478,346),T=(172,281),C=(279,316)).items():print(n,un(p,(0,1,0),0,c).round(1))
