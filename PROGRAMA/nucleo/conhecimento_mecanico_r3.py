# -*- coding: utf-8 -*-
"""Mechanics formula controls R54, no physical cert, no copied geometry or model weights."""
import math
try:
 from . import conhecimento_mecanico_r2 as base
except ImportError:
 import conhecimento_mecanico_r2 as base

REFERENCIAS={
 "planetario":"https://khkgears.net/pdf/2023/internal-gears.pdf#page=2",
 "cicloidal":"https://japan.sumitomodrive.com/sites/default/files/nqikej116/files/2021-05/F2001E.pdf#page=7",
 "harmonico":"https://legacy.harmonicdrive.net/reference/operatingprinciples/",
 "rolamento":"https://www.skf.com/group/products/rolling-bearings/principles-of-rolling-bearing-selection/bearing-selection-process/bearing-size/size-selection-based-on-rating-life",
 "helicoidal_engrenagem":"https://ftp.demec.ufpr.br/disciplinas/TM129/Prof.%20Pescador/Engrenagens1.pdf#page=5",
 "conica":"https://ftp.demec.ufpr.br/disciplinas/TM129/Prof.%20Pescador/Engrenagens1.pdf#page=6",
 "sem_fim":"https://khkgears.net/pdf/worm-tech.pdf#page=3"
}
# Input requirements are explicit. Illustrations are conceptual, not fabrication geometry.
EXTRA={
 "planetario":(["solar","satélite","coroa fixa","porta-satélite"],["R compartilhadas"],"z paralelo",1,"z_r=z_s+2z_p; omega_c=omega_s*z_s/(z_s+z_r)","coroa fixa; modulo comum; sem verificação de fase, perfil ou resistência"),
 "cicloidal":(["excêntrico","disco lobulado","pinos fixos","saída"],["R"],"z paralelo",1,"omega_out/omega_in=-(P-N)/N","P>N; versão com extração de rotação do disco; não calcula curva ou forças de contato"),
 "harmonico":(["gerador de onda","flexspline","coroa fixa"],["R e deformação"],"z comum",1,"omega_out/omega_in=(zf-zc)/zf","flexspline saída, coroa fixa; não calcula deformação/fadiga"),
 "diferencial":(["entrada A","entrada B","saída comum","saída diferencial"],["R","R"],"depende montagem",2,"u=(a+b)/2; v=(a-b)/2","transmissão linear simétrica ideal; não atribuir razão ao mecanismo observado"),
 "tendao":(["tambor","cabo","junta"],["R"],"z",1,"s=r*q; T=F*r/1000","raio em mm, cabo ideal em tangência; força N; não comprova retorno contra gravidade"),
 "rolamento":(["anel interno","anel externo","esferas"],["R"],"z",1,"L10=(C/P)^3 em milhão de revoluções","rolamento de esferas; C do catálogo, P equivalente; não substitui carga estática, lubrificação e vida modificada"),
 "helicoidal_engrenagem":(["pinhão","roda helicoidal"],["R","R"],"z paralelo",1,"d=m_n*z/cos(beta); w2/w1=-z1/z2","pares externos, mãos opostas; não verifica carga axial"),
 "conica":(["duas rodas cônicas"],["R","R"],"eixos a 90 graus",1,"delta1=atan(z1/z2); delta2=pi/2-delta1; abs(w2/w1)=z1/z2","engrenagem cônica 90 graus, eixo concorrente; não hipoide"),
 "sem_fim":(["fuso","coroa"],["R","R"],"cruzados",1,"abs(w2/w1)=starts/z2","sem inferir autobloqueio, sinal ou eficiência"),
 "medicao":(["sensor","referência"],["R"],"z",1,"erro=medido-referencia","exemplo de erro de ângulo, não mede precisão do equipamento"),
 "torque":(["motor","redutor","carga"],["R"],"z esquemático",1,"T_out=T_in*i*eta","regime estacionário e rendimento assumido; não verifica corrente ou aquecimento")
}
def _gear_count(v):
 if v<2 or int(v)!=v:raise ValueError("contagem inteira >=2")
 return int(v)
def _circle_pts(rs):
 pts=[];edges=[]
 for r,cx,cy,z in rs:
  i=len(pts);pts+=base._circle(cx,cy,r,z)
  edges += [(i+j,i+(j+1)%32) for j in range(32)]
 return pts,edges
