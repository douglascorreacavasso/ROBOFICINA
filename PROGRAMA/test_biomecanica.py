"""Prova sintética da rota nativa /api/oficina/biomecanica; nenhuma montagem real."""
import math
import unittest
from oficina_mecanica.servico import atender

def consultar(**a):
    return atender(None,"biomecanica",{"entrada":a})

class Biomecanica(unittest.TestCase):
    def test_catalogo(self):
        x=consultar()
        self.assertIn("aspirador",x["dados"]["perfis"])
        self.assertNotEqual(x["dados"]["perfis"]["cao"],x["dados"]["perfis"]["gato"])
        self.assertFalse(x["fabricacao_liberada"])
    def test_cao_gato(self):
        for p in ["cao","gato","quadrupede"]:
            x=consultar(operacao="marcha",perfil=p,amostras=32)
            self.assertGreaterEqual(min(len(q["apoio_planejado"]) for q in x["dados"]["amostras"]),3)
    def test_hexapode(self):
        x=consultar(operacao="marcha",perfil="hexapode",amostras=24,pes_xy_m={"AE":[1,1],"MD":[0,-1],"PE":[-1,1],"AD":[1,-1],"ME":[0,1],"PD":[-1,-1]},com_xy_m=[0,0])
        self.assertTrue(x["dados"]["apoio_estatico_candidato"])
        self.assertEqual(len(x["dados"]["amostras"][6]["apoio_planejado"]),3)
    def test_inseto(self):
        x=consultar(operacao="marcha",perfil="inseto")
        self.assertEqual(len(x["dados"]["fases"]),6)
    def test_bipede(self):
        x=consultar(operacao="marcha",perfil="humanoide",pes_xy_m={"E":[0,0],"D":[0.1,0]},com_xy_m=[0.05,0])
        self.assertFalse(x["dados"]["apoio_estatico_candidato"])
    def test_centro_fora(self):
        x=consultar(operacao="marcha",perfil="hexapode",pes_xy_m={"AE":[1,1],"MD":[0,-1],"PE":[-1,1],"AD":[1,-1],"ME":[0,1],"PD":[-1,-1]},com_xy_m=[5,5])
        self.assertFalse(x["dados"]["apoio_estatico_candidato"])
    def test_braco_ik_fk(self):
        x=consultar(operacao="cinematica",perfil="braco",elos_m=[0.1,0.1],alvo_m=[0.1,0.1],limites_rad=[[-3.14,3.14],[-3.14,3.14]])
        self.assertTrue(x["dados"]["alcancavel"])
        self.assertEqual(len(x["dados"]["solucoes_ik"]),2)
        self.assertLess(max(v["residuo_m"] for v in x["dados"]["solucoes_ik"]),1e-8)
    def test_limites(self):
        x=consultar(operacao="cinematica",perfil="mao",elos_m=[0.1,0.1],alvo_m=[0.1,0.1],limites_rad=[[-0.01,0.01],[-0.01,0.01]])
        self.assertFalse(x["dados"]["alcancavel"])
    def test_inalcancavel(self):
        x=consultar(operacao="cinematica",perfil="braco",elos_m=[0.1,0.1],alvo_m=[1,1])
        self.assertFalse(x["dados"]["alcancavel"])
    def test_torque(self):
        x=consultar(operacao="cinematica",perfil="braco",elos_m=[0.1,0.1],q_rad=[0,0],forca_ponta_n=[0,-10],massas_kg=[0,0],torque_continuo_nm=[1,1])
        self.assertEqual(x["dados"]["torque_equilibrio_nm"],[2.0,1.0])
        self.assertFalse(x["dados"]["torque_estatico_dentro_declarado"])
    def test_esteiras(self):
        x=consultar(operacao="esteiras",perfil="esteiras",largura_efetiva_m=0.2,esq_ms=-0.1,dir_ms=0.1)
        self.assertAlmostEqual(x["dados"]["rotacao_rad_s"],1)
        self.assertAlmostEqual(x["dados"]["velocidade_ms"],0)
    def test_aspirador(self):
        x=consultar(operacao="aspirador",perfil="aspirador",largura_efetiva_m=0.2,esq_ms=0.2,dir_ms=0.2,desaceleracao_ms2=0.4,latencia_s=0.1,alcance_obstaculo_m=0.3,folga_sensor_queda_m=0.04,pressao_pa=100,vazao_m3s=0.01)
        self.assertAlmostEqual(x["dados"]["parada_m"],0.07)
        self.assertLess(x["dados"]["margem_queda_m"],0)
        self.assertEqual(x["dados"]["potencia_ar_ideal_w"],1)
    def test_garra(self):
        x=consultar(operacao="garra",perfil="garra",massa_kg=0.1,atrito=0.5,abertura_m=0.1,largura_objeto_m=0.05,capacidade_normal_por_dedo_n=1)
        self.assertAlmostEqual(x["dados"]["normal_por_dedo_n"],1.96133)
        self.assertFalse(x["dados"]["forca_dentro_declarada"])
    def test_aabb(self):
        x=consultar(operacao="interferencias",perfil="braco",caixas_m=[{"id":"elo","min":[0,0,0],"max":[1,1,1]},{"id":"base","min":[0.5,0,0],"max":[2,1,1]}])
        self.assertEqual(x["dados"]["pares_aabb"],[["elo","base"]])
    def test_contratos(self):
        x=consultar(operacao="marcha",perfil="cao",mecanismos=["engrenagem","biela","came","cabo","ik3d"],evidencias=[{"referencia":"fixture","tipo":"medida"}])
        self.assertFalse(x["hardware_acionado"])
        self.assertFalse(x["fabricacao_liberada"])
        self.assertEqual(len(x["encaminhamentos"]),11)
        self.assertTrue(all(v["status"]=="proposta_nao_executada" for v in x["encaminhamentos"]))
        self.assertIn("nao_verificada",x["evidencias"][0]["verificacao"])
    def test_invalidos(self):
        for a in [{"operacao":"marcha","perfil":"cao","amostras":float("nan")},{"operacao":"cinematica","perfil":"braco","elos_m":[0,1],"alvo_m":[0,0]},{"operacao":"garra","massa_kg":1,"atrito":0},{"operacao":"esteiras","largura_efetiva_m":0},{"operacao":"marcha","perfil":"cao","amostras":129}]:
            self.assertEqual(consultar(**a)["status"],"entrada_rejeitada")

if __name__=="__main__": unittest.main(verbosity=2)
