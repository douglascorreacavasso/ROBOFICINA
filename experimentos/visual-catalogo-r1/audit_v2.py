"""ROBOFICINA: auditoria visual exterior multivista, sem hardware ou dados OEM internos.
Executar só com imagens/modelos que o proprietário pode analisar. Saídas privadas em diretório novo.
"""
import argparse, base64, copy, hashlib, importlib.util, json, math, os, re, struct, subprocess, sys, types
from pathlib import Path
import cv2
import numpy as np
cv2.setNumThreads(1)
cv2.setRNGSeed(713)
IDS={'emo':('emo_gohome','emo'),'emo_original':('emo_original','emo'),'eilik':('eilik_branco','eilik_branco'),'eilik_dq':('eilik_dq','eilik_dq'),'aibi':('aibi','aibi'),'loona':('loona','loona'),'looi':('looi','looi'),'bmo':('bmo','bmo_oficial'),'walle':(None,None),'bmo_brux':('bmo_brux','bmo_brux'),'moflin':('moflin','moflin'),'ortomi_umi':('ortomi_umi','ortomi_umi'),'linkiki':('linkiki','linkiki'),'kata':('kata','kata'),'pophie':('pophie','pophie')}
EMO_REPLACE=('perna_e','perna_d','pe_base_e','pe_base_d','pe_sola_e','pe_sola_d')
AIBI_HEAD=('cabeca','vidro','camera')
MESH_MAX_BYTES=40*1024*1024
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def safe(root,p):
    root=Path(root).resolve();p=Path(p).resolve()
    if p!=root and root not in p.parents:raise ValueError("caminho fora da raiz")
    return p
def read_json(p):
    if p.stat().st_size>MESH_MAX_BYTES:raise ValueError("JSON acima do orçamento")
    return json.loads(p.read_text(encoding="utf-8-sig"))
def reference(root,path):
    # Fichas antigas apontam para outra instalação; aceitar somente sufixo de REFERENCIAS.
    s=str(path).replace("\\","/"); marker="/REFERENCIAS/"
    if marker not in s:return None
    suffix=s.split(marker,1)[1]; return safe(root/"REFERENCIAS",root/"REFERENCIAS"/suffix)
def vecs(path):
    d=read_json(path)
    v=np.frombuffer(base64.b64decode(d["posicoes"],validate=True),dtype="<f4").reshape(-1,3)
    f=np.frombuffer(base64.b64decode(d["indices"],validate=True),dtype="<u4").reshape(-1,3)
    if len(v)!=d["n_vertices"] or len(f)!=d["n_triangulos"] or not len(v) or not len(f) or not np.isfinite(v).all() or f.max()>=len(v):raise ValueError("malha inválida")
    return v.copy(),f.astype(np.int64)
def dims(vs):
    if not vs:return None
    lo=np.vstack([v.min(0) for v in vs]).min(0);hi=np.vstack([v.max(0) for v in vs]).max(0)
    return dict(min=np.round(lo,3).tolist(),max=np.round(hi,3).tolist(),extent_mm=np.round(hi-lo,3).tolist())
def glb_meta(path):
    with path.open("rb") as fd:
        h=fd.read(20);magic,ver,total,n,typ=struct.unpack("<5I",h)
        if magic!=0x46546c67 or ver!=2 or typ!=0x4e4f534a or n>8*1024*1024:raise ValueError("GLB header")
        j=json.loads(fd.read(n))
    return dict(meshes=len(j.get("meshes",[])),nodes=len(j.get("nodes",[])),meter_convention=True,transformed_nodes=sum(any(k in x for k in ("translation","rotation","scale","matrix")) for x in j.get("nodes",[])))
