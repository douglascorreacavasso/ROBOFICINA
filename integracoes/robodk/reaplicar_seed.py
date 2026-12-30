"""Replay offline de seed de fatos técnicos. Sem modelos, rede, execução ou feedback humano."""
import argparse, collections, hashlib, json, os, pathlib, re, sys
from urllib.parse import urlparse
def evento_id(o,a,d):
    return hashlib.sha256((o+'\0'+a+'\0'+d).encode()).hexdigest()
def aplicar(pr,seed):
    if seed.get('schema')!='roboficina-acervo-robodk-experiencia-v1':raise ValueError('schema inválido')
    refs=seed['fichas']
    if len(refs)!=seed['total_fichas'] or len({r['sha256'] for r in refs})!=len(refs):raise ValueError('fichas inválidas')
    records=[]; fichas=[]
    for f in refs:
        h=f['sha256'];o='robodk-'+h;m=f['metadados']
        if not re.fullmatch('[a-f0-9]{64}',h) or urlparse(f['fonte']).netloc!='cdn.robodk.com':raise ValueError('proveniência inválida')
        for a,d,s in f['eventos']:
            if not isinstance(a,str) or not isinstance(d,str) or not isinstance(s,bool):raise ValueError('evento inválido')
            records.append((o,a,d,s))
        fichas.append({'id':o,'sha256':h,'nome':f['nome'],'grupo':f['grupo'],'fonte':f['fonte'],'formato':f['formato'],'tipo':'referencia_simulacao','arquivo':None,'integridade':'sha256 verificado no estudo de origem; arquivo não incluso','evidencia_api':{'status':f['status_api'],'arvore':[],'contagem_itens':{},'erro':None,'observacao':'Resultado histórico do estudo; geometria e limites detalhados não acompanham o seed.'},'fabricacao':{'bom':'nao_disponibilizada','firmware':'nao_disponibilizado','cad_fabricavel':'nao_validado','movimentos':'nao_executados'},**m})
    if len(records)!=seed['total_eventos'] or len({evento_id(o,a,d) for o,a,d,s in records})!=len(records):raise ValueError('eventos inválidos')
    with pr.local.uso.grafo() as g:
        old={x['event_id'] for x in g.exportar_mnemos()}
        for o,a,d,s in records:g.registrar(o,a,d,s,evento_id=evento_id(o,a,d),contexto={'fonte':'seed técnico versionado; não feedback do usuário'})
        now={x['event_id'] for x in g.exportar_mnemos()}
        assert old<=now and all(evento_id(o,a,d) in now for o,a,d,s in records)
        stats=g.estatisticas()
    old_slot=pr.api('/api/estado/ler',{'slot':'acervo_robodk'})['estado']
    catalog=old_slot or {'versao':1,'titulo':'Acervo RoboDK - referências de simulação','fichas':[],'ajuda':{'esteiras':['Conveyor Belt (2m)','Conveyor Belt (4.5m)','Conveyor Belt Assembly (2m)','Conveyor Belt Wide (2m)','Conveyor Roller (2m)','Conveyor Niryo Ned 2'],'texto':'Referências de correias, roletes, sensores e estações. O seed não inclui geometria, firmware, BOM ou modelos de fabricação.'}}
    existentes={r['id'] for r in catalog['fichas']}
    catalog['fichas'].extend(r for r in fichas if r['id'] not in existentes)
    catalog['total']=len(catalog['fichas']);catalog['api_lidos']=sum(r['evidencia_api']['status']=='lido' for r in catalog['fichas']);catalog['grupos']=dict(collections.Counter(r['grupo'] for r in catalog['fichas']))
    if not old_slot or len(existentes)!=len(catalog['fichas']):pr.api('/api/estado/gravar',{'slot':'acervo_robodk','estado':catalog})
    assert pr.api('/api/estado/ler',{'slot':'acervo_robodk'})['estado']==catalog
    return {'novos_eventos':len(now-old),'eventos_preservados':len(old),'fichas':catalog['total'],'grafo':stats}
def main():
    p=argparse.ArgumentParser();p.add_argument('--seed',required=True);p.add_argument('--app',required=True);p.add_argument('--nucleo',required=True);a=p.parse_args()
    app=pathlib.Path(a.app);data=app/'DADOS';before={x:(data/x).read_bytes() for x in ('projetos.json','estado.json') if (data/x).exists()}
    os.environ['NUCLEO_GEP_DIR']=str(app/'GEP');sys.path.insert(0,a.nucleo)
    from nucleo_app import Programa
    pr=Programa('roboficina','ROBOFICINA',str(app),0,'acervo-seed-v1')
    seed=json.loads(pathlib.Path(a.seed).read_text(encoding='utf-8-sig'))
    first=aplicar(pr,seed);second=aplicar(pr,seed)
    assert second['novos_eventos']==0 and second['grafo']==first['grafo']
    assert all((data/x).read_bytes()==val for x,val in before.items())
    print(json.dumps({'primeira_importacao':first,'repeticao':second,'projetos_estado_preservados':True},ensure_ascii=False))
if __name__=='__main__':main()