def simular(k,inputs=None):
 p={} if inputs is None else inputs;vals={};pts=[];edges=[];axes=[[0,0,1]];ok=True
 if k=="planetario":
  p=base._params(p,{"m":1.5,"zs":18,"zp":21,"zr":60,"rpm":120})
  a,b,c=(_gear_count(p[j]) for j in ("zs","zp","zr"))
  if p["m"]<=0 or c!=a+2*b:raise ValueError("m positivo e zr=zs+2*zp")
  rs,rp,rr=[p["m"]*n/2 for n in (a,b,c)]
  vals={"saida_rpm":p["rpm"]*a/(a+c),"reducao":1+c/a,"distancia_centros":rs+rp}
  pts,edges=_circle_pts([(rs,0,0,0),(rp,rs+rp,0,0),(rr,0,0,0)])
 elif k=="cicloidal":
  p=base._params(p,{"N":19,"P":20,"rpm":120,"R":30,"e":1.5})
  n,s=_gear_count(p["N"]),_gear_count(p["P"])
  if s<=n or p["R"]<=0 or not 0<p["e"]<p["R"]:raise ValueError("P>N, 0<e<R")
  vals={"saida_rpm":-p["rpm"]*(s-n)/n,"reducao":n/(s-n)}
  pts=[(p["R"]*math.cos(i*2*math.pi/s),p["R"]*math.sin(i*2*math.pi/s),0) for i in range(s)]
  pts.extend([(0,0,0),(p["e"],0,0)]);edges=[(s,s+1)]
 elif k=="harmonico":
  p=base._params(p,{"zf":100,"zc":102,"rpm":120,"R":30})
  a,c=_gear_count(p["zf"]),_gear_count(p["zc"])
  if c<=a or p["R"]<=0:raise ValueError("zc>zf e R positivo")
  vals={"saida_rpm":p["rpm"]*(a-c)/a,"reducao":a/(c-a)}
  pts,edges=_circle_pts([(p["R"],0,0,0),(p["R"]*a/c,0,0,0)])
 elif k=="diferencial":
  p=base._params(p,{"a":40,"b":20,"L":30})
  if p["L"]<=0:raise ValueError("L positivo")
  u,v=(p["a"]+p["b"])/2,(p["a"]-p["b"])/2
  vals={"comum":u,"diferencial":v,"residuo_recomposicao":max(abs(u+v-p["a"]),abs(u-v-p["b"]))}
  pts=[(-p["L"],0,0),(p["L"],0,0),(0,0,0),(0,p["L"],0),(0,0,p["L"])];edges=[(0,2),(1,2),(2,3),(2,4)]
 elif k=="tendao":
  p=base._params(p,{"r":12,"q":.5,"F":10})
  if p["r"]<=0 or p["F"]<0:raise ValueError("r positivo, F nao negativa")
  vals={"curso_mm":p["r"]*p["q"],"torque_Nm":p["F"]*p["r"]/1000}
  pts,edges=_circle_pts([(p["r"],0,0,0)])
  i=len(pts);pts += [(p["r"],0,0),(p["r"],p["r"]*p["q"],0)];edges.append((i,i+1))
 elif k=="rolamento":
  p=base._params(p,{"C":500,"P":100,"rpm":60,"ri":8,"ro":15})
  if min(p["C"],p["P"],p["rpm"],p["ri"])<=0 or p["ro"]<=p["ri"]:raise ValueError("C,P,rpm e raios positivos; ro>ri")
  L=(p["C"]/p["P"])**3
  vals={"L10_milhao_rev":L,"L10_h":L*1e6/(60*p["rpm"])}
  pts,edges=_circle_pts([(p["ri"],0,0,0),(p["ro"],0,0,0)])
 elif k=="helicoidal_engrenagem":
  p=base._params(p,{"mn":1.5,"beta":.35,"z1":20,"z2":40})
  a,b=_gear_count(p["z1"]),_gear_count(p["z2"])
  if p["mn"]<=0 or abs(p["beta"])>=math.pi/2:raise ValueError("mn >0; beta dentro de 90 graus")
  rs,rr=[p["mn"]*n/(2*math.cos(p["beta"])) for n in (a,b)]
  vals={"d1":2*rs,"d2":2*rr,"centros":rs+rr,"saida_entrada":-a/b}
  pts,edges=_circle_pts([(rs,0,0,0),(rr,rs+rr,0,0)])
 elif k=="conica":
  p=base._params(p,{"z1":20,"z2":40,"L":35})
  a,b=_gear_count(p["z1"]),_gear_count(p["z2"])
  if p["L"]<=0:raise ValueError("L positivo")
  d1=math.atan(a/b);d2=math.pi/2-d1
  vals={"delta1_rad":d1,"delta2_rad":d2,"razao_abs":a/b}
  pts=[(0,0,0),(0,0,p["L"]),(p["L"],0,0),(p["L"]*math.sin(d1),0,p["L"]*math.cos(d1))]
  edges=[(0,1),(0,2),(0,3)];axes=[[0,0,1],[1,0,0]]
 elif k=="sem_fim":
  p=base._params(p,{"starts":2,"z2":40,"L":30})
  a=p["starts"];b=_gear_count(p["z2"])
  if a<1 or int(a)!=a or p["L"]<=0:raise ValueError("entradas inteiras positivas, L positivo")
  vals={"razao_abs":a/b};pts=[(-p["L"],0,p["L"]),(p["L"],0,p["L"]),(0,0,0),(0,0,p["L"]/2)];edges=[(0,1),(2,3)];axes=[[1,0,0],[0,0,1]]
 elif k=="medicao":
  p=base._params(p,{"medido":.51,"referencia":.5,"tol":.02,"L":30})
  if p["tol"]<0 or p["L"]<=0:raise ValueError("tolerancia nao negativa; L positivo")
  err=p["medido"]-p["referencia"];ok=abs(err)<=p["tol"];vals={"erro_rad":err};pts=[(0,0,0),base.rz(p["medido"],(p["L"],0,0)),base.rz(p["referencia"],(p["L"],0,0))];edges=[(0,1),(0,2)]
 elif k=="torque":
  b=base.simular("TORQUE",p);vals=b["valores"];ok=b["estado"]=="aprovado_matematico";pts=[(0,0,0),(0,0,10),(0,0,20)];edges=[(0,1),(1,2)]
 else:return {"estado":"desconhecido","modelo":None}
 if not all(math.isfinite(x) for x in vals.values()):raise ValueError("resultado nao finito")
 return {"estado":"aprovado_matematico" if ok else "reprovado","modelo":base._model(pts,edges,axes,extra={"tipo":"esquema de eixos/circulos, nao perfil mecanico"}),"valores":vals,"fisico":False,"escopo":"calculo condicional e esquema, nao dinamica nem fabricacao"}
