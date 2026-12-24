import functools,http.server,threading,json,time,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
root=Path(__file__).resolve().parent
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
 def do_GET(self):
  path=self.path.split('?')[0]
  if path not in {'/index.html','/qa.html','/preview.mjs','/ui.mjs','/qa.mjs','/native/lcd.js','/native/pecas.js','/native/three/three.module.min.js','/native/three/addons/geometries/RoundedBoxGeometry.js','/native/three/addons/utils/BufferGeometryUtils.js'}:
   self.send_error(404);return
  super().do_GET()
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)))
thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
port=server.server_port;origin=f'http://127.0.0.1:{port}';start=time.perf_counter();blocked=[];errors=[]
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
  ctx=browser.new_context(viewport={'width':1280,'height':880})
  def route(r):
   if r.request.url.startswith(origin+'/') or r.request.url.startswith('blob:'):
    r.continue_()
   else:
    blocked.append(r.request.resource_type);r.abort()
  ctx.route('**/*',route);page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(origin+'/qa.html');page.wait_for_function('window.qa || window.failure',timeout=20000)
  result=page.evaluate('({checks:window.qa,failure:window.failure})')
  if result.get('failure'):raise RuntimeError(result)
  checks=result['checks']
  page.goto(origin+'/index.html');page.get_by_text('Prévia estática validada: QA-PREVIEW-A').wait_for(timeout=20000)
  page.locator('#scene canvas').screenshot(path=str(root/'native-screen-preview.png'))
  page.screenshot(path=str(root/'ui-preview.png'))
  im=Image.open(root/'native-screen-preview.png').convert('RGB')
  colors=im.getcolors(im.width*im.height)
  checks['real_webgl_canvas']=im.size==(440,360) and len(colors)>20
  checks['webgl_texture_gold_visible']=sum(n for n,(r,g,b) in colors if r>180 and 110<g<220 and b<145)>400
  old=hashlib.sha256((root/'native-screen-preview.png').read_bytes()).hexdigest()
  obj=json.loads(page.locator('#recipe').input_value());obj['target']='servo'
  page.locator('#recipe').fill(json.dumps(obj));page.locator('#preview').click();page.get_by_text('Recusado:',exact=False).wait_for()
  page.locator('#scene canvas').screenshot(path=str(root/'screen-after-refusal.png'))
  checks['previous_visual_preserved_on_refusal']=old==hashlib.sha256((root/'screen-after-refusal.png').read_bytes()).hexdigest()
  checks['no_page_error']=not errors
  ctx.close();browser.close()
  proof={'schema':'roboficina.emotion.preview.qa/1','checks':checks,'elapsed_sec':round(time.perf_counter()-start,6),'fixture':'synthetic-authorial; static visual only','external_attempts_blocked':len(blocked),'page_errors':len(errors),'artifacts':{f:{'sha256':hashlib.sha256((root/f).read_bytes()).hexdigest(),'bytes':(root/f).stat().st_size} for f in ['ui-preview.png','native-screen-preview.png','screen-after-refusal.png']}}
  (root/'proof.json').write_text(json.dumps(proof,indent=2,ensure_ascii=False)+'\n',encoding='utf8')
  print(json.dumps(proof,ensure_ascii=False));assert all(checks.values())
finally:
 server.shutdown();server.server_close();thread.join(3)
