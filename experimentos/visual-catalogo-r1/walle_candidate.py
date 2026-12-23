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
 cfg=a.read_json(q.config);views=[]
 for i,c in enumerate(cfg):
  path=a.safe(root/"REFERENCIAS",root/"REFERENCIAS"/c["path"])
  rgb,ref,seg=a.ref_masks(path,c["roi"],mods,c["polygon"])
  cam=a.camera(mesh,ref,c["yaw"],c["pitch"],render);pred=a.raster(mesh,cam,ref.shape)
  views.append((ref,seg,cam))
  a.img_save(out/f"baseline-{i}.png",a.overlay(ref,pred,pred))
 # Reference first view shows full visible right track wider than baseline. Shift rigid track assemblies laterally only.
 # Sign yaw corrected from front display positions, before adjusting any geometry. Second view not used to choose shift.
 groups={str(i):m["group"] for i,m in enumerate(data["meshes"])}
 def shifted(delta):
  out=dict(mesh)
  for k,m in mesh.items():
   if groups[k]=="track":
    v=m.v.copy();sign=np.sign(v[:,0].mean());v[:,0]+=sign*delta;out[k]=model.Malha(v,m.f.copy(),nome=k)
  return out
 ref,seg,cam=views[0];base=a.iou(ref,a.raster(mesh,cam,ref.shape));best=(base,0.,mesh);trials=[]
 for delta in (1.,2.,3.,4.):
  m=shifted(delta);score=a.iou(ref,a.raster(m,cam,ref.shape));trials.append([delta,round(score,5)])
  if score>best[0]:best=(score,delta,m)
 for i,(ref,seg,cam) in enumerate(views):
  b,c,p0,p1=a.compare(mesh,best[2],ref,cam,render)
  report["cases"].append(dict(view=i,mask=seg,measurement=b,candidate=c,scope="open wire frame; outer manual outline; corrected camera yaw sign"))
  a.img_save(out/f"candidate-{i}.png",a.overlay(ref,p0,p1))
 ds=[round(r["candidate"]["iou"]-r["measurement"]["iou"],5) for r in report["cases"]]
 report["trials"]=trials;report["track_shift_each_mm"]=best[1];report["delta_iou"]=ds
 report["gate"]=all(x>.005 for x in ds);report["promoted"]=False
 report["candidate_extent_xyz_mm"]=a.dims([x.v for x in best[2].values()])["extent_mm"]
 report["status"]="visual-only; preserved rigid assemblies, not joints or engineering dimensions";(out/"receipt.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf8")
 print(json.dumps(dict(extent=report["extent_xyz_mm"],candidate_extent=report["candidate_extent_xyz_mm"],iou=[(x["measurement"]["iou"],x["candidate"]["iou"]) for x in report["cases"]],deltas=ds,shift=best[1],gate=report["gate"])))
if __name__=="__main__":main()
