"""Roboficina: knowledge receipts and native graph learning candidate; opt-in only."""
import hashlib, json, math, random
from pathlib import Path

# Facts are independently expressed. Page numbers are PDF physical pages.
REGRAS = [
 ("revoluta","ULiege",169,"5.7.1",1,"Rz","theta","Eixo coincidente; rotacao pura."),
 ("prismatica","ULiege",170,"5.7.2",1,"Tz","d","Eixo coincidente; translacao pura."),
 ("cilindrica","ULiege",170,"5.7.3",2,"Rz,Tz","theta,d","Rotacao e translacao independentes."),
 ("helicoidal","ULiege",171,"5.7.4",1,"Rz+Tz","d=p*theta/(2*pi)","Passo constante; coordenadas acopladas."),
 ("esferica","ULiege",33,"2.4.6",3,"Rx,Ry,Rz","R=Rz*Ry*Rx","Eixos concorrentes; sem inferir amplitude."),
 ("quatro_barras","ULiege",32,"2.4.4",1,"4R planar","M=3*(n-1)-2*j","Elos rigidos, quatro revolutas independentes, nao singular."),
 ("transmissao","ULiege",52,"2.10.1",1,"rotacao","T_out=T_in*i*eta","Regime estacionario; eta medida; sem alegar torque nominal."),
 ("ombro_quatro_barras","ULiege",70,"2.14.5",1,"4R planar","M=3*(n-1)-2*j","Ref. exemplo de transmissao; geometria nao transferida."),
 ("engrenagem","ULiege",172,"5.7.5",1,"eixos engrenados","omega2=-omega1*z1/z2","Par externo; sem escorregamento no primitivo."),
 ("modulo","UFPR",17,"slide",1,"eixos paralelos","d=m*z","m,d em mm; dentes inteiros."),
 ("folga","UFPR",22,"slide",1,"eixos paralelos","delta_theta=j_t/r","Aproximacao local; folga tangencial em mm."),
 ("evolvente","UFPR",30,"slide",1,"eixos paralelos","rb=r*cos(alpha)","Engrenagem cilindrica evolvente."),
 ("anelar","UFPR",36,"slide",1,"eixos paralelos","a=m*(zr-zp)/2","Engrenamento interno sem correcao perfil."),
 ("interferencia","UFPR",45,"slide",1,"eixos paralelos","validar perfil e folga","Nao inferir ausencia de interferencia apenas do modulo."),
 ("PPP","MIT",2,"3.1.2",3,"Tx,Ty,Tz","p=(x,y,z)","Tres eixos prismáticos ortogonais."),
 ("RPP","MIT",2,"3.1.3",3,"Rz,Tz,Tr","p=(r*cos(t),r*sin(t),z)","Estrutura cilindrica ideal."),
 ("RRR","MIT",4,"3.1.6",3,"3R","T=T1*T2*T3","Eixos definidos pelo modelo; sem garantir alcance."),
 ("cinco_barras","MIT",5,"3.2.2",2,"5R planar","M=3*(n-1)-2*j","Duas juntas ativas e tres passivas, sem singularidade."),
 ("stewart","MIT",6,"3.2.3",6,"6 perna atuada","L_i=norm(p+R*b_i-a_i)","Pose e geometria dadas; singularidades excluidas."),
]
FONTES={"UFPR":"https://ftp.demec.ufpr.br/disciplinas/TM129/Prof.%20Pescador/Engrenagens1.pdf",
"ULiege":"https://orbi.uliege.be/bitstream/2268/25611/1/Robotics2004.pdf",
"MIT":"https://ocw.mit.edu/courses/2-12-introduction-to-robotics-fall-2005/5c238d7e3445337ed40d4af83d9d2239_chapter3.pdf"}
# Independently authored engineering hypotheses requiring validation, not attributed to scanned diagrams.
PROPOSTAS = {
 "diferencial":(2,"q1=(a+b)/2, q2=(a-b)/2","Ideal symmetric differential, no slip"),
 "tendao":(1,"T=F*r","F measured; rigid pulley, no friction model"),
 "planetario":(1,"i=1+zr/zs","Ring locked, sun input, carrier output; z_r=z_s+2*z_p"),
 "cicloidal":(1,"i=N/(P-N)","Fixed pins P, N lobes, P>N; magnitude only"),
 "harmonico":(1,"i=zf/(zc-zf)","Circular spline fixed, magnitude only; flexspline design separate"),
 "conico":(1,"abs(i)=z2/z1","Shaft angle specified; ideally rigid gears"),
 "rolamento":(1,"vida nominal depende da carga e catalogo","No inferred load rating or life"),
}
def ident(*parts):
 return hashlib.sha256(json.dumps(parts,ensure_ascii=False,sort_keys=True).encode()).hexdigest()
