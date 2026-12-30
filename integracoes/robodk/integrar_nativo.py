from pathlib import Path
import hashlib,json,os,sys,shutil,subprocess
r=Path(os.environ['ROBOFICINA_RDK_ROOT']);out=r/'07-ESTUDO-ROBOFICINA'; install=Path(os.environ['ROBOFICINA_NATIVE'])
assert (install/'nucleo/nucleo_app.py').is_file() and install.name=='PROGRAMA'
sys.path.insert(0,str(out))
from ingestao_nativa import catalogo, sha
os.environ['NUCLEO_GEP_DIR']=str(out/'CANDIDATO/GEP')
sys.path.insert(0,str(install/'nucleo'))
from nucleo_app import Programa
c=catalogo(r)
src=install/'web/estudio/estudio.js'; new=install/'web/estudio/acervo_robodk.js'; data=install/'DADOS'
before={x:sha(data/x) for x in ('estado.json','projetos.json') if (data/x).exists()}
original=src.read_text(encoding='utf8')
a="const TELAS = {";b="const LIVRES = ["; nav='<span class="nome">E-Lab</span></button></nav>'
patched=original
if "acervo: ['Acervo RoboDK'" not in patched:
    assert all(patched.count(x)==1 for x in (a,b,nav))
    patched=patched.replace(a,a+"\n  acervo: ['Acervo RoboDK', 'livro', () => import('./acervo_robodk.js')],",1)
    patched=patched.replace(b,b+"'acervo', ",1)
    btn='<button class="et @@{t === \'acervo\' ? \'on\' : \'\'}" data-ir="acervo" title="Acervo RoboDK: referências externas, esteiras e sensores">@@{ic(\'livro\')}<span class="nome">Acervo</span></button>'.replace('@@',chr(36))
    patched=patched.replace(nav,nav.replace('</nav>',btn+'</nav>'),1)
back=out/'backup-incremental';back.mkdir(exist_ok=True)
if not (back/'estudio.js').exists():shutil.copy2(src,back/'estudio.js')
(out/'estudio-integrado.mjs').write_text(patched,encoding='utf8')
node=shutil.which('node')
if node:subprocess.run([node,'--check',str(out/'estudio-integrado.mjs')],check=True)
pr=Programa('roboficina','ROBOFICINA',str(install),0,'acervo-v1')
def edges(rf):
    yield 'hash_verificado','integridade:sha256'
    yield 'classificar','familia:'+rf['grupo']
    yield 'proveniencia','fonte:robodk'
    yield 'avaliar_fabricabilidade','fabricacao:nao_validada'
    if rf['evidencia_api']['status']=='lido':
        yield 'leitura_api_oficial','evidencia:simulacao'
        for i in rf['evidencia_api']['arvore']:
            if i.get('graus_liberdade') is not None:yield 'classificar_gdl','gdl:'+str(i['graus_liberdade'])
            if i.get('tipo')=='ferramenta':yield 'classificar_elemento','elemento:ferramenta'
    if rf['evidencia_api']['status']=='falha':yield 'registrar_falha_tecnica','evidencia:api_falhou'
    for a in rf['aplicacoes']:yield 'aplicacao','aplicacao:'+a
records=[]
for rf in c['fichas']:
    o=rf['id']
    for a,d in set(edges(rf)):
        evt=hashlib.sha256((o+'\0'+a+'\0'+d).encode()).hexdigest()
        records.append((o,a,d,evt))
with pr.local.uso.grafo() as g:
    previous={x['event_id'] for x in g.exportar_mnemos()};stats0=g.estatisticas()
    for o,a,d,e in records:
        g.registrar(o,a,d,a!='registrar_falha_tecnica',evento_id=e,contexto={'fonte':'RoboDK', 'protocolo':'ingestao técnica; não feedback do usuário'})
    stats1=g.estatisticas()
    for o,a,d,e in records:g.registrar(o,a,d,a!='registrar_falha_tecnica',evento_id=e)
    stats2=g.estatisticas()
    afterids={x['event_id'] for x in g.exportar_mnemos()}
    assert previous<=afterids and all(e in afterids for _,_,_,e in records)
    assert stats1==stats2
pr.api('/api/estado/gravar',{'slot':'acervo_robodk','estado':c})
assert pr.api('/api/estado/ler',{'slot':'acervo_robodk'})['estado']==c
assert src.read_text(encoding='utf8')==original
for dest,txt in ((new,(out/'acervo_robodk.js').read_text(encoding='utf8')),(src,patched)):
    tmp=dest.with_suffix('.acervo.tmp');tmp.write_text(txt,encoding='utf8');tmp.replace(dest)
assert all(sha(data/x)==h for x,h in before.items())
report=dict(fichas=c['total'],api_lidos=c['api_lidos'],api_falhas=sum(x['evidencia_api']['status']=='falha' for x in c['fichas']),grafo_antes=stats0,grafo_depois=stats1,eventos_acervo=len(records),anteriores_preservados=len(previous),idempotente=stats1==stats2,projetos_e_estado_preservados=True,interface_sha256=sha(new),estudio_sha256=sha(src),teste_sintaxe_node=bool(node))
(out/'prova-integracao-nativa.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8')
print(json.dumps(report,ensure_ascii=False))