def inventory(root):
    web=root/"PROGRAMA/web"; fichas=root/"PROGRAMA/modelagem/fichas"; scan=root/"PROGRAMA/modelagem/saida_scan3d"
    txt=(web/"robos.js").read_text(encoding="utf8");tail=txt.split("export const CATALOGO = [",1)[1].split("];",1)[0]
    declared=re.findall(r"\{ id: '([^']+)', nome: '([^']+)'",tail)
    if set(x[0] for x in declared)!=set(IDS):raise RuntimeError("catálogo mudou; revisar mapeamento")
    photos=read_json(web/"estudio/fotos/fotos.json");out=[]
    for id,name in declared:
        fk,mk=IDS[id];folder=web/"modelos"/(mk or "_sem_pasta");ff=fichas/(fk+".json") if fk else None
        d=read_json(ff) if ff and ff.exists() else {}
        refs=[]
        for v in d.get("vistas",[]):
            p=reference(root,v.get("imagem",""));refs.append(dict(label=v.get("nome"),available=bool(p and p.is_file()),yaw=v.get("yaw"),pitch=v.get("pitch"),roi_present=bool(v.get("caixa"))))
        parts=[];fail=[];partdims=[];viewer=[]
        for p in sorted(folder.glob("*.visor.json")):
            try:
                v,f=vecs(p);partdims.append(np.stack([v.min(0),v.max(0)]));viewer.append(dict(name=p.name.split(".")[0],vertices=len(v),triangles=len(f)))
            except (OSError,ValueError,KeyError) as e:fail.append(p.name)
        gfolder=scan/(fk or "_sem_pasta");gpaths=list(gfolder.glob("*.glb"));g=[]
        for p in gpaths:
            try:g.append(glb_meta(p))
            except Exception:g.append(dict(error="GLB não lido"))
        row=dict(id=id,name=name,ficha=fk,viewer=mk,viewer_parts=len(viewer),viewer_vertices=sum(x["vertices"] for x in viewer),viewer_triangles=sum(x["triangles"] for x in viewer),viewer_bounds=dims(partdims),viewer_failed=len(fail),ficha_parts=len(d.get("pecas",[])),reference_count=len(refs),reference_available=sum(x["available"] for x in refs),web_reference_count=len(photos.get(id,[])),glb=g,notes=[])
        if id in ("emo","emo_original"):row["notes"].append("pasta viewer compartilhada; montagem por variante, skate e pivôs")
        if id=="bmo":row["notes"].append("viewer oficial de terceiro CC BY-NC difere da ficha bmo; análise local apenas")
        if id=="walle":row["notes"].append("procedural no código robos.js; sem ficha/visor GLB equivalente")
        if len(refs)<2:row["notes"].append("multivista insuficiente para validação independente")
        out.append(row)
    return out

def load_module(name,path):
    spec=importlib.util.spec_from_file_location(name,path)
    m=importlib.util.module_from_spec(spec);sys.modules[name]=m;spec.loader.exec_module(m);return m
def engines(base):
    base=Path(base)
    votra=next(p for p in base.iterdir() if p.is_dir() and p.name.startswith("VOTRA"))
    paths={"ota":base/"OTA/ota/visao3d.py","ocrota":base/"OCROTA/programa/motores/visao3d.py","votra":votra/"votra/segmentation.py","scan_contorno":base/"SCAN3D/scan3d/contorno.py","scan_render":base/"SCAN3D/scan3d/render.py","scan_modelagem":base/"SCAN3D/scan3d/modelagem.py","scan_ficha":base/"SCAN3D/scan3d/ficha.py","player":base/"PLAYER -  criar jogos/PROGRAMA_V1/web/engines/similarity.js"}
    # Importar somente os módulos auditados, não __init__ da aplicação.
    package=types.ModuleType("scan3d");package.__path__=[str(base/"SCAN3D/scan3d")];sys.modules["scan3d"]=package
    mods={}
    for name,p in paths.items():
        if name=="player":continue
        mods[name]=load_module("scan3d."+name.removeprefix("scan_") if name.startswith("scan_") else "audit_"+name,p)
    mods["scan_contorno"].CIS=str(base/"SCAN3D"/"_sem_cis_externo")
    return mods,paths,{k:sha(v) for k,v in paths.items()}
def viewer(root,folder,model,exclude=()):
    out={}
    for p in sorted((root/"PROGRAMA/web/modelos"/folder).glob("*.visor.json")):
        n=p.name.split(".")[0]
        if n not in exclude:
            v,f=vecs(p);out[n]=model.Malha(v,f,nome=n)
    if not out:raise ValueError("visor vazio")
    return out
def replace(mesh,folder,model):
    out=dict(mesh)
    for n in EMO_REPLACE:
        v,f=vecs(folder/(n+".visor.json"));out[n]=model.Malha(v,f,nome=n)
    return out
