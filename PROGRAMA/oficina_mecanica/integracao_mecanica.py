"""Integração consultiva: CAIN R24 real quando instalado, fábricas por contratos inertes.
Não usa memória ativa, não chama hardware nem modifica dados dos programas.
"""
import hashlib,json,os,shutil,subprocess
from pathlib import Path
from .mecanismos_parametricos import executar as candidato
from .biomecanica import objeto,texto

SCHEMA="roboficina.circuito-mecanico/1"

def sha(x): return hashlib.sha256(json.dumps(x,sort_keys=True,allow_nan=False).encode()).hexdigest()

def consulta_cain(perfil):
    actions=[
        {"id":"inventariar","role":"evidencia","requires":[],"delta":[],"assign":[[0,1]]},
        {"id":"verificar_regras","role":"regra","requires":[[0,1,1]],"delta":[],"assign":[[1,1]]},
        {"id":"calcular_formulas","role":"formula","requires":[[0,1,1]],"delta":[],"assign":[[2,1]]},
        {"id":"receita_candidata","role":"receita","requires":[[1,1,1],[2,1,1]],"delta":[],"assign":[[3,1]]},
        {"id":"contraprova","role":"metacognicao","requires":[[3,1,1]],"delta":[],"assign":[[4,1]]}
    ]
    req={"version":3,"goal":"plan","id":perfil+"-circuito","context":{"domain":"robotica-civil","initial":[0]*5,"limits":[1]*5,"target":[[4,1,1]],"actions":actions,"horizon":5},"constraints":{"budget":120,"alternatives":2}}
    return req

def replay(req,path):
    if not isinstance(path,list) or len(path)>req["context"]["horizon"]: return False
    state=req["context"]["initial"][:]
    actions={a["id"]:a for a in req["context"]["actions"]}
    for n in path:
        a=actions.get(n)
        if a is None or not all(lo<=state[i]<=hi for i,lo,hi in a["requires"]): return False
        for i,v in a["assign"]: state[i]=v
    return all(lo<=state[i]<=hi for i,lo,hi in req["context"]["target"])

def cain(req):
    raiz=Path(os.environ.get("LOCALAPPDATA",""))/"Programs"/"CAIN Studio R24"/"_internal"/"planning"
    bridge=raiz/"bridge-r24.cjs"
    node=shutil.which("node")
    if not node or not bridge.is_file():
        return {"estado":"indisponivel","motivo":"Bridge R24 ou Node não localizado","request":req}
    try:
        # stdin único, memória vazia explícita; sem persistência.
        p=subprocess.run([node,"--permission","--allow-fs-read="+str(raiz),str(bridge)],
                         input=json.dumps({"action":"request","memory":{},"request":req}),encoding="utf-8",capture_output=True,timeout=5,check=False)
        r=json.loads(p.stdout)
        if p.returncode or not r.get("ok"): raise ValueError("bridge recusou")
        out=r["result"]; alts=out.get("alternatives",[])
        if not isinstance(alts,list) or not alts or not all(replay(req,a.get("path")) for a in alts): raise ValueError("plano ausente ou replay inválido")
        return {"estado":"proposta_reproduzida","request":req,"resultado":out,"sha_bridge":hashlib.sha256(bridge.read_bytes()).hexdigest(),"memoria":"vazia"}
    except (subprocess.SubprocessError,ValueError,KeyError,OSError) as e:
        return {"estado":"bloqueado","motivo":str(e)[:120],"request":req}

def executar(entrada=None,parametros=None):
    try:
        a=objeto(entrada if entrada is not None else {},"entrada")
        perfil=texto(a.get("perfil"),"perfil")
        r=candidato({"perfil":perfil})
        if r["estado"]=="entrada_rejeitada": raise ValueError("perfil não admitido")
        req=consulta_cain(perfil)
        cr=cain(req) if a.get("consultar_cain") is True else {"estado":"nao_solicitado","request":req}
        base={"perfil":perfil,"candidato":r["id"],"hash":r["sha256"],"fabricacao_liberada":False,"nivel_evidencia":"sintetico_conceitual"}
        contratos=[
            {"destino":"Fábrica de Regras","tipo":"restricoes","dados":{"arvore":r["cad"]["verificacao_arvore"],"lacunas":r["lacunas"]}},
            {"destino":"Fábrica de Fórmulas","tipo":"validacao_formula","dados":r["provas"]},
            {"destino":"Fábrica de Receitas","tipo":"sequencia_proposta","dados":{"planos":cr.get("resultado",{}).get("alternatives",[])}},
            {"destino":"Fábrica de Metacognição","tipo":"contraprovas","dados":{"lacunas":r["lacunas"],"regras":"não promover antes de colisão, torque e medições","fabricacao":False}}
        ]
        # As fábricas desktop não recebem escrita externa sem contrato verificado.
        contratos=[{**c,**base,"estado":"aguardando_contrato_externo","sha256":sha(c)} for c in contratos]
        out={"schema":SCHEMA,"estado":"consultivo","candidato":base,"cain":cr,"fabrica_contratos":contratos,"motor_provas":r["provas"].get("motores",[]),"autoriza_execucao":False,"promove_motor":False}
        out["sha256"]=sha(out); return out
    except (KeyError,ValueError,TypeError,OverflowError) as e:
        return {"schema":SCHEMA,"estado":"entrada_rejeitada","erro":str(e),"autoriza_execucao":False}
