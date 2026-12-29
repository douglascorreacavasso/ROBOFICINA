import numpy as np
from cam_azul import *
c=np.load('cam_azul.npy')
def un(px,eixo,val,yaw=0.):
    """px da foto -> ponto no plano eixo=val do quadro girado de yaw"""
    R=Ro.from_euler('xz',[c[1],c[2]]).as_matrix()@Ro.from_euler('y',c[0]+yaw).as_matrix();d,F=np.exp(c[5]),np.exp(c[6])
    o=np.array([-c[3],-c[4],d]);v=np.array([(px[0]-512)/F,-(px[1]-512)/F,-1.]);o=o@R+[0,80,0];v=v@R;i='xyz'.index(eixo);return (o+v*(val-o[i])/v[i]).round(1)
if __name__=='__main__':
    h=c[11]
    print('bloco topo',[un(p,'z',33,h) for p in((454,127),(454,98),(502,101),(501,126))])
    print('olhos',[un(p,'z',37,h) for p in((340,252),(434,252),(393,201),(393,305),(531,262),(634,262),(585,207),(585,316),(450,330),(490,367),(532,336))])
    print('vidro',[un(p,'z',37,h) for p in((302,250),(684,290),(420,155),(600,396))]);print('aro int',[un(p,'z',38,h) for p in((292,250),(688,290),(420,146),(600,402))])
    print('fin',[un(p,'x',46,h) for p in((795,155),(822,90),(837,88),(857,122),(850,215),(843,145),(835,200),(806,170))])
    print('painel',[un(p,'z',35,h) for p in((419,556),(422,503),(472,437),(551,435),(640,505),(645,560),(620,577),(430,565))]);print('R',[un(p,'z',35,h) for p in((513,500),(466,500),(562,500),(513,450),(513,558))]); print('WA',[un(p,'z',35,h) for p in((583,440),(630,460),(583,470))])
    for X in(50,54,58,62):print('ombro',X,[un(p,'x',X,h) for p in((840,447),(840,405),(840,490),(815,383),(815,515))], [un(p,'x',-X,h) for p in((345,440),(375,390),(375,490))])
    for k,s in((-30,'B'),(30,'C')):
        P=dict(B=((430,672),(357,860),(430,983),(430,868)),C=((770,640),(870,830),(805,966),(790,850)))[s]
        for R_ in(66,72,78):
            print(s,R_,[un(p,'z',R_,np.radians(k)) for p in P])
    print('A lateral',[un(p,'x',0,0) for p in((217,760),(217,770),(230,680),(262,618),(355,606),(262,882),(335,690),(325,800),(225,780))])
    print('disco',[ [un((590,815),'z',r)[1]] for r in(26,30,34)],un((345,780),'z',0),un((590,655),'z',36))