def subset(mesh,names):return {k:v for k,v in mesh.items() if k in names}
def morph_x(mesh,names,s,model):
    if not .85<=s<=1.25:raise ValueError("deformação fora de faixa")
    out=dict(mesh)
    for k in names:
        if k in mesh:
            m=mesh[k];v=m.v.copy();v[:,0]*=s;out[k]=model.Malha(v,m.f.copy(),nome=k)
    return out
def as_pose(mesh,board=False,model=None):
    out={}
    for k,m in mesh.items():
        if not board and k.startswith("skate_"):continue
        if board and not k.startswith("skate_"):
            v=m.v.copy();v[:,1]+=6.4;out[k]=model.Malha(v,m.f,nome=k)
        else:out[k]=m
    return out
def iou(a,b):
    u=np.count_nonzero(a|b)
    return float(np.count_nonzero(a&b)/u) if u else 0.
def box(mask):
    yy,xx=np.nonzero(mask)
    if len(xx)<20:raise ValueError("máscara vazia")
    return np.array([xx.min(),yy.min(),xx.max(),yy.max()],dtype=float)
def component(mask):
    n,l,s,c=cv2.connectedComponentsWithStats(mask.astype(np.uint8),8)
    if n<2:return mask.astype(bool)
    i=1+int(np.argmax(s[1:,cv2.CC_STAT_AREA]));return l==i
def ref_masks(path,roi,mods,poly=None):
    # Load via native OCROTA RGB contract; no depth model download; without stereo calibration, depth stays unknown.
    rgb=mods["ocrota"].load_rgb(path)
    h,w=rgb.shape[:2];scale=min(1.,480/max(w,h));rgb=cv2.resize(rgb,(round(w*scale),round(h*scale)),interpolation=cv2.INTER_AREA) if scale<1 else rgb.copy()
    x,y,rw,rh=[round(k*scale) for k in roi];x=max(1,x);y=max(1,y);rw=min(rw,rgb.shape[1]-x-1);rh=min(rh,rgb.shape[0]-y-1);r=(x,y,rw,rh)
    masks={}; statuses={}
    try:masks["ota"]=component(mods["ota"].subject_mask(rgb,r));statuses["ota"]="appearance-mask"
    except Exception:statuses["ota"]="abstain"
    try:
        local,st=mods["votra"].segment_box(rgb,r);statuses["votra"]=st
        if local is not None:
            a=np.zeros(rgb.shape[:2],bool);a[y:y+rh,x:x+rw]=local;masks["votra"]=a
    except Exception:statuses["votra"]="abstain"
    try:
        z=mods["scan_contorno"].segmentar(cv2.cvtColor(rgb,cv2.COLOR_RGB2BGR),caixa=r)
        masks["scan3d"]=component(z["mascara"]>0);statuses["scan3d"]="appearance-mask/"+str(z["confianca"])
    except Exception:statuses["scan3d"]="abstain"
    agreement={a+"-"+b:round(iou(masks[a],masks[b]),4) for i,a in enumerate(masks) for b in list(masks)[i+1:]}
    if poly is not None:
        explicit=np.zeros(rgb.shape[:2],np.uint8);cv2.fillPoly(explicit,[np.round(np.asarray(poly)*scale).astype(np.int32)],1);ref=explicit>0
        basis="manual-coarse-landmark-polygon"
    elif len(masks)>=2:
        ref=component(np.sum(list(masks.values()),axis=0)>=2);basis="appearance-consensus-not-truth"
    else:raise ValueError("menos de dois motores de máscara válidos")
    # Quantify uncertainty: compare every appearance mask and a small annotation boundary band.
    if ref.sum()<50:raise ValueError("máscara de referência insuficiente")
    agreement.update({"basis-"+k:round(iou(ref,v),4) for k,v in masks.items()})
    depth_unknown=np.full(rgb.shape[:2],np.nan,np.float32)
    _,unknown=mods["ocrota"].layers(depth_unknown)
    return rgb,ref,dict(engines=statuses,agreements=agreement,basis=basis,unknown_depth_pct=round(100*float((unknown==127).mean()),2),occlusion_unverified=True)
