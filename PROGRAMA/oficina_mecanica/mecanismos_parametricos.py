"""Biblioteca paramétrica R53, candidatos independentes e consultivos (SI).
As dimensões são próprias e conceituais. Não gera G-code nem aciona atuadores.
"""
import json, hashlib, math, sys, importlib, re
from pathlib import Path
from . import biomecanica as bio

SCHEMA="roboficina.mecanismos-candidatos/1"
FAMILIAS=("aspirador","humanoide","mao","inseto")
MOTORES=("engrenar","biela","came")

def motor_nativo(nome, entrada, parametros):
    if nome not in MOTORES: raise ValueError("motor não permitido")
    pasta=str(Path(__file__).resolve().parents[1]/"nucleo"/"motores")
    if pasta not in sys.path: sys.path.insert(0,pasta)
    mod=importlib.import_module(nome)
    if Path(mod.__file__).resolve().parent != Path(pasta).resolve():
        raise RuntimeError("origem do motor incompatível")
    out=mod.executar(entrada,parametros)
    if not isinstance(out,dict) or out.get("erro"): raise ValueError("motor nativo recusou entrada")
    manter={"engrenar":("reducao","distancia_centros_mm","choque_mm","torque_saida_nmm","aprovada"),
            "biela":("erro_mm","transmissao_minima_graus","da_volta_inteira","aprovado"),
            "came":("raio_base_mm","curso_mm","pressao_maxima_graus","erro_conferencia_mm","aprovado")}
    ret={k:out.get(k) for k in manter[nome]}
    return {"motor":nome,"origem":"nucleo/motores","entrada":entrada,"parametros":parametros,"resultado":ret,
            "sha_codigo":hashlib.sha256(Path(mod.__file__).read_bytes()).hexdigest()}

def prova_motor(nome,entrada,parametros):
    try: return motor_nativo(nome,entrada,parametros)
    except (ValueError,RuntimeError,ImportError,FileNotFoundError) as e:
        return {"motor":nome,"estado":"bloqueado","erro":str(e)[:200]}

def caixa(id,centro,dim,junta=None):
    return {"id":id,"tipo":"caixa","centro_m":centro,"dim_m":dim,"junta":junta}

def cilindro(id,centro,r,h,junta=None,rot=None):
    return {"id":id,"tipo":"cilindro","centro_m":centro,"raio_m":r,"altura_m":h,"rot_deg":rot or [0,0,0],"junta":junta}

def junta(id,pai,pivo,eixo,limites):
    return {"id":id,"pai":pai,"pivo_m":pivo,"eixo":eixo,"limites_rad":limites,"tipo":"revoluta","dof":1}

def _numero(v):
    return isinstance(v,(int,float)) and not isinstance(v,bool) and math.isfinite(v)

def _vetor(v,n):
    return isinstance(v,(list,tuple)) and len(v)==n and all(_numero(x) for x in v)

def _identificador(v):
    return isinstance(v,str) and re.fullmatch(r"[a-zA-Z0-9_]{1,64}",v) is not None

