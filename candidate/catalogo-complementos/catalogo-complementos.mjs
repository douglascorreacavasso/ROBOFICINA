/* Projection-only: explicit native catalogue identity, no geometry/data writes. */
const ID=/^[A-Za-z0-9_-]{1,100}$/;
const isId=x=>typeof x==="string"&&ID.test(x);
const arr=x=>Array.isArray(x)?x:[];
const fold=x=>String(x??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const valid=x=>x&&isId(x.id);
export function projetarComplementos(catalogo,fichas){
  // Invalid, ambiguous or cyclic bindings MUST remain visible, not vanish.
  const rows=arr(fichas), counts=new Map(), cards=new Map(), source=new Map(), sourceCount=new Map();
  for(const row of rows)if(valid(row)){counts.set(row.id,(counts.get(row.id)||0)+1);cards.set(row.id,row);}
  for(const row of arr(catalogo))if(valid(row)){sourceCount.set(row.id,(sourceCount.get(row.id)||0)+1);source.set(row.id,row);}
  const links=new Map(), hidden=new Set(), unresolved=[];
  for(const [id,item] of source){
    if(!item.complementoDe && item.papelCatalogo!=="referencia_complementar")continue;
    const target=source.get(item.complementoDe);
    if(item.papelCatalogo!=="referencia_complementar"||!isId(item.complementoDe)||id===item.complementoDe||
       !target||target.papelCatalogo==="referencia_complementar"||target.complementoDe||
       sourceCount.get(id)!==1||sourceCount.get(target.id)!==1||counts.get(id)!==1||counts.get(target.id)!==1){
      unresolved.push(id);continue;
    }
    const ref=cards.get(id);
    if(!links.has(target.id))links.set(target.id,[]);
    links.get(target.id).push({ficha:ref,id,role:"referencia_complementar",
      evidenceKind:item.tipoReferencia==="captura_virtual"?"captura_virtual":"referencia"});
    hidden.add(id);
  }
  return {principais:rows.filter(r=>!hidden.has(r?.id)),links,hidden,unresolved};
}
export function selecionarPrincipais(proj,pred,query){
 const terms=fold(query).trim().split(/\s+/).filter(Boolean);
 return proj.principais.filter(f=>pred(f)&&terms.every(term=>
  fold([f.nome,f.palavras,f.id,...(proj.links.get(f.id)||[]).map(r=>[r.ficha.nome,r.ficha.palavras,r.id])].flat(Infinity).join(" ")).includes(term)));
}
const node=(tag,text,className)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=String(text);if(className)el.className=className;return el;};
function button(text,action){const b=node("button",text,"btn s mini");b.type="button";b.onclick=e=>{e?.stopPropagation?.();return action();};return b;}
export function painelComplementos(refs,actions){
 const details=node("details",undefined,"referencias-complementares");
 details.dataset.role="referencias-complementares";
 details.append(node("summary",refs.length+" referência"+(refs.length===1?"":"s")+" complementar"+(refs.length===1?"":"es")));
 details.append(node("p","Fontes separadas; não modificam a geometria nem confirmam fabricação."));
 for(const r of refs){
  const row=node("div",undefined,"referencia-complementar");
  row.dataset.ref=r.id;
  row.append(node("strong",r.ficha.nome),node("p",r.evidenceKind==="captura_virtual"?"Captura virtual de referência — não é foto de montagem.":"Referência complementar independente."));
  // Reference dimensions/piece count remain the reference's, never summed into the principal.
  const m=r.ficha.med;
  if(m&&[m.l,m.p,m.a].every(Number.isFinite))row.append(node("p",m.l+" × "+m.p+" × "+m.a+" mm"+(Number.isInteger(r.ficha.pecas)?" · "+r.ficha.pecas+" peças":"")));
  row.append(button("Abrir referência separada",()=>actions.abrir(r.id)),button("Documento da referência",()=>actions.documento(r.id)));
  if(r.evidenceKind==="captura_virtual"&&actions.evidencia)row.append(button("Consultar evidência virtual",()=>actions.evidencia(r.id)));
  details.append(row);
 }
 return details;
}
export function anexarComplementos(root,proj,actions){
  const handled=new Set();
  for(const control of root.querySelectorAll('[data-ab]')){
    const key=control.dataset.ab;
    if(typeof key!=="string"||!key.startsWith("c:"))continue;
    const id=key.slice(2),refs=proj.links.get(id);
    if(!refs?.length||handled.has(id))continue;
    const card=control.closest("article,tr");
    const target=card?.querySelector("td")||card?.querySelector("h3")?.parentElement;
    if(!target)continue;
    target.append(painelComplementos(refs,actions));handled.add(id);
  }
  return handled;
}
