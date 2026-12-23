"""Testes isolados; artefatos de fixture são bytes inertes, nunca executados."""
import hashlib
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from verificar_atualizacao import verify, VerificationError, SETUP
from gerar_iss_manual import generate

class OfflineTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.setup = self.root / SETUP
        self.setup.write_bytes(b"MZ fixture inerte, sem programa PE")
        self.sha = hashlib.sha256(self.setup.read_bytes()).hexdigest()
        self.commit = "3" * 40
        self.metadata = self.root / "release.json"
        self.meta = {"nome":"ROBOFICINA","versao":"0.2.1","instalador":SETUP,
                     "sha256":self.sha,"bytes":self.setup.stat().st_size,"commit":self.commit}
        self.write_meta()
    def tearDown(self):
        self.tmp.cleanup()
    def write_meta(self):
        self.metadata.write_text(json.dumps(self.meta), encoding="utf-8")
    def run_verify(self, **changes):
        args = dict(installed="0.1.0", target="0.2.1", trusted_sha=self.sha,
                    trusted_commit=self.commit,metadata_path=self.metadata,setup_path=self.setup)
        args.update(changes)
        return verify(**args)
    def test_positive_integrity_only(self):
        result = self.run_verify()
        self.assertEqual(result["status"],"integridade_confere_com_pinos_informados")
        self.assertEqual(result["execucao"],"nenhuma")
        self.assertIn("github.com/douglascorreacavasso/ROBOFICINA/releases/tag/v0.2.1",result["release_oficial"])
    def test_tamper_same_size(self):
        data = self.setup.read_bytes()
        self.setup.write_bytes(data[:-1]+b"!")
        with self.assertRaisesRegex(VerificationError,"divergente"): self.run_verify()
    def test_tamper_with_same_release_hash(self):
        self.setup.write_bytes(b"MZ arquivo alterado totalmente")
        self.meta["sha256"] = hashlib.sha256(self.setup.read_bytes()).hexdigest()
        self.meta["bytes"] = self.setup.stat().st_size
        self.write_meta()
        with self.assertRaisesRegex(VerificationError,"pinos independentes"): self.run_verify()
    def test_missing_pin_fails_closed(self):
        with self.assertRaises(VerificationError): self.run_verify(trusted_sha="")
    def test_commit_pin_wrong(self):
        with self.assertRaises(VerificationError): self.run_verify(trusted_commit="a"*40)
    def test_wrong_product(self):
        self.meta["nome"]="OUTRO"; self.write_meta()
        with self.assertRaises(VerificationError): self.run_verify()
    def test_wrong_version(self):
        self.meta["versao"]="0.2.2"; self.write_meta()
        with self.assertRaises(VerificationError): self.run_verify()
    def test_downgrade(self):
        with self.assertRaises(VerificationError): self.run_verify(installed="0.3.0")
    def test_same_version(self):
        with self.assertRaises(VerificationError): self.run_verify(installed="0.2.1")
    def test_pre_release_not_stable(self):
        with self.assertRaises(VerificationError): self.run_verify(target="0.2.3-beta")
    def test_wrong_filename(self):
        p=self.root/"other.exe"; p.write_bytes(self.setup.read_bytes())
        with self.assertRaises(VerificationError): self.run_verify(setup_path=p)
    def test_wrong_size(self):
        self.meta["bytes"]+=1; self.write_meta()
        with self.assertRaises(VerificationError): self.run_verify()
    def test_wrong_header_even_when_sha_matches(self):
        self.setup.write_bytes(b"not a PE file")
        h=hashlib.sha256(self.setup.read_bytes()).hexdigest()
        self.meta.update(sha256=h,bytes=self.setup.stat().st_size); self.write_meta()
        with self.assertRaises(VerificationError): self.run_verify(trusted_sha=h)
    def test_duplicate_json_key(self):
        self.metadata.write_text('{"nome":"ROBOFICINA","nome":"OUTRO"}')
        with self.assertRaises(VerificationError): self.run_verify()
    def test_symlink(self):
        p=self.root/"real"; self.setup.rename(p); self.setup.symlink_to(p)
        with self.assertRaises(VerificationError): self.run_verify()
    def test_no_subprocess_or_network(self):
        with patch("subprocess.Popen",side_effect=AssertionError("processo inesperado")), patch("socket.socket",side_effect=AssertionError("rede inesperada")):
            self.assertEqual(self.run_verify()["execucao"], "nenhuma")

class SourceTemplateTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.root=Path(self.tmp.name)
        self.d=self.root/"payload"; self.d.mkdir()
        self.out=self.root/"saida"; self.out.mkdir()
        for name,content in {"ROBOFICINA.exe":b"MZ fixture inerte","lancador.cfg":b"fixture","versao.txt":b"0.2.1\n","PROGRAMA/main.py":b"# fixture","PROGRAMA/arte.js":b"// autoral","python/pythonw.exe":b"MZ fixture inerte"}.items():
            f=self.d/name; f.parent.mkdir(exist_ok=True); f.write_bytes(content)
        self.manifest=self.root/"manifest.json"
        self.manifest.write_text(json.dumps({p.relative_to(self.d).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in self.d.rglob("*") if p.is_file()},sort_keys=True))
        self.pinned=hashlib.sha256(self.manifest.read_bytes()).hexdigest()
    def tearDown(self): self.tmp.cleanup()
    def gen(self): return generate(self.d,"0.2.1",self.out,self.manifest,self.pinned)
    def test_source_only_manual(self):
        iss=self.gen()
        for unsafe in ("[Run]","[UninstallRun]","[Code]","Exec(","ExecutionPolicy","Register-ScheduledTask","_atualizador","runhidden","DownloadTemporaryFile"):
            self.assertNotIn(unsafe,iss)
        self.assertIn("PrivilegesRequired=lowest",iss)
        self.assertIn("CloseApplications=no",iss)
        self.assertIn("AppId=DouglasCorreaCavasso.ROBOFICINA",iss)
        self.assertIn("AppUpdatesURL=https://github.com/douglascorreacavasso/ROBOFICINA/releases",iss)
        self.assertEqual(iss.count("Source:"),6)
    def test_old_updater_rejected(self):
        (self.d/"_atualizador").mkdir()
        (self.d/"_atualizador/atualizador.ps1").write_text("# inert fixture")
        with self.assertRaises(VerificationError): self.gen()
    def test_unapproved_script_rejected(self):
        (self.d/"PROGRAMA/autostart.ps1").write_text("# inert fixture")
        with self.assertRaises(VerificationError): self.gen()
    def test_symlink_rejected(self):
        (self.d/"PROGRAMA/link").symlink_to(self.d/"versao.txt")
        with self.assertRaises(VerificationError): self.gen()
    def test_missing_main_rejected(self):
        (self.d/"PROGRAMA/main.py").unlink()
        with self.assertRaises(VerificationError): self.gen()
    def test_wrong_version_rejected(self):
        (self.d/"versao.txt").write_text("0.1.0")
        with self.assertRaises(VerificationError): self.gen()
    def test_output_inside_payload_rejected(self):
        p=self.d/"out"; p.mkdir()
        with self.assertRaises(VerificationError): generate(self.d,"0.2.1",p,self.manifest,self.pinned)
    def test_unknown_top_level_rejected(self):
        (self.d/"outro").mkdir()
        with self.assertRaises(VerificationError): self.gen()
    def test_manifest_changed_rejected(self):
        self.manifest.write_text("{}")
        with self.assertRaises(VerificationError): self.gen()
    def test_manifest_missing_pin_rejected(self):
        with self.assertRaises(VerificationError): generate(self.d,"0.2.1",self.out,self.manifest,"")
    def test_payload_tamper_rejected(self):
        (self.d/"PROGRAMA/main.py").write_text("# alteração")
        with self.assertRaisesRegex(VerificationError,"payload divergente"): self.gen()
    def test_unlisted_payload_rejected(self):
        (self.d/"PROGRAMA/outro.py").write_text("# adicional")
        with self.assertRaisesRegex(VerificationError,"não coincide"): self.gen()
    def test_deterministic(self):
        self.assertEqual(self.gen(),self.gen())
if __name__=="__main__": unittest.main(verbosity=2)
