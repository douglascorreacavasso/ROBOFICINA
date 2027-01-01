// Civil mechanism planning, analytical bounds and deterministic hypotheses.
// No execution, geometry edits, publication, training or physical homologation.
const RAD=Math.PI/180, EPS=1e-8;
const isFiniteNumber=x=>typeof x==='number'&&Number.isFinite(x);
const invariant=(x,msg)=>{if(!x)throw Error(msg)};
const finite3=x=>Array.isArray(x)&&x.length===3&&x.every(isFiniteNumber);
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/i.test(x);
const polar=x=>{invariant(finite3(x)&&Math.abs(Math.hypot(...x)-1)<1e-7,'Eixo não unitário');return x};
export function toRadians(value,unit){
 invariant(isFiniteNumber(value)&&['deg','rad'].includes(unit),'Ângulo explícito em graus ou radianos');
 return unit==='deg'?value*RAD:value;
}
const domain=(limits,unit)=>{invariant(Array.isArray(limits)&&limits.length===2,'Curso não definido');const a=limits.map(x=>toRadians(x,unit));invariant(a[0]<a[1],'Curso inválido');return a;};
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,k)=>a.map(x=>x*k);
export function rotatePoint(point,origin,axis,angle,unit){
 invariant(finite3(point)&&finite3(origin),'Posição/origem inválida');
 axis=polar(axis);const r=toRadians(angle,unit),v=sub(point,origin);
 return add(origin,add(add(mul(v,Math.cos(r)),mul(cross(axis,v),Math.sin(r))),mul(axis,dot(axis,v)*(1-Math.cos(r)))));
}
export function poseChain(chain,commands){
 invariant(Array.isArray(chain)&&chain.length>0&&chain.length<=100,'Cadeia inválida');
 const map=new Map(chain.map(x=>[x.id,x]));invariant(map.size===chain.length,'Junta duplicada');
 invariant(commands&&Object.keys(commands).length===chain.length,'Comando deve cobrir cada junta');
 const solved=new Map(),visiting=new Set();
 function solve(id){
  if(solved.has(id))return solved.get(id);
  invariant(map.has(id)&&!visiting.has(id),'Cadeia cíclica ou pai ausente');
  visiting.add(id);const j=map.get(id),c=commands[id];
  invariant(j.kind==='revolute'&&finite3(j.origin)&&finite3(j.tip)&&finite3(j.axis),'Junta cinemática inválida');
  polar(j.axis);const q=toRadians(c?.angle,c?.unit),lim=domain(j.limits,j.unit);invariant(q>=lim[0]-EPS&&q<=lim[1]+EPS,'Curso excedido em '+id);
  const parent=j.parent==null?null:solve(j.parent);
  // Parent transform maps all child local positions into the root/world frame.
  const local=p=>rotatePoint(p,j.origin,j.axis,q,'rad');
  const transform=p=>parent?parent.transform(local(p)):local(p);
  const parentPoint=p=>parent?parent.transform(p):p;
  const o=parentPoint(j.origin),a=sub(parentPoint(add(j.origin,j.axis)),o);
  const out={id,worldOrigin:o,worldAxis:a,worldTip:transform(j.tip),transform};
  visiting.delete(id);solved.set(id,out);return out;
 }
 for(const j of chain)solve(j.id);
 return [...solved.values()].map(({transform,...x})=>x);
}
const pendingGates=['vínculo físico pino/furo ou eixo e mancal','folga/encaixe e colisão durante toda trajetória','esforço/carga e curva torque-velocidade','alimentação, corrente e temperatura','validação do material, contato/estabilidade','recibo de projeto/revisão e fontes'];
const KINDS=Object.freeze(['direct','gear','belt','bevel','fourbar','cam','continuous_drive']);
export function evaluateRotary(goal,drive,transmission,{verifyReceipt}={}){
 invariant(goal&&['limited','oscillating','continuous','single_turn'].includes(goal.mode),'Objetivo rotativo inválido');
 const axis=polar(goal.axis),go=goal.mode==='continuous'?null:domain(goal.limits,goal.unit);
 if(goal.mode==='single_turn')invariant(go[1]-go[0]>=2*Math.PI-EPS,'Uma volta exige pelo menos 360 graus');
 invariant(drive&&['finite','continuous'].includes(drive.mode),'Tipo de atuador inválido');
 const inAxis=polar(drive.axis);
 const tr=transmission||{kind:'direct',ratio:1,efficiency:1,direction:1};
 invariant(KINDS.includes(tr.kind),'Mecanismo desconhecido');
 const reasons=[],holds=[],proofs=[];
 if(tr.kind==='cam'||tr.kind==='fourbar'){
  // A cam's 360° input cycle is not a spinning output. Four bars require measured output path.
  if(goal.mode==='continuous')reasons.push('Came/quatro barras não comprovam saída rotativa contínua');
  holds.push('Consultar motor nativo e medir curso da saída; entrada não é saída');
  return {kind:tr.kind,status:reasons.length?'rejected':'HOLD',reasons,holds,output:null,physicalValidated:false,gifAllowed:false};
 }
 if(tr.kind==='continuous_drive'&&drive.mode!=='continuous')reasons.push('Atuador finito não é contínuo');
 invariant(isFiniteNumber(tr.ratio)&&tr.ratio>0&&tr.ratio<=1000,'Relação saída/entrada inválida');
 invariant(isFiniteNumber(tr.efficiency)&&tr.efficiency>0&&tr.efficiency<=1,'Eficiência inválida');
 invariant(tr.direction===1||tr.direction===-1,'Sentido inválido');
 if(tr.kind==='direct')invariant(tr.ratio===1&&tr.efficiency===1,'Direto não altera relação');
 let alignment=dot(axis,inAxis),axisSign=alignment>=0?1:-1;
 if(tr.kind==='bevel'){
  if(Math.abs(alignment)>EPS)reasons.push('Candidato cônico exige eixos perpendiculares');
  holds.push('Confirmar engrenamento cônico e orientação de saída');
  axisSign=1;
 }else if(Math.abs(Math.abs(alignment)-1)>EPS)reasons.push('Eixo do mecanismo não coincide com eixo solicitado');
 let output=null;
 if(drive.mode==='finite'){
  const range=domain(drive.limits,drive.unit),s=tr.direction*axisSign,offset=toRadians(tr.offset??0,tr.offsetUnit??'rad');
  output=range.map(x=>offset+s*x*tr.ratio).sort((a,b)=>a-b);
  if(goal.mode==='continuous')reasons.push('Curso finito não produz rotação contínua, ainda que ampliado a uma volta');
  else if(go[0]<output[0]-EPS||go[1]>output[1]+EPS)reasons.push('Curso de saída não cobre o solicitado');
 }
 if(drive.mode==='continuous'&&goal.mode!=='continuous')holds.push('Validar parada/posição, limite mecânico e realimentação');
 const knownPositive=x=>isFiniteNumber(x)&&x>0;
 let torque=null,speed=null;
 if(knownPositive(drive.continuousTorqueNm))torque=drive.continuousTorqueNm*tr.efficiency/tr.ratio;
 else holds.push('Torque contínuo não informado; torque de bloqueio não é capacidade contínua');
 if(knownPositive(drive.ratedSpeedRadS))speed=drive.ratedSpeedRadS*tr.ratio;
 else holds.push('Velocidade sob carga não informada');
 if(knownPositive(goal.requiredTorqueNm)&&torque!==null&&goal.requiredTorqueNm>torque+EPS)reasons.push('Torque de saída saturado');
 else if(!knownPositive(goal.requiredTorqueNm))holds.push('Carga/torque exigido não medido');
 if(knownPositive(goal.requiredSpeedRadS)&&speed!==null&&goal.requiredSpeedRadS>speed+EPS)reasons.push('Velocidade de saída saturada');
 else if(!knownPositive(goal.requiredSpeedRadS))holds.push('Velocidade exigida não medida');
 if(typeof verifyReceipt!=='function')holds.push('Verificador de prova nativa indisponível');
 const required=['project','joint','course','collision','drive','thermal','load','speed','duty','supply','stability'];
 if(tr.kind!=='direct')required.push('transmission');
 for(const k of required){
  const receipt=tr.receipts?.[k]??drive.receipts?.[k]??goal.receipts?.[k];
  if(!hex(receipt)||typeof verifyReceipt!=='function'||verifyReceipt(k,receipt)!==true)holds.push('Prova pendente: '+k);
  else proofs.push(k);
 }
 return {kind:tr.kind,status:reasons.length?'rejected':holds.length?'HOLD':'analytical_review_required',reasons,holds,proofs,output:output?{minRad:output[0],maxRad:output[1],spanDeg:(output[1]-output[0])/RAD}:null,outputContinuous:drive.mode==='continuous'&&!reasons.length,torqueOutputNm:torque,speedOutputRadS:speed,physicalValidated:false,gifAllowed:false};
}
export function creativeAlternatives(goal,{drive=null,ratio=null,transmissions=[]}={}){
 invariant(goal&&['limited','oscillating','continuous','single_turn'].includes(goal.mode),'Objetivo não suportado');
 polar(goal.axis);
 if(goal.mode!=='continuous'){const lim=domain(goal.limits,goal.unit);if(goal.mode==='single_turn')invariant(lim[1]-lim[0]>=2*Math.PI-EPS,'Uma volta exige pelo menos 360 graus');}
 // Hypothesis families are distinct, not geometry or dimensions. No fabricated actuator.
 const result=[
 {kind:'direct',name:'Acoplamento direto',native:'encaixe',why:'menos interfaces; verificar eixo, apoio e curso'},
 {kind:'gear',name:'Engrenagens',native:'engrenar',why:'adequar torque e velocidade com orientação e sentidos verificáveis'},
 {kind:'belt',name:'Transmissão por correia',native:'encaixe',why:'afastar atuador da carcaça; polias e folgas precisam ser medidas'},
 {kind:'bevel',name:'Engrenagens cônicas',native:'engrenar/estudo',why:'mudar eixo; perfil/ângulo real ainda exige motor e prova'},
 {kind:'fourbar',name:'Quatro barras',native:'biela',why:'gerar trajetória ou oscilação; não presumir 360° de saída'},
 {kind:'cam',name:'Came e seguidor',native:'came',why:'curso/perfil de saída repetível; rotação de entrada não é saída'},
 {kind:'continuous_drive',name:'Atuador de rotação contínua',native:'encaixe',why:'rodopio exige saída contínua, apoio e alimentação compatíveis'}];
 return result.map(x=>{
  const t=transmissions.find(t=>t.kind===x.kind);
  if(drive&&x.kind==='direct')return {...x,...evaluateRotary(goal,drive,{kind:'direct',ratio:1,efficiency:1,direction:1})};
  if(drive&&t)return {...x,...evaluateRotary(goal,drive,t)};
  return {...x,status:goal.mode==='continuous'&&['fourbar','cam'].includes(x.kind)?'rejected':'HOLD',reasons:goal.mode==='continuous'&&['fourbar','cam'].includes(x.kind)?['Não há rotação contínua comprovada na saída']:[],holds:[...pendingGates],physicalValidated:false,gifAllowed:false};
 });
}
