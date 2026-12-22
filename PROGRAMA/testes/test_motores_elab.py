import math
import sys
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'nucleo'))
from nucleo_app import motor

FONTE = {'nome': 'V1', 'tipo': 'fonte', 'nos': ['1', '0'], 'valor': 5}


def peca(nome, tipo, a, b, **k):
    return dict(nome=nome, tipo=tipo, nos=[a, b], **k)


class MotoresELab(unittest.TestCase):
    def tempo(self, pecas, t, passos=400):
        r = motor('kirchhoff').executar({'pecas': [FONTE] + pecas, 'modo': 'tempo', 'tempo_s': t, 'passos': passos})
        self.assertNotIn('erro', r)
        return r

    def test_divisor(self):
        r = motor('kirchhoff').executar({'pecas': [FONTE, peca('R1', 'resistor', '1', '2', valor=1000), peca('R2', 'resistor', '2', '0', valor=1000)]})
        self.assertAlmostEqual(r['tensoes_v']['2'], 2.5, places=3)

    def test_capacitor_nao_passa_da_fonte(self):
        r = self.tempo([peca('D1', 'diodo', '1', '2', modelo='1N5819'), peca('C1', 'capacitor', '2', '0', valor=1e-5),
                        peca('R1', 'resistor', '2', '0', valor=100)], 5e-3)
        self.assertLessEqual(r['minimo_e_maximo']['2'][1], 5.0)

    def test_carga_rc_igual_a_formula(self):
        r = self.tempo([peca('R1', 'resistor', '1', '2', valor=1000), peca('C1', 'capacitor', '2', '0', valor=1e-6)], 5e-3)
        self.assertLess(max(abs(v['2'] - 5 * (1 - math.exp(-t / 1e-3))) for t, v in r['curva']), 1e-3)


if __name__ == '__main__':
    unittest.main()