def camera(mesh,mask,yaw,pitch,render):
    V=np.concatenate([m.v for m in mesh.values()]);R=render.matriz_vista(yaw,pitch,0.)
    center=V.mean(0);P=(V-center)@R.T;uv=P[:,:2].copy();uv[:,1]*=-1
    a,b=uv.min(0),uv.max(0);bb=box(mask);sc=(bb[3]-bb[1])/max(1e-9,b[1]-a[1]);off=np.array([(bb[0]+bb[2])/2,(bb[1]+bb[3])/2])-sc*(a+b)/2
    return R,center,sc,off
def raster(mesh,cam,shape):
    R,center,sc,off=cam;out=np.zeros(shape,np.uint8)
    for m in mesh.values():
        p=(m.v-center)@R.T;uv=p[:,:2].copy();uv[:,1]*=-1;pts=np.round((uv*sc+off)*4).astype(np.int32)
        # Union de triângulos; fillPoly em grupos sobrepostos pode aplicar paridade e criar buracos.
        for t in pts[m.f]:
            cv2.fillConvexPoly(out,t,1,lineType=cv2.LINE_8,shift=2)
    return out>0
def measure(ref,pred,render):
    b=box(ref);height=max(1,b[3]-b[1]);p=box(pred);band=cv2.dilate(ref.astype(np.uint8),np.ones((5,5),np.uint8))>0
    er=cv2.erode(ref.astype(np.uint8),np.ones((5,5),np.uint8))>0
    return dict(iou=round(iou(ref,pred),5),iou_eroded=round(iou(er,pred),5),iou_dilated=round(iou(band,pred),5),contour_pct=round(100*render._dist_contornos(ref.astype(np.uint8),pred.astype(np.uint8))/height,3),missing_pct=round(100*(ref&~pred).sum()/ref.sum(),3),extra_pct=round(100*(pred&~ref).sum()/ref.sum(),3),ratio_ref=round((b[2]-b[0])/height,4),ratio_model=round((p[2]-p[0])/max(1,p[3]-p[1]),4))
def img_save(p,a):
    ok,b=cv2.imencode(".png",a)
    if not ok:raise ValueError("encode PNG")
    p.write_bytes(b.tobytes())
def overlay(ref,base,can):
    out=np.full((*ref.shape,3),245,np.uint8);out[ref]=[190,225,190];out[base&~ref]=[70,90,230];out[ref&~base]=[55,165,55]
    out2=np.full((*ref.shape,3),245,np.uint8);out2[ref]=[190,225,190];out2[can&~ref]=[70,90,230];out2[ref&~can]=[55,165,55]
    return np.hstack([out,out2])
def compare(base,can,ref,cam,render,raster_backend="cv2"):
    """Compare on the same fixed camera. CPU is an explicit candidate API, never auto-selected.
    Existing GUI/CLI callers keep the established CV2 union and unchanged metrics.
    The candidate uses a different pixel coverage convention; it failed the
    predeclared numerical equivalence gate and is NOT interchangeable.
    """
    if raster_backend=="cv2":rasterize=raster
    elif raster_backend=="motriz_cpu":
        from motriz_silhouette_cpu import raster_fixed_camera
        rasterize=raster_fixed_camera
    else:raise ValueError("unknown raster backend")
    a=rasterize(base,cam,ref.shape);b=rasterize(can,cam,ref.shape)
    return measure(ref,a,render),measure(ref,b,render),a,b
def export_visual(root,out,name,mesh,changed,mods,board=False):
    folder=out/name;folder.mkdir()
    model=mods["scan_modelagem"];ficha=read_json(root/"PROGRAMA/modelagem/fichas"/(name+".json"))
    props={p["nome"]:p for p in ficha["pecas"]}
    pieces=[]
    for k,m in (as_pose(mesh,board,model) if name=="emo_original" else mesh).items():pieces.append(dict(nome=k,malha=m,cor=mods["scan_ficha"].cor_rgb(props.get(k,{}).get("cor","#707880")),peca={"camada":"visual-estudo"}))
    glb=folder/"visual-candidato.glb";mods["scan_ficha"].salvar_glb(glb,pieces,nome_cena=name+"-visual")
    for k in changed:
        m=mesh[k]
        # formato do visor da ROBOFICINA, mesma malha que o GLB. Não gerar receita industrial/STL automaticamente.
        data={"nome":k,"n_vertices":len(m.v),"n_triangulos":len(m.f),"posicoes":base64.b64encode(m.v.astype("<f4").tobytes()).decode(),"indices":base64.b64encode(m.f.astype("<u4").tobytes()).decode()}
        (folder/(k+".visor.json")).write_text(json.dumps(data,separators=(",",":")),encoding="utf8")
    return dict(changed=len(changed),glb=glb_meta(glb),sha256=sha(glb),bounds=dims([m.v for m in mesh.values()]),visual_only=True)
