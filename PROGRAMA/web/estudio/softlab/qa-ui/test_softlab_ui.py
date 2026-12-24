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
  check('actual_isolated_softlab_entrypoint',page.locator('#sl-canvas').count()==1 and page.locator('#sl-error').inner_text()=='')
  warning=page.locator('.softlab .warn').inner_text()
  check('visible_nonhardware_scope',all(x in warning.lower() for x in ['virtual','sem pressão física','fabricação','comando de robô']))
  check('bino_unidentified_not_bmo', 'Bino sem modelo confirmado' in warning and 'referência BMO' in warning and 'bino' not in page.locator('#sl-view').inner_text().lower())
  ids=page.locator('#sl-catalog [data-comp]').evaluate_all('(els)=>els.map(x=>x.dataset.comp)')
  check('exact_14_native_component_buttons',len(ids)==14 and len(set(ids))==14)
  sigs=[];refs=0;all_ui=True
  for id in ids:
   page.locator('[data-comp="'+id+'"]').click()
   d=page.locator('#sl-details').inner_text();yes=page.locator('#sl-error').inner_text()=='' and page.locator('#sl-view').input_value()=='component' and page.locator('[data-comp="'+id+'"]').evaluate('(x)=>x.classList.contains("on")')
   all_ui=all_ui and yes
   refs+=int('referência compartilhada confirmada' in d)
   sigs.append(hashlib.sha256(page.locator('#sl-canvas').evaluate('(x)=>x.toDataURL()').encode()).hexdigest())
  check('all_14_component_visual_views_work',all_ui and len(set(sigs))>=10,{'distinct_canvas_hashes':len(set(sigs))})
  check('all_8_real_shared_refs_confirmed',refs==8,refs)
  report=json_download(page,'#sl-json');check('native_json_report_selected_component',report['schema']=='roboficina.softlab.report/1' and report['view']=='component' and report['component']['id']==ids[-1] and 'not hardware' in report['scope'])
  catalog=json_download(page,'#sl-part');check('native_catalog_json_visual_only',len(catalog)==14 and all(c['schema']=='roboficina.softlab.component/1' and c.get('mass_g') is None and c.get('ratings') is None for c in catalog))
  page.locator('#sl-view').select_option('assembly');page.locator('#sl-mode').select_option('servo');page.locator('[data-key=angle]').fill('0')
  check('virtual_ui_parameter_and_mode_update',page.locator('#sl-error').inner_text()=='' and page.locator('#sl-comparison tbody tr').count()==3)
  neutral=json_download(page,'#sl-json');check('native_report_bound_to_current_ui_values',neutral['mode']=='servo' and neutral['parameters']['angle']==0 and neutral['parameters']['pressureGain'] is None and neutral['parameters']['tensionLimitN'] is None)
  check('no_physical_calibration_invented',all(c['pressureStatus']=='indeterminado' and c['tensionStatus']=='indeterminado' for c in neutral['comparison']))
  page.locator('[data-key=segments]').fill('4.5');expect(page.locator('#sl-error')).to_contain_text('Parâmetro inválido')
  check('invalid_input_report_export_blocked',blocked(page,'#sl-json'))
  check('invalid_input_catalog_export_blocked',blocked(page,'#sl-part'))
  page.locator('#sl-reset').click();expect(page.locator('#sl-error')).to_have_text('')
  check('recover_after_invalid_input',json_download(page,'#sl-json')['parameters']['segments']==8)
  # Simulate tampered selection, not a supported Bino route; never substitute BMO.
  page.locator('#sl-view').evaluate("(s)=>{let o=document.createElement('option');o.value='arm-bino';o.textContent='QA invalid Bino route';s.append(o);s.value=o.value;s.dispatchEvent(new Event('change'));}")
  check('tampered_bino_route_refused', 'vista inválida' in page.locator('#sl-error').inner_text() and blocked(page,'#sl-json'))
  page.locator('#sl-view').evaluate("(s)=>{s.querySelector('[value=arm-bino]').remove();s.value='assembly';s.dispatchEvent(new Event('change'));}")
  check('recover_after_bino_tamper',page.locator('#sl-error').inner_text()=='')
  page.locator('[data-comp=soft-spine]').click();page.screenshot(path=str(out/'softlab-ui.png'),full_page=True)
  page.set_viewport_size({'width':390,'height':844});check('mobile_no_horizontal_overflow',page.evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'),page.evaluate('({width:innerWidth,scroll:document.documentElement.scrollWidth})'))
  check('zero_js_exceptions',not errors,errors)
  check('zero_external_requests_observed',not external,{'count':len(external),'hosts':sorted(set(external))})
  ctx.close();b.close()
except Exception as e:
 check('ui_harness_completed',False,repr(e));print(repr(e),flush=True)
finally:
 s.shutdown();t.join(3);s.server_close()
 proof={'schema':'roboficina.softlab-headless-ui/1','source':'d2450e7a8f93699671725e28f0bc424a1a88e88c','source_blobs':actual,'checks':checks,'passed':sum(checks.values()),'total':len(checks),'details':details,'scope':'Actual standalone SoftLab UI in isolated headless Edge, 14 virtual component buttons, native shared catalog, JSON export only. No physical hardware, motor commands, fabrication export, Bino source or integration, BMO identity not substituted, no installed program/main route/AV bypass/private data. DOM tamper negative only.'}
 (out/'BIM-ROBOFICINA-SOFTLAB-UI.json').write_text(json.dumps(proof,ensure_ascii=False,indent=2),encoding='utf8');print('RESULT',proof['passed'],proof['total'],flush=True)