def validar_cad(p,juntas):
    if not isinstance(p,list) or not p or not isinstance(juntas,list):
        raise ValueError("coleções CAD inválidas")
    for x in p+juntas:
        if not isinstance(x,dict) or not _identificador(x.get("id")):
            raise ValueError("identificador CAD inválido")
    ids={x["id"] for x in p}
    if len(ids)!=len(p): raise ValueError("peça duplicada")
    js={j["id"]:j for j in juntas}
    if len(js)!=len(juntas): raise ValueError("junta duplicada")
    for j in juntas:
        pai=j["pai"]
        if pai is not None and (not _identificador(pai) or pai not in js): raise ValueError("pai inexistente")
        if not _vetor(j["pivo_m"],3): raise ValueError("pivô não finito ou inválido")
        if not _vetor(j["eixo"],3) or abs(math.hypot(*j["eixo"])-1)>1e-9: raise ValueError("eixo inválido")
        lim=j["limites_rad"]
        if not _vetor(lim,2) or not lim[0]<=0<=lim[1]: raise ValueError("curso inválido ou pose neutra fora do curso")
        if j["tipo"]!="revoluta" or isinstance(j["dof"],bool) or j["dof"]!=1: raise ValueError("tipo ou DOF inválido")
    for x in p:
        jid=x["junta"]
        if jid is not None and (not _identificador(jid) or jid not in js): raise ValueError("junta da peça ausente")
        if not _vetor(x["centro_m"],3): raise ValueError("centro não finito ou inválido")
        if x["tipo"]=="caixa":
            dims=x["dim_m"]
            if not _vetor(dims,3): raise ValueError("dimensão inválida")
        elif x["tipo"]=="cilindro":
            dims=[x["raio_m"],x["altura_m"]]
            if not _vetor(dims,2) or not _vetor(x["rot_deg"],3): raise ValueError("dimensão ou rotação inválida")
        else: raise ValueError("tipo de envelope desconhecido")
        if any(d<=0 for d in dims): raise ValueError("dimensão inválida")
    for j in juntas:
        vis=set(); a=j["id"]
        while a is not None:
            if a in vis: raise ValueError("ciclo de juntas")
            vis.add(a); a=js[a]["pai"]
    return {"pecas":len(p),"juntas":len(juntas),"dof_decl":sum(j["dof"] for j in juntas),"arvore_sem_ciclo":True,"coordenadas_finitas_pivot_eixo_dimensoes":True,"pose_neutra_dentro_curso":True}

def ficha_engenharia(p,juntas):
    """Extrai a ficha do CAD conceitual, sem inventar peça, carga ou acionamento."""
    qa=validar_cad(p,juntas)
    pecas=[]
    for x in p:
        dimensoes=({"largura":x["dim_m"][0]*1000,"profundidade":x["dim_m"][1]*1000,"altura":x["dim_m"][2]*1000}
                   if x["tipo"]=="caixa" else {"diametro":2*x["raio_m"]*1000,"altura":x["altura_m"]*1000})
        pecas.append({"id":x["id"],"tipo_envelope":x["tipo"],"centro_mm":[v*1000 for v in x["centro_m"]],"dimensoes_mm":dimensoes,
                      "rotacao_deg":x.get("rot_deg",[0,0,0]),"junta":x["junta"],"material":"não especificado","fixacao":"não especificada","origem":"CAD conceitual próprio"})
    eixos=[]
    for j in juntas:
        eixos.append({"id":j["id"],"tipo":j["tipo"],"pai":j["pai"],"pivo_mm":[v*1000 for v in j["pivo_m"]],
                      "eixo_unitario":j["eixo"],"limites_deg":[math.degrees(v) for v in j["limites_rad"]],
                      "curso_deg":math.degrees(j["limites_rad"][1]-j["limites_rad"][0]),
                      "dof_declarado":j["dof"],"pecas_diretas":[x["id"] for x in p if x["junta"]==j["id"]],
                      "juntas_filhas":[x["id"] for x in juntas if x["pai"]==j["id"]],
                      "acionador":"não especificado","prova_movimento_fisico":False})
    return {"schema":"roboficina.ficha-cad-conceitual/1","estado":"consultivo_nao_homologado","pecas":pecas,"juntas":eixos,
            "pecas_fixas":[x["id"] for x in p if x["junta"] is None],"verificacao_declarativa":qa,
            "lacunas_obrigatorias":["material e resistência","tolerâncias e fixações","massa e centro de massa reais","atuadores, sensores, alimentação e controle","interferência, movimento completo e ensaios"],
            "fabricacao_liberada":False,"hardware_acionado":False}

def scad(p):
    # CAD original em milímetros, sem alegar encaixe ou fabricação.
    def v(x,m=1): return "["+",".join(f"{y*m:.6g}" for y in x)+"]"
    linhas=["// Estudo paramétrico de envelopes. Não imprimir.", "$fn=36;"]
    for x in p:
        pref="// "+x["id"]+"\ntranslate("+v(x["centro_m"],1000)+") "
        if x["tipo"]=="caixa": body="cube("+v(x["dim_m"],1000)+", center=true);"
        else: body="rotate("+v(x["rot_deg"])+") cylinder(h="+str(x["altura_m"]*1000)+",r="+str(x["raio_m"]*1000)+",center=true);"
        linhas.append(pref+body)
    return "\n".join(linhas)+"\n"

