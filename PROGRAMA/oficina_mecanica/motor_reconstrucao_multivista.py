"""Reconstrução visual hull, por peça e vistas calibradas.
Reutiliza malhador nativo da ROBOFICINA via parâmetro.
Silhueta não mede concavidade oculta; fabricação exige escala e validação.
Nenhum acesso a dispositivo, rede, câmera ou armazenamento próprio."""
import numpy as np
from scipy.ndimage import distance_transform_edt,map_coordinates

def valida_mascara(mask):
    m=np.asarray(mask,bool)
    if m.ndim!=2 or min(m.shape)<8 or not m.any() or m.all():raise ValueError('máscara sem peça e fundo')
    if m[0].any() or m[-1].any() or m[:,0].any() or m[:,-1].any():raise ValueError('peça cortada pela borda')
    return m

def preparar_vistas(vistas):
    if len(vistas)<3:raise ValueError('três vistas calibradas não redundantes são necessárias')
    dados=[]
    for v in vistas:
        if v.get('calibrada') is not True or v.get('oclusao_nao_resolvida'):raise ValueError('vista sem calibração ou com oclusão não resolvida')
        m=valida_mascara(v['mascara'])
        a=np.asarray(v['projecao'],float)
        if a.shape not in ((2,4),(3,4)) or not np.isfinite(a).all() or np.linalg.matrix_rank(a[:,:3])<2:raise ValueError('matriz de projeção inválida')
        n=np.cross(a[0,:3],a[1,:3]) if a.shape==(2,4) else a[2,:3].copy()
        if np.linalg.norm(n)<1e-9:raise ValueError('direção de câmera inválida')
        n/=np.linalg.norm(n)
        # Requer vistas realmente distintas; sinal inverso representa mesma dimensão não vista.
        if any(abs(float(n@d['normal']))>.98 for d in dados):raise ValueError('vistas redundantes')
        sdf=distance_transform_edt(~m)-distance_transform_edt(m)
        dados.append(dict(m=m,a=a,normal=n,sdf=sdf))
    if np.linalg.matrix_rank(np.stack([d['normal'] for d in dados]),tol=.1)<3:raise ValueError('vistas não cobrem os três eixos')
    return dados

def reconstruir(vistas,limites,malhar,resolucao=90,escala_mm=None):
    dados=preparar_vistas(vistas); lim=np.asarray(limites,float)
    if lim.shape!=(3,2) or not np.isfinite(lim).all() or not (lim[:,1]>lim[:,0]).all():raise ValueError('limites 3D inválidos')
    if not 32<=resolucao<=160:raise ValueError('resolução fora de faixa')
    if escala_mm is not None and (not isinstance(escala_mm,(int,float)) or not np.isfinite(escala_mm) or escala_mm<=0):raise ValueError('escala inválida')
    def campo(P):
        f=None
        for d in dados:
            a=d['a']; u=sum(a[0,k]*P[k] for k in range(3))+a[0,3]; v=sum(a[1,k]*P[k] for k in range(3))+a[1,3]
            if a.shape==(3,4):
                dep=sum(a[2,k]*P[k] for k in range(3))+a[2,3]
                valido=dep>1e-9; denom=np.maximum(dep,1e-9);u=u/denom;v=v/denom
            else: valido=True; denom=1.
            z=map_coordinates(d['sdf'],[v,u],order=1,mode='constant',cval=float(max(d['m'].shape)))
            z=np.where(valido,z,1e6)
            # Normaliza pixels em unidades de projeção; o máximo faz interseção de silhuetas.
            z=z*denom/max(float(np.linalg.norm(a[0,:3])),float(np.linalg.norm(a[1,:3])))
            f=z if f is None else np.maximum(f,z)
        return f
    span=float(np.max(lim[:,1]-lim[:,0])); h=span/resolucao
    try:solid=malhar(campo,tuple(map(tuple,lim)),h=h,tol=h*.03)
    except (ValueError,RuntimeError) as e:raise ValueError('vistas não definem um volume fechado compatível') from e
    if solid.is_empty() or solid.volume()<=0:raise ValueError('interseção de vistas vazia')
    if escala_mm is not None:solid=solid.scale((escala_mm,)*3)
    return solid,{'vistas':len(dados),'unidade':'mm' if escala_mm else 'relativa','escala_confirmada':escala_mm is not None,'modelo':'visual hull; envelope máximo observável, não prova concavidades','homologado':False}

def validar_montagem(pecas,raiz):
    ids=[p['id'] for p in pecas]
    if len(set(ids))!=len(ids) or raiz not in ids:raise ValueError('IDs ou raiz inválidos')
    parents={p['id']:p.get('pai') for p in pecas}
    if parents[raiz] is not None:raise ValueError('raiz não pode ter pai')
    for id in ids:
        seen=set();q=id
        while q!=raiz:
            if q in seen or q not in parents or parents[q] is None:raise ValueError('ciclo ou peça desconectada')
            seen.add(q);q=parents[q]
    pendentes=[]
    for p in pecas:
        pose=p.get('pose')
        if pose is None:pendentes.append(p['id']);continue
        if p.get('pose_status')=='estimada':pendentes.append(p['id'])
        a=np.asarray(pose,float)
        if a.shape!=(4,4) or not np.isfinite(a).all() or not np.allclose(a[3],[0,0,0,1]) or not np.allclose(a[:3,:3].T@a[:3,:3],np.eye(3),atol=1e-4) or np.linalg.det(a[:3,:3])<.99:raise ValueError('pose rígida inválida: '+p['id'])
    escalas=[p['id'] for p in pecas if p.get('unidade')!='mm' or p.get('escala_confirmada') is not True]
    return {'conectadas':len(ids),'poses_pendentes':pendentes,'escalas_pendentes':escalas,'montagem_validada':not pendentes and not escalas,'homologado_fisicamente':False}
