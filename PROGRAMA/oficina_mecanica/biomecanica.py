"""ROBOFICINA: calculos mecanicos consultivos, SI. Sem comandos, hardware ou escrita."""
import json
import math
from pathlib import Path

ESQUEMA = "roboficina.biomecanica/1"
G = 9.80665
LIMITE = 128
BASE = json.loads(Path(__file__).with_name("biomecanica_base.json").read_text(encoding="utf-8"))
PERFIS = BASE["perfis"]

def numero(v, nome, minimo=-1e9, maximo=1e9):
    if isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v) or not minimo <= v <= maximo:
        raise ValueError("valor invalido: " + nome)
    return float(v)

def vetor(v, n, nome):
    if not isinstance(v, (list, tuple)) or len(v) != n:
        raise ValueError("vetor invalido: " + nome)
    return [numero(x, nome) for x in v]

def lista(v, nome, maximo=LIMITE):
    if not isinstance(v, list) or len(v) > maximo:
        raise ValueError("lista invalida: " + nome)
    return v

def texto(v, nome, maximo=200):
    if not isinstance(v, str) or not v.strip() or len(v) > maximo:
        raise ValueError("texto invalido: " + nome)
    return v

def objeto(v, nome):
    if not isinstance(v, dict):
        raise ValueError("objeto invalido: " + nome)
    return v

def fk(elos, q):
    if len(elos) != len(q):
        raise ValueError("elos e juntas incompatíveis")
    x = y = t = 0.0
    origens = []
    for l, a in zip(elos, q):
        origens.append((x, y))
        t += a
        x += l * math.cos(t)
        y += l * math.sin(t)
    return (x, y), origens

def cinematic(a):
    elos = [numero(x, "elo_m", 1e-6, 100) for x in lista(a.get("elos_m"), "elos_m", 16)]
    if not elos:
        raise ValueError("nenhum elo")
    limites = a.get("limites_rad")
    if limites is not None:
        limites = [vetor(x, 2, "limite_rad") for x in lista(limites, "limites_rad", 16)]
        if len(limites) != len(elos) or any(x > y for x, y in limites):
            raise ValueError("limites incompatíveis")
    dentro = lambda q: limites is None or all(x <= z <= y for z, (x, y) in zip(q, limites))
    r = {"limites_declarados": limites is not None, "solucoes_ik": [], "lacunas": []}
    if limites is None:
        r["lacunas"].append("limites articulares do projeto")
    q = a.get("q_rad")
    if "alvo_m" in a:
        x, y = vetor(a["alvo_m"], 2, "alvo_m")
        if len(elos) != 2:
            raise ValueError("IK analítica somente para 2 elos; consultar TENDÃO para 3D")
        l1, l2 = elos
        c = (x*x+y*y-l1*l1-l2*l2)/(2*l1*l2)
        if abs(c) > 1 + 1e-10:
            r["lacunas"].append("alvo fora do alcance"); r["alcancavel"] = False
        else:
            c = max(-1, min(1, c))
            for s in dict.fromkeys([math.acos(c), -math.acos(c)]):
                t = math.atan2(y,x)-math.atan2(l2*math.sin(s),l1+l2*math.cos(s))
                p, _ = fk(elos,[t,s])
                r["solucoes_ik"].append({"q_rad":[t,s],"limites_ok":dentro([t,s]),"residuo_m":math.hypot(x-p[0],y-p[1]),"singular":abs(math.sin(s))<1e-6})
            r["alcancavel"] = any(v["limites_ok"] for v in r["solucoes_ik"])
            if not r["alcancavel"]: r["lacunas"].append("alvo fora dos limites")
            if any(v["singular"] for v in r["solucoes_ik"]): r["lacunas"].append("singularidade")
    if q is not None:
        q = [numero(v,"q_rad") for v in lista(q,"q_rad",16)]
        p, origens = fk(elos,q)
        r.update(ponta_m=p, limites_ok=dentro(q))
        if not r["limites_ok"]: r["lacunas"].append("pose fora dos limites")
        if "forca_ponta_n" in a or "massas_kg" in a:
            f = vetor(a.get("forca_ponta_n",[0,0]),2,"forca_ponta_n")
            massas = [numero(v,"massa",0,1e4) for v in lista(a.get("massas_kg",[0]*len(q)),"massas_kg",16)]
            if len(massas) != len(q): raise ValueError("massas incompatíveis")
            pontos = origens[1:] + [p]
            centros = [((o[0]+e[0])/2,(o[1]+e[1])/2) for o,e in zip(origens,pontos)]
            t = []
            for i,o in enumerate(origens):
                tau = (p[0]-o[0])*f[1]-(p[1]-o[1])*f[0]
                tau -= sum((centros[j][0]-o[0])*G*massas[j] for j in range(i,len(q)))
                t.append(tau)
            r["torque_equilibrio_nm"] = [-v for v in t]
            if "torque_continuo_nm" in a:
                cap = [numero(v,"torque contínuo",0) for v in lista(a["torque_continuo_nm"],"torques",16)]
                if len(cap) != len(q): raise ValueError("torques incompatíveis")
                r["torque_estatico_dentro_declarado"] = all(abs(v)<=c for v,c in zip(t,cap))
                if not r["torque_estatico_dentro_declarado"]: r["lacunas"].append("torque estatico excede capacidade declarada")
            else: r["lacunas"].append("capacidade contínua de torque")
            if "massas_kg" not in a: r["lacunas"].append("massa dos elos ignorada")
        else: r["lacunas"].append("forcas e massas nao fornecidas")
    if q is None and "alvo_m" not in a: raise ValueError("fornecer q_rad ou alvo_m")
    r["lacunas"].extend(["inercia, perdas, folgas e temperatura não avaliadas","torque e cinematica apenas no plano informado"])
    return r

