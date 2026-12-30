import math,unittest,sys,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"nucleo"))
import conhecimento_mecanico_r3 as r3
from grafo_aprendizado import GrafoAprendizado
class TestR54(unittest.TestCase):
 def test_todos(self):
  self.assertEqual(len(r3.EXTRA),11)
  for k in r3.EXTRA:
   a=r3.cartao(k);json.dumps(a);self.assertEqual(a["teste"]["estado"],"aprovado_matematico")
 def test_planetario(self):
  r=r3.simular("planetario");self.assertAlmostEqual(r["valores"]["reducao"],4.333333333333)
  with self.assertRaises(ValueError):r3.simular("planetario",{"zr":61})
 def test_cicloidal(self):self.assertAlmostEqual(r3.simular("cicloidal")["valores"]["saida_rpm"],-120/19)
 def test_harmonico(self):self.assertEqual(r3.simular("harmonico")["valores"]["reducao"],50)
 def test_cabos(self):self.assertEqual(r3.simular("tendao")["valores"]["torque_Nm"],.12)
 def test_diferencial(self):self.assertEqual(r3.simular("diferencial")["valores"]["residuo_recomposicao"],0)
 def test_rolamento(self):self.assertEqual(r3.simular("rolamento")["valores"]["L10_milhao_rev"],125)
 def test_medicao(self):self.assertEqual(r3.simular("medicao",{"medido":.9})["estado"],"reprovado")
 def test_grafo(self):
  g=GrafoAprendizado(":memory:","ROBOFICINA","test")
  a=r3.integrar_candidato(g);self.assertEqual(a,r3.integrar_candidato(g));self.assertGreater(a["arestas"],55);g.fechar()
 def test_fallback(self):self.assertEqual(r3.executar({"operacao":"consulta","id":"revoluta"})["schema"],"roboficina.conhecimento-mecanico/2")
if __name__=="__main__":unittest.main()