def consultar(nome=None):
 rows=[dict(id=k,fonte=FONTES[s],pagina_pdf=p,figura=f,dof=d,eixos=a,equacao=e,condicao=c,classe="conceito_documentado") for k,s,p,f,d,a,e,c in REGRAS]
 rows += [dict(id=k,dof=d,equacao=e,condicao=c,classe="hipotese_engenharia") for k,(d,e,c) in PROPOSTAS.items()]
 return rows if nome is None else next((r for r in rows if r["id"]==nome),None)
def semear(grafo, registros=None):
 """Graph observations not rewarded as performance; success means verified link, not mechanical proof."""
 if registros is None: registros=consultar()
 for r in registros:
  k=r['id']; ctx={"escopo":"estudo_mecanico","validacao_fisica":False,**r}
  for a,d in [("classificar_dof","dof:"+str(r["dof"])),("equacao","formula:"+r["equacao"]),("condicao","condicao:"+r["condicao"])]:
   grafo.registrar("estudo:"+k,a,d,sucesso=True,contexto=ctx,evento_id=ident("r1",k,a,d))
  if "fonte" in r:
   grafo.registrar("fonte:"+r["fonte"]+"#page="+str(r['pagina_pdf']),"documenta","estudo:"+k,True,contexto=ctx,evento_id=ident("r1",k,"fonte"))
def modelo_3d(l1,l2,t1,t2):
 """Original parametric open serial 2R link skeleton; coordinates in mm; no manufacturability implied."""
 if min(l1,l2)<=0: raise ValueError("Comprimentos positivos")
 p=(l1*math.cos(t1),l1*math.sin(t1),0.)
 q=(p[0]+l2*math.cos(t1+t2),p[1]+l2*math.sin(t1+t2),0.)
 return {"juntas":[(0.,0.,0.),p,q],"elos":[(0,1),(1,2)],"eixos":[(0,0,1),(0,0,1)],"dof":2,"unidade":"mm"}
def indexar_pdf_private(path):
 """Extract page identities, raster image hashes and vector drawing counts; does NOT interpret individual figures."""
 import fitz
 p=Path(path); h=hashlib.sha256(p.read_bytes()).hexdigest()
 out=[]
 with fitz.open(p) as doc:
  for i,pg in enumerate(doc):
   ims=[]
   for xref in {x[0] for x in pg.get_images()}:
    ims.append(hashlib.sha256(doc.extract_image(xref)["image"]).hexdigest())
   out.append({"pagina_pdf":i+1,"render_sha256":hashlib.sha256(pg.get_pixmap(matrix=fitz.Matrix(.5,.5),alpha=False).samples).hexdigest(),
               "raster_sha256":sorted(ims),"vetores":len(pg.get_drawings()),"semantica":"pendente"})
 return {"documento_sha256":h,"paginas":out,"privado":True}
def torque_ok(t_in,ratio,eta,load):
 return t_in*ratio*eta >= load
