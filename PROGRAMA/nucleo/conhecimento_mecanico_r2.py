# -*- coding: utf-8 -*-
"""R53: semantic mechanics knowledge and independently authored parametric examples.
No third-party figure pixels, no private file paths, no automatic training or execution."""
import math
import hashlib
import json

FONTES={
 "UFPR":{"nome":"Engrenagens — Pescador","url":"https://ftp.demec.ufpr.br/disciplinas/TM129/Prof.%20Pescador/Engrenagens1.pdf","licenca":"nao confirmada; consulta privada"},
 "ULiege":{"nome":"Duysinx e Geradin — Mechanical Aspects","url":"https://orbi.uliege.be/bitstream/2268/25611/1/Robotics2004.pdf","licenca":"nao confirmada; consulta privada"},
 "MIT":{"nome":"H. Harry Asada — Robot Mechanisms","url":"https://ocw.mit.edu/courses/2-12-introduction-to-robotics-fall-2005/5c238d7e3445337ed40d4af83d9d2239_chapter3.pdf","licenca":"OCW; nao redistribuir imagens sem confirmar escopo"},
 "MoodiMOS":{"nome":"MoodiMOS — tutorial","url":"https://www.instructables.com/MoodiMOS-Build-an-Expressive-Desk-Robot-With-Optio","licenca":"direitos da documentacao; consulta privada"}
}
# Independently written observations from reviewed pages, not claims to have measured their geometry.
# Each entry: source, PDF page, figure/section label, actual visible content, associated mechanism.
FIGURAS=[
 ("UFPR",4,"1.2","Duas rodas dentadas externas em eixos paralelos","reta"),
 ("UFPR",5,"1.3","Rodas dentadas com dentes inclinados","helicoidal_engrenagem"),
 ("UFPR",6,"1.4","Par de rodas conicas com eixos concorrentes","conica"),
 ("UFPR",6,"1.5","Pinhao engrena em barra dentada linear","cremalheira"),
 ("UFPR",7,"1.6","Fuso gira junto a roda coroada","sem_fim"),
 ("UFPR",7,"1.7","Rodas com dentes inclinados em eixos cruzados","helicoidal_engrenagem"),
 ("UFPR",8,"1.8","Dentes em V simetricos","helicoidal_engrenagem"),
 ("UFPR",8,"1.9","Pinhao dentro de anel dentado","anelar"),
 ("UFPR",9,"1.10","Dentes na face de uma roda, referencia comparativa e nao conica pura","conica"),
 ("UFPR",9,"1.11","Rodas conicas com montagem deslocada; geometria hipoide fora do exemplo","conica"),
 ("UFPR",11,"nomenclatura","Dois dentes com superficie ativa e dimensoes","reta"),
 ("UFPR",18,"exemplo modulo","Duas rodas de tamanhos distintos e mesma contagem declarada","reta"),
 ("UFPR",19,"nomenclatura","Desenho de dentes com passo circular e alturas","reta"),
 ("UFPR",24,"acao conjugada","Duas superficies tangentes e normal comum","reta"),
 ("UFPR",27,"evolvente","Geracao por linha tangente a circulos de base","reta"),
 ("UFPR",34,"perfil","Dentes formados entre circulos de base e de topo","reta"),
 ("UFPR",35,"cremalheira","Barra dentada tangente a pinhao","cremalheira"),
 ("UFPR",36,"anelar","Roda dentada interna em contato com pinhao","anelar"),
 ("UFPR",41,"razao de contato","Segmento de acao entre limites dos dentes","reta"),
 ("UFPR",42,"contato unitario","Perfil com entrada e saida de um par de dentes","reta"),
 ("UFPR",43,"contato maior","Sobreposicao entre pares de dentes em contato","reta"),
 ("ULiege",23,"2.2.5","Tabela de simbolos de pares cinematicos","revoluta"),
 ("ULiege",24,"2.2.6 R","Simbolo de eixo com giro em torno do pino","revoluta"),
 ("ULiege",24,"2.2.6 P","Simbolo de cursor em guia retilinea","prismatica"),
 ("ULiege",25,"2.3.1","Cadeia aberta a partir da base (referencia de topologia, nao o modelo 2R)","serial2R"),
 ("ULiege",26,"2.3.3","Cadeia com lacos mecanicos","quatro_barras"),
 ("ULiege",27,"2.3.4","Tres arquiteturas de manipulador comparadas","serial2R"),
 ("ULiege",30,"2.4.1","Braco com elos redundantes contorna obstaculo","serial2R"),
 ("ULiege",31,"2.4.2","Guias prismaticas com orientacoes distintas","prismatica"),
 ("ULiege",32,"2.4.4","Quadrilatero plano e mecanismo esferico","quatro_barras"),
 ("ULiege",33,"2.4.6","Mecanismo espacial com pares de rotacao","esferica"),
 ("ULiege",45,"2.7.7","Setores de alcance dependentes do curso das juntas","serial2R"),
 ("ULiege",50,"2.9.1","Diagrama de distribuicao de motores e transmissoes","torque"),
 ("ULiege",52,"2.10.1","Duas inércias ligadas por transmissao","torque"),
 ("ULiege",56,"2.10.2","Motor ligado a fuso e cursor","helicoidal"),
 ("ULiege",60,"2.13.1/2","Blocos de medicao direta e indireta","medicao"),
 ("ULiege",70,"2.14.5","Bielas articuladas no ombro","quatro_barras"),
 ("ULiege",71,"2.14.7","Detalhe de fuso e elementos rolantes","helicoidal"),
 ("ULiege",72,"2.14.8/9","Conjunto de braco com unidade de acionamento","serial2R"),
 ("ULiege",91,"3.2.1","Tres elos planos conectados","serial2R"),
 ("ULiege",93,"3.2.2","Poses alternativas do cotovelo","serial2R"),
 ("ULiege",157,"5.2.1","Referenciais locais em dois eixos","revoluta"),
 ("ULiege",169,"5.7.1","Dois elos e pino de rotacao","revoluta"),
 ("ULiege",170,"5.7.2","Coluna e cursor axial","prismatica"),
 ("ULiege",170,"5.7.3","Eixo e luva com giro e translação","cilindrica"),
 ("ULiege",171,"5.7.4","Fuso e porca no eixo comum","helicoidal"),
 ("ULiege",172,"5.7.5","Dois circulos em contato","reta"),
 ("ULiege",184,"5.12.1","Mapeamento linear entre velocidades","serial2R"),
 ("ULiege",187,"5.13.1","Eixo de junta revoluta e ponto do braco","serial2R"),
 ("MIT",1,"3.1.1 P","Barra com guia de deslizamento","prismatica"),
 ("MIT",1,"3.1.1 R","Dois elos com pino","revoluta"),
 ("MIT",2,"3.1.2","Tres guias de deslocamento ortogonal","PPP"),
 ("MIT",2,"3.1.3","Base giratoria e guias de deslocamento","RPP"),
 ("MIT",3,"3.1.4","Estrutura polar e area de alcance setorial","RRP"),
 ("MIT",3,"3.1.5","SCARA com articulacoes no plano e eixo vertical","SCARA"),
 ("MIT",4,"3.1.6","Braco articulado e area de alcance","serial2R"),
 ("MIT",5,"3.2.1","Laco com cinco juntas e dois acionamentos","cinco_barras"),
 ("MIT",6,"3.2.3","Plataforma movel sobre seis atuadores e base fixa","stewart"),
 ("MoodiMOS",12,"Step 3","Casco de cabeca com abertura de encaixe","encaixe"),
 ("MoodiMOS",15,"Step 4","Fotografias de carcaças e partes antes/depois do acabamento","encaixe"),
 ("MoodiMOS",30,"Step 10","Carcaca aberta com suportes e cabos internos","encaixe"),
 ("MoodiMOS",31,"Step 11","Membros modulares separados antes da montagem","encaixe"),
]
# card: mechanism, pieces, joints, axis, DOF, equation, condition, test recipe
CARDS=[
 ("revoluta",["pino","elo fixo","elo movel"],["R"],"z",1,"p=Rz(q)*p0","rigido; radianos; curso conhecido pelo projeto","R"),
 ("prismatica",["guia","cursor"],["P"],"z",1,"p=p0+q*ez","rigido; q em mm; curso de guia","P"),
 ("cilindrica",["eixo","luva"],["R","P"],"z comum",2,"p=Rz(q)*p0+d*ez","coaxial; q e d independentes","C"),
 ("helicoidal",["fuso","porca"],["H"],"z",1,"d=passo*q/(2*pi)","passo por volta; eixo comum; sem folga","H"),
 ("esferica",["esfera","soquete"],["S"],"x,y,z concorrentes",3,"R=Rz(c)*Ry(b)*Rx(a)","orientacao local; singularidade de parametrizacao nao e bloqueio fisico","S"),
 ("serial2R",["base","elo 1","elo 2"],["R","R"],"z paralelo",2,"p=(L1*cos(q1)+L2*cos(q1+q2),L1*sin(q1)+L2*sin(q1+q2),0)","elos rigidos, plano XY; curso parametrico","2R"),
 ("quatro_barras",["base","manivela","acoplador","balancim"],["R"]*4,"z paralelo",1,"M=3*(4-1)-2*4=1","quatro barras planas de juntas ideais; exemplo paralelogramo","4R"),
 ("cinco_barras",["base","elo A1","elo A2","elo B1","elo B2"],["R"]*5,"z paralelo",2,"M=3*(5-1)-2*5=2","dois ativos; interseccao de circulos; evitar singularidade","5R"),
 ("reta",["pinhao","roda"],["R","R"],"z paralelo",1,"d=m*z; a=(d1+d2)/2; w2=-w1*z1/z2","par externo evolvente ideal; perfil e resistencia separados","GEAR"),
 ("anelar",["pinhao","coroa interna"],["R","R"],"z paralelo",1,"a=(dr-dp)/2; w2=w1*zp/zr","par interno ideal; sem corrigir perfil ou verificar interferencia","INT"),
 ("cremalheira",["pinhao","barra dentada"],["R","P"],"z e x",1,"x=q*r","sem escorregamento no primitivo; sinal definido pela montagem","RACK"),
 ("helicoidal_engrenagem",["rodas helicoidais"],["R","R"],"depende da montagem",1,"abs(w2/w1)=z1/z2","razao ideal apenas; angulo helicoidal e carga axial pendentes","NO"),
 ("conica",["rodas conicas"],["R","R"],"concorrentes no caso conico puro",1,"abs(w2/w1)=z1/z2","par conico ideal; geometria hipoi­de excluida","NO"),
 ("sem_fim",["sem-fim","coroa"],["R","R"],"cruzados",1,"abs(w2/w1)=entradas/z2","sem inferir autobloqueio ou rendimento","NO"),
 ("torque",["motor","redutor","carga"],["R"],"entrada/saida",1,"T_out=T_in*i*eta","regime estacionario; eta conhecida; sem dinamica","TORQUE"),
 ("medicao",["sensor","junta","referencia"],["R"],"eixo medido",1,"erro=medido-referencia","resolucao nao implica precisao; repetibilidade medida","NO"),
 ("PPP",["base","tres guias"],["P","P","P"],"x,y,z ortogonais",3,"p=(x,y,z)","guias rigidas e independentes","PPP"),
 ("RPP",["base","coluna","cursor"],["R","P","P"],"z,z,radial",3,"p=(r*cos(q),r*sin(q),h)","r>0; coordenadas dentro do curso","RPP"),
 ("RRP",["base","inclinação","cursor"],["R","R","P"],"z,y,radial",3,"p=r*(cos(b)cos(a),cos(b)sin(a),sin(b))","convencao angulos definida; nao inferir curso real","RRP"),
 ("SCARA",["base","dois elos","cursor"],["R","R","P"],"z paralelo",3,"p=FK2R+(0,0,h)","elimina rotacao independente da ferramenta neste modelo 3DOF","SCARA"),
 ("stewart",["base","plataforma","seis atuadores"],["S","P","S"]*6,"eixos dependem da pose",6,"Li=norm(p+R*bi-ai)","cinematica inversa da pose; singularidade e curso ainda devem ser avaliados","STEWART"),
 ("encaixe",["casco","guia","componente removivel"],["fixa apos montagem"],"nao inferido",0,"folga=abertura-componente","exemplo de encaixe estatico; nao prova retencao","FIT"),
]
def vlen(v):return math.sqrt(sum(x*x for x in v))
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def rz(q,p):return (p[0]*math.cos(q)-p[1]*math.sin(q),p[0]*math.sin(q)+p[1]*math.cos(q),p[2])
def _model(points,edges,axes,unit="mm",extra=None):
 return {"vertices":[list(p) for p in points],"arestas":[list(e) for e in edges],"eixos":axes,"unidade":unit,
         "origem":"parametrico_proprio; esqueleto, nao malha fabricavel","extras":extra or {}}
