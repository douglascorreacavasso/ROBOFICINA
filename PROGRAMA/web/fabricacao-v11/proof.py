"""Use the authentic native topology module in a temporary static tree."""
import argparse, functools, hashlib, http.server, json, pathlib, re, threading
from playwright.sync_api import expect, sync_playwright

def main():
    a=argparse.ArgumentParser(description=__doc__)
    a.add_argument("--root",required=True,type=pathlib.Path)
    a.add_argument("--browser",required=True,type=pathlib.Path)
    a.add_argument("--evidence",required=True,type=pathlib.Path)
    a=a.parse_args()
    a.evidence.mkdir(parents=True,exist_ok=True)
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*args):pass
    server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Quiet,directory=a.root))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    origin=f"http://127.0.0.1:{server.server_port}"
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=str(a.browser),args=["--no-sandbox"])
            p=browser.new_page(viewport={"width":1480,"height":990},accept_downloads=True)
            errors=[]; nonlocal_requests=[]
            p.on("pageerror",lambda e:errors.append(str(e)))
            def guard(req):
                if req.request.url.startswith(origin+"/") and req.request.method=="GET":return req.continue_()
                nonlocal_requests.append(req.request.url);return req.abort()
            p.route("**/*",guard)
            p.goto(origin+"/fabricacao-v11/?id=bmo")
            expect(p.locator("#origin")).to_contain_text("Catálogo protegido")
            expect(p.locator("#export-stl")).to_be_disabled()
            expect(p.locator("#bom")).to_contain_text("indisponível")
            p.locator("#fixture").click()
            def set_value(field,value):
                n=p.locator("#edit-"+field);n.fill(str(value));n.press("Tab")
            set_value("x",8)
            expect(p.locator("#checks")).to_contain_text("fora de 220")
            expect(p.locator("#export-stl")).to_be_disabled()
            set_value("x",143);set_value("y",138);set_value("rotation",45);set_value("scale",125)
            expect(p.locator("#checks")).to_contain_text("placa × bloco")
            p.screenshot(path=a.evidence/"02-fabricacao-sobreposicao.png",full_page=True)
            p.locator("#restore").click();set_value("rotation",30);set_value("scale",85)
            expect(p.locator("#checks")).to_contain_text("Nenhum contato 2D")
            p.locator("#topology").click()
            expect(p.locator("#checks")).to_contain_text("3 componentes separados")
            assert p.locator("#export-stl").is_disabled()
            p.locator("#approve").check()
            p.screenshot(path=a.evidence/"01-fabricacao-stl.png",full_page=True)
            with p.expect_download() as s:p.locator("#export-stl").click()
            stl=s.value.path().read_text()
            assert stl.startswith("solid RF_LAB_FIXTURE_220") and stl.count("facet normal")==36
            pts=[tuple(map(float,x)) for x in re.findall(r"vertex ([^ ]+) ([^ ]+) ([^\n]+)",stl)]
            assert len(pts)==108 and all(0<=x<=220 and 0<=y<=220 and z>=0 for x,y,z in pts)
            with p.expect_download() as s:p.locator("#export-json").click()
            j=json.loads(s.value.path().read_text())
            assert j["origin"]=="fixture-autoral" and j["bed_mm"]==[220,220] and len(j["parts"])==3 and all(x["ok"] for x in j["topology"])
            assert "BMO" not in stl and "bmo" not in json.dumps(j)
            set_value("rotation",80)
            assert p.locator("#export-stl").is_disabled() and not p.locator("#approve").is_checked()
            assert p.evaluate("localStorage.length")==0
            mobile=browser.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
            mobile.goto(origin+"/fabricacao-v11/?id=bmo")
            assert mobile.locator("html").evaluate("(e)=>e.scrollWidth")<=390
            assert not errors and not nonlocal_requests,(errors,nonlocal_requests)
            data={"browser":browser.version,"fixture_parts":3,"stl_facets":36,"stl_sha256":hashlib.sha256(stl.encode()).hexdigest(),"reject_outside_bed":True,"reject_intersecting":True,"edit_revalidates":True,"original_catalog_exported":False,"external_or_write_requests":0,"page_errors":0,"mobile_width":390}
            (a.evidence/"fabricacao-browser.json").write_text(json.dumps(data,indent=2)+"\n")
            print(data)
    finally:
        server.shutdown();server.server_close()
if __name__=="__main__":main()
