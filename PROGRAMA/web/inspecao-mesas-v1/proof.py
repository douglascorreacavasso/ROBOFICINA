"""Run headless from the official source + candidate tree; no output inside source."""
import argparse, functools, hashlib, http.server, json, pathlib, threading
from playwright.sync_api import expect, sync_playwright

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--root",type=pathlib.Path,required=True,help="static tree containing inspecao-v1, inspecao-mesas-v1 and native BMO")
    ap.add_argument("--browser",type=pathlib.Path,required=True)
    ap.add_argument("--evidence",type=pathlib.Path,required=True)
    a=ap.parse_args()
    a.evidence.mkdir(parents=True,exist_ok=True)
    asset=a.root/"modelos/bmo_oficial/corpo.visor.json"
    before=hashlib.sha256(asset.read_bytes()).hexdigest()
    class Handler(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*args):pass
    server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Handler,directory=a.root))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    origin=f"http://127.0.0.1:{server.server_port}"
    errors=[];remote=[];writes=[]
    try:
        with sync_playwright() as pw:
            b=pw.chromium.launch(executable_path=str(a.browser),args=["--no-sandbox"])
            p=b.new_page(viewport={"width":1536,"height":1000})
            p.on("pageerror",lambda e:errors.append(str(e)))
            def guard(req):
                if not req.request.url.startswith(origin+"/"):remote.append(req.request.url);return req.abort()
                if req.request.method!="GET":writes.append(req.request.method);return req.abort()
                return req.continue_()
            p.route("**/*",guard)
            p.goto(origin+"/inspecao-v1/")
            p.locator('a[href="?id=bmo"]').click()
            expect(p.locator("h1")).to_contain_text("BMO")
            link=p.locator('a[href*="inspecao-mesas-v1"][href*="mesa=1"]')
            linked=bool(link.count())
            if linked:link.first.click()
            else:p.goto(origin+"/inspecao-mesas-v1/index.html?id=bmo&mesa=1")
            expect(p.locator("#canvas-tag")).to_contain_text("ATIVO EXISTENTE")
            expect(p.locator("#inspector")).to_contain_text("61731 vértices · 97326 triângulos")
            before_frame=p.locator("#canvas").evaluate("(el)=>el.toDataURL()")
            p.locator("#view-frente").click()
            assert before_frame!=p.locator("#canvas").evaluate("(el)=>el.toDataURL()")
            p.locator("#view-isometrica").click()
            p.locator("#box-toggle").click()
            p.locator("#run-topology").click()
            expect(p.locator("#topology-result")).to_contain_text("arestas abertas",timeout=20000)
            audit=p.locator("#topology-result").inner_text()
            p.screenshot(path=a.evidence/"01-corpo-nativo.png",full_page=True)
            p.locator('nav a[href*="mesa=2"]').click()
            expect(p.locator("#inspector")).to_contain_text("Árvore cinemática indisponível")
            expect(p.locator("#joints-toggle")).to_be_disabled()
            p.locator("#fixture-toggle").click();p.locator("#joint-J1").click()
            expect(p.locator("#inspector")).to_contain_text("não calibrados")
            expect(p.locator("#canvas-tag")).to_contain_text("NÃO É O ROBÔ DO CATÁLOGO")
            p.screenshot(path=a.evidence/"02-juntas-fixture.png",full_page=True)
            p.locator("#explode").fill("55")
            p.locator('nav a[href*="mesa=3"]').click()
            p.locator("#sensor-S1").click()
            expect(p.locator("#inspector")).to_contain_text("82 unidades de desenho")
            p.screenshot(path=a.evidence/"03-sensores-fixture.png",full_page=True)
            p.locator("#fixture-toggle").click()
            expect(p.locator("#cones-toggle")).to_be_disabled()
            p.locator("#return").click()
            expect(p.locator("h1")).to_contain_text("BMO")
            p.goto(origin+"/inspecao-mesas-v1/index.html?id=inexistente&mesa=3")
            expect(p.locator("#overlay")).to_contain_text("Escolha um projeto")
            assert p.evaluate("localStorage.length")==0
            mobile=b.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
            mobile.goto(origin+"/inspecao-mesas-v1/index.html?id=bmo&mesa=2&demo=1")
            assert mobile.locator("html").evaluate("(el)=>el.scrollWidth")<=390
            mobile.screenshot(path=a.evidence/"04-mobile.png",full_page=True)
            assert not errors and not remote and not writes,(errors,remote,writes)
            assert before==hashlib.sha256(asset.read_bytes()).hexdigest()
            receipt={"chromium":b.version,"mesh_before_after_sha256":before,"native_topology_original":audit,"hub_direct_link":linked,"canvas_views_changed":True,"m2_m3_fixture_separate":True,"unknown_project_fails_closed":True,"mobile_width":390,"outbound_requests":0,"write_requests":0,"page_errors":0}
            (a.evidence/"mesas-browser.json").write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+"\n")
            print(receipt)
    finally:
        server.shutdown();server.server_close()
if __name__=="__main__":main()
