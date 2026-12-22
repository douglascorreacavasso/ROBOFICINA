
/* Opt-in bridge: passive fictional BMO display scenario, no command/IO runner. */
export const REFS = Object.freeze({
  repo:"douglascorreacavasso/ROBOFICINA", commit:"0b708874da616b63367a359574e5dc11ab1af4ec",
  path:"PROGRAMA/web/mundo.js", world_blob:"799681f23c7f3c996b17f05514a85cffe88fdc59",
  arena_commit:"0e7d8ce80e01b7c7712547c259eaecaa926394c6", adapter:"virtual-bmo/1.1",
});
const P="hip.bmo.scenario.v1.1", R="hip.bmo.observation.v1.1";
const FACES = new Set(["neutro","ouvindo","pensando","falando","curioso","feliz","triste","carregando"]);
const CAPTIONS = Object.freeze({oi:"Olá! Sou o BMO.",mesa:"Esta é a bancada virtual.",fim:"A observação terminou."});
const DECOR = new Set(["vaso"]);
const AVATARS=new Set(["bmo","bmo_oficial","bmo_brux"]);
const OPS = new Set(["set_visual_expression","observe_visual_state","show_scripted_caption","spectator_camera","walk_virtual","actor_gaze","actor_visibility"]);
const STATES = new Set(["completed","budget_exhausted","cancelled","unsupported","contract_error"]);
const ENTITY = /^[a-z0-9][a-z0-9_-]{0,63}$/;
function requireOK(a,msg){if(!a)throw new TypeError(msg)}
function keys(o,needed){
 requireOK(o!==null&&typeof o==="object"&&!Array.isArray(o)&&Object.getPrototypeOf(o)===Object.prototype,"Objeto JSON esperado");
 requireOK(Object.keys(o).length===needed.length&&needed.every(k=>Object.hasOwn(o,k)),"Campos inesperados");
}
function integer(v,lo,hi){return Number.isInteger(v)&&v>=lo&&v<=hi}
function logical(v,lo,hi){return typeof v==="number"&&Number.isFinite(v)&&v>=lo&&v<=hi}
function parse(t){
 requireOK(typeof t==="string"&&new TextEncoder().encode(t).length<=32768,"JSON ausente ou acima do limite");
 return JSON.parse(t);
}
function pin(w){
 keys(w,["repo","commit","path"]);
 requireOK(w.repo===REFS.repo&&w.commit===REFS.commit&&w.path===REFS.path,"Mundo diferente do apoio auditado");
}
export function parseScenario(text){
 const x=parse(text);
 keys(x,["schema","scenario_id","seed","budget","stop","avatar","world_ref","steps"]);
 requireOK(x.schema===P&&ENTITY.test(x.scenario_id)&&AVATARS.has(x.avatar)&&x.stop==="completed_or_budget","Identificação inválida");
 requireOK(integer(x.seed,0,0xffffffff),"Seed uint32 esperada");
 keys(x.budget,["ticks","wall_ms"]);
 requireOK(integer(x.budget.ticks,1,600)&&integer(x.budget.wall_ms,50,30000),"Orçamento inválido");
 pin(x.world_ref);
 requireOK(Array.isArray(x.steps)&&x.steps.length>=1&&x.steps.length<=128,"Quantidade de passos inválida");
 let last=0;
 for(const s of x.steps){
  requireOK(s&&OPS.has(s.op),"Operação não permitida");
  keys(s,s.op==="observe_visual_state"?["at_tick","op"]:["at_tick","op","arg"]);
  requireOK(integer(s.at_tick,last,x.budget.ticks-1),"Tick fora de ordem/orçamento");last=s.at_tick+1;
  if(s.op==="set_visual_expression")requireOK(FACES.has(s.arg),"Expressão fora da lista");
  if(s.op==="show_scripted_caption")requireOK(typeof s.arg==="string"&&Object.hasOwn(CAPTIONS,s.arg),"Apenas roteiros fixos");
  if(["spectator_camera","actor_gaze","actor_visibility"].includes(s.op))requireOK(DECOR.has(s.arg),"Somente decoração local aprovada");
  if(s.op==="walk_virtual"){
   keys(s.arg,["x","z"]); requireOK(logical(s.arg.x,-160,160)&&logical(s.arg.z,-100,100),"Destino virtual fora da bancada de teste");
  }
 }
 return x;
}
function budgetBounds(ms,t){return Math.max(0,Math.min(t,Math.round(Number(ms)||0)))}
function snapshot(trace,tick,host,op,frame){
 const e=host.readVisualExpression?.(), item={tick,avatar:host.avatar,op,expression:FACES.has(e)?e:"unavailable"};
 if(frame===true)item.rendered=true;
 trace.push(item);
}
export async function runVirtualScenario(text,host,{optIn=false,signal}={}){
 const plan=parseScenario(text);
 let ticks=0, status="completed", executed=0;
 const out={schema:R,scenario_id:plan.scenario_id,seed:plan.seed,expected_avatar:plan.avatar,avatar:AVATARS.has(host?.avatar)?host.avatar:null,capabilities:{actor_gaze:"unsupported",actor_visibility:"unsupported"},status,ticks,observations:[],metrics:{steps:0,elapsed_ms:0},
  provenance:{world_commit:REFS.commit,world_blob:REFS.world_blob,arena_commit:REFS.arena_commit,adapter_version:REFS.adapter,fixture_kind:"virtual-world-browser"}};
 if(!optIn||!host||host.realm!=="isolated-robo-world"||host.worldCommit!==REFS.commit||host.avatar!==plan.avatar||!["virtual-world-browser","instrumented-host-fixture"].includes(host.proofKind)||typeof host.setVisualExpression!=="function"||typeof host.readVisualExpression!=="function"||typeof host.frame!=="function"||typeof host.now!=="function"){
  out.status="unsupported";out.provenance.fixture_kind="no-world-execution";return out;
 }
 if(plan.steps.some(s=>["actor_gaze","actor_visibility"].includes(s.op)||(s.op==="walk_virtual"&&typeof host.walkVirtual!=="function")||(s.op==="spectator_camera"&&typeof host.spectatorCamera!=="function")||(s.op==="show_scripted_caption"&&typeof host.showCaption!=="function"))){
  out.status="unsupported";out.provenance.fixture_kind="no-world-execution";return out;
 }
 out.provenance.fixture_kind=host.proofKind;
 const t0=host.now();
 if(!Number.isFinite(t0)){out.status="contract_error";return out}
 let frameNo=0;
 status=null;
 const check=()=>signal?.aborted?"cancelled":host.now()-t0>=plan.budget.wall_ms?"budget_exhausted":null;
 function call(f,...args){
   const r=f(...args);
   if(r&&typeof r.then==="function")throw new TypeError("Callbacks precisam ser síncronos");
   return r;
 }
 try{
  // Ticks são quadros técnicos, não segundos reconstruídos nem física.
  for(const s of plan.steps){
   for(;frameNo<s.at_tick;frameNo++){
    if((status=check()))break;
    call(host.frame);ticks=frameNo+1;
   }
   if(status|| (status=check()))break;
   if(s.op==="set_visual_expression")call(host.setVisualExpression,s.arg);
   else if(s.op==="show_scripted_caption")call(host.showCaption,CAPTIONS[s.arg]);
   else if(s.op==="spectator_camera")call(host.spectatorCamera,s.arg);
   else if(s.op==="walk_virtual")call(host.walkVirtual,s.arg.x,s.arg.z);
   executed++;
   // Uma renderização no máximo por tick, mesmo com múltiplas ações nesse tick.
   let rendered=false;
   if(ticks<=s.at_tick&&!(status=check())){
    rendered=call(host.frame)===true;
    ticks=s.at_tick+1;
   }
   if(status)break;
   snapshot(out.observations,s.at_tick,host,s.op,rendered);
   if((status=check()))break;
   frameNo=Math.max(frameNo,ticks);
  }
 }catch{status="contract_error"}
 out.status=status||"completed";out.ticks=ticks;out.metrics={steps:executed,elapsed_ms:budgetBounds(host.now()-t0,plan.budget.wall_ms)};
 return out;
}
export function parseObservation(text){
 const r=parse(text);
 keys(r,["schema","scenario_id","seed","expected_avatar","avatar","capabilities","status","ticks","observations","metrics","provenance"]);
 requireOK(r.schema===R&&ENTITY.test(r.scenario_id)&&integer(r.seed,0,0xffffffff)&&STATES.has(r.status)&&integer(r.ticks,0,600),"Resultado inválido");
 keys(r.capabilities,["actor_gaze","actor_visibility"]);
 requireOK(AVATARS.has(r.expected_avatar)&&(r.avatar===null||AVATARS.has(r.avatar))&&r.capabilities.actor_gaze==="unsupported"&&r.capabilities.actor_visibility==="unsupported","Capacidades inválidas");
 keys(r.metrics,["steps","elapsed_ms"]); requireOK(integer(r.metrics.steps,0,128)&&integer(r.metrics.elapsed_ms,0,30000),"Métricas inválidas");
 keys(r.provenance,["world_commit","world_blob","arena_commit","adapter_version","fixture_kind"]);
 requireOK(r.provenance.world_commit===REFS.commit&&r.provenance.world_blob===REFS.world_blob&&r.provenance.arena_commit===REFS.arena_commit&&r.provenance.adapter_version===REFS.adapter,"Proveniência inválida");
 requireOK(["virtual-world-browser","instrumented-host-fixture","no-world-execution"].includes(r.provenance.fixture_kind),"Fixture inesperada");
 requireOK(Array.isArray(r.observations)&&r.observations.length<=r.metrics.steps,"Limite de observações");
 let last=0;
 for(const o of r.observations){
  requireOK(o&&typeof o==="object","Observação inválida");
  keys(o,Object.hasOwn(o,"rendered")?["tick","avatar","op","expression","rendered"]:["tick","avatar","op","expression"]);
  requireOK(integer(o.tick,last,r.ticks-1)&&o.avatar===r.avatar&&OPS.has(o.op)&&!["actor_gaze","actor_visibility"].includes(o.op)&&(FACES.has(o.expression)||o.expression==="unavailable")&&(!Object.hasOwn(o,"rendered")||o.rendered===true),"Observação inválida");
  last=o.tick;
 }
 if(r.provenance.fixture_kind!=="no-world-execution")requireOK(r.avatar===r.expected_avatar,"Variante observada incompatível");
 if(r.provenance.fixture_kind==="no-world-execution")requireOK(r.status==="unsupported"&&r.observations.length===0&&r.metrics.steps===0&&r.ticks===0,"Não execução incompatível");
 return r;
}
export function toArenaReport(text,judge,scenarioText){
 // juiz local auditado. Não importa arena.cjs, que contém o lançador Dungeon.
 requireOK(typeof judge==="function","Juiz puro necessário");
 const plan=parseScenario(scenarioText),r=parseObservation(text);
 requireOK(r.scenario_id===plan.scenario_id&&r.seed===plan.seed&&r.expected_avatar===plan.avatar&&r.ticks<=plan.budget.ticks&&r.metrics.steps<=plan.steps.length&&r.metrics.elapsed_ms<=plan.budget.wall_ms,"Resultado não corresponde ao plano");
 r.observations.forEach((o,i)=>requireOK(o.op===plan.steps[i].op&&o.tick===plan.steps[i].at_tick,"Observação não corresponde ao passo"));
 const provas=[{id:"variante-real",ok:r.provenance.fixture_kind==="virtual-world-browser"&&r.observations.length>0&&r.avatar===plan.avatar},{id:"virtual-executado",ok:r.provenance.fixture_kind==="virtual-world-browser"&&r.observations.length>0},
  {id:"orçamento",ok:r.ticks<=plan.budget.ticks},
  {id:"passos",ok:r.metrics.steps===plan.steps.length&&r.observations.length===plan.steps.length},
  {id:"observou-quadro",ok:r.observations.some(o=>o.rendered===true)}];
 return judge({fim:r.status==="completed",etapa:"bmo-virtual/"+r.status,provas,erros:[]});
}

