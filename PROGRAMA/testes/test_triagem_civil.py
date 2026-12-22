import json
from pathlib import Path
import random
import subprocess
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import triagem_civil as tri


TREINO = [('porta-lapis', 'pla'), ('organizador', 'madeira'), ('bandeja', 'papel-cartao')]
RESERVA = [('brinquedo-de-encaixe', 'cortica'), ('caixa-de-pecas', 'petg'),
           ('porta-cartoes', 'cortica'), ('suporte-de-livro', 'petg')]


def amostras(grupos, n, seed, modo):
    r = random.Random(seed)
    for familia, material in grupos:
        for _ in range(n):
            f, e, rug = r.uniform(-.12,.85), r.uniform(.05,.22), r.uniform(0,.26)
            # Dois geradores: desvio no consumo da folga (experimental) e regra nominal (contraprova).
            efetivo = (.32*rug + .08 if modo == 'desvio' else rug)
            y = f + r.gauss(0,e) < efetivo
            yield {'medidas': dict(familia=familia, material=material, folga_mm=f,
                                   incerteza_mm=e,rugosidade_mm=rug),'interferiu': y}


def relatorio():
    treino = list(amostras(TREINO, 200, 61, 'desvio'))
    modelo = tri.ajustar(treino)
    saida = {'treino': len(treino), 'grupos_treino': TREINO, 'grupos_reserva': RESERVA,
             'modelo': modelo}
    for modo, seed in [('desvio', 83), ('nominal', 107)]:
        forcas = {'deterministico': [], 'experimental_com_abstencao': []}
        absteve = 0
        pares = list(amostras(RESERVA, 100, seed, modo))
        for item in pares:
            t = tri.triagem(item['medidas'], modelo)
            absteve += 'abstencao' in t
            for chave, k in [('deterministico','referencia'),('experimental_com_abstencao','prioridade')]:
                forcas[chave].append((t[k], item['interferiu']))
        med = {}
        for nome, eventos in forcas.items():
            med[nome] = dict(brier=sum((p-y)**2 for p,y in eventos)/len(eventos),
                             recall_25pct=sum(y for _,y in sorted(eventos, key=lambda e:-e[0])[:100])/sum(y for _,y in eventos))
        saida[modo] = dict(n=len(pares), positivos=sum(x['interferiu'] for x in pares), abstencoes=absteve, resultados=med)
    return saida


class Teste(unittest.TestCase):
    def setUp(self):
        self.observacoes = list(amostras(TREINO, 35, 61, 'desvio'))
        self.modelo = tri.ajustar(self.observacoes)
        self.medidas = dict(familia='porta-cartoes', material='cortica',
                            folga_mm=.2, incerteza_mm=.1, rugosidade_mm=.15)

    def test_cli_reais(self):
        entrada = Path(tri.__file__)
        with tempfile.TemporaryDirectory() as pasta:
            p = Path(pasta)
            def salvar(nome, valor):
                arq = p / nome
                arq.write_text(json.dumps(valor))
                return str(arq)
            observacoes = salvar('avaliacoes.json', self.observacoes)
            medidas = salvar('medidas.json', self.medidas)
            def cli(*params):
                return json.loads(subprocess.check_output([sys.executable,str(entrada),*params]))
            mf = salvar('modelo.json', cli('ajustar', observacoes))
            self.assertEqual(cli('triagem', medidas)['metodo'], 'deterministico')
            self.assertEqual(cli('triagem', medidas, '--modelo-experimental', mf)['metodo'], 'ajuste_experimental')
            self.assertEqual(cli('triagem', medidas), cli('triagem', medidas))

    def test_nominal_preservada(self):
        r = tri.triagem(dict(self.medidas, folga_mm=-.01), self.modelo)
        self.assertEqual(r['prioridade'], r['referencia'])
        self.assertTrue(r['interferencia_nominal'])
        self.assertEqual(r['abstencao'], 'interferencia_nominal')

    def test_extrapolacao(self):
        r = tri.triagem(dict(self.medidas, folga_mm=5), self.modelo)
        self.assertEqual(r['abstencao'], 'fora_da_faixa_observada')

    def test_limites(self):
        for corrupto in (dict(self.medidas, familia='motor'), dict(self.medidas, malha='externa'),
                         dict(self.medidas, folga_mm=float('nan')), dict(self.medidas, incerteza_mm=0)):
            with self.assertRaises(ValueError):
                tri.triagem(corrupto)

    def test_pacote_minimo(self):
        p = str(tri.pacote_gep(self.medidas, True))
        self.assertIn('interferencia_confirmada', p)
        self.assertNotIn('folga_mm', p)
        self.assertNotIn('0.15', p)

    def test_amostras_separadas(self):
        for i in [0, 1]:
            self.assertFalse({x[i] for x in TREINO} & {x[i] for x in RESERVA})

    def test_modelo_corrompido(self):
        self.assertEqual(tri.triagem(self.medidas, dict(self.modelo, coeficientes=[0,1,float('nan')]))['abstencao'],
                         'modelo_incompativel')

    def test_rotulo_ausente(self):
        with self.assertRaises(ValueError):
            tri.ajustar([dict(self.observacoes[0], interferiu=0)]*40)


if __name__ == '__main__':
    if sys.argv[1:] == ['--benchmark']:
        print(json.dumps(relatorio(), indent=2))
    else:
        unittest.main()
