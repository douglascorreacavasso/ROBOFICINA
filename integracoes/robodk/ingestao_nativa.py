"""Adaptador de acervo: hashes + referências oficiais + leitura opcional da API RoboDK.
Não carrega mecanismos no hardware, não executa scripts, não publica modelos."""
import argparse, collections, hashlib, json, os, pathlib, sys
from urllib.parse import urlparse
def sha(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def read(p):return json.loads(p.read_text(encoding='utf-8-sig'))
def catalogo(root):
    m=root/'CATALOGO-ROBODK-20261230.json'
    src=read(m); checkpoint=root/'07-ESTUDO-ROBOFICINA'/'checkpoint-api.json'
    raw=read(checkpoint) if checkpoint.exists() else {}
    scans={x['sha256']:x for x in raw.get('itens',[])} if raw.get('manifest_sha256')==sha(m) else {}
    files=[]; seen=set()
    for r in src['selection']:
        h=r['sha256']; p=(root/r['relative_file']).resolve()
        assert p.is_relative_to(root.resolve()) and p.is_file() and h==sha(p) and p.stat().st_size==r['bytes']
        if h in seen: continue
        seen.add(h); a=scans.get(h,{})
        assert urlparse(r['url']).scheme=='https' and urlparse(r['url']).hostname=='cdn.robodk.com'
        files.append(dict(id='robodk-'+h, nome=r['name'], nome_oficial=r.get('official_name'), fabricante=r.get('B'), modelo=r.get('M'),
            grupo=r['group'], formato=p.suffix, tipo='referencia_simulacao', finalidade=r['reason'], fonte=r['url'],
            arquivo=r['relative_file'], sha256=h, bytes=r['bytes'], integridade='sha256_verificado',
            aplicacoes=r.get('applications') or [], ficha_catalogo={'tipo':r.get('T'),'eixos':r.get('A'),'alcance_mm':r.get('R'),'carga_kg':r.get('P'),'massa_kg':r.get('W'),'repetibilidade_mm':r.get('E')},
            evidencia_api={'status':a.get('status_api','pendente'), 'contagem_itens':a.get('contagem_itens',{}), 'arvore':a.get('arvore',[]), 'erros_campos':a.get('erros_campos',[]),'erro':a.get('erro')},
            fabricacao={'bom':'nao_disponibilizada','firmware':'nao_disponibilizado','cad_fabricavel':'nao_validado','movimentos':'nao_executados'},
            licenca='Referência externa; não autoriza redistribuição; consultar licença da fonte.'))
    return {'versao':1,'titulo':'Acervo RoboDK - referências de simulação','manifest_sha256':sha(m),'total':len(files),
        'api_lidos':sum(x['evidencia_api']['status']=='lido' for x in files),'grupos':dict(collections.Counter(x['grupo'] for x in files)),
        'fichas':files,'ajuda':{'esteiras':['Conveyor Belt (2m)','Conveyor Belt (4.5m)','Conveyor Belt Assembly (2m)','Conveyor Belt Wide (2m)','Conveyor Roller (2m)','Conveyor Niryo Ned 2'],
            'texto':'Modelos de correia, roletes e esteiras; estações com sensores são referências de simulação. Não há gerador paramétrico RoboDK comprovado nesta integração. Para fabricar, projetar estrutura, tensão, acionamento, proteções, sensores e segurança, validar dimensões e BOM próprios. Uma ficha de simulação não é projeto fabricável.'}}
def ingest(pr, c):
    for r in c['fichas']:
        o=r['id']; edges=[('hash_verificado','integridade:sha256'),('classificar','familia:'+r['grupo']),('proveniencia','fonte:robodk'),('avaliar_fabricabilidade','fabricacao:nao_validada')]
        if r['evidencia_api']['status']=='lido':
            edges.append(('leitura_api_oficial','evidencia:simulacao'))
            for item in r['evidencia_api']['arvore']:
                if item.get('graus_liberdade') is not None:edges.append(('classificar_gdl','gdl:'+str(item['graus_liberdade'])))
                if item.get('tipo')=='ferramenta':edges.append(('classificar_elemento','elemento:ferramenta'))
        for a in r['aplicacoes']: edges.append(('aplicacao','aplicacao:'+a))
        for a,d in set(edges):
            evt=hashlib.sha256((o+'\0'+a+'\0'+d).encode()).hexdigest()
            if pr.local.uso.passo(a,True,origem=o,destino=d,evento_id=evt) is None: raise RuntimeError('grafo nativo recusou evento')
    pr.api('/api/estado/gravar',{'slot':'acervo_robodk','estado':c})
    got=pr.api('/api/estado/ler',{'slot':'acervo_robodk'})['estado']
    assert got==c
    with pr.local.uso.grafo() as g:
        return g.estatisticas()
def main():
    p=argparse.ArgumentParser();p.add_argument('--root',required=True);p.add_argument('--app',required=True);p.add_argument('--nucleo',required=True);a=p.parse_args()
    root=pathlib.Path(a.root); app=pathlib.Path(a.app)
    os.environ['NUCLEO_GEP_DIR']=str(app/'GEP')
    sys.path.insert(0,a.nucleo)
    from nucleo_app import Programa
    pr=Programa('roboficina','ROBOFICINA',str(app),47981,'acervo-v1')
    c=catalogo(root)
    first=ingest(pr,c); second=ingest(pr,c)
    assert first==second,(first,second)
    assert len({r['sha256'] for r in c['fichas']})==c['total']==len(read(root/'CATALOGO-ROBODK-20261230.json')['selection'])
    assert all(x in {r['nome'] for r in c['fichas']} for x in c['ajuda']['esteiras'])
    report={'fichas':c['total'],'api_lidos':c['api_lidos'],'grupos':c['grupos'],'grafo':first,'idempotencia':True,'api_estado_roundtrip':True,'esteiras':len(c['ajuda']['esteiras'])}
    with (app/'prova-ingestao.json').open('w',encoding='utf8') as f:json.dump(report,f,ensure_ascii=False,indent=2)
    print(json.dumps(report,ensure_ascii=False))
if __name__=='__main__':main()
