# -*- coding: utf-8 -*-
"""RoboDK official API metadata-only scan. No motion, drivers, program run, source or mesh export."""
import os, sys, json, socket, hashlib, time, pathlib, collections, re, traceback
ROOT = pathlib.Path(os.environ['ROBOFICINA_RDK_ROOT']).resolve()
OUT = ROOT / '07-ESTUDO-ROBOFICINA'
PORT = 20791
ALLOWED = {'.robot','.rdk','.rdka','.tool','.sld'}
TYPES = {1:'estacao',2:'mecanismo',3:'referencial',4:'ferramenta',5:'objeto',6:'alvo',7:'curva',8:'programa_visual',9:'instrucao',10:'script_python_nao_executado',11:'usinagem',12:'ballbar',13:'calibracao',14:'iso9283',17:'pasta',18:'braco',19:'camera',20:'generico',21:'eixos',22:'notas'}
def sha(path):
    with path.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def path_checked(i):
    path = (ROOT / i['relative_file']).resolve()
    if not path.is_relative_to(ROOT) or path.suffix.lower() not in ALLOWED or not path.is_file(): raise ValueError('arquivo fora do acervo ou formato não permitido')
    return path
def mat(m):
    return [[round(float(v),6) for v in row] for row in m.rows]
def save_atomic(path,val):
    tmp=path.with_suffix(path.suffix+'.tmp');tmp.write_text(json.dumps(val,ensure_ascii=False,indent=2,allow_nan=False),encoding='utf-8');tmp.replace(path)
def inspect(rdk, path):
    if rdk.RunMode()!=1: raise RuntimeError('modo fora da simulação')
    
    try:
        loaded=rdk.AddFile(str(path))
        if not loaded.Valid(): raise ValueError('RoboDK informou retorno de importação inválido')
        tree=[]
        errors=[]
        for item in rdk.ItemList():
            ti=int(item.Type()); name=str(item.Name())[:180]
            parent = None
            if ti != 1:
                try:
                    p=item.Parent();parent=p.Name() if p.Valid() else None
                except Exception as exc:errors.append({'item':name,'campo':'parent','erro':str(exc)[:200]})
            d={'nome':name,'tipo_id':ti,'tipo':TYPES.get(ti,'desconhecido'),'pai':parent}
            # Only static data in installed simulator. Never move/set/connect to a physical device.
            if ti in (2,18,21) and not re.search(r'drone|quadcopter',str(path.name)+' '+name,re.I):
                try:
                    d['juntas_iniciais']=item.Joints().list()
                    d['juntas_home']=item.JointsHome().list()
                    lo,hi,typ=item.JointLimits()
                    d['limites_inferiores']=lo.list();d['limites_superiores']=hi.list()
                    d['tipo_junta_codigo_api']=typ
                    d['graus_liberdade']=len(d['juntas_iniciais'])
                    d['pose_base']=mat(item.Pose())
                    d['pose_ferramenta']=mat(item.PoseTool())
                    count=0
                    for k in range(min(24,d['graus_liberdade']+1)):
                        l=item.ObjectLink(k)
                        if l.Valid():count+=1
                    d['links_geometricos_validos']=count
                except Exception as exc:errors.append({'item':name,'campo':'juntas_links','erro':str(exc)[:200]})
            elif ti in (2,18,21):
                d['restricao']='drone: somente referência visual e classificação; sem detalhes de controle ou orientação'
            elif ti in (3,4,5,6,19):
                try:d['pose_local']=mat(item.Pose())
                except Exception as exc:errors.append({'item':name,'campo':'pose','erro':str(exc)[:200]})
            tree.append(d)
        total=collections.Counter(d['tipo'] for d in tree)
        return {'status_api':'lido','item_raiz':loaded.Name(),'tipo_raiz':int(loaded.Type()),'contagem_itens':dict(total),'arvore':tree,'erros_campos':errors,'modo':rdk.RunMode(),'movimento':False,'programas_executados':False}
    finally:
        pass

def main():
    OUT.mkdir(exist_ok=True)
    manifest=json.loads((ROOT/'CATALOGO-ROBODK-20261230.json').read_text(encoding='utf8'))
    entries=manifest['selection']; seen=set(); results=[]
    checkpoint=OUT/'checkpoint-api.json'
    if checkpoint.exists():
        old=json.loads(checkpoint.read_text(encoding='utf8'))
        if old.get('manifest_sha256')==sha(ROOT/'CATALOGO-ROBODK-20261230.json'):
            results=list(old['itens']);seen={x['sha256'] for x in results};print('RESUME',len(results),flush=True)
    manifest_hash=sha(ROOT/'CATALOGO-ROBODK-20261230.json')
    # Never connect to existing user RoboDK instance on port 20500.
    with socket.socket() as s:
        s.settimeout(.2)
        if s.connect_ex(('127.0.0.1',PORT))==0:raise RuntimeError('private port already occupied')
    sys.path.insert(0,os.environ.get('ROBODK_PYTHON_DIR',r'C:\RoboDK\Python'))
    from robodk.robolink import Robolink
    rdk=Robolink(port=PORT,args=['-NEWINSTANCE','-NOUI','-SKIPINI','-NOSPLASH','-EXIT_LAST_COM'],close_std_out=True,quit_on_close=True)
    try:
        if rdk.RunMode()!=1 or any(x.Type()!=1 for x in rdk.ItemList()):raise RuntimeError('private session not clean or simulation')
        print('START',len(entries),'mode',rdk.RunMode(),flush=True)
        for i,item in enumerate(entries,1):
            if item['sha256'] in seen:continue
            if len(results)>=int(os.environ.get('RDK_SCAN_LIMIT','91')):break
            row={k:item.get(k) for k in ('kind','name','official_name','file','group','reason','url','relative_file','sha256','bytes','B','M','T','A','R','P','W','E','applications')}
            try:
                path=path_checked(item); actual=sha(path)
                if actual!=item['sha256'] or path.stat().st_size!=item['bytes']:raise ValueError('hash/tamanho divergente')
                row['hash_verificado']=True
                started=time.monotonic()
                row.update(inspect(rdk,path));row['segundos_api']=round(time.monotonic()-started,3)
            except Exception as e:
                row.update(status_api='falha',erro=str(e)[:500],movimento=False,programas_executados=False)
                if isinstance(e,(ConnectionError,OSError)): print('CONNECTION LOST',str(e),flush=True)
            results.append(row);seen.add(item['sha256'])
            save_atomic(checkpoint,{'manifest_sha256':manifest_hash,'itens':results,'total':len(entries),'processados':len(results)})
            print(f"{i}/{len(entries)} {row['status_api']} {item['name']} {row.get('contagem_itens',row.get('erro',''))}",flush=True)
            break
        print('FINAL',collections.Counter(x['status_api'] for x in results),flush=True)
    finally:
        try:rdk.Disconnect()
        except Exception:rdk.QUIT_ON_CLOSE=False
if __name__=='__main__':main()
