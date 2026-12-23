"""Capture intake gate: do not fit arbitrary old product photos as calibrated inputs."""
import argparse, hashlib,json,math
from pathlib import Path
from PIL import Image
import numpy as np
import audit_v2 as audit
from calibrated_camera import fit_camera,validate_holdout
import cv2

EXIF_KEYS={37386,41989,41486,41487,41488}
def legacy_catalog(root):
    rows=[]
    for rid,(fk,mk) in audit.IDS.items():
        vs=[] if not fk else audit.read_json(root/"PROGRAMA/modelagem/fichas"/(fk+".json")).get("vistas",[])
        available=0;tagged=0;hashes=set();records=0
        for view in vs:
            p=audit.reference(root,view.get("imagem",""))
            if p and p.is_file():
                available+=1;hashes.add(hashlib.sha256(p.read_bytes()).hexdigest())
                with Image.open(p) as img:tagged+=int(any(k in img.getexif() for k in EXIF_KEYS))
            records+=int(all(k in view for k in ("K","dist","landmarks_3d_mm","landmarks_2d_px","independent_holdout")))
        rows.append(dict(id=rid,declared_views=len(vs),available=available,distinct_hashes=len(hashes),optical_exif_count=tagged,complete_calibration_records=records,eligible=False,reason="legacy_fichas_not_calibrated"))
    return rows

def intake(root,manifest):
    if not manifest.get("scale_traceability") or not manifest.get("pose_id"):raise ValueError("known physical scale and fixed pose required")
    K=np.asarray(manifest["K"],float);dist=np.asarray(manifest["dist"],float)
    views=manifest["views"]
    if len(views)<3:raise ValueError("three independently photographed viewpoints required")
    if not manifest.get("intrinsics_provenance"):raise ValueError("camera intrinsics provenance required")
    hashes=set();directions=[];reports=[]
    for item in views:
        if item.get("pose_id")!=manifest["pose_id"]:raise ValueError("pose changed")
        p=audit.safe(root,root/item["image"])
        digest=hashlib.sha256(p.read_bytes()).hexdigest()
        if digest in hashes:raise ValueError("duplicate image bytes")
        hashes.add(digest)
        with Image.open(p) as im:
            if list(im.size)!=list(manifest["image_size"]):raise ValueError("resolution mismatch")
        fit=item["fit"];held=item["holdout"]
        ids={x["id"] for x in fit};hids={x["id"] for x in held}
        if len(ids)!=len(fit) or len(hids)!=len(held) or len(hids)<4 or ids&hids:raise ValueError("holdout must contain >=4 distinct landmarks not in fit")
        r,t,details=fit_camera([x["xyz_mm"] for x in fit],[x["uv_px"] for x in fit],K,dist)
        result=validate_holdout([x["xyz_mm"] for x in held],[x["uv_px"] for x in held],r,t,K,dist)
        if result["max_px"]>2:raise ValueError("independent landmark reprojection failure")
        direction=-cv2.Rodrigues(r)[0].T@t.reshape(3);norm=np.linalg.norm(direction)
        if norm<1e-9:raise ValueError("invalid camera position")
        directions.append(direction/norm)
        reports.append(dict(fit_rms_px=details["rms_fit_px"],n_inliers=len(details["inliers"]),holdout=result))
    angles=[float(np.degrees(np.arccos(np.clip(np.dot(x,y),-1,1)))) for i,x in enumerate(directions) for y in directions[i+1:]]
    if min(angles)<15:raise ValueError("views not angularly independent")
    return dict(eligible=True,views=reports,min_pair_angle_deg=min(angles),warning="calibrated intake only; no geometry certification")

def main():
    p=argparse.ArgumentParser();p.add_argument("--root",type=Path,required=True);p.add_argument("--manifest",type=Path);p.add_argument("--out",type=Path,required=True)
    q=p.parse_args();root=q.root.resolve();out=q.out.resolve()
    if out.exists() or root==out or root in out.parents:raise ValueError("choose separate new receipt")
    data=intake(root,audit.read_json(q.manifest)) if q.manifest else legacy_catalog(root)
    out.write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding="utf8")
    print(json.dumps(data,ensure_ascii=False))
if __name__=="__main__":main()
