import {creativeAlternatives} from './motion-factory.mjs';
import {readMovementGraph} from './native-mechanisms.mjs';
// Consultative ranking only. Source labels may guide which existing motor to inspect;
// no label or document counts as a proven mechanism/actuator.
const WORDS={direct:['eixo','acoplamento','mancal'],gear:['engren','reducao','dente'],belt:['correia','polia','transmissao'],bevel:['conica','bevel'],fourbar:['biela','quatro barras','manivela'],cam:['came','seguidor'],continuous_drive:['continuo','roda','rotacao']};
const normal=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function associateGraph(alternatives,graph){
 const refs=Array.isArray(graph?.references)?graph.references:[];
 const scored=alternatives.map((a,i)=>({a,i,consultativeSources:refs.filter(r=>r.hash&&WORDS[a.kind]?.some(w=>normal(r.source+' '+(r.ruleId||'')+' '+(r.ruleDescription||'')).includes(w))).map(r=>({source:r.source,hash:r.hash,page:r.page}))}));
 // Preserve reject/HOLD states; use only labels to prioritize document reading.
 return scored.sort((a,b)=>b.consultativeSources.length-a.consultativeSources.length||a.i-b.i).map(x=>({...x.a,consultativeSources:x.consultativeSources,documentSupport:'consulta, não validação'}));
}
export function mountMovementFactory(host,{api,projectId,getVerifiedMotion,openNativeMechanism,availableNativeKinds=['gear','fourbar','cam'],catPlan}={}){
 if(!host?.ownerDocument||typeof api!=='function')throw Error('Host/API nativos ausentes');
 const old=host.querySelector('[data-movement-factory="r76"]');if(old)return old;
 const doc=host.ownerDocument,e=(tag,text)=>{const n=doc.createElement(tag);n.textContent=text;return n};
 const panel=e('section','');panel.dataset.movementFactory='r76';
 panel.append(e('h3','Fábrica criativa de mecanismos — análise de movimentos'),e('p','Hipóteses com evidências do grafo, cálculo de curso e escolha do motor nativo. Não modifica robôs ou inicia equipamentos.'));
 if(catPlan?.schema==='roboficina.scanner.cat-kinematic-plan/1')panel.append(e('p','Robocat base: '+catPlan.counts.roles+' regiões, '+catPlan.counts.landmarks+' landmarks, '+catPlan.counts.validatedJoints+' juntas comprovadas.'));
 function select(label,values){const l=e('label',label),s=e('select','');s.setAttribute('aria-label',label);for(const [v,t] of values){const o=e('option',t);o.value=v;s.append(o)}l.append(s);panel.append(l);return s}
 function number(label){const l=e('label',label),n=e('input','');n.type='number';n.step='any';n.setAttribute('aria-label',label);l.append(n);panel.append(l);return n}
 const mode=select('Movimento desejado',[['limited','Giro limitado'],['oscillating','Oscilação'],['single_turn','Uma volta completa'],['continuous','Rodopio contínuo']]);
 const unit=select('Unidade dos ângulos',[['deg','Graus'],['rad','Radianos']]);
 const axis=select('Eixo de saída desejado',[['X','X'],['Y','Y'],['Z','Z']]);
 const lo=number('Início angular solicitado'),hi=number('Fim angular solicitado');
 const torque=number('Torque requerido Nm (se medido)'),speed=number('Velocidade requerida rad/s (se medida)');
 const go=e('button','Consultar grafo e comparar alternativas');go.type='button';go.className='btn';
 const status=e('p','Selecione o movimento.');status.setAttribute('role','status');const result=e('div','');panel.append(go,status,result);host.append(panel);
 let seq=0;
 for(const input of [mode,unit,axis,lo,hi,torque,speed])input.addEventListener('change',()=>{seq++;result.replaceChildren();status.textContent='Parâmetros mudaram; compare novamente.'});
 go.onclick=async()=>{
  const token=++seq;go.disabled=true;status.textContent='Consultando grafo do projeto e avaliando curso...';result.replaceChildren();
  try{
   const modeValue=mode.value;
   if(modeValue!=='continuous'&&(!lo.value.trim()||!hi.value.trim()))throw Error('Informe início e fim do movimento');
   const goal={mode:modeValue,limits:[Number(lo.value),Number(hi.value)],unit:unit.value,axis:['X','Y','Z'].map(x=>x===axis.value?1:0),... (torque.value.trim()?{requiredTorqueNm:Number(torque.value)}:{}),...(speed.value.trim()?{requiredSpeedRadS:Number(speed.value)}:{})};
   let graph;
   try{graph=await readMovementGraph(api,projectId)}catch(err){graph={status:'HOLD',references:[],referencesReported:null};}
   if(token!==seq)return;
   // Never invent a motor for geometry-only imported robots. Native adapter may supply a
   // measured/verified actuator DTO from a trusted independent evidence resolver.
   let verified=null;
   if(typeof getVerifiedMotion==='function')verified=await getVerifiedMotion(projectId,goal);
   if(token!==seq)return;
   const basis=verified?.state==='kinematic_candidate'&&verified?.physical_verified===false?{drive:verified.drive,transmissions:verified.transmissions||[]}:{};
   const alternatives=associateGraph(creativeAlternatives(goal,basis),graph);
   status.textContent=graph.references.length+' referências consultadas na resposta ('+(graph.referencesReported??'total não informado')+' ocorrências relatadas nas regras consultadas). '+(basis.drive?'atuador com evidência cinemática consultiva':'sem atuador dimensionado; hipóteses em HOLD')+'.';
   for(const a of alternatives){
    const card=e('details','');card.append(e('summary',a.name+' — '+a.status),e('p',a.why));
    for(const r of a.reasons)card.append(e('p','Incompatível: '+r));
    for(const h of a.holds)card.append(e('p','Pendente: '+h));
    for(const src of a.consultativeSources)card.append(e('p','Referência consultiva: '+src.source+' — SHA '+src.hash));
    if(a.output)card.append(e('p','Curso analítico de saída: '+a.output.spanDeg.toFixed(2)+'°; não homologado.'));
    if(a.torqueOutputNm!==null&&a.torqueOutputNm!==undefined)card.append(e('p','Limite analítico torque de saída: '+a.torqueOutputNm.toFixed(3)+' Nm; não medição física.'));
    if(typeof openNativeMechanism==='function'&&availableNativeKinds.includes(a.kind)){const b=e('button','Abrir ferramenta existente: '+a.native);b.type='button';b.onclick=()=>openNativeMechanism(a.kind);card.append(b)}
    result.append(card);
   }
  }catch(err){if(token===seq)status.textContent='HOLD: '+err.message;}finally{go.disabled=false}
 };
 return panel;
}
