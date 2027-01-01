import unittest, tempfile, base64
from pathlib import Path
from scanner_portable import route, hashbytes, analysis_id
class TestScanner(unittest.TestCase):
 def test_replay_and_scope(self):
  with tempfile.TemporaryDirectory() as t:
   raw=b'synthetic source fixture'; sha=hashbytes(raw)
   r={'schema':'roboficina.scanner-semantico/1','source_sha256':sha,'input_sha256':sha,'state':'consulta','type':{'type_hypothesis':'fixture'},'parts':[]}
   r['analysis_id']=analysis_id(r); d={'action':'import','source_base64':base64.b64encode(raw).decode(),'report':r}
   self.assertEqual(route(t,d)['state'],'imported_unverified_external');self.assertEqual(route(t,d)['state'],'same_receipt_no_replay')
   p=route(t,{'action':'contract','analysis_id':r['analysis_id']});self.assertFalse(p['native_execution']);self.assertFalse(p['motor_registration'])
   g=route(t,{'action':'memory','request':{'action':'create','name':'fixture','purpose':'referencias_conceituais','declared_same_item':False}})
   req={'action':'memory','request':{'action':'add','group_id':g['group_id'],'expected_revision':g['revision'],'analysis_id':r['analysis_id'],'label':'vista'}}
   new=route(t,req);self.assertEqual(len(new['views']),1)
   req['request']['expected_revision']=new['revision']
   with self.assertRaises(ValueError):route(t,req)
   d['source_base64']=base64.b64encode(b'wrong').decode()
   with self.assertRaises(ValueError):route(t,d)
 def test_mount_missing(self):
  with tempfile.TemporaryDirectory() as t:
   with self.assertRaises(ValueError):route(t,{'action':'assembly_status','id':'../../x'})
   Path(t,'prj_fixture123.json').write_text('{}')
   self.assertEqual(route(t,{'action':'assembly_status','id':'fixture123'})['status'],'montagem_nao_verificada')
 def test_declared_mount_receipt(self):
  from PIL import Image
  import io
  with tempfile.TemporaryDirectory() as t:
   Path(t,'prj_fixture123.json').write_text('{}')
   im=Image.new('RGB',(32,32),(50,60,70));buf=io.BytesIO();im.save(buf,format='PNG')
   request={'action':'assembly_add','id':'fixture123','source':'synthetic fixture only','source_base64':base64.b64encode(buf.getvalue()).decode(),'declared':False}
   with self.assertRaises(ValueError):route(t,request)
   request['declared']=True
   v=route(t,request);self.assertFalse(v['fabrication_verified']);self.assertTrue(v['declared_only'])
   self.assertEqual(route(t,request),v)
   self.assertEqual(route(t,{'action':'assembly_status','id':'fixture123'})['status'],'montagem_declarada')
if __name__=='__main__':unittest.main()
