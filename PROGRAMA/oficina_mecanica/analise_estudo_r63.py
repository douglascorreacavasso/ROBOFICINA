"""Read-only evidence for mechanical interfaces of authorized local STL studies.

Requires NumPy; supports binary STL in a common coordinate frame. Rings are
restricted to crease edges on coordinate planes, so this is NOT a general joint
detector. Matches are candidates, including fasteners and false positives.
No actuator, wiring, board, load, firmware or manufacturing is authorized.
Use the package's declared unit and reviewed assembly transform, never guess.
Native integration: dispatch analyze(prog, project_id) only for a verified local
study and present its results in a non-actuating review dialog.
Synthetic self-test: python analise_estudo_r63.py
"""
import json, hashlib, os, re, struct, math, collections
from pathlib import Path
import numpy as np

SCHEMA="roboficina.analise-mecanica-estudo/1"
ID_RE=re.compile(r"imp[a-f0-9]{24}")
SHA_RE=re.compile(r"[a-f0-9]{64}")
MAX_FILES=64
MAX_TRIANGLES=250000
MAX_FEATURES=60
EPS=0.002
def sha(data): return hashlib.sha256(data).hexdigest()
def roundvec(v): return [round(float(x),4) for x in v]
def read_stl(raw):
    if len(raw)<84: raise ValueError("STL truncado")
    count=struct.unpack_from("<I",raw,80)[0]
    if count<1 or count>MAX_TRIANGLES or len(raw)!=84+50*count:
        raise ValueError("STL binario ou limite invalido")
    dt=np.dtype([("n","<f4",(3,)),("v","<f4",(3,3)),("attr","<u2")])
    v=np.frombuffer(raw,dtype=dt,offset=84,count=count)["v"].astype(np.float64)
    if not np.isfinite(v).all() or np.max(np.abs(v))>1e6: raise ValueError("coordenadas invalidas")
    return v
def ring_features(tri):
    # Crease-edge topology, exact source vertices quantized to 0.002 coordinate unit.
    # Never infer mechanism from filename; plane and residual are measured.
    flat=tri.reshape(-1,3)
    _, inv=np.unique(np.rint(flat/EPS).astype(np.int64),axis=0,return_inverse=True)
    first=np.full(int(inv.max())+1,len(flat),dtype=int)
    np.minimum.at(first,inv,np.arange(len(flat)))
    p=flat[first]; faces=inv.reshape(-1,3)
    n=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
    norm=np.linalg.norm(n,axis=1)
    n=n/np.maximum(norm[:,None],1e-15)
    # Edges only where two valid faces meet at a meaningful crease.
    edges=collections.defaultdict(list)
    for fi,f in enumerate(faces):
        if norm[fi]<1e-10: continue
        for a,b in zip(f,(f[1],f[2],f[0])):
            if a!=b: edges[tuple(sorted((int(a),int(b))))].append(fi)
    rings=[]
    for ax in range(3):
        groups=collections.defaultdict(list)
        for (a,b),fs in edges.items():
            if len(fs)!=2 or abs(float(np.dot(n[fs[0]],n[fs[1]])))>0.85: continue
            if abs(p[a,ax]-p[b,ax])>EPS: continue
            plane=int(round(float((p[a,ax]+p[b,ax])/2)/EPS))
            groups[plane].append((a,b))
        uv=[i for i in range(3) if i!=ax]
        for plane, ee in groups.items():
            if len(ee)<8: continue
            adj=collections.defaultdict(set)
            for a,b in ee: adj[a].add(b);adj[b].add(a)
            seen=set()
            for seed in sorted(adj):
                if seed in seen: continue
                stack=[seed]; group=[];seen.add(seed)
                while stack:
                    u=stack.pop();group.append(u)
                    for w in adj[u]:
                        if w not in seen:seen.add(w);stack.append(w)
                if len(group)<8 or len(group)>500 or any(len(adj[x])!=2 for x in group):continue
                q=p[group][:,uv];center=q.mean(axis=0); a=q-center
                if np.linalg.matrix_rank(a)<2:continue
                sol=np.linalg.lstsq(np.column_stack((2*a,np.ones(len(a)))),np.sum(a*a,axis=1),rcond=None)[0]
                c=sol[:2]+center;radii=np.linalg.norm(q-c,axis=1);r=float(radii.mean())
                resid=float(np.max(np.abs(radii-r)))
                if not 0.35<=r<=30 or resid>max(.015,.003*r):continue
                angles=np.sort(np.arctan2(q[:,1]-c[1],q[:,0]-c[0]))
                maxgap=float(np.max(np.diff(np.r_[angles,angles[0]+2*np.pi])))
                if maxgap>np.pi/2:continue
                point=np.zeros(3);point[ax]=float(p[group,ax].mean());point[uv]=c
                rings.append(dict(axis="XYZ"[ax],center_raw=roundvec(point),radius_raw=round(r,4),vertices=len(group),residual_raw=round(resid,6),max_gap_deg=round(math.degrees(maxgap),2),method="creased_closed_ring"))
    return sorted(rings,key=lambda f:(f["axis"],f["center_raw"],f["radius_raw"]))[:MAX_FEATURES]

