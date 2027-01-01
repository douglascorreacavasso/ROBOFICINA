// Resolve a native civil study by exact package provenance and membership.
// No project writes, geometry reads, hardware or acceptance grants.
const H=/^[a-f0-9]{64}$/;
const must=(x,m)=>{if(!x)throw Error(m)};
const roles=new Set(['robocat-sentado','robocat-estendido','cyberduck']);
const code=s=>s?.id==='robocat-sentado'?'seated':s?.id==='robocat-estendido'?'donor':s?.id==='cyberduck'?'duck':null;
export function studyRole(p){
 const i=p?.importado,q=i?.proveniencia;
 if(!i?.estudo||q?.privado!==true||!roles.has(q.id)||!H.test(q.shaPacote||'')||p.id!=='imp'+q.shaPacote.slice(0,24))return null;
 return code(q);
}
export async function resolveStudy(api,role){
 must(['seated','duck'].includes(role),'Doador não é base');
 const read=async()=>{
  const sr=await api('/api/estado/ler',{slot:'estudos_roboticos_v1'}),ir=await api('/api/estado/ler',{slot:'projetos'});
  const sets=sr?.estado?.conjuntos,projects=ir?.estado?.projetos;
  must(sr?.estado?.schema==='roboficina.estudos/1'&&Array.isArray(sets)&&Array.isArray(projects),'Inventário nativo indisponível');
  const matches=sets.filter(s=>code(s)===role&&H.test(s.shaPacote||''));
  must(matches.length===1,'Fonte ausente ou ambígua');
  const s=matches[0],id='imp'+s.shaPacote.slice(0,24);
  must(projects.filter(p=>p.id===id).length===1,'Base não ativa no índice nativo');
  return {id,packageHash:s.shaPacote};
 };
 const one=await read(),res=await api('/api/estado/ler',{slot:'prj_'+one.id}),p=res?.estado;
 must(studyRole(p)===role&&p.id===one.id&&p.importado.proveniencia.shaPacote===one.packageHash,'Proveniência alterada');
 const two=await read();must(one.id===two.id&&one.packageHash===two.packageHash,'Registro mudou durante consulta');
 return {id:one.id,role,packageHash:one.packageHash};
}
export function verifyStudyReceipt(identity,receipt){
 must(identity&&receipt?.power_allowed===false&&receipt.manufacture_allowed===false&&receipt.mechanics_validated===false,'Recibo consultivo não seguro');
 if(identity.role==='seated'){
  const e=receipt.evidence;
  must(receipt.schema==='roboficina.robocat-adapted-review/1'&&receipt.active_variant==='seated'&&e?.seated?.project_id===identity.id&&e?.extended?.project_id!==identity.id&&/^imp[a-f0-9]{24}$/.test(e?.extended?.project_id||''),'Recibo não pertence à base ativa');
 }else if(identity.role==='duck'){
  must(receipt.schema==='roboficina.analise-mecanica-estudo/1'&&receipt.project_id===identity.id&&receipt.package_sha256===identity.packageHash,'Recibo de pato divergente');
 }else throw Error('Doador sem execução');
 return receipt;
}
