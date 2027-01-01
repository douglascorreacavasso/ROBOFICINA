// Additive, read-only bridge for the existing native Scanner R67 + Mechanics R63.
// Data must come directly from the installed native provider. No synthetic joints or motors.
import {CAT_ROLES} from './chain.mjs';
const CAT_MAP={
 shoulder_left:['ombro_esquerdo'],shoulder_right:['ombro_direito'],
 front_elbow_left:['cotovelo_esquerdo'],front_elbow_right:['cotovelo_direito'],
 hip_left:['quadril_esquerdo'],hip_right:['quadril_direito'],
 rear_knee_left:['joelho_esquerdo'],rear_knee_right:['joelho_direito'],
 neck_pitch_centre:['pescoco'],head_yaw_centre:['cabeca'],tail_base_centre:['base_cauda']
};
const hold={status:'HOLD',mechanics_validated:false,power_allowed:false,manufacture_allowed:false,gif_allowed:false};
const point=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/i.test(x);
export function catIntake(a){
 if(a?.schema!=='roboficina.robocat-adapted-review/1'||a.active_variant!=='seated'||a.power_allowed!==false||a.manufacture_allowed!==false||a.mechanics_validated!==false)throw Error('Recibo do Scanner R67 divergente');
 if(!a.evidence?.seated||!a.evidence?.extended||a.evidence.seated.project_id===a.evidence.extended.project_id)throw Error('Base e doador não separados');
 for(const variant of ['seated','extended'])if(!Array.isArray(a.evidence[variant].meshes)||!a.evidence[variant].meshes.length||a.evidence[variant].meshes.some(p=>!hex(p.sha256)))throw Error('Inventário sem hash');
 const map=new Map();
 for(const p of a.map||[]){
  if(!Object.hasOwn(CAT_MAP,p.id)||map.has(p.id)||!['X','Y','Z'].includes(p.axis_inferred)||!point(p.seated?.center_raw)||!point(p.extended?.center_raw))throw Error('Landmark inválido');
  map.set(p.id,p);
 }
 return {...hold,base:a.evidence.seated.project_id,reference:a.evidence.extended.project_id,unit:null,
  observations:CAT_ROLES.map(role=>{const key=Object.keys(CAT_MAP).find(k=>CAT_MAP[k].includes(role)),p=map.get(key);return {role,source:p?'landmark R67 com origem e destino':'não observado',axis:p?.axis_inferred??null,position:p?.seated.center_raw??null,sourcePosition:p?.extended.center_raw??null,state:p?'candidato_sem_curso':'faltante',joint:null,motor:null}}),
  required:['Segmentar a carcaça sentada nativa por regiões sem alterar o original','Medir escala, eixos e cursos no projeto','Vincular cada segmento à junta e atuador','Testar cavidade, esforço, colisão durante trajetória e estabilidade','Demonstrar cauda segmentada, marcha e GIF nativos após revisão']
 };
}
export function duckIntake(a){
 if(a?.schema!=='roboficina.analise-mecanica-estudo/1'||a.mechanics_validated!==false||!Array.isArray(a.parts)||!Array.isArray(a.review?.regions))throw Error('Recibo de análise R63 divergente');
 const names=a.parts.map(p=>p.name);
 if(new Set(names).size!==names.length||!['Chassis.stl','Corps.stl','Cou.stl','Tete haut.stl'].every(x=>names.includes(x)))throw Error('Inventário Duck divergente');
 const observations=a.review.regions.map(p=>{
 if(!Array.isArray(p.parts)||p.parts.some(x=>!names.includes(x))||!['hold','possible_interface','mount_pattern'].includes(p.status)||p.motor_model!=null)throw Error('Interface não conferida');
 return {role:p.region,source:p.parts.join(' / '),axis:p.axis??null,state:'candidato_sem_curso',joint:null,motor:null}
 });
 observations.push({role:'rotação do corpo',source:'não observado',axis:null,state:'faltante',joint:null,motor:null},{role:'rotação independente cabeça',source:'não observado',axis:null,state:'faltante',joint:null,motor:null});
 return {...hold,unit:a.unit_declared??null,parts:names,observations,required:['Confirmar escala e montagem real','Distinguir eixo e fixação','Provar atuação independente corpo/cabeça','Testar folgas, trajetória, corrente, esforço, massa e estabilidade','Exportar GIF nativo apenas após revisão']};
}
export function renderIntoExistingScanner(host,review){
 // Integrates into the existing Scanner result host, never spawns separate window.
 if(!host||review?.status!=='HOLD'||review.gif_allowed!==false)throw Error('Revisão não corresponde ao escopo');
 const doc=host.ownerDocument, make=(tag,text)=>{const el=doc.createElement(tag);el.textContent=text;return el};
 const box=make('section','');box.dataset.chainReview='r75';box.append(make('h4','Cobertura anatômica e cadeia mecânica — HOLD'),make('p','Eixos e posições candidatos não são juntas instaladas; não há fabricação, energia ou GIF aprovados.'));
 for(const row of review.observations)box.append(make('p',row.role+' | '+row.source+' | '+(row.axis||'eixo não observado')+' | '+row.state));
 for(const req of review.required)box.append(make('p','Pendente: '+req));
 host.querySelector('[data-chain-review="r75"]')?.remove();host.append(box);return box;
}
