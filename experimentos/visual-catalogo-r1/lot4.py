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
    cfg=a.read_json(q.config);mods,paths,hashes=a.engines(q.engines);model=mods["scan_modelagem"];render=mods["scan_render"]
    full=a.viewer(root,"bmo_brux",model);names=tuple(k for k in full if not k.startswith(("braco_","perna_")));head=a.subset(full,names)
    f=a.read_json(root/"PROGRAMA/modelagem/fichas/bmo_brux.json")["vistas"];views=[]
    for c in cfg["bmo_brux"]:
        v=f[c["index"]];rgb,ref,seg=a.ref_masks(a.reference(root,v["imagem"]),c["roi"],mods,c["polygon"])
        views.append((ref,seg,a.camera(head,ref,c["yaw"],c["pitch"],render)))
    ref,_,cam=views[0];best=(a.iou(ref,a.raster(head,cam,ref.shape)),1.,head)
    trials=[]
    for factor in (.85,.90,.95,1.05,1.10,1.15):
        m=a.morph_x(head,names,factor,model);score=a.iou(ref,a.raster(m,cam,ref.shape));trials.append([factor,round(score,5)])
        if score>best[0]:best=(score,factor,m)
    report={"engine_sha256":hashes,"cases":[],"trials":trials,"width_factor":best[1],"parts":list(names)}
    for i,(ref,seg,cam) in enumerate(views):
        b,c,p0,p1=a.compare(head,best[2],ref,cam,render);a.img_save(out/f"bmo-brux-{i}.png",a.overlay(ref,p0,p1))
        report["cases"].append(dict(role="fit" if i==0 else "holdout",mask=seg,baseline=b,candidate=c))
    d=[round(c["candidate"]["iou"]-c["baseline"]["iou"],5) for c in report["cases"]];report["delta_iou"]=d;report["gate"]=all(x>.005 for x in d);report["promoted"]=False
    # Only rigid shell exported separately, no arms/joint recalculation.
    report["visual"]=a.export_visual(root,out,"bmo_brux",best[2],names if best[1]!=1 else (),mods)
    (out/"receipt.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf8")
    print(json.dumps(dict(deltas=d,gate=report["gate"],factor=best[1],cases=[(c["baseline"]["iou"],c["candidate"]["iou"]) for c in report["cases"]])))
if __name__=="__main__":main()
