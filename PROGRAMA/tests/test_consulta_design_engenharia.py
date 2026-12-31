import hashlib,json,sys,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from nucleo.grafo_aprendizado import GrafoAprendizado
from oficina_mecanica.consulta_design_engenharia import consultar
from oficina_mecanica import servico
class TestDesignConsulta(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.path=Path(self.tmp.name)/"fixture.sqlite"
  g=GrafoAprendizado(self.path,"ROBOFICINA","teste")
  ctx={"nao_e_rotulo_ml":True,"nao_e_preferencia_usuario":True}
  g.registrar("design:engenharia:indice","contem_regra","design:engenharia:regra:torque",True,contexto={**ctx,"descricao":"Carga real requer prova"})
  g.registrar("design:fonte:hash","evidencia_ou_lacuna","design:engenharia:regra:torque",True,contexto={**ctx,"hash":"fixture","tabelas":{"BOM":1},"alertas":[{"estado":"pendente"}]})
  g.registrar("design:fonte:invalida","evidencia_ou_lacuna","design:engenharia:regra:torque",True,contexto={"hash":"excluir"})
  g.fechar()
  self.before=hashlib.sha256(self.path.read_bytes()).hexdigest()
 def tearDown(self):self.tmp.cleanup()
 def test_read_only(self):
  r=consultar(self.path,{"id":"torque"},"fixture")
  self.assertEqual(r["estado"],"consultado");self.assertFalse(r["aplicacao_automatica"])
  self.assertEqual(r["regras"][0]["referencias_total"],1);self.assertEqual(len(r["regras"][0]["alertas"]),1)
  self.assertEqual(hashlib.sha256(self.path.read_bytes()).hexdigest(),self.before)
 def test_input(self):
  for d in [{"id":"../invalid"},{"db":"path"},{"limite":0},{"operacao":"outro"}]:
   self.assertEqual(consultar(self.path,d,"fixture")["estado"],"bloqueado")
 def test_ausente(self):
  self.assertEqual(consultar(self.path,{"id":"sem_dados"},"fixture")["estado"],"ausente")
 def test_wal(self):
  Path(str(self.path)+"-wal").touch()
  self.assertEqual(consultar(self.path,{},"fixture")["estado"],"aguardar_checkpoint")
 def test_rota_nativa(self):
  with patch("oficina_mecanica.consulta_design_engenharia.executar",lambda d:consultar(self.path,d,"fixture")):
   r=servico.atender(None,"grafo_estudos",{"entrada":{"operacao":"design_conhecimento","id":"torque"}})
   self.assertEqual(r["estado"],"consultado");self.assertFalse(r["grafo_alterado"])
if __name__=="__main__":unittest.main()
