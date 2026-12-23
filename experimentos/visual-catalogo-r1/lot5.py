"""Validated manufacturer envelope comparison (visual only), no mechanical calibration."""
import argparse,json
from pathlib import Path
import numpy as np
import audit_v2 as a
from lot2 import resize_bbox

CASES={
 "moflin":([130,90,180],"https://support.casio.com/global/en/moflin/manual/PE-M10_en/JEAWSYzhcohyhc.html"),
 "pophie":([145,155,130],"https://pophie.com/support/faq")
}
def main():
 p=argparse.ArgumentParser()
 for x in ("roboficina","engines","out"):p.add_argument("--"+x,type=Path,required=True)
 q=p.parse_args();root=q.roboficina.resolve();out=q.out.resolve()
 if out.exists() or root==out or root in out.parents:raise ValueError("saída inválida")
 out.mkdir(parents=True)
 mods,paths,hashes=a.engines(q.engines);model=mods["scan_modelagem"];render=mods["scan_render"]
 report={"engine_sha256":hashes,"cases":[]}
 for name,(target,source) in CASES.items():
  old=a.viewer(root,name,model);new=resize_bbox(old,target,model)
  base=a.dims([m.v for m in old.values()])["extent_mm"];cand=a.dims([m.v for m in new.values()])["extent_mm"]
  folder=out/name;folder.mkdir()
  for tag,mesh in (("baseline",old),("candidate",new)):
   for yaw in (0,35,90):
    im=render.silhueta(list(mesh.values()),yaw=yaw,pitch=0,lado=240);a.img_save(folder/f"{tag}-{yaw}.png",(im*255).astype(np.uint8))
  pieces=[dict(nome=k,malha=m,cor=mods["scan_ficha"].cor_rgb("#b0c8c9"),peca={"camada":"visual-estudo"}) for k,m in new.items()]
  mods["scan_ficha"].salvar_glb(folder/"candidato-visual.glb",pieces,nome_cena=name+"-visual")
  report["cases"].append(dict(robot=name,source=source,target_xyz_mm=target,baseline_xyz_mm=base,candidate_xyz_mm=cand,baseline_error_mm=np.abs(np.asarray(base)-target).tolist(),candidate_error_mm=np.abs(np.asarray(cand)-target).tolist(),holdout=False,promoted=False,limitations="Caixa dimensional externa sem dock; pelúcia flexível e orientação não calibradas, não comprova contorno/juntas."))
 (out/"receipt.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf8")
 print(json.dumps(report["cases"],ensure_ascii=False))
if __name__=="__main__":main()
