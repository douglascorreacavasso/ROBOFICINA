// Estudos de engenharia reversa: estágios independentes, sem deduzir juntas pela forma.
export const SCHEMA='roboficina.estudos/1', AUDIT='roboficina.external.geometry-audit/1';
export const SLOT='estudos_roboticos_v1', MAX_FILES=256, MAX_TRI=8000000, MAX_PREVIEW_TRI=1000000;
const UNIDADES={mm:1,cm:10,m:1000,pol:25.4};
const str=(x,max=240)=>{if(typeof x!=='string'||!x.trim()||x.length>max)throw Error('texto ausente ou excessivo');return x};
const id=x=>{if(!/^[a-z0-9][a-z0-9_-]{0,60}$/.test(x))throw Error('identidade inválida');return x};
const sha=x=>{if(!/^[a-f0-9]{64}$/.test(x))throw Error('SHA-256 inválido');return x};
const nint=(x,min,max)=>{if(!Number.isSafeInteger(x)||x<min||x>max)throw Error('contagem inválida');return x};
const triple=x=>{if(!Array.isArray(x)||x.length!==3||x.some(v=>!Number.isFinite(v)||Math.abs(v)>1e8))throw Error('coordenada inválida');return [...x]};
const unit=u=>{if(u!==null&&!Object.hasOwn(UNIDADES,u))throw Error('unidade deve ser escolhida explicitamente');return u};
const url=x=>{const u=new URL(str(x,1200));if(u.protocol!=='https:'||u.username||u.password)throw Error('URL pública inválida');return u.href};
const arr=(x,max=24)=>{if(!Array.isArray(x)||x.length>max)throw Error('lista fora do limite');return x};
const visibleName=x=>{const s=str(x,220);if(/[\u0000-\u001f]/.test(s)||s.includes('..')||s.includes('\\')||s.startsWith('/')||/^[A-Za-z]:/.test(s))throw Error('nome não seguro');return s.split('/').pop()};
export function ficha(x){
  if(!x||typeof x!=='object')throw Error('ficha inválida');
  return {id:id(x.id),nome:str(x.nome,150),grupo:str(x.grupo,100),origem:str(x.origem,250),fontes:arr(x.fontes).map(url),imagens:arr(x.imagens||[]).map(url),licenca:str(x.licenca,2000),geometria:str(x.geometria,3000),mecanica:str(x.mecanica,3000),eletrica:str(x.eletrica,3000),lacunas:arr(x.lacunas).map(v=>str(v,800)),desafios:arr(x.desafios).map(v=>str(v,800)),status:'referencia_documental',fabricacao:false,ativacao:false};
}
export function catalogo(xs){const a=arr(xs,100).map(ficha);if(new Set(a.map(v=>v.id)).size!==a.length)throw Error('ID de ficha duplicado');return a}
export function peca(x){
  const mins=triple(x.mins),maxs=triple(x.maxs);if(mins.some((v,i)=>v>maxs[i]))throw Error('bounds invertidos');
  const bytes=nint(x.bytes,134,500000000),triangulos=nint(x.triangulos,1,MAX_TRI);if(bytes!==84+50*triangulos)throw Error('tamanho STL não corresponde aos triângulos');return {nome:visibleName(x.nome),sha256:sha(x.sha256),bytes,triangulos,mins,maxs};
}
export function conjunto(x){
  const pecas=arr(x.pecas,MAX_FILES).map(peca),triangulos=pecas.reduce((s,p)=>s+p.triangulos,0);
  if(!pecas.length||triangulos>MAX_TRI)throw Error('limite de geometria excedido');
  const unidades=unit(x.unidade??null);
  return {id:id(x.id),nome:str(x.nome,150),referencia:x.referencia?id(x.referencia):null,origem:str(x.origem,250),licenca:str(x.licenca,1000),shaPacote:x.shaPacote?sha(x.shaPacote):null,unidade:unidades,pecas,triangulos,estado:'geometria_estatica_sem_montagem',mecanica:'nao_verificada',impressao:'nao_homologada',circuito:'nao_verificado',juntas:[],motores:[],privado:true};
}
export const vazio=()=>({schema:SCHEMA,conjuntos:[],notas:[]});
export function validar(x){
  if(!x||x.schema!==SCHEMA)throw Error('schema de estudos desconhecido');
  const c=arr(x.conjuntos,100).map(conjunto);if(new Set(c.map(v=>v.id)).size!==c.length)throw Error('identidade duplicada');
  const notas=arr(x.notas||[],100).map(n=>({id:id(n.id),texto:str(n.texto,2000),tipo:'estudo_pendente',privado:true}));
  if(new Set(notas.map(v=>v.id)).size!==notas.length)throw Error('nota duplicada');
  return {schema:SCHEMA,conjuntos:c,notas};
}
export function unir(a,b){a=validar(a);b=validar(b);const c=[...a.conjuntos],n=[...a.notas];let novas=0,existentes=0;for(const x of b.conjuntos){const old=c.find(y=>y.id===x.id||x.shaPacote&&y.shaPacote===x.shaPacote);if(old){if(old.id!==x.id||JSON.stringify(old)!==JSON.stringify(x))throw Error('identidade/pacote existente com metadados diferentes: '+x.id);existentes++;}else {c.push(x);novas++}}for(const x of b.notas){const old=n.find(y=>y.id===x.id);if(old&&JSON.stringify(old)!==JSON.stringify(x))throw Error('nota já existe com conteúdo diferente');if(!old)n.push(x)}return {estado:validar({schema:SCHEMA,conjuntos:c,notas:n}),novas,existentes}}
export function dimensoes(p,u){const b=peca(p);const k=u===null?1:UNIDADES[unit(u)];return {dim:b.maxs.map((x,i)=>(x-b.mins[i])*k),unidade:u===null?'unidades brutas (não confirmadas)':'mm'}}
export function stlBinario(buf){
  if(!(buf instanceof ArrayBuffer)||buf.byteLength<134)throw Error('STL binário incompleto');
  const d=new DataView(buf),tri=d.getUint32(80,true);nint(tri,1,MAX_TRI);
  if(buf.byteLength!==84+tri*50)throw Error('contagem STL não corresponde ao tamanho');
  const mins=[Infinity,Infinity,Infinity],maxs=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<tri;i++){let o=84+50*i+12;for(let j=0;j<9;j++,o+=4){const p=d.getFloat32(o,true),a=j%3;if(!Number.isFinite(p)||Math.abs(p)>1e8)throw Error('vértice não finito ou fora de limite');mins[a]=Math.min(mins[a],p);maxs[a]=Math.max(maxs[a],p)}}
  return {triangulos:tri,mins,maxs};
}
export async function inspecionarArquivo(f){
  if(!/\.stl$/i.test(f.name)||f.size>500000000)throw Error('apenas STL binário com limite de tamanho');
  visibleName(f.name);const b=await f.arrayBuffer(),c=stlBinario(b);
  const h=await crypto.subtle.digest('SHA-256',b);
  return peca({nome:f.name,sha256:[...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,'0')).join(''),bytes:b.byteLength,...c});
}
// Proposta de trabalho para MOTRIZ/Fábricas: sem executar ou promover motor, sem comandos.
export function desafio(f){const q=ficha(f);return {schema:'roboficina.desafio-mecanico/1',id:q.id,estado:'pendente_validacao',evidencia:{fontes:q.fontes,geometria:q.geometria,mecanica:q.mecanica,eletrica:q.eletrica},revisar:q.lacunas,propostas:q.desafios,consumidores:['MOTRIZ','CAIN','Fábrica de Regras','Fábrica de Fórmulas','Fábrica de Receitas','Fábrica de Metacognição'],autoriza_execucao:false,promove_motor:false,autoriza_fabricacao:false}}
