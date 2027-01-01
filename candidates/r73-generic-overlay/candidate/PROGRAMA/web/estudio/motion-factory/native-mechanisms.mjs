// Read-only native graph + explicitly requested engineering calculations.
// Existing ROBOFICINA endpoints; no project write or automatic motor execution.
const invariant=(x,msg)=>{if(!x)throw Error(msg)};
const pos=x=>typeof x==='number'&&Number.isFinite(x)&&x>0;
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/i.test(x);
const id=x=>typeof x==='string'&&/^[a-z0-9_-]{1,80}$/i.test(x);
export async function readMovementGraph(api,projectId){
 invariant(typeof api==='function'&&id(projectId),'Contexto/consulta nativa inválida');
 // R73 real: id is a design-rule id, NOT project id. First fetch native index.
 const read=async entrada=>api('/api/oficina/grafo_estudos',{entrada:{operacao:'design_conhecimento',revisao:'ativo',...entrada}});
 const valid=r=>r?.schema==='roboficina.design-conhecimento/1'&&r.estado==='consultado'&&r.revisao==='ativo'&&r.aplicacao_automatica===false&&r.feedback_alterado===false&&r.grafo_alterado===false&&r.fisico===false&&hex(r.sha256)&&Array.isArray(r.regras);
 const held=reason=>({schema:'roboficina.motion-graph-consult/1',projectId,source:'grafo nativo, regras documentais gerais',references:[],referencesReported:null,physicalValidated:false,status:'HOLD',reason});
 const cat=await read({limite:1});
 if(!valid(cat))return held('Catálogo do grafo indisponível ou aguardando checkpoint');
 const pattern=/eixo|junta|mecanic|atuador|moviment|curso|torque|transmiss|engren|encaix|colis|envelope|geometr|kinematic|motion|joint|shaft|drive|servo/i;
 const rules=cat.regras.filter(x=>typeof x?.id==='string'&&/^[a-z0-9_]{1,60}$/.test(x.id)&&x.nao_e_aprovacao===true&&x.nivel==='documental');
 const selected=rules.filter(x=>pattern.test(x.id+' '+String(x.descricao||''))).slice(0,3);
 if(!selected.length)return held('Nenhuma regra pertinente encontrada; não inferir conhecimento');
 const refs=[],seen=new Set(),ids=[];let reported=0;
 for(const rule of selected){
  const r=await read({id:rule.id,limite:8});
  if(!valid(r)||r.sha256!==cat.sha256)return held('Grafo alterado/consulta inconclusiva durante leitura');
  const f=r.regras.find(x=>x.id===rule.id&&x.nao_e_aprovacao===true&&x.nivel==='documental');
  if(!f)return held('Regra solicitada não retornou evidência documental');
  ids.push(f.id);if(Number.isInteger(f.referencias_total)&&f.referencias_total>=0)reported+=f.referencias_total;
  for(const x of (Array.isArray(f.referencias)?f.referencias.slice(0,8):[])){
   const source=String(x.fonte??'fonte não identificada').slice(0,250),hash=hex(x.hash)?x.hash:null;
   const loc=JSON.stringify(x.localizador??{}).slice(0,300),key=source+'|'+hash+'|'+loc+'|'+f.id;
   if(seen.has(key))continue;seen.add(key);
   refs.push({source,hash,page:Number.isInteger(x.pagina)?x.pagina:null,locator:loc,ruleId:f.id,ruleDescription:String(f.descricao??'').slice(0,250),scope:'consulta documental, não mecanismo validado'});
  }
 }
 return {schema:'roboficina.motion-graph-consult/1',projectId,source:'grafo nativo, regras documentais gerais; contexto local não é vínculo de prova',graphSha256:cat.sha256,ruleIds:ids,references:refs,referencesReported:reported,physicalValidated:false,status:refs.length?'consulted':'HOLD'};
}
export async function invokeNativeMechanism(api,request,{verifyBasis}={}){
 invariant(typeof api==='function'&&request?.explicitRun===true&&typeof verifyBasis==='function'&&verifyBasis(request.basis)===true,'Medidas/escopo devem ser confirmados explicitamente');
 const name=request.kind;let input,params={};
 if(name==='engrenar'){
  const x=request.gear;invariant(x&&pos(x.modulo)&&Number.isInteger(x.zMotor)&&x.zMotor>=8&&Number.isInteger(x.zDriven)&&x.zDriven>=8&&x.zMotor<=300&&x.zDriven<=300&&pos(x.widthMm)&&pos(x.shaftMotorMm)&&pos(x.shaftDrivenMm)&&pos(x.clearanceMm),'Medidas da engrenagem não confirmadas');
  input={modulo:x.modulo,dentes_motor:x.zMotor,dentes_movida:x.zDriven,largura_mm:x.widthMm,furo_motor_mm:x.shaftMotorMm,furo_movida_mm:x.shaftDrivenMm};
  // Never pass zero/stall torque as continuous torque. Omit if unknown.
  if(pos(x.continuousTorqueNm))input.torque_motor_nmm=x.continuousTorqueNm*1000;
  params={folga_mm:x.clearanceMm};
 }else if(name==='biela'){
  const p=request.path;invariant(Array.isArray(p)&&p.length>=5&&p.length<=12&&p.every(v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite))&&typeof request.closed==='boolean'&&request.pathUnit==='mm','Caminho real em mm não confirmado');
  input={caminho:p,fechado:request.closed};
 }else if(name==='came'){
  const x=request.cam;invariant(x&&Array.isArray(x.segments)&&x.segments.length>=2&&x.segments.length<=8&&x.segments.every(s=>pos(s.graus)&&Number.isFinite(s.ate_mm))&&Math.abs(x.segments.reduce((s,v)=>s+v.graus,0)-360)<1e-7&&pos(x.baseRadiusMm)&&pos(x.rollerRadiusMm)&&pos(x.widthMm)&&pos(x.holeMm)&&pos(x.rpm)&&typeof x.law==='string','Perfil/medidas/rpm não confirmados');
  input={trechos:x.segments,raio_base_mm:x.baseRadiusMm,raio_rolete_mm:x.rollerRadiusMm,largura_mm:x.widthMm,furo_mm:x.holeMm,rpm:x.rpm,lei:x.law};
 }else throw Error('Motor fora da lista civil de mecanismos');
 const r=await api('/api/motor',{nome:name,entrada:input,parametros:params});
 invariant(r&&!r.erro,'Motor nativo indisponível ou recusou cálculo');
 const info={schema:'roboficina.motion-mechanism-result/1',kind:name,nativeInternalPass:false,physicalValidated:false,gifAllowed:false,geometryOnly:true,warning:'Resultado do critério interno do motor; sem homologação de junta, carga, montagem ou hardware'};
 if(name==='engrenar'){
  const ratio=request.gear.zMotor/request.gear.zDriven;
  const nativeReduction=r.reducao;
  const consistent=pos(nativeReduction)&&Math.abs(nativeReduction-1/ratio)<=Math.max(.001,(1/ratio)*.005);
  return {...info,nativeInternalPass:r.aprovada===true&&consistent,outputPerInput:ratio,nativeReduction:pos(nativeReduction)?nativeReduction:null,ratioConsistent:consistent,torqueEstimateNm:pos(request.gear.continuousTorqueNm)&&Number.isFinite(r.torque_saida_nmm)?r.torque_saida_nmm/1000:null,collisionHeuristicMm:Number.isFinite(r.choque_mm)?r.choque_mm:null};
 }
 if(name==='biela')return {...info,nativeInternalPass:r.aprovado===true,meanPathErrorMm:Number.isFinite(r.erro_mm)?r.erro_mm:null,inputCrankFullTurn:r.da_volta_inteira===true,outputRangeDeg:Array.isArray(r.faixa_graus)&&r.faixa_graus.every(Number.isFinite)?r.faixa_graus:null,outputContinuous:false};
 return {...info,nativeInternalPass:r.aprovado===true&&r.fechada===true,outputMode:'linear_or_follower',strokeMm:Number.isFinite(r.curso_mm)?r.curso_mm:null,outputContinuous:false,pressureAngleDeg:Number.isFinite(r.pressao_maxima_graus)?r.pressao_maxima_graus:null,peakSpeedMmS:Number.isFinite(r.velocidade_maxima_mm_s)?r.velocidade_maxima_mm_s:null};
}
