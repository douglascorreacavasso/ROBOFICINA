// R75d: civil feline kinematic hypotheses using the native R67 Scanner receipt.
// Does not create joints, geometry, motor selection, dimensions or motion.
import {catIntake} from './intake.mjs';
export const FELINE_SOURCES=Object.freeze({
 hindlimb:'https://pmc.ncbi.nlm.nih.gov/articles/PMC6078300/',
 forelimb:'https://pmc.ncbi.nlm.nih.gov/articles/PMC11275737/',
 obstacle:'https://pubmed.ncbi.nlm.nih.gov/8542976/',
 head:'https://pmc.ncbi.nlm.nih.gov/articles/PMC4986613/',
 neck:'https://pubmed.ncbi.nlm.nih.gov/12520408/',
 spine:'https://pubmed.ncbi.nlm.nih.gov/30184992/',
 crouch:'https://pubmed.ncbi.nlm.nih.gov/8899606/',
 tailBalance:'https://pubmed.ncbi.nlm.nih.gov/9578438/',
 tailKinematics:'https://pubmed.ncbi.nlm.nih.gov/10951898/',
 tailRobot:'https://pmc.ncbi.nlm.nih.gov/articles/PMC10484481/'
});
// Anatomical role -> conceptual parent, movement family, source, not a final mechanism.
// DOF labels are biological movement families to evaluate, not asserted robot degrees.
const specs=[
 ['tronco',null,['flexão lateral','flexão/extensão','rotação axial','estabilização pélvica'],['spine','crouch']],
 ['pescoco','tronco',['flexão/extensão','rotação axial','inclinação lateral'],['neck','head']],
 ['cabeca','pescoco',['orientação independente','inclinação','estabilização do olhar'],['head','neck']],
 ['orelha_esquerda','cabeca',['orientação ou elemento estético fixo'],[]],
 ['orelha_direita','cabeca',['orientação ou elemento estético fixo'],[]],
 ...['esquerdo','direito'].flatMap(side=>{
  const s=side==='esquerdo'?'esquerda':'direita';
  return [
   ['ombro_'+side,'tronco',['protração/retração','abdução/adução','rotação'],['forelimb','obstacle']],
   ['cotovelo_'+side,'ombro_'+side,['flexão/extensão'],['forelimb','obstacle']],
   ['carpo_'+side,'cotovelo_'+side,['flexão/extensão','apoio elástico a avaliar'],['forelimb']],
   ['pata_anterior_'+s,'carpo_'+side,['contato/apoio','complacência passiva a avaliar'],['forelimb']],
   ['quadril_'+side,'tronco',['flexão/extensão','abdução/adução','rotação axial'],['hindlimb']],
   ['joelho_'+side,'quadril_'+side,['flexão/extensão','rotação acoplada'],['hindlimb','obstacle']],
   ['tarso_'+side,'joelho_'+side,['flexão/extensão','rotação acoplada'],['hindlimb']],
   ['pata_posterior_'+s,'tarso_'+side,['contato/apoio','complacência passiva a avaliar'],['hindlimb']],
  ]
 }),
 ['base_cauda','tronco',['elevação/abaixamento','desvio lateral'],['tailBalance','tailKinematics']],
 ['segmentos_cauda','base_cauda',['curvatura progressiva em mais de um plano','acoplamento de segmentos a avaliar'],['tailRobot','tailKinematics']],
 ['ponta_cauda','segmentos_cauda',['continuidade de curvatura','complacência a avaliar'],['tailKinematics','tailRobot']]
];
const requirement=role=>{
 const generic=['separação do volume nativo e interfaces sem perder forma externa','parentesco e eixo medidos em coordenadas de montagem','curso sem interferência em toda trajetória','peça móvel e apoio/pino ou eixo de atuador comprovado','capacidade de carga/folga/encaixe verificadas','massa/centro de massa e momento de inércia estimados de geometria e materiais conhecidos'];
 if(role.includes('pata_'))return [...generic,'área e geometria real de contato com piso','aderência e pressão de apoio em ensaio separado','avaliar contato sem atribuir motor fictício à pata'];
 if(role.includes('cauda'))return [...generic,'resolver número de segmentos e acionamento/passo de junta por espaço e curvatura','verificar flexão lateral e vertical e folga interna','avaliar tração dos cabos ou acoplamento,fadiga e retorno sem prender a carcaça'];
 if(role==='tronco')return [...generic,'avaliar estrutura interna contínua versus flexível; marcha e trote felinos podem ter pequenas excursões lombares, não exigir flexão extrema','provar transferência de carga entre membros e estabilidade com cabeça/cauda'];
 if(role.includes('orelha'))return [...generic,'decidir se aparência original exige mobilidade; se fixa documentar fixação'];
 return generic;
};
const poseGates=[
 {id:'sentado_neutro',objective:'preservar silhueta e pose externa de origem',proof:['comparação de superfície/landmarks com base sentada','segmentos recombinados conservam geometria e não atravessam']},
 {id:'sentado_para_em_pe',objective:'mudança de pose sem reinventar o gato',proof:['trajetória medida por junta','contatos e estabilidade ao longo da transição','torque/carga/aceleração disponíveis sem exceder limites']},
 {id:'marcha',objective:'diferenciar apoio e balanço, coordenar quatro patas',proof:['padrões de suporte observáveis','posições de patas e contatos no tempo','trajetória sem colisão','estabilidade e esforço medidos/simulados com hipóteses declaradas']},
 {id:'cabeça',objective:'movimento relativo ao tronco e pescoço',proof:['giro/elevação independentes quando mecanicamente possíveis','sem choque com peito/orelhas/circuito','curso real']},
 {id:'cauda',objective:'curvatura progressiva, lateral e vertical inspirada na anatomia',proof:['segmentos reais vinculados a juntas ou transmissão','trajetória de curvatura com continuidade','folgas internas, retorno e contribuição ao equilíbrio revisados']}
];
const unknown=()=>({geometryReceipt:null,unit:null,scale:null,frame:null,pinAxis:null,rangeMin:null,rangeMax:null,stroke:null,clearance:null,mass:null,torque:null,actuator:null,transmission:null,jointReceipt:null,motionReceipt:null});
export function buildCatKinematicPlan(nativeReceipt){
 const intake=catIntake(nativeReceipt),data=new Map(intake.observations.map(x=>[x.role,x]));
 const items=specs.map(([id,parent,movement,refs])=>{
  const observed=data.get(id),role=id.includes('pata_')?'support':id.includes('orelha')?'appearance_or_movement':id==='tronco'?'root_or_spine':'joint_hypothesis';
  return {id,parent,role,movementFamilies:[...movement],sourceRefs:refs.map(x=>FELINE_SOURCES[x]),
   evidence:observed?.state==='candidato_sem_curso'?{kind:'native_landmark_hypothesis',axisRaw:observed.axis,baseCenterRaw:[...observed.position],donorCenterRaw:[...observed.sourcePosition],unit:null,notJoint:true}:{kind:'not_observed',axisRaw:null,baseCenterRaw:null,donorCenterRaw:null,unit:null,notJoint:true},
   construction:unknown(),requirements:requirement(id),status:'HOLD'};
 });
 return {schema:'roboficina.scanner.cat-kinematic-plan/1',baseProject:intake.base,donorProject:intake.reference,sourcePolicy:{base:'única carcaça ativa',donor:'referência consultiva, não geometria a cortar',newProject:false,geometryChanged:false},items,poseGates:structuredClone(poseGates),counts:{roles:items.length,landmarks:items.filter(x=>x.evidence.kind==='native_landmark_hypothesis').length,unobserved:items.filter(x=>x.evidence.kind==='not_observed').length,validatedJoints:0,dimensionedActuators:0},physicalValidated:false,mechanicsValidated:false,manufacture_allowed:false,power_allowed:false,gif_allowed:false};
}
export function renderCatPlanInExistingScanner(host,plan){
 if(plan?.schema!=='roboficina.scanner.cat-kinematic-plan/1'||plan.gif_allowed!==false)throw Error('Plano consultivo inválido');
 const doc=host.ownerDocument,el=(tag,text)=>{const e=doc.createElement(tag);e.textContent=text;return e};
 host.querySelector('[data-cat-kinematic-plan="r75d"]')?.remove();
 const d=el('details','');d.dataset.catKinematicPlan='r75d';
 d.append(el('summary','Plano cinemático felino — '+plan.counts.roles+' regiões, '+plan.counts.landmarks+' landmarks, '+plan.counts.unobserved+' não observadas'));
 d.append(el('p','Hipóteses anatômicas, não juntas instaladas. Escala, cursos, motores e todas as provas físicas pendentes. Base sentada preservada; doador consultivo.'));
 for(const item of plan.items){
  const section=el('details','');section.append(el('summary',item.id+' — '+item.evidence.kind),el('p','Famílias de movimento a investigar: '+item.movementFamilies.join('; ')),el('p','Pai conceitual: '+(item.parent||'raiz')+' | eixo bruto candidato: '+(item.evidence.axisRaw||'não observado')+' | curso: não medido'));
  for(const req of item.requirements)section.append(el('p','Pendente: '+req));
  for(const url of item.sourceRefs){const a=el('a','Fonte primária');a.href=url;a.rel='noopener noreferrer';a.target='_blank';section.append(a);}
  d.append(section);
 }
 for(const p of plan.poseGates){const section=el('details','');section.append(el('summary',p.objective));for(const proof of p.proof)section.append(el('p','Prova pendente: '+proof));d.append(section)}
 host.append(d);return d;
}