def _circle(cx,cy,r,z=0,n=32):
 return [(cx+r*math.cos(j*2*math.pi/n),cy+r*math.sin(j*2*math.pi/n),z) for j in range(n)]
def _finite(x):return isinstance(x,(int,float)) and not isinstance(x,bool) and math.isfinite(x)
def _params(param,defaults):
 if not isinstance(param,dict):raise ValueError("parametros deve ser objeto")
 if set(param)-set(defaults):raise ValueError("parametro desconhecido")
 p={**defaults,**param}
 if not all(_finite(v) for v in p.values()):raise ValueError("parametro numerico finito obrigatorio")
 return p
def simular(tipo,param=None):
 param={} if param is None else param
 m=None; vals={}; valid=True; residual=None; z=[0,0,1]; p0=(0,0,0)
 if tipo in ("R","P","C","H"):
  d={"q":.5,"L":20} if tipo=="R" else {"d":10,"curso":30} if tipo=="P" else {"q":.5,"d":10,"curso":30,"L":20} if tipo=="C" else {"q":math.pi,"passo":8,"curso":30}
  p=_params(param,d)
  if tipo=="H": p["d"]=p["passo"]*p["q"]/(2*math.pi)
  if tipo=="R":
   if p["L"]<=0:raise ValueError("L positivo")
   v=rz(p["q"],(p["L"],0,0)); residual=abs(vlen(v)-p["L"])
  elif tipo=="P" or tipo=="H":
   if p["curso"]<=0 or tipo=="H" and p["passo"]<=0:raise ValueError("curso e passo positivos")
   v=(0,0,p["d"]);valid=0<=p["d"]<=p["curso"];residual=0.
  else:
   if p["L"]<=0 or p["curso"]<=0:raise ValueError("comprimentos positivos")
   v=rz(p["q"],(p["L"],0,p["d"]));valid=0<=p["d"]<=p["curso"];residual=abs(vlen(v[:2])-p["L"])
  vals=p;m=_model([p0,v],[(0,1)],[z])
 elif tipo=="S":
  p=_params(param,{"a":.3,"b":.2,"c":.5,"L":20})
  if p["L"]<=0:raise ValueError("L positivo")
  # three noncoplanar basis endpoints after intrinsic rotation composition
  def rot(v):
   a,b,c=p["a"],p["b"],p["c"];x,y,z0=v
   y,z0=y*math.cos(a)-z0*math.sin(a),y*math.sin(a)+z0*math.cos(a)
   x,z0=x*math.cos(b)+z0*math.sin(b),-x*math.sin(b)+z0*math.cos(b)
   return rz(c,(x,y,z0))
  vs=[rot((p["L"],0,0)),rot((0,p["L"],0)),rot((0,0,p["L"]))]
  residual=max(abs(vlen(v)-p["L"]) for v in vs);vals=p
  m=_model([p0]+vs,[(0,1),(0,2),(0,3)],[[1,0,0],[0,1,0],[0,0,1]])
 elif tipo in ("2R","SCARA"):
  p=_params(param,{"L1":30,"L2":20,"q1":.4,"q2":.8,**({"h":10} if tipo=="SCARA" else {})})
  if min(p["L1"],p["L2"])<=0:raise ValueError("elos positivos")
  a=rz(p["q1"],(p["L1"],0,0));b=rz(p["q1"]+p["q2"],(p["L2"],0,0));c=tuple(x+y for x,y in zip(a,b))
  residual=max(abs(vlen(a)-p["L1"]),abs(vlen(sub(c,a))-p["L2"]))
  pts=[p0,a,c];edges=[(0,1),(1,2)]
  if tipo=="SCARA":pts.append((c[0],c[1],p["h"]));edges.append((2,3))
  m=_model(pts,edges,[z,z]+([z] if tipo=="SCARA" else []));vals={"posicao":pts[-1],**p}
 elif tipo=="4R":
  p=_params(param,{"base":40,"elo":20,"q":.6})
  if min(p["base"],p["elo"])<=0:raise ValueError("elos positivos")
  a=(p["base"],0,0);b=rz(p["q"],(p["elo"],0,0));c=(a[0]+b[0],b[1],0)
  residual=max(abs(vlen(sub(c,b))-p["base"]),abs(vlen(sub(c,a))-p["elo"]));valid=abs(math.sin(p["q"]))>1e-6
  m=_model([p0,b,c,a],[(0,1),(1,2),(2,3),(3,0)],[z]*4);vals=p
 elif tipo=="5R":
  p=_params(param,{"base":40,"L1":20,"L2":25,"q1":math.pi/3,"q2":2*math.pi/3})
  if min(p["base"],p["L1"],p["L2"])<=0:raise ValueError("elos positivos")
  a=(p["base"],0,0);b=rz(p["q1"],(p["L1"],0,0));v=rz(p["q2"],(p["L1"],0,0));c=(a[0]+v[0],v[1],0)
  delta=sub(c,b);dist=vlen(delta)
  if dist<=1e-9 or dist>=2*p["L2"]: return {"estado":"reprovado","motivo":"interseccao inexistente ou singular","modelo":None,"fisico":False}
  h=math.sqrt(p["L2"]**2-(dist/2)**2);x=(b[0]+c[0])/2-h*delta[1]/dist;y=(b[1]+c[1])/2+h*delta[0]/dist
  q=(x,y,0);residual=max(abs(vlen(sub(q,b))-p["L2"]),abs(vlen(sub(q,c))-p["L2"]))
  m=_model([p0,b,q,c,a],[(0,1),(1,2),(2,3),(3,4),(4,0)],[z]*5);vals=p
 elif tipo in ("GEAR","INT","RACK"):
  p=_params(param,{"m":1.5,"z1":20,"q":.7,**({"z2":40} if tipo!="RACK" else {})})
  if p["m"]<=0 or any(p[k]<2 or int(p[k])!=p[k] for k in ("z1","z2") if k in p):raise ValueError("modulo positivo e contagem inteira >=2")
  r1=p["m"]*p["z1"]/2;pts=_circle(0,0,r1);edges=[(j,(j+1)%32) for j in range(32)]
  if tipo=="RACK":
   pts.extend([(-2*r1,r1,0),(2*r1,r1,0)]);edges.append((32,33));vals={"x":p["q"]*r1};residual=0.
  else:
   r2=p["m"]*p["z2"]/2
   center=r1+r2 if tipo=="GEAR" else r2-r1
   if center<=0:raise ValueError("coroa maior que pinhao")
   pts+=_circle(center,0,r2);edges += [(32+j,32+(j+1)%32) for j in range(32)]
   w=(-1 if tipo=="GEAR" else 1)*p["z1"]/p["z2"]
   vals={"raio1":r1,"raio2":r2,"distancia_centros":center,"razao_saida_entrada":w};residual=abs(abs(w)*r2-r1)
  m=_model(pts,edges,[z,z if tipo!="RACK" else [1,0,0]],extra={"geometria":"circulos primitivos, dentes nao gerados"})
 elif tipo=="PPP":
  p=_params(param,{"x":20,"y":10,"z":5});v=(p["x"],p["y"],p["z"]);pts=[p0,(v[0],0,0),(v[0],v[1],0),v]
  m=_model(pts,[(0,1),(1,2),(2,3)],[[1,0,0],[0,1,0],[0,0,1]]);vals={"posicao":v};residual=0.
 elif tipo in ("RPP","RRP"):
  p=_params(param,{"r":25,"a":.6,**({"h":15} if tipo=="RPP" else {"b":.4})})
  if p["r"]<=0:raise ValueError("raio positivo")
  if tipo=="RPP":
   v=(p["r"]*math.cos(p["a"]),p["r"]*math.sin(p["a"]),p["h"]);pts=[p0,(0,0,p["h"]),v]
  else:
   v=(p["r"]*math.cos(p["b"])*math.cos(p["a"]),p["r"]*math.cos(p["b"])*math.sin(p["a"]),p["r"]*math.sin(p["b"]));pts=[p0,v]
  residual=abs(vlen(v[:2] if tipo=="RPP" else v)-p["r"])
  m=_model(pts,[(j,j+1) for j in range(len(pts)-1)],[z],extra={"eixos_conforme_pose":True});vals={"posicao":v}
 elif tipo=="STEWART":
  p=_params(param,{"rb":40,"rt":25,"altura":50,"yaw":.2})
  if min(p["rb"],p["rt"],p["altura"])<=0:raise ValueError("dimensoes positivas")
  # Three pairs with staggered attachment angles: original symmetric fixture.
  A=[(p["rb"]*math.cos(a),p["rb"]*math.sin(a),0) for a in (.15,.8,2.24,2.89,4.34,4.99)]
  B=[(p["rt"]*math.cos(a+p["yaw"]),p["rt"]*math.sin(a+p["yaw"]),p["altura"]) for a in (.65,1.1,2.74,3.19,4.84,5.29)]
  L=[vlen(sub(b,a)) for a,b in zip(A,B)];residual=max(abs(vlen(sub(b,a))-l) for a,b,l in zip(A,B,L))
  vals={"comprimentos":L};m=_model(A+B,[(i,i+6) for i in range(6)],[list(sub(b,a)) for a,b in zip(A,B)],extra={"singularidade":"nao testada"})
 elif tipo=="FIT":
  p=_params(param,{"abertura":20.4,"componente":20,"min":.2,"max":.6})
  if min(p["abertura"],p["componente"],p["min"])<0 or p["max"]<p["min"]:raise ValueError("dimensao/intervalo invalido")
  f=p["abertura"]-p["componente"];valid=p["min"]-1e-9<=f<=p["max"]+1e-9;vals={"folga":f};residual=0.
  a=p["abertura"]/2;b=p["componente"]/2
  m=_model([(-a,0,0),(a,0,0),(-b,0,2),(b,0,2)],[(0,1),(2,3)],[],extra={"observacao":"somente dimensoes de exemplo"})
 elif tipo=="TORQUE":
  p=_params(param,{"Tin":.4,"i":5,"eta":.8,"carga":1.2})
  if min(p["Tin"],p["i"],p["carga"])<=0 or not 0<p["eta"]<=1:raise ValueError("parametros fisicos invalidos")
  t=p["Tin"]*p["i"]*p["eta"];valid=t>=p["carga"];vals={"torque_saida_Nm":t,"margem_Nm":t-p["carga"]};residual=0.
 else:return {"estado":"pendente","motivo":"sem exemplo calculavel revisado","modelo":None,"fisico":False}
 if residual is not None and residual>1e-7:valid=False
 if tipo=="STEWART" and valid:status="parcial"
 else:status="aprovado_matematico" if valid else "reprovado"
 return {"estado":status,"modelo":m,"valores":vals,"residuo":residual,"fisico":False,"escopo":"equacao/geometria ideal; sem carga, colisao ou fabricacao"}
