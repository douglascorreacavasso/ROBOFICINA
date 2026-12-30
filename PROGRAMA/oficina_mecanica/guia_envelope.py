"""Dimensionamento conservador de guia local, sem extrapolar para o corpo inteiro."""
import numpy as np

def envelope_local(j, grupos):
    p=np.asarray(j['ponto'],float); e=np.asarray(j['eixo'],float)
    if p.shape!=(3,) or e.shape!=(3,) or not np.isfinite(p).all() or not np.isfinite(e).all() or np.linalg.norm(e)<1e-9:
        return None
    e=e/np.linalg.norm(e)
    limites=[]
    for grupo in grupos:
        formas=[]
        for q in grupo:
            if q.get('nova'):continue
            v=np.asarray(q['V'],float)
            if v.ndim!=2 or v.shape[1]!=3 or len(v)<4 or not np.isfinite(v).all():continue
            w=v-p; z=w@e; r=np.linalg.norm(w-z[:,None]*e,axis=1)
            # Selecionar somente a peça mais próxima do centro da junta, não
            # toda a cadeia (canhões, ombros ou membros afastados).
            distancia=float(np.linalg.norm(w,axis=1).min())
            formas.append((distancia,z,r))
        if not formas:return None
        _,z,r=min(formas,key=lambda x:x[0])
        # Secção axial junto do pivô. O diâmetro de um membro comprido não é
        # o diâmetro da junta. Sem amostras locais, a oficina não inventa guia.
        perto=np.abs(z)<=max(4.,min(12.,float(np.ptp(z))/2+1.))
        if perto.sum()<4:return None
        rl=r[perto]; zl=z[perto]
        limite=float(np.percentile(rl,95))
        if not np.isfinite(limite) or limite<4:return None
        limites.append((limite,float(zl.min()),float(zl.max())))
    # O contorno externo da guia inclui 2 mm de parede/folga.
    raio_max=min(x[0] for x in limites)-2.
    z_min=max(x[1] for x in limites); z_max=min(x[2] for x in limites)
    if raio_max<3.5 or z_max-z_min<4:return None
    return raio_max,z_min,z_max

def verifica_malha_guia(vertices, ponto, eixo, r_externo, z0, z1, tolerancia=.35):
    v=np.asarray(vertices,float); p=np.asarray(ponto,float); e=np.asarray(eixo,float)
    if not len(v) or not np.isfinite(v).all() or np.linalg.norm(e)<1e-9:return False
    e=e/np.linalg.norm(e); w=v-p; z=w@e; radial=np.linalg.norm(w-z[:,None]*e,axis=1)
    return bool(radial.max()<=r_externo+tolerancia and z.min()>=z0-tolerancia and z.max()<=z1+tolerancia)

def verifica_promocao(r):
    """Relatório comparável, nenhum aumento por classe; caso contrário conservar anterior."""
    a=r.get('antes',{}).get('total'); d=r.get('depois',{}).get('total')
    if not isinstance(a,dict) or not isinstance(d,dict) or not a:return False,'relatório de conferência incompleto'
    for k in a.keys()|d.keys():
        va,vd=a.get(k,0),d.get(k,0)
        if not isinstance(va,int) or not isinstance(vd,int) or va<0 or vd<0:return False,'contagem inválida'
        if vd>va:return False,'regressão de '+k
    if r.get('guia_verificacao',{}).get('reprovada'):return False,'guia fora do envelope'
    return True,'sem regressão por classe (não é homologação física)'
