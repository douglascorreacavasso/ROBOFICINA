/* Read-only external references. No packaged catalog, model, user data or execution. */
const HEX = /^[a-f0-9]{64}$/;
const normal = t => String(t || '').toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
export function referencias(c) {
  const ids=new Set(), out=[];
  if(!Array.isArray(c?.fichas))return out;
  for(const r of c.fichas){
    if(!r || typeof r.sha256!=='string' || !HEX.test(r.sha256) || r.id!== 'robodk-'+r.sha256 || r.tipo!=='referencia_simulacao' || ids.has(r.id))continue;
    ids.add(r.id);out.push(r);
  }
  return out;
}
export function filtrar(rows, query='', grupo='Todos') {
 const q=normal(query).trim().split(/\s+/).filter(Boolean);
 return rows.filter(r=>(grupo==='Todos'||r.grupo===grupo)&&q.every(t=>normal([r.nome,r.nome_oficial,r.fabricante,r.finalidade,r.grupo,r.formato].join(' ')).includes(t)));
}
export function previewUrl(r,p) {
 const url='estudio/miniaturas/n10-gallery/'+r.id+'.webp';
 return p?.url===url && HEX.test(p.sha256||'')?url:null;
}
export async function abrir(el,op={}) {
 const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=String(text);if(cls)n.className=cls;return n;};
 const res=await fetch('/api/estado/ler',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({slot:'acervo_robodk'})});
 if(!res.ok)throw Error('Falha ao abrir acervo');
 const {estado}=await res.json(), rows=referencias(estado);el.textContent='';
 el.append(node('h2','Acervo RoboDK \u2014 refer\u00eancias de simula\u00e7\u00e3o'));
 el.append(node('p',rows.length+' fichas externas locais; n\u00e3o s\u00e3o projetos edit\u00e1veis nem CAD de fabrica\u00e7\u00e3o validado.'));
 const preview=await fetch('estudio/miniaturas/n10-gallery/manifest.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(m=>m?.schema==='roboficina.n10-gallery/1'?m.models||{}:{}).catch(()=>({}));
 const input=node('input');input.placeholder='Buscar refer\u00eancia';input.setAttribute('aria-label','Buscar refer\u00eancia');
 const sel=node('select');sel.setAttribute('aria-label','Grupo');['Todos',...new Set(rows.map(r=>r.grupo).filter(x=>typeof x==='string'))].sort((a,b)=>a==='Todos'?-1:b==='Todos'?1:a.localeCompare(b)).forEach(g=>{const o=node('option',g);o.value=g;sel.append(o)});
 const controls=node('div');controls.append(input,sel);el.append(controls);
 const count=node('p'), content=node('div');el.append(count,content);content.style.cssText='overflow:auto;max-height:65vh';
 const render=()=>{content.textContent='';const found=filtrar(rows,input.value,sel.value);count.textContent=found.length+' refer\u00eancias exibidas';
  for(const r of found){const c=node('details',null,'cartao');c.style.cssText='margin:8px 0;padding:10px;border:1px solid #7778;border-radius:8px';const sum=node('summary',r.nome+' \u00b7 '+r.grupo);c.append(sum);
   const pv=previewUrl(r,preview[r.id]);if(pv){const img=node('img');img.src=pv;img.alt='Pr\u00e9via de refer\u00eancia, n\u00e3o prova de montagem';img.loading='lazy';img.style.cssText='width:96px;height:96px;object-fit:cover';img.onerror=()=>img.remove();sum.prepend(img)}
   c.append(node('p',r.finalidade),node('p','Fabricante: '+(r.fabricante||'n\u00e3o informado')+' | formato: '+(r.formato||'n\u00e3o informado')),node('p','SHA-256: '+r.sha256));
   try{const u=new URL(r.fonte);if(u.protocol==='https:'&&(u.hostname==='robodk.com'||u.hostname.endsWith('.robodk.com'))){const link=node('a','Fonte oficial RoboDK');link.href=u.href;link.target='_blank';link.rel='noopener noreferrer';c.append(link)}}catch{}
   c.append(node('p','BOM, firmware, montagem e fabrica\u00e7\u00e3o n\u00e3o comprovados por esta ficha.'));content.append(c)
  }
 };input.addEventListener('input',render);sel.addEventListener('change',render);render();
 if(op.emHub)return {count:rows.length,setQuery(q){if(input.value!==q){input.value=q;render()}}};
}
