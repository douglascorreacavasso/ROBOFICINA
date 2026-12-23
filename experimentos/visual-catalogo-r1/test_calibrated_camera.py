import unittest,json
import numpy as np
import cv2
from calibrated_camera import fit_camera,project,validate_holdout,raster_union
class TestCalibration(unittest.TestCase):
 def test_three_views_and_raster_union(self):
  xyz=np.array([[x,y,z] for x in (-1,1) for y in (-1,1) for z in (-1,1)],float)*20
  extra=np.array([[5,7,22],[-8,-12,20],[4,-9,-20],[8,10,-18]],float)
  K=np.array([[600,0,320],[0,610,240],[0,0,1]],float);dist=np.zeros(5);faces=np.array([[0,1,3],[0,3,2],[4,5,7],[4,7,6],[0,1,5],[0,5,4],[2,3,7],[2,7,6],[0,2,6],[0,6,4],[1,3,7],[1,7,5]])
  stats=[]
  for v in [[.1,.2,.05],[-.2,.3,0],[.23,-.27,.04]]:
   r0=np.array(v);t0=np.array([2.,-3.,220.]);uv=project(xyz,r0,t0,K,dist)
   # Holdout points excluded from camera fit. Deliberate small deterministic error.
   uv=uv+np.array([[.08,-.08],[-.04,.05],[.06,.03],[-.05,-.02],[.03,.07],[.05,-.04],[-.09,.03],[.02,-.08]])
   r,t,fit=fit_camera(xyz,uv,K,dist)
   h=validate_holdout(extra,project(extra,r0,t0,K,dist),r,t,K,dist)
   pred=raster_union(xyz,faces,r,t,K,dist,(480,640))
   gt=np.zeros((480,640),np.uint8);hull=cv2.convexHull(np.round(project(xyz,r0,t0,K,dist)*4).astype(np.int32));cv2.fillConvexPoly(gt,hull,1,shift=2);gt=gt.astype(bool)
   score=(pred & gt).sum()/(pred|gt).sum()
   self.assertLess(h["max_px"],.5);self.assertGreater(score,.975)
   np.testing.assert_array_equal(pred,raster_union(xyz,np.vstack([faces,faces]),r,t,K,dist,(480,640)))
   stats.append({"fit_rms_px":fit["rms_fit_px"],"holdout":h,"iou":float(score)})
  print(json.dumps(stats))
 def test_planar_refused(self):
  with self.assertRaises(ValueError):fit_camera(np.zeros((8,3)),np.zeros((8,2)),np.eye(3),np.zeros(5))
 def test_behind_refused(self):
  with self.assertRaises(ValueError):project(np.zeros((1,3)),np.zeros(3),np.array([0,0,-1]),np.eye(3),np.zeros(5))
if __name__=="__main__":unittest.main()
