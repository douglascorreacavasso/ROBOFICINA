import functools,http.server,re,sys,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
root,chrome,legacy,screenshot=sys.argv[1:]
tabs=re.findall(r'data-aba="([^"]+)"',Path(legacy).read_text())
m=(Path(root)/'mapa-studio-v13/map.mjs').read_text()
assert len(tabs)==14 and all("['"+x+"'," in m for x in tabs)
h=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=root))
threading.Thread(target=h.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{h.server_port}'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=chrome,args=['--no-sandbox']); ctx=b.new_context(viewport={'width':1440,'height':1000});blocked=[];errors=[]
 def gate(r):
  req=r.request
  if req.method=='GET' and req.url.startswith(origin+'/') and not re.search(r'/api/|^'+re.escape(origin)+r'/index.html$',req.url):r.continue_()
  else:blocked.append(req.url);r.abort()
 ctx.route('**/*',gate);pg=ctx.new_page();pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.goto(origin+'/inspecao-v1/');assert pg.get_by_role('link',name='Mapa de ferramentas e acesso clássico').count()==1
 pg.get_by_text('BMO (Bren Poly, modelo aberto)',exact=True).click()
 pg.get_by_role('link',name='Mapa de ferramentas',exact=True).click()
 pg.locator('article').last.wait_for()
 assert pg.locator('article').count()==16
 pg.screenshot(path=screenshot,full_page=True)
 pg.locator('#filter').select_option('Fixture');assert pg.locator('article').count()==5
 pg.get_by_role('heading',name='Circuito',exact=True).locator('..').get_by_role('link').click();pg.wait_for_url('**/elab-v1/index.html?id=bmo&mesa=4')
 pg.go_back()
 pg.get_by_text('Mostrar atalho do clássico',exact=True).click()
 old=pg.get_by_role('link',name='Abrir a entrada clássica em outra aba')
 assert old.get_attribute('href')=='../index.html' and old.get_attribute('rel')=='noopener noreferrer'
 pg.goto(origin+'/mapa-studio-v13/?id=bmo_brux');pg.locator('article').last.wait_for();assert pg.locator('a[href*="arena-studio-v11"]').count()==1
 pg.goto(origin+'/mapa-studio-v13/?id=emo');assert pg.locator('a[href*="arena-studio-v11"]').count()==0
 pg.goto(origin+'/mapa-studio-v13/?id=invalid');assert pg.get_by_role('link',name='Abrir no Studio').count()==0
 pg.set_viewport_size({'width':390,'height':844});assert pg.evaluate('document.documentElement.scrollWidth===390')
 assert pg.evaluate('Object.keys(localStorage).length')==0
 assert not errors and not blocked,(errors,blocked)
 print('PASS: 14 abas originais mapeadas + 2 grupos, navegação BMO→Circuito virtual, fallback explícito, Brux, EMO, id inválido, 390px, sem JS/API/escritas/início do clássico.')