def match_interfaces(parts):
    # Only similar-radius/coaxial rings, with strict geometric tolerances. These are
    # candidates for interface review, not confirmed joints. Fasteners may match too.
    result=[]
    for i,a in enumerate(parts):
        for b in parts[i+1:]:
            matches=[]
            for f in a["rings"]:
                for g in b["rings"]:
                    if f["axis"]!=g["axis"]:continue
                    ax="XYZ".index(f["axis"]); av=np.asarray(f["center_raw"]);bv=np.asarray(g["center_raw"]);delta=av-bv
                    gap=abs(float(delta[ax]));rad=float(max(f["radius_raw"],g["radius_raw"]))
                    line=float(np.linalg.norm(np.delete(delta,ax)))
                    dr=abs(f["radius_raw"]-g["radius_raw"])
                    if gap>max(3.0,rad*.75) or line>max(.04,rad*.02) or dr>max(.45,rad*.18):continue
                    matches.append(dict(axis=f["axis"],center_raw=roundvec((av+bv)/2),ring_spacing_raw=round(gap,4),coaxial_error_raw=round(line,5),radius_difference_raw=round(dr,5),radius_raw=round((f["radius_raw"]+g["radius_raw"])/2,4),radius_relation="matched" if dr<=max(.05,rad*.035) else "concentric_different_radii",feature_a=f,feature_b=g))
            if not matches:continue
            out=[]
            for m in sorted(matches,key=lambda x:(x["coaxial_error_raw"]+x["radius_difference_raw"],x["ring_spacing_raw"])):
                ax="XYZ".index(m["axis"]);c=m["center_raw"]
                if any(m["axis"]==o["axis"] and np.linalg.norm(np.delete(np.array(c)-o["center_raw"],ax))<.1 and abs(m["radius_raw"]-o["radius_raw"])<.15 for o in out):continue
                out.append(m)
            result.append(dict(part_a=a["name"],part_b=b["name"],sha_a=a["sha256"],sha_b=b["sha256"],matches=out[:12],
                               status="candidate_coaxial_interface",joint_type=None,actuator=None,confirmed=False))
    return result

