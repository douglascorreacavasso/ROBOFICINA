"""Método de seleção que muda de proposta após falha, pelo serviço existente."""
import json
import unittest
from oficina_mecanica.servico import atender

def modelo(perfil):
    if perfil=="gato":
        x,y,h,p,l,e,desl=.075,.045,.07,.012,.065,.006,.055
    else:
        x,y,h,p,l,e,desl=.09,.06,.08,.015,.07,.008,.06
    return dict(perfil=perfil,quadris_xy_m={"AE":[x,y],"AD":[x,-y],"PE":[-x,y],"PD":[-x,-y]},altura_m=h,passo_m=p,elevacao_m=e,elos_m=[l,l],limites_rad=[[-.9,.9],[-2,0],[-3,0]],deslocamento_com_max_m=desl)

def consultar(perfil="cao",**m):
    a=modelo(perfil); a.update(m)
    return atender(None,"replanejamento",{"entrada":{"desafio":{"schema":"roboficina.desafio-mecanico/1","id":"fixture-"+perfil},"modelo":a}})

class Replanejamento(unittest.TestCase):
    def test_diagonal_muda_para_passo(self):
        for perfil in ("cao","gato"):
            r=consultar(perfil)
            self.assertEqual(r["desafio_id"],"fixture-"+perfil)
            self.assertEqual(r["estado"],"candidato_quase_estatico")
            self.assertEqual(r["alternativa"],"passo_lento")
            self.assertEqual(r["candidatos"][0]["falhas"]["apoio"],81)
            self.assertEqual(sum(r["candidatos"][1]["falhas"].values()),0)
            self.assertFalse(r["autoriza_fabricacao"])
            self.assertFalse(r["autoriza_execucao"])
            self.assertFalse(r["promove_motor"])
            self.assertEqual(r["receita_proposta"][0]["familia"],"passo_lento")
    def test_tres_pes_ancorados_e_fk(self):
        x=consultar()["candidatos"][1]["quadros"]
        self.assertGreaterEqual(min(sum(q["apoio_planejado"] for q in f["patas"].values()) for f in x),3)
        self.assertGreater(min(f["margem_m"] for f in x),.002)
        self.assertLess(max(q["ik"]["residuo_fk_m"] for f in x for q in f["patas"].values()),1e-9)
        for f,g in zip(x,x[1:]):
            for k in f["patas"]:
                if f["patas"][k]["apoio_planejado"] and g["patas"][k]["apoio_planejado"]:
                    self.assertEqual(f["patas"][k]["pe_m"],g["patas"][k]["pe_m"])
    def test_limite_bloqueia_ambos(self):
        r=consultar(elos_m=[.01,.01])
        self.assertEqual(r["estado"],"bloqueado")
        self.assertIsNone(r["alternativa"])
        self.assertGreater(r["candidatos"][1]["falhas"]["ik"],0)
        self.assertNotIn("familia",r["receita_proposta"][0])
    def test_margem_realmente_bloqueia(self):
        r=consultar(margem_min_m=.3)
        self.assertEqual(r["estado"],"bloqueado")
        self.assertGreater(r["candidatos"][1]["falhas"]["margem"],0)
    def test_prefere_lento_sem_fallback(self):
        r=consultar(familia_inicial="passo_lento")
        self.assertEqual(len(r["candidatos"]),1)
    def test_invalidos(self):
        for d in [None,{"desafio":{},"modelo":{}},{"desafio":{"schema":"roboficina.desafio-mecanico/1","id":"x"},"modelo":{"perfil":"humanoide"}}]:
            r=atender(None,"replanejamento",{"entrada":d})
            self.assertEqual(r["estado"],"entrada_rejeitada")
    def test_rejeita_2r_paralelo(self):
        r=consultar(eixos_das_pernas={k:[[0,1,0],[0,1,0]] for k in ("AE","AD","PE","PD")})
        self.assertEqual(r["estado"],"bloqueado_topologia")
        self.assertEqual(len(r["incompatibilidades"]),4)
        self.assertFalse(r["candidatos"])
    def test_aceita_topologia_3r_ideal(self):
        r=consultar(eixos_das_pernas={k:[[1,0,0],[0,1,0],[0,1,0]] for k in ("AE","AD","PE","PD")})
        self.assertEqual(r["estado"],"candidato_quase_estatico")
    def test_geometria_offset_neutro_e_sinal(self):
        from oficina_mecanica.planejador_apoio import modelos_geometricos, ik3_deslocado
        nomes=("AE","AD","PE","PD")
        g={k:{"pivo_lateral_m":[0,0,0.1],"pivo_anca_m":[0,.013,.1],"pivo_joelho_m":[.01,.013,.06],"ponto_pe_m":[.005,.013,.02],"limites_rad":[[-.3,.3],[-.4,.4],[-.6,.6]]} for k in nomes}
        eixo={k:[[1,0,0],[0,-1,0],[0,1,0]] for k in nomes}
        m=modelos_geometricos({"pernas_geometricas":g,"eixos_das_pernas":eixo})
        q=ik3_deslocado(g["AE"]["ponto_pe_m"],g["AE"]["pivo_lateral_m"],m["AE"])
        self.assertIsNotNone(q)
        self.assertLess(max(abs(x) for x in q["q_rad"]),1e-9)
        self.assertLess(q["residuo_fk_m"],1e-9)
    def test_com_minimo(self):
        r=consultar(estrategia_com="minimo")
        self.assertEqual(r["estado"],"candidato_quase_estatico")
        q=r["candidatos"][1]["quadros"]
        self.assertGreaterEqual(min(x["margem_m"] for x in q),.002)
    def test_geometria_sem_eixo_rejeita(self):
        r=consultar(pernas_geometricas={})
        self.assertEqual(r["estado"],"entrada_rejeitada")
    def test_serializacao(self):
        r=consultar(); self.assertIn("passo_lento",json.dumps(r,allow_nan=False))

if __name__=="__main__": unittest.main(verbosity=2)