def cartao(k,p=None):
 a,j,ax,d,eq,c=EXTRA[k]
 t=simular(k,p)
 refs=[{"url":REFERENCIAS[k],"classe":"documentacao_tecnica_do_autor"}] if k in REFERENCIAS else [{"classe":"exemplo matematico original, fonte visual nao atribui parametros"}]
 if k in ("diferencial","tendao","rolamento","planetario","cicloidal","harmonico"):
  refs[0]["geometria_original"]="nao inferida"
 return {"id":k,"peca":a,"junta":j,"eixo":ax,"dof":d,"equacao":eq,"condicao":c,"fonte":refs,"modelo_3d":t["modelo"],"teste":{k:v for k,v in t.items() if k!="modelo"}}
def executar(entrada):
 if not isinstance(entrada,dict):raise ValueError("entrada objeto")
 op=entrada.get("operacao","catalogo");k=entrada.get("id")
 if op=="catalogo":return {"schema":"roboficina.conhecimento-mecanico/3","catalogo_original":base.catalogo(),"fichas_ruptura":[cartao(k) for k in EXTRA],"grafo_alterado":False}
 if op in ("consulta","simular") and k in EXTRA:
  return {"schema":"roboficina.conhecimento-mecanico/3","id":k,"cadeia":cartao(k,entrada.get("parametros") if op=="simular" else None),"grafo_alterado":False}
 return base.executar(entrada)

def integrar_candidato(grafo):
 for k in EXTRA:
  n="mecR54:"+k;c=cartao(k);edges=[]
  for i,ref in enumerate(c["fonte"]):
   f=n+":fonte:"+str(i)
   for part in c["peca"]:
    pn=n+":peca:"+part
    edges.extend([(f,"documenta_ou_propõe",pn,ref),(pn,"mecanismo",n,{})])
  j=n+":junta";a=n+":eixo";eq=n+":equacao";m=n+":3d";t=n+":teste"
  edges += [(n,"juntas",j,{"tipos":c["junta"]}),(j,"eixos",a,{"eixos":c["eixo"],"dof":c["dof"]}),
            (a,"fundamenta",eq,{"equacao":c["equacao"],"condicao":c["condicao"]}),(eq,"sintetiza",m,{"modelo":c["modelo_3d"]}),(m,"testa",t,c["teste"])]
  for o,ac,d,ctx in edges:
   grafo.registrar(o,ac,d,True,contexto={**ctx,"escopo":"estudo_documental_conceitual","fisico":False,"nao_e_rotulo_ml":True},evento_id=base._id("r54",o,ac,d,ctx))
 return grafo.estatisticas()
