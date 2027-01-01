"""Review-only text transformation; no filesystem writes or installation.
Use the installed/pinned source bytes only after native authorization. Prints neither
private identifiers nor contents. Generic public overlay carries no local mapping.
"""
import hashlib,re
from dataclasses import dataclass
class Refused(ValueError):pass
def sha(data):return hashlib.sha256(data).hexdigest()
def one(text,old,new):
 if text.count(old)!=1:raise Refused("host anchor missing or ambiguous")
 return text.replace(old,new,1)
def check(data,expected):
 if not re.fullmatch(r"[a-f0-9]{64}",expected) or sha(data)!=expected:raise Refused("host preimage changed")
def patch_hub(data,expected):
 check(data,expected);nl="\r\n" if b"\r\n" in data else "\n";text=data.decode("utf-8").replace("\r\n","\n")
 anchor="import * as PJ from './projeto.js';"
 text=one(text,anchor,anchor+"\nimport {projetarComplementos,selecionarPrincipais,anexarComplementos} from './catalogo-complementos.mjs';")
 text=one(text,"fichas ||= PJ.CATALOGO.map(c => PJ.fichaRapida(c.id)); const n = fichas.length;",
   "fichas ||= PJ.CATALOGO.map(c => PJ.fichaRapida(c.id)); const complementos = projetarComplementos(PJ.CATALOGO,fichas); const n = complementos.principais.length;")
 text=one(text,"fichas.filter(f => f.g[g]).length","complementos.principais.filter(f => f.g[g]).length")
 text=one(text,"fichas.filter(f => (F.grupo === 'todos' || f.g[F.grupo]) && passa(f) && bate(f.palavras))",
  "selecionarPrincipais(complementos, f => (F.grupo === 'todos' || f.g[F.grupo]) && passa(f), F.busca)")
 anchor="    const dc = $$('[data-dc]', el);"
 text=one(text,anchor,"""    anexarComplementos(el,complementos,{
      abrir:id=>E.abrirCatalogo(id),
      documento:async id=>{if((await feitos([id])).has(id))return abrirDoc(id); await E.abrirCatalogo(id); avisar('Documento complementar ainda não disponível.', 'at');},
      evidencia:id=>import('./revisao-visual-r72.js').then(m=>m.abrirEvidenciaVisualR72(id))
    });
"""+anchor)
 return text.replace("\n",nl).encode("utf-8")
@dataclass(frozen=True)
class Relation:
 reference:str
 primary:str
 evidence_kind:str="captura_virtual"
def patch_catalogue(data,expected,relations):
 check(data,expected);text=data.decode("utf-8")
 if len({r.reference for r in relations})!=len(relations):raise Refused("duplicate relation")
 refs={r.reference for r in relations}
 for r in relations:
  if any(not re.fullmatch(r"[A-Za-z0-9_-]{1,100}",x) for x in (r.reference,r.primary)) or r.reference==r.primary or r.primary in refs or r.evidence_kind not in ("captura_virtual","referencia"):
   raise Refused("invalid relation")
  def anchor(id):
   return re.compile(r"(?m)^(?P<prefix>[ \t]*\{\s*id\s*:\s*(['\"])" + re.escape(id)+r"\2\s*,)(?P<tail>[^\r\n]*)")
  a=list(anchor(r.reference).finditer(text));b=list(anchor(r.primary).finditer(text))
  if len(a)!=1 or len(b)!=1 or any(k in a[0].group("tail") or k in b[0].group("tail") for k in ("alternativaDe","complementoDe","papelCatalogo","tipoReferencia")):raise Refused("catalogue identity missing/ambiguous/existing")
  # Only extend the exact reference row, preserving native id, name, geometry and constructor.
  insertion=" alternativaDe: '"+r.primary+"', complementoDe: '"+r.primary+"', papelCatalogo: 'referencia_complementar', tipoReferencia: '"+r.evidence_kind+"',"
  pos=a[0].end("prefix");text=text[:pos]+insertion+text[pos:]
 return text.encode("utf-8")

def patch_detail(data,expected):
 check(data,expected)
 text=data.decode("utf-8")
 old="v.alternativaDe ? 'Alternativa' : 'Principal'"
 new="v.papelCatalogo==='referencia_complementar' && v.complementoDe ? 'Referência complementar' : "+old
 return one(text,old,new).encode("utf-8")
