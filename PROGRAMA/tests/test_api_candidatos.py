"""HTTP nativo com servidor efêmero e sem construtor/GEP; jamais abre base ativa."""
import json, pathlib, sys, threading, unittest, urllib.request
ROOT=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from nucleo.nucleo_app import Programa

class ApiCandidatos(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        # Exatamente o handler do produto, mas sem a inicialização que abre bancos.
        p=Programa.__new__(Programa); p.pasta=str(ROOT); p.porta=0
        cls.p=p; cls.s=p.criar_servidor()
        cls.t=threading.Thread(target=cls.s.serve_forever,daemon=True);cls.t.start()
        cls.base="http://127.0.0.1:"+str(cls.s.server_address[1])
    @classmethod
    def tearDownClass(cls):
        cls.s.shutdown(); cls.s.server_close(); cls.t.join(2)
    def post(self,acao,entrada):
        req=urllib.request.Request(self.base+"/api/oficina/"+acao,json.dumps({"entrada":entrada}).encode(),{"Content-Type":"application/json"})
        with urllib.request.urlopen(req,timeout=10) as r:
            self.assertEqual(r.status,200)
            return json.loads(r.read())
    def test_cad(self):
        for perfil in ("aspirador","humanoide","mao","inseto"):
            r=self.post("mecanismos",{"perfil":perfil})
            self.assertEqual(r["perfil"],perfil); self.assertFalse(r["fabricacao_liberada"])
    def test_catalogo(self):
        r=self.post("biomecanica",{"operacao":"catalogo"})
        self.assertIn("aspirador",r["dados"]["perfis"])
    def test_conhecimento(self):
        r=self.post("conhecimento",{"operacao":"simular","id":"planetario"})
        self.assertIn(r["schema"],("roboficina.conhecimento-mecanico/3","roboficina.conhecimento-mecanico/2"))
    def test_replanejamento(self):
        r=self.post("replanejamento",{"desafio":{"schema":"roboficina.desafio-mecanico/1","id":"fixture-2r"},"modelo":{"perfil":"cao","eixos_das_pernas":{k:[[0,1,0],[0,1,0]] for k in ("AE","AD","PE","PD")}}})
        self.assertEqual(r["estado"],"bloqueado_topologia")
    def test_grafo_privado(self):
        r=self.post("grafo_estudos",{"revisao":"R54-integral","id":"reta"})
        self.assertIn(r["estado"],("cadeia_completa","indisponivel","aguardar_checkpoint"))
        if r["estado"]=="cadeia_completa":
            self.assertFalse(r["grafo_alterado"])
            self.assertEqual(len(r["cadeia"]),6)
        neg=self.post("grafo_estudos",{"revisao":"../../dados","id":"reta"})
        self.assertEqual(neg["estado"],"bloqueado")
    def test_circuito(self):
        r=self.post("circuito",{"perfil":"aspirador","consultar_cain":True})
        self.assertIn(r["cain"]["estado"],("proposta_reproduzida","indisponivel"))
        self.assertEqual(len(r["fabrica_contratos"]),4)
        self.assertFalse(r["autoriza_execucao"])
        self.assertTrue(all(x["estado"]=="aguardando_contrato_externo" for x in r["fabrica_contratos"]))
if __name__=="__main__": unittest.main(verbosity=2)
