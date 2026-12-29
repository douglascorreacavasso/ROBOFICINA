"""Arma do DQ em medidas próprias: x para o lado das letras, y para o trilho, z para o bico (mm).
As medidas saíram de arma_fit.py/tri.py (3 fotos oficiais). O lado escondido (x negativo) é espelho do lado visto."""
import numpy as np
A=np.abs
def cil(X,Y,Z,cx,cy,rx,ry,z0,z1,q=.6,frente=None):
    """cilindro oval com quinas redondas (q atrás, frente na ponta)"""
    f=q if frente is None else frente;m=min(rx,ry);d=(np.hypot((X-cx)/rx,(Y-cy)/ry)-1)*m
    k=np.where(Z>(z0+z1)/2,f,q);e=A(Z-(z0+z1)/2)-(z1-z0)/2;return canto(d,e,k)
def canto(d,e,k):return np.minimum(np.maximum(d+k,e+k),0)+np.hypot(np.maximum(d+k,0),np.maximum(e+k,0))-k
def caixa(X,Y,Z,a,b,q=.3):
    a,b=np.array(a),np.array(b);c,h=(a+b)/2,(b-a)/2-q;u=[A(P-c[i])-h[i] for i,P in enumerate((X,Y,Z))]
    return np.sqrt(sum(np.maximum(p,0)**2 for p in u))+np.minimum(np.maximum(np.maximum(u[0],u[1]),u[2]),0)-q
def pol(U,V,p):
    """distância com sinal a um polígono qualquer no plano"""
    p=np.array(p,float);d=np.full(U.shape,1e9);s=np.ones(U.shape)
    for a,b in zip(p,np.roll(p,1,0)):
        e=b-a;w=(U-a[0],V-a[1]);t=np.clip((w[0]*e[0]+w[1]*e[1])/(e@e),0,1);d=np.minimum(d,(w[0]-e[0]*t)**2+(w[1]-e[1]*t)**2)
        c=np.stack([V>=a[1],V<b[1],e[0]*w[1]>e[1]*w[0]]);s=np.where(c.all(0)|(~c).all(0),-s,s)
    return s*np.sqrt(d)
def une(a,b,k=.6):h=np.maximum(k-A(a-b),0)/k;return np.minimum(a,b)-h*h*k/4
def tira(a,b,k=.4):return -une(-a,b,k)
def corta(a,b,k=.5):return -une(-a,-b,k)
def elips(X,Y,Z,c,r):
    u=np.sqrt(((X-c[0])/r[0])**2+((Y-c[1])/r[1])**2+((Z-c[2])/r[2])**2);v=np.sqrt(((X-c[0])/r[0]**2)**2+((Y-c[1])/r[1]**2)**2+((Z-c[2])/r[2]**2)**2);return u*(u-1)/np.maximum(v,1e-3)
def bico(X,Y,Z):
    d=np.hypot(X,Y-2.76);R=np.interp(Z,[16.4,17.2,19.6,24,29],[5.6,6.4,7.75,7.95,7.95]);c=canto(d-R,A(Z-22.8)-6.4,.9)
    return tira(c,cil(X,Y,Z,0,2.76,5.65,5.65,20.5,32,.8),.7)
def anel(X,Y,Z):return np.minimum(cil(X,Y,Z,0,-2.3,5.6,8.4,13.6,16.8,.5),cil(X,Y,Z,0,-2.2,5.2,8.0,13.2,17.5))
def luva(X,Y,Z):return cil(X,Y,Z,0,-2.2,5.8,8.7,9.0,13.2,.5)     # laranja na foto do DQ07 (marrom no DQ01)
def aba(X,Y,Z):return caixa(X,Y,Z,(-1.46,3,9.5),(1.46,7.1,16.4),.15)
def placa(X,Y,Z):
    t=np.interp(Z,[20.3,27.2],[10.75,12.0]);return corta(caixa(X,Y,Z,(-1.47,8.5,20.0),(1.47,13,27.2),.12),Y-t,.15)
def barril(X,Y,Z):return cil(X,Y,Z,.4,-1.8,6.9,7.4,-37.2,-14.3,2.6,2.0)
def trilho(X,Y,Z):
    a=corta(caixa(X,Y,Z,(-2.27,1,-33.4),(2.27,9,-14.2),.35),Y-np.interp(Z,[-32.8,-14.4],[7.14,6.61]),.2);return np.minimum(a,caixa(X,Y,Z,(-1.62,-2,-14.6),(1.62,5.05,-6),.15))
def gola(X,Y,Z):
    """peça marrom entre o motor e o corpo: estreita no meio, com aba"""
    a=cil(X,Y,Z,0,-3.4,6.2,7.2,-17,-6,.8);b=cil(X,Y,Z,0,-4.2,6.0,8.2,-14.4,-8,.8);return une(a,b,1.2)
def corpo(X,Y,Z):
    # corpo de cima: topo redondo que afina para trás, lado das letras reto, quina embaixo
    k=np.interp(Z,[-9,9],[.80,1]);ry=8.54*k;re=7.2*np.interp(Z,[-9,9],[.86,1]);rx=np.where(X<0,re,7.2)
    sec=np.where(Y>.6,(np.hypot(X/rx,(Y-.6)/ry)-1)*7.2,A(X)-rx);zf=np.interp(Y,[-7.8,-2.7,8],[8.8,11.0,10.6]);zt=np.interp(Y,[-9,0,8],[-13,-9.1,-7.6])
    a=corta(corta(corta(sec,Z-zf,.6),zt-Z,.9),-7.9-Y,.5)
    a=corta(a,Y-(8.03+(10.6-Z)*.17),.12)                       # rebaixo do polegar: um corte plano no topo
    a=une(a,cil(X,Y,Z,.4,-1.2,6.0,6.0,-11.3,0,.7),.2)          # beiço atrás do corpo
    # caixa de baixo, que segura o cotovelo
    P=[(12.4,-12.5),(11.4,-2.5),(9,1),(-9,1),(-12.9,-8),(-13.2,-13),(-10.4,-17.2),(-10,-23),(-6,-27),(0,-28),(.4,-22.7),(1.2,-18),(3.3,-15.2),(6.5,-13.6),(9.6,-13.9)]
    lar=np.interp(Y,[-28,-23,-14,-9,-3],[6.0,7.4,7.8,6.9,6.3]);b=corta(pol(Z,Y,P)-.3,A(X)-lar,.9)
    return une(a,b,.35)
def bola(X,Y,Z):
    """cúpula do cotovelo"""
    c,s=np.cos(.63),np.sin(.63);y,z=Y+21.68,Z+.07;return elips(X,y*c+z*s,-y*s+z*c,(-1.0,0,0),(7.4,14.5,6.62))
PARTES=dict(laranja_bico=bico,marrom_gola=anel,laranja_luva=luva,marrom_placa3=aba,marrom_placa2=placa,laranja_barril=barril,marrom_placa1=trilho,marrom_pescoco=gola,laranja_bloco=corpo,laranja_punho=bola)
CX=((-10,10),(-32,14),(-38,31))
def malha(f,h=.4):
    from skimage.measure import marching_cubes
    e=[np.arange(a,b+h,h) for a,b in CX];G=np.meshgrid(*e,indexing='ij');D=f(*G).astype('f4')
    I=np.argwhere(D<h);l=np.maximum(I.min(0)-2,0);u=I.max(0)+3;D=D[l[0]:u[0],l[1]:u[1],l[2]:u[2]];v,t,_,_=marching_cubes(np.pad(D,1,constant_values=1),0,spacing=(h,)*3);return v-h+[e[i][l[i]] for i in range(3)],t