def asp():
    p=[cilindro("chassi",[0,0,.044],.12,.035),cilindro("tampa",[0,0,.071],.12,.010),
       caixa("coletor_envelope",[-.025,0,.054],[.08,.10,.035]),caixa("ventilador_envelope",[.05,0,.053],[.04,.042,.035]),
       caixa("filtro_envelope",[.020,0,.052],[.008,.05,.028]),caixa("bocal_envelope",[.04,0,.015],[.03,.11,.012]),
       cilindro("rolo_escova",[.04,0,.013],.012,.10,"rolo",[90,0,0]),cilindro("rodizio",[-.09,0,.014],.013,.022,"rodizio",[90,0,0])]
    j=[junta("rolo",None,[.04,0,.013],[0,1,0],[-math.pi,math.pi]),junta("rodizio",None,[-.09,0,.014],[0,1,0],[-math.pi,math.pi])]
    for s,n in ((-1,"esq"),(1,"dir")):
        pos=[0,s*.083,.028]; p.append(cilindro("roda_"+n,pos,.028,.018,n,[90,0,0]));j.append(junta(n,None,pos,[0,1,0],[-math.pi,math.pi]))
    p.extend([caixa("sensor_obstaculo",[.111,0,.058],[.01,.02,.01]),caixa("sensor_queda",[.08,.06,.02],[.012,.012,.008])])
    x=bio.aspirador({"largura_efetiva_m":.166,"esq_ms":.12,"dir_ms":.12,"desaceleracao_ms2":.6,"latencia_s":.06,"alcance_obstaculo_m":.10,"folga_sensor_queda_m":.06,"reserva_m":.015})
    m=prova_motor("engrenar",{"modulo":1,"dentes_motor":20,"dentes_movida":30,"torque_motor_nmm":20},{})
    return p,j,{"frenagem_ideal":x,"motores":[m]} ,["Sucção/filtro/escovas são envelopes; sem ensaio de fluxo, mapa, autonomia, queda ou retorno.","Rodas e rolo pedem eixo, mancais e folgas físicas; freio estimado não prova segurança."]

def humanoide():
    p=[caixa("pelve",[0,0,.18],[.060,.105,.035]),caixa("tronco",[0,0,.25],[.060,.12,.105]),cilindro("cabeca",[0,0,.334],.035,.055)]
    j=[]
    for s,n in ((-1,"e"),(1,"d")):
        y=s*.045
        for name,parent,pos,lim in (("quadril",None,[0,y,.18],[-.7,.7]),("joelho","quadril_"+n,[0,y,.10],[-1.5,.15]),("tornozelo","joelho_"+n,[0,y,.025],[-.5,.5])):
            j.append(junta(name+"_"+n,parent,pos,[0,1,0],lim))
        p.extend([caixa("coxa_"+n,[0,y,.14],[.026,.027,.08],"quadril_"+n),caixa("perna_"+n,[0,y,.0625],[.022,.025,.075],"joelho_"+n),caixa("pe_"+n,[.012,y,.0125],[.07,.045,.025],"tornozelo_"+n)])
        j.extend([junta("ombro_"+n,None,[0,s*.075,.28],[0,1,0],[-1.2,1.2]),junta("cotovelo_"+n,"ombro_"+n,[0,s*.075,.22],[0,1,0],[-1.5,.2])])
        p.extend([caixa("braco_"+n,[0,s*.075,.25],[.022,.024,.06],"ombro_"+n),caixa("antebraco_"+n,[0,s*.075,.19],[.02,.023,.06],"cotovelo_"+n)])
    # Pés retangulares, não pontos: união convexa para pose estática planejada.
    cont=[(x,s*.045+y) for s in (-1,1) for x in (-.023,.047) for y in (-.0225,.0225)]
    margem=bio.margem(cont,[0,0])
    ik=bio.cinematic({"elos_m":[.08,.075],"alvo_m":[.03,-.13],"limites_rad":[[-3.14,0],[-2,2]]})
    return p,j,{"margem_apoio_estatico_m":margem,"ik_sagital":ik,"motores":[]} ,["Equilíbrio com dois pés em pose estática ideal; marcha bípede e contato real não comprovados.","Faltam eixos laterais, atuação, estabilidade dinâmica, centros de massa reais e testes de torque."]

