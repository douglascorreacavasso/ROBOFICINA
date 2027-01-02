"""Guard + exact public byte-equivalent KIT controller native mount harness."""
import importlib.util,hashlib,pathlib,tempfile,subprocess,shutil,unittest
HERE=pathlib.Path(__file__).resolve().parent
ROOT=HERE.parent.parent
R75=ROOT/'candidates/r73-generic-overlay/candidate/PROGRAMA/web/estudio/r75'
def load(name,file):
 spec=importlib.util.spec_from_file_location(name,HERE/file);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
new=load('kit','patch-native-scanner-kit-e972.py');old=load('original','patch-native-scanner.py')
class Tests(unittest.TestCase):
 def test_anchors_and_guard(self):
  data=(R75/'native-scanner.mjs').read_bytes()
  self.assertEqual(hashlib.sha256(data).hexdigest(),new.EXPECTED)
  self.assertEqual([data.decode().count(a) for a,b in new.REPLACEMENTS],[1]*6)
  self.assertEqual(old.EXPECTED,'208f70457992a00909de07a497636b5069a5660f0efc1f2acb20ddd0fda5c24b')
  with self.assertRaisesRegex(ValueError,'preimage'):old.patch(data)
  with self.assertRaisesRegex(ValueError,'preimage'):new.patch(data+b'\n')
  self.assertNotEqual(new.EXPECTED,old.EXPECTED)
 def test_native_mount_fixture(self):
  with tempfile.TemporaryDirectory(prefix='r75-kit-fixture-') as d:
   root=pathlib.Path(d);r75=root/'r75';shutil.copytree(R75,r75)
   for f in ['mount-r75-repair.mjs','r75-repair-adapters.mjs','r75-native-access.mjs','native-repair-preview.mjs','native-repair-viewer.mjs','paired-flaps-preview.mjs']:
    shutil.copy2(HERE/f,r75/f)
   shutil.copy2(ROOT/'candidate/catalogo-referencias-foco-r2/foco-estudo.mjs',root/'foco-estudo.mjs')
   (r75/'native-scanner.mjs').write_bytes(new.patch((R75/'native-scanner.mjs').read_bytes()))
   shutil.copy2(HERE/'kit-e972-native-fixture.mjs',root/'fixture.mjs')
   # Fixture-generated local plan only; never copy a real local plan.
   shutil.copy2(HERE/'kit-e972-focus-fixture.mjs',root/'foco-estudo-local.mjs')
   subprocess.run(['node','--check',str(r75/'native-scanner.mjs')],check=True)
   subprocess.run(['node','--test',str(root/'fixture.mjs')],check=True)
if __name__=='__main__':unittest.main()