def analyze(prog, project_id):
    if not isinstance(project_id,str) or not ID_RE.fullmatch(project_id):raise ValueError("identificador de estudo invalido")
    from_path=Path(prog.dados)/("prj_"+project_id+".json")
    if from_path.resolve().parent!=Path(prog.dados).resolve() or from_path.stat().st_size>4_000_000:raise ValueError("caminho ou tamanho do projeto invalido")
    raw=from_path.read_bytes()
    if len(raw)>4_000_000:raise ValueError("projeto acima do limite")
    proj=json.loads(raw)
    if proj.get("id")!=project_id:raise ValueError("projeto divergente")
    imp=proj.get("importado") or {}
    prov=imp.get("proveniencia") or {}
    if imp.get("estudo") is not True or prov.get("privado") is not True:raise ValueError("nao e estudo privado autorizado")
    listing=imp.get("malhas") or []
    declared=prov.get("pecas") or []
    if not 1<=len(listing)<=MAX_FILES or len(listing)!=len(declared):raise ValueError("inventario divergente")
    by_name={p.get("nome"):p for p in declared}
    if len(by_name)!=len(declared):raise ValueError("nomes repetidos")
    allowed=Path(prog.saida).resolve()/"projetos"/"malhas"
    parts=[];total=0;refs=set()
    for i,e in enumerate(listing):
        name=e.get("nome");rel=e.get("arquivo");expected=e.get("shaOrigem")
        if not isinstance(name,str) or name not in by_name or name in refs or not isinstance(expected,str) or not SHA_RE.fullmatch(expected):raise ValueError("registro invalido")
        refs.add(name)
        if rel!=f"projetos/malhas/{project_id}_{i}.stl":raise ValueError("caminho de malha invalido")
        f=(Path(prog.saida)/rel).resolve()
        if f.parent!=allowed:raise ValueError("malha fora da pasta do estudo")
        byte_count=f.stat().st_size
        if byte_count>84+50*MAX_TRIANGLES:raise ValueError("arquivo acima do limite")
        data=f.read_bytes()
        if sha(data)!=expected or expected!=by_name[name].get("sha256") or byte_count!=by_name[name].get("bytes"):raise ValueError("hash ou tamanho da malha divergente")
        tri=read_stl(data);total+=len(tri)
        if total>MAX_TRIANGLES or len(tri)!=e.get("triangulos") or len(tri)!=by_name[name].get("triangulos"):raise ValueError("contagem invalida")
        mn=tri.reshape(-1,3).min(axis=0);mx=tri.reshape(-1,3).max(axis=0)
        if not np.allclose(mn,by_name[name]["mins"],atol=.002,rtol=0) or not np.allclose(mx,by_name[name]["maxs"],atol=.002,rtol=0):raise ValueError("limites divergentes")
        parts.append(dict(name=name,sha256=expected,triangles=len(tri),min_raw=roundvec(mn),max_raw=roundvec(mx),rings=ring_features(tri)))
    unit=prov.get("unidade")
    interfaces=match_interfaces(parts)
    review={"regions":[], "electrical":{"status":"hold_missing_exact_revision_bom","known_model_specific_components":[],"motor_count":None,"board_model":None,"battery":None,"pins":None,"wiring":[],"firmware":None,"start_hardware":False}}
    return dict(schema=SCHEMA,project_id=project_id,project_sha256=sha(raw),source_id=prov.get("id"),package_sha256=prov.get("shaPacote"),
        unit_declared=unit,source_license=prov.get("licenca"),triangles=total,parts=parts,interfaces=interfaces,review=review,mechanics_validated=False,
        manufacture_allowed=False,power_allowed=False,firmware_allowed=False,circuit_validated=False,
        next_steps=["Confirmar a revisao e licenca da fonte de montagem","Confirmar unidade e orientacao fisica dos STL","Distinguir e documentar fixadores e juntas nas interfaces candidatas","Confirmar tipo, modelo, quantidade, dimensoes e posicoes dos atuadores por BOM/guia","Validar circuito, alimentacao, conectores, pinos e firmware da revisao correspondente","Validar limites, folgas, torques e encaixes antes de qualquer acionamento"],
        warnings=["Os circulos medidos e seus eixos sao pistas, nao confirmacao de junta ou motor.","Nao ha inferencia de pinagem/voltagem nem selecao automatica de placa.","Coordenadas sao brutas do arquivo; sem unidade declarada nao sao medida fisica.","Nenhum STL, projeto, firmware, estado ou sessao foi alterado."])


