"""ROBOFICINA candidate adapter of MOTRIZ L2-15 CPU triangle-union raster.
Same fixed camera and quarter-pixel quantization as the consumer baseline.
Only explicit API selection; no hidden auto-fit, external capture or hardware.
"""
import math
import numpy as np
def raster_fixed_camera(mesh,cam,shape):
    if not isinstance(mesh,dict) or not mesh or len(mesh)>64:raise ValueError("mesh part budget")
    if len(shape)!=2 or not 16<=min(shape)<=max(shape)<=512:raise ValueError("raster dimensions")
    h,w=map(int,shape);R,center,scale,off=cam
    R=np.asarray(R,float);center=np.asarray(center,float);off=np.asarray(off,float)
    if R.shape!=(3,3) or center.shape!=(3,) or off.shape!=(2,) or not np.isfinite(R).all() or not np.isfinite(center).all() or not np.isfinite(off).all() or not math.isfinite(scale) or scale<=0:raise ValueError("invalid fixed camera")
    if not np.allclose(R@R.T,np.eye(3),atol=1e-4) or not np.isclose(np.linalg.det(R),1,atol=1e-4):raise ValueError("invalid rotation")
    out=np.zeros((h,w),bool);total=work=0
    for m in mesh.values():
        v=np.asarray(m.v,float);f=np.asarray(m.f)
        if v.ndim!=2 or v.shape[1]!=3 or not 3<=len(v)<=100000 or not np.isfinite(v).all() or f.ndim!=2 or f.shape[1]!=3 or f.dtype.kind not in 'iu' or len(f)<1 or f.min()<0 or f.max()>=len(v):raise ValueError("invalid mesh")
        total+=len(f)
        if total>100000:raise ValueError("triangle budget")
        p=(v-center)@R.T;uv=p[:,:2].copy();uv[:,1]*=-1
        pts=np.round((uv*scale+off)*4)/4
        if not np.isfinite(pts).all() or np.max(np.abs(pts))>1e8:raise ValueError("projection bound")
        for a,b,c in pts[f]:
            if abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))<1e-9:continue
            x0=max(0,int(np.floor(min(a[0],b[0],c[0]))));x1=min(w-1,int(np.ceil(max(a[0],b[0],c[0]))))
            y0=max(0,int(np.floor(min(a[1],b[1],c[1]))));y1=min(h-1,int(np.ceil(max(a[1],b[1],c[1]))))
            if x0>x1 or y0>y1:continue
            work+=(x1-x0+1)*(y1-y0+1)
            if work>15000000:raise ValueError("raster work budget")
            yy,xx=np.ogrid[y0:y1+1,x0:x1+1];q=[]
            for p0,p1 in ((a,b),(b,c),(c,a)):
                q.append((p1[0]-p0[0])*(yy-p0[1])-(p1[1]-p0[1])*(xx-p0[0]))
            out[y0:y1+1,x0:x1+1]|=((q[0]>=-1e-8)&(q[1]>=-1e-8)&(q[2]>=-1e-8))|((q[0]<=1e-8)&(q[1]<=1e-8)&(q[2]<=1e-8))
    return out