def catalogo():
 out=[]
 for k,p,j,a,d,e,c,t in CARDS:
  out.append({"id":k,"pecas":p,"juntas":j,"eixos":a,"dof":d,"equacao":e,"condicao":c,"simulador":t,
  "fontes":[{"fonte":f,"pagina_pdf":pg,"figura":fig,"observacao_visual":o,"url":FONTES[f]["url"],"licenca":FONTES[f]["licenca"]} for f,pg,fig,o,x in FIGURAS if x==k],
  "limites":"dimensoes reais, torque/atrito e tolerancia nao inferidos de desenho"})
 return out
def executar(entrada):
 if not isinstance(entrada,dict):raise ValueError("entrada deve ser objeto")
 op=entrada.get("operacao","catalogo")
 if op=="catalogo":return {"schema":"roboficina.conhecimento-mecanico/2","catalogo":catalogo(),"grafo_alterado":False}
 if op not in ("consulta","simular"):raise ValueError("operacao invalida")
 k=entrada.get("id");row=next((r for r in catalogo() if r["id"]==k),None)
 if row is None:return {"schema":"roboficina.conhecimento-mecanico/2","estado":"desconhecido","id":k,"grafo_alterado":False}
 pedido=entrada.get("parametros",{})
 teste=simular(row["simulador"],pedido) if op=="simular" else simular(row["simulador"])
 cadeia={"fonte_figura":row["fontes"],"peca":row["pecas"],"junta":row["juntas"],"eixo":row["eixos"],"dof":row["dof"],
         "equacao":row["equacao"],"condicao":row["condicao"],"modelo_3d":teste.get("modelo"),"teste":{k:v for k,v in teste.items() if k!="modelo"}}
 return {"schema":"roboficina.conhecimento-mecanico/2","id":row["id"],"cadeia":cadeia,"grafo_alterado":False}
