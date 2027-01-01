// Native Scanner integration. Intended path: web/estudio/r75/native-scanner.mjs.
// Hook the existing R67 result host after response verification; no new window.
import {readActiveBase,workerIndexer} from './native-access.mjs';
import {mountAssistedCut} from './cad-segment.mjs';
import {showNativePreviewIn} from './native-preview.mjs';
const ensure=(ok,msg)=>{if(!ok)throw Error(msg)};
export async function installNativeAssistedScanner(host,{receipt,projectId,importNative=async()=>({
 PJ:await import('../projeto.js'),CAD:await import('../carcaca.js'),T:await import('three'),api:(await import('../base.js')).api
 })}={}){
 const prev=host.querySelector('[data-native-assist="r75"]');if(prev)return prev;
 const {PJ,CAD,T,api}=await importNative();
 ensure(typeof api==='function','API de leitura nativa indisponível');
 // Use a private view of the index; never reset or save the editor global index.
 const readPJ={indice:{projetos:[]},carregarIndice:async()=>{const r=await api('/api/estado/ler',{slot:'projetos'});ensure(Array.isArray(r?.estado?.projetos),'Índice nativo indisponível');readPJ.indice.projetos=r.estado.projetos;},lerProjeto:id=>PJ.lerProjeto(id)};
 const isCat=receipt?.schema==='roboficina.robocat-adapted-review/1';
 const isDuck=receipt?.schema==='roboficina.analise-mecanica-estudo/1';
 ensure((isCat||isDuck)&&receipt.mechanics_validated===false,'Recibo consultivo inválido');
 // R67 may contain donor IDs only as references. Do not accept them as active base.
 if(isCat)ensure(receipt.active_variant==='seated'&&projectId===receipt.evidence?.seated?.project_id&&projectId!==receipt.evidence?.extended?.project_id,'Somente Robocat sentado como base');
 await readPJ.carregarIndice();ensure(readPJ.indice.projetos.some(x=>x.id===projectId),'Selecione estudo ativo');
 const project=await PJ.lerProjeto(projectId),imp=project.importado;
 ensure(imp?.estudo&&imp.proveniencia?.privado===true&&imp.malhas?.length,'Estudo privado inválido');
 if(isDuck)ensure(imp.proveniencia.id==='cyberduck','Recibo Duck e base divergentes');
 const doc=host.ownerDocument,make=(tag,txt)=>{const n=doc.createElement(tag);n.textContent=txt;return n};
 const panel=make('section','');panel.dataset.nativeAssist='r75';panel.append(make('h4','Malha base — segmentação assistida'));
 panel.append(make('p','Base: '+project.nome+'. Doador e fotos adicionais permanecem referências. Nenhuma mudança será gravada.'));
 const choices=make('select','');choices.setAttribute('aria-label','Malha base a pré-visualizar');
 for(const [i,m] of imp.malhas.entries()){const opt=make('option',m.nome+' ('+m.triangulos+' triângulos)');opt.value=String(i);choices.append(opt)}
 const scale=make('input','');scale.type='number';scale.step='any';scale.min='0.000001';scale.setAttribute('placeholder','mm por unidade do STL');scale.setAttribute('aria-label','Escala física confirmada em milímetros por unidade');
 const basis=make('input','');basis.type='text';basis.maxLength=160;basis.setAttribute('placeholder','Referência da medição real');basis.setAttribute('aria-label','Fonte da escala');
 const confirmation=make('input','');confirmation.type='checkbox';const lab=make('label','');lab.append(confirmation,doc.createTextNode(' Confirmo a escala física desta malha antes de cortar (não inferir pela pose).'));
 const resultHost=make('div','');panel.append(choices,scale,basis,lab,resultHost);
 let generation=0;
 const state=()=>({role:'base',projectId,packageHash:imp.proveniencia.shaPacote,meshIndex:Number(choices.value),unitConfirmed:confirmation.checked,mmPerRaw:Number(scale.value),measurementBasis:basis.value,generation});
 const drop=()=>{generation++;const p=resultHost.querySelector('[data-segment-preview="r75"]');p?.disposeNativePreview?.();p?.remove();};
 for(const e of [choices,scale,basis,confirmation])e.addEventListener('change',drop);
 const access=async(verifyOnly=false)=>{
  const before=state();ensure(before.unitConfirmed&&scale.value.trim()!=='','Confirme escala');
  const result=await readActiveBase({PJ:readPJ,indexer:workerIndexer},{...before,verifyOnly});
  ensure(generation===before.generation,'Seleção alterada durante leitura');
  return {...result,generation:before.generation};
 };
 const preview=async(result)=>{
  ensure(result.generation===undefined||result.generation===generation,'Seleção alterada durante corte');
  return showNativePreviewIn(resultHost,T,result);
 };
 // Use Worker with Manifold for CAD, in existing Scanner context. No writes.
 const cutWorker=(active,plane)=>new Promise((resolve,reject)=>{
  const w=new Worker(new URL('./cad-worker.mjs',import.meta.url),{type:'module'}),t=setTimeout(()=>{w.terminate();reject(Error('Prévia excedeu tempo limite'))},120000);
  const close=()=>{clearTimeout(t);w.terminate()};
  w.onerror=()=>{close();reject(Error('Falha do motor CAD no Worker'))};
  w.onmessage=e=>{close();if(e.data.error)reject(Error(e.data.error));else resolve({...e.data.result,generation:active.generation})};
  // Structured clone source buffers, keep original active source intact.
  w.postMessage({active,plane});
 });
 mountAssistedCut(panel,{getActiveBase:access,verifyActiveBase:()=>access(true),iniciarCAD:CAD.iniciarCAD,showNativePreview:preview,calculatePreview:cutWorker});
 ensure(host.isConnected,'A bancada foi fechada durante a leitura');host.append(panel);return panel;
}
