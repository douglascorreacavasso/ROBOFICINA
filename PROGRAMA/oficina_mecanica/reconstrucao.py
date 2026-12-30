"""Rotas sem escrita/sem hardware para restabelecer reconstrução por peças e vistas."""
import numpy as np,base64,io,os,sys
from PIL import Image
from .motor_reconstrucao_relativa import reconstruir_mascara
from .motor_reconstrucao_multivista import reconstruir,validar_montagem
AQ=os.path.abspath(os.path.dirname(__file__))
def _nativos():
    for p in (os.path.join(AQ,'..','modelagem','aranhas'),os.path.join(AQ,'..','nucleo','motores')):
        if p not in sys.path:sys.path.insert(0,p)
    import comum,p_camera
    return comum,p_camera
def _mask(data):
    if not isinstance(data,str) or not data.startswith('data:image/png;base64,') or len(data)>4_000_000:raise ValueError('máscara PNG inválida ou grande demais')
    b=base64.b64decode(data.split(',',1)[1],validate=True)
    with Image.open(io.BytesIO(b)) as im:
        if im.format!='PNG' or max(im.size)>800 or min(im.size)<8:raise ValueError('máscara deve ter 8–800 pixels por lado')
        return np.asarray(im.convert('L'))>=128
def calibrar(d):
    _,K=_nativos();P=np.asarray(d.get('pontos_3d'),float);uv=np.asarray(d.get('pontos_2d'),float);W,H=d['tamanho']
    if P.ndim!=2 or P.shape[1]!=3 or P.shape[0]<6 or P.shape[0]>40 or uv.shape!=(P.shape[0],2) or not np.isfinite(P).all() or not np.isfinite(uv).all() or np.linalg.matrix_rank(P-P.mean(0),tol=1e-7)<3:raise ValueError('calibração requer 6–40 correspondências finitas NÃO coplanares')
    if not 8<=W<=800 or not 8<=H<=800 or (uv<0).any() or (uv[:,0]>=W).any() or (uv[:,1]>=H).any():raise ValueError('pontos fora da vista')
    R,t,f,err=K.achar(P,uv,W,H,d.get('foco_px'))
    q=np.c_[R,t]; M=np.stack([f*q[0]-W/2*q[2],-f*q[1]-H/2*q[2],-q[2]])
    _,depth=K.projeta(R,t,f,W/2,H/2,P)
    ok=bool(np.isfinite(M).all() and np.min(depth)>0 and np.max(err)<=max(2.,.015*max(W,H)))
    return dict(calibrada=ok,projecao=M.tolist() if ok else None,erro_medio_px=float(err.mean()),erro_maximo_px=float(err.max()),motivo='reprojeção validada' if ok else 'erro de reprojeção/visibilidade acima do limite')
def atender(acao,d):
    if acao=='foto_calibrar':return calibrar(d)
    if acao=='foto_montagem':return validar_montagem(d['pecas'],d['raiz'])
    if acao!='foto_reconstruir':raise ValueError('ação desconhecida')
    comum,_=_nativos(); vistas=d.get('vistas') or []
    if not 1<=len(vistas)<=12:raise ValueError('uma a doze vistas por peça')
    if len(vistas)==1:
        if not d.get('permitir_previa_relativa'):raise ValueError('uma vista só permite prévia relativa explícita')
        solid,meta=reconstruir_mascara(_mask(vistas[0]['mascara']),comum.malha,espessura_relativa=.05,resolucao=90)
    else:
        # Calibração executada novamente a partir dos pontos fornecidos; não confiar
        # em flag arbitrária de câmera calibrada enviada pela interface.
        vs=[]
        for v in vistas:
            mask=_mask(v['mascara']); dados=v['calibracao']
            if list(dados.get('tamanho',[]))!=[mask.shape[1],mask.shape[0]]:raise ValueError('calibração não corresponde ao recorte da máscara')
            cal=calibrar(dados)
            if not cal['calibrada']:raise ValueError('vista reprovada na calibração')
            vs.append(dict(mascara=mask,projecao=cal['projecao'],calibrada=True,oclusao_nao_resolvida=bool(v.get('oclusao_nao_resolvida'))))
        escala=d.get('escala_mm') if d.get('referencia_medida') else None
        solid,meta=reconstruir(vs,d['limites'],comum.malha,resolucao=80,escala_mm=escala)
        # Validar consistência das projeções contra CADA máscara (não uma só).
        # São as mesmas vistas da reconstrução, portanto não prova independente.
        import p_vista
        me=solid.to_mesh(); pv=np.asarray(me.vert_properties)[:,:3]/(escala or 1.); pf=np.asarray(me.tri_verts)
        ious=[]
        for v0 in vs:
            proj=np.asarray(v0['projecao']); q=np.c_[pv,np.ones(len(pv))]@proj.T
            if np.min(q[:,2])<=0:raise ValueError('volume fora da câmera')
            tri=np.c_[q[:,:2]/q[:,2,None],q[:,2]][pf]
            m=v0['mascara']; _,pix=p_vista.tinta(tri,m.shape[1],m.shape[0]); a=pix>=0
            ious.append(float((a&m).sum()/max((a|m).sum(),1)))
        meta['iou_por_vista_pct']=[round(100*i,2) for i in ious]
        meta['consistencia_projecao']=all(i>=.90 for i in ious)
        if not meta['consistencia_projecao']:raise ValueError('volume não reproduz todas as vistas: '+str(meta['iou_por_vista_pct']))
    v,f=comum.visor(solid)
    meta.update(homologado=False,vertices=len(v),triangulos=len(f),fabricavel=False)
    enc=lambda a,t:base64.b64encode(a.astype(t).tobytes()).decode()
    return dict(meta=meta,visor=dict(posicoes=enc(v,'<f4'),indices=enc(f,'<u4'),n_vertices=len(v),n_triangulos=len(f)))
