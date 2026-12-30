"""Protótipo de motor privativo: máscara de peça → volume relativo observável.
Não exige nem afirma escala métrica. Espessura é hipótese explícita, não medida.
Usa malha/visor nativos do ROBOFICINA."""
import numpy as np
from scipy.ndimage import distance_transform_edt, map_coordinates
def reconstruir_mascara(mask, malhar, espessura_relativa=0.05, resolucao=100):
    m=np.asarray(mask,bool)
    if m.ndim!=2 or not m.any() or m.all():raise ValueError('máscara inválida')
    y,x=np.where(m); a,b,c,d=x.min(),y.min(),x.max()+1,y.max()+1
    if a==0 or b==0 or c==m.shape[1] or d==m.shape[0]:raise ValueError('contorno cortado na borda; não gerar volume')
    m=m[b-2:d+2,a-2:c+2]
    if not 0<espessura_relativa<=0.3:raise ValueError('espessura relativa explícita inválida')
    scale=1.0/max(c-a,d-b);dist=(distance_transform_edt(~m)-distance_transform_edt(m))*scale
    h,w=m.shape; esp=espessura_relativa
    def campo(P):
        X,Y,Z=P
        u=X/scale+(w-1)/2;v=(h-1)/2-Y/scale
        D=map_coordinates(dist,[v,u],order=1,mode='constant',cval=0.1)
        return np.maximum(D,np.abs(Z)-esp/2)
    solid=malhar(campo,((-w*scale/2,w*scale/2),(-h*scale/2,h*scale/2),(-esp/2,esp/2)),h=1/resolucao,tol=.0003)
    return solid,{'unidade':'relativa; NÃO mm','escala_confirmada':False,'espessura_confirmada':False,'espessura_assumida':esp,'contorno_observado':True,'bbox_px':[int(a),int(b),int(c),int(d)],'resolucao':resolucao,'uso':'prévia 2,5D da área visível; sem exportação STL de fabricação'}