def main():
    ap=argparse.ArgumentParser();ap.add_argument("--roboficina",type=Path,required=True);ap.add_argument("--engines",type=Path,required=True);ap.add_argument("--emo-legs",type=Path,required=True);ap.add_argument("--out",type=Path,required=True);ap.add_argument("--case-config",type=Path);ap.add_argument("--inventory-only",action="store_true")
    args=ap.parse_args();root=args.roboficina.resolve();out=args.out.resolve()
    if out.exists():raise ValueError("escolha saída nova para não sobrescrever")
    if root==out or root in out.parents:raise ValueError("não escrever no original")
    out.mkdir(parents=True);rows=inventory(root);(out/"inventory.json").write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding="utf8")
    print("CATALOGO",len(rows),"viewer_parts",sum(x["viewer_parts"] for x in rows),"refs",sum(x["reference_available"] for x in rows),flush=True)
    if args.inventory_only:return
    if not args.case_config:raise ValueError("forneça configuração local de vistas autorizadas")
    config=read_json(args.case_config)
    mods,paths,hashes=engines(args.engines);model=mods["scan_modelagem"];render=mods["scan_render"]
    result={"schema":"roboficina.visual-audit/1","engine_sha256":hashes,"cases":[],"limitations":["Câmera de perspectiva fraca, pose neutra, sem medidas calibradas das fotos","Carcaça visual das malhas do visor, não sistema de juntas ou interiores","Sem inferência métrica monocular/estéreo não calibrado","Máscaras de aparência e polígonos manuais não são ground truth pericial","Vistas fit e holdout distintas; não reotimizar no holdout","Pinos e dimensões internas não inferidos"]}
    # EMO: usar correção anterior, teste em vista de skate e lado sem skate. A segunda é independente.
    old=viewer(root,"emo",model);leg=replace(old,args.emo_legs,model)
    emo_f=read_json(root/"PROGRAMA/modelagem/fichas/emo_original.json")["vistas"]
    emo_cases=[(emo_f[c["index"]],tuple(c["roi"]),float(c["yaw"]),float(c["pitch"]),bool(c["board"])) for c in config["emo_original"]]
    # AIBI: cabeça somente; duas fotos recortadas manualmente, corpo/dock fora da avaliação.
    aibi=viewer(root,"aibi",model);head=subset(aibi,AIBI_HEAD)
    a_f=read_json(root/"PROGRAMA/modelagem/fichas/aibi.json")["vistas"]
    a_cases=[(a_f[c["index"]],tuple(c["roi"]),float(c["yaw"]),float(c["pitch"]),c["polygon"]) for c in config["aibi"]]
    # Hypothesis from fit-view geometry only. Holdout stays untouched during selection.
    v,roi,yaw,pitch,board=emo_cases[0]
    _,ref,_=ref_masks(reference(root,v["imagem"]),roi,mods)
    cam=camera(as_pose(old,board,model),ref,yaw,pitch,render)
    headnames=tuple(k for k in leg if k.startswith("fone_") or k in ("aro_prateado","cabeca_casca","camera_lente","vidro_frontal"))
    best_emo=(iou(ref,raster(as_pose(leg,board,model),cam,ref.shape)),1.,leg)
    emo_trials=[]
    for factor in (.90,.95,1.05,1.10):
        q=morph_x(leg,headnames,factor,model)
        score=iou(ref,raster(as_pose(q,board,model),cam,ref.shape))
        emo_trials.append(dict(factor=factor,iou=round(score,5)))
        if score>best_emo[0]+1e-6:best_emo=(score,factor,q)
    result["emo_head_trials"]=emo_trials
    pairs=[]
    for i,(v,roi,yaw,pitch,board) in enumerate(emo_cases):
        path=reference(root,v["imagem"]);rgb,ref,seg=ref_masks(path,roi,mods)
        a=as_pose(old,board,model);b=as_pose(best_emo[2],board,model);cam=camera(a,ref,yaw,pitch,render)
        m0,m1,p0,p1=compare(a,b,ref,cam,render)
        img_save(out/f"emo-{i}-overlap.png",overlay(ref,p0,p1));pairs.append((ref,p0,p1))
        result["cases"].append(dict(robot="emo_original",view=v["nome"],role="fit" if i==0 else "holdout",parts="neutral-viewer-exterior",yaw=yaw,pitch=pitch,mask=seg,baseline=m0,candidate=m1,head_width_factor=best_emo[1]))
        print("EMO",i,m0,m1,flush=True)
    # AIBI: optimize only fit view among predefined head width changes, preserve Y/Z and all face attachments.
    views=[]
    for i,(v,roi,yaw,pitch,poly) in enumerate(a_cases):
        rgb,ref,seg=ref_masks(reference(root,v["imagem"]),roi,mods,poly)
        cam=camera(head,ref,yaw,pitch,render);views.append((ref,seg,cam,v,yaw,pitch))
    fit=views[0];base_mask=raster(head,fit[2],fit[0].shape);best=(iou(fit[0],base_mask),1.,head)
    for s in (0.85,0.90,0.95,1.08,1.15,1.22):
        q=morph_x(head,AIBI_HEAD,s,model);m=raster(q,fit[2],fit[0].shape);score=iou(fit[0],m)
        if score>best[0]+1e-6:best=(score,s,q)
        print("AIBI-fit",s,round(score,5),flush=True)
    # Independent holdout only once; if it fails, leave candidate unpromoted.
    for i,(ref,seg,cam,v,yaw,pitch) in enumerate(views):
        m0,m1,p0,p1=compare(head,best[2],ref,cam,render)
        img_save(out/f"aibi-{i}-overlap.png",overlay(ref,p0,p1));pairs.append((ref,p0,p1))
        result["cases"].append(dict(robot="aibi",view=v["nome"],role="fit" if i==0 else "holdout",parts="external head only",yaw=yaw,pitch=pitch,mask=seg,baseline=m0,candidate=m1,head_width_factor=best[1]))
        print("AIBI",i,m0,m1,flush=True)
    # Native PLAYER comparison on binary mask converted to RGBA. No image leaves device.
    p_data=[]
    for ref,p0,p1 in pairs:
        p_data.append(dict(w=ref.shape[1],h=ref.shape[0],masks=[base64.b64encode(m.astype(np.uint8).tobytes()).decode() for m in (ref,p0,p1)]))
    req=out/"player-masks-private.json";req.write_text(json.dumps(p_data),encoding="utf8")
    bridge=Path(__file__).with_name("player_compare.js");run=subprocess.run(["node",str(bridge),str(paths["player"]),str(req)],capture_output=True,text=True,timeout=30,check=True)
    result["player_similarity"]=json.loads(run.stdout)
    # Native render silhouette and shaded mesh front/side/3/4 from selected candidate, local only.
    for name,mesh in (("emo_original",best_emo[2]),("aibi",morph_x(aibi,AIBI_HEAD,best[1],model))):
        m=list((as_pose(mesh,True,model) if name=="emo_original" else mesh).values())
        for a in (0,90,35):
            im=render.silhueta(m,yaw=a,pitch=0 if a!=35 else 12,lado=320)
            img_save(out/f"{name}-yaw{a}.png",(im*255).astype(np.uint8))
    result["emo_visual"]=export_visual(root,out,"emo_original",best_emo[2],EMO_REPLACE+headnames if best_emo[1]!=1 else EMO_REPLACE,mods,board=True)
    result["aibi_visual"]=export_visual(root,out,"aibi",morph_x(aibi,AIBI_HEAD,best[1],model),AIBI_HEAD if best[1]!=1 else (),mods)
    for robot in ("emo_original","aibi"):
        rs=[x for x in result["cases"] if x["robot"]==robot]
        improvement=[round(x["candidate"]["iou"]-x["baseline"]["iou"],5) for x in rs]
        result[robot+"_gate"]={"delta_iou":improvement,"improvement_both_views":all(x>0.005 for x in improvement),"promoted":False}
    (out/"visual-receipt.json").write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf8")
    print("GATE",result["emo_original_gate"],result["aibi_gate"],flush=True)
if __name__=="__main__":main()
