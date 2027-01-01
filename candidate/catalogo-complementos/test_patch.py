import unittest
from patch_host import *
class T(unittest.TestCase):
 def test_explicit_catalogue_patch_preserves_ids_and_constructors(self):
  src=b"export const CATALOGO=[\n {id:'ref',nome:'Reference',criar:a},\n {id:'main',nome:'Main',criar:b},\n];\n"
  p=patch_catalogue(src,sha(src),[Relation('ref','main')])
  self.assertIn(b"complementoDe: 'main'",p)
  self.assertIn(b"nome:'Reference',criar:a",p)
  self.assertIn(b"id:'main',nome:'Main',criar:b",p)
 def test_bad_preimage(self):
  with self.assertRaises(Refused):patch_catalogue(b'text','1'*64,[Relation('ref','main')])
 def test_missing_and_cycle(self):
  src=b" {id:'ref',nome:'Ref'},\n {id:'main',nome:'Main'},\n"
  for rel in [[Relation('ref','absent')],[Relation('ref','main'),Relation('main','ref')]]:
   with self.assertRaises(Refused):patch_catalogue(src,sha(src),rel)
 def test_no_overwrite_existing(self):
  src=b" {id:'ref',complementoDe:'other',nome:'Ref'},\n {id:'main',nome:'Main'},\n"
  with self.assertRaises(Refused):patch_catalogue(src,sha(src),[Relation('ref','main')])
 def test_hub_anchor_drift(self):
  src=b"import * as PJ from './projeto.js';"
  with self.assertRaises(Refused):patch_hub(src,sha(src))
if __name__=='__main__':unittest.main()
