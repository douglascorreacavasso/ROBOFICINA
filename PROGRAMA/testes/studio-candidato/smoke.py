"""Run against an official checkout plus candidate files: python smoke.py WEB_ROOT CHROME OUTPUT."""
import functools,http.server,pathlib,sys,threading
from playwright.sync_api import sync_playwright
root, exe, out=sys.argv[1:];out=pathlib.Path(out);out.mkdir(parents=True,exist_ok=True)
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=root))
threading.Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=exe,args=['--no-sandbox'])
 c=b.new_context(viewport={'width':1440,'height':1000})
 c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin) else r.abort())
 page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(origin+'inspecao-v1/');assert page.locator('.card').count()==15
 page.screenshot(path=out/'hub.png',full_page=True)
 page.get_by_role('searchbox').fill('BMO');assert page.locator('.card').count()==2
 page.get_by_text('BMO (Bren Poly, modelo aberto)',exact=True).click()
 page.get_by_role('button',name='Girar prévia da casca').wait_for()
 before=page.locator('canvas').evaluate('c=>c.toDataURL()');page.get_by_role('button',name='Girar prévia da casca').click()
 assert before!=page.locator('canvas').evaluate('c=>c.toDataURL()')
 assert page.locator('.gates li').count()==6
 page.screenshot(path=out/'inspecao.png',full_page=True)
 page.get_by_label('Nome do remix').fill('Fixture de teste');page.get_by_role('button',name='Criar remix local').click()
 assert 'Remix criado' in page.get_by_role('status').inner_text()
 assert page.evaluate('Object.keys(localStorage)')==['roboficina.inspecao.v1.remixes']
 for link,mesa in [('1 Corpo','1'),('2 Mecânica','2'),('3 Visão','3'),('Abrir E-Lab virtual','elab'),('4 Circuitos','4'),('5 Programação','5')]:
  page.get_by_role('link',name=link,exact=True).click()
  page.wait_for_url('**/index.html?id=bmo&mesa='+mesa)
  assert page.locator('body').inner_text().strip()
  page.go_back()
 page.goto(origin+'inspecao-v1/');assert page.get_by_text('Fixture de teste · bmo').count()==1
 page.get_by_text('BMO portátil (Brux)',exact=True).click();assert page.locator('canvas').count()==0
 page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth===390')
 assert not errors,errors
 print('PASS: 15 originais, 2 variantes filtradas, prévia da casca, 6 gates, remix isolado, E-Lab/M4/M5, Brux distinto, viewport móvel e sem erros JS.')
