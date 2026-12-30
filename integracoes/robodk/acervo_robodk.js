/* Acervo externo de referências: sem executar modelos, scripts ou movimentos. */
export async function abrir(el) {
  const node=(tag,text,cls)=>{const n=document.createElement(tag); if(text!=null)n.textContent=String(text);if(cls)n.className=cls;return n;};
  const res=await fetch('/api/estado/ler',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({slot:'acervo_robodk'})});
  if(!res.ok)throw Error('Falha ao abrir o acervo');
  const {estado:c}=await res.json();el.textContent='';
  el.append(node('h2','Acervo RoboDK · Referências de simulação'));
  if(!c){el.append(node('p','Nenhuma referência importada.'));return;}
  el.append(node('p',c.total+' fichas verificadas por SHA-256 | '+c.api_lidos+' com leitura oficial RoboDK. Referências de simulação não são projetos mecânicos fabricáveis.'));
  const ajuda=node('details');ajuda.append(node('summary','Ajuda: esteiras, sensores e fabricação'),node('p',c.ajuda.texto));const ul=node('ul');c.ajuda.esteiras.forEach(x=>ul.append(node('li',x)));ajuda.append(ul);el.append(ajuda);
  const ctrl=node('div');ctrl.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin:12px 0';
  const input=node('input');input.placeholder='Buscar por nome, fabricante, finalidade';input.setAttribute('aria-label','Buscar referência');
  const sel=node('select');sel.setAttribute('aria-label','Grupo');['Todos',...Object.keys(c.grupos).sort()].forEach(g=>{const o=node('option',g);o.value=g;sel.append(o)});
  const conteudo=node('div');conteudo.style.cssText='overflow:auto;max-height:65vh'; const contador=node('p');
  ctrl.append(input,sel);el.append(ctrl,contador,conteudo);
  const render=()=>{
    conteudo.textContent='';const query=input.value.toLocaleLowerCase('pt-BR');
    const rows=c.fichas.filter(r=>(sel.value==='Todos'||r.grupo===sel.value)&&[r.nome,r.fabricante,r.finalidade].join(' ').toLocaleLowerCase('pt-BR').includes(query));
    contador.textContent=rows.length+' referências exibidas';
    rows.forEach(r=>{
      const card=node('details',null,'cartao');card.style.cssText='margin:8px 0;padding:10px;border:1px solid #7778;border-radius:8px';
      card.append(node('summary',r.nome+' · '+r.grupo+' · '+(r.evidencia_api.status==='lido'?'API lida':r.evidencia_api.status==='falha'?'API falhou':'API pendente')));
      card.append(node('p',r.finalidade),node('p','Fabricante: '+(r.fabricante||'não informado')+' | formato: '+r.formato+' | tamanho: '+r.bytes+' bytes'),node('p','SHA-256: '+r.sha256));
      const a=node('a','Fonte oficial RoboDK');a.href=r.fonte;a.target='_blank';a.rel='noopener noreferrer';card.append(a);
      const metrics=Object.entries(r.ficha_catalogo).filter(([,v])=>v!==null&&v!==undefined).map(([k,v])=>k+': '+v).join(' | ');card.append(node('p',metrics||'Sem dimensões de catálogo'));
      if(r.evidencia_api.status==='lido'){const t=node('ul');r.evidencia_api.arvore.forEach(x=>t.append(node('li',x.nome+' ('+x.tipo+')'+(x.graus_liberdade!=null?' · '+x.graus_liberdade+' GDL':'')+(x.links_geometricos_validos!=null?' · '+x.links_geometricos_validos+' links geométricos':'') )));card.append(t)}
      else card.append(node('p','Leitura de juntas/geometria ainda não confirmada.'+(r.evidencia_api.erro?' Motivo registrado: '+r.evidencia_api.erro:'')));
      card.append(node('p','BOM, firmware e CAD de fabricação: não validados. '+r.licenca));
      conteudo.append(card);
    });
  };input.addEventListener('input',render);sel.addEventListener('change',render);render();
}
