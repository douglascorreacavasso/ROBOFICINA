"""Calibrated landmark projection for visual audits. Physical calibration required; fail closed."""
import cv2
import numpy as np
def fit_camera(xyz,uv,K,dist,*,min_inliers=6,max_error_px=2.0):
    xyz=np.asarray(xyz,dtype=np.float64);uv=np.asarray(uv,dtype=np.float64)
    K=np.asarray(K,dtype=np.float64);dist=np.asarray(dist,dtype=np.float64)
    if xyz.ndim!=2 or xyz.shape[1]!=3 or uv.shape!=(len(xyz),2) or len(xyz)<min_inliers:raise ValueError("insufficient landmarks")
    if K.shape!=(3,3) or K[0,0]<=0 or K[1,1]<=0 or not np.isfinite(K).all() or not np.isfinite(xyz).all() or not np.isfinite(uv).all():raise ValueError("invalid calibration")
    if np.linalg.matrix_rank(xyz-xyz.mean(0))<3:raise ValueError("noncoplanar landmarks required")
    ok,r,t,inliers=cv2.solvePnPRansac(xyz,uv,K,dist,iterationsCount=250,reprojectionError=max_error_px,confidence=.999,flags=cv2.SOLVEPNP_EPNP)
    if not ok or inliers is None or len(inliers)<min_inliers:raise ValueError("camera unverified")
    ix=inliers.ravel();r,t=cv2.solvePnPRefineLM(xyz[ix],uv[ix],K,dist,r,t)
    pred=project(xyz,r,t,K,dist)
    rms=float(np.sqrt(np.mean(np.sum((pred[ix]-uv[ix])**2,axis=1))))
    if rms>max_error_px:raise ValueError("reprojection exceeds budget")
    return r,t,{"inliers":ix.tolist(),"rms_fit_px":rms}
def project(xyz,r,t,K,dist):
    xyz=np.asarray(xyz,float);R=cv2.Rodrigues(r)[0];z=(xyz@R.T+t.reshape(1,3))[:,2]
    if np.any(z<=0):raise ValueError("landmark behind camera")
    uv,_=cv2.projectPoints(xyz,r,t,K,dist)
    return uv.reshape(-1,2)
def validate_holdout(xyz,uv,r,t,K,dist):
    pred=project(xyz,r,t,K,dist);err=np.linalg.norm(pred-np.asarray(uv,float),axis=1)
    return {"rms_px":float(np.sqrt(np.mean(err**2))),"max_px":float(err.max()),"n":len(err)}
def raster_union(xyz,faces,r,t,K,dist,shape):
    # Explicit per-triangle union avoids even/odd fill of overlapping projected contours.
    uv=project(xyz,r,t,K,dist);pts=np.round(uv*4).astype(np.int32);out=np.zeros(shape,np.uint8)
    for tri in np.asarray(faces,int):
        cv2.fillConvexPoly(out,pts[tri],1,shift=2)
    return out.astype(bool)
