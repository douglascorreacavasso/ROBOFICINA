"""Garra do DQ em medidas próprias: u e v no plano da face da frente, w para fora dele (mm). Contornos lidos na foto oficial."""
import numpy as np
from arma import A,pol,une,tira,corta,elips,canto
D=np.load('garra_local.npy',allow_pickle=True).item() if __import__('os').path.exists('garra_local.npy') else {}
def chapa(U,V,W,p,w0,w1,q=.3,arr=.4):
    d=pol(U,V,p)-0;return canto(d,A(W-(w0+w1)/2)-(w1-w0)/2,q)
def bisel(U,V,W,frente,tras,w0,wb,w1,q=.35):
    """a frente (w1) é menor; até wb o contorno abre até o de trás; dali para trás é reto"""
    t=np.clip((w1-W)/(w1-wb),0,1);d=pol(U,V,frente)*(1-t)+pol(U,V,tras)*t;return canto(d*.8,A(W-(w0+w1)/2)-(w1-w0)/2,q)
def garra(U,V,W):
    a=bisel(U,V,W,D['garra'],D['garra_t'],-6.5,-3,0,.35);return tira(a,np.maximum(pol(U,V,D['mordente'])-.02,-8-W),.12)
def mordente(U,V,W):return bisel(U,V,W,D['mordente'],D['mordente_t'],-5.6,-2.2,-.7,.35)
def junta(U,V,W):return bisel(U,V,W,D['junta'],D['junta_t'],-7.5,-3.5,-.25,.25)
def pilula(U,V,W):return chapa(U,V,W,D['pilula'],-5,-.35,.6)
def antebraco(U,V,W):return bisel(U,V,W,D['ante'],D['ante_t'],-6.5,-4,0,.9)
def punho(U,V,W):
    from garra_fit import pj
    P=np.stack([U,V,W],-1).reshape(-1,3)@D['B'].T+D['O'];d=c=None
    for i,cont,cava,mm in D['cam']:
        u=pj(P,i,D['x']);e=(pol(u[:,0],u[:,1],cont)*mm).reshape(U.shape);e=e-(.7 if i<2 else 0);d=e if d is None else corta(d,e,.8)
        if cava is not None:e=(pol(u[:,0],u[:,1],cava)*mm).reshape(U.shape);c=e if c is None else np.maximum(c,e)
    a=canto(d,A(W+8.3)-7.6,5.5);return tira(a,np.maximum(np.maximum(c,-(a+2.2)),-8-W),.6)
def inclina(f):
    """a espessura não é reta: foge para trás da face da frente"""
    return lambda U,V,W:f(U-D['SK'][0]*W,V-D['SK'][1]*W,W)
PARTES=dict(laranja_garra=inclina(garra),marrom_mordente=inclina(mordente),marrom_junta=inclina(junta),laranja_aro=inclina(pilula),laranja_antebraco=inclina(antebraco),laranja_punho=punho)
