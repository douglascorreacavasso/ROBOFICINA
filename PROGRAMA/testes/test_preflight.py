import tempfile
import unittest
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from preflight import ARQUIVOS, diagnosticar

class PreflightTest(unittest.TestCase):
    def test_ausente(self):
        with tempfile.TemporaryDirectory() as d:
            self.assertFalse(diagnosticar(Path(d) / 'PROGRAMA', {})['ok'])
    def test_parcial(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d)
            (p / 'nucleo_app.py').touch()
            r = diagnosticar(p / 'PROGRAMA', {'ROBOFICINA_NUCLEO': d})
            self.assertFalse(r['ok'])
            self.assertIn('web/pecas.js', r['tentativas'][0]['faltantes'])
    def test_embutido_e_explicito(self):
        with tempfile.TemporaryDirectory() as d:
            base = Path(d) / 'PROGRAMA'
            nucleo = base / 'nucleo'
            for f in ARQUIVOS:
                p = nucleo / f
                p.parent.mkdir(parents=True, exist_ok=True)
                p.touch()
            self.assertTrue(diagnosticar(base, {})['ok'])
            self.assertTrue(diagnosticar(base, {'ROBOFICINA_NUCLEO': str(nucleo)})['ok'])
            self.assertFalse(diagnosticar(base, {'ROBOFICINA_NUCLEO': str(base / 'invalido')})['ok'])
    def test_legado(self):
        with tempfile.TemporaryDirectory() as d:
            base = Path(d) / 'ROBOFICINA' / 'PROGRAMA'
            nucleo = Path(d) / '_COMUM' / '_NUCLEO_ROBOS'
            for f in ARQUIVOS:
                p = nucleo / f
                p.parent.mkdir(parents=True, exist_ok=True)
                p.touch()
            self.assertEqual(diagnosticar(base, {})['nucleo'], str(nucleo))

if __name__ == '__main__':
    unittest.main()
