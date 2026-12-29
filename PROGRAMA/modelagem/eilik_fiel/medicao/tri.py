import sys;sys.argv=['x','7.1','3','3']
from arma_fit import *
x=np.load('arma_fit.npy');q,C=unp(x)
def tri(o):
    """acha o ponto 3D local a partir de 2 ou 3 fotos"""
    g=lambda X:np.concatenate([((proj([X],C[i],i)[0]-p)*(1 if i==0 else .33)) for i,p in enumerate(o) if p]+[np.array(X)*.003])
    r=least_squares(g,[3,-5,0.]);return r.x.round(1),np.hypot(*g(r.x)[:2]).round(1)
def plano(p,i,eixo,v):
    g=lambda ab:proj([np.insert(ab,eixo,v)],C[i],i)[0]-p
    return np.insert(least_squares(g,[0,0.]).x,eixo,v).round(1)
if __name__=='__main__':
    T=dict(arco_topo=(g1(770,1140),g2(880,1050)),frente_base_barril=(g1(805,605),g2(1140,625)),barril_canto_trilho=(g1(740,75),g2(1212,85)),barril_frente_trilho=(g1(605,545),g2(935,412)),quina_tras_corpo=(g1(665,645),g2(970,490)),lateral_bico=(g1(850,735),g2(1110,720)),letra_ini=(g1(810,515),g2(1165,515)),letra_ini2=(g1(780,455),g2(1145,390)),letra_fim=(g1(880,140),g2(1355,205)),letra_fim2=(g1(905,235),g2(1365,320)),lateral2=(g1(885,900),g2(1130,935)),arco_dir=(g1(845,1200),g2(985,1210)),arco_esq=(g1(690,1250),g2(775,1095)),gola_t=(g1(815,625),g2(1135,650)),recuo_topo_d=(g1(425,800),g2(635,440)),recuo_topo_e=(g1(310,800),g2(600,412)))
    for k,o in T.items():print(k,*tri([*o,None]))
    print('barril: contorno esq em x=0?',[plano(g1(*p),0,1,0) for p in((455,470),(575,130),(930,200),(858,455))])
    print('bico borda',[plano(g1(*p),0,2,28.9) for p in((32,1320),(300,1530),(430,1480),(150,1245))],[plano(g2(*p),1,2,28.9) for p in((37,820),(220,625),(455,880),(290,1112))])
    print('anel z15',[plano(g2(*p),1,2,15) for p in((450,1050),(520,1068),(600,1045),(645,960))],'z12.5',[plano(g2(*p),1,2,12) for p in((680,770),(620,620),(535,568))])
