"""Compare the real procedural Three.js geometry export of local Mini WALL-E to two views."""
import argparse,base64,json
from pathlib import Path
import numpy as np
import audit_v2 as a
def main():
 p=argparse.ArgumentParser()
 for x in ("geometry","roboficina","engines","config","out"):p.add_argument("--"+x,type=Path,required=True)
 q=p.parse_args();root=q.roboficina.resolve();out=q.out.resolve()
 if out.exists() or root==out or root in out.parents:raise ValueError("saída inválida")
 out.mkdir(parents=True);mods,paths,hashes=a.engines(q.engines);model=mods["scan_modelagem"];render=mods["scan_render"]
 data=a.read_json(q.geometry);mesh={}
 for i,m in enumerate(data["meshes"]):
  v=np.frombuffer(base64.b64decode(m["v"],validate=True),dtype="<f4").reshape(-1,3)
  f=np.frombuffer(base64.b64decode(m["f"],validate=True),dtype="<u4").reshape(-1,3)
  if not np.isfinite(v).all() or f.max()>=len(v) or len(v)!=m["n"] or len(f)!=m["tri"]:raise ValueError("malha procedural inválida")
  mesh[str(i)]=model.Malha(v.copy(),f.astype(np.int64),nome=str(i))
 report={"source":"https://www.huyvector.org/robots-kinetic/wall-e-ai","engine_sha256":hashes,"mesh_count":len(mesh),"vertices":sum(len(x.v) for x in mesh.values()),"triangles":sum(len(x.f) for x in mesh.values()),"extent_xyz_mm":a.dims([x.v for x in mesh.values()])["extent_mm"],"cases":[]}
 cfg=a.read_json(q.config)
 for i,c in enumerate(cfg):
  path=a.safe(root/"REFERENCIAS",root/"REFERENCIAS"/c["path"])
  rgb,ref,seg=a.ref_masks(path,c["roi"],mods,c["polygon"])
  cam=a.camera(mesh,ref,c["yaw"],c["pitch"],render);pred=a.raster(mesh,cam,ref.shape)
  report["cases"].append(dict(view=i,mask=seg,measurement=a.measure(ref,pred,render),scope="open wire frame; manual external outline, gaps not calibrated"))
  a.img_save(out/f"baseline-{i}.png",a.overlay(ref,pred,pred))
 report["status"]="baseline-only; no geometry modification or calibration";(out/"receipt.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf8")
 print(json.dumps(dict(extent=report["extent_xyz_mm"],iou=[x["measurement"]["iou"] for x in report["cases"]])))
if __name__=="__main__":main()
