"""Source-bound evidence exchange. No inference, catalog activation, or hardware."""
from pathlib import Path
from hashlib import sha256
import base64, json, re, math
from scanner_memoria import Memory, atomic, valid_hex, digest, LOCK
def hashbytes(b): return sha256(b).hexdigest()
def bounded(raw):
    if not isinstance(raw,str) or len(raw)>12_000_000: raise ValueError('fonte excede limite')
    b=base64.b64decode(raw,validate=True)
    if not b or len(b)>8*1024*1024: raise ValueError('fonte vazia/grande')
    return b
def analysis_id(r):
    return digest({k:v for k,v in r.items() if k not in ('seconds','asset_urls','analysis_id')})
def validate_report(r,source=None):
    if not isinstance(r,dict) or len(json.dumps(r,ensure_ascii=False))>4_000_000: raise ValueError('recibo inválido ou grande')
    if r.get('schema')!='roboficina.scanner-semantico/1': raise ValueError('schema de recibo não reconhecido')
    if r.get('analysis_id')!=analysis_id(r) or not valid_hex(r.get('source_sha256')) or not valid_hex(r.get('input_sha256')): raise ValueError('hash do recibo divergente')
    if source is not None and hashbytes(source)!=r['source_sha256']:raise ValueError('hash da fonte divergente')
    if not isinstance(r.get('parts'),list) or len(r['parts'])>128 or any(not isinstance(p,dict) or not isinstance(p.get('id'),str) or len(p['id'])>100 for p in r['parts']):raise ValueError('partes inválidas')
    return r
def route(data,d):
    # Data directory is owned by local application; path IDs below are generated/validated.
    if not isinstance(d,dict): raise ValueError('pedido inválido')
    root=Path(data)/'scanner-portatil-v1';root.mkdir(exist_ok=True)
    for n in ('sources','reports','memory','assemblies'):(root/n).mkdir(exist_ok=True)
    def load(aid):
        if not valid_hex(aid):raise ValueError('id inválido')
        r=json.loads((root/'reports'/(aid+'.json')).read_text(encoding='utf8'))
        if r.get('analysis_id')!=aid:raise ValueError('recibo divergente')
        return validate_report(r,(root/'sources'/(r['source_sha256']+'.bin')).read_bytes())
    action=d.get('action')
    with LOCK:
        if action=='capabilities':return {'schema':'roboficina.scanner-portatil/1','inference':False,'import_evidence':True,'memory':True,'motriz_contract':True,'assembly_reference':True,'fabrication':False}
        if action=='import':
            src=bounded(d.get('source_base64'));r=validate_report(d.get('report'),src)
            # External asset URL is never navigated or trusted. It is excluded from evidence digest.
            r={**r,'asset_urls':{}}
            a=r['analysis_id'];f=root/'sources'/(r['source_sha256']+'.bin')
            if f.exists() and hashbytes(f.read_bytes())!=r['source_sha256']:raise ValueError('fonte já corrompida')
            if not f.exists():f.write_bytes(src)
            report=root/'reports'/(a+'.json')
            if report.exists():return {'analysis_id':load(a)['analysis_id'],'state':'same_receipt_no_replay','native_inference':False}
            atomic(report,r,True)
            return {'analysis_id':a,'state':'imported_unverified_external','native_inference':False}
        if action=='memory':
            if not isinstance(d.get('request'),dict):raise ValueError('pedido inválido')
            m=Memory(root/'memory',load)
            return m.route(d['request'])
        if action=='contract':
            r=load(d.get('analysis_id'))
            p={'schema':'roboficina.motriz.request/1','analysis_id':r['analysis_id'],'source_sha256':r['source_sha256'],'scope':'scanner.geometric-evidence.consultive','requires_motriz_registry_resolution':True,'native_execution':False,'training':False,'fabrication':False,'motor_registration':False,'limits':['imported evidence; not independent recognition','do not infer mechanical joint, torque, pinout','resolve duplicates before registry']}
            p['contract_id']=digest(p);return p
        if action=='assembly_status':
            ident=d.get('id')
            if not isinstance(ident,str) or not re.fullmatch('[a-z0-9]{6,40}',ident):raise ValueError('projeto inválido')
            p=Path(data)/('prj_'+ident+'.json')
            if not p.is_file():raise ValueError('projeto inexistente')
            f=root/'assemblies'/(ident+'.json')
            if not f.exists():return {'status':'montagem_nao_verificada','declared_only':False}
            v=json.loads(f.read_text(encoding='utf8'))
            if v.get('id')!=ident or not valid_hex(v.get('sha256')) or not v.get('declared_only') or hashbytes((root/'sources'/(v['sha256']+'.bin')).read_bytes())!=v['sha256']:raise ValueError('referência divergente')
            return {'status':'montagem_declarada','reference':v,'declared_only':True}
        if action=='assembly_add':
            ident=d.get('id');source=d.get('source')
            if not isinstance(ident,str) or not re.fullmatch('[a-z0-9]{6,40}',ident) or not (Path(data)/('prj_'+ident+'.json')).is_file():raise ValueError('projeto inválido')
            if d.get('declared') is not True or not isinstance(source,str) or not source.strip() or len(source)>240:raise ValueError('fonte e declaração obrigatórias')
            raw=bounded(d.get('source_base64'))
            try:
                from PIL import Image
            except ImportError as exc:
                raise RuntimeError('Validador Pillow indisponível; referência não gravada') from exc
            import io
            with Image.open(io.BytesIO(raw)) as im:
                if im.format not in ('PNG','JPEG','WEBP') or min(im.size)<16 or math.prod(im.size)>3_000_000 or getattr(im,'n_frames',1)!=1:raise ValueError('imagem inválida')
                im.verify()
            h=hashbytes(raw);q=root/'sources'/(h+'.bin')
            if q.exists() and hashbytes(q.read_bytes())!=h:raise ValueError('fonte já corrompida')
            if not q.exists():q.write_bytes(raw)
            v={'schema':'roboficina.montagem-declarada/1','id':ident,'declared_only':True,'fabrication_verified':False,'source':source.strip(),'sha256':h}
            atomic(root/'assemblies'/(ident+'.json'),v,True);return v
        raise ValueError('ação não reconhecida')
