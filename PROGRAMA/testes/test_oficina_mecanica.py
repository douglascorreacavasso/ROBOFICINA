"""Oficina mecânica: o corretor acha e conserta sozinho. Uso: python testes/test_oficina_mecanica.py (precisa de scipy, manifold3d e scikit-image)"""
import base64, os, sys, unittest
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); sys.path[:0] = [os.path.join(RAIZ, 'oficina_mecanica'), os.path.join(RAIZ, 'nucleo', 'motores')]
import numpy as np, manifold3d as m3
import corrigir as C, paquimetro
M = m3.Manifold
def peca(ip, nome, s, categoria='casca', junta=None, imprimivel=True, **k):
    me = s.to_mesh(); v = np.asarray(me.vert_properties)[:, :3].astype('<f4'); f = np.asarray(me.tri_verts).astype('<u4'); e = lambda a: base64.b64encode(a.tobytes()).decode()
    return dict(ip=ip, passo=1, nome=nome, categoria=categoria, classe=None, conjunto=None, imprimivel=imprimivel, junta=junta, v=e(v), f=e(f), malhas=[dict(i=0, nv=len(v), nf=len(f), inv=np.eye(4).ravel().tolist(), neg=False)], **k)
def cubo(x, y, z, t): return M.cube((x, y, z), True).translate(t)
def braco(**k): return dict(juntas=[dict(nome='braco', ponto=[0, 0, 0], eixo=[1, 0, 0], min=-30, max=30, pai=None, roda=False, rotulo='braço')], pecas=[peca(0, 'Corpo', cubo(40, 40, 40, (0, 0, 0))), peca(1, 'Braço', cubo(8, 10, 30, (23, 0, -8)), junta='braco')], ignorar=[], **k)
class TOficina(unittest.TestCase):
    def test_braco_sem_eixo(self):
        r = C.corrigir(braco()); self.assertFalse(r['antes']['aprovado']); self.assertTrue(r['depois']['aprovado'], r['depois']['problemas']); self.assertEqual(len(r['eixos']), 1)
    def test_peca_dentro_de_outra(self):
        d = dict(juntas=[], ignorar=[], pecas=[peca(0, 'Casca', cubo(60, 60, 60, (0, 0, 0))), peca(1, 'Placa principal', cubo(30, 20, 2, (0, 0, 0)), 'eletronica', imprimivel=False), peca(2, 'Bateria LiPo', cubo(30, 20, 8, (0, 0, 3)), 'bateria', imprimivel=False)])
        r = C.corrigir(d); self.assertGreaterEqual(r['antes']['total']['atravessa'], 3); self.assertTrue(r['depois']['aprovado'], r['depois']['problemas']); self.assertTrue(r['mudancas'])
    def test_nao_mente(self):   # engrenagens com os eixos perto demais: cavar o metal não vale como conserto calado
        d = dict(juntas=[], ignorar=[], pecas=[peca(0, 'Engrenagem A', M.cylinder(5, 12, 12, 48), 'engrenagem', imprimivel=False), peca(1, 'Engrenagem B', M.cylinder(5, 12, 12, 48).translate((10, 0, 0)), 'mecanica', imprimivel=False)])
        r = C.corrigir(d); self.assertTrue(r['avisos'])
    def test_motor_virado(self):   # servo com o eixo para cima numa junta que gira de lado: o programa vira o motor
        d = dict(juntas=[dict(nome='braco', ponto=[20, 0, 0], eixo=[1, 0, 0], min=-30, max=30, pai=None, roda=False, rotulo='braço')], ignorar=[], pecas=[peca(0, 'Braço', cubo(8, 40, 12, (34, 0, 0)), junta='braco')])
        q = peca(1, 'Servo do braço', cubo(12, 20, 12, (20, 0, 0)), 'motor', imprimivel=False); e = peca(1, 'x', M.cylinder(6, 2, 2, 32).rotate((-90, 0, 0)).translate((20, 9, 0)))
        junta = lambda k, t: base64.b64encode(np.concatenate([np.frombuffer(base64.b64decode(x[k]), t) + (len(base64.b64decode(q['v'])) // 12 if k == 'f' and x is e else 0) for x in (q, e)]).astype(t).tobytes()).decode()
        q['v'], q['f'], q['malhas'] = junta('v', '<f4'), junta('f', '<u4'), [q['malhas'][0], dict(e['malhas'][0], i=1)]; d['pecas'].append(q); P, J, op, rel = C.le(d); C.alinha_motores(P, J, op, rel); s = P[1]['ms'][1]; (a, b, c), (x, y, z) = C.cx(s)
        self.assertEqual([r['o'] for r in rel], ['virou o motor para a junta']); self.assertAlmostEqual(b + y, 0, 2); self.assertAlmostEqual(c + z, 0, 2); self.assertGreater(x, 25)
    def test_fios_de_projeto_proprio(self):   # placa com nome fora do catálogo também comanda
        import fiacao
        d = dict(juntas=[], ignorar=[], pecas=[peca(0, 'Casca', cubo(60, 60, 60, (0, 0, 0)) - cubo(54, 54, 54, (0, 0, 0))), peca(1, 'XIAO ESP32-S3', cubo(21, 18, 2, (-10, 0, 0)), 'eletronica', imprimivel=False), peca(2, 'Servo do braço', cubo(12, 20, 12, (15, 0, 0)), 'motor', imprimivel=False)])
        r = fiacao.fiar(d); self.assertEqual([(l['de'], l['para']) for l in r['ligacoes']], [('XIAO ESP32-S3', 'Servo do braço')])
    def test_nome_do_motor(self):   # motor dos braços não vira motor da cabeça
        self.assertFalse(C.combina(dict(nome='Motor dos braços'), dict(nome='cabeca', rotulo='giro da cabeça'))); self.assertTrue(C.combina(dict(nome='Servo do quadril 1'), dict(nome='coxa_1', rotulo='perna: levanta')))
    def test_malha_aberta_nao_inventa_batida(self):   # fio de malha aberta: o que os dois ocupam nunca passa da caixa de cada um
        import p_solido as S
        a = C.tri(cubo(4, 4, 4, (0, 0, 0))); a = a[a[:, :, 2].min(1) < 1.9]; r = S.comum(S.Tri(a), S.Tri(C.tri(cubo(4, 4, 40, (0, 0, 21)))), .4); self.assertTrue(r is None or r[2][2] <= 2.01, r)
    def test_torno(self):
        s = cubo(4, 20, 6, (0, 0, 0)); j = dict(ponto=[0, 0, 0], eixo=[1, 0, 0]); t = C.torneado([s], j, .15); g = C.soma([s.transform(C.giro(j, a)) for a in range(0, 180, 15)]); self.assertLess((g - t).volume(), .5); self.assertLess(t.volume(), 1.35 * np.pi * (10 ** 2 + 3 ** 2) * 4)
    def test_malha_furada(self):
        me = M.cube((10, 10, 10)).to_mesh(); v = np.asarray(me.vert_properties)[:, :3]; f = np.asarray(me.tri_verts).astype(int)[1:]; self.assertIsNone(C.solido(v, f)); self.assertAlmostEqual(C.tapa(v, f).volume(), 1000, delta=1)
    def test_paquimetro(self):
        r = paquimetro.calcular(dict(pecas=[dict(nome='Servo SG90', medidas_mm=[12, 23, 29]), dict(nome='Motor N20', medidas_mm=[27, 9, 7.5])]), {}); self.assertEqual([p['certo'] for p in r['pecas']], [True, False])
if __name__ == '__main__': unittest.main()
