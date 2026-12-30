import unittest
from oficina_mecanica.servico import atender

class Candidatos(unittest.TestCase):
    def q(self,p):
        return atender(None,"mecanismos",{"entrada":{"perfil":p}})
    def test_familias(self):
        for p in ("aspirador","humanoide","mao","inseto"):
            r=self.q(p)
            self.assertEqual(r["perfil"],p); self.assertFalse(r["fabricacao_liberada"])
            self.assertGreater(r["cad"]["verificacao_arvore"]["pecas"],8)
            self.assertIn("cube(",r["cad"]["opencad_mm"])
            self.assertTrue(r["cad"]["verificacao_arvore"]["arvore_sem_ciclo"])
    def test_aspirador(self):
        r=self.q("aspirador")["provas"]
        self.assertGreater(r["frenagem_ideal"]["margem_queda_m"],0)
        m=r["motores"][0]
        self.assertEqual(m["motor"],"engrenar")
        self.assertEqual(m["resultado"]["reducao"],1.5)
        self.assertEqual(m["resultado"]["choque_mm"],0)
    def test_humanoide(self):
        r=self.q("humanoide")["provas"]
        self.assertGreater(r["margem_apoio_estatico_m"],0)
        self.assertTrue(r["ik_sagital"]["alcancavel"])
    def test_mao(self):
        r=self.q("mao")["provas"]
        self.assertAlmostEqual(r["fechamento_planar"][0]["ponta_m"][0],.066)
        m=r["motores"][0]
        self.assertEqual(m["motor"],"biela")
        self.assertLess(m["resultado"]["erro_mm"],1e-4)
    def test_inseto(self):
        r=self.q("inseto")["provas"]
        self.assertTrue(r["tripodes"]["apoio_estatico_candidato"])
        m=r["motores"][0]
        self.assertEqual(m["resultado"]["curso_mm"],2)
        self.assertTrue(m["resultado"]["aprovado"])
    def test_invalidos(self):
        self.assertEqual(self.q("inexistente")["estado"],"entrada_rejeitada")
    def test_idempotencia(self):
        self.assertEqual(self.q("aspirador")["sha256"],self.q("aspirador")["sha256"])
if __name__=="__main__": unittest.main(verbosity=2)
