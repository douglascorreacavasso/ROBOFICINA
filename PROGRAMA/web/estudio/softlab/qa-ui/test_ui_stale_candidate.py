from pathlib import Path
import sys,json,hashlib,threading,http.server
from urllib.parse import urlsplit
from functools import partial
from playwright.sync_api import sync_playwright,expect,TimeoutError
P=Path(__file__).resolve().parent;site=P/(sys.argv[1] if len(sys.argv)>1 else 'source')/'PROGRAMA/web';out=P/(sys.argv[2] if len(sys.argv)>2 else 'browser-baseline');out.mkdir(exist_ok=False)
pins={'estudio/softlab/index.html':'49dcb4468edb9d56c7303363dc5aed32f57692bc','estudio/softlab/softlab-core.mjs':'7c13715669fb85deb826d553a72e5ba8b618180e','estudio/softlab/softlab.mjs':'8dbf24229b726c84befcd435a59b3e0a229b91c3','nucleo/componentes_eletromecanicos.js':'d2ee17581136c99b5a4f93f9027e03ffbad06b63'}
def blob(x):b=x.read_bytes();return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
actual={k:blob(site/k) for k in pins};assert all(actual[k]==pins[k] for k in pins if k!='estudio/softlab/softlab.mjs') and (sys.argv[1:2]!=[] or actual==pins)
class Host(http.server.SimpleHTTPRequestHandler):
 extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.mjs':'text/javascript','.js':'text/javascript'}
 def log_message(self,*a):pass
 def do_GET(self):
  if urlsplit(self.path).path.lstrip('/') not in pins:self.send_error(404);return
  return super().do_GET()
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),partial(Host,directory=str(site)));t=threading.Thread(target=s.serve_forever,daemon=True);t.start();url='http://127.0.0.1:'+str(s.server_port)
checks={};errors=[];external=[];details={}
def check(k,ok,detail=None):
 checks[k]=bool(ok)
 if detail is not None:details[k]=detail
 print('PASS' if ok else 'FAIL',k,flush=True)
def json_download(page,selector,timeout=2500):
 with page.expect_download(timeout=timeout) as d:page.locator(selector).click()
 return json.loads(d.value.path().read_bytes())
def blocked(page,selector):
 try:
  with page.expect_download(timeout=1000) as d:page.locator(selector).click()
  return False
 except TimeoutError:return True
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(headless=True,executable_path=r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',args=['--no-first-run'])
  ctx=b.new_context(viewport={'width':1280,'height':800},accept_downloads=True)
  page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:external.append(urlsplit(r.url).hostname or 'other') if not r.url.startswith((url,'blob:','data:','file:')) else None)
  page.goto(url+'/estudio/softlab/index.html',wait_until='domcontentloaded',timeout=15000);page.locator('#sl-catalog [data-comp]').first.wait_for(timeout=10000)
  buttons=['#sl-json','#sl-part','#sl-glb','#sl-stl']
  check('valid_state_exports_enabled',all(page.locator(x).is_enabled() for x in buttons))
  old=json_download(page,'#sl-json')
  page.locator('[data-key=segments]').fill('4.5');expect(page.locator('#sl-error')).to_contain_text('segmentos inteiros')
  check('invalid_state_disables_all_four_export_controls',all(page.locator(x).is_disabled() for x in buttons))
  check('invalid_state_clears_stale_visual_indicators',all('indispon' in page.locator(x).inner_text().lower() for x in ['#sl-comparison','#sl-audit','#sl-details']))
  def force_block(selector):
   try:
    with page.expect_download(timeout=1000):page.locator(selector).evaluate('(el)=>el.onclick()')
    return False
   except TimeoutError:return True
  check('forced_invalid_catalog_handler_no_download',force_block('#sl-part'))
  check('forced_invalid_report_handler_no_download',force_block('#sl-json'))
  page.locator('#sl-reset').click();check('valid_reset_reenables_controls',all(page.locator(x).is_enabled() for x in buttons) and page.locator('#sl-error').inner_text()=='')
  fresh=json_download(page,'#sl-json');catalog=json_download(page,'#sl-part')
  check('restored_json_native_and_current',fresh['schema']==old['schema'] and fresh['parameters']==old['parameters'] and len(catalog)==14)
  page.locator('#sl-view').evaluate("(s)=>{let o=document.createElement('option');o.value='arm-bino';o.textContent='QA invalid Bino route';s.append(o);s.value=o.value;s.dispatchEvent(new Event('change'));}")
  check('unverified_bino_route_stays_blocked', 'vista inválida' in page.locator('#sl-error').inner_text() and all(page.locator(x).is_disabled() for x in buttons))
  page.locator('#sl-view').evaluate("(s)=>{s.querySelector('[value=arm-bino]').remove();s.value='assembly';s.dispatchEvent(new Event('change'));}")
  check('recover_to_valid_native_preview',page.locator('#sl-error').inner_text()=='' and all(page.locator(x).is_enabled() for x in buttons))
  page.locator('[data-comp=soft-spine]').click()
  page.screenshot(path=str(out/'softlab-ui.png'),full_page=True)
  check('zero_js_exceptions',not errors,errors)
  check('zero_external_requests_observed',not external,{'count':len(external),'hosts':sorted(set(external))})

  ctx.close();b.close()
except Exception as e:
 check('ui_harness_completed',False,repr(e));print(repr(e),flush=True)
finally:
 s.shutdown();t.join(3);s.server_close()
 proof={'schema':'roboficina.softlab-invalid-export-candidate/1','source':'d2450e7a8f93699671725e28f0bc424a1a88e88c','source_blobs':actual,'checks':checks,'passed':sum(checks.values()),'total':len(checks),'details':details,'scope':'Actual standalone SoftLab UI in isolated headless Edge, 14 virtual component buttons, native shared catalog, JSON export only. No physical hardware, motor commands, fabrication export, Bino source or integration, BMO identity not substituted, no installed program/main route/AV bypass/private data. DOM tamper negative only.'}
 (out/'BIM-ROBOFICINA-SOFTLAB-UI.json').write_text(json.dumps(proof,ensure_ascii=False,indent=2),encoding='utf8');print('RESULT',proof['passed'],proof['total'],flush=True)


