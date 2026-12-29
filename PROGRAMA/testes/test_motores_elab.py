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


class MotoresDeDesenho(unittest.TestCase):
    """PRANCHETA, AFERIDOR, ENGRENAR, BIELA e CAME (tela Desenho e mecânica)."""
    CUBO = {'vertices': [[x, y, z] for x in (0, 40) for y in (0, 20) for z in (0, 10)],
            'faces': [[0, 1, 3], [0, 3, 2], [4, 6, 7], [4, 7, 5], [0, 4, 5], [0, 5, 1], [2, 3, 7], [2, 7, 6], [0, 2, 6], [0, 6, 4], [1, 5, 7], [1, 7, 3]]}

    def roda(self, nome, entrada, **p):
        r = motor(nome).executar(entrada, p)
        self.assertNotIn('erro', r)
        return r

    def test_desenho_com_medidas_e_corte(self):
        r = self.roda('prancheta', {'malha': self.CUBO, 'corte_em': 20})
        self.assertEqual(r['medidas_mm'], [40, 20, 10])
        self.assertAlmostEqual(r['corte']['area_mm2'], 200, places=1)
        self.assertIn('<svg', r['svg']); self.assertIn('ENTITIES', r['dxf'])

    def test_replica_errada_aparece(self):
        certa = [[255 if 10 <= x < 90 and 20 <= y < 60 else 0 for x in range(100)] for y in range(80)]
        falta = [[255 if (10 <= x < 90 and 20 <= y < 60) or (70 <= x < 90 and 8 <= y < 20) else 0 for x in range(100)] for y in range(80)]
        peca = [{'nome': 'caixa', **self.CUBO}]
        self.assertTrue(self.roda('aferidor', {'silhueta': certa, 'pecas': peca})['aprovado'])
        r = self.roda('aferidor', {'silhueta': falta, 'pecas': peca})
        self.assertFalse(r['aprovado']); self.assertTrue(r['erros'])

    def test_engrenagens(self):
        r = self.roda('engrenar', {'modulo': 1, 'dentes_motor': 14, 'dentes_movida': 42}, folga_mm=0.15)
        self.assertEqual(r['reducao'], 3); self.assertTrue(r['aprovada']); self.assertEqual(len(r['pecas']), 2)

    def test_came_e_quatro_barras(self):
        self.assertTrue(self.roda('came', {'trechos': [{'graus': 180, 'ate_mm': 8}, {'graus': 180, 'ate_mm': 0}]})['aprovado'])
        self.assertLess(self.roda('biela', {'posicoes': [[0, 0, 0], [8, 2, 17], [28, 29, 73]], 'pinos': [[0, 0], [28, 15]]})['erro_mm'], 0.01)

    def test_entrada_ruim_vira_mensagem(self):
        for n in ('prancheta', 'aferidor', 'engrenar', 'biela', 'came'):
            self.assertIn('erro', motor(n).executar({}, {}))


if __name__ == '__main__':
    unittest.main()
