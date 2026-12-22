import sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'nucleo'))
from nucleo_app import Programa


class GepFalso:
    ok = True

    def __init__(self): self.pedidos = []

    def pedir(self, d):
        self.pedidos.append(d['acao'])
        return {'episodio': 'gep-1'} if d['acao'] == 'episodio' else {'feito': True}


def episodio(ctx, acao):
    return {'acao': 'episodio', 'nos': [{'nome': 'ctx_' + ctx}, {'nome': 'acao_' + acao}]}


class GrafoTest(unittest.TestCase):
    def test_sem_gep_aprende_reabre_e_exporta(self):
        with tempfile.TemporaryDirectory() as d:
            p = Programa('roboficina', 'Teste', d, 0)
            p.gep.fila.put((None, None)); p.gep.join(5); p.gep.ok = False
            for acao, nota in (('danca', 1), ('danca', 1), ('grito', 0), ('pisca', .5)):
                ep = p.api('/api/gep', episodio('feliz', acao))['episodio']
                p.api('/api/gep', {'acao': 'feedback', 'episodio': ep, 'nota': nota})
            q = Programa('roboficina', 'Teste', d, 0)
            q.gep.fila.put((None, None)); q.gep.join(5); q.gep.ok = False
            pesos = {a['para']: a['peso'] for a in q.api('/api/gep', {'acao': 'pesos', 'prefixo': 'ctx_'})}
            self.assertAlmostEqual(pesos['roboficina:acao_danca'], .7)
            self.assertAlmostEqual(pesos['roboficina:acao_grito'], .4)
            self.assertNotIn('roboficina:acao_pisca', pesos)
            self.assertEqual(q.local.uso.sugerir('ctx_feliz')[0]['acao'], 'acao_danca')
            e = q.api('/api/gep', {'acao': 'exportar_mnemos'})['eventos']
            self.assertEqual([x['y'] for x in e], [True, True, False])
            self.assertEqual({'project','task','schema_id','x','y','event_id','source'} - set(e[0]), set())
            with self.assertRaises(ValueError): q.api('/api/gep', {'acao': 'inventada'})

    def test_com_gep_guarda_copia_local(self):
        with tempfile.TemporaryDirectory() as d:
            p = Programa('roboficina', 'Teste', d, 0)
            p.gep.fila.put((None, None)); p.gep.join(5); p.gep = GepFalso()
            ep = p.api('/api/gep', episodio('triste', 'abraco'))['episodio']
            p.api('/api/gep', {'acao': 'feedback', 'episodio': ep, 'nota': 1})
            self.assertEqual(p.gep.pedidos, ['episodio', 'feedback'])
            self.assertEqual(p.local.uso.sugerir('ctx_triste')[0]['acao'], 'acao_abraco')


if __name__ == '__main__': unittest.main()
