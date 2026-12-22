import {projectSummary,revision} from '../inspecao-v1/project.mjs';
export const key='roboficina.studio.v12.workspaces';
export const matrix=Object.freeze({
 mesh:'e92d0fa94c44713a297ce389161f77a6802743eb08a5f64da618c5fa25772d75',
 arena:'2b913880140328fa76d8cfd4fdd20254c25d346b',
});
const isId=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(x);
const str=(v,n)=>{if(typeof v!=='string'||v.length>n)throw new TypeError('Texto inválido');return v.trim()};
const copy=x=>JSON.parse(JSON.stringify(x));
const date=()=>new Date().toISOString();
export function sourceSummary(model){
 const p=projectSummary(model);if(!p)return null;
 const bom=model==='bmo'?[
   ['Casca virtual','PROGRAMA/web/robos.js:626'],['Frente virtual','PROGRAMA/web/robos.js:629'],['Camada LCD virtual','PROGRAMA/web/robos.js:643-646'],
 ].map(([name,path])=>({name,quantity:1,scope:'listed-in-visual-source',path,revision})):null;
 const proof=[];
 if(model==='bmo')proof.push({label:'Topologia da casca',scope:'catalog-part-only',revision,hash:matrix.mesh,notes:'Só casca: 61.731 vértices / 97.326 triângulos; não é validação da montagem.'});
 if(model==='bmo'||model==='bmo_brux')proof.push({label:'Arena WebGL',scope:'lcd-fixture-only',revision:matrix.arena,notes:'38 draw calls no teste da bancada e LCD isolado. Não comprova o corpo.'});
 return {id:model,name:p.nome,revision,licence:p.licence,bom,proof,manufacturingBom:null};
}
function clean(data){
 if(!data||Object.keys(data).sort().join()!=='name,notes,rows'||!Array.isArray(data.rows)||data.rows.length>20)throw new TypeError('Dados inválidos');
 const name=str(data.name,80);if(!name)throw new TypeError('Nome obrigatório');
 const rows=data.rows.map(row=>{
  if(!row||Object.keys(row).sort().join()!=='name,quantity'||!Number.isInteger(row.quantity)||row.quantity<1||row.quantity>999)throw new TypeError('Item inválido');
  const n=str(row.name,90);if(!n)throw new TypeError('Nome do item obrigatório');
  return {name:n,quantity:row.quantity};
 });
 return {name,notes:str(data.notes,700),rows};
}
function parse(storage){
 const raw=storage.getItem(key);
 if(!raw)return {schema:1,projects:[]};
 if(raw.length>4000000)throw new Error('Workspace acima do limite');
 const doc=JSON.parse(raw);if(doc.schema!==1||!Array.isArray(doc.projects)||doc.projects.length>12)throw new Error('Workspace inválido');
 for(const p of doc.projects){
  if(!isId(p.id)||!sourceSummary(p.model)||p.sourceRevision!==revision||!Array.isArray(p.history)||p.history.length<1||p.history.length>20)throw new Error('Histórico inválido');
  p.history.forEach((r,i)=>{if(r.number!==i+1)throw new Error('Revisão inválida');clean(r.data)});
 }
 return doc;
}
function write(storage,base,doc){
 if(storage.getItem(key)!==base)throw new Error('Workspace mudou; recarregue');
 storage.setItem(key,JSON.stringify(doc));
}
export function create(storage,model,name,id){
 if(!isId(id)||!sourceSummary(model))throw new TypeError('Origem inválida');
 const base=storage.getItem(key),doc=parse(storage);
 if(doc.projects.length>=12||doc.projects.some(p=>p.id===id))throw new Error('Limite ou conflito');
 const p={id,model,sourceRevision:revision,history:[{number:1,time:date(),kind:'create',data:clean({name,notes:'',rows:[]})}]};
 doc.projects.push(p);write(storage,base,doc);return copy(p);
}
export const projects=storage=>copy(parse(storage).projects);
export function change(storage,id,expected,editor,target=null){
 const base=storage.getItem(key),doc=parse(storage),p=doc.projects.find(x=>x.id===id);
 if(!p||p.history.length!==expected||expected>=20)throw new Error('Revisão desatualizada ou limite de histórico');
 const origin=target===null?null:p.history.find(x=>x.number===target&&target<expected);
 if(target!==null&&!origin)throw new Error('Revisão alvo inválida');
 p.history.push({number:expected+1,time:date(),kind:origin?'rollback':'save',from:origin?.number??null,data:clean(origin?.data??editor)});
 write(storage,base,doc);return copy(p);
}
export function diff(a,b){
 return Object.keys(clean(a)).filter(k=>JSON.stringify(a[k])!==JSON.stringify(clean(b)[k])).map(k=>({field:k,before:copy(a[k]),after:copy(b[k])}));
}
