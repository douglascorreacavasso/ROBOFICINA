
"""R62 - memoria multivista consultiva, sem unificar identidades ou inventar CAD."""
from pathlib import Path
import json,hashlib,re,uuid,threading,copy
LOCK=threading.RLock()
def digest(data):
 return hashlib.sha256(json.dumps(data,sort_keys=True,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()).hexdigest()
def valid_hex(s,n=64):return isinstance(s,str) and re.fullmatch('[a-f0-9]{%d}'%n,s) is not None
def atomic(path,data,immutable=False):
 b=json.dumps(data,ensure_ascii=False,indent=2).encode()
 if immutable and path.exists():
  if path.read_bytes()!=b:raise ValueError('colisao de memoria')
  return
 tmp=path.with_suffix('.'+uuid.uuid4().hex+'.tmp');tmp.write_bytes(b);tmp.replace(path)
def normalized_role(label):
 # Inferred left/right from 2D are camera-relative. Keep instance role only per source.
 return re.sub(r'_(?:esq|dir|[0-9]+)$','',label)
def aggregate(views,reports,mode):
 nodes=[];edges=[];roles={};families={};part_counts={};uncertain_family=[]
 for v,r in zip(views,reports):
  aid=v['analysis_id'];source=v['view_id'];family=(r.get('type') or {}).get('type_hypothesis')
  eligible=r.get('state')=='consulta';known=bool(family and family not in ('indeterminado','incerto','desconhecido'))
  if not known:uncertain_family.append(source)
  nodes.append({'id':'view:'+source,'type':'source_view','label':v['label'],'analysis_id':aid,'source_sha256':v['source_sha256'],'input_sha256':v['input_sha256'],'state':r.get('state'),'family_hypothesis':family})
  if eligible and family:families.setdefault(family,[]).append(source)
  part_counts[source]=len(r.get('parts',[]))
  for p in r.get('parts',[]):
   key=normalized_role(p['id']);score=p.get('rule_score');valid=known and isinstance(score,(int,float)) and score>=.5 and bool(p.get('mask_gate')) and not str(p.get('status','')).startswith('incerto')
   node='observation:'+source+':'+p['id']
   observation={'view_id':source,'analysis_id':aid,'source_sha256':v['source_sha256'],'part_label_2d':p['id'],'coarse_role':key,'mask_sha256':p.get('diagnostic_mask_sha256'),'bbox_px':p.get('observed_bbox'),'mask_score':p.get('sam_iou'),'role_rule_score':score,'status':p.get('status'),'semantic_support_gate':'known_family_and_geometry_score_ge_0.5_and_mask_no_conflict','supports_hypothesis':valid,'identity_confirmed':False}
   nodes.append({'id':node,'type':'part_observation',**observation});edges.append({'from':'view:'+source,'to':node,'relationship':'observacao_2d','confirmed_mechanical_joint':False})
   roles.setdefault(key,[]).append((node,observation))
 conflict=[]
 known_families={k:v for k,v in families.items() if k not in ('indeterminado','incerto','desconhecido')}
 if mode=='mesmo_item_declarado' and len(known_families)>1:
  conflict.append({'type':'familias_incompativeis_hipoteticas','families':known_families,'action':'revisar agrupamento; nao fundir identidades'})
 summaries=[];ids=set(v['view_id'] for v in views)
 for key,rows in sorted(roles.items()):
  observed={o['view_id'] for _,o in rows if o['supports_hypothesis']}
  uncertain={o['view_id'] for _,o in rows if not o['supports_hypothesis']}
  not_observed=ids-observed-uncertain
  state=('referencias_independentes' if mode=='referencias_conceituais' else
         'grupo_em_revisao' if conflict else
         'hipotese_corrobada_em_vistas_distintas' if len(observed)>=2 else
         'hipotese_de_uma_vista' if observed else 'incerto')
  # No single physical-part identity is equated between views, even on same-item declaration.
  node='role:'+key;nodes.append({'id':node,'type':'role_context','label':key,'status':state,'identity_confirmed':False})
  for oid,o in rows:edges.append({'from':oid,'to':node,'relationship':'similaridade_de_papel_nao_identidade','confirmed_mechanical_joint':False})
  summaries.append({'role':key,'state':state,'support_views':sorted(observed),'uncertain_views':sorted(uncertain),'not_observed_or_occlusion_possible':sorted(not_observed),'observation_count':len(rows),'identity_confirmed':False,'observations':[o for _,o in rows]})
 review=[]
 for key,rows in sorted(roles.items()):
  supported=sorted({o['view_id'] for _,o in rows if o['supports_hypothesis']})
  ambiguous=sorted({o['view_id'] for _,o in rows if not o['supports_hypothesis']})
  if supported and ambiguous:
   review.append({'role':key,'reference_views':supported,'review_views':ambiguous,'alternatives':['regiao mecanica nao classificada','apoio/pata','braco/garra'] if key in ('braco','antebraco','extremidade') else ['regiao mecanica nao classificada',key],'state':'comparacao_sugerida_sem_confirmar_identidade'})
 return {'policy':'R62-v2 conservative semantic support; raw mask evidence does not confirm mechanical role','uncertain_family_views':uncertain_family,'cross_view_review':review,'group_state':'referencias_sem_fusao' if mode=='referencias_conceituais' else 'contradicao_revisar' if conflict else 'agrupamento_consultivo',
 'view_count':len(views),'source_families':families,'per_view_parts':part_counts,'role_context':summaries,'contradictions':conflict,'graph':{'nodes':nodes,'edges':edges},
 'physical_identity_confirmed':False,'calibrated_same_instance':False,'exact_cad_allowed':False,'geometry_fusion':False,'mechanical_joints_confirmed':False,'missing_evidence_is_not_absence':True,
 'note':'lados sao relativos a imagem; a mesma familia ou papel nao prova a mesma peca fisica; falta de observacao pode ser oclusao, angulo ou erro.'}
class Memory:
 def __init__(self,root,report_loader,latest_validator=None):
  self.root=Path(root);self.root.mkdir(exist_ok=True);self.load_report=report_loader;self.latest_validator=latest_validator or (lambda r:True)
 def folder(self,gid):
  if not valid_hex(gid,32):raise ValueError('grupo invalido')
  p=self.root/gid
  if not p.is_dir():raise ValueError('grupo nao encontrado')
  return p
 def version(self,p,rev):
  if not valid_hex(rev):raise ValueError('revisao invalida')
  obj=json.loads((p/('v-'+rev+'.json')).read_text(encoding='utf8'))
  if obj['revision']!=rev or digest({k:v for k,v in obj.items() if k!='revision'})!=rev:raise ValueError('memoria adulterada')
  if obj['group_id']!=p.name:raise ValueError('grupo divergente')
  return obj
 def head(self,p):return self.version(p,json.loads((p/'head.json').read_text(encoding='utf8'))['revision'])
 def save(self,p,base,views):
  reports=[self.load_report(v['analysis_id']) for v in views]
  for v,r in zip(views,reports):
   if r['input_sha256']!=v['input_sha256'] or r['source_sha256']!=v['source_sha256']:raise ValueError('proveniencia divergente')
  doc={**base,'views':views,'context':aggregate(views,reports,base['purpose'])}
  doc['revision']=digest(doc);atomic(p/('v-'+doc['revision']+'.json'),doc,True);atomic(p/'head.json',{'revision':doc['revision']});return doc
 def create(self,name,purpose,declared_same):
  if not isinstance(name,str) or not 1<=len(name.strip())<=120:raise ValueError('nome de grupo invalido')
  if purpose not in ('referencias_conceituais','mesmo_item_declarado'):raise ValueError('modo invalido')
  if type(declared_same) is not bool or (purpose=='mesmo_item_declarado')!=declared_same:raise ValueError('declare explicitamente se sao vistas do mesmo item')
  gid=uuid.uuid4().hex;p=self.root/gid;p.mkdir();return self.save(p,{'schema':'roboficina.memoria-multivista/1','group_id':gid,'name':name.strip(),'purpose':purpose,'declared_same_item':declared_same,'sequence':1,'previous_revision':None},[])
 def add(self,gid,expected,aid,label,replace=None):
  if not valid_hex(aid):raise ValueError('recibo invalido')
  if not isinstance(label,str) or not 1<=len(label.strip())<=70:raise ValueError('rotulo de vista invalido')
  p=self.folder(gid);old=self.head(p)
  if expected!=old['revision']:raise ValueError('revisao antiga; reabra o grupo')
  r=self.load_report(aid)
  if not self.latest_validator(r):raise ValueError('analise substituida; reanalise antes de adicionar')
  v=[copy.deepcopy(x) for x in old['views']]
  if replace is not None:
   target=next((x for x in v if x['view_id']==replace),None)
   if not target:raise ValueError('vista inexistente')
   if target['input_sha256']!=r['input_sha256']:raise ValueError('ROI so pode revisar a mesma imagem')
   if target['analysis_id']==aid and target['label']==label.strip():return old
   target.update({'analysis_id':aid,'source_sha256':r['source_sha256'],'label':label.strip(),'roi':r.get('selected_roi'),'original_url':r.get('asset_urls',{}).get('original'),'original_name':r.get('source_filename','referencia')})
  else:
   if any(x['input_sha256']==r['input_sha256'] or x['source_sha256']==r['source_sha256'] for x in v):raise ValueError('imagem duplicada; revise a vista existente')
   if len(v)>=8:raise ValueError('limite de oito vistas por grupo')
   v.append({'view_id':uuid.uuid4().hex,'analysis_id':aid,'input_sha256':r['input_sha256'],'source_sha256':r['source_sha256'],'label':label.strip(),'roi':r.get('selected_roi'),'original_url':r.get('asset_urls',{}).get('original'),'original_name':r.get('source_filename','referencia')})
  base={k:old[k] for k in ('schema','group_id','name','purpose','declared_same_item')}
  base.update({'sequence':old['sequence']+1,'previous_revision':old['revision']})
  return self.save(p,base,v)
 def route(self,d):
  with LOCK:
   a=d.get('action')
   if a=='create':return self.create(d.get('name'),d.get('purpose'),d.get('declared_same_item'))
   if a=='add':return self.add(d.get('group_id'),d.get('expected_revision'),d.get('analysis_id'),d.get('label'),d.get('replace_view_id'))
   if a=='recompute':
    p=self.folder(d.get('group_id'));old=self.head(p)
    if d.get('expected_revision')!=old['revision']:raise ValueError('revisao antiga; reabra o grupo')
    base={k:old[k] for k in ('schema','group_id','name','purpose','declared_same_item')}
    base.update({'sequence':old['sequence']+1,'previous_revision':old['revision']})
    return self.save(p,base,old['views'])
   if a=='load':
    p=self.folder(d.get('group_id'));return self.version(p,d['revision']) if d.get('revision') else self.head(p)
   if a=='list':
    out=[]
    for p in sorted(self.root.iterdir()):
     if p.is_dir() and valid_hex(p.name,32):
      h=self.head(p);out.append({k:h[k] for k in ('group_id','name','purpose','sequence','revision')})
    return {'groups':out}
   raise ValueError('acao de memoria invalida')
