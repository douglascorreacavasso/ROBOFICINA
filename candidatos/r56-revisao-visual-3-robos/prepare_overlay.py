"""Prepare an isolated R56 overlay from the verified installed web directory.
No writes to installed web, no Git operations, no hardware, no automation.
"""
import argparse,hashlib,json,pathlib,shutil
p=argparse.ArgumentParser()
p.add_argument("--installed-web",required=True,type=pathlib.Path)
p.add_argument("--output",required=True,type=pathlib.Path)
a=p.parse_args()
root=a.installed_web.resolve();dst=a.output.resolve();here=pathlib.Path(__file__).resolve().parent
m=json.loads((here/"manifest.json").read_text(encoding="utf-8-sig"))
records={r["file"]:r for r in m["files"]}
def sha(b):return hashlib.sha256(b).hexdigest()
assert root.is_dir() and not dst.exists() and root!=dst and not dst.is_relative_to(root),"Output must be a fresh independent directory"
for r in m["files"]:
 if r["before"] is not None:
  assert sha((root/r["file"]).read_bytes())==r["before"],"Changed upstream preimage: "+r["file"]
def adapt(name,repls):
 data=(root/name).read_bytes();s=data.decode('utf-8-sig')
 for old,new in repls:
  assert s.count(old)==1,(name,old,s.count(old))
  s=s.replace(old,new)
 return s.encode("utf-8")
outputs={}
outputs["robos.js"]=adapt("robos.js",[
 ("import { bailarinha, caoAzul } from './robos_desafios.js';","import { bailarinaReferencia as bailarinha, caoReferencia as caoAzul } from './robos_revisao_visual.js';"),
 ("if (!cru) aplicarCorrecao(R, c.id, add);","if (!cru && !R.evidencia?.revisaoVisual) aplicarCorrecao(R, c.id, add);")
])
outputs["robos_aranha.js"]=adapt("robos_aranha.js",[
 ("import {novoTorax} from './forja.js';","import {novoTorax} from './forja.js';\nimport {aranhaReferencia} from './robos_revisao_visual.js';"),
 ("const cint=novoTorax(R),y0=0;","if(pro)return aranhaReferencia(R);\n  const cint=novoTorax(R),y0=0;")
])
outputs["app.js"]=adapt("app.js",[
 ("const C = CIRCUITOS[R.id];","const C = R.evidencia?.revisaoVisual ? null : CIRCUITOS[R.id];"),
 ("} else if (abaAtual === 'imprimir') {","} else if (abaAtual === 'imprimir') {\n    if(R.evidencia?.revisaoVisual){p.innerHTML='<h3>Estudo visual R56</h3><div class=\"aviso\">Exportacao de fabricacao indisponivel. Os STL anteriores pertencem a revisao antiga; os conjuntos novos precisam de projeto mecanico e validacao.</div>';return;}"),
 ("function gerarManual(R) {","function gerarManual(R) {\n  if(R.evidencia?.revisaoVisual)return '# Estudo visual – '+R.nome+'\\n\\n'+R.resumo+'\\n\\nEscala virtual: '+R.medidas.l+' x '+R.medidas.p+' x '+R.medidas.a+' mm.\\n\\n'+R.passos.map(([titulo,descricao])=>titulo+': '+descricao).join('\\n\\n')+'\\n\\nJuntas virtuais:\\n'+Object.entries(R.juntas).map(([n,j])=>'- '+n+': '+j.eixo+' '+Math.round(j.min*180/Math.PI)+' a '+Math.round(j.max*180/Math.PI)+' graus').join('\\n')+'\\n\\nSem circuito, torque, tolerancias ou fabricacao validados.';")
])
s=(root/"circuitos.js").read_bytes().decode('utf-8-sig')
line="for(const [id,q,fonte] of [['bailarina_22',14,'USB-C na cintura'],['cao_azul_grande',23,'Pack dorsal remov"
i=s.index(line);j=s.index("\n}",i)+2
outputs["circuitos.js"]=(s[:i]+"// R56: old circuit declarations not usable for new geometry; previous version retained outside overlay.\n"+s[j:]).encode("utf-8")
outputs["robos_revisao_visual.js"]=(here/"robos_revisao_visual.js").read_bytes()
# Python write_text on Windows in the recorded local build translated LF to CRLF. Verify the exact candidate by trying both.
for name,data in list(outputs.items()):
 expected=records[name]["after"]
 if sha(data)!=expected and name!="robos_revisao_visual.js":
  for alt in (data.replace(b"\n",b"\r\n"),data.replace(b"\r\n",b"\n"),data.replace(b"\r\n",b"\n").replace(b"\n",b"\r\n")):
   if sha(alt)==expected:data=alt;break
 assert sha(data)==expected,"Output digest mismatch: "+name
 outputs[name]=data
dst.mkdir(parents=True)
for name,data in outputs.items():(dst/name).write_bytes(data)
print("R56 prepared; 5 exact bytes verified in an independent output, no install")

