"""letras da arma e símbolos do antebraço, recortados das próprias fotos oficiais"""
import sys;_a=sys.argv;sys.argv=['x','7.1','3','3']
import garra_local as gl
from garra_fit import *
sys.argv=_a
import cv2
xa=np.load('arma_fit.npy');_,CA=unp(xa);xg=np.load('garra_fit.npy')
def amostra(im,u):return cv2.remap(cv2.GaussianBlur(im,(0,0),.5),u[...,0].astype('f4'),u[...,1].astype('f4'),cv2.INTER_CUBIC)
i4=cv2.imread('/tmp/fx/pub/dq_04.png');N_=30                                      # 30 pontos por mm
zz=np.arange(-37,-16,1/N_);ss=np.arange(-7,6.5,1/N_);S_,Z_=np.meshgrid(ss,zz,indexing='ij');an=S_/7.1
P_=np.stack([.4+6.9*np.cos(an),-1.8+7.4*np.sin(an),Z_],-1).reshape(-1,3);I=amostra(i4,proj(P_,CA[1],1).reshape(*S_.shape,2));cv2.imwrite('/tmp/fx/D1.png',I[::-1,::-1])
i1=cv2.imread('/tmp/fx/pub/dq_01.png');im=cv2.imread('/tmp/fx/pub/dq_main.jpg')
lo=np.array([(np.array(X_)-gl.O)@gl.B for X_ in xg[:3*n].reshape(n,3)[[ks.index(k) for k in('s1','s2','s3','s4','s5','s6','s7','k3')]]]);print(lo.round(1))
a_,b_=lo[:,:2].min(0)-1.5,lo[:,:2].max(0)+1.5;U_,V_=np.meshgrid(np.arange(a_[0],b_[0],1/N_),np.arange(a_[1],b_[1],1/N_),indexing='ij')
P_=np.stack([U_,V_,0*U_],-1).reshape(-1,3)@gl.B.T+gl.O
J1=amostra(i1,pj(P_,1,xg).reshape(*U_.shape,2));J0=amostra(im,pj(P_,0,xg).reshape(*U_.shape,2));cv2.imwrite('/tmp/fx/D2.png',np.hstack([J1.transpose(1,0,2)[::-1],J0.transpose(1,0,2)[::-1]]))
np.savez('decal.npz',I=I,s=ss,z=zz,J1=J1,J0=J0,u=U_[:,0],v=V_[0])
