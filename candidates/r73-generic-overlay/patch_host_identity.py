"""Generate two identity-neutral hosts from the already-approved cumulative source copy only.
Never changes the input tree. Requires exact postimages. No private IDs embedded.
This script is for review/fixture output, not installed runtime or a copier of private sources.
"""
import pathlib,re,hashlib,argparse
PINS={'robocat-scanner-r67.js':'cfacd327ef92fbb50adfa34723fe5868d33ed672498774671f99e140fa469ecb','analise-estudo-r63.js':'4130e22b899c367c283935fc2ced846d28a1bf795407cfee35a5ca4c6691c998'}
def transform(name,b):
 if hashlib.sha256(b).hexdigest()!=PINS[name]:raise ValueError('exact cumulative host preimage required')
 # Preserve original line endings.
 s=b.decode('utf8');eol='\r\n' if '\r\n' in s else '\n';s=s.replace('\r\n','\n')
 def replace(a,v):
  nonlocal s
  if s.count(a)!=1:raise ValueError('anchor diverged')
  s=s.replace(a,v)
 def regex(a,v):
  nonlocal s
  s,n=re.subn(a,v,s)
  if n!=1:raise ValueError('anchor diverged')
 if name=='robocat-scanner-r67.js':
  replace('import { E } from "./nucleo.js";','import { E } from "./nucleo.js";\nimport { api } from "./base.js";\nimport { resolveStudy, verifyStudyReceipt } from "./r75/native-study-identity.mjs";')
  replace("   const resp=await fetch('/api/oficina/analise_robocat_r67'", "   const identity=await resolveStudy(api,'seated');\n   const resp=await fetch('/api/oficina/analise_robocat_r67'")
  regex(r"project_id:'imp[a-f0-9]{24}'","project_id:identity.id")
  replace("const a=await resp.json();if(!resp.ok||a.power_allowed!==false||a.manufacture_allowed!==false)throw Error('Recibo não seguro ou fonte alterada');","const a=await resp.json();if(!resp.ok)throw Error('Recibo indisponível');verifyStudyReceipt(identity,a);")
 else:
  replace('import { api, janela } from \'./base.js\';','import { api, janela } from \'./base.js\';\nimport {studyRole,resolveStudy,verifyStudyReceipt} from "./r75/native-study-identity.mjs";')
  regex(r"const seated=pj.id==='imp[a-f0-9]{24}',duck=pj.importado\?\.proveniencia\?\.id==='cyberduck';","const role=studyRole(pj),seated=role==='seated',duck=role==='duck';")
  regex(r"const cat=\['imp[a-f0-9]{24}','imp[a-f0-9]{24}'\]\.includes\(pj.id\);","const role=studyRole(pj),cat=role==='seated'||role==='donor';")
  replace("    if(seated){plan=buildCatKinematicPlan(answer);","    const identity=await resolveStudy(api,role);if(identity.id!==pj.id)throw Error('Projeto selecionado diverge do índice');verifyStudyReceipt(identity,answer);\n    if(seated){plan=buildCatKinematicPlan(answer);")
 if re.search(r"\bimp[a-f0-9]{24}\b",s):raise ValueError('local identity remains')
 return s.replace('\n',eol).encode('utf8')
def main():
 p=argparse.ArgumentParser();p.add_argument('source');p.add_argument('output');a=p.parse_args();src=pathlib.Path(a.source).resolve(strict=True);out=pathlib.Path(a.output).resolve()
 if out.exists() or out==src or src in out.parents:raise SystemExit('Use a nonexisting separate fixture output directory')
 transformed={n:transform(n,(src/n).read_bytes()) for n in PINS}
 out.mkdir(parents=True)
 for n,b in transformed.items():(out/n).write_bytes(b)
 print('2 exact fixture host transformations; no source modified')
if __name__=='__main__':main()