def cruz(o,a,b):
    return (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])

def casco(pontos):
    p=sorted(set(tuple(v) for v in pontos))
    if len(p)<3: return p
    lower=[]
    for v in p:
        while len(lower)>1 and cruz(lower[-2],lower[-1],v)<=0: lower.pop()
        lower.append(v)
    upper=[]
    for v in reversed(p):
        while len(upper)>1 and cruz(upper[-2],upper[-1],v)<=0: upper.pop()
        upper.append(v)
    return lower[:-1]+upper[:-1]

def margem(pontos, com):
    h=casco(pontos)
    if len(h)<3: return None
    return min(cruz(a,b,com)/math.dist(a,b) for a,b in zip(h,h[1:]+h[:1]))

def marcha(a):
    perfil=texto(a.get("perfil"),"perfil")
    if perfil not in PERFIS or "fases" not in PERFIS[perfil]: raise ValueError("perfil sem marcha")
    spec=PERFIS[perfil]; fases=spec["fases"]
    duty=numero(a.get("duty",spec["duty"]),"duty",0.01,1)
    n=int(numero(a.get("amostras",24),"amostras",4,LIMITE))
    pes=a.get("pes_xy_m"); com=a.get("com_xy_m")
    if pes is not None:
        pes=objeto(pes,"pes_xy_m")
        if set(pes)!=set(fases): raise ValueError("nomes de pés incompatíveis")
        pes={k:vetor(v,2,"pé") for k,v in pes.items()}
    if com is not None: com=vetor(com,2,"com")
    q=[]
    for i in range(n):
        p=i/n
        apoio=[k for k,f in fases.items() if (p-f)%1<duty]
        m=margem([pes[k] for k in apoio],com) if pes is not None and com is not None else None
        q.append({"fase":p,"apoio_planejado":apoio,"margem_estatica_m":m})
    adequados=sum(v["margem_estatica_m"] is not None and v["margem_estatica_m"]>1e-6 for v in q)
    return {"perfil":perfil,"marcha":spec["marcha"],"duty":duty,"fases":fases,"amostras":q,"amostras_com_margem_positiva":adequados,"apoio_estatico_candidato":adequados==n,"lacunas":["contato real e trajetória do CoM não medidos","modelo discreto de contatos pontuais; pés com área e equilíbrio dinâmico não avaliados","marcha sintética não reproduz automaticamente a transmissão"]}

def diferencial(a):
    d=numero(a.get("largura_efetiva_m"),"largura efetiva",1e-6,100)
    vl=numero(a.get("esq_ms"),"velocidade esq",-100,100); vr=numero(a.get("dir_ms"),"velocidade dir",-100,100)
    v=(vl+vr)/2; w=(vr-vl)/d
    r={"velocidade_ms":v,"rotacao_rad_s":w,"raio_m":v/w if abs(w)>1e-10 else None,"lacunas":["cinematica ideal; escorregamento, rodízio e aderência não medidos"]}
    return r

def aspirador(a):
    r=diferencial(a)
    # Limite conservador: usar a maior velocidade de uma roda, não a média.
    v=max(abs(a["esq_ms"]),abs(a["dir_ms"]))
    dec=numero(a.get("desaceleracao_ms2"),"desaceleracao",1e-6,100)
    lat=numero(a.get("latencia_s"),"latencia",0,100)
    dist=v*lat+v*v/(2*dec)
    sensor=numero(a.get("alcance_obstaculo_m"),"sensor obstaculo",0,100)
    queda=numero(a.get("folga_sensor_queda_m"),"sensor queda",0,100)
    reserva=numero(a.get("reserva_m",0.05),"reserva",0,100)
    r.update(parada_m=dist, margem_obstaculo_m=sensor-dist-reserva,margem_queda_m=queda-dist-reserva)
    if min(r["margem_obstaculo_m"],r["margem_queda_m"])<=0: r["lacunas"].append("margem de parada insuficiente")
    if "pressao_pa" in a and "vazao_m3s" in a:
        r["potencia_ar_ideal_w"]=numero(a["pressao_pa"],"pressao",0)*numero(a["vazao_m3s"],"vazao",0)
    r["lacunas"].extend(["validar desaceleração real, geometria de giro e sensores em bancada","cobertura/navigation e retorno à base exigem mapa, localização, obstáculos, autonomia e prova","sucção depende da curva pressão-vazão do ventilador, filtro, vedação, escovas e carga; potência do ar não prova limpeza"])
    return r

