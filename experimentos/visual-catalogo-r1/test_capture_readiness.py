import unittest
from tempfile import TemporaryDirectory
from pathlib import Path
import copy
from PIL import Image
import numpy as np
from calibrated_camera import project
from capture_readiness import intake
class TestIntake(unittest.TestCase):
 def fixture(self,root):
  K=np.array([[600,0,320],[0,610,240],[0,0,1]],float);D=np.zeros(5)
  X=np.array([[x,y,z] for x in (-1,1) for y in (-1,1) for z in (-1,1)],float)*20
  H=np.array([[5,7,22],[-8,-12,20],[4,-9,-20],[8,10,-18]],float)
  vs=[]
  for i,r in enumerate([[0,.0,.0],[0,.7,0],[0,-.7,0]]):
   r=np.array(r);t=np.array([0.,0.,220.])
   path=f"fixture-{i}.png";Image.new("RGB",(640,480),(i,0,0)).save(root/path)
   f=[{"id":"f"+str(j),"xyz_mm":x.tolist(),"uv_px":u.tolist()} for j,(x,u) in enumerate(zip(X,project(X,r,t,K,D)))]
   h=[{"id":"h"+str(j),"xyz_mm":x.tolist(),"uv_px":u.tolist()} for j,(x,u) in enumerate(zip(H,project(H,r,t,K,D)))]
   vs.append(dict(image=path,pose_id="fixed",fit=f,holdout=h))
  return dict(K=K.tolist(),dist=D.tolist(),image_size=[640,480],pose_id="fixed",scale_traceability="synthetic known mm",intrinsics_provenance="synthetic known K",views=vs)
 def test_valid(self):
  with TemporaryDirectory() as p:
   root=Path(p);m=self.fixture(root);r=intake(root,m);self.assertTrue(r["eligible"]);self.assertGreater(r["min_pair_angle_deg"],30)
 def test_duplicate(self):
  with TemporaryDirectory() as p:
   root=Path(p);m=self.fixture(root);m["views"][1]["image"]=m["views"][0]["image"]
   with self.assertRaises(ValueError):intake(root,m)
 def test_leak(self):
  with TemporaryDirectory() as p:
   root=Path(p);m=self.fixture(root);m["views"][1]["holdout"][0]["id"]="f0"
   with self.assertRaises(ValueError):intake(root,m)
 def test_unverified(self):
  with TemporaryDirectory() as p:
   root=Path(p);m=self.fixture(root);m["intrinsics_provenance"]=""
   with self.assertRaises(ValueError):intake(root,m)
if __name__=="__main__":unittest.main()