def treino_grafo(grafo, n=120, seed=7):
 """Native graph reinforcement on generated torque cases, for screening only."""
 rnd=random.Random(seed); count=0
 for i in range(n):
  t=rnd.uniform(.15,.8); load=rnd.uniform(.5,3); eta=rnd.uniform(.65,.95)
  # State bins only; graph learns which action is likelier to satisfy torque.
  k="ml_torque:"+str(int((load/(t*eta))//2))
  for ratio in (2,4,6):
   ok=torque_ok(t,ratio,eta,load)
   grafo.registrar(k,"ratio:"+str(ratio),"simulacao:"+("aprovada" if ok else "reprovada"),ok,
                   contexto={"sintetico":True,"entrada":[t,ratio,eta,load],"fisico":False},evento_id=ident("treino-r1",seed,i,ratio))
   count+=1
 return count
def avaliar_grafo(grafo, n=100, seed=701):
 """Holdout independent RNG. Compare constant ratio=2 vs learned screening; exact rule always final."""
 rnd=random.Random(seed); base=learn=abstain=strong=0
 for i in range(n):
  t=rnd.uniform(.15,.8); load=rnd.uniform(.5,3); eta=rnd.uniform(.65,.95)
  k="ml_torque:"+str(int((load/(t*eta))//2))
  s=grafo.sugerir(k,limite=1)
  base+=torque_ok(t,2,eta,load)
  strong+=torque_ok(t,6,eta,load)
  if not s or s[0]["nota"]<=0: abstain+=1; continue
  learn+=torque_ok(t,int(s[0]["acao"].split(":")[1]),eta,load)
 return {"holdout":n,"baseline_sucessos":base,"grafo_sucessos":learn,"abstencoes":abstain,"ratio6_constante":strong,"fisico":False}

# First pass: reviewed text captions/figures, not claimed automated vision.
FIGURAS = [
 ("ULiege",169,"5.7.1","eixo e dois elos","revoluta"),
 ("ULiege",170,"5.7.2","guia e cursor","prismatica"),
 ("ULiege",170,"5.7.3","eixo e luva","cilindrica"),
 ("ULiege",171,"5.7.4","fuso e porca","helicoidal"),
 ("ULiege",32,"2.4.4","quatro elos articulados","quatro_barras"),
 ("ULiege",70,"2.14.5","bielas de ombro","ombro_quatro_barras"),
 ("UFPR",18,"slide","duas rodas com dentes","modulo"),
 ("UFPR",36,"slide","pinhao e coroa interna","anelar"),
 ("MIT",2,"3.1.2","guias","PPP"),
 ("MIT",5,"3.2.2","elos e pinos","cinco_barras"),
 ("MIT",6,"3.2.3","plataformas e atuadores","stewart"),
]
def ligar_figuras(grafo, indices):
 """Requires private page hash indices keyed by UFPR/ULiege/MIT."""
 for source,page,fig,part,rule in FIGURAS:
  data=indices[source]["paginas"][page-1]
  f="figura:"+indices[source]["documento_sha256"]+":"+str(page)+":"+fig
  ctx={"tipo":"referencia_visual_por_legenda","pagina":page,"figura":fig,"hash_render_pagina":data["render_sha256"],
       "fonte":FONTES[source],"fisico":False,"interpretacao":"texto/legenda revisados; imagem individual nao segmentada"}
  for o,a,d in [(f,"representa","peca:"+part),("peca:"+part,"participa","estudo:"+rule)]:
   grafo.registrar(o,a,d,True,contexto=ctx,evento_id=ident("figura-r1",o,a,d))
 # Own geometry linked to a mathematical proof, never implies the original diagram was reconstructed.
 m=modelo_3d(30,20,0,math.pi/2)
 assert abs(m["juntas"][2][0]-30)<1e-8 and abs(m["juntas"][2][1]-20)<1e-8
 for o,a,d in [("formula:theta","exemplo","simulacao:2R-FK"),("simulacao:2R-FK","gera","modelo:2R-esqueleto")]:
  grafo.registrar(o,a,d,True,contexto={"tipo":"sintetico_matematico","modelo":m,"fisico":False},evento_id=ident("modelo-r1",o,a,d))

def treino_ml_supervisionado():
 """Separate learned logistic model. Formula labels not document claims. No deployment."""
 from sklearn.linear_model import LogisticRegression
 from sklearn.preprocessing import StandardScaler
 from sklearn.pipeline import make_pipeline
 def gerar(seed,n,holdout=False):
  r=random.Random(seed); X=[]; y=[]
  for _ in range(n):
   # Holdout includes ratios unseen in training, different parameter ranges.
   t=r.uniform(.1,.9) if holdout else r.uniform(.15,.8)
   ratio=r.choice((3,5,7)) if holdout else r.choice((2,4,6))
   eta=r.uniform(.55,.98) if holdout else r.uniform(.65,.95)
   load=r.uniform(.4,3.5) if holdout else r.uniform(.5,3)
   X.append([t,ratio,eta,load]);y.append(int(torque_ok(t,ratio,eta,load)))
  return X,y
 X,y=gerar(900,2000); Xt,yt=gerar(901,500,True)
 model=make_pipeline(StandardScaler(),LogisticRegression(max_iter=100,random_state=11))
 model.fit(X,y); probs=model.predict_proba(Xt)[:,1]; pred=model.predict(Xt)
 confident=[(float(p),z) for p,z in zip(probs,yt) if p<=.1 or p>=.9]
 s=model.steps[0][1]; lr=model.steps[1][1]
 return {"escopo":"sintetico_matematico","train":len(y),"holdout":len(yt),"ratios_treino":[2,4,6],"ratios_holdout":[3,5,7],
         "acertos":sum(int(a==b) for a,b in zip(pred,yt)),"baseline_formula_acertos":len(yt),
         "decisoes_confiantes":len(confident),"erros_confiantes":sum((p>=.9)!=bool(z) for p,z in confident),
         "falsos_positivos":sum(int(a==1 and b==0) for a,b in zip(pred,yt)),"abstencoes":len(yt)-len(confident),
         "pesos":{"media":s.mean_.tolist(),"escala":s.scale_.tolist(),"coef":lr.coef_.tolist(),"intercepto":lr.intercept_.tolist()},
         "promover":False,"validacao_fisica":False}