def mao():
    p=[caixa("palma",[0,0,.012],[.073,.045,.024])]; j=[]
    for i in range(4):
        y=-.0165+i*.011
        last=None
        for k in range(3):
            x=.0365+k*.022; nome=f"dedo{i+1}_{k+1}"
            j.append(junta(nome,last,[x,y,.012],[0,1,0],[-1.2,.1]))
            p.append(caixa(nome,[x+.011,y,.012],[.020,.009,.010],nome));last=nome
    j.extend([junta("oposicao",None,[.022,-.022,.012],[0,0,1],[-.6,.6]),junta("polegar","oposicao",[.044,-.034,.012],[0,1,0],[-1,.1])])
    p.extend([caixa("polegar_prox",[.033,-.028,.012],[.022,.012,.012],"oposicao"),caixa("polegar_dist",[.055,-.034,.012],[.02,.011,.011],"polegar")])
    poses=[]
    for q in (0,-.35,-.7,-1.0):
        pos,_=bio.fk([.022,.022,.022],[q,q,q]); poses.append({"q_rad":[q]*3,"ponta_m":pos})
    # Quatro barras: três poses não colineares de translação, pinos separados.
    m=prova_motor("biela",{"posicoes":[[5*math.cos(g),5*math.sin(g),0] for g in (math.pi/4,math.pi/2,3*math.pi/4)],"pinos":[[0,0],[20,0]]},{})
    return p,j,{"fechamento_planar":poses,"motores":[m]},["Dedos e polegar não são prótese nem mecanismo de força validado.","Biela é proposta de acoplamento; curso real, pinçamento, cabo/roldana, contato e espessura precisam de prova."]

def inseto():
    p=[cilindro("corpo",[0,0,.05],.05,.025)]; j=[]; pes={}
    fases={"AE":(1,1),"MD":(0,-1),"PE":(-1,1),"AD":(1,-1),"ME":(0,1),"PD":(-1,-1)}
    for k,(x,y) in fases.items():
        pos=[x*.043,y*.043,.05]; pe=[x*.09,y*.09];pes[k]=pe
        j.append(junta("anca_"+k,None,pos,[0,0,1],[-.5,.5]))
        j.append(junta("joelho_"+k,"anca_"+k,[x*.067,y*.067,.035],[0,1,0],[-.8,.8]))
        p.extend([caixa("coxa_"+k,[x*.056,y*.056,.043],[.027,.012,.015],"anca_"+k),caixa("tibia_"+k,[x*.08,y*.08,.018],[.026,.012,.036],"joelho_"+k)])
    r=bio.marcha({"perfil":"hexapode","pes_xy_m":pes,"com_xy_m":[0,0],"amostras":24})
    m=prova_motor("came",{"trechos":[{"graus":120,"ate_mm":2},{"graus":120,"ate_mm":2},{"graus":120,"ate_mm":0}],"rpm":20},{"pontos":90})
    return p,j,{"tripodes":r,"motores":[m]},["Trípodes planejados, geometria de pernas é envelope.","Came isolado não representa uma transmissão de seis pernas; acoplamento, ancoragem e sincronismo precisam de simulação completa."]

def executar(entrada=None,parametros=None):
    try:
        a=bio.objeto(entrada if entrada is not None else {},"entrada")
        perfil=bio.texto(a.get("perfil"),"perfil")
        if perfil not in FAMILIAS: raise ValueError("família desconhecida")
        p,j,r,l={"aspirador":asp,"humanoide":humanoide,"mao":mao,"inseto":inseto}[perfil]()
        g=validar_cad(p,j)
        ret={"schema":SCHEMA,"id":perfil+"-r53-candidato","perfil":perfil,"estado":"envelope_cad_nao_homologado","unidades":"SI","cad":{"pecas":p,"juntas":j,"opencad_mm":scad(p),"verificacao_arvore":g},"provas":r,"lacunas":l,"ficha_engenharia":ficha_engenharia(p,j),"hardware_acionado":False,"fabricacao_liberada":False}
        ret["sha256"]=hashlib.sha256(json.dumps(ret,sort_keys=True,allow_nan=False).encode()).hexdigest()
        return ret
    except (ValueError,TypeError,KeyError,OverflowError) as e:
        return {"schema":SCHEMA,"estado":"entrada_rejeitada","erro":str(e),"fabricacao_liberada":False}
