"""posição da arma medida, na foto do Douglas (DQ07)"""
import sys;_a=sys.argv;sys.argv=['x','7.1','3','3']
from arma_fit import *
sys.argv=_a
MM=json.load(open('medidas_eilik.json'));K=MM['camera_dq']
q,C=unp(np.load('arma_fit.npy'));P=pts(q);h1=lambda X,Y:np.array([45+X/8,230+Y/8])
LU=dict(trFe=h1(432,440),trFd=h1(525,440),trTe=h1(545,72),trTd=h1(640,72),dgTe=h1(452,488),dgTd=h1(522,480),dgFe=h1(415,590),dgFd=h1(482,595),plTe=h1(165,1110),plTd=h1(238,1112),plFe=h1(95,1242),plFd=h1(162,1240),plBe=h1(100,1272),plBd=h1(160,1272),abTe=h1(262,960),abTd=h1(335,965),abFd=h1(305,1055),rbe=h1(210,940),rbd=h1(365,940),P1=h1(625,1150),V=h1(505,1115))
def pj(X,p,z):
    Y=np.asarray(X)*np.exp(p[5])@Ro.from_rotvec(p[:3]).as_matrix().T+[p[3],p[4],z];d=K['dist']-Y[:,2];return np.c_[(Y[:,0]+K['tx'])/d*K['f']+K['larg']/2,-(Y[:,1]+K['ty'])/d*K['f']+K['alt']/2]
b=np.array([h1(*p) for p in((65,1350),(150,1320),(280,1370),(340,1430),(290,1500))])
def acha(z):
    ks=list(LU);X=np.array([P[k] for k in ks]);U=np.array([LU[k] for k in ks]);B_=np.c_[q['rb']*np.cos(f),q['yn']+q['rb']*np.sin(f),0*f+q['zn']]
    r=least_squares(lambda p:np.r_[(pj(X,p,z)-U).ravel()],np.r_[C[0][:3],-30,-10,-.1],loss='soft_l1');return r.x,dict(zip(ks,np.hypot(*(pj(X,r.x,z)-U).T).round(1)))
if __name__=='__main__':
    p,e=acha(30);print(p.round(3),'escala',np.exp(p[5]),e,np.mean(list(e.values())));print('giro em relacao a oficial',np.degrees((Ro.from_rotvec(p[:3])*Ro.from_rotvec(C[0][:3]).inv()).magnitude()))
    def pl(px,eixo,v):
        s=least_squares(lambda ab:pj([np.insert(ab,eixo,v)],p,30)[0]-px,[0,0.]);return np.insert(s.x,eixo,v).round(1)
    print('painel',[pl(h1(*k),0,7.3) for k in((625,1150),(740,900),(712,815),(745,730),(690,640))])
    np.save('arma_pose.npy',p)