def _synthetic_selftest():
    import tempfile
    from types import SimpleNamespace
    def cylinder(x,y,z,r=2,h=1,n=32):
        a=np.arange(n)*2*np.pi/n
        bottom=np.column_stack((x+r*np.cos(a),y+r*np.sin(a),np.full(n,z)))
        top=bottom+np.array([0,0,h]);tri=[]
        for i in range(n):
            j=(i+1)%n
            tri += [[(x,y,z),bottom[j],bottom[i]],[(x,y,z+h),top[i],top[j]],
                    [bottom[i],bottom[j],top[j]],[bottom[i],top[j],top[i]]]
        return np.asarray(tri,dtype=np.float64)
    def encode(tri):
        raw=bytes(80)+struct.pack("<I",len(tri))
        for face in tri:raw+=struct.pack("<12fH",0,0,0,*face.ravel(),0)
        return raw
    count=0
    def check(cond):
        nonlocal count
        assert cond
        count+=1
    def rejects(func):
        try:func()
        except ValueError:return True
        return False
    with tempfile.TemporaryDirectory() as tmp:
        p=Path(tmp);data=p/"DADOS";data.mkdir();saida=p/"SAIDA";mesh=saida/"projetos"/"malhas";mesh.mkdir(parents=True)
        project_id="imp"+"0"*24;listing=[];declared=[]
        for i,tri in enumerate([cylinder(0,0,0),cylinder(0,0,1.25),cylinder(15,0,1.25)]):
            raw=encode(tri);name=f"fixture_{i}.stl";rel=f"projetos/malhas/{project_id}_{i}.stl";(saida/rel).write_bytes(raw)
            listing.append(dict(nome=name,arquivo=rel,shaOrigem=sha(raw),triangulos=len(tri)))
            declared.append(dict(nome=name,sha256=sha(raw),bytes=len(raw),triangulos=len(tri),mins=tri.reshape(-1,3).min(axis=0).tolist(),maxs=tri.reshape(-1,3).max(axis=0).tolist()))
        proj=dict(id=project_id,importado=dict(estudo=True,malhas=listing,proveniencia=dict(privado=True,pecas=declared,unidade="mm")))
        doc=data/f"prj_{project_id}.json";doc.write_text(json.dumps(proj))
        prog=SimpleNamespace(dados=data,saida=saida)
        result=analyze(prog,project_id)
        check(len(result["parts"])==3)
        check(len(result["interfaces"])==1)
        check(result["interfaces"][0]["matches"][0]["axis"]=="Z")
        check(result["interfaces"][0]["confirmed"] is False)
        check(result["interfaces"][0]["actuator"] is None)
        check(not any(result[k] for k in ["mechanics_validated","manufacture_allowed","power_allowed","firmware_allowed","circuit_validated"]))
        check(result["review"]["electrical"]["board_model"] is None)
        check(analyze(prog,project_id)==result)
        check(rejects(lambda:analyze(prog,"../outside")))
        f=saida/listing[0]["arquivo"];before=f.read_bytes();f.write_bytes(before[:-1]+bytes([before[-1]^1]))
        check(rejects(lambda:analyze(prog,project_id)))
        f.write_bytes(before)
        listing[0]["arquivo"]="../outside.stl";doc.write_text(json.dumps(proj))
        check(rejects(lambda:analyze(prog,project_id)))
        check(rejects(lambda:read_stl(bytes(16))))
    print(f"PASS: {count} synthetic checks")


