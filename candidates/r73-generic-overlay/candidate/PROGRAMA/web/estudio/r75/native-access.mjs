// Read-only Scanner -> indexed base STL. No native project mutation or export.
// Native index/slot adapter uses PJ.carregarIndice, PJ.indice and PJ.lerProjeto.
const ID=/^[a-z0-9]{6,40}$/;
const SHA=/^[0-9a-f]{64}$/i;
const MAX_TRI=1600000;
const invariant=(truth,msg)=>{if(!truth)throw new Error(msg)};
const normHash=h=>String(h||'').toLowerCase();
export const digest=async(buffer,cryptoAPI=globalThis.crypto)=>{
 invariant(cryptoAPI?.subtle,'SHA-256 local indisponível');
 return Array.from(new Uint8Array(await cryptoAPI.subtle.digest('SHA-256',buffer)),b=>b.toString(16).padStart(2,'0')).join('');
};
export function indexSTL(buffer,{mmPerRaw,maxTri=MAX_TRI}={}){
 invariant(buffer instanceof ArrayBuffer&&Number.isFinite(mmPerRaw)&&mmPerRaw>0&&mmPerRaw<=1000,'Escala não confirmada');
 const d=new DataView(buffer);invariant(d.byteLength>=84,'STL binário incompleto');
 const n=d.getUint32(80,true);invariant(n>0&&n<=Math.min(MAX_TRI,maxTri)&&d.byteLength===84+50*n,'STL inconsistente ou além do limite');
 // Weld only exact float32 equality; no automatic repair, remesh or tolerance-based shape change.
 const map=new Map(),coords=[],faces=new Uint32Array(n*3);
 for(let i=0;i<n;i++){
  let o=84+i*50+12;
  for(let j=0;j<3;j++,o+=12){
   const p=[d.getFloat32(o,true),d.getFloat32(o+4,true),d.getFloat32(o+8,true)];
   invariant(p.every(Number.isFinite),'Vértice não finito');
   const k=p.map(x=>x===0?0:x).join(',');
   let index=map.get(k);
   if(index===undefined){index=coords.length/3;invariant(index<2000000,'Limite de vértices');map.set(k,index);coords.push(...p.map(x=>x*mmPerRaw));}
   faces[3*i+j]=index;
  }
 }
 return {vertices:new Float32Array(coords),faces,triangles:n};
}
export async function readActiveBase({PJ,fetcher=globalThis.fetch,cryptoAPI=globalThis.crypto,indexer=indexSTL},request) {
 invariant(PJ&&typeof PJ.carregarIndice==='function'&&typeof PJ.lerProjeto==='function'&&typeof fetcher==='function','Conector nativo indisponível');
 invariant(request?.role==='base'&&ID.test(request.projectId)&&SHA.test(request.packageHash)&&Number.isInteger(request.meshIndex)&&request.meshIndex>=0&&request.meshIndex<256,'Selecione malha base real');
 invariant(request.unitConfirmed===true&&typeof request.measurementBasis==='string'&&request.measurementBasis.trim().length>=8&&Number.isFinite(request.mmPerRaw)&&request.mmPerRaw>0&&request.mmPerRaw<=1000,'Confirme a escala e informe a fonte da medida');
 const matching=async()=>{
  await PJ.carregarIndice();
  invariant(PJ.indice.projetos.some(p=>p.id===request.projectId),'Projeto não ativo; referência doadora não pode ser cortada');
  const p=await PJ.lerProjeto(request.projectId),imp=p?.importado;
  invariant(p.id===request.projectId&&imp?.estudo&&imp.proveniencia?.privado===true&&normHash(imp.proveniencia.shaPacote)===normHash(request.packageHash),'Identidade de projeto ou pacote divergente');
  const m=imp.malhas?.[request.meshIndex],expected='projetos/malhas/'+request.projectId+'_'+request.meshIndex+'.stl';
  invariant(m?.arquivo===expected&&SHA.test(m.shaOrigem)&&Number.isInteger(m.triangulos)&&m.triangulos>0&&m.triangulos<=MAX_TRI,'Registro de malha inválido');
  return {m,expected};
 };
 const {m,expected}=await matching();
 const r=await fetcher('/saida/'+expected,{method:'GET',cache:'no-store',credentials:'same-origin',redirect:'error'});
 invariant(r.ok,'Malha não disponível pelo servidor nativo');
 const len=Number(r.headers?.get('content-length')||0);
 if(len)invariant(len===84+50*m.triangulos,'Tamanho declarado diverge');
 const buffer=await r.arrayBuffer();
 invariant(buffer.byteLength===84+50*m.triangulos,'Tamanho da malha não confere');
 const actual=await digest(buffer,cryptoAPI);invariant(actual===normHash(m.shaOrigem),'SHA-256 original divergente');
 const indexed=request.verifyOnly===true?null:await indexer(buffer,{mmPerRaw:request.mmPerRaw,maxTri:MAX_TRI});
 if(indexed)invariant(indexed.triangles===m.triangulos,'Triângulos divergentes');
 const next=await matching();invariant(normHash(next.m.shaOrigem)===actual&&next.expected===expected,'Malha ou projeto mudou durante leitura');
 return {source:indexed?{role:'base',sha256:actual,unit:'mm',...indexed}:null,expectedBaseHash:actual,projectId:request.projectId,meshIndex:request.meshIndex};
}
export function workerIndexer(buffer,options) {
 return new Promise((resolve,reject)=>{
  if(typeof Worker==='undefined'){reject(Error('Worker nativo indisponível'));return}
  const w=new Worker(new URL('./index-worker.mjs',import.meta.url),{type:'module'}), timer=setTimeout(()=>{w.terminate();reject(Error('Tempo excedido na indexação; malha não alterada'))},120000);
  const close=()=>{clearTimeout(timer);w.terminate()};
  w.onerror=()=>{close();reject(Error('Falha do Worker de indexação'))};
  w.onmessage=e=>{close();if(e.data.error)reject(Error(e.data.error));else resolve(e.data.result)};
  w.postMessage({buffer,options},[buffer]);
 });
}
