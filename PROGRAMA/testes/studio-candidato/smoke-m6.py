import functools, hashlib, http.server, json, pathlib, sys, threading
from playwright.sync_api import sync_playwright
root, chrome, out=sys.argv[1:]
out=pathlib.Path(out);out.mkdir(parents=True,exist_ok=True)
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=root))
threading.Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=chrome,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 ctx=b.new_context(viewport={'width':1440,'height':1000},accept_downloads=True)
 outside=[]; errors=[]
 def route(r):
  if r.request.method=='GET' and r.request.url.startswith(origin) and '/api/' not in r.request.url:r.continue_()
  else: outside.append(r.request.url);r.abort()
 ctx.route('**/*',route)
 pg=ctx.new_page()
 pg.on('pageerror',lambda e:errors.append(str(e)))
 for variant in ('bmo','bmo_brux'):
  pg.goto(origin+'arena-studio-v11/?id='+variant)
  pg.get_by_role('button',name='Iniciar Arena virtual').click()
  pg.get_by_role('button',name='Baixar recibo técnico').wait_for()
  pg.wait_for_function("!document.querySelector('#recibo').disabled")
  pg.get_by_role('button',name='Expressão feliz').click()
  pg.wait_for_function("'feliz'===document.querySelectorAll('#telemetria dd')[2]?.textContent")
  pg.get_by_role('button',name='Câmera → vaso').click()
  pg.wait_for_function("document.querySelectorAll('#telemetria dd')[4]?.textContent.startsWith('-330')")
  with pg.expect_download() as event:pg.get_by_role('button',name='Baixar recibo técnico').click()
  raw=pathlib.Path(event.value.path()).read_bytes();receipt=json.loads(raw)
  assert receipt['observation']['avatar']==variant and receipt['observation']['expected_avatar']==variant
  assert receipt['observation']['provenance']['fixture_kind']=='virtual-world-browser'
  assert receipt['spectator_camera']['before']!=receipt['spectator_camera']['after']
  assert receipt['observation']['capabilities']=={'actor_gaze':'unsupported','actor_visibility':'unsupported'}
  assert receipt['observation']['observations'][0]['expression']=='feliz'
  assert receipt['webgl_draw_calls']>0
  (out/(variant+'-receipt.json')).write_bytes(raw)
  if variant=='bmo':
   pg.get_by_role('button',name='Enquadrar bancada').click()
   pg.screenshot(path=out/'arena.png',full_page=True)
  pg.get_by_role('button',name='Parar Arena').click()
  assert 'Arena parada' in pg.get_by_role('status').inner_text()
  print(variant,'draw calls',receipt['webgl_draw_calls'],'SHA256',hashlib.sha256(raw).hexdigest())
 pg.goto(origin+'arena-studio-v11/?id=emo')
 assert pg.get_by_role('button',name='Iniciar Arena virtual').is_disabled()
 assert not outside,outside
 assert not errors,errors
 print('PASS: variants, expressions, spectator camera, unsupported gaze/occlusion, stop, unknown variant, no external requests or API.')
