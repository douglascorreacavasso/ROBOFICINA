import base64,io,json,pathlib,sys,threading,unittest,struct
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from urllib.parse import urlparse,unquote
from PIL import Image,ImageDraw
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from oficina_mecanica.servico import atender
class H(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def translate_path(self,p):
  rel=unquote(urlparse(p).path).lstrip('/')
  q=(ROOT/'nucleo/web'/rel[7:] if rel.startswith('nucleo/') else ROOT/'web'/rel).resolve()
  return str(q if q.is_relative_to(ROOT.resolve()) else ROOT/'web'/'__not_found')
 def do_GET(self):
  if self.path=='/qa':
   imp=next(l for l in (ROOT/'web/index.html').read_text('utf-8').splitlines() if 'importmap' in l)
   h=('<html><body><div id="avisos"></div><div id="camadas"></div>'+imp+'<script type="module">import {abrirReconstrucao} from "/estudio/reconstrucao.js";abrirReconstrucao();</script></body></html>').encode()
   self.send_response(200);self.send_header('Content-Type','text/html');self.end_headers();self.wfile.write(h);return
  super().do_GET()
 def do_POST(self):
  action=self.path.rsplit('/',1)[-1]
  try:
   assert action in ('foto_calibrar','foto_reconstruir','foto_montagem')
   d=json.loads(self.rfile.read(int(self.headers['Content-Length'])));r=atender(None,action,d);code=200
  except Exception as e:r={'erro':str(e)};code=400
  self.send_response(code);self.send_header('Content-Type','application/json');self.end_headers();self.wfile.write(json.dumps(r).encode())
class UI(unittest.TestCase):
 def test_fluxo_nativo(self):
  s=ThreadingHTTPServer(('127.0.0.1',0),H);th=threading.Thread(target=s.serve_forever,daemon=True);th.start()
  try:
   with sync_playwright() as p:
    b=p.chromium.launch(headless=True,args=['--enable-unsafe-swiftshader','--disable-gpu-shader-disk-cache'])
    t=b.new_page(viewport={'width':1200,'height':900});t.goto(f'http://127.0.0.1:{s.server_port}/qa')
    t.locator('#foto').wait_for()
    im=Image.new('RGBA',(180,160));ImageDraw.Draw(im).ellipse((30,35,145,125),fill='#22b2b8');bio=io.BytesIO();im.save(bio,format='PNG')
    t.locator('#foto').set_input_files({'name':'sintetica.png','mimeType':'image/png','buffer':bio.getvalue()})
    t.wait_for_function("document.querySelector('#mas').textContent.includes('candidata')")
    t.locator('#rel').click()
    t.wait_for_function("document.querySelector('#msg').textContent.includes('não homologada')",timeout=45000)
    self.assertEqual(t.locator('#visor canvas').count(),1)
    t.locator('#guardar').click();t.locator('#montagem').click();t.wait_for_function("document.querySelector('#montstat').textContent.includes('poses pendentes')")
    self.assertIn('Peça 1',t.locator('#montstat').inner_text())
    t.locator('#explodir').click();self.assertIn('prévias isoladas',t.locator('#montstat').inner_text());self.assertEqual(t.locator('#visor canvas').count(),1)
    t.locator('#remontar').click();t.wait_for_function("document.querySelector('#montstat').textContent.includes('Remontagem não aplicada')")
    t.locator('#mult').click();self.assertIn('Não gerado:',t.locator('#msg').inner_text())
    n=b.new_page(viewport={'width':1200,'height':900});n.goto(f'http://127.0.0.1:{s.server_port}/qa')
    n.locator('#importarEstudo').wait_for();raw=json.dumps({'pecas':[{'id':'base','pai':None,'pose':None,'resultado':None},{'id':'motor','pai':'base','pose':None,'resultado':None}]}).encode()
    n.locator('#importarEstudo').set_input_files({'name':'estudo.json','mimeType':'application/json','buffer':raw})
    n.wait_for_function("document.querySelector('#montstat').textContent.includes('2 peças do estudo')")
    n.locator('#remontar').click();n.wait_for_function("document.querySelector('#montstat').textContent.includes('Remontagem não aplicada')")
    n2=b.new_page(viewport={'width':1200,'height':900});n2.goto(f'http://127.0.0.1:{s.server_port}/qa');n2.locator('#importarEstudo').wait_for()
    pose=[[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]]
    enc=lambda fmt,*v:base64.b64encode(struct.pack(fmt,*v)).decode()
    vv={'posicoes':enc('<12f',0,0,0,1,0,0,0,1,0,0,0,1),'indices':enc('<12I',0,1,2,0,2,3,0,3,1,1,3,2)}
    comp=[{'visor':vv,'cor':0xff7f00,'opacidade':1},{'visor':vv,'cor':0x112233,'opacidade':.3,'dobradica':'A','pivo':[0,0,0]}]
    estudo={'pecas':[{'id':'A','pai':None,'pose':pose,'resultado':{'componentes':comp,'meta':{'unidade':'mm','escala_confirmada':True}},'movimento':{'tipo':'passivo_evento'}}],'etapas':[{'pecas':['A'],'titulo':'Base','observacao':'Sem encaixe físico','evidencia':'estimada'}]}
    n2.locator('#importarEstudo').set_input_files({'name':'composto.json','mimeType':'application/json','buffer':json.dumps(estudo).encode()})
    n2.wait_for_function("document.querySelector('#montstat').textContent.includes('1 ')")
    n2.locator('#passoSeguinte').click();self.assertIn('Etapa 1/1',n2.locator('#etapaStat').inner_text());n2.locator('#ilustrar').click();n2.wait_for_function("document.querySelector('#montstat').textContent.includes('REMONTAGEM ILUSTRATIVA')")
    self.assertEqual(n2.locator('#visor canvas').count(),1)
    n2.locator('#baixo').click();n2.locator('#simular').click();self.assertIn('simulada',n2.locator('#montstat').inner_text())
    n2.locator('#inverter').click();n2.locator('#simular').click();n2.locator('#remontar').click();n2.wait_for_function("document.querySelector('#montstat').textContent.includes('Remontagem não aplicada')")
    b.close()
  finally:s.shutdown()
if __name__=='__main__':unittest.main()
