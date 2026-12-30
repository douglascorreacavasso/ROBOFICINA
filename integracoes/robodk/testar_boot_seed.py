import hashlib,json,os,pathlib,shutil,socket,subprocess,sys,time,urllib.request,zipfile,sqlite3
root=pathlib.Path(os.environ['RF_ROOT']);install=pathlib.Path(os.environ['RF_INSTALL'])
out=root/'07-ESTUDO-ROBOFICINA';pkg=out/'PACOTE-SEED-R50'
patch_files=['PROGRAMA/main.py','PROGRAMA/experiencia/__init__.py','PROGRAMA/experiencia/reaplicar_seed.py','PROGRAMA/experiencia/seed-experiencia-20261230.json']
archive=out/'ROBOFICINA-R50-EXPERIENCIA-OVERLAY-QA.zip'
with zipfile.ZipFile(archive,'w',compression=zipfile.ZIP_DEFLATED) as z:
    for rel in patch_files:z.write(pkg/rel,rel)
qa=out/'QA-BOOT-SEED-R50'
if qa.exists():raise RuntimeError('QA path already exists, do not overwrite')
qa.mkdir();with_dir=qa/'PROGRAMA';with_dir.mkdir()
for name in ('preflight.py','nucleo','web','oficina_mecanica'):
    src=install/name;dst=with_dir/name
    if src.is_dir():shutil.copytree(src,dst,ignore=shutil.ignore_patterns('__pycache__'))
    elif src.is_file():shutil.copy2(src,dst)
with zipfile.ZipFile(archive) as z:
    assert set(z.namelist())==set(patch_files);z.extractall(qa)
# No host motor or current user app: candidate dedicated endpoint and isolated paths.
env=os.environ.copy();env['NUCLEO_GEP_DIR']=str(qa/'GEP');env['ROBOFICINA_NUCLEO']=str(with_dir/'nucleo');env['ROBOFICINA_MOTOR3D']=str(qa/'motor-desativado-no-QA');env['PYTHONDONTWRITEBYTECODE']='1'
port=0
with socket.socket() as s:
    s.bind(('127.0.0.1',0));port=s.getsockname()[1]
env['ROBOFICINA_PORTA']=str(port)
logpath=qa/'boot.log'
url='http://127.0.0.1:'+str(port)
def request(path,d=None):
    req=urllib.request.Request(url+path,data=None if d is None else json.dumps(d).encode(),headers={'Content-Type':'application/json'})
    with urllib.request.urlopen(req,timeout=5) as r:return r.read()
def start():
    log=logpath.open('ab')
    p=subprocess.Popen([sys.executable,'-B',str(with_dir/'main.py'),'--sem-janela'],cwd=with_dir,env=env,stdout=log,stderr=subprocess.STDOUT)
    deadline=time.monotonic()+180
    while time.monotonic()<deadline:
        if p.poll() is not None:log.close();raise RuntimeError('app candidato nao abriu: '+logpath.read_text(errors='replace')[-2000:])
        try:
            if json.loads(request('/api/ping'))['app']=='roboficina':return p,log
        except Exception:time.sleep(.5)
    p.terminate();p.wait();log.close();raise RuntimeError('timeout')
def stop(pl):
    p,log=pl;p.terminate();p.wait(timeout=20);log.close()
data=with_dir/'DADOS';db=data/'grafo-aprendizado.sqlite'
def stats():
    # app stopped; SQLite native graph module; not modifying existing app
    sys.path.insert(0,str(with_dir/'nucleo'))
    from grafo_aprendizado import GrafoAprendizado
    g=GrafoAprendizado(str(db),'roboficina')
    try:return g.estatisticas()
    finally:g.fechar()
clean=start()
try:
    assert b'<html' in request('/').lower()
    slot=json.loads(request('/api/estado/ler',{'slot':'acervo_robodk'}))['estado'];assert slot['total']==91
    # Deliberately create independent project/setting through real native HTTP only.
    for name,obj in [('projetos',{'teste_upgrade':{'valor':123}}),('estado',{'teste_upgrade':True})]:
        assert json.loads(request('/api/estado/gravar',{'slot':name,'estado':obj}))['gravado']
finally:stop(clean)
before=stats();assert before['eventos']==676 and before['arestas']==676
from grafo_aprendizado import GrafoAprendizado
g=GrafoAprendizado(str(db),'roboficina')
try:g.registrar('qa_estado_anterior','qa_acao_anterior','qa_destino_anterior',True,evento_id='qa-upgrade-preservar')
finally:g.fechar()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
prior={x:sha(data/x) for x in ('estado.json','projetos.json')}
upgrade=start()
try:
    slot2=json.loads(request('/api/estado/ler',{'slot':'acervo_robodk'}))['estado'];assert slot2==slot
    assert all(sha(data/x)==h for x,h in prior.items())
finally:stop(upgrade)
after=stats();assert after['eventos']==677 and after['arestas']==677
log=logpath.read_text(encoding='cp1252',errors='replace')
assert '676 novos eventos (0 preservados)' in log and '0 novos eventos (677 preservados)' in log,log
result={'pacote_overlay':archive.name,'arquivos_incluidos':patch_files,'boot_real_main_py':True,'http_ping_nativo':True,'index_http_servido':True,'perfil_limpo':before,'upgrade_grafo':after,'projetos_e_estado_preservados_sha256':True,'bootstrap_automatico':True,'idempotencia':True,'logs_boot': [l for l in log.splitlines() if 'novos eventos' in l]}
(out/'PROVA-BOOT-SEED-R50.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8');print(json.dumps(result,ensure_ascii=True))
