"""Segundo lote: dimensão Eilik publicada pelo fabricante, e carcaça rígida de cabeça Loona."""
import argparse, json
from pathlib import Path
import numpy as np
import audit_v2 as a

def resize_bbox(mesh,extent,model):
    vs=np.concatenate([m.v for m in mesh.values()]);lo=vs.min(0);hi=vs.max(0)
    scale=np.asarray(extent)/(hi-lo)
    if np.any(scale<.80) or np.any(scale>1.25):raise ValueError("fora da faixa")
    # Carcaça visual: preserve plano inferior e centro horizontal.
    anchor=(lo+hi)/2;anchor[1]=lo[1]
    return {k:model.Malha((m.v-anchor)*scale+anchor,m.f.copy(),nome=k) for k,m in mesh.items()}

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--roboficina",type=Path,required=True);p.add_argument("--engines",type=Path,required=True)
    p.add_argument("--config",type=Path,required=True);p.add_argument("--out",type=Path,required=True)
    q=p.parse_args();root=q.roboficina.resolve();out=q.out.resolve()
    if out.exists() or root==out or root in out.parents:raise ValueError("saída inválida")
    out.mkdir(parents=True)
    cfg=a.read_json(q.config)
    mods,paths,hashes=a.engines(q.engines);model=mods["scan_modelagem"];render=mods["scan_render"]
    report={"engines_sha256":hashes,"cases":[]}
    e=a.viewer(root,"eilik_branco",model)
    # Fabricante: 108 x 105 x 133 mm; eixo do visor X-largura,Y-altura,Z-profundidade.
    target=[108,133,105];cand=resize_bbox(e,target,model)
    first=a.dims([m.v for m in e.values()])["extent_mm"];after=a.dims([m.v for m in cand.values()])["extent_mm"]
    report["eilik"]=dict(source="https://www.energizelab.com/eilik/",target_xyz_mm=target,baseline_xyz_mm=first,candidate_xyz_mm=after,baseline_error_mm=np.abs(np.asarray(first)-target).tolist(),candidate_error_mm=np.abs(np.asarray(after)-target).tolist(),duplicate_reference=True,independent_visual_holdout=False,promoted=False)
    # saída visual não inclui interiores/juntas e não deve ser usada na fabricação.
    folder=out/"eilik";folder.mkdir()
    for n,m in (("baseline",e),("candidate",cand)):
        for yaw in (0,35,90):
            im=render.silhueta(list(m.values()),yaw=yaw,pitch=0,lado=240);a.img_save(folder/f"{n}-{yaw}.png",(im*255).astype(np.uint8))
    ef=a.read_json(root/"PROGRAMA/modelagem/fichas/eilik_branco.json")
    pieces=[dict(nome=k,malha=m,cor=mods["scan_ficha"].cor_rgb("#b0c8c9"),peca={"camada":"visual-estudo"}) for k,m in cand.items()]
    mods["scan_ficha"].salvar_glb(folder/"candidato-visual.glb",pieces,nome_cena="eilik-visual")
    # Loona: poses corpo inconciliáveis, dois tapetes/poses. Avaliar só crânio/vidro, não orelhas móveis.
    full=a.viewer(root,"loona",model);headnames=("cabeca","rosto_vidro","sensor_lado_d","sensor_lado_e")
    head=a.subset(full,headnames);f=a.read_json(root/"PROGRAMA/modelagem/fichas/loona.json")["vistas"]
    views=[]
    for c in cfg["loona"]:
        v=f[c["index"]];rgb,ref,seg=a.ref_masks(a.reference(root,v["imagem"]),c["roi"],mods,c["polygon"])
        cam=a.camera(head,ref,c["yaw"],c["pitch"],render)
        views.append((ref,seg,cam))
    ref,_,cam=views[0];best=(a.iou(ref,a.raster(head,cam,ref.shape)),1.,head);trials=[]
    for factor in (.85,.90,.95,1.05,1.10,1.15):
        m=a.morph_x(head,headnames,factor,model);score=a.iou(ref,a.raster(m,cam,ref.shape));trials.append([factor,round(score,5)])
        if score>best[0]:best=(score,factor,m)
    for i,(ref,seg,cam) in enumerate(views):
        b,c,p0,p1=a.compare(head,best[2],ref,cam,render)
        a.img_save(out/f"loona-{i}-overlap.png",a.overlay(ref,p0,p1))
        report["cases"].append(dict(robot="loona",role="fit" if i==0 else "holdout",mask=seg,baseline=b,candidate=c))
    deltas=[round(c["candidate"]["iou"]-c["baseline"]["iou"],5) for c in report["cases"]]
    report["loona"]=dict(parts=list(headnames),width_factor=best[1],trials=trials,delta_iou=deltas,gate=all(x>.005 for x in deltas),promoted=False)
    merged=a.morph_x(full,headnames,best[1],model)
    # Export candidate even rejected only as private visual study; no mechanical update.
    report["loona_visual"]=a.export_visual(root,out,"loona",merged,headnames if best[1]!=1 else (),mods)
    (out/"receipt.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf8")
    print(json.dumps({"eilik":report["eilik"],"loona":report["loona"]},ensure_ascii=False))
if __name__=="__main__":main()