def garra(a):
    m=numero(a.get("massa_kg"),"massa",0,100)
    mu=numero(a.get("atrito"),"atrito",1e-6,5)
    fs=numero(a.get("fator",2),"fator",1,10)
    abertura=numero(a.get("abertura_m"),"abertura",0,100)
    largura=numero(a.get("largura_objeto_m"),"largura objeto",0,100)
    r={"normal_por_dedo_n":m*G*fs/(2*mu),"abertura_suficiente":abertura>=largura,"lacunas":["objeto inerte e dois contatos laterais simétricos; aderência e pressão não validadas","verificar limites mecânicos e proteção contra pinçamento"]}
    if "capacidade_normal_por_dedo_n" in a:
        r["forca_dentro_declarada"]=r["normal_por_dedo_n"]<=numero(a["capacidade_normal_por_dedo_n"],"forca",0)
    else: r["lacunas"].append("capacidade normal por dedo")
    return r

def interferencias(a):
    boxes=lista(a.get("caixas_m"),"caixas_m",64); b=[]
    for e in boxes:
        e=objeto(e,"caixa")
        nome=texto(e.get("id"),"id")
        if nome in [x[0] for x in b]: raise ValueError("id repetido")
        lo=vetor(e.get("min"),3,"min"); hi=vetor(e.get("max"),3,"max")
        if any(x>=y for x,y in zip(lo,hi)): raise ValueError("caixa degenerada")
        b.append((nome,lo,hi))
    hits=[]
    for i,(id1,l1,h1) in enumerate(b):
        for id2,l2,h2 in b[i+1:]:
            if all(min(x,y)>=max(u,v) for x,y,u,v in zip(h1,h2,l1,l2)): hits.append([id1,id2])
    return {"pares_aabb":hits,"lacunas":["AABB é triagem conservadora; considerar juntas permitidas, malhas e curso contínuo; ausência de pares não prova montagem"]}

def propostas(perfil, operacao, r, evidencia, mecanismos):
    # Contrato inerte e isolado; não chama provedores, não escreve grafos.
    p=[{"destino":"Fábrica de Regras","artefato":"restricoes_e_gates"},
       {"destino":"Fábrica de Fórmulas","artefato":"equacoes_SI"},
       {"destino":"Fábrica de Receitas","artefato":"roteiro_de_verificacao"},
       {"destino":"Fábrica de Metacognição","artefato":"lacunas_e_contraprovas"},
       {"destino":"CAIN","artefato":"alternativas_consultivas"},
       {"destino":"Pensamento Robô/Grafo","artefato":"recibo_a_revisar"}]
    for m in mecanismos:
        if m not in BASE["mecanismos"]: raise ValueError("mecanismo desconhecido")
        p.append({"destino":"MOTRIZ",**BASE["mecanismos"][m],"mecanismo":m})
    return [{**x,"status":"proposta_nao_executada","perfil":perfil,"operacao":operacao,"evidencia":evidencia,"lacunas":r.get("lacunas",[])} for x in p]

OPERACOES={"cinematica":cinematic,"marcha":marcha,"esteiras":diferencial,"aspirador":aspirador,"garra":garra,"interferencias":interferencias}

def executar(entrada=None, parametros=None):
    try:
        a=objeto(entrada if entrada is not None else {},"entrada")
        op=texto(a.get("operacao","catalogo"),"operacao")
        if op=="catalogo": return {"schema":ESQUEMA,"status":"consultivo","dados":BASE,"fabricacao_liberada":False}
        if op not in OPERACOES: raise ValueError("operação desconhecida")
        perfil=texto(a.get("perfil",op),"perfil")
        if perfil not in PERFIS: raise ValueError("perfil desconhecido")
        declaracoes=[]
        for e in lista(a.get("evidencias",[]),"evidencias",32):
            e=objeto(e,"evidencia")
            declaracoes.append({"referencia":texto(e.get("referencia"),"referencia"),"tipo":texto(e.get("tipo"),"tipo"),"verificacao":"declaracao_do_solicitante_nao_verificada"})
        r=OPERACOES[op](a)
        mecanismos=lista(a.get("mecanismos",[]),"mecanismos",8)
        if op=="cinematica" and a.get("sugerir_ik3d") is True and "ik3d" not in mecanismos: mecanismos=mecanismos+["ik3d"]
        return {"schema":ESQUEMA,"status":"candidato_consultivo_nao_validado","perfil":perfil,"operacao":op,"dados":r,"evidencias":declaracoes,"encaminhamentos":propostas(perfil,op,r,declaracoes,mecanismos),"fabricacao_liberada":False,"hardware_acionado":False}
    except (ValueError,TypeError,KeyError,OverflowError) as e:
        return {"schema":ESQUEMA,"status":"entrada_rejeitada","erro":str(e),"fabricacao_liberada":False,"hardware_acionado":False}
