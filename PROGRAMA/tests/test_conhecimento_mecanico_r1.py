"""Standalone candidate tests. ML dependency optional and never loaded by graph tests."""
import sys, unittest, math
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"nucleo"))
from conhecimento_mecanico_r1 import *
from grafo_aprendizado import GrafoAprendizado
class ConhecimentoTests(unittest.TestCase):
 def setUp(self): self.g=GrafoAprendizado(":memory:","ROBOFICINA","teste_estudo")
 def tearDown(self): self.g.fechar()
 def test_catalogo(self):
  self.assertEqual(len(consultar()),26)
  self.assertEqual(consultar("cilindrica")["dof"],2)
  self.assertEqual(consultar("planetario")["classe"],"hipotese_engenharia")
 def test_grafo_idempotente(self):
  semear(self.g); a=self.g.estatisticas(); semear(self.g); self.assertEqual(a,self.g.estatisticas())
  self.assertEqual(a["eventos"],97)
 def test_exemplo(self):
  m=modelo_3d(30,20,0,math.pi/2)
  self.assertAlmostEqual(m["juntas"][-1][0],30)
  self.assertAlmostEqual(m["juntas"][-1][1],20)
 def test_figura_a_modelo(self):
  fake={k:{"documento_sha256":k,"paginas":[{"render_sha256":"fixture"+str(i)} for i in range(200)]} for k in ["MIT","UFPR","ULiege"]}
  semear(self.g);ligar_figuras(self.g,fake)
  e=self.g.arestas("figura:ULiege:169:5.7.1")
  self.assertEqual(e[0]["destino"],"peca:eixo e dois elos")
  self.assertTrue(any(x["destino"]=="estudo:revoluta" for x in self.g.arestas(e[0]["destino"])))
  self.assertTrue(any(x["destino"]=="formula:theta" for x in self.g.arestas("estudo:revoluta")))
  self.assertTrue(any(x["destino"]=="simulacao:2R-FK" for x in self.g.arestas("formula:theta")))
  self.assertTrue(any(x["destino"]=="modelo:2R-esqueleto" for x in self.g.arestas("simulacao:2R-FK")))
 def test_treino_nativo(self):
  self.assertEqual(treino_grafo(self.g),360)
  r=avaliar_grafo(self.g); self.assertEqual(r["holdout"],100)
  self.assertLessEqual(r["grafo_sucessos"],r["ratio6_constante"])
 def test_torque(self):
  self.assertTrue(torque_ok(.5,4,.8,1.6))
  self.assertFalse(torque_ok(.5,4,.8,1.7))
if __name__=="__main__":unittest.main()
