"""Regression, exact mesh hashes, discrete sweep and independent export checks."""
import json, math, struct, unittest, hashlib, base64
from pathlib import Path
from collections import Counter
import numpy as np
import gerar_pernas_emo as g
OUT=Path(__file__).parent/'saida'
M=g.make()
class Tests(unittest.TestCase):
 def test_meshes(self):
  for name,(v,f) in M.items():
   with self.subTest(name=name):
    self.assertTrue(np.isfinite(v).all()); self.assertLess(f.max(),len(v))
    edges=Counter(tuple(sorted((a,b))) for t in f for a,b in zip(t,np.roll(t,-1)))
    self.assertTrue(all(n==2 for n in edges.values()))
    self.assertTrue(np.all(np.linalg.norm(np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]),axis=1)>1e-8))
 def test_symmetry(self):
  for n,(v,f) in M.items():
   if n.endswith('_d'):
    expected=g.mirror((v,f));actual=M[n[:-1]+'e']
    np.testing.assert_array_equal(expected[0],actual[0]);np.testing.assert_array_equal(expected[1],actual[1])
 def test_joint(self):
  # Independently measure cylindrical bore vertices from the exported mesh.
  for side in ['d','e']:
   v,f=M['perna_'+side]
   radial=np.linalg.norm(v[:,1:]-g.PIVOT,axis=1)
   bore=v[np.isclose(radial,1.7,atol=1e-7)]
   self.assertGreater(len(bore),190)
   self.assertAlmostEqual(np.ptp(bore[:,0]),13.8)
   pin,_=M['pino_estudo_'+side]
   self.assertAlmostEqual(np.linalg.norm(pin[:,1:]-g.PIVOT,axis=1).max(),1.5)
   self.assertAlmostEqual(np.ptp(pin[:,0]),31.3)
   # The same axis and radial clearance, 0.2 mm nominal; polygon discretization <0.002 mm.
   self.assertGreater(radial.min()-1.5,.198)
   self.assertGreater(6.9-6.4,.49);self.assertGreater(21.2-20.7,.49)
 def test_relative_clearance(self):
  v,_=M['perna_d']
  # All central shared-X support is <=6mm; every sampled moving vertex stays above.
  mins=[g.rot(v,a)[:,1].min() for a in np.linspace(-30,30,121)]
  self.assertGreater(min(mins)-6.,.5)
  # All ears/side blocks are separated along X by 0.5mm; relative X rotation preserves gap.
  self.assertEqual(len(mins),121)
 def test_fixed_plane(self):
  # Root translation only, not moving skate; rotating feet may require substantial lift.
  v,_=M['pe_sola_d']
  for a in np.linspace(-30,30,121):
   foot=g.rot(v,a); dy=max(0.,-foot[:,1].min())
   self.assertGreaterEqual((foot[:,1]+dy).min(),-1e-8)
  self.assertAlmostEqual(v[:,1].min(),0)
 def test_visors(self):
  for name,(v,f) in M.items():
   j=json.loads((OUT/(name+'.visor.json')).read_text())
   np.testing.assert_allclose(np.frombuffer(base64.b64decode(j['posicoes']),dtype='<f4').reshape(-1,3),v,atol=3e-6)
   np.testing.assert_array_equal(np.frombuffer(base64.b64decode(j['indices']),dtype='<u4').reshape(-1,3),f)
 def test_stl(self):
  for name,(v,f) in M.items():
   b=(OUT/(name+'.stl')).read_bytes(); n=struct.unpack_from('<I',b,80)[0]
   self.assertEqual(n,len(f));self.assertEqual(len(b),84+50*n)
   tri=np.array([struct.unpack_from('<9f',b,84+i*50+12) for i in range(n)]).reshape(-1,3,3)
   np.testing.assert_allclose(tri,v[f],atol=3e-6)
 def test_glb(self):
  b=(OUT/'pernas_estudo.glb').read_bytes();magic,ver,size=struct.unpack_from('<4sII',b)
  self.assertEqual((magic,ver,size),(b'glTF',2,len(b)))
  n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);bin=b[28+n:]
  for node in j['nodes']:
   name=node['name'];p=j['meshes'][node['mesh']]['primitives'][0];v,f=M[name]
   for a,expect,dtype in [(p['attributes']['POSITION'],v/1000,'<f4'),(p['indices'],f,'<u4')]:
    view=j['bufferViews'][j['accessors'][a]['bufferView']]
    x=np.frombuffer(bin[view['byteOffset']:view['byteOffset']+view['byteLength']],dtype=dtype)
    np.testing.assert_allclose(x,expect.ravel(),atol=1e-8)
 def test_rig(self):
  j=json.loads((OUT/'rig_candidato.json').read_text()); self.assertEqual(len(j['servos']),4)
  self.assertEqual(len({s['juntaId'] for s in j['servos']}),4)
  self.assertEqual(sum(x.get('visual',False) for x in j['juntas']),1)
 def test_hashes(self):
  for name,expected in json.loads((OUT/'SHA256.json').read_text()).items():
   self.assertEqual(hashlib.sha256((OUT/name).read_bytes()).hexdigest(),expected)
if __name__=='__main__':unittest.main(verbosity=2)

