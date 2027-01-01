/* Projection only: reference cards, no import, execution, source modification or rights transfer. */
const SHA=/^[a-f0-9]{64}$/;
const fold=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const arr=x=>Array.isArray(x)?x:[];
const words=x=>fold(x.flat(Infinity).join(' '));
export function projetarReferencias(acervo,localIds=[]){
 const rows=[],seen=new Set(),local=new Set(localIds),conflicts=new Set(),counts=new Map();
 for(const x of arr(acervo?.fichas))if(typeof x?.id==='string')counts.set(x.id,(counts.get(x.id)||0)+1);
 for(const x of arr(acervo?.fichas)){
  if(!x||typeof x.nome!=='string'||!x.nome.trim()||!SHA.test(x.sha256||'')||x.id!=='robodk-'+x.sha256||typeof x.formato!=='string'){continue;}
  if(counts.get(x.id)!==1||local.has(x.id)){conflicts.add(x.id);continue;}
  if(seen.has(x.id))continue;seen.add(x.id);
  rows.push({id:x.id,name:x.nome,kind:'referencia_robodk',editable:false,manufacture:false,
   query:words([x.nome,x.nome_oficial,x.fabricante,x.modelo,x.finalidade,x.grupo,x.formato]),data:x});
 }
 return {rows,conflicts:[...conflicts],available:!!acervo&&Array.isArray(acervo.fichas)};
}
export function buscarReferencias(proj,query,group,technical=false){
 if(technical||!['todos','referencias'].includes(group))return [];
 const terms=fold(query).trim().split(/\s+/).filter(Boolean);
 return proj.rows.filter(r=>terms.every(t=>r.query.includes(t)||t===r.id||t===r.data.sha256));
}
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=String(text);if(cls)e.className=cls;return e;};
function safeSource(raw){try{const u=new URL(raw);return u.protocol==='https:'&&['robodk.com','www.robodk.com','cdn.robodk.com'].includes(u.hostname)&&!u.username&&!u.password&&!u.port?u.href:null}catch{return null}}
function textLine(host,key,value){host.append(node('p',key+': '+(value==null||value===''?'não informado':value)));}
export function detalhesReferencia(row,janela){
 const j=janela({titulo:'Referência RoboDK',html:'<div class="referencia-robodk-detalhes"></div>'}),b=j.el.querySelector('.referencia-robodk-detalhes'),r=row.data;
 b.append(node('h3',row.name),node('p','Referência de simulação, não é projeto CAD editável, fabricação homologada ou autorização de movimento.','tag at'));
 for(const [k,v] of [['Nome oficial',r.nome_oficial],['Fabricante',r.fabricante],['Modelo',r.modelo],['Grupo',r.grupo],['Finalidade',r.finalidade],['Formato original',r.formato],['Bytes',r.bytes],['SHA-256',r.sha256],['Licença / direitos',r.licenca],['Fabricação',typeof r.fabricacao==='string'?r.fabricacao:null],['Leitura da API',r.evidencia_api?.status]])textLine(b,k,v);
 const src=safeSource(r.fonte);
 if(src){const a=node('a','Fonte oficial RoboDK','btn s mini');a.href=src;a.target='_blank';a.rel='noopener noreferrer';b.append(a);}
 else b.append(node('p','Fonte oficial não verificável; não seguir links desconhecidos.'));
 for(const [k,v] of Object.entries(r.ficha_catalogo||{}))if(typeof v==='string'||typeof v==='number')textLine(b,k,v);
 if(r.evidencia_api?.status==='lido')for(const item of arr(r.evidencia_api.arvore))if(item&&typeof item.nome==='string')textLine(b,'Elemento lido',item.nome+' · '+String(item.tipo||'tipo desconhecido'));
 const doc=node('a','Abrir ficha Word','btn s mini');doc.href='documentos/'+row.id+'.docx';doc.download=row.id+'.docx';b.append(doc);
 b.append(node('p','Para futura conversão: fonte civil autorizada, formato compatível, unidade confirmada, procedência e validação mecânica separadas. Esta consulta não converte geometria.'));
 return j;
}
function previewUrl(row,previews){const u=previews?.[row.id]?.url;return u==='estudio/miniaturas/n10-gallery/'+row.id+'.webp'?u:null;}
export function anexarReferencias(container,rows,tabela,janela,previews={}){
 if(!rows.length)return 0;
 let target=tabela?container.querySelector('tbody'):container.querySelector('.cartoes');
 if(!target)throw Error('Lista principal de referências ausente');
 for(const row of rows){
  const open=node('button','Consultar referência','btn con');open.type='button';open.onclick=()=>detalhesReferencia(row,janela);
  if(tabela){const tr=node('tr');tr.dataset.ref=row.id;tr.append(node('td',row.name),node('td','Referência RoboDK (não editável)'));const kind=node('td',row.data.formato);tr.append(kind);const rest=node('td');rest.colSpan=5;rest.append(node('span',String(row.data.grupo||'Consulta')+' '),open);tr.append(rest);target.append(tr);}
  else{
   const art=node('article',null,'cartao referencia-consultiva');art.dataset.ref=row.id;
   const fig=node('button',null,'fig');fig.type='button';fig.setAttribute('aria-label','Consultar '+row.name);fig.onclick=()=>detalhesReferencia(row,janela);const url=previewUrl(row,previews);
   if(url){const img=node('img');img.src=url;img.alt='Prévia virtual de referência '+row.name;img.loading='lazy';img.onerror=()=>{img.remove();fig.textContent='RoboDK';};fig.append(img);}else fig.append(node('span','RoboDK','tag'));
   const body=node('div');body.append(node('h3',row.name));const tags=node('div',null,'tags');tags.append(node('span','Referência · não editável','tag at'),node('span',String(row.data.grupo||'Consulta'),'tag'),node('span',String(row.data.formato),'tag'));body.append(tags,node('p',String(row.data.fabricante||'Fabricante não informado'),'med'),open);art.append(fig,body);target.append(art);
  }
 }
 return rows.length;
}
export async function lerReferencias(api,localIds=[]){
 try{const r=await api('/api/estado/ler',{slot:'acervo_robodk'});return projetarReferencias(r?.estado,localIds);}
 catch{return projetarReferencias(null,localIds);}
}