def _id(*x):return hashlib.sha256(json.dumps(x,sort_keys=True,ensure_ascii=False).encode()).hexdigest()
def integrar_candidato(grafo,indices):
 """Only a caller-chosen candidate graph. Edges document semantics, not ML labels."""
 for row in catalogo():
  k=row["id"];n="mecR53:"+k;chain=executar({"operacao":"consulta","id":k})["cadeia"]
  edges=[]
  for ref in row["fontes"]:
   ix=indices[ref["fonte"]];p=ix["paginas"][ref["pagina_pdf"]-1]
   f="figR53:"+ix["documento_sha256"]+":"+str(ref["pagina_pdf"])+":"+ref["figura"]
   for part in row["pecas"]:
    pn=n+":peca:"+part
    edges += [(f,"figura_representa",pn,{"hash_pagina":p["render_sha256"],**ref,"documento_sha256":ix["documento_sha256"]}),
              (pn,"mecanismo",n,{})]
  joint=n+":junta";axis=n+":eixo";eq=n+":equacao";model=n+":3d";teste=n+":teste"
  edges.extend([(n,"juntas",joint,{"tipos":row["juntas"]}),(joint,"eixos",axis,{"eixos":row["eixos"],"dof":row["dof"]}),
                (axis,"fundamenta",eq,{"equacao":row["equacao"],"condicao":row["condicao"]})])
  if chain["modelo_3d"] is not None:
   edges.extend([(eq,"sintetiza",model,{"modelo":chain["modelo_3d"]}),(model,"testa",teste,chain["teste"])])
  else: edges.append((eq,"teste_sem_modelo",teste,chain["teste"]))
  for o,a,d,ctx in edges:
   grafo.registrar(o,a,d,True,contexto={**ctx,"escopo":"semantica_documental","fisico":False,"nao_e_rotulo_ml":True},evento_id=_id("r53",o,a,d,ctx))
 return grafo.estatisticas()

def consultar_grafo(grafo,ident):
 """Prove chain on stored edges, rather than just restating static catalog."""
 n="mecR53:"+ident; src=[]
 for e in grafo.arestas():
  if e["origem"].startswith("figR53:") and e["destino"].startswith(n+":peca:"):
   if any(x["destino"]==n and x["acao"]=="mecanismo" for x in grafo.arestas(e["destino"])):
    src.append({"figura":e["origem"],"peca":e["destino"]})
 if not src:return {"estado":"ausente","id":ident,"cadeias":[]}
 chain=[n]
 for a in ("juntas","eixos","fundamenta","sintetiza","testa"):
  es=[x for x in grafo.arestas(chain[-1]) if x["acao"]==a]
  if not es:return {"estado":"parcial","id":ident,"cadeia":chain,"fontes":src,"faltou":a}
  chain.append(es[0]["destino"])
 return {"estado":"cadeia_completa","id":ident,"cadeia":chain,"fontes":src,"fisico":False}
