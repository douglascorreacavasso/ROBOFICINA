// Exact R75 active-source accessor, no raw filesystem or write route.
import {readActiveBase,workerIndexer} from './r75-native-access.mjs';
const requireIt=(v,msg)=>{if(!v)throw Error('HOLD: '+msg)};
export function repairWorker(source,request,{timeoutMs=120000}={}){
 return new Promise((resolve,reject)=>{
  if(typeof Worker==='undefined'){reject(Error('HOLD: Worker de reparo indisponível'));return}
  const w=new Worker(new URL('./paired-flaps-worker.mjs',import.meta.url),{type:'module'}),timer=setTimeout(()=>{w.terminate();reject(Error('HOLD: tempo de prévia excedido'))},timeoutMs);
  const done=()=>{clearTimeout(timer);w.terminate()};
  w.onerror=()=>{done();reject(Error('HOLD: falha no Worker de reparo'))};
  w.onmessage=e=>{done();if(e.data.error)reject(Error(e.data.error));else resolve(e.data.result)};
  w.postMessage({source,request},[source.vertices.buffer,source.faces.buffer]);
 });
}
// The native scanner controller supplies selection with projectId, meshIndex, packageHash,
// role, unitConfirmed, mmPerRaw, measurementBasis, generation. Never infer a donor as base.
export function bindR75RepairAdapters({PJ,getSelection,iniciarCAD,showNativePreview,fetcher,cryptoAPI,indexer=workerIndexer,calculatePreview=repairWorker}){
 requireIt(typeof getSelection==='function','seleção nativa indisponível');
 async function read(verifyOnly){
  const before={...getSelection()};requireIt(before?.generation!==undefined&&before.role==='base','seleção de base obrigatória');
  const a=await readActiveBase({PJ,fetcher,cryptoAPI,indexer},{...before,verifyOnly});
  const after={...getSelection()};requireIt(after?.generation===before.generation&&after.projectId===before.projectId&&after.meshIndex===before.meshIndex&&after.packageHash===before.packageHash&&after.mmPerRaw===before.mmPerRaw&&after.unitConfirmed===true&&after.role==='base','seleção/escala mudou durante leitura');
  return {...a,generation:before.generation,mmPerRaw:before.mmPerRaw,packageHash:before.packageHash,measurementBasis:before.measurementBasis};
 }
 return {getActiveBase:()=>read(false),verifyActiveBase:()=>read(true),iniciarCAD,showNativePreview,calculatePreview};
}
