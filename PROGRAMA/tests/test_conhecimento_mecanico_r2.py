import math,sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"nucleo"))
from conhecimento_mecanico_r2 import *
from grafo_aprendizado import GrafoAprendizado
class TestR53(unittest.TestCase):
 def setUp(self):
  self.g=GrafoAprendizado(":memory:","ROBOFICINA","r53")
  self.ix={k:{"documento_sha256":k,"paginas":[{"render_sha256":str(i)} for i in range(247)]} for k in FONTES}
 def tearDown(self):self.g.fechar()
 def test_catalogo(self):
  self.assertEqual(len(catalogo()),22);self.assertEqual(len(FIGURAS),62)
  self.assertEqual(executar({"operacao":"consulta","id":"NAO"})["estado"],"desconhecido")
 def test_3d_finite(self):
  for r in catalogo():
   c=executar({"operacao":"consulta","id":r["id"]})["cadeia"]
   json.dumps(c)
   if c["modelo_3d"]:
    m=c["modelo_3d"]
    self.assertTrue(all(math.isfinite(v) for p in m["vertices"] for v in p))
    self.assertTrue(all(0<=i<len(m["vertices"]) for e in m["arestas"] for i in e))
 def test_R(self):self.assertAlmostEqual(simular("R",{"L":20,"q":math.pi/2})["modelo"]["vertices"][1][1],20)
 def test_P_negative(self):self.assertEqual(simular("P",{"d":31})["estado"],"reprovado")
 def test_H(self):self.assertAlmostEqual(simular("H",{"q":2*math.pi,"passo":8})["valores"]["d"],8)
 def test_fourbar_singularity(self):self.assertEqual(simular("4R",{"q":0})["estado"],"reprovado")
 def test_fivebar_failure(self):self.assertEqual(simular("5R",{"base":100})["estado"],"reprovado")
 def test_gear(self):self.assertAlmostEqual(simular("GEAR")["valores"]["razao_saida_entrada"],-.5)
 def test_internal(self):self.assertAlmostEqual(simular("INT")["valores"]["razao_saida_entrada"],.5)
 def test_gear_invalid(self):
  with self.assertRaises(ValueError):simular("GEAR",{"z1":20.1})
 def test_fit_reject(self):self.assertEqual(simular("FIT",{"abertura":20,"componente":20.1})["estado"],"reprovado")
 def test_torque_reject(self):self.assertEqual(simular("TORQUE",{"carga":50})["estado"],"reprovado")
 def test_stewart(self):self.assertEqual(simular("STEWART")["estado"],"parcial")
 def test_chain(self):
  a=integrar_candidato(self.g,self.ix);self.assertEqual(a,integrar_candidato(self.g,self.ix))
  self.assertEqual(sum(consultar_grafo(self.g,r["id"])["estado"]=="cadeia_completa" for r in catalogo()),17)
  self.assertEqual(consultar_grafo(self.g,"conica")["estado"],"parcial")
 def test_input(self):
  for p in [{"L":float("nan")},{"desconhecido":1},{"L":-1}]:
   with self.assertRaises(ValueError):simular("R",p)
if __name__=="__main__":unittest.main()
