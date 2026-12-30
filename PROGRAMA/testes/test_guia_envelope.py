import sys, pathlib, unittest
import numpy as np
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'oficina_mecanica'))
from guia_envelope import envelope_local, verifica_promocao, verifica_malha_guia
def cilindro(r,h=10,desloc=(0,0,0)):
    t=np.linspace(0,2*np.pi,96,endpoint=False)
    return dict(V=np.array([[z,r*np.cos(a),r*np.sin(a)] for z in (-h/2,0,h/2) for a in t])+desloc)
class Guia(unittest.TestCase):
    def test_membro_longo_nao_define_raio(self):
        j=dict(ponto=[0,0,0],eixo=[1,0,0])
        # cotovelo de raio 8.6 e canhão/ombro distantes que induziam aro 45 mm
        v=envelope_local(j, ([cilindro(8.6),cilindro(45,desloc=(0,60,0))], [cilindro(8.6),cilindro(45,desloc=(0,-65,0))]))
        self.assertAlmostEqual(v[0],6.6,places=5)
        self.assertLessEqual(2*(v[0]+2),17.2+1e-6)
    def test_grande_quando_junta_realmente_grande(self):
        j=dict(ponto=[0,0,0],eixo=[1,0,0])
        v=envelope_local(j,([cilindro(35)],[cilindro(36)]))
        self.assertAlmostEqual(v[0],33,places=5)
    def test_nao_inventa_sem_apoio(self):
        j=dict(ponto=[0,0,0],eixo=[1,0,0])
        self.assertIsNone(envelope_local(j,([cilindro(8.6)],[])))
        self.assertIsNone(envelope_local(j,([cilindro(8.6,desloc=(90,0,0))],[cilindro(8.6)])))
    def test_guia_fina_sem_espaco(self):
        self.assertIsNone(envelope_local(dict(ponto=[0,0,0],eixo=[1,0,0]),([cilindro(8,h=2)],[cilindro(8,h=2)])))
    def test_nao_promove_regressao_por_classe(self):
        r={'antes':{'total':{'atrito':10,'solta':0}},'depois':{'total':{'atrito':0,'solta':1}}}
        self.assertFalse(verifica_promocao(r)[0])
        r['depois']['total']['solta']=0
        self.assertTrue(verifica_promocao(r)[0])
    def test_fixa_nao_pode_deformar_guia(self):
        v=cilindro(8.6)['V']
        self.assertTrue(verifica_malha_guia(v,[0,0,0],[1,0,0],8.6,-5,5))
        self.assertFalse(verifica_malha_guia(np.r_[v,[[0,45,0]]],[0,0,0],[1,0,0],8.6,-5,5))
        self.assertFalse(verifica_promocao({'antes':{'total':{'solta':1}},'depois':{'total':{'solta':0}},'guia_verificacao':{'reprovada':True}})[0])
    def test_relatorio_ausente(self):
        self.assertFalse(verifica_promocao({})[0])
if __name__=='__main__':unittest.main()
