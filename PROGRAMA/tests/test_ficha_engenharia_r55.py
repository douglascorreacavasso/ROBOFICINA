"""Ficha consultiva: testes de contrato na rota de serviço, sem banco/hardware."""
import copy
import hashlib
import json
import math
from pathlib import Path
import sys
import unittest
import threading
import urllib.request
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from oficina_mecanica.servico import atender
from oficina_mecanica.mecanismos_parametricos import validar_cad, asp

class FichaR55(unittest.TestCase):
    def test_familias(self):
        for perfil in ('aspirador','humanoide','mao','inseto'):
            with self.subTest(perfil=perfil):
                r=atender(None,'mecanismos',{'entrada':{'perfil':perfil}})
                self.assertEqual(r['perfil'],perfil)
                f=r['ficha_engenharia']
                self.assertEqual(f['schema'],'roboficina.ficha-cad-conceitual/1')
                self.assertFalse(f['fabricacao_liberada'])
                self.assertFalse(f['hardware_acionado'])
                p={x['id']:x for x in r['cad']['pecas']}
                j={x['id']:x for x in r['cad']['juntas']}
                self.assertEqual({x['id'] for x in f['pecas']},set(p))
                self.assertEqual({x['id'] for x in f['juntas']},set(j))
                self.assertEqual(set(f['pecas_fixas']),{x['id'] for x in p.values() if x['junta'] is None})
                for x in f['pecas']:
                    y=p[x['id']]
                    self.assertEqual(x['centro_mm'],[v*1000 for v in y['centro_m']])
                    self.assertEqual(x['material'],'não especificado')
                    self.assertEqual(x['fixacao'],'não especificada')
                    if y['tipo']=='cilindro':
                        self.assertAlmostEqual(x['dimensoes_mm']['diametro'],y['raio_m']*2000)
                    else:
                        self.assertEqual(list(x['dimensoes_mm'].values()),[v*1000 for v in y['dim_m']])
                for x in f['juntas']:
                    y=j[x['id']]
                    self.assertEqual(x['pivo_mm'],[v*1000 for v in y['pivo_m']])
                    self.assertEqual(x['eixo_unitario'],y['eixo'])
                    self.assertEqual(x['limites_deg'],[math.degrees(v) for v in y['limites_rad']])
                    self.assertEqual(set(x['pecas_diretas']),{a['id'] for a in p.values() if a['junta']==x['id']})
                    self.assertEqual(set(x['juntas_filhas']),{a['id'] for a in j.values() if a['pai']==x['id']})
                    self.assertFalse(x['prova_movimento_fisico'])
                self.assertTrue(f['lacunas_obrigatorias'])
                sha=r.pop('sha256')
                self.assertEqual(sha,hashlib.sha256(json.dumps(r,sort_keys=True,allow_nan=False).encode()).hexdigest())
    def test_http_nativo(self):
        from nucleo.nucleo_app import Programa
        p=Programa.__new__(Programa)
        p.pasta=str(Path(__file__).resolve().parents[1]);p.porta=0
        p.web=str(Path(p.pasta)/'web')
        srv=p.criar_servidor()
        th=threading.Thread(target=srv.serve_forever,daemon=True);th.start()
        try:
            url='http://127.0.0.1:'+str(srv.server_address[1])
            for perfil in ('aspirador','humanoide','mao','inseto'):
                req=urllib.request.Request(url+'/api/oficina/mecanismos',json.dumps({'entrada':{'perfil':perfil}}).encode(),{'Content-Type':'application/json'})
                with urllib.request.urlopen(req,timeout=10) as response:
                    self.assertEqual(response.status,200)
                    r=json.loads(response.read())
                    self.assertEqual(r['perfil'],perfil)
                    self.assertEqual(r['ficha_engenharia']['estado'],'consultivo_nao_homologado')
                    self.assertFalse(r['ficha_engenharia']['fabricacao_liberada'])
            with urllib.request.urlopen(url+'/estudio/lab-mecanico.js',timeout=10) as response:
                self.assertEqual(response.status,200)
                self.assertIn('Baixar ficha consultiva',response.read().decode())
        finally:
            srv.shutdown();srv.server_close();th.join(2)
    def test_rejeita_envelopes_invalidos(self):
        p,j,_,_=asp()
        casos=[('j','eixo',[float('nan'),0,1]),('j','eixo',[0,1]),('j','eixo',[0,0,2]),
               ('j','pivo_m',[0,float('inf'),0]),('j','limites_rad',[float('nan'),1]),
               ('j','limites_rad',[1,2]),('j','dof',True),('j','tipo','incerto'),('j','pai',{}),
               ('j','id','../fora'),('p','centro_m',[0,0,float('inf')]),('p','raio_m',True),
               ('p','rot_deg',[0,0,float('nan')]),('p','tipo','desconhecido'),('p','junta',[])]
        for alvo,k,v in casos:
            with self.subTest(alvo=alvo,k=k,v=v):
                a,b=copy.deepcopy(p),copy.deepcopy(j)
                (a if alvo=='p' else b)[0][k]=v
                with self.assertRaises(ValueError):validar_cad(a,b)
    def test_rejeita_ciclo(self):
        p,j,_,_=asp()
        j[0]['pai']=j[0]['id']
        with self.assertRaises(ValueError):validar_cad(p,j)
if __name__=='__main__':unittest.main(verbosity=2)
