"""EMO Go Home local two-vista validation of already proposed leg replacement."""
import argparse,json
from pathlib import Path
import numpy as np
import audit_v2 as a

def main():
 p=argparse.ArgumentParser()
 for x in ("roboficina","engines","emo-legs","config","out"):p.add_argument("--"+x,type=Path,required=True)
 q=p.parse_args();root=q.roboficina.resolve();out=q.out.resolve()
 if out.exists() or root==out or root in out.parents:raise ValueError("saída inválida")
 out.mkdir(parents=True)
 mods,paths,hashes=a.engines(q.engines);model=mods["scan_modelagem"];render=mods["scan_render"]
 old=a.as_pose(a.viewer(root,"emo",model),False,model);leg=a.replace(old,q.emo_legs,model)
 f=a.read_json(root/"PROGRAMA/modelagem/fichas/emo_gohome.json")["vistas"]; cfg=a.read_json(q.config)
 report={"engine_sha256":hashes,"cases":[]}
 # independent pose snapshots, no fitting the candidate. Whole neutral silhouette, group-level masking uncertainty.
 for i,c in enumerate(cfg["emo"]):
  v=f[c["index"]];rgb,ref,seg=a.ref_masks(a.reference(root,v["imagem"]),c["roi"],mods)
  cam=a.camera(old,ref,c["yaw"],c["pitch"],render)
  b,m,p0,p1=a.compare(old,leg,ref,cam,render)
  a.img_save(out/f"emo-gohome-{i}.png",a.overlay(ref,p0,p1))
  report["cases"].append(dict(role="comparison" if i==0 else "independent",mask=seg,baseline=b,candidate=m))
 d=[round(c["candidate"]["iou"]-c["baseline"]["iou"],5) for c in report["cases"]]
 report["delta_iou"]=d;report["gate"]=all(x>.005 for x in d);report["promoted"]=False
 # render original+candidate three views without skate
 for name,mesh in (("baseline",old),("candidate",leg)):
  for yaw in (0,35,90):
   im=render.silhueta(list(mesh.values()),yaw=yaw,pitch=0,lado=240);a.img_save(out/f"{name}-{yaw}.png",(im*255).astype(np.uint8))
 report["visual"]=a.export_visual(root,out,"emo_gohome",leg,a.EMO_REPLACE,mods)
 (out/"receipt.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf8")
 print(json.dumps(dict(deltas=d,gate=report["gate"],cases=[(c["baseline"]["iou"],c["candidate"]["iou"]) for c in report["cases"]])))
if __name__=="__main__":main()
