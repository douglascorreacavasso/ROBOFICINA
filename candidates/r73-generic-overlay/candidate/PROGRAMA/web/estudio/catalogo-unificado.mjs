/* Projection only. Does not import, save, execute, render or promote external assets. */
const SHA=/^[a-f0-9]{64}$/;
const ID=/^[a-z0-9_-]{1,100}$/;
const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const array=x=>Array.isArray(x)?x:[];
const isRobot=r=>['robot','rdka'].includes(String(r?.formato||'').replace(/^\./,'').toLowerCase()) || /\.(robot|rdka)$/i.test(String(r?.arquivo||''));
const words=(...x)=>norm(x.flat(Infinity).join(' '));
const validRef=r=>r&&ID.test(r.id)&&typeof r.nome==='string';
export function projetar(acervo,estudos,projetos,refs=[]){
 const links=new Map(), rows=[],seen=new Set(), active=new Set(array(projetos).map(x=>x?.id));
 // An existing project ID is native hash-derived and the inventory explicitly references the document.
 // Only link if the actual registered ID exists, never by name.
 for(const s of array(estudos?.conjuntos)){if(!SHA.test(s?.shaPacote||'')||!ID.test(s?.referencia||''))continue;
  const p='imp'+s.shaPacote.slice(0,24);if(!active.has(p))continue;
  const d=array(refs).find(r=>validRef(r)&&r.id===s.referencia);if(!d)continue;
  if(!links.has(p))links.set(p,[]);if(!links.get(p).some(x=>x.id===d.id))links.get(p).push(d);
 }
 const linked=new Set([...links.values()].flat().map(r=>r.id));
 for(const r of array(acervo?.fichas)){
  if(!isRobot(r)||!SHA.test(r?.sha256||'')||r.id!=='robodk-'+r.sha256||seen.has(r.id)||active.has(r.id)||typeof r.nome!=='string')continue;
  seen.add(r.id);rows.push({id:r.id,kind:'robodk',name:r.nome,badge:'Referência RoboDK · sem CAD editável',query:words(r.nome,r.nome_oficial,r.fabricante,r.finalidade,r.grupo,r.formato),data:r});
 }
 for(const r of array(refs)){if(!validRef(r)||r.id==='robocat-estendido'||linked.has(r.id)||seen.has(r.id)||active.has(r.id))continue;
  seen.add(r.id);rows.push({id:r.id,kind:'documental',name:r.nome,badge:'Referência documental · sem CAD editável',query:words(r.nome,r.grupo,r.origem,r.id),data:r});
 }
 return {rows,links,linkedCount:linked.size};
}
export function buscar(p,query,group,technical){if(technical||!['todos','referencias'].includes(group))return [];const q=norm(query).split(/\s+/).filter(Boolean);return p.rows.filter(r=>norm(query).trim()===norm(r.id)||q.every(x=>r.query.includes(x)));}
export function matchesProject(p,id,q){const ds=p.links.get(id)||[],qs=norm(q).split(/\s+/).filter(Boolean);return ds.length>0&&qs.every(x=>words(ds.map(r=>[r.nome,r.id,r.grupo,r.origem])).includes(x));}
const el=(tag,t,cls)=>{const e=document.createElement(tag);if(t!=null)e.textContent=String(t);if(cls)e.className=cls;return e};
function doc(row){const a=el('a','Abrir ficha Word','btn s mini');a.href='documentos/'+(row.kind==='documental'?'estudo-':'')+row.id+'.docx';a.download=row.id+'.docx';return a}
export function detalhes(row,janela){
 const j=janela({titulo:row.name,html:'<div class="catalogo-referencia-detalhes"></div>'});
 const b=j.el.querySelector('.catalogo-referencia-detalhes');const r=row.data;
 b.append(el('p',row.badge,'tag at'),el('p','Não é um projeto editável, fabricação validada ou autorização de movimento.'));
 if(row.kind==='robodk')b.append(el('p','Fabricante: '+(r.fabricante||'não informado')),el('p','Fonte: '+(r.nome_oficial||r.nome)),el('p','Formato original '+r.formato+' — não suportado pelo importador CAD.'),el('p','SHA-256 '+r.sha256));
 else b.append(el('p','Origem: '+r.origem),el('p','Geometria: '+r.geometria),el('p','Licença: '+r.licenca));
 b.append(el('p','Para importar: fonte civil autorizada em STL/OBJ/STEP/URDF, unidade confirmada e validação de procedência. Use a mesa Importar CAD/Ficha ou Estudos para seleção explícita; nenhum arquivo é convertido aqui.'),doc(row));
 return j;
}
export function anexar(container,rows,tabela,janela){
 if(!rows.length)return;
 const host=tabela?container.querySelector('tbody'):container.querySelector('.cartoes');
 const target=host||container.appendChild(el('div',null,'cartoes'));
 for(const r of rows){const b=el('button','Consultar referência','btn s mini');b.type='button';b.onclick=()=>detalhes(r,janela);
  if(tabela&&host){const tr=el('tr');tr.dataset.ref=r.id;const name=el('td',r.name);const typ=el('td',r.badge);const td=el('td');td.colSpan=6;td.append(b);tr.append(name,typ,td);target.append(tr);}
  else{const article=el('article',null,'cartao referencia-consultiva');article.dataset.ref=r.id;article.append(el('h3',r.name),el('p',r.badge,'tag at'),b);target.append(article);}
 }
}
export async function lerNativo(api){const [a,s]=await Promise.allSettled([api('/api/estado/ler',{slot:'acervo_robodk'}),api('/api/estado/ler',{slot:'estudos_roboticos_v1'})]);return {acervo:a.status==='fulfilled'?a.value?.estado:null,estudos:s.status==='fulfilled'?s.value?.estado:null};}
export const ehRoboDK=isRobot;
