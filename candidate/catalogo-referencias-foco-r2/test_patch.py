import unittest
from patch_host import *
class Tests(unittest.TestCase):
 def test_hash_refusal(self):
  with self.assertRaises(Refused): patch_hub(b'fixture','0'*64)
 def test_ambiguous_anchor(self):
  with self.assertRaises(Refused): one('abc abc','abc','other')
 def test_missing_anchor(self):
  with self.assertRaises(Refused): patch_import(b'fixture',sha(b'fixture'))
 def test_visao_fixture(self):
  text="import { ponte } from './ponte.js';\r\nenq(); requestAnimationFrame(() => requestAnimationFrame(enq)); A.esperarModelos().then(() => { if (E.tela === 'visao') enq(); }); ponte.toque = true;\r\n"
  b=text.encode();p=patch_visao(b,sha(b));self.assertIn(b'habilitarOrbitEstudo',p);self.assertIn(b"abrirScanner:()=>E.ir('scanner')",p);self.assertEqual(p.count(b'\r\n'),3);self.assertNotIn(b'\n\n',p)
if __name__=='__main__': unittest.main()
