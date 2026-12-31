"""Browser smoke of the real Estudos lab component with the native HTTP handler.
No active graph, models or local profile are opened. Only the read-only candidate route is allowed.
"""
import json
from pathlib import Path
import shutil
import sys
import tempfile
import threading
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from nucleo.nucleo_app import Programa

with tempfile.TemporaryDirectory(prefix='robo-ficha-r55-') as tmp:
    web=Path(tmp)
    (web/'estudio').mkdir()
    for name in ('base.js','lab-mecanico.js'):
        shutil.copyfile(ROOT/'web'/'estudio'/name,web/'estudio'/name)
    (web/'index.html').write_text("""<!doctype html><html lang="pt-BR"><meta charset="utf-8"><main id="fixture"></main>
<script type="module">import {montarLabMecanico} from './estudio/lab-mecanico.js';montarLabMecanico(document.querySelector('#fixture'));</script></html>""",encoding='utf8')
    p=Programa.__new__(Programa);p.pasta=str(ROOT);p.porta=0;p.web=str(web)
    srv=p.criar_servidor();th=threading.Thread(target=srv.serve_forever,daemon=True);th.start()
    url='http://127.0.0.1:'+str(srv.server_address[1])
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(headless=True)
            page=browser.new_page(accept_downloads=True,viewport={'width':1280,'height':900})
            errors=[];writes=[];queries=[];external=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            def guard(route):
                req=route.request
                if not req.url.startswith(url+'/'):
                    external.append(req.url);route.abort()
                elif req.method=='POST' and req.url==url+'/api/oficina/mecanismos':
                    queries.append(req.post_data_json);route.continue_()
                elif req.method!='GET':
                    writes.append(req.url);route.abort()
                else:route.continue_()
            page.route('**/*',guard)
            page.goto(url+'/')
            gen=page.get_by_role('button',name='Gerar CAD de estudo')
            download=page.get_by_role('button',name='Baixar ficha consultiva (.json)')
            selector=page.get_by_role('combobox',name='Categoria mecânica')
            assert not download.is_enabled()
            for perfil in ('aspirador','humanoide','mao','inseto'):
                selector.select_option(perfil)
                assert not download.is_enabled()
                gen.click()
                page.locator('#lab-mecanico-ficha table').first.wait_for()
                assert page.locator('#lab-mecanico-ficha table').count()==2
                assert 'não especificado' in page.locator('#lab-mecanico-ficha').inner_text()
                assert 'Fabricação NÃO liberada' in page.locator('#lab-mecanico-status').inner_text()
                assert download.is_enabled()
                with page.expect_download() as dl:
                    download.click()
                payload=json.loads(Path(dl.value.path()).read_text())
                assert payload['id'].startswith(perfil+'-')
                assert payload['schema']=='roboficina.ficha-cad-conceitual/1'
                assert payload['fabricacao_liberada'] is False
                assert len(payload['sha256_recibo'])==64
                assert page.locator('#lab-mecanico-ficha table').nth(0).locator('tbody tr').count()==len(payload['pecas'])
                assert page.locator('#lab-mecanico-ficha table').nth(1).locator('tbody tr').count()==len(payload['juntas'])
            assert len(queries)==4,queries
            assert not writes,writes
            assert not external,external
            assert not errors,errors
            print('PASS R55 Chromium: 4 fichas reais, tabelas, resets, downloads, 0 POST fora da rota consultiva/erros/rede externa')
            browser.close()
    finally:
        srv.shutdown();srv.server_close();th.join(2)
