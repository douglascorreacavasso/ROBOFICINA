# -*- coding: utf-8 -*-
"""Read-only design evidence lookup, no user-feedback scores and no CAD mutation."""
import hashlib,json,os,re,sqlite3
from pathlib import Path
SCHEMA="roboficina.design-conhecimento/1"
RULE_PREFIX="design:engenharia:regra:"
def _sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def _out(state,rev,**kw):
 return {"schema":SCHEMA,"estado":state,"revisao":rev,"aplicacao_automatica":False,"feedback_alterado":False,"grafo_alterado":False,"fisico":False,**kw}
def consultar(path,entrada,rev):
 """path is server-selected (not request data); candidate or active ROBOFICINA only."""
 d=entrada or {}
 if not isinstance(d,dict):return _out("bloqueado",rev,erro="entrada")
 if set(d)-{"operacao","id","revisao","limite"}:return _out("bloqueado",rev,erro="campo nao autorizado")
 if d.get("operacao","design_conhecimento")!="design_conhecimento":return _out("bloqueado",rev,erro="operacao")
 ident=d.get("id")
 if ident is not None and (not isinstance(ident,str) or not re.fullmatch(r"[a-z0-9_]{1,60}",ident)):
  return _out("bloqueado",rev,erro="id")
 limit=d.get("limite",8)
 if not isinstance(limit,int) or isinstance(limit,bool) or not 1<=limit<=50:return _out("bloqueado",rev,erro="limite")
 p=Path(path).resolve()
 if not p.is_file():return _out("indisponivel",rev)
 if any(Path(str(p)+s).exists() for s in ("-wal","-shm","-journal")):return _out("aguardar_checkpoint",rev)
 before=_sha(p);con=None
 try:
  con=sqlite3.connect(p.as_uri()+"?mode=ro&immutable=1",uri=True,timeout=1)
  con.execute("PRAGMA query_only=ON")
  params=["design:engenharia:indice","contem_regra"]
  sql="SELECT destino,contexto FROM eventos WHERE origem=? AND acao=?"
  if ident is not None:sql+=" AND destino=?";params.append(RULE_PREFIX+ident)
  sql+=" ORDER BY destino"
  regras=[]
  for dest,raw in con.execute(sql,params):
   if not dest.startswith(RULE_PREFIX):continue
   c=json.loads(raw or "{}")
   if not c.get("nao_e_rotulo_ml") or not c.get("nao_e_preferencia_usuario"):continue
   refs=[];alerts=[]
   entries=con.execute("SELECT origem,contexto FROM eventos WHERE destino=? AND acao='evidencia_ou_lacuna' ORDER BY origem,id",(dest,)).fetchall()
   accepted=[]
   for o,x in entries:
    z=json.loads(x or "{}")
    if not z.get("nao_e_rotulo_ml") or not z.get("nao_e_preferencia_usuario"):continue
    accepted.append((o,z))
   for o,z in accepted[:limit]:
    ref={"tipo":"documental_ou_simulacao","hash":z.get("hash") or z.get("asset_sha256") or z.get("pdf_sha256"),
         "fonte":z.get("fonte") or z.get("item") or "referencia_tecnica","localizador":z.get("tabelas") or z.get("paginas") or {},
         "classe":z.get("classe") or z.get("validacao") or "nao_homologado"}
    refs.append(ref)
   for _,z in accepted:
    for a in z.get("alertas",[]):
     if len(alerts)<limit:alerts.append(a)
    if z.get("discrepancia_catalogo") and len(alerts)<limit:
     alerts.append({"estado":"catalogo_vs_vetor_api","observacao":"verificar eixos passivos e quase fixos antes de inferir motores"})
   regras.append({"id":dest[len(RULE_PREFIX):],"descricao":c.get("descricao",""),"condicoes":["orientacao consultiva, evidencias documentais e simuladas","confirmar unidade, escala, materiais, carga e tolerancia no projeto real"],"referencias":refs,"referencias_total":len(accepted),"alertas":alerts,"nivel":"documental","nao_e_aprovacao":True})
  con.close();con=None
  if _sha(p)!=before or any(Path(str(p)+s).exists() for s in ("-wal","-shm","-journal")):return _out("alteracao_concorrente",rev)
  return _out("consultado" if regras else "ausente",rev,regras=regras,sha256=before)
 except (OSError,ValueError,sqlite3.Error,TypeError) as ex:return _out("bloqueado",rev,erro=str(ex)[:120])
 finally:
  if con is not None:con.close()
def executar(entrada=None):
 d=entrada or {};rev=d.get("revisao","ativo") if isinstance(d,dict) else "ativo"
 if rev=="ativo":
  loc=os.environ.get("LOCALAPPDATA")
  if not loc:return _out("indisponivel",rev)
  p=Path(loc)/"Programs"/"ROBOFICINA"/"PROGRAMA"/"DADOS"/"grafo-aprendizado.sqlite"
 elif rev=="design-candidato":
  p=Path.home()/"Downloads"/"ROBOFICINA-estudos-mecanicos-candidato-R1"/"ensaio-importacao-integral-documental.sqlite"
 else:return _out("bloqueado",rev,erro="revisao nao autorizada")
 if p.resolve()!=p.absolute():return _out("bloqueado",rev,erro="caminho redirecionado")
 return consultar(p,d,rev)