def adapted_concept_screen(parts, proposals, spec, supply_groups, scenarios, clearance_mm=1.0):
    """Generic, explicit-data screen: no source-specific role inference, no installation.
    Inputs: mesh envelope dict name->{min_raw,max_raw}; proposal roles each refer to a
    measured part; physical unit scale must be explicit (mm/raw). Specifications are
    caller-reviewed datasheet values; stall torque is never a continuous rating.
    """
    import itertools
    from math import isfinite
    def pos(x):
        return isinstance(x,(int,float)) and not isinstance(x,bool) and isfinite(x) and x>0
    if not isinstance(spec,dict) or not all(pos(spec.get(k)) for k in ("voltage_v","stall_a","stall_nm","mm_per_raw")):
        raise ValueError("reviewed dimensions, supply, stall and scale required")
    dim=spec.get("size_mm")
    if not isinstance(dim,(list,tuple)) or len(dim)!=3 or not all(pos(x) for x in dim) or not pos(clearance_mm):raise ValueError("invalid size / clearance")
    if not isinstance(parts,dict) or not 1<=len(parts)<=64 or not isinstance(proposals,list) or len(proposals)>32:raise ValueError("invalid part/proposal inventory")
    locations=[];seen=set();groups={}
    for q in proposals:
        if not isinstance(q,dict) or not isinstance(q.get("id"),str) or q["id"] in seen or q.get("part") not in parts or not isinstance(q.get("group"),str):raise ValueError("invalid proposal")
        seen.add(q["id"]);p=parts[q["part"]]
        lo=p.get("min_raw");hi=p.get("max_raw")
        if not isinstance(lo,(list,tuple)) or not isinstance(hi,(list,tuple)) or len(lo)!=3 or len(hi)!=3:raise ValueError("invalid envelope")
        if not all(isinstance(x,(int,float)) and isfinite(x) for x in (*lo,*hi)):raise ValueError("invalid coordinates")
        bound=[(b-a)*spec["mm_per_raw"] for a,b in zip(lo,hi)]
        if not all(pos(x) for x in bound):raise ValueError("invalid bounds")
        fits=any(all(a+2*clearance_mm<=b+1e-9 for a,b in zip(d,bound)) for d in itertools.permutations(dim))
        locations.append({"id":q["id"],"part":q["part"],"direct_envelope_pass_only":fits,"envelope_mm":bound,"installed":False})
        groups[q["group"]]=groups.get(q["group"],0)+1
    power=[]
    if not isinstance(supply_groups,dict):raise ValueError("invalid group data")
    for name,n in sorted(groups.items()):
        limit=supply_groups.get(name)
        if not pos(limit):raise ValueError("hub rating needed")
        draw=n*spec["stall_a"];budget=draw*1.25
        power.append({"group":name,"count":n,"stall_sum_a":draw,"planning_margin_a":budget,"hub_limit_a":limit,"upper_bound_screen":budget<limit})
    torque=[]
    if not isinstance(scenarios,list) or len(scenarios)>128:raise ValueError("invalid scenarios")
    for h in scenarios:
        if not isinstance(h,dict) or not all(pos(h.get(k)) for k in ("mass_kg","lever_m","factor")):raise ValueError("invalid scenario")
        v=h["mass_kg"]*9.80665*h["lever_m"]*h["factor"]
        torque.append({"assumed_mass_kg":h["mass_kg"],"assumed_lever_m":h["lever_m"],"static_nm":v,"below_stall_only":v<spec["stall_nm"]})
    return {"locations":locations,"groups":power,"torque_screen":torque,"continuous_torque_nm":None,
      "geometry_validated":False,"power_allowed":False,"manufacture_allowed":False,"firmware_allowed":False,
      "warning":"Box screen is not cavity/collision approval; stall is not continuous torque. Datasheet and actual loading must be independently reviewed."}

def _adapted_synthetic_selftest():
    # Artificial parts, dimensions, loads, no private assets.
    parts={"wide":{"min_raw":[0,0,0],"max_raw":[40,40,40]},"thin":{"min_raw":[0,0,0],"max_raw":[8,40,40]}}
    spec={"voltage_v":5,"stall_a":1.2,"stall_nm":.3,"mm_per_raw":1,"size_mm":[12,18,24]}
    props=[{"id":"J1","part":"wide","group":"a"},{"id":"J2","part":"thin","group":"a"}]
    h=[{"mass_kg":.1,"lever_m":.02,"factor":2},{"mass_kg":1,"lever_m":.1,"factor":2}]
    r=adapted_concept_screen(parts,props,spec,{"a":4},h)
    assert r["locations"][0]["direct_envelope_pass_only"] and not r["locations"][1]["direct_envelope_pass_only"]
    assert r["groups"][0]["upper_bound_screen"]
    assert r["torque_screen"][0]["below_stall_only"] and not r["torque_screen"][1]["below_stall_only"]
    assert r["continuous_torque_nm"] is None and not any(r[k] for k in ("geometry_validated","power_allowed","manufacture_allowed","firmware_allowed"))
    assert not adapted_concept_screen(parts,props,spec,{"a":2},h)["groups"][0]["upper_bound_screen"]
    try:adapted_concept_screen(parts,props,{**spec,"mm_per_raw":0},{"a":4},h)
    except ValueError:pass
    else:raise AssertionError("zero scale accepted")
    print("PASS: 6 adapted synthetic checks")

if __name__=="__main__":
    _synthetic_selftest()
    _adapted_synthetic_selftest()
