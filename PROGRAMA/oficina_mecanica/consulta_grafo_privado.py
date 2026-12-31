"""Consulta exclusiva ao grafo candidato privado e fechado, sem tocar base ativa."""
import hashlib,re,sqlite3
from pathlib import Path
SCHEMA="roboficina.grafo-estudos/1"
# Revisão de estudos explicitamente selecionada, nunca caminho livre do solicitante.
REVISOES={"R54":"grafo-R54-candidato.sqlite","R54-integral":"grafo-estudos-revisao-integral-candidato.sqlite"}
def executar(entrada=None,parametros=None):
    try:
        d=entrada if isinstance(entrada,dict) else {}
        if d.get("operacao")=="design_conhecimento":
            from .consulta_design_engenharia import executar as consultar_design
            return consultar_design(d)
        rev=d.get("revisao","R54-integral"); ident=d.get("id","planetario")
        if rev not in REVISOES or not isinstance(ident,str) or not re.fullmatch("[a-z0-9_]{1,50}",ident): raise ValueError("revisão ou mecanismo inválido")
        p=Path.home()/"Downloads"/"ROBOFICINA-estudos-mecanicos-candidato-R1"/REVISOES[rev]
        if not p.is_file(): return {"schema":SCHEMA,"estado":"indisponivel","revisao":rev}
        if p.with_name(p.name+"-wal").exists(): return {"schema":SCHEMA,"estado":"aguardar_checkpoint","revisao":rev}
        before=hashlib.sha256(p.read_bytes()).hexdigest()
        c=sqlite3.connect(p.resolve().as_uri()+"?mode=ro&immutable=1",uri=True,timeout=1)
        try:
            c.execute("PRAGMA query_only=ON")
            n=None
            for ns in ("mecR54:","mecR53:"):
                q=ns+ident
                if c.execute("SELECT 1 FROM arestas WHERE origem=? AND acao='juntas' LIMIT 1",(q,)).fetchone(): n=q;break
            if not n: return {"schema":SCHEMA,"estado":"ausente","revisao":rev,"id":ident}
            src=c.execute("SELECT origem,acao,destino FROM arestas WHERE (origem LIKE 'figR53:%' OR origem LIKE ?) AND destino LIKE ? LIMIT 40",(n+":fonte:%",n+":peca:%")).fetchall()
            chain=[n]; edges=[]
            for a in ("juntas","eixos","fundamenta","sintetiza","testa"):
                q=c.execute("SELECT origem,acao,destino FROM arestas WHERE origem=? AND acao=? ORDER BY destino LIMIT 1",(chain[-1],a)).fetchone()
                if not q:break
                edges.append(q);chain.append(q[2])
            docs=c.execute("SELECT origem,acao,destino FROM arestas WHERE origem LIKE 'doc_estudo:%' AND destino=? LIMIT 50",(n,)).fetchall()
            out={"schema":SCHEMA,"paginas_documentais":docs,"estado":"cadeia_completa" if len(chain)==6 and src else "parcial","revisao":rev,"id":ident,"cadeia":chain,"arestas":edges,"fontes":src,"fisico":False,"grafo_alterado":False,"sha256":before}
        finally:c.close()
        if hashlib.sha256(p.read_bytes()).hexdigest()!=before: return {"schema":SCHEMA,"estado":"alteracao_concorrente","revisao":rev}
        return out
    except (TypeError,ValueError,OSError,sqlite3.Error) as e: return {"schema":SCHEMA,"estado":"bloqueado","erro":str(e)[:150],"grafo_alterado":False}
