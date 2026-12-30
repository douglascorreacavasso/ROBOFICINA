// Independent station model. Geometry here is explicitly schematic, not certified.
export const TIPOS=['referencial','braco','ferramenta','esteira','eixo','objeto','alvo','sensor','mecanismo'];
const v3=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
export const novo=()=>({versao:1,unidade:'mm',modo:'simulacao',itens:[{id:'mundo',nome:'Mundo',tipo:'referencial',pai:null,p:[0,0,0],r:0}],trajetoria:[]});
export const obter=(s,id)=>s.itens.find(x=>x.id===id);
const rot=(p,a)=>{const t=a*Math.PI/180,c=Math.cos(t),d=Math.sin(t);return [c*p[0]-d*p[1],d*p[0]+c*p[1],p[2]]};
const add=(a,b)=>a.map((x,i)=>x+b[i]);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
export function pose(s,id){
 const x=obter(s,id);assert(x,'Item inexistente');if(!x.pai)return {p:x.p.slice(),r:x.r};
 const q=pose(s,x.pai);return {p:add(q.p,rot(x.p,q.r)),r:q.r+x.r};
}
export function validar(s){
 assert(s?.versao===1&&s.modo==='simulacao'&&Array.isArray(s.itens)&&s.itens.length<=301,'Estação inválida');
 const ids=new Set();for(const x of s.itens){assert(typeof x.id==='string'&&!ids.has(x.id),'ID duplicado');ids.add(x.id);assert(TIPOS.includes(x.tipo)&&v3(x.p)&&Number.isFinite(x.r)&&typeof x.nome==='string'&&x.nome.length<=160,'Dados inválidos');if(x.tipo==='objeto'&&x.caixa)assert(v3(x.caixa)&&x.caixa.every(v=>v>0),'Caixa inválida');}
 assert(obter(s,'mundo')?.pai===null,'Mundo inválido');for(const x of s.itens){const seen=new Set();let n=x;while(n.id!=='mundo'){assert(!seen.has(n.id),'Ciclo');seen.add(n.id);n=obter(s,n.pai);assert(n,'Pai inexistente');}}
 assert(Array.isArray(s.trajetoria)&&s.trajetoria.length<=300&&s.trajetoria.every(id=>obter(s,id)?.tipo==='alvo'),'Trajetória inválida');return s;
}
export function adicionar(s,x){assert(!obter(s,x.id),'ID duplicado');const q={...s,itens:[...s.itens,{...x,p:x.p.slice(),r:Number(x.r)||0}]};return validar(q);}
export function editar(s,id,d){assert(id!=='mundo'&&obter(s,id),'Mundo não editável');return validar({...s,itens:s.itens.map(x=>x.id===id?{...x,...d,id}:x)})}
export function reparentar(s,id,pai){assert(id!=='mundo'&&id!==pai&&obter(s,pai),'Pai inválido');const a=pose(s,id),b=pose(s,pai);return editar(s,id,{pai,p:rot(sub(a.p,b.p),-b.r),r:a.r-b.r});}
export function remover(s,id){assert(id!=='mundo','Mundo protegido');assert(obter(s,id),'Item inexistente');let q=s;for(const x of s.itens.filter(x=>x.pai===id))q=reparentar(q,x.id,obter(s,id).pai);return validar({...q,itens:q.itens.filter(x=>x.id!==id),trajetoria:q.trajetoria.filter(x=>x!==id)});}
export function anexar(s,id,tcp){assert(obter(s,id)?.tipo==='objeto'&&obter(s,tcp)?.tipo==='ferramenta','Selecione objeto e TCP/ferramenta');return reparentar(s,id,tcp);}
export function referenciar(f){assert(f?.id&&/^[a-f0-9]{64}$/i.test(f.sha256),'Referência sem SHA');return {id:f.id,nome:f.nome,sha256:f.sha256,fonte:f.fonte,formato:f.formato,geometry:'consultiva',leitura:f.evidencia_api?.status||'pendente'};}
export function segmentoCaixa(a,b,c,t){let lo=0,hi=1;for(let i=0;i<3;i++){const d=b[i]-a[i],mn=c[i]-t[i]/2,mx=c[i]+t[i]/2;if(Math.abs(d)<1e-10){if(a[i]<mn||a[i]>mx)return false;}else{const u=(mn-a[i])/d,v=(mx-a[i])/d;lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));if(lo>hi)return false;}}return true;}
export function simular(s){validar(s);const alvos=s.trajetoria.map(id=>({id,...pose(s,id)})),obs=s.itens.filter(x=>x.tipo==='objeto'&&x.caixa&&!x.referencia),eventos=[];let d=0;for(let i=1;i<alvos.length;i++){const a=alvos[i-1].p,b=alvos[i].p;d+=Math.hypot(...sub(b,a));for(const o of obs){const q=pose(s,o.id);let aa=rot(sub(a,q.p),-q.r),bb=rot(sub(b,q.p),-q.r);if(segmentoCaixa(aa,bb,[0,0,0],o.caixa))eventos.push({trecho:i,obstaculo:o.nome,id:o.id});}}
 return {modo:'simulacao',alcance:'trajetória pontual contra caixas esquemáticas; sem modelo cinemático/colisão real',distancia:d,trechos:Math.max(0,alvos.length-1),eventos,estado:alvos.length<2?'insuficiente':eventos.length?'interferencia':'sem_interferencia_no_modelo'};}
