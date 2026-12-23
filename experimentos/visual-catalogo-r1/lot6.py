"""Single-reference baseline only. No fitting, promotion, external images or 3D inference."""
import argparse,json
from pathlib import Path
import numpy as np
import audit_v2 as a
def main():
 p=argparse.ArgumentParser()
 for x in ("roboficina","engines","config","out"):p.add_argument("--"+x,type=Path,required=True)
 q=p.parse_args();root=q.roboficina.resolve();out=q.out.resolve()
 if out.exists() or root==out or root in out.parents:raise ValueError("saída inválida")
 out.mkdir(parents=True);cfg=a.read_json(q.config);mods,paths,hashes=a.engines(q.engines)
 model=mods["scan_modelagem"];render=mods["scan_render"];report={"engine_sha256":hashes,"cases":[]}
 for id,c in cfg.items():
  fk,mk=a.IDS[id];mesh=a.viewer(root,mk,model)
  if c.get("parts"):mesh=a.subset(mesh,c["parts"])
  f=a.read_json(root/"PROGRAMA/modelagem/fichas"/(fk+".json"))["vistas"][0]
  rgb,ref,seg=a.ref_masks(a.reference(root,f["imagem"]),c["roi"],mods,c.get("polygon"))
  cam=a.camera(mesh,ref,c["yaw"],c["pitch"],render);pred=a.raster(mesh,cam,ref.shape)
  # compare only mask; no RGB or photo export, no derivative of third-party BMO mesh.
  row=dict(robot=id,metrics=a.measure(ref,pred,render),mask=seg,scope=c["scope"],holdout=False,promoted=False)
  report["cases"].append(row)
  if id!="bmo":a.img_save(out/f"{id}-baseline.png",a.overlay(ref,pred,pred))
  print(id,row["metrics"]["iou"],flush=True)
 (out/"receipt.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf8")
if __name__=="__main__":main()
