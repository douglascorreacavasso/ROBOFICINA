"""Planejamento de apoio e replanejamento consultivo para quadrupedes. SI; nenhuma atuacao."""
from math import atan2, cos, sin, acos, hypot, sqrt, dist
from .biomecanica import numero, vetor, objeto, lista, texto, margem

NOMES=("AE","AD","PE","PD")
FAMILIAS={"diagonal":{"AE":0,"PD":0,"AD":.5,"PE":.5},"passo_lento":{"AE":0,"PE":.25,"AD":.5,"PD":.75}}
DUTY={"diagonal":.5,"passo_lento":.8}

def ponto(fase, offset, hip, stride, lift, duty):
    t=fase-offset; ciclo=int(t//1); u=t-ciclo
    x=hip[0]+stride*(ciclo+offset+duty/2)
    if u<duty:
        return [x,hip[1],0.0], True
    f=(u-duty)/(1-duty)
    # Interpolacao cubica de velocidade nula nas transicoes; altura senoidal.
    return [x+stride*(3*f*f-2*f*f*f),hip[1],lift*sin(3.141592653589793*f)**2],False

def ik3(p, h, l, lim):
    dx,dy,dz=(x-y for x,y in zip(p,h))
    lateral=atan2(dy,-dz)
    z=-hypot(dy,dz)
    c=(dx*dx+z*z-l[0]**2-l[1]**2)/(2*l[0]*l[1])
    if abs(c)>1+1e-10 or dz>=0: return None
    k=-acos(max(-1,min(1,c)))
    a=atan2(z,dx)-atan2(l[1]*sin(k),l[0]+l[1]*cos(k))
    out=[lateral,a,k]
    if not all(lo<=v<=hi for v,(lo,hi) in zip(out,lim)): return None
    x=l[0]*cos(a)+l[1]*cos(a+k); z=l[0]*sin(a)+l[1]*sin(a+k)
    fk=[h[0]+x,h[1]-z*sin(lateral),h[2]+z*cos(lateral)]
    return {"q_rad":out,"residuo_fk_m":dist(fk,p)}

def gerar(a, familia):
    hips=objeto(a.get("quadris_xy_m"),"quadris_xy_m")
    if set(hips)!=set(NOMES): raise ValueError("quadris devem conter AE,AD,PE,PD")
    hips={k:vetor(v,2,"quadril") for k,v in hips.items()}
    h=numero(a.get("altura_m"),"altura",1e-4,100)
    stride=numero(a.get("passo_m"),"passo_m",1e-4,100)
    lift=numero(a.get("elevacao_m"),"elevacao_m",0,h*.9)
    l=vetor(a.get("elos_m"),2,"elos_m")
    if min(l)<=0: raise ValueError("elos inválidos")
    lim=[vetor(v,2,"limite") for v in lista(a.get("limites_rad"),"limites_rad",3)]
    if len(lim)!=3 or any(x>y for x,y in lim): raise ValueError("limites 3 eixos obrigatórios")
    n=int(numero(a.get("amostras",80),"amostras",20,128))
    desloc=numero(a.get("deslocamento_com_max_m"),"deslocamento_com_max_m",0,100)
    mmin=numero(a.get("margem_min_m",.002),"margem_min_m",0,100)
    off=FAMILIAS[familia]; duty=DUTY[familia]
    def quadro(t):
        patas={k:ponto(t,off[k],hips[k],stride,lift,duty) for k in NOMES}
        apoio=[k for k,(p,c) in patas.items() if c]
        return patas,apoio
    def centro(t):
        p,ap=quadro(t); pts=[p[k][0] for k in ap]
        return [sum(v[j] for v in pts)/len(pts) for j in (0,1)] if pts else [stride*t,0]
    # Entre fases de 3 contatos, suavizar deslocamento com os 4 pés apoiados.
    def com_xy(t,apoio):
        if len(apoio)!=4: return centro(t)
        prev=next((t-i/1000.0 for i in range(1,100) if len(quadro(t-i/1000.0)[1])!=4),t)
        prox=next((t+i/1000.0 for i in range(1,100) if len(quadro(t+i/1000.0)[1])!=4),t)
        if prox<=prev: return centro(t)
        c0=centro(prev); c1=centro(prox); f=(t-prev)/(prox-prev); f=f*f*(3-2*f)
        return [c0[j]*(1-f)+c1[j]*f for j in (0,1)]
    qs=[]; falhas={"apoio":0,"margem":0,"ik":0,"deslocamento_com":0,"ancora":0}; anterior={}
    for i in range(n+1):
        t=i/n
        patas,apoio=quadro(t); com=com_xy(t,apoio)
        m=margem([patas[k][0][:2] for k in apoio],com)
        if len(apoio)<3 or m is None: falhas["apoio"]+=1
        elif m<mmin: falhas["margem"]+=1
        if hypot(com[0]-stride*t,com[1])>desloc: falhas["deslocamento_com"]+=1
        sol={}
        for k,(p,cont) in patas.items():
            hip=[hips[k][0]+com[0],hips[k][1]+com[1],h]
            q=ik3(p,hip,l,lim)
            if q is None: falhas["ik"]+=1
            if cont and k in anterior and anterior[k][1] and dist(p,anterior[k][0])>1e-9: falhas["ancora"]+=1
            sol[k]={"pe_m":p,"apoio_planejado":cont,"ik":q}
        anterior=patas
        qs.append({"fase":t,"com_xy_m":com,"margem_m":m,"patas":sol})
    return {"familia":familia,"falhas":falhas,"viavel_quase_estatico":not any(falhas.values()),"quadros":qs}

def compatibilidade(eixos):
    # Coordenadas do planejador: x longitudinal, y lateral, z vertical.
    eixos=objeto(eixos,"eixos_das_pernas")
    if set(eixos)!=set(NOMES): raise ValueError("topologia deve conter quatro pernas")
    faltas={}
    for k,v in eixos.items():
        e=[vetor(x,3,"eixo") for x in lista(v,"eixos",3)]
        if any(abs(hypot(*x)-1)>1e-6 for x in e): raise ValueError("eixo deve ser unitário")
        esperado=[(1,0,0),(0,1,0),(0,1,0)]
        if len(e)!=3 or any(abs(sum(i*j for i,j in zip(x,y)))<.999 for x,y in zip(e,esperado)):
            faltas[k]={"eixos_declarados":e,"esperado":esperado}
    return faltas

def replanejar(desafio, entrada):
    d=objeto(desafio,"desafio"); a=objeto(entrada,"entrada")
    if d.get("schema")!="roboficina.desafio-mecanico/1": raise ValueError("schema de desafio invalido")
    perfil=texto(a.get("perfil"),"perfil")
    if perfil not in ("cao","gato","quadrupede"): raise ValueError("somente quadrupede para esta prova")
    if "eixos_das_pernas" in a:
        incompat=compatibilidade(a["eixos_das_pernas"])
        if incompat:
            return {"schema":"roboficina.replanejamento-mecanico/1","desafio_id":texto(d.get("id"),"id"),"perfil":perfil,"estado":"bloqueado_topologia","alternativa":None,"incompatibilidades":incompat,"candidatos":[],"receita_proposta":[{"acao":"propor_topologia_separada_3R","adicionar":"eixo longitudinal de abducao/aducao; manter dois eixos sagitais","validar":"limites, mancal, transmissão, interferencia e massas; sem alterações no modelo original"}],"metacognicao":{"politica":"não inventar terceiro eixo nem transmitir pose impossível","lacunas":["geometria 3R não comprovada","corretor estático não prova marcha"]},"destinos_propostos":["CAIN","MOTRIZ","Fábrica de Regras","Fábrica de Receitas","Pensamento Robô"],"autoriza_execucao":False,"promove_motor":False,"autoriza_fabricacao":False}
    primeiro=texto(a.get("familia_inicial","diagonal"),"familia")
    if primeiro not in FAMILIAS: raise ValueError("familia desconhecida")
    candidatos=[gerar(a,primeiro)]
    if not candidatos[0]["viavel_quase_estatico"] and primeiro!="passo_lento":
        candidatos.append(gerar(a,"passo_lento"))
    escolhido=next((i for i in candidatos if i["viavel_quase_estatico"]),None)
    lacunas=["Contatos, atrito e força são hipóteses; margem e IK em posições amostradas não provam dinâmica nem colisão contínua.","Modelo 3R idealizado com eixo lateral; não inferir geometria ou cursos escondidos.","Revalidar montagem/correção, massa, força, malhas e controles reais."]
    return {"schema":"roboficina.replanejamento-mecanico/1","desafio_id":texto(d.get("id"),"id"),"perfil":perfil,"estado":"candidato_quase_estatico" if escolhido else "bloqueado","alternativa":escolhido["familia"] if escolhido else None,"candidatos":candidatos,"receita_proposta":[{"acao":"adotar_apenas_para_proxima_simulacao","familia":escolhido["familia"],"validar":"ancoras, IK, margem, colisao, torque"}] if escolhido else [{"acao":"rever dimensoes, deslocamento do CoM, limites de articulação e apoio antes de gerar movimento"}],"metacognicao":{"politica":"falha de apoio/IK/ancora modifica candidato; não aprova fabricação", "lacunas":lacunas},"destinos_propostos":["CAIN","MOTRIZ","Fábrica de Regras","Fábrica de Fórmulas","Fábrica de Receitas","Fábrica de Metacognição","Pensamento Robô"],"autoriza_execucao":False,"promove_motor":False,"autoriza_fabricacao":False}

def executar(entrada=None, parametros=None):
    try:
        pacote=objeto(entrada,"entrada")
        return replanejar(objeto(pacote.get("desafio"),"desafio"),objeto(pacote.get("modelo"),"modelo"))
    except (ValueError,TypeError,KeyError,OverflowError) as e:
        return {"schema":"roboficina.replanejamento-mecanico/1","estado":"entrada_rejeitada","erro":str(e),"autoriza_execucao":False,"promove_motor":False,"autoriza_fabricacao":False}
