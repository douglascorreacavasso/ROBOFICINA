// R75 native accessor bridge; no file writes, no cut approval.
import {indexedDigest,previewPairedFlaps} from './paired-flaps-preview.mjs';
const need=(v,m)=>{if(!v)throw Error('HOLD: '+m)};
const identity=(a,b)=>a.projectId===b.projectId&&a.meshIndex===b.meshIndex&&a.generation===b.generation&&a.expectedBaseHash===b.expectedBaseHash&&a.mmPerRaw===b.mmPerRaw&&a.packageHash===b.packageHash&&a.measurementBasis===b.measurementBasis;
export async function verifyDerivativeKernel(K,result,{maxShells=32}={}){
 need(K?.Manifold&&K?.Mesh,'Kernel Manifold nativo indisponível');
 need(result?.status==='HOLD_INDEPENDENT_KERNEL_AND_REVIEW'&&result.sourcePreserved===true&&!result.cutAllowed,'prévia inválida');
 need(await indexedDigest(result.vertices,result.faces)===result.derivativeIndexedDigest,'derivada divergente');
 const expected=result.metrics.shells,volume=expected.reduce((s,x)=>s+x.signedVolume,0);
 need(expected.length>0&&expected.length<=maxShells&&Number.isFinite(volume)&&volume>0,'limite de cascas/volume inválido');
 const owned=[];
 try{
  const m=new K.Manifold(new K.Mesh({numProp:3,vertProperties:new Float32Array(result.vertices),triVerts:new Uint32Array(result.faces)}));owned.push(m);
  need(m.status()==='NoError'&&!m.isEmpty()&&m.volume()>0,'kernel rejeitou derivada');
  const tol=Math.max(1e-6,volume*1e-5);need(Math.abs(m.volume()-volume)<=tol,'volume orientado diverge do kernel');
  need(typeof m.decompose==='function','kernel não expõe decomposição independente');
  const parts=m.decompose();owned.push(...parts);
  need(parts.length===expected.length&&parts.every(p=>p.status()==='NoError'&&!p.isEmpty()&&p.volume()>0),'cascas divergentes');
  const expectedVolumes=expected.map(x=>x.signedVolume).sort((a,b)=>a-b),v=parts.map(p=>p.volume()).sort((a,b)=>a-b);
  need(v.every((x,i)=>Math.abs(x-expectedVolumes[i])<=Math.max(1e-6,expectedVolumes[i]*1e-5)),'volume das cascas divergente');
  let overlap=0;
  for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++){const common=parts[i].intersect(parts[j]);try{need(common.status()==='NoError'&&Number.isFinite(common.volume()),'interseção não comprovada');overlap+=Math.abs(common.volume());need(overlap<=tol,'cascas se sobrepõem')}finally{common.delete()}}
  return {schema:'roboficina.scanner.kernel-repair-check/1',derivativeIndexedDigest:result.derivativeIndexedDigest,closedKernel:true,shellCount:v.length,volumesMm3:v,volumeMm3:m.volume(),overlapVolumeMm3:overlap,volumeToleranceMm3:tol,selfIntersectionIndependent:false,originalPhysicalVolumeKnown:false,cutAllowed:false,manufactureAllowed:false,status:'HOLD_SELF_INTERSECTION_AND_EXPLICIT_REVIEW'};
 }finally{for(const x of owned.reverse())x.delete()}
}
// Supplied getActiveBase/verifyActiveBase MUST be existing R75 accessors, with generation.
// readActiveBase itself verifies original STL digest and package, role, units, and exact source.
export async function nativeRepairPreview({getActiveBase,verifyActiveBase,calculatePreview=previewPairedFlaps,iniciarCAD,showNativePreview},request){
 need(typeof getActiveBase==='function'&&typeof verifyActiveBase==='function'&&typeof iniciarCAD==='function'&&typeof showNativePreview==='function','integração R75 indisponível');
 need(request?.reviewPattern===true&&Number.isFinite(request.surfaceBudgetMm)&&request.surfaceBudgetMm>0,'revisão explícita necessária');
 const a=await getActiveBase();need(a?.generation!==undefined&&a.source?.sha256===a.expectedBaseHash&&a.source.role==='base'&&a.source.unit==='mm','identidade/escala nativa indefinida');
 need(a.measurementBasis===undefined||a.measurementBasis===request.measurementBasis,'fonte da escala diverge da seleção');
 const digest=await indexedDigest(a.source.vertices,a.source.faces);
 // Copy before worker transfer to preserve the source owned by R75.
 const source={...a.source,vertices:a.source.vertices.slice(),faces:a.source.faces.slice()};
 const result=await calculatePreview(source,{...request,expectedBaseHash:a.expectedBaseHash,expectedIndexedDigest:digest});
 need(result.sourceSha256===a.expectedBaseHash&&result.sourceIndexedDigest===digest&&result.sourcePreserved===true&&!result.cutAllowed,'recibo da prévia divergente');
 // Verify the worker did not change retained coordinates or substitute arbitrary geometry.
 need(result.removedFaces instanceof Uint32Array&&result.faces instanceof Uint32Array&&result.vertices instanceof Float32Array&&result.faces.length===a.source.faces.length-result.removedFaces.length*3,'mapa de remoção divergente');
 const removed=new Uint8Array(a.source.faces.length/3);
 for(const id of result.removedFaces){need(id<removed.length&&!removed[id],'índice removido inválido/duplicado');removed[id]=1}
 let out=0;
 for(let face=0;face<removed.length;face++)if(!removed[face])for(let j=0;j<3;j++){const orig=a.source.faces[3*face+j],dest=result.faces[out++];need(dest<result.vertices.length/3,'índice derivado inválido');for(let k=0;k<3;k++)need(a.source.vertices[3*orig+k]===result.vertices[3*dest+k],'coordenada retida alterada')}
 const kernel=await verifyDerivativeKernel(await iniciarCAD(),result);
 need(identity(a,await verifyActiveBase()),'projeto mudou durante reparo');
 need(await indexedDigest(a.source.vertices,a.source.faces)===digest,'fonte alterada durante reparo');
 const removedPatch=new Float32Array(result.removedFaces.length*9);
 for(let i=0;i<result.removedFaces.length;i++){const face=result.removedFaces[i];need(face<a.source.faces.length/3,'índice de face removida inválido');for(let j=0;j<3;j++){const vi=a.source.faces[3*face+j];removedPatch.set(a.source.vertices.subarray(3*vi,3*vi+3),9*i+3*j)}}
 await showNativePreview({result,kernel,removedPatch,geometryOnly:true,saveAllowed:false,cutAllowed:false,manufactureAllowed:false,powerAllowed:false});
 return {result,kernel};
}
export function mountRepairPreview(host,adapters){
 need(host?.ownerDocument,'painel scanner indisponível');
 const old=host.querySelector('[data-paired-flaps-preview]');if(old)return old;
 const doc=host.ownerDocument,el=(t,s)=>{const n=doc.createElement(t);n.textContent=s;return n},panel=el('section','');panel.dataset.pairedFlapsPreview='r1';
 panel.append(el('h4','Reparo conservador — prévia sem salvar'),el('p','Somente malha base ativa, escala declarada. Remove apenas abas de incidência 1/2/3 comprovadas; sem cortar, fabricar ou instalar juntas.'));
 const budget=el('input','');budget.type='number';budget.step='any';budget.min='0';budget.setAttribute('aria-label','Limite superior de desvio de superfície em mm');
 const basis=el('input','');basis.setAttribute('aria-label','Fonte da medida/escala declarada'); if(typeof adapters.getMeasurementBasis==='function')basis.hidden=true;
 const cb=el('input','');cb.type='checkbox';const lbl=el('label','');lbl.append(cb,doc.createTextNode('Revisar somente padrão de abas pareadas, sem gravar'));
 const button=el('button','Calcular prévia (sem salvar)');button.type='button';const msg=el('p','Defina a tolerância consultiva em mm e confirme o padrão.');msg.setAttribute('role','status');
 panel.append(budget,basis,lbl,button,msg);host.append(panel);
 button.onclick=async()=>{button.disabled=true;try{need(budget.value.trim()!==''&&Number(budget.value)>0&&String(adapters.getMeasurementBasis?.()??basis.value).trim().length>=8&&cb.checked,'confirmação incompleta');const r=await nativeRepairPreview(adapters,{reviewPattern:true,surfaceBudgetMm:Number(budget.value),measurementBasis:String(adapters.getMeasurementBasis?.()??basis.value)});msg.textContent='Prévia: '+r.result.removedFaces.length+' faces propostas, '+r.kernel.shellCount+' cascas; desvio superior '+r.result.metrics.surfaceDeviationUpperBoundMm.toFixed(3)+' mm. HOLD: revisão e auto-interseção independentes; sem salvar/cortar.'}catch(e){msg.textContent=String(e.message||e)}finally{button.disabled=false;cb.checked=false}};
 return panel;
}
