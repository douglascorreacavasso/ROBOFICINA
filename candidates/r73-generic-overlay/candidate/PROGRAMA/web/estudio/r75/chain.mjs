// R75 proposal: read-only acceptance contract for native Scanner -> Mechanics.
// Evidence is never inferred from a label or manually supplied numerical confidence.
export const CAT_ROLES=Object.freeze([
"tronco", "cabeca", "pescoco", "orelha_esquerda", "orelha_direita",
"ombro_esquerdo","ombro_direito","cotovelo_esquerdo","cotovelo_direito",
"carpo_esquerdo","carpo_direito","pata_anterior_esquerda","pata_anterior_direita",
"quadril_esquerdo","quadril_direito","joelho_esquerdo","joelho_direito",
"tarso_esquerdo","tarso_direito","pata_posterior_esquerda","pata_posterior_direita",
"base_cauda","segmentos_cauda","ponta_cauda"]);
export const DUCK_ROLES=Object.freeze(["tronco","cabeca","pescoço","base_rotacao_corpo","eixo_independente_cabeca"]);
const hex=x=>typeof x==="string"&&/^[0-9a-f]{64}$/i.test(x);
const id=x=>typeof x==="string"&&/^[a-zA-Z0-9_-]{1,80}$/.test(x);
const point=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);
const uniq=x=>new Set(x).size===x.length;
export function scannerReview(r, project, verifyReceipt) {
 const reasons=[], details=[];
 if(!r||!project||typeof verifyReceipt!=="function"||!verifyReceipt(r))throw Error("Recibo nativo ausente ou inválido");
 if(r.schema!=="roboficina.scanner.kinematic-chain/1"||!id(project.id)||r.project_id!==project.id||r.base_hash!==project.hash||!hex(project.hash))throw Error("Projeto/versão divergente");
 if(!["cat","duck"].includes(r.family))throw Error("Família não suportada");
 if(!Array.isArray(r.parts)||r.parts.length>256||!uniq(r.parts.map(p=>p.id)))throw Error("Inventário inválido");
 if(!Array.isArray(r.references)||r.references.some(x=>!hex(x.hash)||!["base","doador"].includes(x.role))||r.references.filter(x=>x.role==="base").length!==1)throw Error("Referências inválidas");
 if(r.references[0]?.role!=="base"||r.references[0]?.hash!==project.hash)throw Error("Base visual não preservada");
 if(r.family==="cat"&&r.references.filter(x=>x.role==="doador").length!==1)reasons.push("Falta referência doadora distinta");
 if(r.references.some(x=>x.role==="doador"&&x.hash===project.hash))throw Error("Doador e base coincidentes");
 if(r.unit!=="mm")reasons.push("Unidade física não confirmada");
 const roleSet=r.family==="cat"?CAT_ROLES:DUCK_ROLES;
 const partIds=new Set(r.parts.map(p=>p.id));
 if(r.parts.some(p=>!id(p.id)||!roleSet.includes(p.role)||!hex(p.mesh_hash)||p.source!=="base"))throw Error("Peça sem origem base verificável");
 const jointIds=[];
 for(const p of r.parts) {
  const why=[];
  if(!p.segmented || !hex(p.segment_receipt))why.push("segmentação não provada");
  if(!p.observation_receipt||!hex(p.observation_receipt))why.push("anatomia não observada");
  if(p.fixed===true) {
   if(!hex(p.fixed_receipt))why.push("fixação não comprovada");
  } else {
   const j=p.joint;
   if(!j||!id(j.id)||!partIds.has(j.parent)||j.parent===p.id||!point(j.origin)||!point(j.axis)||Math.abs(Math.hypot(...j.axis)-1)>1e-6||!Number.isFinite(j.min)||!Number.isFinite(j.max)||!(j.min<j.max)||!hex(j.course_receipt))why.push("junta/curso/eixo não validado");
   else {
    jointIds.push(j.id);
    const m=p.motor;
    if(!m||!id(m.id)||!hex(m.spec_receipt)||!hex(m.link_receipt)||!hex(m.fit_receipt)||!hex(m.torque_receipt))why.push("motor/transmissão/encaixe/esforço não comprovados");
   }
  }
  details.push({id:p.id,role:p.role,state:why.length?"HOLD":"evidence_only",missing:why});
 }
 if(!uniq(jointIds))throw Error("ID de junta duplicado");
 const parent=new Map(r.parts.filter(p=>p.fixed!==true&&p.joint).map(p=>[p.id,p.joint.parent]));
 for(const p of parent.keys()) {const seen=new Set();let q=p;while(parent.has(q)){if(seen.has(q))throw Error("Ciclo cinemático");seen.add(q);q=parent.get(q);}}
 for(const role of roleSet)if(!r.parts.some(p=>p.role===role))reasons.push("Parte ausente: "+role);
 // Evidence-only review. Cannot certify mechanism or promote from UI flags.
 if(details.some(x=>x.state==="HOLD"))reasons.push("Cadeia incompleta");
 if(r.family==="cat"&&r.parts.filter(p=>p.role==="segmentos_cauda"&&p.fixed!==true).length<2)reasons.push("Cauda segmentada insuficiente");
 if(r.family==="duck"){const a=r.parts.find(p=>p.role==="base_rotacao_corpo"),b=r.parts.find(p=>p.role==="eixo_independente_cabeca");if(!a?.motor?.id||!b?.motor?.id||a.motor.id===b.motor.id||!a.joint?.id||a.joint.id===b.joint?.id)reasons.push("Rotação corpo/cabeça independente não demonstrada");}
 for(const k of ["mass","collision_swept","joint_limits","stability","trajectory","source_preservation"])if(!hex(r.tests?.[k]))reasons.push("Prova ausente: "+k);
 return {schema:"roboficina.scanner.kinematic-review/1",project_id:r.project_id,status:reasons.length?"HOLD":"review_required",details,reasons,physical_validated:false,mechanics_validated:false,manufacture_allowed:false,power_allowed:false,gif_allowed:false};
}
