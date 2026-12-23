import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
import base64,json,types
import numpy as np
import audit_v2 as a

class Mesh:
    def __init__(self,v,f,nome=""):
        self.v=np.array(v,float); self.f=np.array(f,int)
def triangle():return Mesh([[0,0,0],[1,0,0],[0,1,0]],[[0,1,2]])
class TestAudit(unittest.TestCase):
    def test_iou(self):
        x=np.array([True,False]);y=~x
        self.assertEqual(a.iou(x,x),1);self.assertEqual(a.iou(x,y),0)
    def test_empty(self):
        x=np.zeros(2,bool);self.assertEqual(a.iou(x,x),0)
    def test_safe(self):
        with self.assertRaises(ValueError):a.safe(Path("root"),Path("outside"))
    def test_reference(self):
        with self.assertRaises(ValueError):a.reference(Path("root"),"E:/REFERENCIAS/../../escape")
    def test_morph(self):
        x=triangle();q=a.morph_x({"head":x},["head"],.9,types.SimpleNamespace(Malha=Mesh))["head"]
        np.testing.assert_array_equal(q.v[:,1:],x.v[:,1:]);np.testing.assert_array_equal(q.f,x.f)
        self.assertEqual(x.v[1,0],1);self.assertEqual(q.v[1,0],.9)
    def test_bound(self):
        with self.assertRaises(ValueError):a.morph_x({},[],2,types.SimpleNamespace(Malha=Mesh))
    def test_raster_union(self):
        m=triangle();cam=(np.eye(3),np.zeros(3),20,np.array([25,25]))
        x=a.raster({"a":m},cam,(60,60));y=a.raster({"a":m,"b":m},cam,(60,60))
        np.testing.assert_array_equal(x,y);self.assertGreater(x.sum(),100)
    def test_cam_frozen(self):
        mask=np.zeros((80,80),bool);mask[20:60,20:60]=True
        m=triangle();cam=a.camera({"head":m},mask,0,0,types.SimpleNamespace(matriz_vista=lambda *args:np.eye(3)))
        p=a.raster({"head":m},cam,mask.shape);q=a.raster({"head":a.morph_x({"head":m},["head"],.85,types.SimpleNamespace(Malha=Mesh))["head"]},cam,mask.shape)
        self.assertGreater(p.sum(),q.sum())
    def test_bad_indices(self):
        with TemporaryDirectory() as d:
            p=Path(d)/"mesh.json";v=np.zeros((3,3),dtype="<f4");f=np.array([[0,1,4]],dtype="<u4")
            p.write_text(json.dumps(dict(posicoes=base64.b64encode(v.tobytes()).decode(),indices=base64.b64encode(f.tobytes()).decode(),n_vertices=3,n_triangulos=1)))
            with self.assertRaises(ValueError):a.vecs(p)
if __name__=="__main__": unittest.main()
